"use client";

import React, { useState, useTransition } from "react";
import { Building2, Landmark, Calendar, Copy, Save, Eye, EyeOff } from "lucide-react";
import type { Company } from "@/lib/types";
import { updateCompany } from "@/lib/actions/company";

function Field({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="block text-xs text-[#9494a6] mb-1">{label}</label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-[#18181e] border border-[#272732] rounded-xl px-3 py-2 text-xs text-[#f4f4f7] focus:outline-none focus:border-[#f1b844] transition-all"
      />
    </div>
  );
}

// Bank account number / sort code — masked until deliberately revealed, so
// it isn't sitting in plain text in the DOM/on-screen every time this page
// is open (it's your own data, but still worth not flashing on a shared
// screen or in a screenshot by default).
function MaskedField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const [revealed, setRevealed] = useState(false);
  const masked = value ? "•".repeat(Math.max(4, value.length)) : "";

  return (
    <div>
      <label className="block text-xs text-[#9494a6] mb-1">{label}</label>
      <div className="relative">
        <input
          value={revealed ? value : masked}
          onChange={(e) => onChange(e.target.value)}
          readOnly={!revealed}
          onFocus={() => setRevealed(true)}
          placeholder={placeholder}
          className="w-full bg-[#18181e] border border-[#272732] rounded-xl px-3 py-2 pr-9 text-xs text-[#f4f4f7] focus:outline-none focus:border-[#f1b844] transition-all tracking-wider"
        />
        <button
          type="button"
          onClick={() => setRevealed((r) => !r)}
          tabIndex={-1}
          title={revealed ? "Hide" : "Show"}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#9494a6] hover:text-[#f1b844]"
        >
          {revealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>
  );
}

interface SettingsPanelProps {
  company: Company;
  webcalUrl: string;
}

export function SettingsPanel({ company, webcalUrl }: SettingsPanelProps) {
  const [name, setName] = useState(company.name);
  const [ownerName, setOwnerName] = useState(company.owner_name ?? "");
  const [registrationNumber, setRegistrationNumber] = useState(company.registration_number ?? "");
  const [phone, setPhone] = useState(company.phone ?? "");
  const [email, setEmail] = useState(company.email ?? "");
  const [addressLine1, setAddressLine1] = useState(company.address_line1 ?? "");
  const [addressLine2, setAddressLine2] = useState(company.address_line2 ?? "");
  const [city, setCity] = useState(company.city ?? "");
  const [postcode, setPostcode] = useState(company.postcode ?? "");
  const [bankName, setBankName] = useState(company.bank_name ?? "");
  const [bankAccountName, setBankAccountName] = useState(company.bank_account_name ?? "");
  const [bankAccountNumber, setBankAccountNumber] = useState(company.bank_account_number ?? "");
  const [bankSortCode, setBankSortCode] = useState(company.bank_sort_code ?? "");

  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [copiedFeed, setCopiedFeed] = useState(false);

  const handleSave = () => {
    setError(null);
    setSaved(false);
    startTransition(async () => {
      try {
        await updateCompany({
          name,
          ownerName: ownerName || null,
          registrationNumber: registrationNumber || null,
          phone: phone || null,
          email: email || null,
          addressLine1: addressLine1 || null,
          addressLine2: addressLine2 || null,
          city: city || null,
          postcode: postcode || null,
          bankName: bankName || null,
          bankAccountName: bankAccountName || null,
          bankAccountNumber: bankAccountNumber || null,
          bankSortCode: bankSortCode || null,
        });
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to save.");
      }
    });
  };

  const handleCopyFeed = () => {
    navigator.clipboard.writeText(webcalUrl);
    setCopiedFeed(true);
    setTimeout(() => setCopiedFeed(false), 3000);
  };

  return (
    <div className="space-y-6 pb-12 max-w-3xl">
      <div className="bg-[#121216] p-6 rounded-2xl border border-[#272732] shadow-sm">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#f1b844] uppercase tracking-wider">
          <Building2 className="w-4 h-4" />
          Company Settings
        </div>
        <h1 className="text-2xl md:text-3xl font-bold text-[#f4f4f7] mt-1">Your Company Details</h1>
        <p className="text-xs text-[#9494a6] mt-0.5">
          Used on every invoice PDF, in customer emails, and on receipts.
        </p>
      </div>

      <div className="trade-card p-6 space-y-4">
        <h3 className="text-xs font-semibold text-[#f1b844] uppercase tracking-wider">Company Details</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Company Name" value={name} onChange={setName} />
          <Field label="Owner Name" value={ownerName} onChange={setOwnerName} />
          <Field label="Company Registration No." value={registrationNumber} onChange={setRegistrationNumber} />
          <Field label="Phone" value={phone} onChange={setPhone} />
          <Field label="Email" value={email} onChange={setEmail} />
          <Field label="Postcode" value={postcode} onChange={setPostcode} />
          <Field label="Address Line 1" value={addressLine1} onChange={setAddressLine1} />
          <Field label="Address Line 2" value={addressLine2} onChange={setAddressLine2} />
          <Field label="City / Region" value={city} onChange={setCity} />
        </div>
      </div>

      <div className="trade-card p-6 space-y-4">
        <h3 className="text-xs font-semibold text-[#f1b844] uppercase tracking-wider flex items-center gap-2">
          <Landmark className="w-3.5 h-3.5" />
          Bank Details
        </h3>
        <p className="text-[11px] text-[#9494a6] -mt-2">
          Shown on invoices so customers can pay by bank transfer, alongside the card payment link.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Bank Name" value={bankName} onChange={setBankName} />
          <Field label="Account Name" value={bankAccountName} onChange={setBankAccountName} />
          <MaskedField label="Account Number" value={bankAccountNumber} onChange={setBankAccountNumber} />
          <MaskedField label="Sort Code" value={bankSortCode} onChange={setBankSortCode} />
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-400">
          {error}
        </div>
      )}

      <button
        onClick={handleSave}
        disabled={isPending}
        className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-[#f1b844] hover:bg-[#fde68a] text-[#09090b] shadow-goldGlowSm transition-all disabled:opacity-60"
      >
        <Save className="w-3.5 h-3.5" />
        {isPending ? "Saving…" : saved ? "Saved ✓" : "Save Changes"}
      </button>

      <div className="trade-card p-6 space-y-3">
        <h3 className="text-xs font-semibold text-[#f1b844] uppercase tracking-wider flex items-center gap-2">
          <Calendar className="w-3.5 h-3.5" />
          Phone Calendar Sync
        </h3>
        <p className="text-[11px] text-[#9494a6]">
          Subscribe to this link from your phone&apos;s calendar app to see every booked job here,
          kept up to date automatically. It&apos;s a private link — don&apos;t share it publicly.
        </p>
        <div className="flex items-center gap-2">
          <input
            readOnly
            value={webcalUrl}
            onFocus={(e) => e.target.select()}
            className="flex-1 bg-[#18181e] border border-[#272732] rounded-xl px-3 py-2 text-[11px] text-[#9494a6] font-mono focus:outline-none"
          />
          <button
            onClick={handleCopyFeed}
            disabled={!webcalUrl}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#18181e] hover:bg-[#272732] border border-[#272732] text-xs text-[#e7c977] disabled:opacity-50 flex-shrink-0"
          >
            <Copy className="w-3.5 h-3.5" />
            {copiedFeed ? "Copied" : "Copy"}
          </button>
        </div>
      </div>
    </div>
  );
}
