import type { Metadata } from "next";
import Link from "next/link";

import CardSprays from "@/components/CardSprays";
import Section from "@/components/Section";
import ReplyForm from "@/components/rsvp/ReplyForm";
import ReplySummary from "@/components/rsvp/ReplySummary";
import RsvpClosedNote from "@/components/rsvp/RsvpClosedNote";
import RsvpHeading from "@/components/rsvp/RsvpHeading";
import { CARD } from "@/components/rsvp/styles";
import { RSVP_OPEN } from "@/lib/constants";
import { findPartyByToken } from "@/lib/rsvp/guests";
import { latestReply } from "@/lib/rsvp/store";
import { rsvpClosed } from "@/lib/rsvp/types";

export const metadata: Metadata = {
  title: "Your RSVP | The Wilts",
  description: "Reply to Olivia and Tucker's wedding invitation.",
  // Each household's page is private to them: keep it out of search.
  robots: { index: false, follow: false },
};

type Props = {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ sent?: string; edit?: string }>;
};

/**
 * One household's reply card, opened from the link the couple texts them.
 * First visit: the form. After replying: their answers, with a way to change
 * them until replies close.
 */
export default async function HouseholdRsvpPage({ params, searchParams }: Props) {
  const { token } = await params;
  const { sent, edit } = await searchParams;
  // If the database is unreachable (a paused project, an outage), say so
  // kindly instead of showing the error page.
  let party: Awaited<ReturnType<typeof findPartyByToken>> = null;
  let reply: Awaited<ReturnType<typeof latestReply>> = null;
  let unreachable = false;
  if (RSVP_OPEN) {
    try {
      party = await findPartyByToken(token);
      if (party) reply = await latestReply(party.token);
    } catch (error) {
      console.error("rsvp page: could not load household", error instanceof Error ? error.message : error);
      unreachable = true;
    }
  }

  if (!RSVP_OPEN) {
    return (
      <main data-wash className="flex flex-1 flex-col">
        <Section surface="light" label="RSVP" className="pt-32 sm:pt-40">
          <RsvpHeading />
          <div className={`relative mx-auto mt-12 max-w-xl sm:mt-14 ${CARD}`}>
            <CardSprays tl="rose-spray" br="rose-bloom" />
            <RsvpClosedNote />
          </div>
        </Section>
      </main>
    );
  }

  if (unreachable) {
    return (
      <main data-wash className="flex flex-1 flex-col">
        <Section surface="light" label="RSVP" className="pt-32 sm:pt-40">
          <RsvpHeading />
          <div className={`relative mx-auto mt-12 max-w-xl text-center ${CARD}`}>
            <CardSprays tl="rose-spray" br="rose-bloom" />
            <p className="font-display text-base font-normal leading-relaxed opacity-80">
              We can&apos;t open your invitation just now. Please try again in a few minutes.
            </p>
          </div>
        </Section>
      </main>
    );
  }

  if (!party) {
    return (
      <main data-wash className="flex flex-1 flex-col">
        <Section surface="light" label="RSVP" className="pt-32 sm:pt-40">
          <RsvpHeading />
          <div className={`relative mx-auto mt-12 max-w-xl text-center ${CARD}`}>
            <CardSprays tl="rose-spray" br="rose-bloom" />
            <p className="font-display text-base font-normal leading-relaxed opacity-80">
              We could not open this link. It may have been copied only partly.
            </p>
            <Link href="/rsvp" className="font-display mt-8 inline-block border-b border-current/40 pb-1 text-xs font-normal uppercase tracking-[0.16em] transition-[opacity,border-color] hover:border-current hover:opacity-70">
              Find your invitation by name
            </Link>
          </div>
        </Section>
      </main>
    );
  }

  const closed = rsvpClosed();
  const showForm = !closed && (!reply || edit === "1");
  const firstNames = party.guests.map((g) => g.first);
  const greeting = `Hello, ${firstNames.length > 1 ? `${firstNames.slice(0, -1).join(", ")} and ${firstNames.at(-1)}` : firstNames[0]}.`;

  return (
    <main data-wash className="flex flex-1 flex-col">
      <Section surface="light" label="RSVP" className="pt-32 sm:pt-40">
        <RsvpHeading greeting={greeting} />
        <div className={`relative mx-auto mt-12 max-w-xl sm:mt-14 ${CARD}`}>
          <CardSprays tl="rose-spray" br="rose-bloom" />
          {showForm ? (
            <ReplyForm token={party.token} guests={party.guests} plusOneAllowed={party.plusOne} previous={reply} />
          ) : reply ? (
            <ReplySummary party={party} reply={reply} justSent={sent === "1"} canEdit={!closed} />
          ) : (
            <p className="font-display text-center text-base font-normal leading-relaxed opacity-80">
              Replies closed on September 1st. Please reach out to Olivia or Tucker.
            </p>
          )}
        </div>
      </Section>
    </main>
  );
}
