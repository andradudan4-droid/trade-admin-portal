"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Bot,
  Send,
  Sparkles,
  RefreshCw,
  Paperclip,
  X,
  CalendarPlus,
  CheckCircle2,
  Eraser,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import { sendMessage, getMessages, getMediaUrl, clearThread } from "@/lib/actions/estimator";
import { createClient } from "@/lib/supabase/client";
import type { EstimatorAttachment, EstimatorMessage } from "@/lib/types";
import type { ProposedJobBooking } from "@/lib/gemini-chat";
import type { NewJobInput } from "@/components/calendar/new-job-modal";
import type { Lead } from "@/types";

/** Renders the AI's reply as real formatting (headings, bold, lists) instead
 *  of a wall of raw markdown syntax — its replies naturally use that
 *  structure (e.g. "**Materials:**", "### Labour"). */
function AiReply({ text }: { text: string }) {
  return (
    <div className="space-y-2 [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
      <ReactMarkdown
        components={{
          p: ({ children }) => <p className="whitespace-pre-line leading-relaxed">{children}</p>,
          strong: ({ children }) => <strong className="font-bold text-[#fde68a]">{children}</strong>,
          h1: ({ children }) => <h3 className="text-sm font-bold text-[#f1b844] mt-3 mb-1">{children}</h3>,
          h2: ({ children }) => <h3 className="text-sm font-bold text-[#f1b844] mt-3 mb-1">{children}</h3>,
          h3: ({ children }) => <h4 className="text-xs font-bold text-[#f1b844] uppercase tracking-wide mt-3 mb-1">{children}</h4>,
          ul: ({ children }) => <ul className="list-disc pl-4 space-y-1">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal pl-4 space-y-1">{children}</ol>,
          li: ({ children }) => <li className="leading-relaxed">{children}</li>,
          a: ({ children, href }) => (
            <a href={href} target="_blank" rel="noopener noreferrer" className="text-[#f1b844] underline">
              {children}
            </a>
          ),
          hr: () => <hr className="border-[#272732] my-2" />,
          code: ({ children }) => (
            <code className="px-1 py-0.5 rounded bg-[#09090b] text-[#f1b844] text-[11px]">{children}</code>
          ),
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}

type PendingAttachment = {
  file: File;
  previewUrl: string;
  kind: "image" | "video";
};

interface Message {
  id: string;
  sender: "user" | "bot";
  text: string;
  timestamp: string;
  attachments?: { previewUrl: string; kind: "image" | "video" }[];
  proposedBooking?: ProposedJobBooking;
  bookingStatus?: "pending" | "confirmed" | "dismissed";
}

function formatHistoryTimestamp(iso: string): string {
  const d = new Date(iso);
  const sameDay = d.toDateString() === new Date().toDateString();
  const time = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return sameDay ? time : `${d.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}, ${time}`;
}

/**
 * A row from `estimator_messages` re-signs each attachment's storage path
 * into a viewable URL. A proposed booking's Confirm/Dismiss card is
 * deliberately NOT reconstructed here — only the message text is stored,
 * and re-showing a live "book this" button for a possibly-stale proposal
 * after a refresh would risk double-booking something already actioned (or
 * already gone stale). The AI's text is preserved either way; a booking
 * still on the table is easy to just ask for again.
 */
async function toDisplayMessage(m: EstimatorMessage): Promise<Message> {
  const attachments = await Promise.all(
    m.attachments.map(async (a) => {
      const url = await getMediaUrl(a.path);
      return url
        ? { previewUrl: url, kind: a.mime_type.startsWith("video/") ? ("video" as const) : ("image" as const) }
        : null;
    }),
  );
  return {
    id: m.id,
    sender: m.role === "user" ? "user" : "bot",
    text: m.content ?? "",
    timestamp: formatHistoryTimestamp(m.created_at),
    attachments: attachments.filter((a): a is NonNullable<typeof a> => a != null),
  };
}

interface TradeCopilotProps {
  companyId: string;
  companyName?: string;
  leads: Lead[];
  onCreateJob: (input: NewJobInput) => Promise<void>;
}

function welcomeMessage(companyName: string): Message {
  return {
    id: "msg-welcome",
    sender: "bot",
    text: `Hello! I'm the AI Estimator for ${companyName}. I'm connected to your past invoices, so I can price up new jobs using what you've actually charged before, and I can estimate materials from photos, video, or a room's dimensions.\n\nHow can I help you today? You can say:\n• "Price a living room, 5m x 4m, 2.8m high ceilings"\n• "Estimate paint needed for a hallway, stairs and landing with bare plaster"\n• "What did we charge for the last exterior render job?"`,
    timestamp: "Just now",
  };
}

export function TradeCopilot({
  companyId,
  companyName = "your business",
  leads,
  onCreateJob,
}: TradeCopilotProps) {
  const [messages, setMessages] = useState<Message[]>([welcomeMessage(companyName)]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [inputValue, setInputValue] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [pendingAttachments, setPendingAttachments] = useState<PendingAttachment[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [attachError, setAttachError] = useState<string | null>(null);
  const [isClearing, setIsClearing] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Every turn is already saved server-side — this just reads it back, so a
  // page refresh (or leaving and returning to this tab) picks the
  // conversation up where it left off instead of starting over.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const stored = await getMessages();
        if (cancelled) return;
        if (stored.length === 0) {
          setIsLoadingHistory(false);
          return;
        }
        const loaded = await Promise.all(stored.map((m) => toDisplayMessage(m)));
        if (cancelled) return;
        setMessages(loaded);
      } catch {
        // Fall back to the plain welcome message already in state.
      } finally {
        if (!cancelled) setIsLoadingHistory(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // Only ever load once per mount — sendMessage manages the list after that.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  const handleClearConversation = async () => {
    if (isClearing) return;
    setIsClearing(true);
    try {
      await clearThread();
      setMessages([welcomeMessage(companyName)]);
    } catch {
      // Leave the transcript as-is — nothing was lost, just not cleared.
    } finally {
      setIsClearing(false);
    }
  };

  const handleFilesPicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;

    setAttachError(null);
    const next: PendingAttachment[] = [];
    let rejected = 0;
    let tooLarge = 0;
    const MAX_BYTES = 100 * 1024 * 1024; // 100MB — generous for a phone video, still finite
    for (const file of files) {
      if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
        rejected++;
        continue;
      }
      if (file.size > MAX_BYTES) {
        tooLarge++;
        continue;
      }
      const kind = file.type.startsWith("video/") ? "video" : "image";
      next.push({ file, previewUrl: URL.createObjectURL(file), kind });
    }
    if (rejected > 0) {
      setAttachError(
        rejected === 1
          ? "That file isn't a photo or video, so it wasn't attached."
          : `${rejected} files weren't photos or videos, so they weren't attached.`,
      );
    } else if (tooLarge > 0) {
      setAttachError("That file is over 100MB — try a shorter clip or a lower-resolution photo.");
    }
    setPendingAttachments((prev) => [...prev, ...next]);
  };

  const removePendingAttachment = (previewUrl: string) => {
    setPendingAttachments((prev) => prev.filter((a) => a.previewUrl !== previewUrl));
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputValue.trim() && pendingAttachments.length === 0) return;

    const userText = inputValue;
    const attachmentsForBubble = pendingAttachments.map((a) => ({
      previewUrl: a.previewUrl,
      kind: a.kind,
    }));
    const userMsg: Message = {
      id: `msg-${Date.now()}`,
      sender: "user",
      text: userText || (attachmentsForBubble.length ? "(sent photos/video)" : ""),
      timestamp: "Just now",
      attachments: attachmentsForBubble,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue("");
    const filesToUpload = pendingAttachments;
    setPendingAttachments([]);
    setIsTyping(true);

    try {
      let attachments: EstimatorAttachment[] = [];
      if (filesToUpload.length > 0) {
        setIsUploading(true);
        const supabase = createClient();
        attachments = await Promise.all(
          filesToUpload.map(async ({ file }) => {
            const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
            const path = `${companyId}/${crypto.randomUUID()}.${ext}`;
            const { error } = await supabase.storage
              .from("estimator-media")
              .upload(path, file, { contentType: file.type });
            if (error) throw new Error(`Couldn't upload ${file.name}: ${error.message}`);
            return { path, mime_type: file.type };
          }),
        );
        setIsUploading(false);
      }

      const { reply, action } = await sendMessage(userText, attachments);
      setMessages((prev) => [
        ...prev,
        {
          id: `msg-${Date.now() + 1}`,
          sender: "bot",
          text: reply,
          timestamp: "Just now",
          proposedBooking: action,
          bookingStatus: action ? "pending" : undefined,
        },
      ]);
    } catch (e) {
      setIsUploading(false);
      setMessages((prev) => [
        ...prev,
        {
          id: `msg-${Date.now() + 1}`,
          sender: "bot",
          text: e instanceof Error ? e.message : "Sorry, something went wrong. Try again.",
          timestamp: "Just now",
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const [bookingError, setBookingError] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  const handleConfirmBooking = async (messageId: string, booking: ProposedJobBooking) => {
    setBookingError(null);
    setConfirmingId(messageId);
    try {
      const matchedLead = booking.leadId ? leads.find((l) => l.id === booking.leadId) : undefined;
      await onCreateJob({
        leadId: matchedLead?.id ?? null,
        title: booking.clientName,
        location: booking.address ?? matchedLead?.address ?? null,
        startsAt: `${booking.startDate}T09:00:00`,
        endsAt: `${booking.endDate}T17:00:00`,
        notes: booking.notes ?? null,
      });
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, bookingStatus: "confirmed" } : m)),
      );
    } catch (e) {
      setBookingError(e instanceof Error ? e.message : "Couldn't add that to the calendar — try again.");
    } finally {
      setConfirmingId(null);
    }
  };

  const handleDismissBooking = (messageId: string) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, bookingStatus: "dismissed" } : m)),
    );
  };

  // "Calculating specs & rates..." made sense for a real pricing question,
  // but showed for literally anything typed, including just "Hey" — pick a
  // label that actually fits what was just sent.
  const lastUserMessage = [...messages].reverse().find((m) => m.sender === "user");
  const typingLabel =
    lastUserMessage?.attachments && lastUserMessage.attachments.length > 0
      ? "Looking at your photos/video…"
      : (lastUserMessage?.text.trim().split(/\s+/).length ?? 0) <= 3
        ? "Thinking…"
        : "Calculating specs & rates…";

  return (
    <div className="pb-12">
      {/* A standalone header card + gap above a fixed-height chat pane was
          eating a big, non-functional chunk of the one view that's actually
          height-constrained — on a phone it pushed the real conversation
          mostly off-screen. This title bar lives inside the chat card
          itself, the way a messaging app's own header does. */}
      <div className="trade-card p-4 sm:p-6 flex flex-col h-[calc(100dvh-260px)] min-h-[400px] sm:h-[640px]">
          <div className="flex items-center justify-between gap-3 pb-3 mb-1 border-b border-[#272732]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#f1b844]/20 border border-[#f1b844]/40 flex items-center justify-center text-[#f1b844] flex-shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h1 className="text-sm font-bold text-[#f4f4f7] leading-tight">AI Estimator</h1>
                <p className="text-[10px] text-[#9494a6] leading-tight truncate">
                  Connected to your jobs, leads &amp; pricing history
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleClearConversation}
              disabled={isClearing || isLoadingHistory}
              title="Start a new conversation"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#18181e] hover:bg-[#272732] border border-[#272732] text-[#9494a6] hover:text-[#f4f4f7] text-[11px] font-medium transition-all disabled:opacity-50 flex-shrink-0"
            >
              <Eraser className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">New Chat</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-4 pr-2">
            {isLoadingHistory && (
              <div className="flex items-center gap-2 text-xs text-[#9494a6] py-4">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#f1b844]" />
                <span>Loading your conversation…</span>
              </div>
            )}
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${
                  msg.sender === "user" ? "justify-end" : "justify-start"
                }`}
              >
                {msg.sender === "bot" && (
                  <div className="w-8 h-8 rounded-lg bg-[#f1b844]/20 border border-[#f1b844]/40 flex items-center justify-center text-[#f1b844] flex-shrink-0">
                    <Bot className="w-4 h-4" />
                  </div>
                )}

                <div
                  className={`max-w-2xl rounded-2xl p-4 text-xs leading-relaxed space-y-3 ${
                    msg.sender === "user"
                      ? "bg-[#f1b844] text-[#09090b] font-medium"
                      : "bg-[#18181e] border border-[#272732] text-[#f4f4f7]"
                  }`}
                >
                  {msg.sender === "bot" ? (
                    <AiReply text={msg.text} />
                  ) : (
                    <p className="whitespace-pre-line">{msg.text}</p>
                  )}

                  {msg.attachments && msg.attachments.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {msg.attachments.map((a, i) =>
                        a.kind === "video" ? (
                          <video
                            key={i}
                            src={a.previewUrl}
                            controls
                            className="w-32 h-24 rounded-lg border border-black/10 object-cover bg-black"
                          />
                        ) : (
                          <img
                            key={i}
                            src={a.previewUrl}
                            alt="Attached job photo"
                            className="w-24 h-24 rounded-lg border border-black/10 object-cover"
                          />
                        ),
                      )}
                    </div>
                  )}

                  {msg.proposedBooking && (
                    <div className="mt-2 p-3 rounded-xl bg-[#09090b] border border-[#f1b844]/30 space-y-2">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#f1b844] uppercase tracking-wide">
                        <CalendarPlus className="w-3.5 h-3.5" />
                        Proposed Booking
                      </div>
                      <div className="text-xs text-[#f4f4f7] space-y-0.5">
                        <div><span className="text-[#9494a6]">Client:</span> {msg.proposedBooking.clientName}</div>
                        <div>
                          <span className="text-[#9494a6]">Dates:</span> {msg.proposedBooking.startDate}
                          {msg.proposedBooking.endDate !== msg.proposedBooking.startDate
                            ? ` → ${msg.proposedBooking.endDate}`
                            : ""}
                        </div>
                        {msg.proposedBooking.address && (
                          <div><span className="text-[#9494a6]">Address:</span> {msg.proposedBooking.address}</div>
                        )}
                        {msg.proposedBooking.phone && (
                          <div><span className="text-[#9494a6]">Phone:</span> {msg.proposedBooking.phone}</div>
                        )}
                        {msg.proposedBooking.notes && (
                          <div><span className="text-[#9494a6]">Notes:</span> {msg.proposedBooking.notes}</div>
                        )}
                      </div>

                      {msg.bookingStatus === "confirmed" ? (
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Added to your calendar
                        </div>
                      ) : msg.bookingStatus === "dismissed" ? (
                        <div className="text-xs text-[#9494a6]">Dismissed — nothing was booked.</div>
                      ) : (
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleConfirmBooking(msg.id, msg.proposedBooking!)}
                            disabled={confirmingId === msg.id}
                            className="flex-1 py-2 rounded-lg bg-[#f1b844] hover:bg-[#fde68a] text-[#09090b] text-xs font-bold transition-all disabled:opacity-60"
                          >
                            {confirmingId === msg.id ? "Adding…" : "Confirm Booking"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDismissBooking(msg.id)}
                            className="px-3 py-2 rounded-lg bg-[#18181e] hover:bg-[#272732] border border-[#272732] text-[#9494a6] text-xs font-semibold transition-all"
                          >
                            Dismiss
                          </button>
                        </div>
                      )}
                      {bookingError && confirmingId === null && (
                        <p className="text-[11px] text-rose-400">{bookingError}</p>
                      )}
                    </div>
                  )}

                </div>
              </div>
            ))}

            {isTyping && (
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#f1b844]/20 border border-[#f1b844]/40 flex items-center justify-center text-[#f1b844]">
                  <Bot className="w-4 h-4 animate-spin" />
                </div>
                <div className="p-3 rounded-2xl bg-[#18181e] border border-[#272732] text-xs text-[#9494a6] flex items-center gap-2">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#f1b844]" />
                  <span>{typingLabel}</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="pt-4 border-t border-[#272732] space-y-2">
            {attachError && (
              <p className="text-xs text-rose-400">{attachError}</p>
            )}

            {pendingAttachments.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {pendingAttachments.map((a) => (
                  <div key={a.previewUrl} className="relative group">
                    {a.kind === "video" ? (
                      <video
                        src={a.previewUrl}
                        className="w-16 h-16 rounded-lg border border-[#272732] object-cover bg-black"
                      />
                    ) : (
                      <img
                        src={a.previewUrl}
                        alt="Pending attachment"
                        className="w-16 h-16 rounded-lg border border-[#272732] object-cover"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => removePendingAttachment(a.previewUrl)}
                      className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#09090b] border border-[#272732] text-[#f4f4f7] flex items-center justify-center"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleSendMessage} className="flex items-end gap-2">
              <input
                type="file"
                ref={fileInputRef}
                accept="image/*,video/*"
                multiple
                onChange={handleFilesPicked}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Attach photos or video of the job"
                className="p-3.5 bg-[#18181e] hover:bg-[#272732] border border-[#272732] text-[#f1b844] rounded-xl transition-all flex-shrink-0"
              >
                <Paperclip className="w-5 h-5" />
              </button>
              <textarea
                rows={2}
                placeholder="Ask anything, or attach photos/video of the job…"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                className="flex-1 bg-[#18181e] border border-[#272732] rounded-xl px-4 py-3 text-sm text-[#f4f4f7] placeholder-[#9494a6]/60 focus:outline-none focus:border-[#f1b844] resize-none leading-snug"
              />
              <button
                type="submit"
                disabled={isUploading}
                className="p-3.5 bg-[#f1b844] hover:bg-[#fde68a] text-[#09090b] rounded-xl shadow-goldGlowSm transition-all disabled:opacity-50 flex-shrink-0"
              >
                {isUploading ? (
                  <RefreshCw className="w-5 h-5 stroke-[2.5] animate-spin" />
                ) : (
                  <Send className="w-5 h-5 stroke-[2.5]" />
                )}
              </button>
            </form>
          </div>
        </div>

    </div>
  );
}
