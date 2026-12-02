import "server-only";

import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { hourAgo, supabaseAdmin, supabaseConfigured } from "@/lib/supabase/admin";

/**
 * Mailing addresses collected by the save the date, for the formal
 * invitations.
 *
 * - Supabase configured: table save_the_date_addresses (supabase/migrations).
 * - Otherwise, outside production: .data/save-the-date.json (gitignored).
 * - Production with no database: collection is off and the page says so.
 *
 * Append only. A guest who sends twice gets two rows; the newest wins when the
 * couple exports the list.
 */

export type Address = {
  first: string;
  last: string;
  street: string;
  line2: string | null;
  city: string;
  state: string;
  zip: string;
  note: string | null;
};

export const collectionEnabled = () => supabaseConfigured() || process.env.NODE_ENV !== "production";

const PER_HOUR = 10;

export const hashIp = (ip: string | null) =>
  ip ? createHash("sha256").update(`${process.env.RSVP_SALT ?? "the-wilts-std"}:${ip}`).digest("hex") : null;

type Row = Address & { id: string; ipHash: string | null; createdAt: string };
const FILE = path.join(process.cwd(), ".data", "save-the-date.json");
let queue: Promise<unknown> = Promise.resolve();

async function readRows(): Promise<Row[]> {
  try {
    return JSON.parse(await readFile(FILE, "utf8")) as Row[];
  } catch {
    return [];
  }
}

export async function saveAddress(a: Address, ipHash: string | null): Promise<"ok" | "rate_limited"> {
  if (supabaseConfigured()) {
    const db = supabaseAdmin();
    if (ipHash) {
      const { count, error } = await db
        .from("save_the_date_addresses")
        .select("id", { count: "exact", head: true })
        .eq("ip_hash", ipHash)
        .gt("created_at", hourAgo());
      if (error) throw error;
      if ((count ?? 0) >= PER_HOUR) return "rate_limited";
    }
    const { error } = await db.from("save_the_date_addresses").insert({
      first_name: a.first,
      last_name: a.last,
      street: a.street,
      line2: a.line2,
      city: a.city,
      state: a.state,
      zip: a.zip,
      note: a.note,
      ip_hash: ipHash,
    });
    if (error) throw error;
    return "ok";
  }
  const run = queue.then(async () => {
    const rows = await readRows();
    const cutoff = Date.now() - 3_600_000;
    if (ipHash && rows.filter((r) => r.ipHash === ipHash && Date.parse(r.createdAt) > cutoff).length >= PER_HOUR) {
      return "rate_limited" as const;
    }
    rows.push({ ...a, id: randomUUID(), ipHash, createdAt: new Date().toISOString() });
    await mkdir(path.dirname(FILE), { recursive: true });
    await writeFile(FILE, JSON.stringify(rows, null, 2));
    return "ok" as const;
  });
  queue = run.catch(() => undefined);
  return run;
}
