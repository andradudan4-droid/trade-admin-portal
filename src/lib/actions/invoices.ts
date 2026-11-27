"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getResendClient, RESEND_FROM } from "@/lib/resend";
import { renderInvoicePdf } from "@/lib/pdf/render-invoice-pdf";
import type { Company, Invoice, InvoiceLineItem, Lead } from "@/lib/types";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export type InvoiceLineItemsInput = {
  lineItems: InvoiceLineItem[];
  dueDate: string | null;
  jobStartDate: string | null;
  notes: string | null;
};

export type CreateInvoiceInput = InvoiceLineItemsInput & { leadId: string };

function computeTotals(lineItems: InvoiceLineItem[]) {
  const subtotal = lineItems.reduce((sum, item) => sum + item.quantity * item.unit_price, 0);
  return { subtotal: Math.round(subtotal * 100) / 100, total: Math.round(subtotal * 100) / 100 };
}

function validateLineItems(lineItems: InvoiceLineItem[]) {
  const validItems = lineItems.filter((item) => item.description.trim() && item.quantity > 0);
  if (validItems.length === 0) throw new Error("Add at least one line item.");
  return validItems;
}

async function getCompanyForInvoice(
  supabase: Awaited<ReturnType<typeof createClient>>,
  companyId: string,
) {
  const { data: company, error } = await supabase
    .from("companies")
    .select("*")
    .eq("id", companyId)
    .single<Company>();
  if (error || !company) throw new Error("Company details not found.");
  return company;
}

export async function createInvoice(input: CreateInvoiceInput): Promise<{ id: string }> {
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from("profiles")
    .select("company_id")
    .single();
  if (!profile) throw new Error("No company linked to this account.");

  const validItems = validateLineItems(input.lineItems);

  const { data: lead, error: leadError } = await supabase
    .from("leads")
    .select("*")
    .eq("id", input.leadId)
    .single<Lead>();
  if (leadError || !lead) throw new Error("Customer not found.");

  const { subtotal, total } = computeTotals(validItems);

  const { data: invoiceNumber, error: numberError } = await supabase.rpc(
    "claim_next_invoice_number",
    { p_company_id: profile.company_id },
  );
  if (numberError || !invoiceNumber) {
    throw new Error(numberError?.message ?? "Failed to allocate invoice number.");
  }

  const { data: invoice, error } = await supabase
    .from("invoices")
    .insert({
      company_id: profile.company_id,
      lead_id: lead.id,
      invoice_number: invoiceNumber,
      customer_name: `${lead.first_name} ${lead.last_name ?? ""}`.trim(),
      customer_email: lead.email,
      customer_address_line1: lead.address_line1,
      customer_address_line2: lead.address_line2,
      customer_city: lead.city,
      customer_postcode: lead.postcode,
      line_items: validItems,
      subtotal,
      vat_rate: 0,
      vat_amount: 0,
      total,
      notes: input.notes,
      due_date: input.dueDate,
      job_start_date: input.jobStartDate,
    })
    .select("id")
    .single();

  if (error || !invoice) throw new Error(error?.message ?? "Failed to create invoice.");

  revalidatePath("/");
  return { id: invoice.id };
}

export type CreateDirectInvoiceInput = {
  customerName: string;
  customerEmail: string | null;
  customerAddressLine1: string | null;
  customerCityPostcode: string | null;
  lineItems: InvoiceLineItem[];
  status: "draft" | "sent";
  jobStartDate: string | null;
  notes: string | null;
};

/** Create an invoice from directly-entered customer details (no linked lead). */
export async function createDirectInvoice(
  input: CreateDirectInvoiceInput,
): Promise<{ id: string; invoiceNumber: string }> {
  const supabase = await createClient();

  const { data: profile } = await supabase.from("profiles").select("company_id").single();
  if (!profile) throw new Error("No company linked to this account.");

  const validItems = validateLineItems(input.lineItems);
  const { subtotal, total } = computeTotals(validItems);

  const { data: invoiceNumber, error: numberError } = await supabase.rpc(
    "claim_next_invoice_number",
    { p_company_id: profile.company_id },
  );
  if (numberError || !invoiceNumber) {
    throw new Error(numberError?.message ?? "Failed to allocate invoice number.");
  }

  const { data: invoice, error } = await supabase
    .from("invoices")
    .insert({
      company_id: profile.company_id,
      lead_id: null,
      invoice_number: invoiceNumber,
      customer_name: input.customerName,
      customer_email: input.customerEmail,
      customer_address_line1: input.customerAddressLine1,
      customer_city: input.customerCityPostcode,
      line_items: validItems,
      subtotal,
      vat_rate: 0,
      vat_amount: 0,
      total,
      status: input.status,
      notes: input.notes,
      job_start_date: input.jobStartDate,
    })
    .select("id, invoice_number")
    .single();

  if (error || !invoice) throw new Error(error?.message ?? "Failed to create invoice.");

  revalidatePath("/");
  return { id: invoice.id, invoiceNumber: invoice.invoice_number };
}

export async function updateInvoice(invoiceId: string, input: InvoiceLineItemsInput) {
  const supabase = await createClient();

  const validItems = validateLineItems(input.lineItems);
  const { subtotal, total } = computeTotals(validItems);

  const { error } = await supabase
    .from("invoices")
    .update({
      line_items: validItems,
      subtotal,
      vat_rate: 0,
      vat_amount: 0,
      total,
      notes: input.notes,
      due_date: input.dueDate,
      job_start_date: input.jobStartDate,
      updated_at: new Date().toISOString(),
    })
    .eq("id", invoiceId);

  if (error) throw new Error(error.message);

  revalidatePath("/");
}

function bankDetailsHtmlFor(company: Company): string {
  return company.bank_name || company.bank_account_number
    ? `<p>You can pay by bank transfer:<br/>
       ${company.bank_name ? `Bank: ${escapeHtml(company.bank_name)}<br/>` : ""}
       ${company.bank_account_name ? `Account name: ${escapeHtml(company.bank_account_name)}<br/>` : ""}
       ${company.bank_account_number ? `Account number: ${escapeHtml(company.bank_account_number)}<br/>` : ""}
       ${company.bank_sort_code ? `Sort code: ${escapeHtml(company.bank_sort_code)}` : ""}
       </p>`
    : "";
}

export async function sendInvoice(invoiceId: string, overrideEmail?: string) {
  const supabase = await createClient();

  const { data: invoice, error } = await supabase
    .from("invoices")
    .select("*")
    .eq("id", invoiceId)
    .single<Invoice>();
  if (error || !invoice) throw new Error("Invoice not found.");

  const recipientEmail = overrideEmail?.trim() || invoice.customer_email;
  if (!recipientEmail) {
    throw new Error("This customer has no email address on file.");
  }

  const company = await getCompanyForInvoice(supabase, invoice.company_id);

  const pdfBuffer = await renderInvoicePdf(invoice, company);

  const bankDetailsHtml = bankDetailsHtmlFor(company);

  const notesHtml = invoice.notes
    ? `<p>${escapeHtml(invoice.notes).replace(/\n/g, "<br/>")}</p>`
    : "";

  const resend = getResendClient();
  const { data: sent, error: sendError } = await resend.emails.send({
    from: `${company.name} <${RESEND_FROM}>`,
    replyTo: company.email ?? undefined,
    to: recipientEmail,
    subject: `Invoice ${invoice.invoice_number} from ${company.name}`,
    html: `
      <p>Hi ${escapeHtml(invoice.customer_name)},</p>
      <p>Thank you so much for choosing ${escapeHtml(company.name)}. Please find attached
      invoice <strong>${invoice.invoice_number}</strong> for
      <strong>£${invoice.total.toFixed(2)}</strong>.</p>
      ${notesHtml}
      ${bankDetailsHtml}
      <p>If you have any questions at all, just reply to this email.</p>
      <p>Thanks again,<br/>${escapeHtml(company.name)}</p>
    `,
    attachments: [
      {
        filename: `${invoice.invoice_number}.pdf`,
        content: pdfBuffer,
      },
    ],
  });

  await supabase.from("invoice_emails").insert({
    invoice_id: invoice.id,
    company_id: invoice.company_id,
    recipient_email: recipientEmail,
    resend_message_id: sent?.id ?? null,
    status: sendError ? "failed" : "sent",
  });

  if (sendError) {
    throw new Error(sendError.message);
  }

  if (invoice.status === "draft") {
    await supabase.from("invoices").update({ status: "sent" }).eq("id", invoice.id);
  }

  revalidatePath("/");
}

/** A separate, reminder-toned email for an invoice that's already out and
 *  overdue/unpaid — distinct from `sendInvoice` (the original dispatch),
 *  so a chase doesn't read like the invoice is being sent for the first
 *  time. Doesn't re-attach the PDF or touch status; it's just a nudge. */
export async function sendPaymentReminder(invoiceId: string, overrideEmail?: string) {
  const supabase = await createClient();

  const { data: invoice, error } = await supabase
    .from("invoices")
    .select("*")
    .eq("id", invoiceId)
    .single<Invoice>();
  if (error || !invoice) throw new Error("Invoice not found.");

  if (invoice.status === "paid") {
    throw new Error("This invoice is already marked paid.");
  }

  const recipientEmail = overrideEmail?.trim() || invoice.customer_email;
  if (!recipientEmail) {
    throw new Error("This customer has no email address on file.");
  }

  const company = await getCompanyForInvoice(supabase, invoice.company_id);
  const bankDetailsHtml = bankDetailsHtmlFor(company);

  const resend = getResendClient();
  const { data: sent, error: sendError } = await resend.emails.send({
    from: `${company.name} <${RESEND_FROM}>`,
    replyTo: company.email ?? undefined,
    to: recipientEmail,
    subject: `Payment reminder — Invoice ${invoice.invoice_number} (${company.name})`,
    html: `
      <p>Hi ${escapeHtml(invoice.customer_name)},</p>
      <p>Just a friendly reminder that invoice <strong>${invoice.invoice_number}</strong> for
      <strong>£${invoice.total.toFixed(2)}</strong> is still outstanding.</p>
      ${bankDetailsHtml}
      <p>If you've already paid this, please ignore this message — and thank you. If not, we'd
      really appreciate it if you could settle it when you get a chance.</p>
      <p>If anything's wrong or you have any questions, just reply to this email.</p>
      <p>Thanks,<br/>${escapeHtml(company.name)}</p>
    `,
  });

  await supabase.from("invoice_emails").insert({
    invoice_id: invoice.id,
    company_id: invoice.company_id,
    recipient_email: recipientEmail,
    resend_message_id: sent?.id ?? null,
    status: sendError ? "failed" : "sent",
  });

  if (sendError) {
    throw new Error(sendError.message);
  }
}

export async function markInvoicePaid(invoiceId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("invoices")
    .update({ status: "paid", paid_at: new Date().toISOString() })
    .eq("id", invoiceId);
  if (error) throw new Error(error.message);
  revalidatePath("/");
}

export async function deleteInvoice(invoiceId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("invoices").delete().eq("id", invoiceId);
  if (error) throw new Error(error.message);
  revalidatePath("/");
}
