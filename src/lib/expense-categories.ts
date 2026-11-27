import type { ExpenseCategory } from "@/types";
import type { ReceiptCategory as DbReceiptCategory } from "@/lib/types";

/**
 * Single source of truth for expense-category display info and the
 * UI-category ↔ DB-category conversion. This used to be copy-pasted
 * (with slightly different shapes) across real-data.ts, receipts-vault.tsx,
 * receipt-camera-modal.tsx, and admin-page-client.tsx — any of those could
 * drift out of sync with the others. Everything reads from here now.
 */

export const CATEGORY_LABEL: Record<ExpenseCategory, string> = {
  materials: "Materials",
  tools: "Tools & Equipment",
  travel_fuel: "Travel & Fuel",
  subcontractor: "Subcontractor",
  insurance_admin: "Insurance & Admin",
};

/** HMRC SA103F box, keyed by the UI-facing category (what every form lets
 *  the user pick). */
export const HMRC_BOX_BY_CATEGORY: Record<ExpenseCategory, string> = {
  materials: "Box 11: Cost of Sales & Materials",
  tools: "Box 18: Tools & Equipment",
  travel_fuel: "Box 19: Motor expenses / Fuel",
  subcontractor: "Box 12: Subcontractor Costs",
  insurance_admin: "Box 22: Business Insurance",
};

/**
 * The `receipts` table's `category` column only has 5 values (a schema
 * constraint from before the UI grew its own, finer-grained set) — these
 * two maps convert between the two. Note this is lossy in one direction:
 * both "subcontractor" and "insurance_admin" collapse to the DB's "other",
 * so once saved that distinction can't be recovered. If that ever needs
 * fixing for real, it's a migration to widen the DB's category check
 * constraint, not just a code change.
 */
export const UI_TO_DB_CATEGORY: Record<ExpenseCategory, DbReceiptCategory> = {
  materials: "materials",
  tools: "tools",
  travel_fuel: "fuel",
  subcontractor: "other",
  insurance_admin: "other",
};

export const DB_TO_UI_CATEGORY: Record<DbReceiptCategory, ExpenseCategory> = {
  materials: "materials",
  tools: "tools",
  fuel: "travel_fuel",
  subsistence: "travel_fuel",
  other: "insurance_admin",
};

export const CATEGORY_OPTIONS: { value: ExpenseCategory; label: string; hmrcBox: string }[] = (
  Object.keys(CATEGORY_LABEL) as ExpenseCategory[]
).map((value) => ({
  value,
  label: CATEGORY_LABEL[value],
  hmrcBox: HMRC_BOX_BY_CATEGORY[value],
}));
