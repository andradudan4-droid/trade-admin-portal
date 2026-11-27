"use client";

import React, { useState, useEffect } from "react";
import { X, CalendarPlus, Trash2 } from "lucide-react";
import { Lead } from "@/types";
import type { ScheduledJob } from "./schedule-view";

export type NewJobInput = {
  leadId: string | null;
  title: string;
  location: string | null;
  startsAt: string;
  endsAt: string;
  notes: string | null;
};

interface NewJobModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateJob: (input: NewJobInput) => Promise<void>;
  leads: Lead[];
  // When set, the modal edits this job instead of creating a new one —
  // same form, prefilled, with Save/Delete instead of Book Job.
  editingJob?: ScheduledJob | null;
  onUpdateJob?: (jobId: string, input: NewJobInput) => Promise<void>;
  onDeleteJob?: (jobId: string) => Promise<void>;
}

function todayPlus(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function NewJobModal({
  isOpen,
  onClose,
  onCreateJob,
  leads,
  editingJob,
  onUpdateJob,
  onDeleteJob,
}: NewJobModalProps) {
  const [leadId, setLeadId] = useState("");
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [startDate, setStartDate] = useState(todayPlus(3));
  const [endDate, setEndDate] = useState(todayPlus(4));
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEditing = !!editingJob;

  // Seed the form from the job being edited each time the modal opens for
  // it — and reset to blank defaults when it opens fresh for a new job.
  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setConfirmingDelete(false);
    if (editingJob) {
      setLeadId("");
      setTitle(editingJob.client);
      setLocation(editingJob.address);
      setStartDate(editingJob.startDate);
      setEndDate(editingJob.endDate);
      setNotes(editingJob.scope || editingJob.accessNotes || "");
    } else {
      setLeadId("");
      setTitle("");
      setLocation("");
      setStartDate(todayPlus(3));
      setEndDate(todayPlus(4));
      setNotes("");
    }
  }, [isOpen, editingJob]);

  if (!isOpen) return null;

  const handleLeadPick = (id: string) => {
    setLeadId(id);
    const lead = leads.find((l) => l.id === id);
    if (lead) {
      setTitle((prev) => prev || lead.projectType || `Job for ${lead.customerName}`);
      setLocation((prev) => prev || [lead.address, lead.postcode].filter(Boolean).join(", "));
    }
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      setError("Give the job a title.");
      return;
    }
    if (new Date(endDate) < new Date(startDate)) {
      setError("End date can't be before the start date.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const input: NewJobInput = {
        leadId: leadId || null,
        title: title.trim(),
        location: location.trim() || null,
        startsAt: new Date(`${startDate}T09:00:00`).toISOString(),
        endsAt: new Date(`${endDate}T17:00:00`).toISOString(),
        notes: notes.trim() || null,
      };
      if (isEditing && editingJob && onUpdateJob) {
        await onUpdateJob(editingJob.id, input);
      } else {
        await onCreateJob(input);
      }
      setTitle("");
      setLocation("");
      setNotes("");
      setLeadId("");
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save job.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editingJob || !onDeleteJob) return;
    setDeleting(true);
    setError(null);
    try {
      await onDeleteJob(editingJob.id);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to delete job.");
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-lg bg-[#121216] rounded-2xl border border-[#272732] shadow-2xl overflow-hidden my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#272732] bg-[#18181e]">
          <div className="flex items-center gap-2">
            <CalendarPlus className="w-5 h-5 text-[#f1b844]" />
            <h2 className="font-bold text-base text-[#f4f4f7]">
              {isEditing ? "Edit Job" : "Book a Job"}
            </h2>
          </div>
          <button onClick={onClose} className="p-1.5 text-[#9494a6] hover:text-[#f4f4f7] rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          {!isEditing && leads.length > 0 && (
            <div>
              <label className="block text-xs text-[#9494a6] mb-1">Link to a lead (optional)</label>
              <select
                value={leadId}
                onChange={(e) => handleLeadPick(e.target.value)}
                className="w-full bg-[#18181e] border border-[#272732] rounded-xl px-3 py-2 text-xs text-[#f4f4f7] focus:outline-none focus:border-[#f1b844]"
              >
                <option value="">— No linked lead —</option>
                {leads.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.customerName}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs text-[#9494a6] mb-1">Job Title *</label>
            <input
              type="text"
              placeholder="e.g. Victorian lounge repaint"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-[#18181e] border border-[#272732] rounded-xl px-3 py-2 text-xs text-[#f4f4f7] focus:outline-none focus:border-[#f1b844]"
            />
          </div>

          <div>
            <label className="block text-xs text-[#9494a6] mb-1">Site Address</label>
            <input
              type="text"
              placeholder="e.g. 12 High Street, PO5 1JY"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full bg-[#18181e] border border-[#272732] rounded-xl px-3 py-2 text-xs text-[#f4f4f7] focus:outline-none focus:border-[#f1b844]"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#9494a6] mb-1">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full bg-[#18181e] border border-[#272732] rounded-xl px-3 py-2 text-xs text-[#f4f4f7] focus:outline-none focus:border-[#f1b844]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#9494a6] mb-1">End Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full bg-[#18181e] border border-[#272732] rounded-xl px-3 py-2 text-xs text-[#f4f4f7] focus:outline-none focus:border-[#f1b844]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#9494a6] mb-1">
              Access Notes (gate codes, parking, scope)
            </label>
            <textarea
              rows={3}
              placeholder="e.g. Side gate unlocked. 2 coats Diamond Matt & woodwork."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full bg-[#18181e] border border-[#272732] rounded-xl px-3 py-2 text-xs text-[#f4f4f7] focus:outline-none focus:border-[#f1b844] resize-none"
            />
          </div>

          {error && (
            <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-400">
              {error}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 px-6 py-4 border-t border-[#272732] bg-[#18181e]">
          <div>
            {isEditing && onDeleteJob && (
              confirmingDelete ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-[#9494a6]">Delete this job?</span>
                  <button
                    onClick={handleDelete}
                    disabled={deleting}
                    className="px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-400 text-xs font-bold disabled:opacity-60"
                  >
                    {deleting ? "Deleting…" : "Yes, delete"}
                  </button>
                  <button
                    onClick={() => setConfirmingDelete(false)}
                    className="px-3 py-1.5 text-xs text-[#9494a6] hover:text-[#f4f4f7]"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setConfirmingDelete(true)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#231e17] hover:bg-rose-500/10 border border-[#272732] hover:border-rose-500/30 text-[#9494a6] hover:text-rose-400 text-xs font-semibold transition-all"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              )
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-[#9494a6] hover:text-[#f4f4f7] rounded-xl"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={saving}
              className="px-4 py-2 bg-[#f1b844] hover:bg-[#fde68a] text-[#09090b] text-xs font-bold rounded-xl shadow-goldGlowSm transition-all disabled:opacity-60"
            >
              {saving ? "Saving…" : isEditing ? "Save Changes" : "Book Job"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
