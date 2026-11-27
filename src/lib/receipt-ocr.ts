import "server-only";

export type ExtractedReceipt = {
  vendor: string | null;
  date: string | null; // YYYY-MM-DD
  amount: number | null; // gross total, in pounds
  category: "materials" | "fuel" | "tools" | "subsistence" | "other";
};

const CATEGORIES: ExtractedReceipt["category"][] = [
  "materials",
  "fuel",
  "tools",
  "subsistence",
  "other",
];

const PROMPT = `You're reading a photo of a UK trade receipt or invoice for a painting & decorating business. Extract:
- vendor: the shop/supplier name (e.g. "Screwfix", "Wickes", "Shell"), or null if unreadable.
- date: the receipt/transaction date as YYYY-MM-DD, or null if unreadable.
- amount: the final total amount paid in pounds (a plain number, e.g. 42.50 — the grand total including any VAT shown on the receipt, not a subtotal), or null if unreadable.
- category: one of "materials" (paint, wallpaper, plaster, timber, decorating supplies), "fuel" (petrol/diesel/van fuel), "tools" (tools/equipment purchases or hire), "subsistence" (food/drink/cafe), "other" (anything else, incl. insurance/admin/subcontractor).

Reply with ONLY a single JSON object, no markdown fences, no commentary, exactly this shape:
{"vendor": string|null, "date": string|null, "amount": number|null, "category": string}`;

function coerceCategory(value: unknown): ExtractedReceipt["category"] {
  if (typeof value === "string" && (CATEGORIES as string[]).includes(value)) {
    return value as ExtractedReceipt["category"];
  }
  return "other";
}

/**
 * Reads a photographed receipt using Gemini's vision model. Replaces the
 * earlier Google Cloud Document AI integration, which needed its own GCP
 * project/processor/service-account and was never actually provisioned
 * (the env vars were always blank) — Gemini is already configured and
 * multimodal, so it does the same job with one API key we already use.
 *
 * Model choice: this used to call "gemini-3.6-flash" (a reasoning/"thinking"
 * model) — confirmed via a direct isolated test call that this was the real
 * cause of receipts silently failing to auto-read, and of "everything feels
 * slow". Its internal thinking tokens draw from the *same* maxOutputTokens
 * budget as the actual answer; on a plain test image thinking used ~230-560
 * tokens by itself (measured directly), leaving little headroom in a modest
 * budget. On a real, messy phone photo (skewed, low light, more line items)
 * thinking easily runs long enough to exhaust the budget before any answer
 * token is written, which surfaces here as `text` being empty — silently
 * falling back to a blank row, indistinguishable from "didn't try". It also
 * added 2-4s of pure thinking latency per receipt on top of the real
 * request. "gemini-3.5-flash-lite" — a non-reasoning model, and Google's own
 * current recommendation for this tier — was tested head-to-head on the
 * same image: same correct extraction, no thinking tokens at all, ~1.2s.
 * For a narrow, single-shot structured-extraction task like this one, the
 * lite model is strictly better, not a downgrade.
 */
export async function extractReceiptData(
  imageBase64: string,
  mimeType: "image/jpeg" | "image/png" | "image/webp",
): Promise<ExtractedReceipt> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not configured.");

  const response = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              { inline_data: { mime_type: mimeType, data: imageBase64 } },
              { text: PROMPT },
            ],
          },
        ],
        generationConfig: {
          maxOutputTokens: 512,
          responseMimeType: "application/json",
        },
      }),
    },
  );

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`Receipt reader request failed (${response.status}): ${body.slice(0, 300)}`);
  }

  const data = await response.json();
  const text: string | undefined = data.candidates?.[0]?.content?.parts?.find(
    (p: { text?: string }) => p.text,
  )?.text;
  if (!text) return { vendor: null, date: null, amount: null, category: "other" };

  try {
    const parsed = JSON.parse(text);
    const amount = typeof parsed.amount === "number" ? parsed.amount : null;
    const date =
      typeof parsed.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(parsed.date)
        ? parsed.date
        : null;
    return {
      vendor: typeof parsed.vendor === "string" ? parsed.vendor : null,
      date,
      amount,
      category: coerceCategory(parsed.category),
    };
  } catch {
    return { vendor: null, date: null, amount: null, category: "other" };
  }
}
