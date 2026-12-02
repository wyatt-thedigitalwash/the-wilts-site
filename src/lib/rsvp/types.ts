/** One invited person. Nicknames let "Maggie" find "Margaret". */
export type Guest = {
  id: string;
  first: string;
  last: string;
  nicknames?: string[];
};

/**
 * A household, answered together. The token is the credential: it is what the
 * couple texts out, and it is the only way to open the household's form.
 */
export type Party = {
  token: string;
  name: string;
  plusOne: boolean;
  guests: Guest[];
};

export type GuestReply = { guestId: string; attending: boolean; dietary: string | null };

export type Reply = {
  guests: GuestReply[];
  plusOne: { name: string; dietary: string | null } | null;
  song: string | null;
  note: string | null;
  submittedAt: string;
};

/** Replies close at the end of September 1st, 2027, Eastern time. */
export const RSVP_CLOSES_AT = new Date("2027-09-02T04:00:00Z");

export const rsvpClosed = (now = new Date()) => now >= RSVP_CLOSES_AT;
