"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { sendEstimatorMessage, type ChatTurn, type ProposedJobBooking } from "@/lib/gemini-chat";
import type { EstimatorAttachment, EstimatorMessage, Invoice } from "@/lib/types";

const HISTORY_LIMIT = 20;

export async function sendMessage(
  content: string,
  attachments: EstimatorAttachment[],
): Promise<{ reply: string; action?: ProposedJobBooking }> {
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from("profiles")
    .select("company_id")
    .single();
  if (!profile) throw new Error("No company linked to this account.");

  const { data: existing } = await supabase
    .from("estimator_messages")
    .select("*")
    .order("created_at", { ascending: true })
    .limit(HISTORY_LIMIT)
    .returns<EstimatorMessage[]>();

  const { error: insertError } = await supabase.from("estimator_messages").insert({
    company_id: profile.company_id,
    role: "user",
    content,
    attachments,
  });
  if (insertError) throw new Error(insertError.message);

  const { data: invoices } = await supabase
    .from("invoices")
    .select("invoice_number, line_items, total")
    .order("created_at", { ascending: false })
    .limit(15)
    .returns<Pick<Invoice, "invoice_number" | "line_items" | "total">[]>();

  const recentJobs = (invoices ?? []).map((inv) => ({
    invoiceNumber: inv.invoice_number,
    description: inv.line_items.map((li) => li.description).join(", "),
    total: inv.total,
  }));

  // So a booking request like "add James Carter to the calendar" can be
  // matched against a real lead instead of the model inventing a phone
  // number or address — capped well below the whole table for prompt size.
  const { data: dbLeads } = await supabase
    .from("leads")
    .select("id, first_name, last_name, phone, address_line1, address_line2, city")
    .order("created_at", { ascending: false })
    .limit(50);
  const leadsContext = (dbLeads ?? []).map((l) => ({
    id: l.id as string,
    name: `${l.first_name} ${l.last_name ?? ""}`.trim(),
    phone: (l.phone as string | null) ?? null,
    address: [l.address_line1, l.address_line2, l.city].filter(Boolean).join(", ") || null,
  }));

  const history: ChatTurn[] = (existing ?? []).map((m) => ({
    role: m.role,
    content:
      m.content ?? (m.attachments.length ? "[earlier photo/video attached]" : ""),
  }));

  const attachmentData = await Promise.all(
    attachments.map(async (a) => {
      const { data: fileBlob } = await supabase.storage.from("estimator-media").download(a.path);
      if (!fileBlob) return null;
      const buffer = Buffer.from(await fileBlob.arrayBuffer());
      return { base64: buffer.toString("base64"), mimeType: a.mime_type };
    }),
  );

  history.push({
    role: "user",
    content,
    attachments: attachmentData.filter((a): a is NonNullable<typeof a> => a != null),
  });

  let replyText: string;
  let action: ProposedJobBooking | undefined;
  try {
    const result = await sendEstimatorMessage(history, recentJobs, leadsContext);
    replyText = result.text;
    if (result.type === "action") action = result.action;
  } catch (e) {
    replyText =
      e instanceof Error
        ? e.message
        : "Sorry, I couldn't reach the estimator just now. Try again in a moment.";
  }

  const { error: replyError } = await supabase.from("estimator_messages").insert({
    company_id: profile.company_id,
    role: "assistant",
    content: replyText,
    attachments: [],
  });
  if (replyError) throw new Error(replyError.message);

  revalidatePath("/");
  return { reply: replyText, action };
}

/**
 * Every turn was already being saved to `estimator_messages` (and already
 * fed back to the model as context on the next message) — the chat only
 * *looked* like it had no memory because the UI never read this table back
 * on mount, so a refresh always started from a hardcoded single welcome
 * message while the real history sat unused in the database underneath it.
 */
export async function getMessages(): Promise<EstimatorMessage[]> {
  const supabase = await createClient();
  const { data: profile } = await supabase.from("profiles").select("company_id").single();
  if (!profile) return [];

  const { data } = await supabase
    .from("estimator_messages")
    .select("*")
    .order("created_at", { ascending: true })
    .returns<EstimatorMessage[]>();

  return data ?? [];
}

export async function getMediaUrl(path: string): Promise<string | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.storage
    .from("estimator-media")
    .createSignedUrl(path, 60 * 10);
  if (error) return null;
  return data.signedUrl;
}

export async function clearThread() {
  const supabase = await createClient();
  const { data: profile } = await supabase.from("profiles").select("company_id").single();
  if (!profile) throw new Error("No company linked to this account.");

  const { error } = await supabase
    .from("estimator_messages")
    .delete()
    .eq("company_id", profile.company_id);
  if (error) throw new Error(error.message);

  revalidatePath("/");
}
