"use client";

import React from "react";
import Image from "next/image";
import {
  Bot,
  Search,
  MapPin,
  Settings as SettingsIcon,
  LogOut,
} from "lucide-react";
import { logout } from "@/lib/actions/auth";
import type { Company } from "@/lib/types";

interface HeaderProps {
  onOpenAICopilot: () => void;
  onOpenSettings: () => void;
  searchTerm?: string;
  onSearchChange?: (val: string) => void;
  company: Company | null;
}

export function Header({
  onOpenAICopilot,
  onOpenSettings,
  searchTerm = "",
  onSearchChange,
  company,
}: HeaderProps) {
  const location = [company?.city, company?.postcode].filter(Boolean).join(", ");
  return (
    <header className="h-16 border-b border-[#272732] bg-[#0d0d11]/90 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between sticky top-0 z-20">
      {/* Left: Mobile Brand / Search */}
      <div className="flex items-center gap-3 flex-1 max-w-xl">
        {/* Mobile Logo Brand */}
        <div className="flex md:hidden items-center gap-2">
          <div className="relative w-8 h-8 rounded-full overflow-hidden border border-[#f1b844]/40 bg-black flex-shrink-0">
            <Image
              src="/logo.png"
              alt={company?.name ?? "Company logo"}
              fill
              sizes="32px"
              className="object-cover"
            />
          </div>
          <span className="font-bold text-xs text-[#f4f4f7] tracking-wider truncate max-w-[160px]">
            {(company?.name ?? "Your Company").toUpperCase()}
          </span>
        </div>

        {/* Desktop Badges */}
        {location && (
          <div className="hidden lg:flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] bg-[#121216] border border-[#272732] text-[#f4f4f7]">
              <MapPin className="w-3 h-3 text-[#f1b844]" />
              {location}
            </span>
          </div>
        )}

        {/* Search */}
        <div className="relative flex-1 hidden sm:block">
          <Search className="w-3.5 h-3.5 text-[#9494a6] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search invoices, clients, or spendings..."
            value={searchTerm}
            onChange={(e) => onSearchChange && onSearchChange(e.target.value)}
            className="w-full bg-[#121216] border border-[#272732] rounded-xl pl-9 pr-3 py-1.5 text-xs text-[#f4f4f7] placeholder-[#9494a6]/60 focus:outline-none focus:border-[#f1b844] transition-all"
          />
        </div>
      </div>

      {/* Right: Quick Actions */}
      <div className="flex items-center gap-2">
        {/* Settings & Logout — mobile only; desktop has these in the sidebar */}
        <button
          onClick={onOpenSettings}
          className="md:hidden p-2 rounded-xl bg-[#121216] hover:bg-[#18181e] border border-[#272732] text-[#9494a6] hover:text-[#f1b844] transition-all"
          title="Settings"
        >
          <SettingsIcon className="w-4 h-4" />
        </button>
        <form action={logout} className="md:hidden">
          <button
            type="submit"
            className="p-2 rounded-xl bg-[#121216] hover:bg-rose-500/20 border border-[#272732] text-[#9494a6] hover:text-rose-400 transition-all"
            title="Log out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </form>

        {/* AI Estimator */}
        <button
          onClick={onOpenAICopilot}
          className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-[#121216] hover:bg-[#18181e] border border-[#272732] text-[#f4f4f7] transition-all"
        >
          <Bot className="w-3.5 h-3.5 text-[#f1b844]" />
          <span>AI Pricing</span>
        </button>
      </div>
    </header>
  );
}
