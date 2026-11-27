"use client";

import React, { useState, useRef } from "react";
import { Camera, CheckCircle2, X, RefreshCw } from "lucide-react";
import { ExpenseReceipt, ExpenseCategory } from "@/types";
import { createClient } from "@/lib/supabase/client";
import { createReceiptsFromPhotos, getReceipt, updateReceipt, getReceiptImageUrl } from "@/lib/actions/receipts";
import { CATEGORY_OPTIONS, DB_TO_UI_CATEGORY, UI_TO_DB_CATEGORY } from "@/lib/expense-categories";

interface ReceiptCameraModalProps {
  isOpen: boolean;
  onClose: () => void;
  onReceiptCaptured: (receipt: ExpenseReceipt) => void;
  companyId: string;
}

export function ReceiptCameraModal({
  isOpen,
  onClose,
  onReceiptCaptured,
  companyId,
}: ReceiptCameraModalProps) {
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receiptId, setReceiptId] = useState<string | null>(null);
  const [signedImageUrl, setSignedImageUrl] = useState<string | null>(null);

  const [merchant, setMerchant] = useState("");
  const [date, setDate] = useState("");
  const [category, setCategory] = useState<ExpenseCategory>("materials");
  const [gross, setGross] = useState<number>(0);
  const [wasReadAutomatically, setWasReadAutomatically] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";

    const ext = file.name.split(".").pop()?.toLowerCase();
    if (ext === "heic" || ext === "heif") {
      setError(
        "That photo is in Apple's HEIC format. Tap \"Take Photo\" instead of picking from your library.",
      );
      return;
    }

    setError(null);
    setImagePreview(URL.createObjectURL(file));
    setIsScanning(true);

    try {
      const supabase = createClient();
      const now = new Date();
      const path = `${companyId}/${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, "0")}/${crypto.randomUUID()}.${ext ?? "jpg"}`;

      const { error: uploadError } = await supabase.storage
        .from("receipts")
        .upload(path, file, { contentType: file.type });
      if (uploadError) throw new Error(uploadError.message);

      const { ids } = await createReceiptsFromPhotos([path]);
      const id = ids[0];
      setReceiptId(id);

      const [receipt, url] = await Promise.all([getReceipt(id), getReceiptImageUrl(path)]);
      setSignedImageUrl(url);

      const readSomething = !!(receipt?.vendor || receipt?.amount != null || receipt?.receipt_date);
      setWasReadAutomatically(readSomething);
      setMerchant(receipt?.vendor ?? "");
      setDate(receipt?.receipt_date ?? new Date().toISOString().slice(0, 10));
      setGross(receipt?.amount ?? 0);
      setCategory(DB_TO_UI_CATEGORY[receipt?.category ?? "other"] ?? "materials");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to upload receipt.");
      setImagePreview(null);
    } finally {
      setIsScanning(false);
    }
  };

  const handleSaveToVault = async () => {
    if (!receiptId || !merchant.trim()) return;

    try {
      await updateReceipt(receiptId, {
        vendor: merchant,
        receiptDate: date || null,
        amount: gross,
        category: UI_TO_DB_CATEGORY[category],
        jobId: null,
        notes: null,
      });

      const opt = CATEGORY_OPTIONS.find((c) => c.value === category)!;
      onReceiptCaptured({
        id: receiptId,
        date,
        merchant,
        category,
        description: "",
        grossAmount: gross,
        hmrcBox: opt.hmrcBox,
        paymentMethod: "Card",
        receiptImage: signedImageUrl ?? undefined,
      });
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save receipt.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/85 backdrop-blur-md">
      <div className="relative w-full max-w-lg bg-[#121216] border border-[#272732] sm:rounded-2xl rounded-t-2xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-[#272732] bg-[#18181e]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#f1b844]/20 border border-[#f1b844]/30 flex items-center justify-center text-[#f1b844]">
              <Camera className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#f4f4f7]">Snap Receipt</h3>
              <p className="text-[11px] text-[#9494a6]">For your HMRC records</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-[#9494a6] hover:text-[#f4f4f7] rounded-lg hover:bg-[#272732]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          {/* No `capture` attribute — that forces the OS straight into the
              camera on some phones, hiding the "Photo Library" option
              entirely. Leaving it off lets the native picker offer both
              "Take Photo" and "Choose from Library". */}
          <input
            type="file"
            accept="image/*"
            ref={fileInputRef}
            onChange={handleFileChange}
            className="hidden"
          />

          {error && (
            <p className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-400">
              {error}
            </p>
          )}

          {!imagePreview ? (
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-10 rounded-2xl border-2 border-dashed border-[#f1b844]/40 hover:border-[#f1b844] bg-[#18181e] hover:bg-[#1e1e26] flex flex-col items-center justify-center gap-3 transition-all group"
            >
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#f1b844] to-[#b4821a] flex items-center justify-center text-[#09090b] shadow-goldGlow group-hover:scale-110 transition-transform">
                <Camera className="w-8 h-8" />
              </div>
              <div className="text-center">
                <span className="text-sm font-bold text-[#f4f4f7] block">
                  Take Photo or Choose from Library
                </span>
                <span className="text-xs text-[#9494a6] mt-0.5 block">
                  Snap it now, or pick an existing photo from your camera roll
                </span>
              </div>
            </button>
          ) : (
            <div className="space-y-4">
              <img
                src={imagePreview}
                alt="Receipt preview"
                className="w-full max-h-56 object-contain rounded-xl border border-[#272732]"
              />

              {isScanning && (
                <div className="p-4 rounded-xl bg-[#18181e] border border-[#f1b844]/40 flex items-center gap-3">
                  <RefreshCw className="w-5 h-5 text-[#f1b844] animate-spin" />
                  <div className="text-xs">
                    <span className="font-bold text-[#f4f4f7] block">Uploading & reading receipt…</span>
                    <span className="text-[#9494a6]">Extracting merchant, total & category</span>
                  </div>
                </div>
              )}

              {!isScanning && receiptId && (
                <div className="space-y-3 animate-in fade-in duration-200">
                  <div className="p-4 rounded-xl bg-[#18181e] border border-[#272732] space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-[#272732]">
                      <span
                        className={`text-xs font-bold flex items-center gap-1.5 ${wasReadAutomatically ? "text-emerald-400" : "text-[#9494a6]"}`}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        {wasReadAutomatically ? "Read automatically — check below" : "Couldn't auto-read — fill in below"}
                      </span>
                    </div>

                    <div className="space-y-2 text-xs">
                      <div>
                        <span className="text-[10px] text-[#9494a6] uppercase font-bold block">Merchant / Supplier</span>
                        <input
                          value={merchant}
                          onChange={(e) => setMerchant(e.target.value)}
                          className="w-full mt-1 bg-[#121216] border border-[#272732] rounded-lg px-2.5 py-1.5 text-xs text-[#f4f4f7] focus:outline-none focus:border-[#f1b844]"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <span className="text-[10px] text-[#9494a6] uppercase font-bold block">Date</span>
                          <input
                            type="date"
                            value={date}
                            onChange={(e) => setDate(e.target.value)}
                            className="w-full mt-1 bg-[#121216] border border-[#272732] rounded-lg px-2.5 py-1.5 text-xs text-[#f4f4f7] focus:outline-none focus:border-[#f1b844]"
                          />
                        </div>
                        <div>
                          <span className="text-[10px] text-[#9494a6] uppercase font-bold block">Category</span>
                          <select
                            value={category}
                            onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                            className="w-full mt-1 bg-[#121216] border border-[#272732] rounded-lg px-2.5 py-1.5 text-xs text-[#f4f4f7] focus:outline-none focus:border-[#f1b844]"
                          >
                            {CATEGORY_OPTIONS.map((c) => (
                              <option key={c.value} value={c.value}>
                                {c.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-[#272732] flex justify-between items-center">
                        <span className="text-xs text-[#9494a6]">Total Expense:</span>
                        <div className="flex items-center gap-1">
                          <span className="text-[#9494a6]">£</span>
                          <input
                            type="number"
                            step="0.01"
                            value={gross}
                            onChange={(e) => setGross(Number(e.target.value))}
                            className="w-24 bg-[#121216] border border-[#272732] rounded-lg px-2 py-1 text-right text-base font-bold text-[#f1b844] focus:outline-none focus:border-[#f1b844]"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setImagePreview(null);
                        setReceiptId(null);
                      }}
                      className="w-1/3 py-2.5 rounded-xl bg-[#1e1e26] hover:bg-[#272732] text-xs font-semibold text-[#f4f4f7] transition-all"
                    >
                      Retake Photo
                    </button>
                    <button
                      onClick={handleSaveToVault}
                      disabled={!merchant.trim()}
                      className="w-2/3 py-2.5 rounded-xl bg-[#f1b844] hover:bg-[#fde68a] disabled:opacity-50 text-xs font-bold text-[#09090b] shadow-goldGlowSm transition-all flex items-center justify-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Save to Tax Vault</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
