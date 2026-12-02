import type { Metadata } from "next";
import Link from "next/link";

import Crest from "@/components/Crest";
import AddressList from "@/components/dashboard/AddressList";
import RsvpList from "@/components/dashboard/RsvpList";
import { listAddresses, listRsvps } from "@/lib/dashboard/data";
import { requireCouple } from "@/lib/supabase/session";

import { signOut } from "./actions";

export const metadata: Metadata = {
  title: "Dashboard | Olivia and Tucker",
  description: "Olivia and Tucker's private wedding dashboard: save the date addresses and RSVPs.",
  robots: { index: false, follow: false },
};

const TAB = "font-display inline-flex min-h-11 items-center border-b-2 px-1 text-xs font-normal uppercase tracking-[0.2em] transition-[opacity,border-color]";

/**
 * The couple's private dashboard. Everyone who sent an address from the save
 * the date, and (once replies open) every household's RSVP. Signed in with
 * a username and password; see lib/supabase/session.
 */
export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ tab?: string; q?: string }> }) {
  const { username } = await requireCouple();
  const { tab, q = "" } = await searchParams;
  const rsvpTab = tab === "rsvps";
  // A paused or unreachable database gets a plain explanation, not the error page.
  const loaded = await Promise.all([listAddresses(), listRsvps()]).catch((error) => {
    console.error("dashboard: could not load data", error instanceof Error ? error.message : error);
    return null;
  });
  const [addresses, rsvps] = loaded ?? [[], []];
  const households = addresses.filter((a) => !a.superseded).length;

  return (
    <main data-immersive data-bg="light" className="relative min-h-svh flex-1 bg-[var(--c-light)] text-[#1c2118]">
      <header className="border-b border-[#1c2118]/10 bg-[var(--c-paper)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Crest className="h-11 w-11 bg-[#1c2118]/80" />
            <div>
              <p className="font-script text-2xl leading-none sm:text-3xl">Olivia &amp; Tucker</p>
              <p className="font-display mt-1 text-[10px] font-normal uppercase tracking-[0.22em] opacity-60">Wedding dashboard</p>
            </div>
          </div>
          <form action={signOut} className="flex items-center gap-4">
            <span className="font-display hidden text-xs font-normal opacity-60 sm:inline">Signed in as <span className="capitalize">{username}</span></span>
            <button type="submit" className="font-display border-b border-current/40 pb-0.5 text-[11px] font-normal uppercase tracking-[0.18em] transition-[opacity,border-color] hover:border-current hover:opacity-70">
              Sign out
            </button>
          </form>
        </div>
        <nav aria-label="Dashboard" className="mx-auto flex max-w-6xl gap-8 px-4 sm:px-6">
          <Link
            href="/dashboard"
            aria-current={rsvpTab ? undefined : "page"}
            className={`${TAB} ${rsvpTab ? "border-transparent opacity-60 hover:opacity-100" : "border-[#1c2118]"}`}
          >
            Save the dates <span className="ml-2 opacity-60">{households}</span>
          </Link>
          <Link
            href="/dashboard?tab=rsvps"
            aria-current={rsvpTab ? "page" : undefined}
            className={`${TAB} ${rsvpTab ? "border-[#1c2118]" : "border-transparent opacity-60 hover:opacity-100"}`}
          >
            RSVPs <span className="ml-2 opacity-60">{rsvps.filter((r) => r.reply).length}</span>
          </Link>
        </nav>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        {!loaded ? (
          <p role="alert" className="font-display border border-[#8a2d1f]/30 bg-white px-6 py-10 text-center text-base font-normal leading-relaxed">
            The database isn&apos;t answering right now, so nothing can be shown. If it was paused for inactivity, restore it in Supabase; otherwise try again in a few minutes.
          </p>
        ) : rsvpTab ? (
          <RsvpList rows={rsvps} />
        ) : (
          <AddressList rows={addresses} query={q} />
        )}
      </div>
    </main>
  );
}
