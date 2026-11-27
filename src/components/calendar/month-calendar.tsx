"use client";

import React, { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ScheduledJob } from "./schedule-view";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const STATUS_DOT: Record<ScheduledJob["status"], string> = {
  upcoming: "bg-sky-400",
  in_progress: "bg-amber-400",
  completed: "bg-emerald-400",
  cancelled: "bg-rose-400",
};

function toDateKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Every calendar-day key a job spans, inclusive of both ends (a job
 *  booked 11th–13th should show on all three days, not just the first). */
function jobDateKeys(job: ScheduledJob): string[] {
  const start = new Date(`${job.startDate}T00:00:00`);
  const end = new Date(`${job.endDate}T00:00:00`);
  const keys: string[] = [];
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    keys.push(toDateKey(d));
  }
  return keys.length ? keys : [job.startDate];
}

interface MonthCalendarProps {
  jobs: ScheduledJob[];
  selectedDate: string | null;
  onSelectDate: (dateKey: string | null) => void;
}

export function MonthCalendar({ jobs, selectedDate, onSelectDate }: MonthCalendarProps) {
  const today = useMemo(() => new Date(), []);
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth()); // 0-indexed

  const jobsByDay = useMemo(() => {
    const map = new Map<string, ScheduledJob[]>();
    for (const job of jobs) {
      for (const key of jobDateKeys(job)) {
        if (!map.has(key)) map.set(key, []);
        map.get(key)!.push(job);
      }
    }
    return map;
  }, [jobs]);

  const cells = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const offset = (firstOfMonth.getDay() + 6) % 7; // Mon-first offset
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const totalCells = Math.ceil((offset + daysInMonth) / 7) * 7;

    return Array.from({ length: totalCells }, (_, i) => {
      const date = new Date(viewYear, viewMonth, i - offset + 1);
      return { date, inMonth: date.getMonth() === viewMonth };
    });
  }, [viewYear, viewMonth]);

  const goPrev = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNext = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const todayKey = toDateKey(today);

  return (
    <div className="trade-card p-4 sm:p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-serif font-bold text-base text-[#efe9dd]">
          {MONTH_NAMES[viewMonth]} {viewYear}
        </h3>
        <div className="flex items-center gap-1.5">
          <button
            onClick={goPrev}
            className="p-1.5 rounded-lg bg-[#18181e] hover:bg-[#272732] border border-[#272732] text-[#a99f8c] transition-all"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              setViewYear(today.getFullYear());
              setViewMonth(today.getMonth());
              onSelectDate(todayKey);
            }}
            className="px-2.5 py-1 rounded-lg bg-[#18181e] hover:bg-[#272732] border border-[#272732] text-[#c9a24b] text-[11px] font-semibold transition-all"
          >
            Today
          </button>
          <button
            onClick={goNext}
            className="p-1.5 rounded-lg bg-[#18181e] hover:bg-[#272732] border border-[#272732] text-[#a99f8c] transition-all"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="grid grid-cols-7 gap-px min-w-[560px] rounded-xl overflow-hidden border border-[#272732] bg-[#272732]">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="bg-[#18181e] px-2 py-1.5 text-center text-[10px] font-bold uppercase tracking-wide text-[#a99f8c]"
            >
              {day}
            </div>
          ))}

          {cells.map(({ date, inMonth }, i) => {
            const key = toDateKey(date);
            const dayJobs = jobsByDay.get(key) ?? [];
            const isToday = key === todayKey;
            const isSelected = key === selectedDate;

            return (
              <button
                key={i}
                onClick={() => onSelectDate(isSelected ? null : key)}
                className={`min-h-[76px] p-1.5 text-left align-top transition-all ${
                  inMonth ? "bg-[#121216]" : "bg-[#0d0d11]"
                } ${isSelected ? "ring-2 ring-inset ring-[#f1b844]" : "hover:bg-[#18181e]"}`}
              >
                <span
                  className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] ${
                    isToday
                      ? "bg-[#f1b844] text-[#09090b] font-bold"
                      : inMonth
                        ? "text-[#f4f4f7]"
                        : "text-[#4a4a58]"
                  }`}
                >
                  {date.getDate()}
                </span>
                <div className="mt-1 space-y-0.5">
                  {dayJobs.slice(0, 2).map((job) => (
                    <div
                      key={job.id}
                      className="flex items-center gap-1 truncate rounded bg-[#18181e] px-1 py-0.5 text-[10px] text-[#efe9dd]"
                    >
                      <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${STATUS_DOT[job.status]}`} />
                      <span className="truncate">{job.client}</span>
                    </div>
                  ))}
                  {dayJobs.length > 2 && (
                    <p className="px-1 text-[10px] text-[#a99f8c]">+{dayJobs.length - 2} more</p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-4 mt-3 text-[10px] text-[#a99f8c]">
        {(Object.keys(STATUS_DOT) as ScheduledJob["status"][]).map((status) => (
          <span key={status} className="flex items-center gap-1.5">
            <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[status]}`} />
            {status.replace("_", " ")}
          </span>
        ))}
      </div>
    </div>
  );
}
