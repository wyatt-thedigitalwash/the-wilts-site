"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { emailBackup, TRY_AGAIN } from "@/lib/backup";
import { RSVP_OPEN } from "@/lib/constants";
import { findPartyByName, findPartyByToken } from "@/lib/rsvp/guests";
import { allowLookup, hashIp, repliesEnabled, saveReply } from "@/lib/rsvp/store";
import { rsvpClosed, type GuestReply, type Reply } from "@/lib/rsvp/types";

export type LookupState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "found"; firstName: string; token: string };

export type ReplyState = { status: "idle" } | { status: "error"; message: string };

const NAME_MAX = 60;
const DIETARY_MAX = 200;
const SONG_MAX = 120;
const NOTE_MAX = 600;

function text(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
}

/** Multi-line fields keep their line breaks. */
function longText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

async function clientIpHash() {
  const h = await headers();
  return hashIp(h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || null);
}

/**
 * Finds a household by first and last name. The answer is the same for "no
 * such guest" and "two guests share that name", so a search reveals nothing
 * beyond a match.
 */
const CLOSED = "RSVPs open with the formal invitations.";

export async function findInvitation(_prev: LookupState, formData: FormData): Promise<LookupState> {
  if (!RSVP_OPEN) return { status: "error", message: CLOSED };
  // Honeypot, hidden from people. Bots that fill it get a polite non-answer.
  if (text(formData, "website")) return { status: "error", message: notFound };

  const first = text(formData, "first");
  const last = text(formData, "last");
  if (!first || !last) return { status: "error", message: "Please enter your first and last name." };
  if (first.length > NAME_MAX || last.length > NAME_MAX) {
    return { status: "error", message: notFound };
  }
  let hit: Awaited<ReturnType<typeof findPartyByName>>;
  try {
    if (!(await allowLookup(await clientIpHash()))) {
      return {
        status: "error",
        message: "Too many tries for now. Please use the link we texted you, or try again in an hour.",
      };
    }
    hit = await findPartyByName(first, last);
  } catch (error) {
    console.error("rsvp: lookup failed", error instanceof Error ? error.message : error);
    return { status: "error", message: "We couldn't look that up just now. Please try again in a few minutes." };
  }
  return hit ? { status: "found", firstName: hit.first, token: hit.party.token } : { status: "error", message: notFound };
}

const notFound =
  "We could not find that name. Try it the way it is written on your invitation, or reach out to Olivia or Tucker.";

/**
 * Saves a household's reply. Everything is checked here, because this action
 * can be reached by a direct POST: the household must exist, every guest must
 * answer, a plus one only counts if the household is allowed one, and replies
 * close on September 1st.
 */
export async function sendReply(_prev: ReplyState, formData: FormData): Promise<ReplyState> {
  if (!RSVP_OPEN) return { status: "error", message: CLOSED };
  // Honeypot, hidden from people. Bots that fill it are quietly ignored.
  if (text(formData, "website")) return { status: "idle" };
  let party: Awaited<ReturnType<typeof findPartyByToken>>;
  try {
    party = await findPartyByToken(text(formData, "token"));
  } catch (error) {
    console.error("rsvp: could not load household", error instanceof Error ? error.message : error);
    return { status: "error", message: TRY_AGAIN };
  }
  if (!party) return { status: "error", message: "This link is not valid. Please use the link we texted you." };
  if (rsvpClosed()) return { status: "error", message: "Replies closed on September 1st. Please reach out to Olivia or Tucker." };
  if (!repliesEnabled()) return { status: "error", message: "Replies are not open yet. Please check back soon." };

  const guests: GuestReply[] = [];
  for (const g of party.guests) {
    const answer = text(formData, `attending-${g.id}`);
    if (answer !== "yes" && answer !== "no") {
      return { status: "error", message: `Please let us know whether ${g.first} can make it.` };
    }
    const dietary = text(formData, `dietary-${g.id}`);
    if (dietary.length > DIETARY_MAX) {
      return { status: "error", message: `Please shorten the dietary note for ${g.first}.` };
    }
    guests.push({ guestId: g.id, attending: answer === "yes", dietary: answer === "yes" && dietary ? dietary : null });
  }

  let plusOne: Reply["plusOne"] = null;
  if (party.plusOne && text(formData, "plusone") === "yes" && guests.some((g) => g.attending)) {
    const name = text(formData, "plusone-name");
    if (!name) return { status: "error", message: "Please add your guest's name." };
    if (name.length > NAME_MAX * 2) return { status: "error", message: "Please shorten your guest's name." };
    const dietary = text(formData, "plusone-dietary");
    if (dietary.length > DIETARY_MAX) return { status: "error", message: "Please shorten your guest's dietary note." };
    plusOne = { name, dietary: dietary || null };
  }

  const song = text(formData, "song");
  const note = longText(formData, "note");
  if (song.length > SONG_MAX) return { status: "error", message: "Please shorten the song request." };
  if (note.length > NOTE_MAX) return { status: "error", message: `Please keep the note under ${NOTE_MAX} characters.` };

  const reply: Reply = {
    guests,
    plusOne,
    song: song || null,
    note: note || null,
    submittedAt: new Date().toISOString(),
  };
  let saved: Awaited<ReturnType<typeof saveReply>>;
  try {
    saved = await saveReply(party.token, reply, await clientIpHash());
  } catch (error) {
    console.error("rsvp: could not save reply", error instanceof Error ? error.message : error);
    // Database unreachable: ask them to try again, and email a copy.
    const names = new Map(party.guests.map((g) => [g.id, `${g.first} ${g.last}`]));
    await emailBackup(`RSVP from ${party.name}`, {
      Household: party.name,
      Token: party.token,
      ...Object.fromEntries(
        guests.map((g) => [names.get(g.guestId) ?? g.guestId, `${g.attending ? "Coming" : "Not coming"}${g.dietary ? `, dietary: ${g.dietary}` : ""}`]),
      ),
      Guest: plusOne ? `${plusOne.name}${plusOne.dietary ? `, dietary: ${plusOne.dietary}` : ""}` : null,
      Song: reply.song,
      Note: reply.note,
    });
    return { status: "error", message: TRY_AGAIN };
  }
  if (saved === "rate_limited") {
    return { status: "error", message: "Too many replies from this device for now. Please try again later." };
  }
  redirect(`/rsvp/${party.token}?sent=1`);
}
