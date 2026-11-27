export type LeadSource = "website" | "phone" | "whatsapp" | "referral" | "manual";
export type LeadStatus =
  | "new"
  | "contacted"
  | "site_visit_scheduled"
  | "quote_sent"
  | "won"
  | "lost";

export type Lead = {
  id: string;
  company_id: string;
  first_name: string;
  last_name: string | null;
  email: string | null;
  phone: string | null;
  address_line1: string | null;
  address_line2: string | null;
  city: string | null;
  postcode: string | null;
  source: LeadSource;
  status: LeadStatus;
  message: string | null;
  created_at: string;
  updated_at: string;
};

export type InvoiceStatus = "draft" | "sent" | "paid" | "void";

export type InvoiceLineItem = {
  description: string;
  quantity: number;
  unit_price: number;
};

export type Invoice = {
  id: string;
  company_id: string;
  lead_id: string | null;
  invoice_number: string;
  customer_name: string;
  customer_email: string | null;
  customer_address_line1: string | null;
  customer_address_line2: string | null;
  customer_city: string | null;
  customer_postcode: string | null;
  line_items: InvoiceLineItem[];
  subtotal: number;
  vat_rate: number;
  vat_amount: number;
  total: number;
  status: InvoiceStatus;
  notes: string | null;
  due_date: string | null;
  job_start_date: string | null;
  paid_at: string | null;
  stripe_payment_link_id: string | null;
  stripe_payment_link_url: string | null;
  created_at: string;
  updated_at: string;
};

export type Company = {
  id: string;
  name: string;
  owner_name: string | null;
  registration_number: string | null;
  phone: string | null;
  email: string | null;
  address_line1: string | null;
  address_line2: string | null;
  city: string | null;
  postcode: string | null;
  bank_name: string | null;
  bank_account_name: string | null;
  bank_account_number: string | null;
  bank_sort_code: string | null;
  next_invoice_number: number;
  calendar_feed_token: string;
  created_at: string;
};

export type JobStatus = "scheduled" | "completed" | "cancelled";

export type Job = {
  id: string;
  company_id: string;
  lead_id: string | null;
  title: string;
  location: string | null;
  starts_at: string;
  ends_at: string;
  all_day: boolean;
  status: JobStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type ReceiptCategory = "materials" | "fuel" | "tools" | "subsistence" | "other";
export type ReceiptStatus = "pending_review" | "confirmed";

export type Receipt = {
  id: string;
  company_id: string;
  job_id: string | null;
  vendor: string | null;
  receipt_date: string | null;
  amount: number | null;
  vat_amount: number | null;
  category: ReceiptCategory;
  notes: string | null;
  image_path: string | null;
  status: ReceiptStatus;
  created_at: string;
  updated_at: string;
};

export type InvoiceEmail = {
  id: string;
  invoice_id: string;
  company_id: string;
  recipient_email: string;
  resend_message_id: string | null;
  status: "sent" | "failed";
  created_at: string;
};

export type EstimatorAttachment = {
  path: string;
  mime_type: string;
};

export type EstimatorMessage = {
  id: string;
  company_id: string;
  role: "user" | "assistant";
  content: string | null;
  attachments: EstimatorAttachment[];
  created_at: string;
};
