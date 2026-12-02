import amazon from "./amazon.json";
import crate from "./crate-and-barrel.json";
import { STORES, type RegistryFund, type RegistryItem } from "./types";

/**
 * The registry as captured from both stores on 2026-11-28. The JSON files hold
 * everything that was extracted (features, specs, galleries, match notes); this
 * module trims it to what the page renders.
 *
 * To re-sync after the couple adds items, regenerate the JSON files. Item ids
 * are stable slugs, so claims already made keep pointing at the right item.
 */

/** Crate & Barrel names lead with the brand when it is not their own. */
const CRATE_BRANDS = [
  "Le Creuset",
  "KitchenAid",
  "Our Place",
  "Vitamix",
  "Shark",
  "Ninja",
  "OXO",
  "NFL",
];

function crateBrand(name: string) {
  return CRATE_BRANDS.find((b) => name.startsWith(b)) ?? "Crate & Barrel";
}

const amazonItems: RegistryItem[] = amazon.items.map((i) => ({
  id: i.id,
  store: "amazon",
  name: i.name,
  brand: i.brand,
  price: i.price,
  quantityRequested: i.quantityRequested,
  quantityPurchasedAtStore: i.quantityPurchased,
  image: i.image,
  // Amazon main images are cut-outs on white, except where the item says so.
  imageFit: "imageFit" in i && i.imageFit === "cover" ? "cover" : "contain",
  productUrl: i.productUrl,
  buyUrl: i.buyUrl,
  registryUrl: STORES.amazon.registryUrl,
}));

const crateItems: RegistryItem[] = crate.items.map((i) => ({
  id: i.id,
  store: "crate-and-barrel",
  name: i.name,
  brand: crateBrand(i.name),
  price: i.price,
  quantityRequested: i.quantityRequested,
  quantityPurchasedAtStore: i.quantityPurchased,
  image: i.image,
  // Every C&B photo is a full square shot on a gray sweep or in a room.
  imageFit: "cover",
  productUrl: i.productUrl,
  buyUrl: STORES["crate-and-barrel"].registryUrl,
  registryUrl: STORES["crate-and-barrel"].registryUrl,
}));

export const REGISTRY_ITEMS: readonly RegistryItem[] = [...amazonItems, ...crateItems];

const BY_ID = new Map(REGISTRY_ITEMS.map((i) => [i.id, i]));

export function getItem(id: string) {
  return BY_ID.get(id);
}

/** Units a guest may still claim on the site, before site claims. */
export function capacity(item: RegistryItem) {
  return Math.max(0, item.quantityRequested - item.quantityPurchasedAtStore);
}

export const REGISTRY_FUNDS: readonly RegistryFund[] = [
  {
    id: "honeymoon-fund",
    store: "amazon",
    name: "Honeymoon Fund",
    description:
      "Put something toward the trip we take after the wedding. Any amount, given through Amazon.",
    goal: amazon.funds[0]?.goal ?? null,
    registryUrl: STORES.amazon.registryUrl,
  },
  {
    id: "cb-gift-card",
    store: "crate-and-barrel",
    name: "Crate & Barrel Gift Card",
    description:
      "A gift card or eGift card in any amount, good at Crate & Barrel and CB2.",
    goal: null,
    registryUrl: STORES["crate-and-barrel"].registryUrl,
  },
];
