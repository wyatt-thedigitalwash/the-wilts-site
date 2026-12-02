"use server";

import { refresh } from "next/cache";
import { headers } from "next/headers";

import { capacity, getItem } from "@/lib/registry/catalog";
import { addClaim, removeClaim } from "@/lib/registry/store";

export type ClaimState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | {
      status: "claimed";
      claim: { id: string; token: string; itemId: string; quantity: number };
    };

const NAME_MAX = 80;
const NOTE_MAX = 400;

function text(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || null;
}

/**
 * Marks units of an item as bought. Everything is validated here: this action
 * is reachable by a direct POST, so nothing the form enforces can be trusted.
 */
export async function claimItem(
  _prev: ClaimState,
  formData: FormData,
): Promise<ClaimState> {
  const item = getItem(text(formData, "itemId"));
  if (!item) return { status: "error", message: "We could not find that item." };

  // Honeypot. Real guests never see this field, so anything in it is a bot.
  // Answer as if it worked so the bot learns nothing, and store nothing.
  if (text(formData, "website")) {
    return {
      status: "claimed",
      claim: { id: "", token: "", itemId: item.id, quantity: 1 },
    };
  }

  const name = text(formData, "name").replace(/\s+/g, " ");
  if (!name) return { status: "error", message: "Please add your name." };
  if (name.length > NAME_MAX) {
    return { status: "error", message: "Please shorten your name." };
  }

  const note = text(formData, "note");
  if (note.length > NOTE_MAX) {
    return { status: "error", message: `Please keep the note under ${NOTE_MAX} characters.` };
  }

  const quantity = Number(text(formData, "quantity") || "1");
  const cap = capacity(item);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > cap) {
    return { status: "error", message: "Please choose a valid quantity." };
  }

  const result = await addClaim({
    itemId: item.id,
    quantity,
    name,
    note: note || null,
    ip: await clientIp(),
    cap,
  });

  if (!result.ok) {
    refresh();
    const message = {
      full: "Someone just claimed this. The list has been updated.",
      rate_limited: "That is a lot of claims at once. Please try again in a little while.",
      unavailable: "Claiming is not open yet. Please check back soon.",
    }[result.reason];
    return { status: "error", message };
  }

  refresh();
  return {
    status: "claimed",
    claim: { id: result.claimId, token: result.token, itemId: item.id, quantity },
  };
}

/** Undo, allowed only for the browser holding the claim's secret token. */
export async function undoClaim(claimId: string, token: string) {
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (typeof claimId !== "string" || typeof token !== "string" || !uuid.test(claimId) || !token) {
    return { ok: false };
  }
  const ok = await removeClaim(claimId, token);
  refresh();
  return { ok };
}
