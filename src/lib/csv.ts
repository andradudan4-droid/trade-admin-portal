export function csvCell(value: string | number | null | undefined): string {
  const str = value == null ? "" : String(value);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function toCsv(rows: (string | number | null | undefined)[][]): string {
  return rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
}

const RECEIPT_CATEGORY_LABEL: Record<
  "materials" | "fuel" | "tools" | "subsistence" | "other",
  string
> = {
  materials: "Materials",
  fuel: "Fuel",
  tools: "Tools & equipment",
  subsistence: "Subsistence",
  other: "Other",
};

/**
 * Shared by both the plain CSV export and the receipts-photos ZIP export
 * (which bundles this same sheet alongside the actual photos) — one place
 * for what a "receipt row" looks like on paper, so the two never quietly
 * drift apart.
 */
export function expensesCsvRows(
  receipts: {
    receipt_date: string | null;
    vendor: string | null;
    category: "materials" | "fuel" | "tools" | "subsistence" | "other";
    amount: number | null;
    status: "pending_review" | "confirmed";
    notes: string | null;
  }[],
): (string | number | null)[][] {
  const rows: (string | number | null)[][] = [
    ["Date", "Vendor", "Category", "Total (£)", "Status", "Notes"],
  ];

  for (const r of receipts) {
    rows.push([
      r.receipt_date ?? "",
      r.vendor ?? "Unknown vendor",
      RECEIPT_CATEGORY_LABEL[r.category],
      r.amount != null ? r.amount.toFixed(2) : "",
      r.status === "confirmed" ? "Confirmed" : "Needs review",
      r.notes ?? "",
    ]);
  }

  const totalGross = receipts.reduce((sum, r) => sum + (r.amount ?? 0), 0);
  rows.push([]);
  rows.push(["", "", "Total", totalGross.toFixed(2), "", ""]);

  return rows;
}

export function companyHeaderRows(
  company: {
    name: string;
    registration_number: string | null;
    address_line1: string | null;
    address_line2: string | null;
    city: string | null;
    postcode: string | null;
    email: string | null;
    phone: string | null;
  },
  reportTitle: string,
  periodLabel: string,
): (string | number | null)[][] {
  const address = [company.address_line1, company.address_line2, company.city, company.postcode]
    .filter(Boolean)
    .join(", ");

  return [
    [company.name],
    ...(company.registration_number ? [[`Company No. ${company.registration_number}`]] : []),
    ...(address ? [[address]] : []),
    ...(company.email || company.phone
      ? [[[company.email, company.phone].filter(Boolean).join(" · ")]]
      : []),
    [],
    [reportTitle],
    [`Period: ${periodLabel}`],
    [`Generated: ${new Date().toLocaleDateString("en-GB")}`],
    [],
  ];
}
