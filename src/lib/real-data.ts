import "server-only";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import type { Invoice, ExpenseReceipt, Lead } from "@/types";
import type {
  Invoice as DbInvoice,
  Receipt as DbReceipt,
  Lead as DbLead,
  Job as DbJob,
  Company,
} from "@/lib/types";
import type { ScheduledJob } from "@/components/calendar/schedule-view";
import { HMRC_BOX_BY_CATEGORY, DB_TO_UI_CATEGORY } from "@/lib/expense-categories";

function mapInvoiceStatus(inv: DbInvoice): Invoice["status"] {
  if (inv.status === "paid") return "paid";
  if (inv.status === "draft") return "draft";
  if (inv.status === "void") return "draft";
  // "sent" — overdue if past its due date and still unpaid
  if (inv.due_date && new Date(inv.due_date) < new Date()) return "overdue";
  return "sent";
}

export function toViewInvoice(inv: DbInvoice, company: Company | null): Invoice {
  return {
    id: inv.id,
    invoiceNumber: inv.invoice_number,
    dateIssued: inv.created_at.slice(0, 10),
    jobStartDate: inv.job_start_date ?? inv.created_at.slice(0, 10),
    billedTo: inv.customer_name,
    clientAddress: [inv.customer_address_line1, inv.customer_address_line2]
      .filter(Boolean)
      .join(", "),
    clientPostcode: [inv.customer_city, inv.customer_postcode].filter(Boolean).join(", "),
    clientEmail: inv.customer_email ?? "",
    clientPhone: "",
    items: inv.line_items.map((li, i) => ({
      id: `${inv.id}-item-${i}`,
      description: li.description,
      qty: li.quantity,
      unitPrice: li.unit_price,
      total: li.quantity * li.unit_price,
    })),
    subtotal: inv.subtotal,
    total: inv.total,
    status: mapInvoiceStatus(inv),
    bankDetails: {
      bankName: company?.bank_name ?? "",
      accountName: company?.bank_account_name ?? "",
      accountNumber: company?.bank_account_number ?? "",
      sortCode: company?.bank_sort_code ?? "",
    },
    notes: inv.notes ?? undefined,
  };
}

export function toViewReceipt(r: DbReceipt, imageUrl: string | null): ExpenseReceipt {
  const category = DB_TO_UI_CATEGORY[r.category] ?? "insurance_admin";
  return {
    id: r.id,
    date: r.receipt_date ?? r.created_at.slice(0, 10),
    merchant: r.vendor ?? "Unknown vendor",
    category,
    description: r.notes ?? "",
    grossAmount: r.amount ?? 0,
    hmrcBox: HMRC_BOX_BY_CATEGORY[category],
    receiptImage: imageUrl ?? undefined,
    paymentMethod: "Card",
  };
}

export function toViewLead(l: DbLead): Lead {
  return {
    id: l.id,
    customerName: `${l.first_name} ${l.last_name ?? ""}`.trim(),
    phone: l.phone ?? "",
    email: l.email ?? "",
    address: [l.address_line1, l.address_line2, l.city].filter(Boolean).join(", "),
    postcode: l.postcode ?? "",
    projectType: l.message ?? "",
    estimatedBudget: 0,
    status: l.status,
    dateReceived: l.created_at.slice(0, 10),
    notes: l.message ?? "",
  };
}

export function toViewJob(job: DbJob, leads: DbLead[]): ScheduledJob {
  const lead = job.lead_id ? leads.find((l) => l.id === job.lead_id) : undefined;
  const now = new Date();
  const starts = new Date(job.starts_at);
  const ends = new Date(job.ends_at);

  const status: ScheduledJob["status"] =
    job.status === "cancelled"
      ? "cancelled"
      : job.status === "completed"
        ? "completed"
        : starts <= now && now <= ends
          ? "in_progress"
          : "upcoming";

  return {
    id: job.id,
    client: lead ? `${lead.first_name} ${lead.last_name ?? ""}`.trim() : job.title,
    address: job.location ?? "",
    phone: lead?.phone ?? "",
    startDate: job.starts_at.slice(0, 10),
    endDate: job.ends_at.slice(0, 10),
    status,
    scope: lead ? job.title : (job.notes ?? job.title),
    accessNotes: lead ? (job.notes ?? "") : "",
  };
}

async function getWebcalUrl(token: string): Promise<string> {
  const h = await headers();
  const host = h.get("host") ?? "localhost:3000";
  // "webcal://" tells phone calendar apps to subscribe immediately when the
  // link is tapped; browsers/curl still fetch it fine over https as a
  // fallback. Localhost has no real webcal handler, so keep it plain http
  // there purely so it's clickable/copyable while testing.
  const scheme = host.startsWith("localhost") ? "http" : "webcal";
  return `${scheme}://${host}/api/calendar/${token}/feed.ics`;
}

export async function getDashboardData() {
  const supabase = await createClient();

  const { data: profile } = await supabase.from("profiles").select("company_id").single();
  if (!profile) {
    return { invoices: [], expenses: [], leads: [], jobs: [], webcalUrl: "", company: null };
  }

  const [{ data: invoices }, { data: receipts }, { data: leads }, { data: jobs }, { data: company }] =
    await Promise.all([
      supabase
        .from("invoices")
        .select("*")
        .order("created_at", { ascending: false })
        .returns<DbInvoice[]>(),
      supabase
        .from("receipts")
        .select("*")
        .order("created_at", { ascending: false })
        .returns<DbReceipt[]>(),
      supabase
        .from("leads")
        .select("*")
        .order("created_at", { ascending: false })
        .returns<DbLead[]>(),
      supabase
        .from("jobs")
        .select("*")
        .order("starts_at", { ascending: true })
        .returns<DbJob[]>(),
      supabase.from("companies").select("*").eq("id", profile.company_id).single<Company>(),
    ]);

  const receiptUrls = await Promise.all(
    (receipts ?? []).map(async (r) => {
      if (!r.image_path) return null;
      const { data } = await supabase.storage.from("receipts").createSignedUrl(r.image_path, 60 * 60);
      return data?.signedUrl ?? null;
    }),
  );

  const dbLeads = leads ?? [];
  const webcalUrl = company ? await getWebcalUrl(company.calendar_feed_token) : "";

  return {
    invoices: (invoices ?? []).map((inv) => toViewInvoice(inv, company)),
    expenses: (receipts ?? []).map((r, i) => toViewReceipt(r, receiptUrls[i])),
    leads: dbLeads.map(toViewLead),
    jobs: (jobs ?? []).map((j) => toViewJob(j, dbLeads)),
    webcalUrl,
    company,
  };
}
