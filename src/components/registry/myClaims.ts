"use client";

import { useSyncExternalStore } from "react";

/**
 * Claims made from this browser, kept in localStorage. Each holds the secret
 * token that lets this guest, and only this guest, undo it. Nothing here is a
 * name or anything personal.
 */
export type MyClaim = { id: string; token: string; itemId: string; quantity: number };

const KEY = "wilts-registry-claims";
const EVENT = "wilts-registry-claims-change";
const EMPTY = "[]";

function read(): string {
  try {
    return window.localStorage.getItem(KEY) ?? EMPTY;
  } catch {
    return EMPTY;
  }
}

function write(claims: MyClaim[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(claims));
  } catch {
    // Private mode or storage full. The claim still counts, it just cannot be
    // undone from this browser.
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(EVENT, onChange);
  };
}

function parse(raw: string): MyClaim[] {
  try {
    const value = JSON.parse(raw);
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export function useMyClaims(): MyClaim[] {
  // Snapshot is the raw string so React compares by value, not by a fresh array.
  const raw = useSyncExternalStore(subscribe, read, () => EMPTY);
  return parse(raw);
}

export function rememberClaim(claim: MyClaim) {
  write([...parse(read()).filter((c) => c.id !== claim.id), claim]);
}

export function forgetClaim(id: string) {
  write(parse(read()).filter((c) => c.id !== id));
}
