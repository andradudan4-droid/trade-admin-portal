"use client";

import React from "react";
import Image from "next/image";
import {
  LayoutDashboard,
  ReceiptText,
  FileSpreadsheet,
  Bot,
  Users,
  Calendar,
  MessageSquareText,
  Settings as SettingsIcon,
  LogOut,
  ExternalLink,
} from "lucide-react";
import { logout } from "@/lib/actions/auth";
import type { Company } from "@/lib/types";

interface SidebarProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  company: Company | null;
}

const NAV_ITEMS = [
  {
    id: "dashboard",
    label: "Overview",
    icon: LayoutDashboard,
  },
  {
    id: "invoices",
    label: "Invoices & Billing",
    icon: ReceiptText,
  },
  {
    id: "receipts",
    label: "Receipts & HMRC",
    icon: FileSpreadsheet,
  },
  {
    id: "ai-copilot",
    label: "AI Estimator",
    icon: Bot,
    highlight: true,
  },
  {
    id: "calendar",
    label: "Phone Schedule",
    icon: Calendar,
  },
  {
    id: "leads",
    label: "Leads CRM",
    icon: Users,
  },
  {
    id: "quote",
    label: "Quote a Job",
    icon: MessageSquareText,
  },
  {
    id: "settings",
    label: "Settings",
    icon: SettingsIcon,
  },
];

export function Sidebar({ currentTab, onSelectTab, company }: SidebarProps) {
  const regAndCity = [
    company?.registration_number ? `Reg ${company.registration_number}` : null,
    company?.city,
  ]
    .filter(Boolean)
    .join(" · ");

  // No dedicated "website" field on the company yet — the domain in their
  // own email address is the best signal we have without a schema change.
  const websiteDomain = company?.email?.split("@")[1] ?? null;

  const ownerInitials = (company?.owner_name ?? "")
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <aside className="hidden md:flex w-72 bg-[#0d0d11] border-r border-[#272732] flex-col justify-between h-screen sticky top-0 select-none z-30">
      {/* Top Branding Section */}
      <div className="flex flex-col">
        {/* Company Header */}
        <div className="p-5 border-b border-[#272732] bg-[#121216]">
          <div className="flex items-center gap-3">
            <div className="relative w-11 h-11 rounded-full overflow-hidden border border-[#f1b844]/40 bg-black flex-shrink-0 shadow-sm">
              <Image
                src="/logo.png"
                alt={`${company?.name ?? "Company"} logo`}
                fill
                sizes="44px"
                className="object-cover"
                priority
              />
            </div>
            <div className="overflow-hidden">
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-sm tracking-wider text-[#f4f4f7] truncate">
                  {(company?.name ?? "Your Company").toUpperCase()}
                </span>
              </div>
              {regAndCity && (
                <p className="text-[10px] text-[#9494a6] truncate">{regAndCity}</p>
              )}
            </div>
          </div>
        </div>

        {/* Navigation List */}
        <nav className="p-3 space-y-1 overflow-y-auto max-h-[calc(100vh-220px)]">
          <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#9494a6]/80">
            Navigation
          </div>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;

            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all group ${
                  isActive
                    ? "bg-[#f1b844] text-[#09090b] shadow-goldGlowSm font-bold"
                    : item.highlight
                    ? "text-[#fde68a] hover:bg-[#18181e] hover:text-[#f4f4f7] border border-[#f1b844]/25 bg-[#18181e]/40"
                    : "text-[#f4f4f7]/80 hover:bg-[#18181e] hover:text-[#f4f4f7]"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className={`w-4 h-4 transition-transform group-hover:scale-110 ${
                      isActive
                        ? "text-[#09090b]"
                        : item.highlight
                        ? "text-[#f1b844]"
                        : "text-[#9494a6] group-hover:text-[#f1b844]"
                    }`}
                  />
                  <span>{item.label}</span>
                </div>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Profile & Live Status */}
      <div className="p-4 border-t border-[#272732] bg-[#121216] space-y-3">
        {websiteDomain && (
          <a
            href={`https://${websiteDomain}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between px-3 py-2 text-xs text-[#9494a6] hover:text-[#f1b844] bg-[#09090b] rounded-lg border border-[#272732] transition-colors"
          >
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              {websiteDomain}
            </span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}

        {/* Solo Owner Card */}
        <div className="flex items-center gap-3 pt-1">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#f1b844] to-[#b4821a] flex items-center justify-center text-[#09090b] font-bold text-xs shadow-sm flex-shrink-0">
            {ownerInitials || "?"}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-[#f4f4f7] truncate">
              {company?.owner_name ?? "Account Owner"}
            </p>
            <p className="text-[11px] text-[#f1b844] truncate">Account Owner</p>
          </div>
          <button
            onClick={() => onSelectTab("settings")}
            title="Settings"
            className="p-1.5 rounded-lg bg-[#18181e] hover:bg-[#272732] text-[#9494a6] hover:text-[#f1b844] border border-[#272732] transition-colors flex-shrink-0"
          >
            <SettingsIcon className="w-3.5 h-3.5" />
          </button>
          <form action={logout}>
            <button
              type="submit"
              title="Log out"
              className="p-1.5 rounded-lg bg-[#18181e] hover:bg-rose-500/20 text-[#9494a6] hover:text-rose-400 border border-[#272732] transition-colors flex-shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </div>
    </aside>
  );
}
