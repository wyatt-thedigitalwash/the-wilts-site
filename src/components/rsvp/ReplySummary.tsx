import Link from "next/link";

import type { Party, Reply } from "@/lib/rsvp/types";

import { LABEL } from "./styles";

/**
 * What a household sees once they have replied, and every time they come back:
 * their answers, not the form again. Being asked twice is the fastest way to
 * make a site feel like it is not paying attention.
 */
export default function ReplySummary({
  party,
  reply,
  justSent,
  canEdit,
}: {
  party: Party;
  reply: Reply;
  justSent: boolean;
  canEdit: boolean;
}) {
  const coming = reply.guests.filter((g) => g.attending).length + (reply.plusOne ? 1 : 0);
  const nameOf = (id: string) => party.guests.find((g) => g.id === id)?.first ?? "";

  return (
    <div className="text-center">
      <span className="font-script block text-4xl opacity-85 sm:text-5xl">
        {justSent ? "Thank you" : "Your reply"}
      </span>
      {/* DRAFT copy, written for the couple. Needs their approval. */}
      <h2 className="font-display mt-3 text-lg font-normal uppercase tracking-[0.18em] sm:text-xl">
        {coming ? "See you October 1st" : "We will miss you"}
      </h2>
      <p className="font-display mx-auto mt-5 max-w-sm text-sm font-normal leading-relaxed opacity-85 sm:text-base">
        {coming
          ? "We cannot wait to celebrate with you at The Darby House."
          : "Thank you for letting us know. You will be with us in spirit."}
      </p>

      <ul className="mx-auto mt-10 max-w-sm divide-y divide-current/15 border-y border-current/15 text-left">
        {reply.guests.map((g) => (
          <li key={g.guestId} className="font-display flex items-baseline justify-between gap-4 py-4">
            <span className="text-base font-normal">{nameOf(g.guestId)}</span>
            <span className="text-sm font-normal opacity-85">
              {g.attending ? "Attending" : "Not attending"}
              {g.dietary ? `, ${g.dietary}` : ""}
            </span>
          </li>
        ))}
        {reply.plusOne && (
          <li className="font-display flex items-baseline justify-between gap-4 py-4">
            <span className="text-base font-normal">{reply.plusOne.name}</span>
            <span className="text-sm font-normal opacity-85">
              Guest{reply.plusOne.dietary ? `, ${reply.plusOne.dietary}` : ""}
            </span>
          </li>
        )}
      </ul>

      {reply.song && (
        <p className="font-display mt-8 text-sm font-normal opacity-85">
          <span className={LABEL}>Song request</span>
          <span className="mt-1 block">{reply.song}</span>
        </p>
      )}

      {canEdit ? (
        <Link
          href="?edit=1"
          className="font-display mt-10 inline-block border-b border-current/40 pb-1 text-xs font-normal uppercase tracking-[0.16em] transition-[opacity,border-color] hover:border-current hover:opacity-70"
        >
          Change our reply
        </Link>
      ) : (
        <p className="font-display mt-10 text-sm font-normal opacity-85">
          Replies closed on September 1st. To change anything, reach out to Olivia or Tucker.
        </p>
      )}
    </div>
  );
}
