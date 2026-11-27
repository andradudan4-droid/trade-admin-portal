"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import {
  X,
  Printer,
  Mail,
  CheckCircle2,
  Send,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import { Invoice } from "@/types";
import type { Company } from "@/lib/types";

interface InvoiceModalProps {
  invoice: Invoice | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdateStatus: (id: string, status: Invoice["status"]) => void;
  onSend: (id: string, recipientEmail: string) => Promise<void>;
  onChasePayment: (id: string, recipientEmail: string) => Promise<void>;
  onDelete: (id: string) => void;
  company: Company | null;
}

export function InvoiceModal({
  invoice,
  isOpen,
  onClose,
  onUpdateStatus,
  onSend,
  onChasePayment,
  onDelete,
  company,
}: InvoiceModalProps) {
  const [isSending, setIsSending] = useState(false);
  const [sendSuccess, setSendSuccess] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [isChasing, setIsChasing] = useState(false);
  const [chaseSuccess, setChaseSuccess] = useState(false);
  const [chaseError, setChaseError] = useState<string | null>(null);
  const [recipientEmail, setRecipientEmail] = useState(invoice?.clientEmail ?? "");
  const [showEmailInput, setShowEmailInput] = useState(false);

  // The invoice prop changes as different rows are opened, but this modal
  // stays mounted — reset the recipient field each time so it doesn't keep
  // showing a previous invoice's email (or a stale placeholder).
  useEffect(() => {
    setRecipientEmail(invoice?.clientEmail ?? "");
    setSendError(null);
    setSendSuccess(false);
    setChaseError(null);
    setChaseSuccess(false);
  }, [invoice?.id, invoice?.clientEmail]);

  if (!isOpen || !invoice) return null;

  const handleSendEmail = async () => {
    if (!recipientEmail.trim()) {
      setSendError("Enter a recipient email address.");
      return;
    }
    setIsSending(true);
    setSendError(null);
    try {
      await onSend(invoice.id, recipientEmail.trim());
      setSendSuccess(true);
      setTimeout(() => {
        setSendSuccess(false);
        setShowEmailInput(false);
      }, 3000);
    } catch (e) {
      setSendError(e instanceof Error ? e.message : "Failed to send invoice.");
    } finally {
      setIsSending(false);
    }
  };

  const handleChasePayment = async () => {
    if (!recipientEmail.trim()) {
      setChaseError("Enter a recipient email address.");
      return;
    }
    setIsChasing(true);
    setChaseError(null);
    try {
      await onChasePayment(invoice.id, recipientEmail.trim());
      setChaseSuccess(true);
      setTimeout(() => setChaseSuccess(false), 3000);
    } catch (e) {
      setChaseError(e instanceof Error ? e.message : "Failed to send reminder.");
    } finally {
      setIsChasing(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-[#121216] rounded-2xl border border-[#272732] shadow-2xl overflow-hidden my-8">
        {/* Top Control Bar — the close button lives in its own row, never
            sharing space with the action buttons below, so it can never be
            pushed off-screen no matter how many of those wrap or overflow
            on a narrow phone. */}
        <div className="flex items-center justify-between px-6 py-3 border-b border-[#272732] bg-[#18181e]">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-bold text-sm text-[#f4f4f7] flex-shrink-0">
              {invoice.invoiceNumber}
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold flex-shrink-0 ${
                invoice.status === "paid"
                  ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                  : invoice.status === "sent"
                  ? "bg-sky-500/20 text-sky-400 border border-sky-500/30"
                  : "bg-amber-500/20 text-amber-400 border border-amber-500/30"
              }`}
            >
              Status: {invoice.status.toUpperCase()}
            </span>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-[#9494a6] hover:text-[#f4f4f7] hover:bg-[#272732] rounded-lg transition-colors flex-shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 px-6 py-3 border-b border-[#272732] bg-[#18181e]">
          {invoice.status !== "paid" ? (
            <button
              onClick={() => onUpdateStatus(invoice.id, "paid")}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-all shadow-sm"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Mark Paid</span>
            </button>
          ) : (
            <button
              onClick={() => onUpdateStatus(invoice.id, "sent")}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#272732] hover:bg-[#3f3f50] text-[#9494a6] text-xs font-medium transition-all"
            >
              Revert to Unpaid
            </button>
          )}

          <button
            onClick={() => setShowEmailInput(!showEmailInput)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#f1b844] hover:bg-[#fde68a] text-[#09090b] text-xs font-bold transition-all shadow-sm"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Email Customer</span>
          </button>

          {invoice.status !== "draft" && invoice.status !== "paid" && (
            <button
              onClick={() => setShowEmailInput(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-xs font-semibold transition-all"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Chase Payment</span>
            </button>
          )}

          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1e1e26] hover:bg-[#272732] text-[#f4f4f7] text-xs font-medium border border-[#272732] transition-all"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print / PDF</span>
          </button>

          <button
            onClick={() => onDelete(invoice.id)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1e1e26] hover:bg-rose-500/20 text-[#9494a6] hover:text-rose-400 text-xs font-medium border border-[#272732] transition-all"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete</span>
          </button>
        </div>

        {/* Email Dispatch Drawer (if toggled) */}
        {showEmailInput && (
          <div className="p-4 bg-[#18181e] border-b border-[#272732] flex flex-col sm:flex-row items-center justify-between gap-3 animate-in fade-in duration-200">
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Mail className="w-4 h-4 text-[#f1b844] flex-shrink-0" />
              <span className="text-xs text-[#f4f4f7] font-medium whitespace-nowrap">
                Recipient Email:
              </span>
              <input
                type="email"
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
                placeholder="customer@example.com"
                className="bg-[#09090b] border border-[#272732] rounded-lg px-3 py-1 text-xs text-[#f4f4f7] focus:outline-none focus:border-[#f1b844] w-full sm:w-64"
              />
            </div>
            <div className="flex flex-col items-end gap-1.5 w-full sm:w-auto">
              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                {sendSuccess ? (
                  <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4" />
                    Invoice dispatched to {recipientEmail}!
                  </span>
                ) : (
                  <button
                    onClick={handleSendEmail}
                    disabled={isSending}
                    className="px-4 py-1.5 bg-[#f1b844] hover:bg-[#fde68a] text-[#09090b] text-xs font-bold rounded-lg shadow-sm flex items-center gap-1.5 transition-all disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {isSending ? "Sending Secure Email..." : "Send Invoice Now"}
                  </button>
                )}

                {invoice.status !== "draft" && invoice.status !== "paid" && (
                  chaseSuccess ? (
                    <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" />
                      Reminder sent!
                    </span>
                  ) : (
                    <button
                      onClick={handleChasePayment}
                      disabled={isChasing}
                      className="px-4 py-1.5 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-xs font-bold rounded-lg flex items-center gap-1.5 transition-all disabled:opacity-50"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      {isChasing ? "Sending Reminder..." : "Chase Payment"}
                    </button>
                  )
                )}
              </div>
              {sendError && <span className="text-xs text-rose-400 font-medium">{sendError}</span>}
              {chaseError && <span className="text-xs text-rose-400 font-medium">{chaseError}</span>}
            </div>
          </div>
        )}

        {/* THE PIXEL-PERFECT INVOICE SHEET (NO VAT) */}
        <div className="p-3 sm:p-8 bg-neutral-900 overflow-y-auto max-h-[calc(85vh-80px)] flex justify-center">
          <div
            id="printable-invoice"
            className="w-full max-w-[760px] bg-white text-neutral-900 rounded-lg shadow-2xl p-4 sm:p-10 font-sans relative"
          >
            {/* Header: Title Left, Company Info Right on a wide screen —
                stacked on a phone, where side-by-side left the big INVOICE
                heading and the multi-line right-aligned company block
                fighting over ~230px and wrapping mid-word. */}
            <div className="flex flex-col sm:flex-row sm:justify-between items-start gap-4">
              <div>
                <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-neutral-900 font-sans">
                  INVOICE
                </h1>
              </div>
              <div className="flex flex-col items-start sm:items-end text-left sm:text-right">
                <div className="relative w-16 h-16 rounded-full overflow-hidden mb-2 border border-neutral-300">
                  <Image
                    src="/logo.png"
                    alt={company?.name ?? "Company logo"}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                </div>
                <div className="text-sm font-bold text-neutral-900">
                  {company?.name ?? "Your Company"}
                </div>
                {[company?.address_line1, company?.address_line2, company?.city, company?.postcode]
                  .filter(Boolean)
                  .join(", ") && (
                  <div className="text-xs text-neutral-600 mt-0.5">
                    {[company?.address_line1, company?.address_line2, company?.city, company?.postcode]
                      .filter(Boolean)
                      .join(", ")}
                  </div>
                )}
                {company?.phone && <div className="text-xs text-neutral-600">Phone: {company.phone}</div>}
                {company?.email && <div className="text-xs text-neutral-600">Email: {company.email}</div>}
                {company?.owner_name && (
                  <div className="text-xs text-neutral-600 font-medium">{company.owner_name}</div>
                )}
                {company?.registration_number && (
                  <div className="text-xs text-neutral-600">Reg No. {company.registration_number}</div>
                )}
              </div>
            </div>

            {/* Bill To & Date Details — one column of content, so this
                doesn't need to be a 2-col grid; that left half the row
                unused and squeezed this text into the other half on a
                phone, wrapping much more than the space actually required. */}
            <div className="mt-8 text-xs">
              <div className="space-y-4">
                <div>
                  <div className="font-bold text-neutral-500 uppercase tracking-wider text-[10px]">
                    DATE ISSUED
                  </div>
                  <div className="font-medium text-neutral-900 mt-0.5">
                    {invoice.dateIssued}
                  </div>
                </div>

                <div>
                  <div className="font-bold text-neutral-500 uppercase tracking-wider text-[10px]">
                    BILLED TO
                  </div>
                  <div className="font-semibold text-neutral-900 mt-0.5 text-sm">
                    {invoice.billedTo}
                  </div>
                </div>

                <div>
                  <div className="font-bold text-neutral-500 uppercase tracking-wider text-[10px]">
                    ADDRESS
                  </div>
                  <div className="font-medium text-neutral-900 mt-0.5">
                    {invoice.clientAddress}
                    <br />
                    {invoice.clientPostcode}
                  </div>
                </div>

                <div>
                  <div className="font-bold text-neutral-500 uppercase tracking-wider text-[10px]">
                    JOB START DATE
                  </div>
                  <div className="font-medium text-neutral-900 mt-0.5">
                    {invoice.jobStartDate}
                  </div>
                </div>
              </div>
            </div>

            {/* Payments Table (NO VAT) */}
            <div className="mt-8">
              <div className="font-bold text-[11px] uppercase tracking-wider text-neutral-600 pb-2">
                PAYMENT(S)
              </div>
              {/* A long line-item description can still want more width than
                  a phone has — scope any overflow to this table alone
                  rather than letting it widen (and clip) the whole sheet. */}
              <div className="overflow-x-auto">
                <table className="w-full text-xs min-w-[420px]">
                  <thead>
                    <tr className="border-b border-neutral-200 text-neutral-500 uppercase text-[10px]">
                      <th className="py-2 text-left font-bold w-3/5">DESCRIPTION</th>
                      <th className="py-2 text-center font-bold">QTY</th>
                      <th className="py-2 text-right font-bold">UNIT PRICE</th>
                      <th className="py-2 text-right font-bold">TOTAL</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {invoice.items.map((item) => (
                      <tr key={item.id} className="bg-amber-50/40">
                        <td className="py-3 pr-4 font-medium text-neutral-800">
                          {item.description}
                        </td>
                        <td className="py-3 text-center text-neutral-700">
                          {item.qty}
                        </td>
                        <td className="py-3 text-right text-neutral-700">
                          £{item.unitPrice.toFixed(2)}
                        </td>
                        <td className="py-3 text-right font-semibold text-neutral-900">
                          £{item.total.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Subtotal & Total (NO VAT) */}
              <div className="mt-4 flex flex-col items-end text-xs space-y-1.5 pr-2">
                <div className="flex justify-between w-48 text-neutral-600">
                  <span>Subtotal</span>
                  <span className="font-semibold text-neutral-800">
                    £{invoice.subtotal.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between w-56 text-base font-bold text-[#b8860b] pt-2 border-t border-neutral-200">
                  <span className="uppercase tracking-wider text-neutral-900">TOTAL</span>
                  <span>£{invoice.total.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Pay By Bank Transfer Box (bank details from Settings) */}
            <div className="mt-10 pt-6 border-t border-neutral-200">
              <div className="font-bold text-xs uppercase tracking-wider text-neutral-900 mb-2">
                PAY BY BANK TRANSFER
              </div>
              {/* w-full on mobile — a fixed min-w-[280px] didn't fit this
                  sheet's own narrow content column on a phone and quietly
                  overflowed past the modal's clipped edge. */}
              <div className="text-xs text-neutral-700 space-y-0.5 bg-neutral-50 p-4 rounded-lg border border-neutral-200 w-full sm:w-fit sm:min-w-[280px]">
                <div>
                  <span className="text-neutral-500">Bank:</span>{" "}
                  <span className="font-semibold">{invoice.bankDetails.bankName}</span>
                </div>
                <div>
                  <span className="text-neutral-500">Account name:</span>{" "}
                  <span className="font-semibold">{invoice.bankDetails.accountName}</span>
                </div>
                <div>
                  <span className="text-neutral-500">Account number:</span>{" "}
                  <span className="font-semibold">{invoice.bankDetails.accountNumber}</span>
                </div>
                <div>
                  <span className="text-neutral-500">Sort code:</span>{" "}
                  <span className="font-semibold">{invoice.bankDetails.sortCode}</span>
                </div>
              </div>
            </div>

            {/* Notes (this is the same text that goes out in the email) */}
            {invoice.notes && (
              <div className="mt-8 text-xs text-neutral-700 space-y-1 whitespace-pre-line">
                {invoice.notes}
              </div>
            )}

            {/* Bottom Footer Details */}
            {(company?.phone || company?.email) && (
              <div className="mt-12 pt-4 border-t border-neutral-200 flex justify-center gap-6 text-[11px] text-neutral-500">
                {company?.phone && <span>{company.phone}</span>}
                {company?.email && <span>{company.email}</span>}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
