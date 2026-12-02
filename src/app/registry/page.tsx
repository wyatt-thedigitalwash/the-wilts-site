import type { Metadata } from "next";

import { WHITE_CARD } from "@/components/card";
import CardSprays, { type Spray } from "@/components/CardSprays";
import Section from "@/components/Section";
import { REGISTRIES } from "@/lib/constants";
import { breadcrumbs, pageMeta } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";

export const metadata: Metadata = pageMeta({
  title: "Registry | The Wilts, Galloway, Ohio",
  description:
    "Olivia and Tucker are registered at Crate and Barrel and at Amazon for their wedding on Friday, October 1st, 2027 at The Darby House in Galloway, Ohio.",
  path: "/registry",
});

/** Two sprays framing the pair of cards: a rose top left of the first,
    leaves bottom right of the last. */
const SPRAYS: { tl?: Spray; br?: Spray }[] = [{ tl: "rose-bloom" }, { br: "rose-leaves" }];

export default function RegistryPage() {
  return (
    <main data-wash className="flex flex-1 flex-col">
      <JsonLd data={breadcrumbs("Registry", "/registry")} />
      <Section surface="light" label="Registry" className="pt-32 sm:pt-40">
        <div className="mx-auto max-w-3xl text-center">
          <span aria-hidden className="font-script block text-3xl opacity-85 sm:text-4xl">Our</span>
          <h1 className="font-display -mr-[0.22em] mt-1 text-2xl font-light uppercase tracking-[0.22em] sm:text-3xl">
            <span className="sr-only">Our </span>Registry
          </h1>
          {/* DRAFT copy, written for the couple. Needs their approval. */}
          <p className="font-display mx-auto mt-6 max-w-xl text-sm font-normal leading-relaxed opacity-85 sm:text-base sm:leading-relaxed">
            Having you there is the gift. If you would like to give something
            more, we are registered at two stores.
          </p>
        </div>

        <ul className="mx-auto mt-14 grid max-w-5xl gap-6 sm:mt-16 sm:grid-cols-2 sm:gap-8">
          {REGISTRIES.map((registry, i) => (
            // White card with a hairline border and a second rule inset
            // inside it, like a printed reply card on the linen, with
            // engraved sprays breaking out of two corners.
            <li
              key={registry.name}
              className={`relative flex flex-col items-center px-8 py-14 text-center sm:px-12 sm:py-16 ${WHITE_CARD}`}
            >
              <CardSprays {...SPRAYS[i % SPRAYS.length]} />
              <h2 className="font-display text-xl font-light uppercase tracking-[0.15em] sm:text-2xl">
                {registry.name}
              </h2>
              <p className="font-display mt-5 max-w-xs flex-1 text-sm font-normal leading-relaxed opacity-85 sm:text-base sm:leading-relaxed">
                {registry.blurb}
              </p>
              <a
                href={registry.href}
                target="_blank"
                rel="noopener noreferrer"
                className="font-display mt-8 inline-block border border-current/40 px-10 py-4 text-xs font-normal uppercase tracking-[0.14em] btn-outline"
              >
                View registry
                <span className="sr-only"> at {registry.name} (opens in a new tab)</span>
              </a>
            </li>
          ))}
        </ul>
      </Section>
    </main>
  );
}
