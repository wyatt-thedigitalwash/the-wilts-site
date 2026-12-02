import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

/**
 * Sign in for the couple's dashboard: a username and password. Supabase Auth
 * needs an email-shaped login, so each username maps to an address on a
 * domain that can never receive mail (no email is ever sent). Sign ups are
 * off in the project, and only the usernames in DASHBOARD_USERS are let in,
 * checked on every request.
 */

/** Session client, bound to this request's cookies. Publishable key only. */
export async function supabaseSession() {
  const store = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Server Components cannot set cookies; the proxy refreshes them.
        }
      },
    },
  });
}

const DOMAIN = "dashboard.thewilts.invalid";

/** "Olivia " is "olivia"; anything but plain letters, digits, dots and dashes is no username. */
export const toUsername = (input: string | null | undefined) => {
  const u = (input ?? "").trim().toLowerCase();
  return /^[a-z0-9.-]{2,40}$/.test(u) ? u : null;
};

export const loginFor = (username: string) => `${username}@${DOMAIN}`;

const usernameOf = (email: string | null | undefined) =>
  email?.toLowerCase().endsWith(`@${DOMAIN}`) ? email.slice(0, -DOMAIN.length - 1).toLowerCase() : null;

const allowedUsers = () =>
  (process.env.DASHBOARD_USERS ?? "")
    .split(",")
    .map(toUsername)
    .filter((u): u is string => Boolean(u));

export const isAllowed = (username: string | null | undefined) =>
  Boolean(username) && allowedUsers().includes(username!);

/** The signed in username from a Supabase user, if they are on the list. */
export const allowedUser = (email: string | null | undefined) => {
  const u = usernameOf(email);
  return u && isAllowed(u) ? u : null;
};

/**
 * The signed in couple member, or a redirect to the sign in page. Call at the
 * top of every dashboard page, action and route: the proxy only refreshes
 * sessions, it is not the gate.
 */
export async function requireCouple() {
  const supabase = await supabaseSession();
  const { data } = await supabase.auth.getUser();
  const username = allowedUser(data.user?.email);
  if (!username) {
    if (data.user) await supabase.auth.signOut();
    redirect("/dashboard/sign-in");
  }
  return { username };
}
