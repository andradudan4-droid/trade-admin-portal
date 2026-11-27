import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getPeriodRange, getPeriodFileSlug, type Period } from "@/lib/dashboard-period";
import { toCsv, companyHeaderRows, expensesCsvRows } from "@/lib/csv";
import type { Company, Receipt } from "@/lib/types";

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

  const csv = toCsv(rows);
  const filename = `au-decorating-expenses-${getPeriodFileSlug(period, range)}.csv`;

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
