"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function createLead(formData: FormData) {
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from("profiles")
    .select("company_id")
    .single();

  if (!profile) {
    throw new Error("No company linked to this account.");
  }

  const firstName = String(formData.get("firstName") ?? "").trim();
  if (!firstName) {
    throw new Error("First name is required.");
  }

  const { error } = await supabase.from("leads").insert({
    company_id: profile.company_id,
    first_name: firstName,
    last_name: String(formData.get("lastName") ?? "").trim() || null,
    email: String(formData.get("email") ?? "").trim() || null,
    phone: String(formData.get("phone") ?? "").trim() || null,
    address_line1: String(formData.get("addressLine1") ?? "").trim() || null,
    city: String(formData.get("city") ?? "").trim() || null,
    postcode: String(formData.get("postcode") ?? "").trim() || null,
    message: String(formData.get("message") ?? "").trim() || null,
    source: "manual",
  });

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/");
}

const VALID_STATUSES = [
  "new",
  "contacted",
  "site_visit_scheduled",
  "quote_sent",
  "won",
  "lost",
] as const;

export async function updateLeadStatus(leadId: string, status: string) {
  if (!VALID_STATUSES.includes(status as (typeof VALID_STATUSES)[number])) {
    throw new Error("Invalid status.");
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("leads")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", leadId);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/");
}

export type UpdateLeadInput = {
  firstName: string;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  addressLine1: string | null;
  city: string | null;
  postcode: string | null;
  message: string | null;
};

export async function updateLead(leadId: string, input: UpdateLeadInput) {
  if (!input.firstName.trim()) {
    throw new Error("First name is required.");
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("leads")
    .update({
      first_name: input.firstName.trim(),
      last_name: input.lastName,
      email: input.email,
      phone: input.phone,
      address_line1: input.addressLine1,
      city: input.city,
      postcode: input.postcode,
      message: input.message,
      updated_at: new Date().toISOString(),
    })
    .eq("id", leadId);

  if (error) throw new Error(error.message);
  revalidatePath("/");
}

export async function deleteLead(leadId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("leads").delete().eq("id", leadId);
  if (error) throw new Error(error.message);
  revalidatePath("/");
}
