import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getPeriodRange, getPeriodFileSlug, type Period } from "@/lib/dashboard-period";
import { toCsv, companyHeaderRows } from "@/lib/csv";
import type { Company, Invoice } from "@/lib/types";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const periodParam = searchParams.get("period");
  const period: Period =
    periodParam === "week" || periodParam === "year" ? periodParam : "month";

  const range = getPeriodRange(period);
  const supabase = await createClient();

  const { data: profile } = await supabase.from("profiles").select("company_id").single();

  const [{ data: invoices, error }, { data: company }] = await Promise.all([
    supabase
      .from("invoices")
      .select("*")
      .eq("status", "paid")
      .gte("paid_at", range.rangeStart.toISOString())
      .lt("paid_at", range.rangeEnd.toISOString())
      .order("paid_at", { ascending: true })
      .returns<Invoice[]>(),
    profile
      ? supabase.from("companies").select("*").eq("id", profile.company_id).single<Company>()
      : Promise.resolve({ data: null }),
  ]);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  const rows: (string | number | null)[][] = company
    ? companyHeaderRows(company, "Income report", range.label)
    : [];

  rows.push(["Date paid", "Invoice", "Customer", "Total (£)"]);

  for (const inv of invoices ?? []) {
    rows.push([
      inv.paid_at ? inv.paid_at.slice(0, 10) : "",
      inv.invoice_number,
      inv.customer_name,
      inv.total.toFixed(2),
    ]);
  }

  const totalGross = (invoices ?? []).reduce((sum, inv) => sum + inv.total, 0);
  rows.push([]);
  rows.push(["", "", "Total", totalGross.toFixed(2)]);

  const csv = toCsv(rows);
  const filename = `au-decorating-income-${getPeriodFileSlug(period, range)}.csv`;

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
