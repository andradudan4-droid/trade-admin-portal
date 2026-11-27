"use client";

import React from "react";
import {
  Users,
  Phone,
  Mail,
  MapPin,
  MessageSquare,
  FileText,
  Trash2,
} from "lucide-react";
import { Lead } from "@/types";

const STATUS_LABELS: Record<Lead["status"], string> = {
  new: "New",
  contacted: "Contacted",
  site_visit_scheduled: "Site Visit Scheduled",
  quote_sent: "Quote Sent",
  won: "Won",
  lost: "Lost",
};

const STATUS_ORDER: Lead["status"][] = [
  "new",
  "contacted",
  "site_visit_scheduled",
  "quote_sent",
  "won",
  "lost",
];

interface LeadsPipelineProps {
  leads: Lead[];
  onConvertToInvoice: (lead: Lead) => void;
  onStatusChange?: (id: string, status: Lead["status"]) => void;
  onDelete?: (id: string) => void;
}

export function LeadsPipeline({ leads, onConvertToInvoice, onStatusChange, onDelete }: LeadsPipelineProps) {
  // Renders straight from the `leads` prop — the parent already holds the
  // real, up-to-date list (it applies status changes and deletes there),
  // so keeping a second local copy in sync was just duplicate state that
  // could go stale.
  const updateLeadStatus = (id: string, status: Lead["status"]) => {
    onStatusChange?.(id, status);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-[#1c1812] via-[#231e17] to-[#1c1812] p-6 rounded-2xl border border-[#c9a24b]/30 shadow-lg">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#c9a24b] uppercase tracking-wider">
            <Users className="w-4 h-4" />
            Website Enquiries & Inbound CRM
          </div>
          <h1 className="font-serif text-2xl md:text-3xl font-bold text-[#efe9dd] mt-1">
            Leads & Customer Pipeline
          </h1>
          <p className="text-xs text-[#a99f8c] mt-0.5">
            Direct intake from your website and referrals. Convert any lead to a draft invoice with 1 click.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto">
          <span className="px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
            {leads.filter((l) => l.status === "new").length} New Leads Today
          </span>
        </div>
      </div>

      {/* Leads Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {leads.map((lead) => (
          <div
            key={lead.id}
            className="trade-card p-6 flex flex-col justify-between space-y-4 hover:border-[#c9a24b]/40 transition-all group"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-serif font-bold text-base text-[#efe9dd]">
                  {lead.customerName}
                </span>
                <select
                  value={lead.status}
                  onChange={(e) => updateLeadStatus(lead.id, e.target.value as Lead["status"])}
                  className={`text-[10px] uppercase font-bold px-2 py-1 rounded-full appearance-none cursor-pointer focus:outline-none ${
                    lead.status === "new"
                      ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                      : lead.status === "won"
                      ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                      : lead.status === "lost"
                      ? "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                      : lead.status === "site_visit_scheduled"
                      ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                      : "bg-sky-500/20 text-sky-400 border border-sky-500/30"
                  }`}
                >
                  {STATUS_ORDER.map((status) => (
                    <option key={status} value={status} className="bg-[#1c1812] text-[#efe9dd] normal-case">
                      {STATUS_LABELS[status]}
                    </option>
                  ))}
                </select>
              </div>

              {/* Contact Info */}
              <div className="space-y-1.5 text-xs text-[#a99f8c]">
                <div className="flex items-center gap-2 text-[#efe9dd]">
                  <MapPin className="w-3.5 h-3.5 text-[#c9a24b]" />
                  <span>{lead.address}, {lead.postcode}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-[#c9a24b]" />
                  <a href={`tel:${lead.phone}`} className="hover:text-[#c9a24b]">
                    {lead.phone}
                  </a>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-[#c9a24b]" />
                  <a href={`mailto:${lead.email}`} className="hover:text-[#c9a24b] truncate">
                    {lead.email}
                  </a>
                </div>
              </div>

              {/* Job Scope */}
              <div className="p-3 bg-[#14110d] rounded-xl border border-[#c9a24b]/15 text-xs space-y-1">
                <span className="text-[10px] text-[#c9a24b] font-bold block uppercase">
                  Project Scope
                </span>
                <p className="text-[#efe9dd]/90 leading-snug">
                  {lead.projectType}
                </p>
                <div className="pt-1 flex justify-between text-[11px] text-[#a99f8c]">
                  <span>Est. Budget:</span>
                  <span className="font-semibold text-[#e7c977]">
                    £{lead.estimatedBudget.toFixed(2)}
                  </span>
                </div>
              </div>

              <p className="text-[11px] text-[#a99f8c] italic">
                "{lead.notes}"
              </p>
            </div>

            {/* Actions */}
            <div className="pt-3 border-t border-[#c9a24b]/20 space-y-2">
              <div className="flex items-center gap-2">
                <a
                  href={`https://wa.me/${lead.phone.replace(/\s+/g, "").replace(/^0/, "44")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#231e17] hover:bg-[#2c261e] border border-[#c9a24b]/20 text-xs font-semibold text-[#efe9dd] transition-all"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-[#25D366]" />
                  <span>WhatsApp</span>
                </a>

                <button
                  onClick={() => onConvertToInvoice(lead)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#c9a24b] hover:bg-[#e7c977] text-xs font-bold text-[#14110d] shadow-goldGlowSm transition-all"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Draft Quote</span>
                </button>

                {onDelete && (
                  <button
                    onClick={() => onDelete(lead.id)}
                    title="Delete lead"
                    className="flex items-center justify-center px-3 py-2 rounded-xl bg-[#231e17] hover:bg-rose-500/20 border border-[#c9a24b]/20 hover:border-rose-500/30 text-[#a99f8c] hover:text-rose-400 transition-all"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
