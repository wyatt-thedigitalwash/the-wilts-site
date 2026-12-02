import type { Metadata } from "next";
import Link from "next/link";

import Crest from "@/components/Crest";
import Section from "@/components/Section";

export const metadata: Metadata = {
  title: "Page Not Found | The Wilts",
  description:
    "The page you are looking for does not exist. Head back to the homepage.",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <main data-wash className="flex flex-1 flex-col">
      <Section
        surface="light"
        label="Page not found"
        className="flex flex-1 flex-col items-center justify-center px-6 pb-24 pt-36 text-center sm:pt-44"
      >
        <Crest className="h-20 w-20 bg-[#1C2118]/75" />
        <p className="font-display mt-6 text-xs font-normal uppercase tracking-[0.3em] opacity-70">
          404
        </p>
        <h1 className="font-display -mr-[0.22em] mt-3 text-3xl font-light uppercase tracking-[0.22em] sm:text-4xl">
          Page not found
        </h1>
        <p className="font-display mt-5 max-w-md text-base font-normal leading-relaxed opacity-80">
          The page you are looking for may have moved or no longer exists.
        </p>
        <Link
          href="/"
          className="font-display btn-outline mt-10 inline-block border border-current/40 px-12 py-4 text-[11px] font-normal uppercase tracking-[0.3em]"
        >
          Go Home
        </Link>
      </Section>
    </main>
  );
}
