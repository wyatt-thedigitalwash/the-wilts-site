export type StoreId = "amazon" | "crate-and-barrel";

export const STORES: Record<StoreId, { name: string; registryUrl: string }> = {
  amazon: {
    name: "Amazon",
    registryUrl: "https://www.amazon.com/wedding/guest-view/2RP0PS3JDYSGH",
  },
  "crate-and-barrel": {
    name: "Crate & Barrel",
    registryUrl:
      "https://www.crateandbarrel.com/gift-registry/olivia-wellman-and-tucker-wilt/r7619171",
  },
};

/** One giftable item, normalized across both stores. Safe to send to the client. */
export type RegistryItem = {
  id: string;
  store: StoreId;
  name: string;
  brand: string | null;
  /**
   * Regular price at the store. Temporary sale prices are not used: they go
   * stale within days, and a guest should never find the gift costs more than
   * the site said.
   */
  price: number;
  quantityRequested: number;
  /** Bought on the store itself, per the captured registry snapshot. */
  quantityPurchasedAtStore: number;
  image: string | null;
  /**
   * "cover" for photos with their own background (studio sweep or room scene),
   * which fill the square edge to edge. "contain" for cut-outs on white, which
   * sit inside the white tile with breathing room.
   */
  imageFit: "cover" | "contain";
  productUrl: string;
  /**
   * Where "Buy" goes. Amazon: the product page tied to the registry (colid and
   * coliid), so the guest lands on the exact item and the purchase still counts
   * toward the registry. Crate & Barrel: the registry itself, since its product
   * pages could not be checked for an equivalent link.
   */
  buyUrl: string;
  registryUrl: string;
};

export type RegistryFund = {
  id: string;
  store: StoreId;
  name: string;
  description: string;
  goal: number | null;
  registryUrl: string;
};

/** Item plus live claim state, as rendered. */
export type RegistryItemView = RegistryItem & {
  /** Units still needed after store purchases and site claims. */
  remaining: number;
};
