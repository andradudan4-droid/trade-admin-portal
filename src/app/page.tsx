import { getDashboardData } from "@/lib/real-data";
import { AdminPageClient } from "./admin-page-client";

// Server Actions invoked from this page (receipt OCR, the AI Estimator with
// photo/video attachments, invoice PDF+email dispatch) inherit this route's
// function timeout — Vercel's default (10s on Hobby) is often too short for
// a real phone-camera photo: download from storage, base64-encode, then a
// Gemini vision round-trip routinely takes longer than that, which was
// silently killing receipt auto-read and making the AI feel like it hangs.
export const maxDuration = 60;

export default async function AdminPage() {
  const { invoices, expenses, leads, jobs, webcalUrl, company } = await getDashboardData();

  return (
    <AdminPageClient
      initialInvoices={invoices}
      initialExpenses={expenses}
      initialLeads={leads}
      initialJobs={jobs}
      webcalUrl={webcalUrl}
      company={company}
      companyId={company?.id ?? ""}
    />
  );
}
