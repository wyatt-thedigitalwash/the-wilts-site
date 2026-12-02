import Section from "@/components/Section";
import { REGISTRY_FUNDS } from "@/lib/registry/catalog";
import { STORES } from "@/lib/registry/types";

import { formatPrice } from "./format";

/**
 * Page opener, kept short so the gift list starts near the top of the screen.
 * The how-it-works steps are folded into one line instead of a section.
 */
export function RegistryHeader() {
  return (
    <Section surface="light" label="Registry" className="pb-10 pt-32 sm:pb-12 sm:pt-40">
      <div className="mx-auto max-w-3xl text-center">
        <span className="font-script block text-3xl opacity-70 sm:text-4xl">Our</span>
        <h1 className="font-display -mr-[0.22em] mt-1 text-2xl font-light uppercase tracking-[0.22em] sm:text-3xl">
          Registry
        </h1>
        {/* DRAFT copy, written for the couple. Needs their approval. */}
        <p className="font-display mx-auto mt-6 max-w-xl text-sm font-light leading-relaxed opacity-75 sm:text-base sm:leading-relaxed">
          Having you there is the gift. If you would like to give something
          more, buy it through the store link so it ships to us, then tap{" "}
          <span className="whitespace-nowrap">I bought this</span> so nobody
          doubles up.
        </p>
      </div>
    </Section>
  );
}

export function Funds() {
  return (
    <Section surface="light" label="Funds">
      <h2 className="font-display text-center text-xs font-normal uppercase tracking-[0.2em] opacity-80">
        Or give to a fund
      </h2>
      <ul className="mx-auto mt-10 grid max-w-5xl gap-6 sm:grid-cols-2 sm:gap-8">
        {REGISTRY_FUNDS.map((fund) => {
          const store = STORES[fund.store].name;
          return (
            // Accent surface colors set directly, not with data-bg: two adjacent
            // data-bg="accent" cards would trip the section spacing rule.
            <li
              key={fund.id}
              className="flex flex-col items-center bg-[var(--c-accent)] px-8 py-12 text-center text-[#3a2a1c] sm:px-12"
            >
              <p className="font-display text-[11px] font-normal uppercase tracking-[0.16em] opacity-75">
                {store}
              </p>
              <h3 className="font-display mt-3 text-xl font-light uppercase tracking-[0.15em]">
                {fund.name}
              </h3>
              {fund.goal && (
                <p className="font-display mt-2 text-sm font-light opacity-75">
                  Goal {formatPrice(fund.goal).replace(".00", "")}
                </p>
              )}
              <p className="font-display mt-5 max-w-xs text-sm font-light leading-relaxed opacity-80">
                {fund.description}
              </p>
              <a
                href={fund.registryUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-display mt-8 inline-block border border-current/40 px-10 py-4 text-xs font-normal uppercase tracking-[0.14em] transition-colors hover:border-current"
              >
                Give on {store}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
