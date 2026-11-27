import "server-only";
import { renderToBuffer, Font, type DocumentProps } from "@react-pdf/renderer";
import { InvoiceDocument } from "./invoice-document";
import type { Company, Invoice } from "@/lib/types";
import React from "react";

// @react-pdf/renderer's default word-wrap hyphenation dynamically imports a
// locale dictionary from @react-pdf/hyphenate — a pure-ESM package that gets
// require()'d as CommonJS somewhere in this dependency chain, which Node
// correctly refuses (ERR_PACKAGE_PATH_NOT_EXPORTED for its "./en-us" export,
// surfacing to us as an opaque "Cannot read properties of undefined" deep in
// the layout engine). A plain business invoice never needs mid-word
// hyphenation, so disabling it sidesteps the broken import entirely rather
// than depending on an upstream packaging fix.
Font.registerHyphenationCallback((word) => [word]);

// @react-pdf/renderer bundles its own React-reconciler internals, which have
// a confirmed upstream incompatibility with some Next.js/Node combinations
// — see e.g. github.com/diegomura/react-pdf issues #2966 and #3285 ("Cannot
// read properties of undefined (reading 'S')" deep inside the reconciler).
// That bug is real but turned out NOT to be what was failing every send in
// production — see next.config.ts's outputFileTracingIncludes for the
// actual (deterministic, 100%-reproducible) root cause that was, and is now
// fixed there. The retry here is kept as cheap, harmless insurance against
// this separate, rarer reconciler issue recurring, not a fix for it.
export async function renderInvoicePdf(invoice: Invoice, company: Company): Promise<Buffer> {
  // renderToBuffer's type only accepts a literal <Document> element, but
  // InvoiceDocument is a wrapper component that renders one — the shape
  // is correct at runtime, TS just can't see through the indirection.
  const element = React.createElement(InvoiceDocument, { invoice, company }) as React.ReactElement<DocumentProps>;
  try {
    return await renderToBuffer(element);
  } catch (firstError) {
    console.error(
      "[renderInvoicePdf] First attempt failed, retrying once:",
      firstError instanceof Error ? firstError.stack : firstError,
    );
    try {
      return await renderToBuffer(element);
    } catch (secondError) {
      console.error(
        "[renderInvoicePdf] Retry also failed:",
        secondError instanceof Error ? secondError.stack : secondError,
      );
      throw new Error(
        "Couldn't generate the invoice PDF. Please try again — if this keeps happening, let your developer know.",
      );
    }
  }
}
