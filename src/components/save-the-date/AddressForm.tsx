"use client";

import { useActionState, useEffect, useRef, type ReactNode } from "react";

import { sendAddress, type AddressState } from "@/app/save-the-date/actions";
import type { Address } from "@/lib/save-the-date/store";

import { WHITE_CARD } from "../card";
import CardSprays from "../CardSprays";

const INITIAL: AddressState = { status: "idle" };

const LABEL = "font-display block text-[11px] font-normal uppercase tracking-[0.16em] text-[#1c2118]/75";
const INPUT =
  "font-display mt-1 min-h-11 w-full border-b border-[#1c2118]/35 bg-transparent py-2 text-base font-normal text-[#1c2118] outline-none transition-colors focus:border-[#1c2118] aria-[invalid=true]:border-[#8a2d1f]";

const STATES =
  "AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split(" ");

/**
 * Where the formal invitation should go. Browser autofill does most of the
 * typing (every field carries its autocomplete token), Ohio is preselected
 * since most guests live there, and the server checks everything again.
 */
export default function AddressForm({ onSaved }: { onSaved: (first: string) => void }) {
  const [state, action, pending] = useActionState(sendAddress, INITIAL);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.status === "saved") onSaved(state.first);
    if (state.status === "error" && state.field) {
      formRef.current?.querySelector<HTMLElement>(`[name="${state.field}"]`)?.focus();
    }
  }, [state, onSaved]);

  const bad = (f: keyof Address) => state.status === "error" && state.field === f;
  const kept = state.status === "error" ? (state.values ?? {}) : {};

  return (
    <form ref={formRef} action={action} noValidate className={`relative px-5 py-7 sm:px-12 sm:py-10 ${WHITE_CARD}`}>
      <CardSprays tl="rose-spray" br="rose-bloom" />
      <h2 className="font-script text-center text-[clamp(1.6rem,7.4vw,2.25rem)] leading-tight whitespace-nowrap text-[#1c2118]/80 sm:text-5xl">Where should we send it?</h2>
      <p className="font-display mx-auto mt-2 max-w-sm text-center text-sm font-normal leading-relaxed text-[#1c2118]/80 sm:text-base">
        Your formal invitation will follow by mail.
      </p>

      {/* Six columns, so related fields share a row: names; street and apt;
          city, state and ZIP. On a phone city gets a row of its own. */}
      <div className="mt-6 grid grid-cols-6 gap-x-4 gap-y-3 sm:mt-7 sm:gap-x-5 sm:gap-y-5">
        <Field label="First name" name="first" auto="given-name" bad={bad("first")} kept={kept.first} span="col-span-3" />
        <Field label="Last name" name="last" auto="family-name" bad={bad("last")} kept={kept.last} span="col-span-3" />
        <Field label="Street address" name="street" auto="address-line1" bad={bad("street")} kept={kept.street} span="col-span-4" />
        <Field label={<>Apt<span className="sr-only sm:not-sr-only"> (optional)</span></>} name="line2" auto="address-line2" required={false} kept={kept.line2 ?? undefined} span="col-span-2" />
        <Field label="City" name="city" auto="address-level2" bad={bad("city")} kept={kept.city} span="col-span-6 sm:col-span-3" />
        <div className="col-span-2 sm:col-span-1">
          <label htmlFor="std-state" className={LABEL}>State</label>
          <select id="std-state" name="state" key={kept.state ?? "OH"} defaultValue={kept.state || "OH"} autoComplete="address-level1" aria-invalid={bad("state")} className={`${INPUT} cursor-pointer`}>
            {STATES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
        <Field label="ZIP code" name="zip" auto="postal-code" bad={bad("zip")} kept={kept.zip} inputMode="numeric" maxLength={10} span="col-span-4 sm:col-span-2" />
        <div className="col-span-6">
          <label htmlFor="std-note" className={LABEL}>A note for us (optional)</label>
          {/* One line to start; grows as they write, where the browser can. */}
          <textarea id="std-note" name="note" rows={1} maxLength={500} defaultValue={kept.note ?? ""} className={`${INPUT} field-sizing-content max-h-32 resize-none`} />
        </div>
      </div>

      {/* Honeypot, hidden from people and assistive tech. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <p aria-live="polite" className="font-display text-center not-empty:mt-4 text-sm font-normal text-[#8a2d1f]">
        {state.status === "error" ? state.message : ""}
      </p>

      <div className="mt-6 text-center">
        <button
          type="submit"
          disabled={pending}
          className="font-display inline-flex min-h-12 w-full items-center justify-center bg-[var(--c-dark)] px-10 py-4 text-xs font-normal uppercase tracking-[0.16em] text-[#ede8e0] btn-solid disabled:opacity-50 sm:w-auto"
        >
          {pending ? "Sending" : "Send my address"}
        </button>
      </div>
    </form>
  );
}

function Field({
  label,
  name,
  auto,
  bad = false,
  span,
  required = true,
  inputMode,
  maxLength = 120,
  kept,
}: {
  label: ReactNode;
  name: keyof Address;
  auto: string;
  bad?: boolean;
  /** Grid columns it takes, out of six. */
  span: string;
  required?: boolean;
  inputMode?: "numeric";
  maxLength?: number;
  /** What the guest typed before a failed submit. */
  kept?: string;
}) {
  return (
    <div className={span}>
      <label htmlFor={`std-${name}`} className={LABEL}>{label}</label>
      <input
        id={`std-${name}`}
        name={name}
        required={required}
        autoComplete={auto}
        inputMode={inputMode}
        maxLength={maxLength}
        aria-invalid={bad}
        defaultValue={kept ?? ""}
        className={INPUT}
      />
    </div>
  );
}
