import { RSVP_OPEN } from "@/lib/constants";
import type { PartyStatus } from "@/lib/dashboard/data";

import { Empty, Stat, TAG, formatSent } from "./ui";

/**
 * Every household on the guest list and its latest reply. Empty until the
 * guest list is loaded into Supabase; replies arrive once RSVPs open.
 */
export default function RsvpList({ rows }: { rows: PartyStatus[] }) {
  if (rows.length === 0) {
    return (
      <Empty
        title={RSVP_OPEN ? "No guest list yet" : "RSVPs open later"}
        body="Once the guest list is loaded, every household shows here with who is coming, dietary needs, song requests and notes."
      />
    );
  }

  let yes = 0;
  let no = 0;
  let waiting = 0;
  for (const { party, reply } of rows) {
    if (!reply) {
      waiting += party.guests.length;
      continue;
    }
    for (const g of reply.guests) {
      if (g.attending) yes++;
      else no++;
    }
    if (reply.plusOne) yes++;
  }

  return (
    <section aria-labelledby="rsvp-heading">
      <h2 id="rsvp-heading" className="sr-only">RSVPs</h2>
      <dl className="grid grid-cols-3 gap-3 sm:max-w-xl">
        <Stat label="Coming" value={yes} />
        <Stat label="Not coming" value={no} />
        <Stat label="No reply yet" value={waiting} />
      </dl>

      <ul className="mt-8 divide-y divide-[#1c2118]/10 border-y border-[#1c2118]/10 bg-white">
        {rows.map(({ party, reply, repliedAt }) => (
          <li key={party.token} className="grid gap-x-6 gap-y-2 px-4 py-4 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_minmax(0,1fr)_auto] sm:px-5">
            <div>
              <p className="font-display text-base font-normal">{party.name}</p>
              <span className={`${TAG} mt-1`}>{reply ? "Replied" : "Waiting"}</span>
            </div>
            <ul className="font-display space-y-1 text-sm font-normal">
              {party.guests.map((g) => {
                const r = reply?.guests.find((x) => x.guestId === g.id);
                return (
                  <li key={g.id}>
                    {g.first} {g.last}
                    <span className="opacity-60"> {r ? (r.attending ? "· coming" : "· not coming") : ""}</span>
                    {r?.dietary && <span className="block text-xs opacity-60">Dietary: {r.dietary}</span>}
                  </li>
                );
              })}
              {reply?.plusOne && (
                <li>
                  {reply.plusOne.name} <span className="opacity-60">· guest</span>
                  {reply.plusOne.dietary && <span className="block text-xs opacity-60">Dietary: {reply.plusOne.dietary}</span>}
                </li>
              )}
            </ul>
            <div className="font-display space-y-1 text-sm font-normal opacity-80">
              {reply?.song && <p>Song: {reply.song}</p>}
              {reply?.note && <p>{reply.note}</p>}
            </div>
            <p className="font-display text-xs font-normal opacity-55 sm:text-right">{repliedAt ? formatSent(repliedAt) : ""}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
