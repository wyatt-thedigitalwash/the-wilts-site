import type { Metadata } from "next";
import type { CSSProperties } from "react";

import EngravedCard from "@/components/EngravedCard";
import Section from "@/components/Section";
import RsvpCta from "@/components/sections/RsvpCta";
import { WEDDING_PARTY } from "@/lib/constants";
import { breadcrumbs, pageMeta } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";

export const metadata: Metadata = pageMeta({
  title: "Wedding Party | The Wilts, Galloway, Ohio",
  description:
    "Meet the family and friends who will be standing with Olivia and Tucker at their wedding on Friday, October 1st, 2027 at The Darby House in Galloway, Ohio.",
  path: "/wedding-party",
});

/** Who each side stands with, in the order the groups are listed. */
const SIDES: Record<string, string> = {
  Bridesmaids: "Olivia",
  Groomsmen: "Tucker",
};

/** Heading row plus the longer side's people. */
const ROWS = 1 + Math.max(...WEDDING_PARTY.map((g) => g.people.length));

/**
 * Set as a printed program, as decided in SITE.md: there are no portraits, so
 * the page is type-led. Each side is one column, honor attendants first, with a
 * hairline between them. Honor attendants stay in their own column rather than
 * a separate row, so the two sides read at their true size (5 and 6).
 *
 * Names are in Jost, not Parisienne. The script face is for the wordmark and
 * rare accents only.
 */
export default function WeddingPartyPage() {
  return (
    <main data-wash className="flex flex-1 flex-col">
      <JsonLd data={breadcrumbs("Wedding Party", "/wedding-party")} />
      <Section
        surface="light"
        label="Wedding party"
        className="pt-36 text-center sm:pt-44"
      >
        <div className="mx-auto max-w-2xl">
          <span aria-hidden className="font-script block text-4xl opacity-85 sm:text-5xl">The Wedding</span>
          <h1 className="font-display -mr-[0.22em] mt-1 text-3xl font-light uppercase tracking-[0.22em] sm:text-4xl">
            <span className="sr-only">The Wedding </span>Party
          </h1>
          {/* DRAFT copy, written for the couple. Needs their approval. */}
          <p className="font-display mx-auto mt-10 max-w-md text-base font-normal leading-relaxed opacity-85 sm:text-lg sm:leading-relaxed">
            The people standing beside us on October 1st. We cannot imagine the
            day without them.
          </p>
        </div>
      </Section>

      <Section surface="light" label="Bridesmaids and groomsmen">
        {/* The whole program sits in one engraved white card, crest at the
            top. Side by side, the two columns share one set of rows (subgrid),
            so each pair of names sits level even when a long role wraps. */}
        <EngravedCard className="mx-auto max-w-5xl px-4 pb-14 pt-20 sm:px-10 sm:pb-20 sm:pt-24">
          <div
            className="mx-auto grid max-w-4xl grid-cols-1 gap-20 sm:grid-cols-2 sm:grid-rows-[repeat(var(--rows),auto)] sm:gap-x-0 sm:gap-y-10"
            style={{ "--rows": ROWS } as CSSProperties}
          >
            {WEDDING_PARTY.map((group, i) => {
              return (
                <div
                  key={group.group}
                  className={`sm:row-span-(--rows) sm:grid sm:grid-rows-subgrid ${
                    i === 1
                      ? "sm:border-l sm:border-current/15 sm:pl-10 lg:pl-16"
                      : "sm:pr-10 lg:pr-16"
                  }`}
                >
                  <header className="text-center sm:mb-2">
                    <span className="font-script block text-3xl opacity-85">
                      Standing with {SIDES[group.group]}
                    </span>
                    <h2 className="font-display mt-2 text-[11px] font-normal uppercase tracking-[0.2em] opacity-85">
                      {group.group}
                    </h2>
                  </header>

                  {/* role="list" keeps list semantics under display: contents. */}
                  <ul
                    role="list"
                    className="mt-12 space-y-10 sm:contents sm:space-y-0"
                  >
                    {group.people.map((person) => (
                      <li key={person.name} className="text-center">
                        <p className="font-display text-xl font-normal sm:text-2xl">
                          {person.name}
                        </p>
                        <p className="font-display mx-auto mt-3 max-w-[18rem] text-balance text-[11px] font-normal uppercase leading-relaxed tracking-[0.16em] opacity-85">
                          {person.role}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </EngravedCard>
      </Section>

      <RsvpCta />
    </main>
  );
}
