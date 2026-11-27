import "server-only";
import { Resend } from "resend";

export function getResendClient() {
  return new Resend(process.env.RESEND_API_KEY);
}

export const RESEND_FROM = process.env.RESEND_FROM_EMAIL ?? "invoices@example.com";
