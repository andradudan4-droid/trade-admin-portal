"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  Plus,
  Trash2,
  Receipt,
  Send,
} from "lucide-react";
import { Invoice, InvoiceItem, Lead } from "@/types";

function today() {
  return new Date().toISOString().slice(0, 10);
}

const BLANK_ITEM: InvoiceItem = {
  id: "item-1",
  description: "",
  qty: 1,
  unitPrice: 0,
  total: 0,
};

interface NewInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateInvoice: (newInv: Invoice) => Promise<void>;
  leads?: Lead[];
  /** Present when editing an existing (draft) invoice instead of creating a new one. */
  editingInvoice?: Invoice | null;
  onUpdateInvoice?: (
    id: string,
    input: { lineItems: InvoiceItem[]; jobStartDate: string | null; notes: string | null },
  ) => Promise<void>;
  /** Shown in the footer note so the user knows whose bank details go out — optional. */
  bankDetailsSummary?: string | null;
  companyName?: string;
}

export function NewInvoiceModal({
  isOpen,
  onClose,
  onCreateInvoice,
  leads = [],
  editingInvoice = null,
  onUpdateInvoice,
  bankDetailsSummary = null,
  companyName = "your business",
}: NewInvoiceModalProps) {
  const isEditing = !!editingInvoice;

  const [selectedLeadId, setSelectedLeadId] = useState("");
  const [billedTo, setBilledTo] = useState("");
  const [clientAddress, setClientAddress] = useState("");
  const [clientPostcode, setClientPostcode] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [dateIssued, setDateIssued] = useState(today());
  const [jobStartDate, setJobStartDate] = useState(today());
  const [notes, setNotes] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [items, setItems] = useState<InvoiceItem[]>([{ ...BLANK_ITEM }]);

  useEffect(() => {
    if (!isOpen) return;
    setSaveError(null);
    if (editingInvoice) {
      setBilledTo(editingInvoice.billedTo);
      setClientAddress(editingInvoice.clientAddress);
      setClientPostcode(editingInvoice.clientPostcode);
      setClientEmail(editingInvoice.clientEmail);
      setClientPhone(editingInvoice.clientPhone);
      setDateIssued(editingInvoice.dateIssued);
      setJobStartDate(editingInvoice.jobStartDate);
      setNotes(editingInvoice.notes ?? "");
      setItems(editingInvoice.items.length ? editingInvoice.items : [{ ...BLANK_ITEM }]);
    } else {
      setSelectedLeadId("");
      setBilledTo("");
      setClientAddress("");
      setClientPostcode("");
      setClientEmail("");
      setClientPhone("");
      setDateIssued(today());
      setJobStartDate(today());
      setNotes(
        `If you have any questions please do not hesitate to ask!\nThank you for your business,\n${companyName}`,
      );
      setItems([{ ...BLANK_ITEM }]);
    }
  }, [isOpen, editingInvoice, companyName]);

  if (!isOpen) return null;

  const handleLeadPick = (leadId: string) => {
    setSelectedLeadId(leadId);
    if (!leadId) return;
    const lead = leads.find((l) => l.id === leadId);
    if (!lead) return;
    setBilledTo(lead.customerName);
    setClientEmail(lead.email);
    setClientPhone(lead.phone);
    setClientAddress(lead.address);
    setClientPostcode(lead.postcode);
    if (lead.projectType) {
      setItems((prev) => [
        { ...prev[0], description: lead.projectType, unitPrice: lead.estimatedBudget || prev[0].unitPrice, total: lead.estimatedBudget || prev[0].total },
        ...prev.slice(1),
      ]);
    }
  };

  const handleItemChange = (
    index: number,
    field: "description" | "qty" | "unitPrice",
    value: string | number
  ) => {
    const updated = [...items];
    if (field === "description") {
      updated[index].description = String(value);
    } else if (field === "qty") {
      updated[index].qty = Math.max(1, Number(value));
      updated[index].total = updated[index].qty * updated[index].unitPrice;
    } else if (field === "unitPrice") {
      updated[index].unitPrice = Math.max(0, Number(value));
      updated[index].total = updated[index].qty * updated[index].unitPrice;
    }
    setItems(updated);
  };

  const handleAddItem = () => {
    setItems([
      ...items,
      {
        id: `item-${Date.now()}`,
        description: "Surface filling, undercoat and finish coat",
        qty: 1,
        unitPrice: 250,
        total: 250,
      },
    ]);
  };

  const handleRemoveItem = (index: number) => {
    if (items.length <= 1) return;
    setItems(items.filter((_, i) => i !== index));
  };

  const subtotal = items.reduce((acc, item) => acc + item.total, 0);
  const total = subtotal; // NO VAT

  const handleSaveEdits = async () => {
    if (!editingInvoice || !onUpdateInvoice) return;
    setIsSaving(true);
    setSaveError(null);
    try {
      await onUpdateInvoice(editingInvoice.id, {
        lineItems: items,
        jobStartDate: jobStartDate || null,
        notes: notes || null,
      });
      onClose();
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "Failed to save changes.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSubmit = async (status: "draft" | "sent") => {
    setSaveError(null);
    if (!billedTo.trim()) {
      setSaveError("Please enter a client name.");
      return;
    }
    if (!items.some((it) => it.description.trim())) {
      setSaveError("Add at least one line item.");
      return;
    }

    const newInvoice: Invoice = {
      id: `inv-${Date.now()}`,
      invoiceNumber: `INV-2026-00${Math.floor(Math.random() * 90) + 10}`,
      dateIssued,
      jobStartDate,
      billedTo,
      clientAddress,
      clientPostcode,
      clientEmail,
      clientPhone,
      items,
      subtotal,
      total,
      status,
      bankDetails: { bankName: "", accountName: "", accountNumber: "", sortCode: "" },
      notes,
    };

    setIsSaving(true);
    try {
      // Only close (and lose the entered data) once this has actually
      // succeeded — a validation error from the server used to close the
      // modal anyway, dropping everything the user just typed.
      await onCreateInvoice(newInvoice);
      onClose();
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "Failed to save invoice.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-[#121216] rounded-2xl border border-[#272732] shadow-2xl overflow-hidden my-8">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#272732] bg-[#18181e]">
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-[#f1b844]" />
            <h2 className="font-bold text-base text-[#f4f4f7]">
              {isEditing ? `Edit ${editingInvoice?.invoiceNumber}` : `Create New Invoice · ${companyName}`}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-[#9494a6] hover:text-[#f4f4f7] rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {/* Client Details */}
          <div className="space-y-4">
            <h3 className="text-xs font-semibold text-[#f1b844] uppercase tracking-wider">
              Client & Site Details
            </h3>
            {isEditing && (
              <p className="text-[11px] text-[#9494a6] -mt-2">
                Customer details are locked once an invoice exists — you can still change the
                line items, job start date and notes below.
              </p>
            )}

            {!isEditing && leads.length > 0 && (
              <div>
                <label className="block text-xs text-[#9494a6] mb-1">
                  Fill from an existing lead (optional)
                </label>
                <select
                  value={selectedLeadId}
                  onChange={(e) => handleLeadPick(e.target.value)}
                  className="w-full bg-[#18181e] border border-[#272732] rounded-xl px-3 py-2 text-xs text-[#f4f4f7] focus:outline-none focus:border-[#f1b844]"
                >
                  <option value="">— Enter details manually —</option>
                  {leads.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.customerName} {l.address ? `· ${l.address}` : ""}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-[#9494a6] mb-1">
                  Billed To (Customer Name) *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Andra Dudan"
                  value={billedTo}
                  onChange={(e) => setBilledTo(e.target.value)}
                  disabled={isEditing}
                  className="w-full bg-[#18181e] border border-[#272732] rounded-xl px-3 py-2 text-xs text-[#f4f4f7] focus:outline-none focus:border-[#f1b844] disabled:opacity-50"
                  required
                />
              </div>

              <div>
                <label className="block text-xs text-[#9494a6] mb-1">
                  Customer Email (For Instant Dispatch)
                </label>
                <input
                  type="email"
                  placeholder="e.g. andra@example.com"
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  disabled={isEditing}
                  className="w-full bg-[#18181e] border border-[#272732] rounded-xl px-3 py-2 text-xs text-[#f4f4f7] focus:outline-none focus:border-[#f1b844] disabled:opacity-50"
                />
              </div>

              <div>
                <label className="block text-xs text-[#9494a6] mb-1">
                  Job Site Address
                </label>
                <input
                  type="text"
                  placeholder="e.g. Elm Grove"
                  value={clientAddress}
                  onChange={(e) => setClientAddress(e.target.value)}
                  disabled={isEditing}
                  className="w-full bg-[#18181e] border border-[#272732] rounded-xl px-3 py-2 text-xs text-[#f4f4f7] focus:outline-none focus:border-[#f1b844] disabled:opacity-50"
                />
              </div>

              <div>
                <label className="block text-xs text-[#9494a6] mb-1">
                  Postcode & Area
                </label>
                <input
                  type="text"
                  placeholder="e.g. PO5 1JY"
                  value={clientPostcode}
                  onChange={(e) => setClientPostcode(e.target.value)}
                  disabled={isEditing}
                  className="w-full bg-[#18181e] border border-[#272732] rounded-xl px-3 py-2 text-xs text-[#f4f4f7] focus:outline-none focus:border-[#f1b844] disabled:opacity-50"
                />
              </div>

              <div>
                <label className="block text-xs text-[#9494a6] mb-1">
                  Date Issued
                </label>
                <input
                  type="date"
                  value={dateIssued}
                  onChange={(e) => setDateIssued(e.target.value)}
                  disabled={isEditing}
                  className="w-full bg-[#18181e] border border-[#272732] rounded-xl px-3 py-2 text-xs text-[#f4f4f7] focus:outline-none focus:border-[#f1b844] disabled:opacity-50"
                />
              </div>

              <div>
                <label className="block text-xs text-[#9494a6] mb-1">
                  Job Start Date
                </label>
                <input
                  type="date"
                  value={jobStartDate}
                  onChange={(e) => setJobStartDate(e.target.value)}
                  className="w-full bg-[#18181e] border border-[#272732] rounded-xl px-3 py-2 text-xs text-[#f4f4f7] focus:outline-none focus:border-[#f1b844]"
                />
              </div>
            </div>
          </div>

          {/* Line Items */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[#f1b844] uppercase tracking-wider">
                Services & Decorating Scope
              </h3>
              <button
                type="button"
                onClick={handleAddItem}
                className="flex items-center gap-1 text-xs text-[#f1b844] hover:text-[#fde68a]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Line Item</span>
              </button>
            </div>

            <div className="space-y-2">
              {items.map((item, index) => (
                <div
                  key={item.id}
                  className="p-3 bg-[#18181e] rounded-xl border border-[#272732] flex flex-col sm:flex-row items-center gap-3"
                >
                  <div className="flex-1 w-full">
                    <input
                      type="text"
                      placeholder="Description of work (e.g. Living room mist coat & 2 coats Diamond Matt)"
                      value={item.description}
                      onChange={(e) =>
                        handleItemChange(index, "description", e.target.value)
                      }
                      className="w-full bg-[#121216] border border-[#272732] rounded-lg px-2.5 py-1.5 text-xs text-[#f4f4f7] focus:outline-none focus:border-[#f1b844]"
                    />
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <div className="w-16">
                      <input
                        type="number"
                        min="1"
                        placeholder="Qty"
                        value={item.qty}
                        onChange={(e) =>
                          handleItemChange(index, "qty", e.target.value)
                        }
                        className="w-full bg-[#121216] border border-[#272732] rounded-lg px-2 py-1.5 text-xs text-[#f4f4f7] text-center focus:outline-none focus:border-[#f1b844]"
                      />
                    </div>

                    <div className="w-24">
                      <div className="relative">
                        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-[#9494a6]">
                          £
                        </span>
                        <input
                          type="number"
                          step="10"
                          min="0"
                          placeholder="Price"
                          value={item.unitPrice}
                          onChange={(e) =>
                            handleItemChange(index, "unitPrice", e.target.value)
                          }
                          className="w-full bg-[#121216] border border-[#272732] rounded-lg pl-5 pr-2 py-1.5 text-xs text-[#f4f4f7] text-right focus:outline-none focus:border-[#f1b844]"
                        />
                      </div>
                    </div>

                    <div className="w-20 text-right font-bold text-xs text-[#f1b844]">
                      £{item.total.toFixed(2)}
                    </div>

                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(index)}
                        className="p-1.5 text-[#9494a6] hover:text-rose-400"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Totals Summary (NO VAT) */}
          <div className="bg-[#18181e] p-4 rounded-xl border border-[#272732] flex flex-col items-end space-y-1.5 text-xs">
            <div className="flex justify-between w-56 text-[#9494a6]">
              <span>Subtotal:</span>
              <span className="font-semibold text-[#f4f4f7]">
                £{subtotal.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between w-64 pt-2 border-t border-[#272732] text-sm font-bold text-[#f1b844]">
              <span className="uppercase tracking-wide">Total:</span>
              <span className="text-base text-[#fde68a]">£{total.toFixed(2)}</span>
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#9494a6] mb-1">Notes (shown on the invoice)</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full bg-[#18181e] border border-[#272732] rounded-xl px-3 py-2 text-xs text-[#f4f4f7] focus:outline-none focus:border-[#f1b844] resize-none"
            />
          </div>

          {saveError && (
            <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-400">
              {saveError}
            </div>
          )}
        </div>

        {/* Modal Actions */}
        <div className="px-6 py-4 bg-[#18181e] border-t border-[#272732] flex items-center justify-between">
          <div className="text-[11px] text-[#9494a6]">
            {bankDetailsSummary
              ? `${bankDetailsSummary} will be attached automatically.`
              : "Your saved bank details (Settings → Company Details) will be attached automatically."}
          </div>
          {isEditing ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[#9494a6] hover:text-[#f4f4f7]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveEdits}
                disabled={isSaving}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#f1b844] hover:bg-[#fde68a] text-[#09090b] shadow-goldGlowSm transition-all disabled:opacity-60"
              >
                {isSaving ? "Saving…" : "Save Changes"}
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleSubmit("draft")}
                disabled={isSaving}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#272732] hover:bg-[#3f3f50] text-[#f4f4f7] transition-all disabled:opacity-60"
              >
                {isSaving ? "Saving…" : "Save as Draft"}
              </button>
              <button
                type="button"
                onClick={() => handleSubmit("sent")}
                disabled={isSaving}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#f1b844] hover:bg-[#fde68a] text-[#09090b] shadow-goldGlowSm transition-all disabled:opacity-60"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSaving ? "Saving…" : "Create & Send Invoice"}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
