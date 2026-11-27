"use client";

import React, { useState, useMemo } from "react";
import {
  TrendingUp,
  TrendingDown,
  AlertCircle,
  ArrowUpRight,
  Send,
  Building,
  Sparkles,
} from "lucide-react";
import {
  Invoice,
  ExpenseReceipt,
  TimeframePeriod,
  FinancialStats,
} from "@/types";
import { calculateFinancials } from "@/lib/data";
import { MonthCalendar } from "@/components/calendar/month-calendar";
import type { ScheduledJob } from "@/components/calendar/schedule-view";

interface FinancialOverviewProps {
  invoices: Invoice[];
  expenses: ExpenseReceipt[];
  jobs: ScheduledJob[];
  onOpenInvoice: (invoice: Invoice) => void;
  onOpenAIEstimator: () => void;
  onOpenSchedule: (dateKey: string | null) => void;
  companyName: string;
}

export function FinancialOverview({
  invoices,
  expenses,
  jobs,
  onOpenInvoice,
  onOpenAIEstimator,
  onOpenSchedule,
  companyName,
}: FinancialOverviewProps) {
  const [period, setPeriod] = useState<TimeframePeriod>("year");
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());

  // The year picker only changes anything for the "year" view — for
  // week/month we still want it anchored to today, not Jan 1st of
  // whichever year is selected.
  const referenceDate = useMemo(() => {
    const now = new Date();
    if (period === "year") return new Date(selectedYear, now.getMonth(), now.getDate());
    return now;
  }, [period, selectedYear]);

  const stats: FinancialStats = useMemo(() => {
    return calculateFinancials(invoices, expenses, period, referenceDate);
  }, [invoices, expenses, period, referenceDate]);

  return (
    <div className="space-y-5 pb-16 md:pb-10">
      {/* Top Banner & Modern Timeframe Dropdown */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#121216] p-4 sm:p-5 rounded-2xl border border-[#272732] shadow-sm">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#f4f4f7] tracking-tight">
            Overview
          </h1>
          <p className="text-xs text-[#9494a6]">{companyName}</p>
        </div>

        {/* Timeframe Selector Pill */}
        <div className="flex items-center gap-1.5 bg-[#09090b] p-1.5 rounded-xl border border-[#272732] self-start sm:self-auto">
          <button
            onClick={() => setPeriod("week")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              period === "week"
                ? "bg-[#f1b844] text-[#09090b] shadow-sm"
                : "text-[#9494a6] hover:text-[#f4f4f7]"
            }`}
          >
            Week
          </button>
          <button
            onClick={() => setPeriod("month")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              period === "month"
                ? "bg-[#f1b844] text-[#09090b] shadow-sm"
                : "text-[#9494a6] hover:text-[#f4f4f7]"
            }`}
          >
            Month
          </button>
          <button
            onClick={() => setPeriod("year")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              period === "year"
                ? "bg-[#f1b844] text-[#09090b] shadow-sm"
                : "text-[#9494a6] hover:text-[#f4f4f7]"
            }`}
          >
            Year
          </button>

          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            aria-label="Select Financial Year"
            className="bg-[#18181e] border border-[#272732] text-[#f4f4f7] text-xs rounded-lg px-2 py-1 focus:outline-none ml-1"
          >
            <option value={2026}>2026</option>
            <option value={2025}>2025</option>
          </select>
        </div>
      </div>

      {/* Modern KPI Cards Grid (NO VAT) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Gross Earnings */}
        <div className="trade-card p-4 sm:p-5 hover:border-[#3f3f50] transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-medium text-[#9494a6]">
              Total Billed Earnings
            </span>
            <div className="w-7 h-7 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
              <TrendingUp className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-2 sm:mt-3">
            <div className="text-xl sm:text-2xl font-bold text-[#f4f4f7] tracking-tight">
              £{stats.grossEarnings.toLocaleString("en-GB", { minimumFractionDigits: 2 })}
            </div>
            <div className="flex items-center gap-1 mt-1 text-[11px] text-emerald-400">
              <ArrowUpRight className="w-3 h-3" />
              <span>{stats.paidInvoicesCount} Paid Invoices</span>
            </div>
          </div>
        </div>

        {/* Total Spendings */}
        <div className="trade-card p-4 sm:p-5 hover:border-[#3f3f50] transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-medium text-[#9494a6]">
              Total Trade Spendings
            </span>
            <div className="w-7 h-7 rounded-lg bg-rose-500/15 text-rose-400 flex items-center justify-center">
              <TrendingDown className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-2 sm:mt-3">
            <div className="text-xl sm:text-2xl font-bold text-[#f4f4f7] tracking-tight">
              £{stats.totalSpendings.toLocaleString("en-GB", { minimumFractionDigits: 2 })}
            </div>
            <div className="flex items-center gap-1 mt-1 text-[11px] text-[#9494a6]">
              <span>Materials: £{stats.materialSpendTotal.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Net Profit & Margin */}
        <div className="trade-card-glow p-4 sm:p-5 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-bold text-[#f1b844]">
              Net Trade Profit
            </span>
            {stats.grossEarnings > 0 && (
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#f1b844]/20 text-[#fde68a]">
                {stats.profitMarginPercent}% Margin
              </span>
            )}
          </div>
          <div className="mt-2 sm:mt-3">
            <div className="text-xl sm:text-2xl font-bold text-[#fde68a] tracking-tight">
              £{stats.netProfit.toLocaleString("en-GB", { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-[#9494a6] mt-1">
              {/* No paid invoices yet means "margin" is meaningless — don't
                  assert a health label the numbers don't support. */}
              {stats.grossEarnings === 0
                ? stats.netProfit < 0
                  ? "No earnings yet — spending outpacing income"
                  : "No activity yet this period"
                : stats.profitMarginPercent >= 65
                  ? "Healthy margin (Target 65%+)"
                  : stats.profitMarginPercent >= 0
                    ? "Below target margin (Target 65%+)"
                    : "Operating at a loss this period"}
            </div>
          </div>
        </div>

        {/* Corporation Tax Reserve Pot (NO VAT) */}
        <div className="trade-card p-4 sm:p-5 border-[#f1b844]/30 hover:border-[#f1b844]/60 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[11px] sm:text-xs font-bold text-[#f4f4f7] flex items-center gap-1">
              <Building className="w-3 h-3 text-[#f1b844]" />
              Corp. Tax Pot (19%)
            </span>
          </div>
          <div className="mt-2 sm:mt-3">
            <div className="text-xl sm:text-2xl font-bold text-[#f4f4f7] tracking-tight">
              £{stats.corporationTaxEstimate.toLocaleString("en-GB", { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-[#9494a6] mt-1">
              Est. UK Corp Tax reserve
            </div>
          </div>
        </div>
      </div>

      {/* Outstanding Invoices Alert Card */}
      {stats.unpaidInvoicesCount > 0 && (() => {
        const oldestPending = [...invoices]
          .filter((i) => i.status === "sent" || i.status === "overdue")
          .sort((a, b) => a.dateIssued.localeCompare(b.dateIssued))[0];
        return (
      <div className="bg-[#18181e] border border-amber-500/30 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 flex-shrink-0">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-[#f4f4f7]">
                £{stats.outstandingAmount.toFixed(2)} Pending Payment
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">
                {stats.unpaidInvoicesCount} Unpaid
              </span>
            </div>
            {oldestPending && (
              <p className="text-xs text-[#9494a6] mt-0.5">
                Includes Invoice {oldestPending.invoiceNumber} to {oldestPending.billedTo} (
                {oldestPending.clientAddress}) for £{oldestPending.total.toFixed(2)}
              </p>
            )}
          </div>
        </div>

        <button
          onClick={() => {
            const pendingInv = invoices.find((i) => i.status === "sent" || i.status === "overdue");
            if (pendingInv) onOpenInvoice(pendingInv);
          }}
          className="px-3.5 py-1.5 rounded-xl bg-[#09090b] hover:bg-[#272732] border border-amber-500/40 text-amber-300 text-xs font-semibold transition-all flex items-center gap-1.5 self-end sm:self-auto"
        >
          <Send className="w-3.5 h-3.5" />
          <span>Chase Payment</span>
        </button>
      </div>
        );
      })()}

      {/* Job Schedule glance — tapping a day jumps to the full Phone
          Schedule tab with that day already selected. Invoices and
          Receipts each already have their own tab; there's no need to
          duplicate their lists here too. */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2">
          <MonthCalendar
            jobs={jobs}
            selectedDate={null}
            onSelectDate={(dateKey) => onOpenSchedule(dateKey)}
          />
        </div>

        <div className="p-4 rounded-2xl bg-[#18181e] border border-[#f1b844]/30 space-y-2 h-fit">
          <div className="text-xs font-bold text-[#f1b844] flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5" />
            Need to price a room?
          </div>
          <button
            onClick={onOpenAIEstimator}
            className="w-full py-2 bg-[#f1b844] hover:bg-[#fde68a] text-[#09090b] font-bold text-xs rounded-xl transition-all"
          >
            Launch AI Estimator &rarr;
          </button>
        </div>
      </div>
    </div>
  );
}
