import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";

import { supabaseAdmin, supabaseConfigured } from "@/lib/supabase/admin";

import sample from "./sample-guests.json";
import type { Party } from "./types";

/**
 * Where the guest list comes from, first match wins:
 *
 * - Supabase: the rsvp_parties table, filled from the couple's spreadsheet.
 *   In production this is the only source.
 * - Outside production, while that table is still empty:
 *   .data/guest-list.json (gitignored), else sample-guests.json, four
 *   made-up households, so the flow can be tried locally.
 *
 * The list never reaches the browser. Pages get one household at a time, and
 * only after a token or an exact first and last name match.
 */

const LOCAL_FILE = path.join(process.cwd(), ".data", "guest-list.json");

async function loadParties(): Promise<Party[]> {
  const production = process.env.NODE_ENV === "production";
  if (supabaseConfigured()) {
    const { data, error } = await supabaseAdmin().from("rsvp_parties").select("token, name, plus_one, guests");
    if (error) throw error;
    const rows = (data ?? []).map((r) => ({
      token: r.token as string,
      name: r.name as string,
      plusOne: r.plus_one as boolean,
      guests: r.guests as Party["guests"],
    }));
    if (rows.length || production) return rows;
  }
  if (production) return [];
  try {
    return (JSON.parse(await readFile(LOCAL_FILE, "utf8")) as { parties: Party[] }).parties;
  } catch {
    return sample.parties as Party[];
  }
}

export async function findPartyByToken(token: string) {
  if (!/^[a-z0-9-]{6,40}$/i.test(token)) return null;
  return (await loadParties()).find((p) => p.token === token) ?? null;
}

/** Lowercase, no accents, letters only: "O'Brien" and "obrien" match. */
export function normalizeName(value: string) {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");
}

/**
 * Exact first (or nickname) and last name, after normalizing. No fuzzy
 * matching on purpose: near misses would let someone walk the guest list.
 * Returns null for no match and for an ambiguous one (two guests with the
 * same name in different households), which the page sends to the couple.
 */
export async function findPartyByName(first: string, last: string) {
  const f = normalizeName(first);
  const l = normalizeName(last);
  if (!f || !l) return null;
  const hits: { party: Party; first: string }[] = [];
  for (const party of await loadParties()) {
    for (const g of party.guests) {
      const names = [g.first, ...(g.nicknames ?? [])].map(normalizeName);
      if (normalizeName(g.last) === l && names.includes(f)) hits.push({ party, first: g.first });
    }
  }
  return hits.length === 1 ? hits[0] : null;
}
