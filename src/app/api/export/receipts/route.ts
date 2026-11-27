import { NextResponse } from "next/server";
import { zipSync, strToU8 } from "fflate";
import { createClient } from "@/lib/supabase/server";
import { getPeriodRange, getPeriodFileSlug, type Period } from "@/lib/dashboard-period";
import { toCsv, companyHeaderRows, expensesCsvRows } from "@/lib/csv";
import type { Company, Receipt } from "@/lib/types";

// Downloading every photo from Storage, then zipping them, can take a while
// for a year's worth of receipts — the default 10s Vercel function limit
// would cut this off mid-export.
export const maxDuration = 60;

function sanitizeForFilename(value: string): string {
  return value
    .replace(/[^a-z0-9-_ ]/gi, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 40);
}

/**
 * The CSV export gives an accountant the numbers, but HMRC (and any real
 * bookkeeper) wants the actual receipt photos as evidence, not just what an
 * OCR pass read off them — the CSV alone was never actually "proof". This
 * bundles the real photos plus the same summary sheet into one ZIP.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const periodParam = searchParams.get("period");
  const period: Period =
    periodParam === "week" || periodParam === "year" ? periodParam : "month";

  const range = getPeriodRange(period);
  const supabase = await createClient();

  const { data: profile } = await supabase.from("profiles").select("company_id").single();

  const [{ data: receipts, error }, { data: company }] = await Promise.all([
    supabase
      .from("receipts")
      .select("*")
      .gte("receipt_date", range.rangeStart.toISOString().slice(0, 10))
      .lt("receipt_date", range.rangeEnd.toISOString().slice(0, 10))
      .order("receipt_date", { ascending: true })
      .returns<Receipt[]>(),
    profile
      ? supabase.from("companies").select("*").eq("id", profile.company_id).single<Company>()
      : Promise.resolve({ data: null }),
  ]);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  const rows: (string | number | null)[][] = company
    ? companyHeaderRows(company, "Expenses report", range.label)
    : [];
  rows.push(...expensesCsvRows(receipts ?? []));
  rows.push([]);
  rows.push(["Photo evidence for each of these is in the receipt-photos/ folder in this ZIP."]);

  const files: Record<string, Uint8Array> = {
    "expenses-summary.csv": strToU8(toCsv(rows)),
  };

  const withPhotos = (receipts ?? []).filter((r) => r.image_path);
  const usedNames = new Set<string>();

  await Promise.all(
    withPhotos.map(async (r) => {
      const { data: blob } = await supabase.storage.from("receipts").download(r.image_path!);
      if (!blob) return; // Skip silently — one missing file shouldn't fail the whole export.

      const ext = r.image_path!.split(".").pop()?.toLowerCase() || "jpg";
      const datePart = r.receipt_date ?? "undated";
      const vendorPart = sanitizeForFilename(r.vendor ?? "unknown") || "unknown";
      // No £ symbol here — confirmed some zip extractors (notably Windows'
      // built-in one, which an accountant is quite likely to be using)
      // mangle non-ASCII filenames inside an archive into "?".
      const amountPart = r.amount != null ? `GBP${r.amount.toFixed(2)}` : "";
      let name = `${datePart}_${vendorPart}${amountPart ? `_${amountPart}` : ""}.${ext}`;

      // Two receipts from the same vendor on the same day for the same
      // amount would otherwise silently overwrite each other in the zip.
      let n = 2;
      while (usedNames.has(name)) {
        name = `${datePart}_${vendorPart}${amountPart ? `_${amountPart}` : ""}-${n}.${ext}`;
        n++;
      }
      usedNames.add(name);

      files[`receipt-photos/${name}`] = new Uint8Array(await blob.arrayBuffer());
    }),
  );

  const zip = zipSync(files, { level: 6 });
  const filename = `au-decorating-receipts-${getPeriodFileSlug(period, range)}.zip`;

  return new NextResponse(zip as unknown as BodyInit, {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
