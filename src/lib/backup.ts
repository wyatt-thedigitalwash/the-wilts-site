import "server-only";

import { Resend } from "resend";

/**
 * When the database cannot take a guest's answer (Supabase paused, down, or
 * unreachable), the guest is asked to try again, and a copy of what they sent
 * is emailed here so nothing is lost even if they never come back.
 *
 * Needs RESEND_API_KEY, RESEND_FROM (an address on a domain verified in
 * Resend) and BACKUP_EMAIL (where copies go). Without them this does nothing.
 * Never throws: a failed backup must not turn into an error for the guest.
 */
export async function emailBackup(subject: string, fields: Record<string, string | null | undefined>) {
  const { RESEND_API_KEY: key, RESEND_FROM: from, BACKUP_EMAIL: to } = process.env;
  if (!key || !from || !to) return false;
  const lines = Object.entries(fields).map(([k, v]) => `${k}: ${v ?? ""}`);
  try {
    const { error } = await new Resend(key).emails.send({
      from,
      to: to.split(",").map((s) => s.trim()),
      subject: `[The Wilts backup] ${subject}`,
      text: [
        "The site could not save this to the database, so here is a copy.",
        "The guest was asked to try again, so it may also show up in the dashboard later.",
        "",
        ...lines,
        "",
        `Received: ${new Date().toISOString()}`,
      ].join("\n"),
    });
    return !error;
  } catch {
    return false;
  }
}

/** What guests see when the database is unreachable. */
export const TRY_AGAIN = "We couldn't save that just now. Please try again in a few minutes.";
