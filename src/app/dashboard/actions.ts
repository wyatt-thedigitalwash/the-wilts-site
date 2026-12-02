"use server";

import { redirect } from "next/navigation";

import { allowedUser, isAllowed, loginFor, supabaseSession, toUsername } from "@/lib/supabase/session";

export type SignInState = { error?: string; username?: string };

const NOPE = "That username and password don't match.";

/**
 * Username and password. The same answer for an unknown username and a wrong
 * password, so the form never confirms who has a login. Supabase rate limits
 * password attempts on its side.
 */
export async function signIn(_prev: SignInState, form: FormData): Promise<SignInState> {
  const typed = String(form.get("username") ?? "");
  const username = toUsername(typed);
  const password = String(form.get("password") ?? "");
  if (!typed.trim() || !password) return { error: "Please enter your username and password.", username: typed };
  if (!username || !isAllowed(username)) return { error: NOPE, username: typed };

  const supabase = await supabaseSession();
  const { data, error } = await supabase.auth.signInWithPassword({ email: loginFor(username), password });
  if (error?.status === 429) return { error: "Too many tries. Please wait a few minutes.", username: typed };
  if (error || !allowedUser(data.user?.email)) {
    if (data?.user) await supabase.auth.signOut();
    return { error: NOPE, username: typed };
  }
  redirect("/dashboard");
}

export async function signOut() {
  const supabase = await supabaseSession();
  await supabase.auth.signOut();
  redirect("/dashboard/sign-in");
}
