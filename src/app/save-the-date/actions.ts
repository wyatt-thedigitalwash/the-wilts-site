"use server";

import { headers } from "next/headers";

import { emailBackup, TRY_AGAIN } from "@/lib/backup";
import { collectionEnabled, hashIp, saveAddress, type Address } from "@/lib/save-the-date/store";

export type AddressState =
  | { status: "idle" }
  | { status: "error"; message: string; field?: keyof Address; values?: Partial<Address> }
  | { status: "saved"; first: string };

/** US states, DC and territories, as two-letter codes. */
const STATES = new Set(
  "AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY PR GU VI AS MP AA AE AP".split(" "),
);

function text(formData: FormData, key: string) {
  const v = formData.get(key);
  return typeof v === "string" ? v.trim().replace(/\s+/g, " ") : "";
}

/**
 * Saves a mailing address. Everything is checked here, since the action can be
 * reached by a direct POST.
 */
export async function sendAddress(prev: AddressState, formData: FormData): Promise<AddressState> {
  const result = await check(formData);
  // React resets the form after every submit. Hand back what was typed so a
  // single mistake never costs the guest the rest of their answers.
  if (result.status === "error") {
    const values = Object.fromEntries(
      ["first", "last", "street", "line2", "city", "state", "zip", "note"].map((k) => {
        const v = formData.get(k);
        return [k, typeof v === "string" ? v : ""];
      }),
    ) as Partial<Address>;
    return { ...result, values };
  }
  return result;
}

async function check(formData: FormData): Promise<AddressState> {
  // Honeypot: hidden from people. Answer as if it worked and store nothing.
  if (text(formData, "website")) return { status: "saved", first: "" };
  if (!collectionEnabled()) {
    return { status: "error", message: "We are not quite ready for addresses. Please check back soon." };
  }

  const a: Address = {
    first: text(formData, "first"),
    last: text(formData, "last"),
    street: text(formData, "street"),
    line2: text(formData, "line2") || null,
    city: text(formData, "city"),
    state: text(formData, "state").toUpperCase(),
    zip: text(formData, "zip"),
    note: (() => {
      const v = formData.get("note");
      return typeof v === "string" && v.trim() ? v.trim() : null;
    })(),
  };

  const required: [keyof Address, string][] = [
    ["first", "Please add your first name."],
    ["last", "Please add your last name."],
    ["street", "Please add your street address."],
    ["city", "Please add your city."],
    ["state", "Please choose your state."],
    ["zip", "Please add your ZIP code."],
  ];
  for (const [field, message] of required) {
    if (!a[field]) return { status: "error", message, field };
  }
  if (a.first.length > 60 || a.last.length > 60) return { status: "error", message: "Please shorten your name.", field: "first" };
  if (a.street.length > 120 || (a.line2?.length ?? 0) > 80) return { status: "error", message: "Please shorten the street address.", field: "street" };
  if (a.city.length > 80) return { status: "error", message: "Please shorten the city.", field: "city" };
  if (!STATES.has(a.state)) return { status: "error", message: "Please choose your state.", field: "state" };
  if (!/^\d{5}(-?\d{4})?$/.test(a.zip)) return { status: "error", message: "Please check your ZIP code. It should be 5 digits.", field: "zip" };
  if ((a.note?.length ?? 0) > 500) return { status: "error", message: "Please keep the note under 500 characters.", field: "note" };

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || null;
  let saved: Awaited<ReturnType<typeof saveAddress>>;
  try {
    saved = await saveAddress(a, hashIp(ip));
  } catch (error) {
    console.error("save the date: could not save address", error instanceof Error ? error.message : error);
    // Database unreachable (a paused Supabase project, an outage). The guest
    // keeps what they typed and is asked to try again; a copy goes by email.
    await emailBackup(`Save the date from ${a.first} ${a.last}`, {
      Name: `${a.first} ${a.last}`,
      Street: a.street,
      Apt: a.line2,
      City: a.city,
      State: a.state,
      ZIP: a.zip,
      Note: a.note,
    });
    return { status: "error", message: TRY_AGAIN };
  }
  if (saved === "rate_limited") {
    return { status: "error", message: "Too many tries from this device. Please try again in an hour." };
  }
  return { status: "saved", first: a.first };
}
