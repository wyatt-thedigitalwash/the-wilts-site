"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";

import { findInvitation, type LookupState } from "@/app/rsvp/actions";

import { BUTTON, ERROR, INPUT, LABEL } from "./styles";

const INITIAL: LookupState = { status: "idle" };

/**
 * Fallback for a lost link: find your household by name. On a match the page
 * pauses on "Found you" for a beat before opening the household's form, so the
 * moment registers instead of flashing past.
 */
export default function LookupForm() {
  const [state, action, pending] = useActionState(findInvitation, INITIAL);
  const router = useRouter();

  useEffect(() => {
    if (state.status !== "found") return;
    const t = window.setTimeout(() => router.push(`/rsvp/${state.token}`), 1100);
    return () => window.clearTimeout(t);
  }, [state, router]);

  if (state.status === "found") {
    return (
      <p aria-live="polite" className="text-center">
        <span className="font-script block text-4xl opacity-85">Found you,</span>
        <span className="font-display mt-2 block text-xl font-normal uppercase tracking-[0.18em]">
          {state.firstName}
        </span>
      </p>
    );
  }

  return (
    <form action={action} className="space-y-8">
      <p className="font-display text-center text-sm font-normal leading-relaxed opacity-85 sm:text-base">
        Lost the link we texted you? Enter your name as it appears on your
        invitation and we will find your reply card.
      </p>

      <div className="grid gap-7 sm:grid-cols-2 sm:gap-6">
        <div>
          <label htmlFor="rsvp-first" className={LABEL}>First name</label>
          {/* No autocomplete: suggestions would leak names typed before. */}
          <input id="rsvp-first" name="first" required maxLength={60} autoComplete="off" spellCheck={false} className={INPUT} />
        </div>
        <div>
          <label htmlFor="rsvp-last" className={LABEL}>Last name</label>
          <input id="rsvp-last" name="last" required maxLength={60} autoComplete="off" spellCheck={false} className={INPUT} />
        </div>
      </div>

      {/* Honeypot, hidden from people and assistive tech. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <p aria-live="polite" className={`${ERROR} text-center`}>
        {state.status === "error" ? state.message : ""}
      </p>

      <div className="text-center">
        <button type="submit" disabled={pending} className={BUTTON}>
          {pending ? "Looking" : "Find my invitation"}
        </button>
      </div>
    </form>
  );
}
