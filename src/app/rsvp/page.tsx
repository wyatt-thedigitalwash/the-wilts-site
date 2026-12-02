import type { Metadata } from "next";

import CardSprays from "@/components/CardSprays";
import Section from "@/components/Section";
import LookupForm from "@/components/rsvp/LookupForm";
import RsvpClosedNote from "@/components/rsvp/RsvpClosedNote";
import RsvpHeading from "@/components/rsvp/RsvpHeading";
import { CARD } from "@/components/rsvp/styles";
import { RSVP_OPEN } from "@/lib/constants";
import { repliesEnabled } from "@/lib/rsvp/store";
import { breadcrumbs, pageMeta } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";

export const metadata: Metadata = pageMeta({
  title: "RSVP | The Wilts, Galloway, Ohio",
  description:
    "RSVP for Olivia and Tucker's wedding on Friday, October 1st, 2027 at The Darby House in Galloway, Ohio. Replies open when the formal invitations go out.",
  path: "/rsvp",
});

/**
 * The RSVP front door. Most guests arrive straight at /rsvp/[token] from the
 * link the couple texts them; this page is the fallback for a lost link, where
 * a guest finds their household by first and last name.
 */
export default function RsvpPage() {
  return (
    <main data-wash className="flex flex-1 flex-col">
      <JsonLd data={breadcrumbs("RSVP", "/rsvp")} />
      <Section surface="light" label="RSVP" className="pt-32 sm:pt-40">
        <RsvpHeading />
        <div className={`relative mx-auto mt-12 max-w-xl sm:mt-14 ${CARD}`}>
          <CardSprays tl="rose-spray" br="rose-bloom" />
          {!RSVP_OPEN ? (
            <RsvpClosedNote />
          ) : repliesEnabled() ? (
            <LookupForm />
          ) : (
            <p className="font-display text-center text-base font-normal leading-relaxed opacity-80">
              Our RSVP form is not quite ready. We will text you a link when it opens.
            </p>
          )}
        </div>
      </Section>
    </main>
  );
}

