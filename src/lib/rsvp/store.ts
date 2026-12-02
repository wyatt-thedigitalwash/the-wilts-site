import "server-only";

import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { hourAgo, supabaseAdmin, supabaseConfigured } from "@/lib/supabase/admin";

import type { Reply } from "./types";

/**
 * Where replies live: Supabase when it is configured, otherwise (outside
 * production only) .data/rsvp-replies.json so the flow works locally. In
 * production with no database, replies are switched off and the page says so
 * rather than failing on submit.
 */

export const repliesEnabled = () => supabaseConfigured() || process.env.NODE_ENV !== "production";

/** Name searches one visitor may make per hour: plenty for typos, too few to
    walk the guest list. */
const LOOKUPS_PER_HOUR = 12;
/** Submissions one visitor may make per hour. */
const REPLIES_PER_HOUR = 20;

export const hashIp = (ip: string | null) =>
  ip
    ? createHash("sha256").update(`${process.env.RSVP_SALT ?? "the-wilts-rsvp"}:${ip}`).digest("hex")
    : null;

type StoredReply = { id: string; partyToken: string; payload: Reply; ipHash: string | null; createdAt: string };

const FILE = path.join(process.cwd(), ".data", "rsvp-replies.json");
let queue: Promise<unknown> = Promise.resolve();
const serialized = <T>(fn: () => Promise<T>) => {
  const run = queue.then(fn, fn);
  queue = run.catch(() => undefined);
  return run;
};

async function readAll(): Promise<StoredReply[]> {
  try {
    return JSON.parse(await readFile(FILE, "utf8")) as StoredReply[];
  } catch {
    return [];
  }
}

/** Local stand-in for rsvp_lookups. Resets when the dev server restarts. */
const localLookups = new Map<string, number[]>();

/** Records a name search and says whether this visitor is still under the limit. */
export async function allowLookup(ipHash: string | null) {
  if (!ipHash) return true;
  if (supabaseConfigured()) {
    const db = supabaseAdmin();
    const { count, error } = await db
      .from("rsvp_lookups")
      .select("ip_hash", { count: "exact", head: true })
      .eq("ip_hash", ipHash)
      .gt("created_at", hourAgo());
    if (error) throw error;
    if ((count ?? 0) >= LOOKUPS_PER_HOUR) return false;
    const { error: insertError } = await db.from("rsvp_lookups").insert({ ip_hash: ipHash });
    if (insertError) throw insertError;
    return true;
  }
  const cutoff = Date.now() - 3_600_000;
  const recent = (localLookups.get(ipHash) ?? []).filter((t) => t > cutoff);
  if (recent.length >= LOOKUPS_PER_HOUR) return false;
  localLookups.set(ipHash, [...recent, Date.now()]);
  return true;
}

export async function latestReply(partyToken: string): Promise<Reply | null> {
  if (supabaseConfigured()) {
    const { data, error } = await supabaseAdmin()
      .from("rsvp_replies")
      .select("payload")
      .eq("party_token", partyToken)
      .order("created_at", { ascending: false })
      .limit(1);
    if (error) throw error;
    return (data?.[0]?.payload as Reply | undefined) ?? null;
  }
  const mine = (await readAll()).filter((r) => r.partyToken === partyToken);
  return mine.at(-1)?.payload ?? null;
}

export async function saveReply(
  partyToken: string,
  reply: Reply,
  ipHash: string | null,
): Promise<"ok" | "rate_limited"> {
  if (supabaseConfigured()) {
    const db = supabaseAdmin();
    if (ipHash) {
      const { count, error } = await db
        .from("rsvp_replies")
        .select("id", { count: "exact", head: true })
        .eq("ip_hash", ipHash)
        .gt("created_at", hourAgo());
      if (error) throw error;
      if ((count ?? 0) >= REPLIES_PER_HOUR) return "rate_limited";
    }
    const { error } = await db.from("rsvp_replies").insert({ party_token: partyToken, payload: reply, ip_hash: ipHash });
    if (error) throw error;
    return "ok";
  }
  return serialized(async () => {
    const all = await readAll();
    const cutoff = Date.now() - 3_600_000;
    if (ipHash && all.filter((r) => r.ipHash === ipHash && Date.parse(r.createdAt) > cutoff).length >= REPLIES_PER_HOUR) {
      return "rate_limited";
    }
    all.push({ id: randomUUID(), partyToken, payload: reply, ipHash, createdAt: new Date().toISOString() });
    await mkdir(path.dirname(FILE), { recursive: true });
    await writeFile(FILE, JSON.stringify(all, null, 2));
    return "ok";
  });
}
