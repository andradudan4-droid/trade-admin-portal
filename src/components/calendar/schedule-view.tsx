"use client";

import React, { useState } from "react";
import {
  Calendar as CalendarIcon,
  Smartphone,
  MapPin,
  Clock,
  Key,
  Phone,
  Copy,
  Plus,
  CalendarX2,
  Pencil,
} from "lucide-react";
import { Lead } from "@/types";
import { NewJobModal, NewJobInput } from "./new-job-modal";
import { MonthCalendar } from "./month-calendar";

export interface ScheduledJob {
  id: string;
  client: string;
  address: string;
  phone: string;
  startDate: string;
  endDate: string;
  status: "upcoming" | "in_progress" | "completed" | "cancelled";
  scope: string;
  accessNotes: string;
}

const STATUS_STYLES: Record<ScheduledJob["status"], string> = {
  upcoming: "bg-sky-500/20 text-sky-400 border border-sky-500/30",
  in_progress: "bg-amber-500/20 text-amber-400 border border-amber-500/30",
  completed: "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30",
  cancelled: "bg-rose-500/20 text-rose-400 border border-rose-500/30",
};

const STATUS_LABELS: Record<ScheduledJob["status"], string> = {
  upcoming: "Upcoming",
  in_progress: "In Progress",
  completed: "Completed",
  cancelled: "Cancelled",
};

interface ScheduleViewProps {
  jobs: ScheduledJob[];
  webcalUrl: string;
  leads: Lead[];
  onCreateJob: (input: NewJobInput) => Promise<void>;
  onUpdateJob: (jobId: string, input: NewJobInput) => Promise<void>;
  onDeleteJob: (jobId: string) => Promise<void>;
  // Lifted to the parent so the Overview tab's own calendar glance and this
  // full page always agree on which day is selected.
  selectedDate: string | null;
  onSelectDate: (date: string | null) => void;
}

export function ScheduleView({
  jobs,
  webcalUrl,
  leads,
  onCreateJob,
  onUpdateJob,
  onDeleteJob,
  selectedDate,
  onSelectDate,
}: ScheduleViewProps) {
  const [copiedFeed, setCopiedFeed] = useState(false);
  const [isNewJobOpen, setIsNewJobOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<ScheduledJob | null>(null);

  const handleCopyFeed = () => {
    navigator.clipboard.writeText(webcalUrl);
    setCopiedFeed(true);
    setTimeout(() => setCopiedFeed(false), 3000);
  };

  const sortedJobs = [...jobs].sort((a, b) => a.startDate.localeCompare(b.startDate));

  // A job "on" the selected day is any job whose date range includes it —
  // matches the calendar grid's own multi-day-span logic.
  const visibleJobs = selectedDate
    ? sortedJobs.filter((job) => selectedDate >= job.startDate && selectedDate <= job.endDate)
    : sortedJobs;

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-[#1c1812] via-[#231e17] to-[#1c1812] p-6 rounded-2xl border border-[#c9a24b]/30 shadow-lg">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#c9a24b] uppercase tracking-wider">
            <Smartphone className="w-4 h-4" />
            Two-Way Phone Sync · iPhone (iCal) & Android (Google)
          </div>
          <h1 className="font-serif text-lg md:text-xl font-bold text-[#efe9dd] mt-1">
            Job Schedule & Crew Dispatch
          </h1>
          <p className="text-xs text-[#a99f8c] mt-0.5">
            Subscribe once on your phone and every job booked here shows up automatically.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto">
          <button
            onClick={() => setIsNewJobOpen(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-[#c9a24b] hover:bg-[#e7c977] text-[#14110d] shadow-goldGlowSm transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Book Job</span>
          </button>
        </div>
      </div>

      {/* Calendar */}
      <MonthCalendar jobs={jobs} selectedDate={selectedDate} onSelectDate={onSelectDate} />

      {/* Phone Sync Instructions Card — below the calendar it explains,
          with the actual steps to subscribe rather than just a bare link. */}
      <div className="p-4 rounded-xl bg-[#1c1812] border border-[#c9a24b]/25 space-y-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-lg bg-[#c9a24b]/15 border border-[#c9a24b]/30 flex items-center justify-center text-[#c9a24b] flex-shrink-0">
            <CalendarIcon className="w-5 h-5" />
          </div>
          <div className="text-xs min-w-0 flex-1">
            <div className="font-bold text-[#efe9dd]">Live Calendar Feed URL</div>
            <div className="font-mono text-[#a99f8c] text-[11px] truncate max-w-lg">
              {webcalUrl || "Sign in to generate your feed link."}
            </div>
          </div>
          <button
            onClick={handleCopyFeed}
            disabled={!webcalUrl}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#231e17] hover:bg-[#2c261e] border border-[#c9a24b]/20 text-xs text-[#e7c977] disabled:opacity-50 flex-shrink-0"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>{copiedFeed ? "Copied" : "Copy URL"}</span>
          </button>
        </div>

        <div className="pt-3 border-t border-[#c9a24b]/15 grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px] text-[#a99f8c]">
          <div>
            <span className="font-bold text-[#e7c977]">On iPhone (Calendar app):</span>{" "}
            Settings → Calendar → Accounts → Add Account → Other → Add
            Subscribed Calendar → paste the link above.
          </div>
          <div>
            <span className="font-bold text-[#e7c977]">On Android (Google Calendar):</span>{" "}
            calendar.google.com on a browser → + next to "Other calendars" →
            From URL → paste the link above.
          </div>
        </div>
      </div>

      {/* Scheduled Jobs Timeline */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-serif font-bold text-lg text-[#efe9dd] flex items-center gap-2">
            <Clock className="w-5 h-5 text-[#c9a24b]" />
            {selectedDate
              ? `Jobs on ${new Date(`${selectedDate}T00:00:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}`
              : "Upcoming Bookings & Site Visits"}
          </h3>
          {selectedDate && (
            <button
              onClick={() => onSelectDate(null)}
              className="text-xs text-[#c9a24b] hover:text-[#e7c977] font-semibold"
            >
              Show all
            </button>
          )}
        </div>

        {selectedDate && visibleJobs.length === 0 ? (
          <div className="trade-card p-6 text-center text-xs text-[#a99f8c]">
            No jobs booked for this day.
          </div>
        ) : sortedJobs.length === 0 ? (
          <div className="trade-card p-10 flex flex-col items-center justify-center text-center gap-3">
            <CalendarX2 className="w-8 h-8 text-[#a99f8c]" />
            <p className="text-sm text-[#efe9dd] font-semibold">No jobs booked yet</p>
            <p className="text-xs text-[#a99f8c] max-w-sm">
              Book a job to schedule a site visit or a project — it'll show up here and sync
              straight to your phone's calendar.
            </p>
            <button
              onClick={() => setIsNewJobOpen(true)}
              className="mt-2 px-4 py-2 rounded-xl text-xs font-bold bg-[#c9a24b] hover:bg-[#e7c977] text-[#14110d] shadow-goldGlowSm transition-all"
            >
              + Book Your First Job
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visibleJobs.map((job) => (
              <div
                key={job.id}
                className="trade-card p-5 space-y-4 hover:border-[#c9a24b]/40 transition-all group"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <span className="font-serif font-bold text-base text-[#efe9dd]">
                      {job.client}
                    </span>
                    {job.address && (
                      <div className="flex items-center gap-1.5 text-xs text-[#a99f8c] mt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-[#c9a24b] flex-shrink-0" />
                        <span className="truncate">{job.address}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span
                      className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${STATUS_STYLES[job.status]}`}
                    >
                      {STATUS_LABELS[job.status]}
                    </span>
                    <button
                      onClick={() => setEditingJob(job)}
                      title="Edit or delete this job"
                      className="p-1.5 rounded-lg bg-[#231e17] hover:bg-[#2c261e] border border-[#c9a24b]/20 text-[#a99f8c] hover:text-[#e7c977] transition-all"
                    >
                      <Pencil className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <span className="px-2.5 py-1 rounded-lg bg-[#14110d] border border-[#c9a24b]/20 text-[#c9a24b] font-medium">
                    {job.startDate} &rarr; {job.endDate}
                  </span>
                </div>

                {job.scope && (
                  <p className="text-xs text-[#efe9dd]/90 leading-relaxed bg-[#14110d] p-3 rounded-xl border border-[#c9a24b]/10">
                    {job.scope}
                  </p>
                )}

                {job.accessNotes && (
                  <div className="pt-2 border-t border-[#c9a24b]/15 text-[11px] text-[#a99f8c] space-y-1">
                    <div className="flex items-center gap-1.5 text-[#efe9dd]">
                      <Key className="w-3.5 h-3.5 text-[#c9a24b] flex-shrink-0" />
                      <span>{job.accessNotes}</span>
                    </div>
                  </div>
                )}

                <div className="pt-2 flex items-center gap-2">
                  {job.address && (
                    <a
                      href={`https://maps.google.com/?q=${encodeURIComponent(job.address)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 text-center py-2 rounded-xl bg-[#231e17] hover:bg-[#2c261e] border border-[#c9a24b]/20 text-xs font-semibold text-[#e7c977]"
                    >
                      📍 Open in Google Maps
                    </a>
                  )}
                  {job.phone && (
                    <a
                      href={`tel:${job.phone}`}
                      className="px-3 py-2 rounded-xl bg-[#231e17] hover:bg-[#2c261e] border border-[#c9a24b]/20 text-xs font-semibold text-[#efe9dd]"
                    >
                      <Phone className="w-3.5 h-3.5 text-[#c9a24b]" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <NewJobModal
        isOpen={isNewJobOpen || !!editingJob}
        onClose={() => {
          setIsNewJobOpen(false);
          setEditingJob(null);
        }}
        onCreateJob={onCreateJob}
        leads={leads}
        editingJob={editingJob}
        onUpdateJob={onUpdateJob}
        onDeleteJob={onDeleteJob}
      />
    </div>
  );
}
