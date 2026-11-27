"use client";

import React, { useState } from "react";
import { Users, MessageSquareText, Calendar, Settings as SettingsIcon } from "lucide-react";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { MobileNav } from "@/components/layout/mobile-nav";
import { FinancialOverview } from "@/components/dashboard/financial-overview";
import { InvoiceModal } from "@/components/invoices/invoice-modal";
import { NewInvoiceModal } from "@/components/invoices/new-invoice-modal";
import { ReceiptCameraModal } from "@/components/receipts/receipt-camera-modal";
import { ReceiptsVault } from "@/components/receipts/receipts-vault";
import { TradeCopilot } from "@/components/ai/trade-copilot";
import { LeadsPipeline } from "@/components/leads/leads-pipeline";
import { ScheduleView, ScheduledJob } from "@/components/calendar/schedule-view";
import { NewJobInput } from "@/components/calendar/new-job-modal";
import { SettingsPanel } from "@/components/settings/settings-panel";
import { QuoteBuilder } from "@/components/quotes/quote-builder";
import { Invoice, ExpenseReceipt, Lead } from "@/types";
import type { Company } from "@/lib/types";
import { createDirectInvoice, sendInvoice, sendPaymentReminder, markInvoicePaid, deleteInvoice, updateInvoice } from "@/lib/actions/invoices";
import { createManualReceipt, deleteReceipt, updateReceipt } from "@/lib/actions/receipts";
import { updateLeadStatus, deleteLead } from "@/lib/actions/leads";
import { createJob, updateJob, deleteJob } from "@/lib/actions/calendar";
import { UI_TO_DB_CATEGORY } from "@/lib/expense-categories";

export function AdminPageClient({
  initialInvoices,
  initialExpenses,
  initialLeads,
  initialJobs,
  webcalUrl,
  company,
  companyId,
}: {
  initialInvoices: Invoice[];
  initialExpenses: ExpenseReceipt[];
  initialLeads: Lead[];
  initialJobs: ScheduledJob[];
  webcalUrl: string;
  company: Company | null;
  companyId: string;
}) {
  const [currentTab, setCurrentTab] = useState<string>("dashboard");
  const [invoices, setInvoices] = useState<Invoice[]>(initialInvoices);
  const [expenses, setExpenses] = useState<ExpenseReceipt[]>(initialExpenses);
  const [leads, setLeads] = useState<Lead[]>(initialLeads);
  const [jobs, setJobs] = useState<ScheduledJob[]>(initialJobs);
  // Shared between the Overview calendar glance and the full Phone Schedule
  // tab, so tapping a day on one lands you on the same day in the other.
  const [selectedScheduleDate, setSelectedScheduleDate] = useState<string | null>(null);

  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [isNewInvoiceModalOpen, setIsNewInvoiceModalOpen] = useState(false);
  const [isReceiptCameraOpen, setIsReceiptCameraOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);

  // A failed action's error banner is shared across the whole page (it has
  // no per-tab home), so switching tabs without clearing it left a stale
  // "Failed to send invoice" banner following you onto e.g. Settings —
  // looking like Settings itself was broken. Route every nav click through
  // here so leaving the tab where something failed also dismisses the banner.
  const handleSelectTab = (tab: string) => {
    setActionError(null);
    setCurrentTab(tab);
  };

  const handleOpenInvoice = (inv: Invoice) => {
    setSelectedInvoice(inv);
    setIsInvoiceModalOpen(true);
  };

  const handleUpdateInvoiceStatus = (id: string, status: Invoice["status"]) => {
    // Optimistic UI update first…
    setInvoices((prev) => prev.map((inv) => (inv.id === id ? { ...inv, status } : inv)));
    if (selectedInvoice && selectedInvoice.id === id) {
      setSelectedInvoice((prev) => (prev ? { ...prev, status } : null));
    }
    // …then the real write. "sent" happens via handleSendInvoice below (it
    // also emails the PDF); this covers "paid".
    if (status === "paid") {
      markInvoicePaid(id).catch((e) => setActionError(e instanceof Error ? e.message : "Failed to mark paid."));
    }
  };

  const handleSendInvoice = async (id: string, recipientEmail?: string) => {
    await sendInvoice(id, recipientEmail);
    // The server only flips draft -> sent; a resend of an already
    // paid/sent invoice doesn't change its status, so mirror that here
    // rather than always stamping "sent" over a real "paid".
    setInvoices((prev) =>
      prev.map((inv) => (inv.id === id && inv.status === "draft" ? { ...inv, status: "sent" } : inv)),
    );
  };

  const handleChasePayment = async (id: string, recipientEmail: string) => {
    await sendPaymentReminder(id, recipientEmail);
  };

  const handleCreateInvoice = async (newInv: Invoice) => {
    try {
      const [cityPart, postcodePart] = newInv.clientPostcode.split(",").map((s) => s.trim());
      const { id, invoiceNumber } = await createDirectInvoice({
        customerName: newInv.billedTo,
        customerEmail: newInv.clientEmail || null,
        customerAddressLine1: newInv.clientAddress || null,
        customerCityPostcode: [cityPart, postcodePart].filter(Boolean).join(", ") || null,
        lineItems: newInv.items.map((it) => ({
          description: it.description,
          quantity: it.qty,
          unit_price: it.unitPrice,
        })),
        status: newInv.status === "sent" ? "sent" : "draft",
        jobStartDate: newInv.jobStartDate || null,
        notes: newInv.notes ?? null,
      });

      const realInvoice: Invoice = { ...newInv, id, invoiceNumber };
      setInvoices((prev) => [realInvoice, ...prev]);
      setSelectedInvoice(realInvoice);
      setIsInvoiceModalOpen(true);
    } catch (e) {
      // Re-thrown (not just surfaced via the page-level banner) so the
      // New Invoice modal itself can show the error and stay open with
      // what was typed still in it, instead of closing and losing it.
      const message = e instanceof Error ? e.message : "Failed to create invoice.";
      setActionError(message);
      throw new Error(message);
    }
  };

  const handleAddReceipt = async (newReceipt: ExpenseReceipt) => {
    // Receipts created via the camera modal are already saved for real
    // (it uploads + inserts as soon as a photo is picked) — only the
    // manual "add expense" form (fake `exp-...` id) still needs saving.
    if (!newReceipt.id.startsWith("exp-")) {
      setExpenses((prev) => [newReceipt, ...prev]);
      return;
    }

    try {
      const { id } = await createManualReceipt({
        vendor: newReceipt.merchant,
        category: UI_TO_DB_CATEGORY[newReceipt.category] as never,
        receiptDate: newReceipt.date,
        amount: newReceipt.grossAmount,
        notes: newReceipt.description || null,
      });
      setExpenses((prev) => [{ ...newReceipt, id }, ...prev]);
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Failed to save receipt.");
    }
  };

  const handleLeadStatusChange = (id: string, status: Lead["status"]) => {
    setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, status } : l)));
    updateLeadStatus(id, status).catch((e) =>
      setActionError(e instanceof Error ? e.message : "Failed to update lead."),
    );
  };

  const handleDeleteLead = (id: string) => {
    if (!window.confirm("Delete this lead? This can't be undone.")) return;
    const prev = leads;
    setLeads((p) => p.filter((l) => l.id !== id));
    deleteLead(id).catch((e) => {
      setLeads(prev);
      setActionError(e instanceof Error ? e.message : "Failed to delete lead.");
    });
  };

  const handleDeleteInvoice = async (id: string) => {
    if (!window.confirm("Delete this invoice? This can't be undone.")) return;
    const prev = invoices;
    setInvoices((p) => p.filter((inv) => inv.id !== id));
    if (selectedInvoice?.id === id) {
      setIsInvoiceModalOpen(false);
      setSelectedInvoice(null);
    }
    try {
      await deleteInvoice(id);
    } catch (e) {
      setInvoices(prev);
      setActionError(e instanceof Error ? e.message : "Failed to delete invoice.");
    }
  };

  const handleUpdateInvoiceDetails = async (
    id: string,
    input: {
      lineItems: Invoice["items"];
      jobStartDate: string | null;
      notes: string | null;
    },
  ) => {
    await updateInvoice(id, {
      lineItems: input.lineItems.map((it) => ({
        description: it.description,
        quantity: it.qty,
        unit_price: it.unitPrice,
      })),
      dueDate: null,
      jobStartDate: input.jobStartDate,
      notes: input.notes,
    });
    const subtotal = input.lineItems.reduce((sum, it) => sum + it.qty * it.unitPrice, 0);
    setInvoices((prev) =>
      prev.map((inv) =>
        inv.id === id
          ? { ...inv, items: input.lineItems, subtotal, total: subtotal, notes: input.notes ?? undefined }
          : inv,
      ),
    );
  };

  const handleDeleteReceipt = async (id: string) => {
    if (!window.confirm("Delete this receipt? This can't be undone.")) return;
    const prev = expenses;
    setExpenses((p) => p.filter((r) => r.id !== id));
    try {
      await deleteReceipt(id);
    } catch (e) {
      setExpenses(prev);
      setActionError(e instanceof Error ? e.message : "Failed to delete receipt.");
    }
  };

  const handleUpdateReceiptDetails = async (id: string, updated: ExpenseReceipt) => {
    await updateReceipt(id, {
      vendor: updated.merchant,
      receiptDate: updated.date,
      amount: updated.grossAmount,
      category: UI_TO_DB_CATEGORY[updated.category] as never,
      jobId: null,
      notes: updated.description || null,
    });
    setExpenses((prev) => prev.map((r) => (r.id === id ? updated : r)));
  };

  const handleCreateJob = async (input: NewJobInput) => {
    const { id } = await createJob({ ...input, allDay: false });
    const lead = input.leadId ? leads.find((l) => l.id === input.leadId) : undefined;
    const now = new Date();
    const starts = new Date(input.startsAt);
    const ends = new Date(input.endsAt);
    const status: ScheduledJob["status"] = starts <= now && now <= ends ? "in_progress" : "upcoming";

    const newJob: ScheduledJob = {
      id,
      client: lead ? lead.customerName : input.title,
      address: input.location ?? "",
      phone: lead?.phone ?? "",
      startDate: input.startsAt.slice(0, 10),
      endDate: input.endsAt.slice(0, 10),
      status,
      scope: lead ? input.title : (input.notes ?? input.title),
      accessNotes: lead ? (input.notes ?? "") : "",
    };
    setJobs((prev) => [...prev, newJob]);
  };

  const handleUpdateJob = async (jobId: string, input: NewJobInput) => {
    await updateJob(jobId, { ...input, allDay: false });
    const lead = input.leadId ? leads.find((l) => l.id === input.leadId) : undefined;
    const now = new Date();
    const starts = new Date(input.startsAt);
    const ends = new Date(input.endsAt);
    const status: ScheduledJob["status"] = starts <= now && now <= ends ? "in_progress" : "upcoming";

    setJobs((prev) =>
      prev.map((j) =>
        j.id === jobId
          ? {
              ...j,
              client: lead ? lead.customerName : input.title,
              address: input.location ?? "",
              phone: lead?.phone ?? j.phone,
              startDate: input.startsAt.slice(0, 10),
              endDate: input.endsAt.slice(0, 10),
              status,
              scope: lead ? input.title : (input.notes ?? input.title),
              accessNotes: lead ? (input.notes ?? "") : "",
            }
          : j,
      ),
    );
  };

  const handleDeleteJob = async (jobId: string) => {
    await deleteJob(jobId);
    setJobs((prev) => prev.filter((j) => j.id !== jobId));
  };

  const handleLeadToInvoice = (lead: Lead) => {
    const newInv: Invoice = {
      id: `inv-${Date.now()}`,
      invoiceNumber: "",
      dateIssued: new Date().toISOString().slice(0, 10),
      jobStartDate: new Date().toISOString().slice(0, 10),
      billedTo: lead.customerName,
      clientAddress: lead.address,
      clientPostcode: lead.postcode,
      clientEmail: lead.email,
      clientPhone: lead.phone,
      items: [
        {
          id: `item-${Date.now()}`,
          description: lead.projectType || "Decorating work",
          qty: 1,
          unitPrice: lead.estimatedBudget || 0,
          total: lead.estimatedBudget || 0,
        },
      ],
      subtotal: lead.estimatedBudget || 0,
      total: lead.estimatedBudget || 0,
      status: "draft",
      bankDetails: { bankName: "", accountName: "", accountNumber: "", sortCode: "" },
    };
    // Errors already reach the page-level banner via handleCreateInvoice's
    // own setActionError — this call site has no modal of its own to hand
    // the rejection to, so just stop it from becoming an unhandled rejection.
    handleCreateInvoice(newInv).catch(() => {});
  };

  const filteredInvoices = invoices.filter((inv) => {
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    return (
      inv.billedTo.toLowerCase().includes(term) ||
      inv.invoiceNumber.toLowerCase().includes(term) ||
      inv.clientAddress.toLowerCase().includes(term) ||
      inv.clientPostcode.toLowerCase().includes(term)
    );
  });

  return (
    <div className="flex min-h-screen bg-[#09090b] text-[#f4f4f7] selection:bg-[#f1b844] selection:text-[#09090b]">
      <Sidebar currentTab={currentTab} onSelectTab={setCurrentTab} company={company} />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          onOpenAICopilot={() => setCurrentTab("ai-copilot")}
          onOpenSettings={() => setCurrentTab("settings")}
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          company={company}
        />

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto pb-24 md:pb-8">
          {actionError && (
            <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-400 flex items-center justify-between">
              <span>{actionError}</span>
              <button onClick={() => setActionError(null)} className="font-bold">
                ✕
              </button>
            </div>
          )}

          {currentTab === "dashboard" && (
            <FinancialOverview
              invoices={filteredInvoices}
              expenses={expenses}
              jobs={jobs}
              onOpenInvoice={handleOpenInvoice}
              onOpenAIEstimator={() => setCurrentTab("ai-copilot")}
              onOpenSchedule={(dateKey) => {
                setSelectedScheduleDate(dateKey);
                setCurrentTab("calendar");
              }}
              companyName={company?.name ?? "your business"}
            />
          )}

          {currentTab === "invoices" && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <h1 className="text-xl sm:text-2xl font-bold text-[#f4f4f7]">
                  Invoices & Customer Billing
                </h1>
                <button
                  onClick={() => setIsNewInvoiceModalOpen(true)}
                  className="px-4 py-2 bg-[#f1b844] text-[#09090b] text-xs font-bold rounded-xl shadow-goldGlowSm hover:bg-[#fde68a] transition-all"
                >
                  + New Invoice
                </button>
              </div>

              {/* Mobile: stacked cards — a wide table forces sideways scrolling
                  and hides the action buttons off-screen on a phone. */}
              <div className="sm:hidden space-y-3">
                {filteredInvoices.map((inv) => (
                  <div
                    key={inv.id}
                    onClick={() => handleOpenInvoice(inv)}
                    className="trade-card p-4 space-y-3 active:bg-[#18181e] transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-[#f4f4f7]">{inv.invoiceNumber}</div>
                        <div className="text-sm text-[#f4f4f7] mt-0.5">{inv.billedTo}</div>
                        <div className="text-xs text-[#9494a6]">
                          {[inv.clientAddress, inv.clientPostcode].filter(Boolean).join(", ")}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          inv.status === "paid"
                            ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                            : inv.status === "sent"
                              ? "bg-sky-500/15 text-sky-400 border border-sky-500/30"
                              : "bg-rose-500/15 text-rose-400 border border-rose-500/30"
                        }`}
                      >
                        {inv.status.toUpperCase()}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs text-[#9494a6] pt-2 border-t border-[#272732]">
                      <span>{inv.dateIssued}</span>
                      <span className="font-bold text-[#f1b844] text-sm">£{inv.total.toFixed(2)}</span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSendInvoice(inv.id).catch((err) =>
                            setActionError(err instanceof Error ? err.message : "Failed to send invoice."),
                          );
                        }}
                        className="py-2 bg-[#18181e] active:bg-[#f1b844] active:text-[#09090b] text-[#f1b844] border border-[#272732] rounded-lg text-xs font-semibold transition-all"
                      >
                        Send
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingInvoice(inv);
                          setIsNewInvoiceModalOpen(true);
                        }}
                        className="py-2 bg-[#18181e] text-[#9494a6] border border-[#272732] rounded-lg text-xs font-semibold transition-all"
                      >
                        Edit
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteInvoice(inv.id);
                        }}
                        className="py-2 bg-[#18181e] text-rose-400 border border-[#272732] rounded-lg text-xs font-semibold transition-all"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop / tablet: full table */}
              <div className="trade-card p-4 sm:p-5 hidden sm:block">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="text-[#9494a6] border-b border-[#272732] pb-2">
                        <th className="py-2.5 font-semibold">Invoice #</th>
                        <th className="py-2.5 font-semibold">Customer</th>
                        <th className="py-2.5 font-semibold">Date Issued</th>
                        <th className="py-2.5 font-semibold">Subtotal</th>
                        <th className="py-2.5 font-semibold">Total</th>
                        <th className="py-2.5 font-semibold">Status</th>
                        <th className="py-2.5 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#272732]">
                      {filteredInvoices.map((inv) => (
                        <tr
                          key={inv.id}
                          className="hover:bg-[#18181e] cursor-pointer transition-colors"
                          onClick={() => handleOpenInvoice(inv)}
                        >
                          <td className="py-3 font-semibold text-[#f4f4f7]">{inv.invoiceNumber}</td>
                          <td className="py-3">
                            <div className="font-medium text-[#f4f4f7]">{inv.billedTo}</div>
                            <div className="text-[11px] text-[#9494a6]">
                              {[inv.clientAddress, inv.clientPostcode].filter(Boolean).join(", ")}
                            </div>
                          </td>
                          <td className="py-3 text-[#9494a6]">{inv.dateIssued}</td>
                          <td className="py-3 text-[#f4f4f7]">£{inv.subtotal.toFixed(2)}</td>
                          <td className="py-3 font-bold text-[#f1b844]">£{inv.total.toFixed(2)}</td>
                          <td className="py-3">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                inv.status === "paid"
                                  ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                                  : inv.status === "sent"
                                    ? "bg-sky-500/15 text-sky-400 border border-sky-500/30"
                                    : "bg-rose-500/15 text-rose-400 border border-rose-500/30"
                              }`}
                            >
                              {inv.status.toUpperCase()}
                            </span>
                          </td>
                          <td className="py-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSendInvoice(inv.id).catch((err) =>
                                    setActionError(err instanceof Error ? err.message : "Failed to send invoice."),
                                  );
                                }}
                                className="px-2.5 py-1 bg-[#18181e] hover:bg-[#f1b844] hover:text-[#09090b] text-[#f1b844] border border-[#272732] rounded-lg text-xs font-semibold transition-all"
                              >
                                Send
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingInvoice(inv);
                                  setIsNewInvoiceModalOpen(true);
                                }}
                                className="px-2.5 py-1 bg-[#18181e] hover:bg-[#272732] text-[#9494a6] hover:text-[#f4f4f7] border border-[#272732] rounded-lg text-xs font-semibold transition-all"
                              >
                                Edit
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteInvoice(inv.id);
                                }}
                                className="px-2.5 py-1 bg-[#18181e] hover:bg-rose-500/20 text-[#9494a6] hover:text-rose-400 border border-[#272732] rounded-lg text-xs font-semibold transition-all"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {currentTab === "receipts" && (
            <ReceiptsVault
              expenses={expenses}
              onAddReceipt={handleAddReceipt}
              onDeleteReceipt={handleDeleteReceipt}
              onUpdateReceipt={handleUpdateReceiptDetails}
              onOpenReceiptCamera={() => setIsReceiptCameraOpen(true)}
              companyName={company?.name ?? "your business"}
            />
          )}

          {currentTab === "ai-copilot" && (
            <TradeCopilot
              companyId={companyId}
              companyName={company?.name}
              leads={leads}
              onCreateJob={handleCreateJob}
            />
          )}

          {currentTab === "leads" && (
            <LeadsPipeline
              leads={leads}
              onConvertToInvoice={handleLeadToInvoice}
              onStatusChange={handleLeadStatusChange}
              onDelete={handleDeleteLead}
            />
          )}

          {currentTab === "quote" && (
            <QuoteBuilder
              leads={leads}
              ownerName={company?.owner_name ?? company?.name ?? ""}
              onMarkQuoteSent={(leadId) => handleLeadStatusChange(leadId, "quote_sent")}
            />
          )}

          {currentTab === "calendar" && (
            <ScheduleView
              jobs={jobs}
              webcalUrl={webcalUrl}
              leads={leads}
              onCreateJob={handleCreateJob}
              onUpdateJob={handleUpdateJob}
              onDeleteJob={handleDeleteJob}
              selectedDate={selectedScheduleDate}
              onSelectDate={setSelectedScheduleDate}
            />
          )}

          {currentTab === "settings" &&
            (company ? (
              <SettingsPanel company={company} webcalUrl={webcalUrl} />
            ) : (
              <p className="text-xs text-[#9494a6]">Couldn&apos;t load company details.</p>
            ))}

          {currentTab === "more" && (
            <div className="space-y-3 md:hidden">
              <h1 className="text-xl font-bold text-[#f4f4f7] mb-2">More</h1>
              {[
                { id: "leads", label: "Leads CRM", desc: "New enquiries & pipeline", icon: Users },
                { id: "quote", label: "Quote a Job", desc: "Send a priced quote message", icon: MessageSquareText },
                { id: "calendar", label: "Phone Schedule", desc: "Booked jobs & calendar sync", icon: Calendar },
                { id: "settings", label: "Settings", desc: "Company & bank details", icon: SettingsIcon },
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => setCurrentTab(item.id)}
                  className="w-full flex items-center gap-3 p-4 trade-card active:bg-[#18181e] transition-all text-left"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#f1b844]/15 border border-[#f1b844]/30 flex items-center justify-center text-[#f1b844] shrink-0">
                    <item.icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-[#f4f4f7]">{item.label}</div>
                    <div className="text-xs text-[#9494a6]">{item.desc}</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </main>
      </div>

      <MobileNav currentTab={currentTab} onSelectTab={setCurrentTab} />

      <ReceiptCameraModal
        isOpen={isReceiptCameraOpen}
        onClose={() => setIsReceiptCameraOpen(false)}
        onReceiptCaptured={handleAddReceipt}
        companyId={companyId}
      />

      <InvoiceModal
        invoice={selectedInvoice}
        isOpen={isInvoiceModalOpen}
        onClose={() => setIsInvoiceModalOpen(false)}
        onUpdateStatus={handleUpdateInvoiceStatus}
        onSend={handleSendInvoice}
        onChasePayment={handleChasePayment}
        onDelete={handleDeleteInvoice}
        company={company}
      />

      <NewInvoiceModal
        isOpen={isNewInvoiceModalOpen}
        onClose={() => {
          setIsNewInvoiceModalOpen(false);
          setEditingInvoice(null);
        }}
        onCreateInvoice={handleCreateInvoice}
        leads={leads}
        editingInvoice={editingInvoice}
        onUpdateInvoice={handleUpdateInvoiceDetails}
        companyName={company?.name}
        bankDetailsSummary={
          company?.bank_name ? `Your ${company.bank_name} bank details` : null
        }
      />
    </div>
  );
}
