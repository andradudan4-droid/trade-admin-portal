import { NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";

const AU_DECORATING_COMPANY_NAME = "AU Decorating Ltd";

function unauthorized() {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

/** Constant-time secret check — a plain `!==` leaks how many leading
 *  characters matched via response timing, which is standard practice to
 *  avoid on anything auth-shaped, even a low-value target like this. */
function isValidSecret(provided: string | null): boolean {
  const expected = process.env.LEADS_WEBHOOK_SECRET;
  if (!provided || !expected) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  if (!isValidSecret(request.headers.get("x-webhook-secret"))) {
    return unauthorized();
  }

  const body = await request.json().catch(() => null);
  const firstName = String(body?.firstName ?? "").trim();
  const email = body?.email ? String(body.email).trim() : null;
  const phone = body?.phone ? String(body.phone).trim() : null;

  if (!firstName || (!email && !phone)) {
    return NextResponse.json(
      { error: "firstName and at least one of email/phone are required." },
      { status: 400 },
    );
  }

  const admin = createAdminClient();

  const { data: company, error: companyError } = await admin
    .from("companies")
    .select("id")
    .eq("name", AU_DECORATING_COMPANY_NAME)
    .single();

  if (companyError || !company) {
    return NextResponse.json({ error: "Company not found." }, { status: 500 });
  }

  const { data, error } = await admin
    .from("leads")
    .insert({
      company_id: company.id,
      first_name: firstName,
      last_name: body?.lastName ? String(body.lastName).trim() : null,
      email,
      phone,
      address_line1: body?.addressLine1 ? String(body.addressLine1).trim() : null,
      address_line2: body?.addressLine2 ? String(body.addressLine2).trim() : null,
      city: body?.city ? String(body.city).trim() : null,
      postcode: body?.postcode ? String(body.postcode).trim() : null,
      message: body?.message ? String(body.message).trim() : null,
      source: "website",
    })
    .select("id")
    .single();

  if (error) {
    return NextResponse.json({ error: "Failed to save lead." }, { status: 500 });
  }

  return NextResponse.json({ id: data.id }, { status: 201 });
}
