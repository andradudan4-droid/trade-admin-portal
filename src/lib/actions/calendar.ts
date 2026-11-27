"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { JobStatus } from "@/lib/types";

export type JobInput = {
  leadId: string | null;
  title: string;
  location: string | null;
  startsAt: string;
  endsAt: string;
  allDay: boolean;
  notes: string | null;
};

export async function createJob(input: JobInput) {
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from("profiles")
    .select("company_id")
    .single();
  if (!profile) throw new Error("No company linked to this account.");

  if (!input.title.trim()) throw new Error("Give the job a title.");
  if (new Date(input.endsAt) < new Date(input.startsAt)) {
    throw new Error("End time can't be before the start time.");
  }

  const { data, error } = await supabase
    .from("jobs")
    .insert({
      company_id: profile.company_id,
      lead_id: input.leadId,
      title: input.title.trim(),
      location: input.location,
      starts_at: input.startsAt,
      ends_at: input.endsAt,
      all_day: input.allDay,
      notes: input.notes,
    })
    .select("id")
    .single();

  if (error) throw new Error(error.message);
  revalidatePath("/");
  return { id: data.id as string };
}

export async function updateJob(jobId: string, input: JobInput) {
  const supabase = await createClient();

  if (!input.title.trim()) throw new Error("Give the job a title.");
  if (new Date(input.endsAt) < new Date(input.startsAt)) {
    throw new Error("End time can't be before the start time.");
  }

  const { error } = await supabase
    .from("jobs")
    .update({
      lead_id: input.leadId,
      title: input.title.trim(),
      location: input.location,
      starts_at: input.startsAt,
      ends_at: input.endsAt,
      all_day: input.allDay,
      notes: input.notes,
    })
    .eq("id", jobId);

  if (error) throw new Error(error.message);
  revalidatePath("/");
}

export async function updateJobStatus(jobId: string, status: JobStatus) {
  const supabase = await createClient();
  const { error } = await supabase.from("jobs").update({ status }).eq("id", jobId);
  if (error) throw new Error(error.message);
  revalidatePath("/");
}

export async function deleteJob(jobId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("jobs").delete().eq("id", jobId);
  if (error) throw new Error(error.message);
  revalidatePath("/");
}
