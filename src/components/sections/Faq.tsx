import { WHITE_CARD } from "@/components/card";
import CardSprays from "@/components/CardSprays";
import Section from "@/components/Section";
import { FAQS } from "@/lib/constants";

/**
 * Static definition list rather than an accordion. Five short answers do not
 * justify shipping client JS, and everything stays findable by browser search
 * and readable by screen readers with nothing to expand.
 */
export default function Faq() {
  return (
    <Section id="faq" surface="light" label="Questions">
      <div className="mx-auto max-w-3xl">
        <header className="text-center">
          <span aria-hidden className="font-script block text-4xl opacity-85 sm:text-5xl">Common</span>
          <h2 className="font-display -mr-[0.22em] mt-1 text-3xl font-light uppercase tracking-[0.22em] sm:text-4xl">
            <span className="sr-only">Common </span>Questions
          </h2>
        </header>

        {/* The questions sit on a white card, with the same sprays as the
            RSVP card. */}
        <div className={`relative mt-14 px-6 py-12 sm:mt-16 sm:px-14 sm:py-16 ${WHITE_CARD}`}>
          <CardSprays tl="rose-spray" br="rose-bloom" />
          <dl>
          {FAQS.map((faq) => (
            <div
              key={faq.question}
              className="border-t border-current/15 py-9 first:border-t-0 first:pt-0 last:pb-0 sm:py-10"
            >
              <dt className="font-display text-sm font-normal uppercase tracking-[0.2em]">
                {faq.question}
              </dt>
              <dd className="font-display mt-5 text-base font-normal leading-relaxed opacity-85 sm:text-lg sm:leading-relaxed">
                {faq.answer}
              </dd>
            </div>
          ))}
          </dl>
        </div>
      </div>
    </Section>
  );
}
