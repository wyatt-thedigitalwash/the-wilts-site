"use client";

import { useActionState, useEffect, useRef } from "react";

import { claimItem, type ClaimState } from "@/app/registry/actions";
import { STORES, type RegistryItemView } from "@/lib/registry/types";

import { rememberClaim } from "./myClaims";

type Props = {
  item: RegistryItemView | null;
  onClose: () => void;
};

const INITIAL: ClaimState = { status: "idle" };

/**
 * Native <dialog> opened with showModal(), so focus trapping, Escape to close
 * and the inert background all come from the browser.
 */
export default function ClaimDialog({ item, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (item && !dialog.open) dialog.showModal();
    if (!item && dialog.open) dialog.close();
  }, [item]);

  return (
    <dialog
      ref={ref}
      data-bg="light"
      onClose={onClose}
      onClick={(e) => {
        // A click on the backdrop lands on the dialog element itself.
        if (e.target === e.currentTarget) onClose();
      }}
      aria-labelledby="claim-title"
      className="m-auto w-[calc(100%-2rem)] max-w-lg p-0 backdrop:bg-black/55"
    >
      {/* Keyed so each item gets a fresh form and a fresh action state. */}
      {item && <ClaimForm key={item.id} item={item} onClose={onClose} />}
    </dialog>
  );
}

function ClaimForm({ item, onClose }: { item: RegistryItemView; onClose: () => void }) {
  const [state, formAction, pending] = useActionState(
    async (prev: ClaimState, formData: FormData) => {
      const next = await claimItem(prev, formData);
      if (next.status === "claimed" && next.claim.id) rememberClaim(next.claim);
      return next;
    },
    INITIAL,
  );

  const store = STORES[item.store].name;

  if (state.status === "claimed") {
    return (
      <div className="px-8 py-12 text-center sm:px-12">
        <span className="font-script block text-4xl opacity-70">Thank you</span>
        <h2
          id="claim-title"
          className="font-display mt-3 text-sm font-light uppercase tracking-[0.25em]"
        >
          It is marked as bought
        </h2>
        <p className="font-display mx-auto mt-6 max-w-sm text-base font-normal leading-relaxed opacity-85">
          Other guests will see {item.name} as taken. If you have not ordered it
          yet, please use this link so it counts toward our {store} registry
          and ships to us.
        </p>
        <div className="mt-10 flex flex-col items-center gap-4">
          <a
            href={item.buyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-display inline-block border border-current/40 px-10 py-4 text-xs font-normal uppercase tracking-[0.14em] transition-colors hover:border-current"
          >
            Buy on {store}
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
          <button
            type="button"
            onClick={onClose}
            className="font-display border-b border-current/30 pb-1 text-xs font-normal uppercase tracking-[0.14em] opacity-80 hover:opacity-100"
          >
            Back to the registry
          </button>
        </div>
      </div>
    );
  }

  return (
    <form action={formAction} className="px-8 py-10 sm:px-12 sm:py-12">
      <input type="hidden" name="itemId" value={item.id} />

      <p className="font-display text-[11px] font-normal uppercase tracking-[0.16em] opacity-75">
        {store}
      </p>
      <h2 id="claim-title" className="font-display mt-3 text-xl font-light leading-snug">
        {item.name}
      </h2>
      <p className="font-display mt-4 text-sm font-normal leading-relaxed opacity-85">
        Marking a gift as bought keeps other guests from buying it twice. Only
        Olivia and Tucker see your name.
      </p>

      <div className="mt-8 space-y-7">
        <Field label="Your name" htmlFor="claim-name">
          <input
            id="claim-name"
            name="name"
            required
            maxLength={80}
            autoComplete="name"
            className="font-display w-full border-b border-current/40 bg-transparent py-2 text-base font-normal outline-none focus:border-current"
          />
        </Field>

        {item.remaining > 1 && (
          <Field label="How many" htmlFor="claim-qty">
            <select
              id="claim-qty"
              name="quantity"
              defaultValue="1"
              className="font-display w-full border-b border-current/40 bg-transparent py-2 text-base font-normal outline-none focus:border-current"
            >
              {Array.from({ length: item.remaining }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {n} of {item.remaining} still needed
                </option>
              ))}
            </select>
          </Field>
        )}

        <Field label="A note for us (optional)" htmlFor="claim-note">
          <textarea
            id="claim-note"
            name="note"
            rows={3}
            maxLength={400}
            className="font-display w-full resize-none border-b border-current/40 bg-transparent py-2 text-base font-normal outline-none focus:border-current"
          />
        </Field>

        {/* Honeypot, hidden from people and assistive tech. */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label>
            Website
            <input name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
      </div>

      <p aria-live="polite" className="font-display mt-6 min-h-5 text-sm font-normal text-[#8a2d1f]">
        {state.status === "error" ? state.message : ""}
      </p>

      <div className="mt-6 flex flex-col-reverse items-center gap-5 sm:flex-row sm:justify-between">
        <button
          type="button"
          onClick={onClose}
          className="font-display border-b border-current/30 pb-1 text-xs font-normal uppercase tracking-[0.14em] opacity-80 hover:opacity-100"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={pending}
          className="font-display w-full bg-[var(--c-dark)] px-10 py-4 text-xs font-normal uppercase tracking-[0.14em] text-[var(--c-light)] transition-opacity hover:opacity-90 disabled:opacity-50 sm:w-auto"
        >
          {pending ? "Saving" : "Mark as bought"}
        </button>
      </div>
    </form>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label
        htmlFor={htmlFor}
        className="font-display block text-[11px] font-normal uppercase tracking-[0.16em] opacity-75"
      >
        {label}
      </label>
      {children}
    </div>
  );
}
