"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type UpdateCompanyInput = {
  name: string;
  ownerName: string | null;
  registrationNumber: string | null;
  phone: string | null;
  email: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  postcode: string | null;
  bankName: string | null;
  bankAccountName: string | null;
  bankAccountNumber: string | null;
  bankSortCode: string | null;
};

export async function updateCompany(input: UpdateCompanyInput) {
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from("profiles")
    .select("company_id")
    .single();
  if (!profile) throw new Error("No company linked to this account.");

  const { error } = await supabase
    .from("companies")
    .update({
      name: input.name,
      owner_name: input.ownerName,
      registration_number: input.registrationNumber,
      phone: input.phone,
      email: input.email,
      address_line1: input.addressLine1,
      address_line2: input.addressLine2,
      city: input.city,
      postcode: input.postcode,
      bank_name: input.bankName,
      bank_account_name: input.bankAccountName,
      bank_account_number: input.bankAccountNumber,
      bank_sort_code: input.bankSortCode,
    })
    .eq("id", profile.company_id);

  if (error) throw new Error(error.message);
  revalidatePath("/");
}
