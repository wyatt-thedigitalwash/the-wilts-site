import { WHITE_CARD } from "@/components/card";
import Section from "@/components/Section";
import { REGISTRIES } from "@/lib/constants";

/**
 * The registry on the home page, so guests find it without leaving: both
 * stores as small white cards that open the registry itself. The full page
 * (/registry) carries the longer blurbs and the corner sprays.
 */
export default function Registry() {
  return (
    <Section id="registry" surface="light" label="Registry">
      <div className="mx-auto max-w-3xl text-center">
        <header>
          <span aria-hidden className="font-script block text-4xl opacity-85 sm:text-5xl">Our</span>
          <h2 className="font-display -mr-[0.22em] mt-1 text-3xl font-light uppercase tracking-[0.22em] sm:text-4xl">
            <span className="sr-only">Our </span>Registry
          </h2>
        </header>
        {/* DRAFT copy, the same line as /registry. Needs the couple's approval. */}
        <p className="font-display mx-auto mt-8 max-w-xl text-lg font-normal leading-relaxed opacity-85 sm:text-xl sm:leading-relaxed">
          Having you there is the gift. If you would like to give something more, we are registered at two stores.
        </p>

        <ul className="mx-auto mt-12 grid max-w-2xl gap-5 sm:mt-14 sm:grid-cols-2 sm:gap-6">
          {REGISTRIES.map((registry) => (
            <li key={registry.name} className={`flex flex-col items-center px-6 py-10 sm:py-12 ${WHITE_CARD}`}>
              <h3 className="font-display text-xl font-normal uppercase tracking-[0.15em]">{registry.name}</h3>
              <a
                href={registry.href}
                target="_blank"
                rel="noopener noreferrer"
                className="font-display btn-outline mt-7 inline-block border border-current/40 px-9 py-4 text-xs font-normal uppercase tracking-[0.14em]"
              >
                View registry
                <span className="sr-only"> at {registry.name} (opens in a new tab)</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}
