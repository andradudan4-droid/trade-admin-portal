"use client";

import React, { useState } from "react";
import {
  FileSpreadsheet,
  Download,
  Plus,
  Filter,
  CheckCircle2,
  ShieldCheck,
  TrendingDown,
  Camera,
  Pencil,
  Trash2,
  X,
  ImageIcon,
  Archive,
} from "lucide-react";
import { ExpenseReceipt, ExpenseCategory } from "@/types";
import { HMRC_BOX_BY_CATEGORY as CATEGORY_TO_HMRC_BOX } from "@/lib/expense-categories";

interface ReceiptsVaultProps {
  expenses: ExpenseReceipt[];
  onAddReceipt: (newReceipt: ExpenseReceipt) => void;
  onDeleteReceipt: (id: string) => void;
  onUpdateReceipt: (id: string, updated: ExpenseReceipt) => Promise<void>;
  onOpenReceiptCamera: () => void;
  companyName: string;
}

export function ReceiptsVault({
  expenses,
  onAddReceipt,
  onDeleteReceipt,
  onUpdateReceipt,
  onOpenReceiptCamera,
  companyName,
}: ReceiptsVaultProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);
  const [isExportingPhotos, setIsExportingPhotos] = useState(false);
  const [photoExportSuccess, setPhotoExportSuccess] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingReceipt, setEditingReceipt] = useState<ExpenseReceipt | null>(null);
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const [merchant, setMerchant] = useState("");
  const [category, setCategory] = useState<ExpenseCategory>("materials");
  const [description, setDescription] = useState("");
  const [grossAmount, setGrossAmount] = useState<number>(100);
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));

  const filteredExpenses = expenses.filter((exp) => {
    if (selectedCategory === "all") return true;
    return exp.category === selectedCategory;
  });

  const totalGross = filteredExpenses.reduce((sum, e) => sum + e.grossAmount, 0);

  // Real accountant CSV export — the same endpoint used elsewhere in the
  // app, with real company header rows and period filtering server-side.
  // (There used to be a second, hand-rolled CSV builder here that ignored
  // the period and stamped a hardcoded company name into the filename —
  // removed in favour of this one, single, real implementation.)
  const handleExportCSV = () => {
    setIsExporting(true);
    window.location.href = "/api/export/expenses?period=year";
    setTimeout(() => {
      setIsExporting(false);
      setExportSuccess(true);
      setTimeout(() => setExportSuccess(false), 4000);
    }, 600);
  };

  // A CSV of what the OCR/you typed in isn't actually proof — an accountant
  // (or HMRC, if it ever comes to that) needs the real photo of each
  // receipt. This bundles the actual photos plus the same summary sheet
  // into one ZIP, built server-side from Storage.
  const handleExportPhotos = () => {
    setIsExportingPhotos(true);
    window.location.href = "/api/export/receipts?period=year";
    setTimeout(() => {
      setIsExportingPhotos(false);
      setPhotoExportSuccess(true);
      setTimeout(() => setPhotoExportSuccess(false), 4000);
    }, 600);
  };

  const handleCreateReceipt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!merchant.trim()) return;

    const newExp: ExpenseReceipt = {
      id: `exp-${Date.now()}`,
      date,
      merchant,
      category,
      description,
      grossAmount,
      hmrcBox: CATEGORY_TO_HMRC_BOX[category],
      paymentMethod: "Card",
    };

    onAddReceipt(newExp);
    setShowAddModal(false);
    setMerchant("");
    setDescription("");
  };

  const handleSaveEdit = async () => {
    if (!editingReceipt) return;
    setEditSaving(true);
    setEditError(null);
    try {
      await onUpdateReceipt(editingReceipt.id, {
        ...editingReceipt,
        hmrcBox: CATEGORY_TO_HMRC_BOX[editingReceipt.category],
      });
      setEditingReceipt(null);
    } catch (e) {
      setEditError(e instanceof Error ? e.message : "Failed to save changes.");
    } finally {
      setEditSaving(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header & Accountant Export Card */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#121216] p-6 rounded-2xl border border-[#272732] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#f1b844] uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4" />
            HMRC SA103F & Corporation Tax Standard
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-[#f4f4f7] mt-1">
            Receipts & Accountant Vault
          </h1>
          <p className="text-xs text-[#9494a6] mt-0.5">
            Organized spendings for {companyName}. Ready for your UK accountant or Xero/QuickBooks.
          </p>
        </div>

        {/* Action Buttons — Snap Photo is the one thing you reach for most,
            so it's the one full-bleed primary; the rest are equal-width
            secondaries in their own row underneath. Four same-priority
            buttons crammed into one non-wrapping row was overflowing off a
            phone screen entirely (the ZIP button was getting cut off at
            the edge, unreadable) — this fits at any width instead. */}
        <div className="flex flex-col gap-2 w-full md:w-auto self-stretch md:self-auto">
          <button
            onClick={onOpenReceiptCamera}
            className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-[#f1b844] to-[#fde68a] text-[#09090b] shadow-goldGlowSm transition-all"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Snap Photo</span>
          </button>

          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center justify-center gap-1.5 px-2 py-2 rounded-xl text-xs font-semibold bg-[#18181e] hover:bg-[#272732] border border-[#272732] text-[#f4f4f7] transition-all"
            >
              <Plus className="w-3.5 h-3.5 text-[#f1b844] flex-shrink-0" />
              <span className="truncate">Log</span>
            </button>

            <button
              onClick={handleExportCSV}
              disabled={isExporting}
              className="flex items-center justify-center gap-1.5 px-2 py-2 rounded-xl text-xs font-semibold bg-[#18181e] hover:bg-[#272732] border border-[#272732] text-[#f4f4f7] transition-all disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate">{isExporting ? "Wait…" : "CSV"}</span>
            </button>

            <button
              onClick={handleExportPhotos}
              disabled={isExportingPhotos}
              title="A ZIP of the actual receipt photos plus the same summary sheet — the real proof, not just the numbers read off them"
              className="flex items-center justify-center gap-1.5 px-2 py-2 rounded-xl text-xs font-semibold bg-[#18181e] hover:bg-[#272732] border border-[#272732] text-[#f1b844] transition-all disabled:opacity-50"
            >
              <Archive className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate">{isExportingPhotos ? "Wait…" : "ZIP"}</span>
            </button>
          </div>
        </div>
      </div>

      {exportSuccess && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center justify-between animate-in fade-in duration-300">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>
              HMRC CSV export downloading — check your browser&apos;s downloads.
            </span>
          </div>
        </div>
      )}

      {photoExportSuccess && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center justify-between animate-in fade-in duration-300">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>
              Receipt photos ZIP downloading — check your browser&apos;s downloads.
            </span>
          </div>
        </div>
      )}

      {/* Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="trade-card p-5">
          <span className="text-xs text-[#9494a6] font-medium">Total Spend (Allowable Expenses)</span>
          <div className="text-2xl font-bold text-[#f4f4f7] mt-1">
            £{totalGross.toFixed(2)}
          </div>
          <div className="text-[11px] text-emerald-400 mt-1">
            100% Tax Deductible against Corporation Tax profits
          </div>
        </div>

        <div className="trade-card p-5">
          <span className="text-xs text-[#9494a6] font-medium">Categorized Transactions</span>
          <div className="text-2xl font-bold text-[#fde68a] mt-1">
            {filteredExpenses.length} {filteredExpenses.length === 1 ? "Receipt" : "Receipts"}
          </div>
          <div className="text-[11px] text-[#9494a6] mt-1">
            Organized in HMRC SA103F Boxes
          </div>
        </div>
      </div>

      {/* Filter and Table */}
      <div className="trade-card p-6 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-[#272732]">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-[#f1b844]" />
            <span className="text-xs font-semibold text-[#f4f4f7]">Filter by Category:</span>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="bg-[#09090b] border border-[#272732] rounded-lg px-2.5 py-1 text-xs text-[#f4f4f7] focus:outline-none"
            >
              <option value="all">All HMRC Categories ({expenses.length})</option>
              <option value="materials">Materials & Paint (Box 11)</option>
              <option value="tools">Tools & Equipment (Box 18)</option>
              <option value="travel_fuel">Travel & Van Fuel (Box 19)</option>
              <option value="subcontractor">Subcontractor Costs (Box 12)</option>
              <option value="insurance_admin">Insurance & Admin (Box 22)</option>
            </select>
          </div>

          <div className="text-xs text-[#9494a6]">
            Showing {filteredExpenses.length} {filteredExpenses.length === 1 ? "transaction" : "transactions"}
          </div>
        </div>

        {/* Mobile: stacked cards — a 6-column table is unusable on a phone. */}
        <div className="sm:hidden space-y-3">
          {filteredExpenses.map((exp) => (
            <div key={exp.id} className="trade-card p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-semibold text-[#f4f4f7]">{exp.merchant}</div>
                  <div className="text-[11px] text-[#9494a6]">
                    {exp.date} · {exp.paymentMethod}
                  </div>
                </div>
                <span className="font-bold text-[#f4f4f7] text-sm shrink-0">
                  £{exp.grossAmount.toFixed(2)}
                </span>
              </div>
              {exp.description && (
                <p className="text-xs text-[#f4f4f7]/90">{exp.description}</p>
              )}
              <div className="flex items-center justify-between pt-2 border-t border-[#272732]">
                <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#18181e] text-[#f1b844] border border-[#272732]">
                  {exp.hmrcBox.split(":")[0]}
                </span>
                <div className="flex items-center gap-1.5">
                  {exp.receiptImage && (
                    <a
                      href={exp.receiptImage}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 rounded-lg bg-[#18181e] text-[#f1b844] border border-[#272732]"
                      title="View receipt photo"
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                    </a>
                  )}
                  <button
                    onClick={() => setEditingReceipt(exp)}
                    className="p-2 rounded-lg bg-[#18181e] text-[#9494a6] border border-[#272732]"
                    title="Edit receipt"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => onDeleteReceipt(exp.id)}
                    className="p-2 rounded-lg bg-[#18181e] text-rose-400 border border-[#272732]"
                    title="Delete receipt"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop / tablet: full table */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="text-[#9494a6] border-b border-[#272732] pb-2">
                <th className="py-2.5 font-medium">Date</th>
                <th className="py-2.5 font-medium">Merchant / Supplier</th>
                <th className="py-2.5 font-medium">Description & Scope</th>
                <th className="py-2.5 font-medium">HMRC Box</th>
                <th className="py-2.5 font-medium text-right">Total Amount</th>
                <th className="py-2.5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#272732]">
              {filteredExpenses.map((exp) => (
                <tr key={exp.id} className="hover:bg-[#18181e] transition-colors">
                  <td className="py-3 text-[#9494a6] whitespace-nowrap">{exp.date}</td>
                  <td className="py-3 font-semibold text-[#f4f4f7]">
                    {exp.merchant}
                    <span className="text-[10px] text-[#9494a6] block font-normal">
                      {exp.paymentMethod}
                    </span>
                  </td>
                  <td className="py-3 text-[#f4f4f7]/90 max-w-xs">{exp.description}</td>
                  <td className="py-3">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#18181e] text-[#f1b844] border border-[#272732]">
                      {exp.hmrcBox.split(":")[0]}
                    </span>
                  </td>
                  <td className="py-3 text-right font-bold text-[#f4f4f7]">
                    £{exp.grossAmount.toFixed(2)}
                  </td>
                  <td className="py-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {exp.receiptImage && (
                        <a
                          href={exp.receiptImage}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded-lg bg-[#18181e] hover:bg-[#272732] text-[#f1b844] border border-[#272732] transition-all"
                          title="View receipt photo"
                        >
                          <ImageIcon className="w-3.5 h-3.5" />
                        </a>
                      )}
                      <button
                        onClick={() => setEditingReceipt(exp)}
                        className="p-1.5 rounded-lg bg-[#18181e] hover:bg-[#272732] text-[#9494a6] hover:text-[#f4f4f7] border border-[#272732] transition-all"
                        title="Edit receipt"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onDeleteReceipt(exp.id)}
                        className="p-1.5 rounded-lg bg-[#18181e] hover:bg-rose-500/20 text-[#9494a6] hover:text-rose-400 border border-[#272732] transition-all"
                        title="Delete receipt"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Log Receipt Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
          <div className="relative w-full max-w-lg bg-[#121216] rounded-2xl border border-[#272732] shadow-2xl p-6">
            <h3 className="text-base font-bold text-[#f4f4f7] mb-4">
              Log Trade Receipt / Expense
            </h3>
            <form onSubmit={handleCreateReceipt} className="space-y-4 text-xs">
              <div>
                <label className="block text-[#9494a6] mb-1">Merchant / Shop *</label>
                <input
                  type="text"
                  placeholder="e.g. Screwfix (Hilsea, PO3 5NY)"
                  value={merchant}
                  onChange={(e) => setMerchant(e.target.value)}
                  className="w-full bg-[#18181e] border border-[#272732] rounded-xl px-3 py-2 text-[#f4f4f7] focus:outline-none focus:border-[#f1b844]"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#9494a6] mb-1">Date</label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full bg-[#18181e] border border-[#272732] rounded-xl px-3 py-2 text-[#f4f4f7] focus:outline-none focus:border-[#f1b844]"
                  />
                </div>
                <div>
                  <label className="block text-[#9494a6] mb-1">HMRC Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                    className="w-full bg-[#18181e] border border-[#272732] rounded-xl px-3 py-2 text-[#f4f4f7] focus:outline-none focus:border-[#f1b844]"
                  >
                    <option value="materials">Materials & Paint (Box 11)</option>
                    <option value="tools">Tools & Equipment (Box 18)</option>
                    <option value="travel_fuel">Travel & Van Fuel (Box 19)</option>
                    <option value="subcontractor">Subcontractor Labour (Box 12)</option>
                    <option value="insurance_admin">Business Insurance (Box 22)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[#9494a6] mb-1">Items / Description</label>
                <input
                  type="text"
                  placeholder="e.g. 10L Dulux Diamond Matt, Toupret filler, FrogTape"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-[#18181e] border border-[#272732] rounded-xl px-3 py-2 text-[#f4f4f7] focus:outline-none focus:border-[#f1b844]"
                />
              </div>

              <div>
                <label className="block text-[#9494a6] mb-1">Total Amount (£)</label>
                <input
                  type="number"
                  step="0.01"
                  value={grossAmount}
                  onChange={(e) => setGrossAmount(Number(e.target.value))}
                  className="w-full bg-[#18181e] border border-[#272732] rounded-xl px-3 py-2 text-[#f4f4f7] font-bold text-sm focus:outline-none focus:border-[#f1b844]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl bg-[#272732] text-[#f4f4f7]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#f1b844] text-[#09090b] font-bold shadow-goldGlowSm"
                >
                  Save Receipt
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Receipt Modal */}
      {editingReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
          <div className="relative w-full max-w-lg bg-[#121216] rounded-2xl border border-[#272732] shadow-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-[#f4f4f7]">Edit Receipt</h3>
              <button
                onClick={() => setEditingReceipt(null)}
                className="p-1.5 text-[#9494a6] hover:text-[#f4f4f7] rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {editingReceipt.receiptImage && (
              <a
                href={editingReceipt.receiptImage}
                target="_blank"
                rel="noopener noreferrer"
                className="block mb-4 group"
                title="Open full-size photo in a new tab"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- a
                    short-lived Supabase signed URL, not a local/remote asset
                    next/image should optimize or cache. */}
                <img
                  src={editingReceipt.receiptImage}
                  alt="Receipt photo"
                  className="w-full max-h-40 object-contain rounded-xl border border-[#272732] bg-[#09090b] group-hover:border-[#f1b844] transition-colors"
                />
              </a>
            )}

            <div className="space-y-4 text-xs">
              <div>
                <label className="block text-[#9494a6] mb-1">Merchant / Shop *</label>
                <input
                  type="text"
                  value={editingReceipt.merchant}
                  onChange={(e) => setEditingReceipt({ ...editingReceipt, merchant: e.target.value })}
                  className="w-full bg-[#18181e] border border-[#272732] rounded-xl px-3 py-2 text-[#f4f4f7] focus:outline-none focus:border-[#f1b844]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#9494a6] mb-1">Date</label>
                  <input
                    type="date"
                    value={editingReceipt.date}
                    onChange={(e) => setEditingReceipt({ ...editingReceipt, date: e.target.value })}
                    className="w-full bg-[#18181e] border border-[#272732] rounded-xl px-3 py-2 text-[#f4f4f7] focus:outline-none focus:border-[#f1b844]"
                  />
                </div>
                <div>
                  <label className="block text-[#9494a6] mb-1">HMRC Category</label>
                  <select
                    value={editingReceipt.category}
                    onChange={(e) =>
                      setEditingReceipt({ ...editingReceipt, category: e.target.value as ExpenseCategory })
                    }
                    className="w-full bg-[#18181e] border border-[#272732] rounded-xl px-3 py-2 text-[#f4f4f7] focus:outline-none focus:border-[#f1b844]"
                  >
                    <option value="materials">Materials & Paint (Box 11)</option>
                    <option value="tools">Tools & Equipment (Box 18)</option>
                    <option value="travel_fuel">Travel & Van Fuel (Box 19)</option>
                    <option value="subcontractor">Subcontractor Labour (Box 12)</option>
                    <option value="insurance_admin">Business Insurance (Box 22)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[#9494a6] mb-1">Items / Description</label>
                <input
                  type="text"
                  value={editingReceipt.description}
                  onChange={(e) => setEditingReceipt({ ...editingReceipt, description: e.target.value })}
                  className="w-full bg-[#18181e] border border-[#272732] rounded-xl px-3 py-2 text-[#f4f4f7] focus:outline-none focus:border-[#f1b844]"
                />
              </div>

              <div>
                <label className="block text-[#9494a6] mb-1">Total Amount (£)</label>
                <input
                  type="number"
                  step="0.01"
                  value={editingReceipt.grossAmount}
                  onChange={(e) =>
                    setEditingReceipt({ ...editingReceipt, grossAmount: Number(e.target.value) })
                  }
                  className="w-full bg-[#18181e] border border-[#272732] rounded-xl px-3 py-2 text-[#f4f4f7] font-bold text-sm focus:outline-none focus:border-[#f1b844]"
                />
              </div>

              {editError && (
                <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400">
                  {editError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditingReceipt(null)}
                  className="px-4 py-2 rounded-xl bg-[#272732] text-[#f4f4f7]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveEdit}
                  disabled={editSaving || !editingReceipt.merchant.trim()}
                  className="px-4 py-2 rounded-xl bg-[#f1b844] text-[#09090b] font-bold shadow-goldGlowSm disabled:opacity-60"
                >
                  {editSaving ? "Saving…" : "Save Changes"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
