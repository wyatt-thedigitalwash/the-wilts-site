"use client";

import { useActionState, useState } from "react";

import { sendReply, type ReplyState } from "@/app/rsvp/actions";
import type { Guest, Reply } from "@/lib/rsvp/types";

import { BUTTON, ERROR, INPUT, LABEL } from "./styles";

const INITIAL: ReplyState = { status: "idle" };

type Props = {
  token: string;
  guests: Guest[];
  plusOneAllowed: boolean;
  /** The household's last reply, when they are changing it. */
  previous: Reply | null;
};

/**
 * One pass for the whole household: each person answers for themselves, and
 * dietary notes appear only for people who are coming. A plus one slot is
 * rendered only when the household is allowed one; the server enforces the
 * same rules, so a hand-edited form gains nothing.
 */
export default function ReplyForm({ token, guests, plusOneAllowed, previous }: Props) {
  const [state, action, pending] = useActionState(sendReply, INITIAL);
  const [answers, setAnswers] = useState<Record<string, "yes" | "no" | undefined>>(() =>
    Object.fromEntries(
      guests.map((g) => {
        const prev = previous?.guests.find((r) => r.guestId === g.id);
        return [g.id, prev ? (prev.attending ? "yes" : "no") : undefined];
      }),
    ),
  );
  const [bringing, setBringing] = useState(Boolean(previous?.plusOne));
  const anyoneComing = Object.values(answers).includes("yes");

  return (
    <form action={action} className="space-y-12">
      <input type="hidden" name="token" value={token} />
      {/* Honeypot, hidden from people and assistive tech. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {guests.map((g) => {
        const prev = previous?.guests.find((r) => r.guestId === g.id);
        return (
          <fieldset key={g.id} className="space-y-5">
            <legend className="font-display text-lg font-normal uppercase tracking-[0.16em] sm:text-xl">
              {g.first} {g.last}
            </legend>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <Choice
                name={`attending-${g.id}`}
                value="yes"
                checked={answers[g.id] === "yes"}
                onChange={() => setAnswers((a) => ({ ...a, [g.id]: "yes" }))}
                label="Joyfully accepts"
              />
              <Choice
                name={`attending-${g.id}`}
                value="no"
                checked={answers[g.id] === "no"}
                onChange={() => setAnswers((a) => ({ ...a, [g.id]: "no" }))}
                label="Regretfully declines"
              />
            </div>
            {answers[g.id] === "yes" && (
              <div>
                <label htmlFor={`dietary-${g.id}`} className={LABEL}>
                  Dietary needs (optional)
                </label>
                <input
                  id={`dietary-${g.id}`}
                  name={`dietary-${g.id}`}
                  maxLength={200}
                  defaultValue={prev?.dietary ?? ""}
                  className={INPUT}
                />
              </div>
            )}
          </fieldset>
        );
      })}

      {plusOneAllowed && anyoneComing && (
        <fieldset className="space-y-5">
          <legend className="font-display text-lg font-normal uppercase tracking-[0.16em] sm:text-xl">
            A guest
          </legend>
          <label className="font-display mt-4 flex cursor-pointer items-center gap-3 text-base font-normal">
            <input
              type="checkbox"
              name="plusone"
              value="yes"
              checked={bringing}
              onChange={(e) => setBringing(e.target.checked)}
              className="h-5 w-5 accent-[var(--c-dark)]"
            />
            I am bringing a guest
          </label>
          {bringing && (
            <div className="grid gap-7 sm:grid-cols-2 sm:gap-6">
              <div>
                <label htmlFor="plusone-name" className={LABEL}>Their name</label>
                <input id="plusone-name" name="plusone-name" required maxLength={120} defaultValue={previous?.plusOne?.name ?? ""} className={INPUT} />
              </div>
              <div>
                <label htmlFor="plusone-dietary" className={LABEL}>Dietary needs (optional)</label>
                <input id="plusone-dietary" name="plusone-dietary" maxLength={200} defaultValue={previous?.plusOne?.dietary ?? ""} className={INPUT} />
              </div>
            </div>
          )}
        </fieldset>
      )}

      <div className="space-y-7 border-t border-current/15 pt-10">
        <div>
          <label htmlFor="song" className={LABEL}>A song that will get you dancing (optional)</label>
          <input id="song" name="song" maxLength={120} defaultValue={previous?.song ?? ""} className={INPUT} />
        </div>
        <div>
          <label htmlFor="note" className={LABEL}>A note for us (optional)</label>
          <textarea id="note" name="note" rows={3} maxLength={600} defaultValue={previous?.note ?? ""} className={`${INPUT} resize-none`} />
        </div>
      </div>

      <p aria-live="polite" className={`${ERROR} text-center`}>
        {state.status === "error" ? state.message : ""}
      </p>

      <div className="text-center">
        <button type="submit" disabled={pending} className={BUTTON}>
          {pending ? "Sending" : previous ? "Update our reply" : "Send our reply"}
        </button>
      </div>
    </form>
  );
}

function Choice({
  name,
  value,
  checked,
  onChange,
  label,
}: {
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <label
      className={`font-display flex min-h-14 cursor-pointer items-center justify-center border px-3 py-3 text-center text-sm font-normal transition-colors has-focus-visible:outline has-focus-visible:outline-2 has-focus-visible:outline-offset-2 sm:text-base ${
        checked
          ? "border-[var(--c-dark)] bg-[var(--c-dark)] text-[#ede8e0]"
          : "border-current/25 hover:border-current/60"
      }`}
    >
      <input type="radio" name={name} value={value} checked={checked} onChange={onChange} required className="sr-only" />
      {label}
    </label>
  );
}
