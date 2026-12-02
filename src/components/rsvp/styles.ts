/** Shared RSVP styles, so the lookup, the form and the summary match. */

import { WHITE_CARD } from "../card";

/** White reply card with a hairline border and an inset second rule, the
    same treatment as the registry cards. */
export const CARD = `${WHITE_CARD} px-6 py-10 sm:px-12 sm:py-14`;

export const LABEL = "font-display block text-[11px] font-normal uppercase tracking-[0.16em] opacity-75";

export const INPUT =
  "font-display mt-1 w-full border-b border-current/40 bg-transparent py-2 text-base font-normal outline-none transition-colors focus:border-current";

export const BUTTON =
  "font-display inline-flex items-center justify-center bg-[var(--c-dark)] px-10 py-4 text-xs font-normal uppercase tracking-[0.16em] text-[#ede8e0] btn-solid disabled:opacity-50";

export const ERROR = "font-display min-h-5 text-sm font-normal text-[#8a2d1f]";
