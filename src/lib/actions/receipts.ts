"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { extractReceiptData } from "@/lib/receipt-ocr";
import type { Receipt, ReceiptCategory } from "@/lib/types";

const MEDIA_TYPE_BY_EXT: Record<string, "image/jpeg" | "image/png" | "image/webp"> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export async function createReceiptsFromPhotos(
  imagePaths: string[],
): Promise<{ ids: string[] }> {
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from("profiles")
    .select("company_id")
    .single();
  if (!profile) throw new Error("No company linked to this account.");

  const rows = await Promise.all(
    imagePaths.map(async (imagePath) => {
      let extracted: {
        vendor: string | null;
        date: string | null;
        amount: number | null;
        category: ReceiptCategory;
      } = { vendor: null, date: null, amount: null, category: "other" };

      try {
        const { data: fileBlob } = await supabase.storage.from("receipts").download(imagePath);
        if (fileBlob) {
          const ext = imagePath.split(".").pop()?.toLowerCase() ?? "jpg";
          const mediaType = MEDIA_TYPE_BY_EXT[ext] ?? "image/jpeg";
          const buffer = Buffer.from(await fileBlob.arrayBuffer());
          extracted = await extractReceiptData(buffer.toString("base64"), mediaType);
        }
      } catch (e) {
        // Falls back to a blank row the user fills in manually on the
        // confirm screen — but log why, so a real/ongoing failure (bad key,
        // rate limit, model error) isn't invisible forever.
        console.error("[createReceiptsFromPhotos] OCR failed for", imagePath, ":", e);
      }

      return {
        company_id: profile.company_id,
        image_path: imagePath,
        vendor: extracted.vendor,
        receipt_date: extracted.date,
        amount: extracted.amount,
        category: extracted.category,
        status: "pending_review" as const,
      };
    }),
  );

  const { data: receipts, error } = await supabase.from("receipts").insert(rows).select("id");

  if (error || !receipts) throw new Error(error?.message ?? "Failed to save receipts.");

  revalidatePath("/");
  return { ids: receipts.map((r) => r.id) };
}

export type UpdateReceiptInput = {
  vendor: string | null;
  receiptDate: string | null;
  amount: number | null;
  category: ReceiptCategory;
  jobId: string | null;
  notes: string | null;
};

export async function updateReceipt(receiptId: string, input: UpdateReceiptInput) {
  const supabase = await createClient();

  const { error } = await supabase
    .from("receipts")
    .update({
      vendor: input.vendor,
      receipt_date: input.receiptDate,
      amount: input.amount,
      category: input.category,
      job_id: input.jobId,
      notes: input.notes,
      status: "confirmed",
      updated_at: new Date().toISOString(),
    })
    .eq("id", receiptId);

  if (error) throw new Error(error.message);
  revalidatePath("/");
}

export type CreateManualReceiptInput = {
  vendor: string;
  category: ReceiptCategory;
  receiptDate: string;
  amount: number;
  notes: string | null;
};

/** For entries with no photo — the manual "add expense" path. */
export async function createManualReceipt(input: CreateManualReceiptInput): Promise<{ id: string }> {
  const supabase = await createClient();

  const { data: profile } = await supabase.from("profiles").select("company_id").single();
  if (!profile) throw new Error("No company linked to this account.");

  const { data: receipt, error } = await supabase
    .from("receipts")
    .insert({
      company_id: profile.company_id,
      image_path: null,
      vendor: input.vendor,
      receipt_date: input.receiptDate,
      amount: input.amount,
      category: input.category,
      notes: input.notes,
      status: "confirmed",
    })
    .select("id")
    .single();

  if (error || !receipt) throw new Error(error?.message ?? "Failed to save receipt.");

  revalidatePath("/");
  return { id: receipt.id };
}

export async function deleteReceipt(receiptId: string) {
  const supabase = await createClient();

  const { data: receipt } = await supabase
    .from("receipts")
    .select("image_path")
    .eq("id", receiptId)
    .single<Pick<Receipt, "image_path">>();

  const { error } = await supabase.from("receipts").delete().eq("id", receiptId);
  if (error) throw new Error(error.message);

  if (receipt?.image_path) {
    await supabase.storage.from("receipts").remove([receipt.image_path]);
  }

  revalidatePath("/");
}

export async function getReceipt(receiptId: string): Promise<Receipt | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("receipts")
    .select("*")
    .eq("id", receiptId)
    .single<Receipt>();
  return data ?? null;
}

export async function getReceiptImageUrl(imagePath: string): Promise<string | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.storage
    .from("receipts")
    .createSignedUrl(imagePath, 60 * 10);
  if (error) return null;
  return data.signedUrl;
}
