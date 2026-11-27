"use client";

import React from "react";
import {
  LayoutDashboard,
  ReceiptText,
  FileSpreadsheet,
  Bot,
  Menu,
} from "lucide-react";

interface MobileNavProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
}

// Tabs reachable from the "More" sheet — anything that doesn't fit one of
// the 5 flat slots below still needs a way in on a phone; the sidebar
// (desktop-only) already reaches every one of these directly.
const MORE_TAB_IDS = ["leads", "quote", "calendar", "settings"];

const TABS = [
  { id: "dashboard", label: "Overview", icon: LayoutDashboard },
  { id: "invoices", label: "Invoices", icon: ReceiptText },
  { id: "ai-copilot", label: "AI Estimator", icon: Bot },
  { id: "receipts", label: "Receipts", icon: FileSpreadsheet },
];

export function MobileNav({ currentTab, onSelectTab }: MobileNavProps) {
  const isMoreActive = MORE_TAB_IDS.includes(currentTab);

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#121216]/95 backdrop-blur-lg border-t border-[#272732] px-2 py-2 flex items-center justify-around safe-area-bottom shadow-2xl">
      {TABS.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          onClick={() => onSelectTab(id)}
          className={`flex flex-col items-center gap-1 p-1 rounded-xl transition-all ${
            currentTab === id
              ? "text-[#f1b844]"
              : "text-[#9494a6] hover:text-[#f4f4f7]"
          }`}
        >
          <Icon className="w-5 h-5" />
          <span className="text-[10px] font-semibold">{label}</span>
        </button>
      ))}

      {/* More — Leads, Quote a Job, Phone Schedule, Settings */}
      <button
        onClick={() => onSelectTab("more")}
        className={`flex flex-col items-center gap-1 p-1 rounded-xl transition-all ${
          isMoreActive
            ? "text-[#f1b844]"
            : "text-[#9494a6] hover:text-[#f4f4f7]"
        }`}
      >
        <Menu className="w-5 h-5" />
        <span className="text-[10px] font-semibold">More</span>
      </button>
    </div>
  );
}
