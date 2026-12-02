"use client";

import Link from "next/link";

import Crest from "@/components/Crest";
import Section from "@/components/Section";

/** Shown if a page fails to render. The details stay in the server logs. */
export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main data-wash className="flex flex-1 flex-col">
      <Section
        surface="light"
        label="Something went wrong"
        className="flex flex-1 flex-col items-center justify-center px-6 pb-24 pt-36 text-center sm:pt-44"
      >
        <Crest className="h-20 w-20 bg-[#1C2118]/75" />
        <h1 className="font-display -mr-[0.22em] mt-6 text-3xl font-light uppercase tracking-[0.22em] sm:text-4xl">
          Something went wrong
        </h1>
        <p className="font-display mt-5 max-w-md text-base font-normal leading-relaxed opacity-80">
          An unexpected error occurred. Try again, or head back to the homepage.
        </p>
        <div className="mt-10 flex flex-col items-center gap-5 sm:flex-row">
          <button
            type="button"
            onClick={reset}
            className="font-display btn-outline border border-current/40 px-12 py-4 text-[11px] font-normal uppercase tracking-[0.3em]"
          >
            Try Again
          </button>
          <Link
            href="/"
            className="font-display border-b border-current/40 pb-1 text-[11px] font-normal uppercase tracking-[0.3em] transition-[opacity,border-color] hover:border-current hover:opacity-70"
          >
            Go Home
          </Link>
        </div>
      </Section>
    </main>
  );
}
