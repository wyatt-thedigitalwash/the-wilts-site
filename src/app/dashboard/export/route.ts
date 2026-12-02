import { listAddresses } from "@/lib/dashboard/data";
import { requireCouple } from "@/lib/supabase/session";

/**
 * The invitation list as a CSV, for a mail merge or the stationer: one row
 * per person, their newest address only.
 */
export async function GET() {
  await requireCouple();
  const rows = (await listAddresses()).filter((r) => !r.superseded).reverse();

  // Quote every cell, and defuse anything a spreadsheet would run as a formula.
  const cell = (v: string | null) => {
    const s = (v ?? "").replace(/^([=+\-@\t\r])/, "'$1");
    return `"${s.replace(/"/g, '""')}"`;
  };
  const lines = [
    ["First name", "Last name", "Street", "Apt", "City", "State", "ZIP", "Note", "Sent"],
    ...rows.map((r) => [r.first, r.last, r.street, r.line2, r.city, r.state, r.zip, r.note, r.createdAt.slice(0, 10)]),
  ].map((l) => l.map(cell).join(","));

  const day = new Date().toISOString().slice(0, 10);
  return new Response(`﻿${lines.join("\r\n")}\r\n`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="save-the-date-addresses-${day}.csv"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
