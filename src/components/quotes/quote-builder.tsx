"use client";

import React, { useMemo, useState, useEffect } from "react";
import {
  MessageSquareText,
  Plus,
  Trash2,
  Copy,
  CheckCircle2,
  Send,
} from "lucide-react";
import { Lead } from "@/types";

type QuoteItem = {
  id: string;
  description: string;
  qty: number;
  unitPrice: number;
};

function blankItem(): QuoteItem {
  return { id: `item-${Date.now()}-${Math.random()}`, description: "", qty: 1, unitPrice: 0 };
}

function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] || fullName;
}

function buildMessage({
  customerName,
  items,
  includePrices,
  signOffName,
}: {
  customerName: string;
  items: QuoteItem[];
  includePrices: boolean;
  signOffName: string;
}): string {
  const name = customerName.trim() ? firstName(customerName) : "there";
  const validItems = items.filter((i) => i.description.trim());
  const lines: string[] = [];

  lines.push(`Hi ${name},`);
  lines.push("");
  lines.push("Thank you so much for showing me around the property today.");
  lines.push("");

  if (includePrices) {
    lines.push("The quote is as follows:");
    lines.push("");
    let total = 0;
    for (const item of validItems) {
      const lineTotal = item.qty * item.unitPrice;
      total += lineTotal;
      const qtyPrefix = item.qty > 1 ? `${item.qty}x ` : "";
      lines.push(`• ${qtyPrefix}${item.description} — £${lineTotal.toFixed(2)}`);
    }
    if (validItems.length === 0) lines.push("• (add the work items on the left)");
    lines.push("");
    lines.push(`Total: £${total.toFixed(2)}`);
  } else {
    lines.push("Here's a summary of the work we discussed:");
    lines.push("");
    for (const item of validItems) {
      lines.push(`• ${item.description}`);
    }
    if (validItems.length === 0) lines.push("• (add the work items on the left)");
    lines.push("");
    lines.push("I'll follow up shortly with pricing once I've had a chance to review everything.");
  }

  lines.push("");
  lines.push("Let me know if you have any questions — happy to get this booked in whenever suits you.");
  lines.push("");
  lines.push("Thanks again,");
  lines.push(signOffName || "—");

  return lines.join("\n");
}

interface QuoteBuilderProps {
  leads: Lead[];
  ownerName: string;
  onMarkQuoteSent: (leadId: string) => void;
}

export function QuoteBuilder({ leads, ownerName, onMarkQuoteSent }: QuoteBuilderProps) {
  const [selectedLeadId, setSelectedLeadId] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [includePrices, setIncludePrices] = useState(true);
  const [items, setItems] = useState<QuoteItem[]>([blankItem()]);
  const [copied, setCopied] = useState(false);
  const [markedSent, setMarkedSent] = useState(false);

  const selectedLead = leads.find((l) => l.id === selectedLeadId) ?? null;

  useEffect(() => {
    setMarkedSent(false);
    if (selectedLead) {
      setCustomerName(selectedLead.customerName);
      setPhone(selectedLead.phone ?? "");
    }
  }, [selectedLeadId]); // eslint-disable-line react-hooks/exhaustive-deps

  const generatedMessage = useMemo(
    () => buildMessage({ customerName, items, includePrices, signOffName: ownerName }),
    [customerName, items, includePrices, ownerName],
  );

  // The message starts as the auto-generated draft, but is fully editable —
  // changing any input above regenerates it (so it stays in sync while
  // you're still filling things in); once you start polishing the wording
  // by hand, it's your text until an input changes again.
  const [message, setMessage] = useState(generatedMessage);
  useEffect(() => setMessage(generatedMessage), [generatedMessage]);

  const total = items.reduce((sum, i) => sum + i.qty * i.unitPrice, 0);

  const handleItemChange = (id: string, field: keyof QuoteItem, value: string) => {
    setItems((prev) =>
      prev.map((it) =>
        it.id === id
          ? {
              ...it,
              [field]: field === "description" ? value : Math.max(0, Number(value) || 0),
            }
          : it,
      ),
    );
  };

  const handleAddItem = () => setItems((prev) => [...prev, blankItem()]);
  const handleRemoveItem = (id: string) =>
    setItems((prev) => (prev.length > 1 ? prev.filter((it) => it.id !== id) : prev));

  const handleCopy = () => {
    navigator.clipboard.writeText(message);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const cleanedPhone = phone.replace(/[^\d+]/g, "");
  const whatsappHref = cleanedPhone
    ? `https://wa.me/${cleanedPhone.replace(/^0/, "44").replace(/^\+/, "")}?text=${encodeURIComponent(message)}`
    : null;

  const handleMarkSent = () => {
    if (!selectedLead) return;
    onMarkQuoteSent(selectedLead.id);
    setMarkedSent(true);
  };

  return (
    <div className="space-y-5 pb-12">
      <div className="bg-[#121216] p-6 rounded-2xl border border-[#272732] shadow-sm">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#f1b844] uppercase tracking-wider">
          <MessageSquareText className="w-4 h-4" />
          Quote a Job
        </div>
        <h1 className="text-2xl md:text-3xl font-bold text-[#f4f4f7] mt-1">
          Send a Quote Message
        </h1>
        <p className="text-xs text-[#9494a6] mt-0.5">
          Fill in what you priced up on site — the message writes itself. Send it straight to
          WhatsApp, or copy it for email or text.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Left: inputs */}
        <div className="trade-card p-4 sm:p-5 space-y-4">
          {leads.length > 0 && (
            <div>
              <label className="block text-xs text-[#9494a6] mb-1">
                Which customer? (optional)
              </label>
              <select
                value={selectedLeadId}
                onChange={(e) => setSelectedLeadId(e.target.value)}
                className="w-full bg-[#18181e] border border-[#272732] rounded-xl px-3 py-2.5 text-sm text-[#f4f4f7] focus:outline-none focus:border-[#f1b844]"
              >
                <option value="">— Type a name manually —</option>
                {leads.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.customerName} {l.address ? `· ${l.address}` : ""}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#9494a6] mb-1">Customer Name</label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Andra Dudan"
                className="w-full bg-[#18181e] border border-[#272732] rounded-xl px-3 py-2.5 text-sm text-[#f4f4f7] focus:outline-none focus:border-[#f1b844]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#9494a6] mb-1">
                Phone (for WhatsApp)
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 07123 456789"
                className="w-full bg-[#18181e] border border-[#272732] rounded-xl px-3 py-2.5 text-sm text-[#f4f4f7] focus:outline-none focus:border-[#f1b844]"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs text-[#9494a6] mb-1">Quote Type</span>
            <div className="flex items-center gap-1 bg-[#09090b] p-1.5 rounded-xl border border-[#272732]">
              <button
                type="button"
                onClick={() => setIncludePrices(true)}
                className={`flex-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  includePrices
                    ? "bg-[#f1b844] text-[#09090b] shadow-sm"
                    : "text-[#9494a6] hover:text-[#f4f4f7]"
                }`}
              >
                With Prices
              </button>
              <button
                type="button"
                onClick={() => setIncludePrices(false)}
                className={`flex-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  !includePrices
                    ? "bg-[#f1b844] text-[#09090b] shadow-sm"
                    : "text-[#9494a6] hover:text-[#f4f4f7]"
                }`}
              >
                Scope Only (No Prices)
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#f1b844] uppercase tracking-wider">
                Work Items
              </span>
              <button
                type="button"
                onClick={handleAddItem}
                className="flex items-center gap-1 text-xs text-[#f1b844] hover:text-[#fde68a]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Item</span>
              </button>
            </div>

            {items.map((item) => (
              <div key={item.id} className="p-3 bg-[#18181e] rounded-xl border border-[#272732] space-y-2">
                <div className="flex items-start gap-2">
                  <textarea
                    rows={2}
                    value={item.description}
                    onChange={(e) => handleItemChange(item.id, "description", e.target.value)}
                    placeholder="e.g. Living room walls & ceiling, 2 coats Diamond Matt"
                    className="flex-1 bg-[#121216] border border-[#272732] rounded-lg px-2.5 py-1.5 text-xs text-[#f4f4f7] resize-none focus:outline-none focus:border-[#f1b844]"
                  />
                  {items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(item.id)}
                      className="p-1.5 text-[#9494a6] hover:text-rose-400 shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {includePrices && (
                  <div className="flex items-center gap-2">
                    <div className="w-16">
                      <input
                        type="number"
                        min="1"
                        value={item.qty}
                        onChange={(e) => handleItemChange(item.id, "qty", e.target.value)}
                        className="w-full bg-[#121216] border border-[#272732] rounded-lg px-2 py-1.5 text-xs text-[#f4f4f7] text-center focus:outline-none focus:border-[#f1b844]"
                      />
                    </div>
                    <span className="text-[10px] text-[#9494a6]">×</span>
                    <div className="flex-1 relative">
                      <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-[#9494a6]">£</span>
                      <input
                        type="number"
                        step="5"
                        min="0"
                        value={item.unitPrice}
                        onChange={(e) => handleItemChange(item.id, "unitPrice", e.target.value)}
                        className="w-full bg-[#121216] border border-[#272732] rounded-lg pl-5 pr-2 py-1.5 text-xs text-[#f4f4f7] text-right focus:outline-none focus:border-[#f1b844]"
                      />
                    </div>
                    <span className="text-xs font-bold text-[#f1b844] w-16 text-right">
                      £{(item.qty * item.unitPrice).toFixed(2)}
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>

          {includePrices && (
            <div className="flex items-center justify-between pt-2 border-t border-[#272732]">
              <span className="text-xs text-[#9494a6]">Total</span>
              <span className="text-lg font-bold text-[#fde68a]">£{total.toFixed(2)}</span>
            </div>
          )}
        </div>

        {/* Right: generated message + actions */}
        <div className="trade-card p-4 sm:p-5 space-y-4 flex flex-col">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#f1b844] uppercase tracking-wider">
              Ready to Send
            </span>
            <span className="text-[10px] text-[#9494a6]">Edit freely before sending</span>
          </div>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="flex-1 whitespace-pre-wrap break-words bg-[#18181e] border border-[#272732] rounded-xl p-4 text-xs text-[#f4f4f7] leading-relaxed font-sans min-h-[280px] resize-none focus:outline-none focus:border-[#f1b844]"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {whatsappHref ? (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 py-3 rounded-xl bg-[#25D366] text-white font-bold text-sm shadow-sm transition-all active:scale-[0.98]"
              >
                <Send className="w-4 h-4" />
                Open in WhatsApp
              </a>
            ) : (
              <button
                type="button"
                disabled
                title="Add a phone number above to open WhatsApp directly"
                className="flex items-center justify-center gap-1.5 py-3 rounded-xl bg-[#18181e] text-[#9494a6] border border-[#272732] font-bold text-sm opacity-60 cursor-not-allowed"
              >
                <Send className="w-4 h-4" />
                Open in WhatsApp
              </button>
            )}

            <button
              type="button"
              onClick={handleCopy}
              className="flex items-center justify-center gap-1.5 py-3 rounded-xl bg-[#f1b844] hover:bg-[#fde68a] text-[#09090b] font-bold text-sm shadow-goldGlowSm transition-all active:scale-[0.98]"
            >
              {copied ? <CheckCircle2 className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? "Copied!" : "Copy Message"}
            </button>
          </div>

          {selectedLead && (
            <button
              type="button"
              onClick={handleMarkSent}
              disabled={markedSent}
              className="w-full py-2.5 rounded-xl bg-[#18181e] hover:bg-[#272732] border border-[#272732] text-xs font-semibold text-[#9494a6] hover:text-[#f4f4f7] transition-all disabled:opacity-60"
            >
              {markedSent ? "✓ Marked as Quote Sent in Leads CRM" : `Mark ${selectedLead.customerName}'s lead as "Quote Sent"`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
