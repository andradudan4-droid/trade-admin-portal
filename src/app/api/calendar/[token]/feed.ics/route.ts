import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Job } from "@/lib/types";

function toIcsDate(iso: string) {
  return new Date(iso).toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
}

function escapeIcsText(text: string) {
  return text.replace(/\\/g, "\\\\").replace(/,/g, "\\,").replace(/;/g, "\\;").replace(/\n/g, "\\n");
}

const ICS_STATUS: Record<Job["status"], string> = {
  scheduled: "CONFIRMED",
  completed: "CONFIRMED",
  cancelled: "CANCELLED",
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  const admin = createAdminClient();

  const { data: company, error: companyError } = await admin
    .from("companies")
    .select("id, name")
    .eq("calendar_feed_token", token)
    .single();

  if (companyError || !company) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const rangeStart = new Date();
  rangeStart.setDate(rangeStart.getDate() - 30);
  const rangeEnd = new Date();
  rangeEnd.setFullYear(rangeEnd.getFullYear() + 1);

  const { data: jobs } = await admin
    .from("jobs")
    .select("*")
    .eq("company_id", company.id)
    .gte("starts_at", rangeStart.toISOString())
    .lt("starts_at", rangeEnd.toISOString())
    .returns<Job[]>();

  const events = (jobs ?? [])
    .map((job) => {
      const lines = [
        "BEGIN:VEVENT",
        `UID:${job.id}@au-decorating-admin`,
        `DTSTAMP:${toIcsDate(job.updated_at)}`,
        `DTSTART:${toIcsDate(job.starts_at)}`,
        `DTEND:${toIcsDate(job.ends_at)}`,
        `SUMMARY:${escapeIcsText(job.title)}`,
        `STATUS:${ICS_STATUS[job.status]}`,
      ];
      if (job.location) lines.push(`LOCATION:${escapeIcsText(job.location)}`);
      if (job.notes) lines.push(`DESCRIPTION:${escapeIcsText(job.notes)}`);
      lines.push("END:VEVENT");
      return lines.join("\r\n");
    })
    .join("\r\n");

  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//AU Decorating Admin//EN",
    "CALSCALE:GREGORIAN",
    `X-WR-CALNAME:${escapeIcsText(company.name)} Jobs`,
    events,
    "END:VCALENDAR",
  ].join("\r\n");

  return new NextResponse(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `inline; filename="jobs.ics"`,
      "Cache-Control": "no-cache",
    },
  });
}
