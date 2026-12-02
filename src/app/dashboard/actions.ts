"use server";

import { createHash } from "node:crypto";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { supabaseAdmin, supabaseConfigured } from "@/lib/supabase/admin";
import { allowedUser, isAllowed, loginFor, supabaseSession, toUsername } from "@/lib/supabase/session";

export type SignInState = { error?: string; username?: string };

const NOPE = "That username and password don't match.";
const SLOW_DOWN = "Too many tries. Please wait 15 minutes and try again.";

/** Misses allowed per visitor in the window before they have to wait. */
const MAX_FAILURES = 10;
const WINDOW_MS = 15 * 60_000;

async function visitor() {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  return createHash("sha256").update(`${process.env.RSVP_SALT ?? "the-wilts-dashboard"}:${ip}`).digest("hex");
}

/** Whether this visitor has missed too often lately. Fails open if the database is down (sign in then fails anyway). */
async function lockedOut(ipHash: string) {
  if (!supabaseConfigured()) return false;
  const { count, error } = await supabaseAdmin()
    .from("dashboard_sign_in_failures")
    .select("ip_hash", { count: "exact", head: true })
    .eq("ip_hash", ipHash)
    .gt("created_at", new Date(Date.now() - WINDOW_MS).toISOString());
  if (error) console.error("dashboard sign in: failure count", error.message);
  return (count ?? 0) >= MAX_FAILURES;
}

async function recordFailure(ipHash: string) {
  if (!supabaseConfigured()) return;
  const { error } = await supabaseAdmin().from("dashboard_sign_in_failures").insert({ ip_hash: ipHash });
  if (error) console.error("dashboard sign in: record failure", error.message);
}

/**
 * Username and password. The same answer for an unknown username and a wrong
 * password, so the form never confirms who has a login. Ten misses from one
 * visitor in fifteen minutes and they have to wait (counted in Supabase, so
 * it holds across serverless instances); Supabase limits attempts too.
 */
export async function signIn(_prev: SignInState, form: FormData): Promise<SignInState> {
  const typed = String(form.get("username") ?? "").slice(0, 100);
  const password = String(form.get("password") ?? "");
  // Honeypot, hidden from people: bots that fill it get the usual "no".
  if (String(form.get("website") ?? "")) return { error: NOPE, username: typed };
  if (!typed.trim() || !password) return { error: "Please enter your username and password.", username: typed };

  const ipHash = await visitor();
  if (await lockedOut(ipHash)) return { error: SLOW_DOWN, username: typed };

  const username = toUsername(typed);
  if (!username || !isAllowed(username) || password.length > 200) {
    await recordFailure(ipHash);
    return { error: NOPE, username: typed };
  }

  const supabase = await supabaseSession();
  const { data, error } = await supabase.auth.signInWithPassword({ email: loginFor(username), password });
  if (error?.status === 429) return { error: SLOW_DOWN, username: typed };
  if (error || !allowedUser(data.user?.email)) {
    if (data?.user) await supabase.auth.signOut();
    await recordFailure(ipHash);
    return { error: NOPE, username: typed };
  }
  redirect("/dashboard");
}

export async function signOut() {
  const supabase = await supabaseSession();
  await supabase.auth.signOut();
  redirect("/dashboard/sign-in");
}
