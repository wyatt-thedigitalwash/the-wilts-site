"use client";

import { useActionState } from "react";

import { signIn, type SignInState } from "@/app/dashboard/actions";

import { WHITE_CARD } from "../card";

const LABEL = "font-display block text-[11px] font-normal uppercase tracking-[0.16em] text-[#1c2118]/75";
const INPUT =
  "font-display mt-1 min-h-11 w-full border-b border-[#1c2118]/35 bg-transparent py-2 text-base font-normal text-[#1c2118] outline-none transition-colors focus:border-[#1c2118]";
const BUTTON =
  "font-display inline-flex min-h-12 w-full items-center justify-center bg-[var(--c-dark)] px-10 text-xs font-normal uppercase tracking-[0.16em] text-[#ede8e0] btn-solid disabled:opacity-50";

/** Username and password on one small card. */
export default function SignInForm() {
  const [state, action, pending] = useActionState<SignInState, FormData>(signIn, {});

  return (
    <form action={action} className={`relative w-full max-w-sm px-7 py-9 text-center ${WHITE_CARD}`}>
      <h1 className="font-script text-4xl text-[#1c2118]/85">Olivia &amp; Tucker</h1>
      <p className="font-display mt-1 text-[11px] font-normal uppercase tracking-[0.24em] text-[#1c2118]/65">Your wedding dashboard</p>

      <div className="mt-8 space-y-5 text-left">
        <div>
          <label htmlFor="username" className={LABEL}>Username</label>
          <input
            id="username"
            name="username"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            required
            autoFocus
            defaultValue={state.username ?? ""}
            key={state.username ?? ""}
            className={INPUT}
          />
        </div>
        <div>
          <label htmlFor="password" className={LABEL}>Password</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required className={INPUT} />
        </div>
      </div>

      {/* Honeypot, hidden from people and assistive tech. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <p aria-live="polite" className="font-display text-sm font-normal text-[#8a2d1f] not-empty:mt-4">
        {state.error ?? ""}
      </p>

      <div className="mt-7">
        <button type="submit" disabled={pending} className={BUTTON}>
          {pending ? "One moment" : "Sign in"}
        </button>
      </div>
    </form>
  );
}
