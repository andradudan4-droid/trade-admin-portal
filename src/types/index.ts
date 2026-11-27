export type TimeframePeriod = "year" | "month" | "week";

export type InvoiceStatus = "draft" | "sent" | "paid" | "overdue";

export interface InvoiceItem {
  id: string;
  description: string;
  qty: number;
  unitPrice: number;
  total: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  dateIssued: string; // YYYY-MM-DD
  jobStartDate: string; // YYYY-MM-DD
  billedTo: string;
  clientAddress: string;
  clientPostcode: string;
  clientEmail: string;
  clientPhone: string;
  items: InvoiceItem[];
  subtotal: number;
  total: number; // Flat total (No VAT)
  status: InvoiceStatus;
  bankDetails: {
    bankName: string;
    accountName: string;
    accountNumber: string;
    sortCode: string;
  };
  notes?: string;
}

export type ExpenseCategory =
  | "materials"
  | "tools"
  | "travel_fuel"
  | "subcontractor"
  | "insurance_admin";

export interface ExpenseReceipt {
  id: string;
  date: string; // YYYY-MM-DD
  merchant: string;
  category: ExpenseCategory;
  description: string;
  grossAmount: number; // Total amount paid (No VAT breakdown)
  hmrcBox: string;
  receiptImage?: string;
  paymentMethod: string;
}

export interface Lead {
  id: string;
  customerName: string;
  phone: string;
  email: string;
  address: string;
  postcode: string;
  projectType: string;
  estimatedBudget: number;
  status: "new" | "contacted" | "site_visit_scheduled" | "quote_sent" | "won" | "lost";
  dateReceived: string;
  notes: string;
}

export interface FinancialStats {
  grossEarnings: number;
  totalSpendings: number;
  netProfit: number;
  profitMarginPercent: number;
  corporationTaxEstimate: number; // 19% small business corporation tax reserve
  outstandingAmount: number;
  paidInvoicesCount: number;
  unpaidInvoicesCount: number;
  materialSpendTotal: number;
  labourRevenueTotal: number;
  materialRatioPercent: number;
}
