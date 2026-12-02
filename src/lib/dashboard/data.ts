import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";

import { normalizeName } from "@/lib/rsvp/guests";
import type { Party, Reply } from "@/lib/rsvp/types";
import { supabaseAdmin, supabaseConfigured } from "@/lib/supabase/admin";

/**
 * What the couple's dashboard reads. Server only, through the secret key,
 * and only after requireCouple() has passed.
 */

export type SavedAddress = {
  id: string;
  first: string;
  last: string;
  street: string;
  line2: string | null;
  city: string;
  state: string;
  zip: string;
  note: string | null;
  createdAt: string;
  /** Someone sent this household's address again later; the newer one is
      the one that goes in the export. */
  superseded: boolean;
};

/** Same person or household: first and last name, or street and ZIP. */
const personKey = (a: { first: string; last: string }) => `${normalizeName(a.first)}|${normalizeName(a.last)}`;
const placeKey = (a: { street: string; zip: string }) =>
  `${a.street.toLowerCase().replace(/[^a-z0-9]/g, "")}|${a.zip.slice(0, 5)}`;

export async function listAddresses(): Promise<SavedAddress[]> {
  let rows: Omit<SavedAddress, "superseded">[];
  if (supabaseConfigured()) {
    const { data, error } = await supabaseAdmin()
      .from("save_the_date_addresses")
      .select("id, first_name, last_name, street, line2, city, state, zip, note, created_at")
      .order("created_at", { ascending: false })
      .limit(5000);
    if (error) throw error;
    rows = (data ?? []).map((r) => ({
      id: r.id,
      first: r.first_name,
      last: r.last_name,
      street: r.street,
      line2: r.line2,
      city: r.city,
      state: r.state,
      zip: r.zip,
      note: r.note,
      createdAt: r.created_at,
    }));
  } else {
    try {
      const file = path.join(process.cwd(), ".data", "save-the-date.json");
      const local = JSON.parse(await readFile(file, "utf8")) as Omit<SavedAddress, "superseded">[];
      rows = local.reverse().map(({ id, first, last, street, line2, city, state, zip, note, createdAt }) => ({
        id, first, last, street, line2, city, state, zip, note, createdAt,
      }));
    } catch {
      rows = [];
    }
  }
  // Newest first, so the first time a person shows up is their latest entry.
  const seen = new Set<string>();
  return rows.map((r) => {
    const superseded = seen.has(personKey(r));
    seen.add(personKey(r));
    return { ...r, superseded };
  });
}

/** Households that appear more than once under different names, by street and ZIP. */
export function sharedAddresses(rows: SavedAddress[]) {
  const byPlace = new Map<string, Set<string>>();
  for (const r of rows) {
    if (r.superseded) continue;
    const names = byPlace.get(placeKey(r)) ?? new Set<string>();
    names.add(personKey(r));
    byPlace.set(placeKey(r), names);
  }
  return new Set([...byPlace].filter(([, names]) => names.size > 1).map(([place]) => place));
}
export const placeOf = placeKey;

export type PartyStatus = { party: Party; reply: Reply | null; repliedAt: string | null };

/** Every household on the guest list with its latest reply, if any. */
export async function listRsvps(): Promise<PartyStatus[]> {
  if (!supabaseConfigured()) return [];
  const db = supabaseAdmin();
  const [parties, replies] = await Promise.all([
    db.from("rsvp_parties").select("token, name, plus_one, guests").order("name"),
    db.from("rsvp_replies").select("party_token, payload, created_at").order("created_at", { ascending: false }).limit(5000),
  ]);
  if (parties.error) throw parties.error;
  if (replies.error) throw replies.error;
  const latest = new Map<string, { payload: Reply; created_at: string }>();
  for (const r of replies.data ?? []) if (!latest.has(r.party_token)) latest.set(r.party_token, r);
  return (parties.data ?? []).map((p) => ({
    party: { token: p.token, name: p.name, plusOne: p.plus_one, guests: p.guests },
    reply: latest.get(p.token)?.payload ?? null,
    repliedAt: latest.get(p.token)?.created_at ?? null,
  }));
}
