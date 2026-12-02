"use client";

import { useMemo, useState } from "react";

import { STORES, type RegistryItemView, type StoreId } from "@/lib/registry/types";

import ClaimDialog from "./ClaimDialog";
import ItemCard from "./ItemCard";
import { useMyClaims } from "./myClaims";

type Props = {
  items: RegistryItemView[];
  claimsOpen: boolean;
};

const PRICE_BANDS = [
  { id: "all", label: "All prices", test: () => true },
  { id: "under-50", label: "Under $50", test: (p: number) => p < 50 },
  { id: "50-150", label: "$50 to $150", test: (p: number) => p >= 50 && p <= 150 },
  { id: "over-150", label: "Over $150", test: (p: number) => p > 150 },
] as const;

type StoreFilter = "all" | StoreId;
type Band = (typeof PRICE_BANDS)[number]["id"];
type Sort = "price-asc" | "price-desc";

export default function RegistryBrowser({ items, claimsOpen }: Props) {
  const [store, setStore] = useState<StoreFilter>("all");
  const [band, setBand] = useState<Band>("all");
  const [sort, setSort] = useState<Sort>("price-asc");
  const [showClaimed, setShowClaimed] = useState(true);
  const [claiming, setClaiming] = useState<RegistryItemView | null>(null);
  const myClaims = useMyClaims();

  const visible = useMemo(() => {
    const test = PRICE_BANDS.find((b) => b.id === band)!.test;
    return items
      .filter((i) => store === "all" || i.store === store)
      .filter((i) => test(i.price))
      .filter((i) => showClaimed || i.remaining > 0)
      .sort((a, b) => {
        // Anything still needed comes first, claimed items sink to the end.
        const open = Number(b.remaining > 0) - Number(a.remaining > 0);
        if (open) return open;
        return sort === "price-asc" ? a.price - b.price : b.price - a.price;
      });
  }, [items, store, band, sort, showClaimed]);

  const stillNeeded = items.filter((i) => i.remaining > 0).length;

  return (
    <div>
      <div className="font-display flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-6 lg:flex-nowrap">
          <ChipGroup
            label="Store"
            value={store}
            onChange={setStore}
            options={[
              { id: "all", label: "All stores" },
              { id: "crate-and-barrel", label: STORES["crate-and-barrel"].name },
              { id: "amazon", label: STORES.amazon.name },
            ]}
          />
          <span aria-hidden className="hidden h-6 w-px bg-current/20 lg:block" />
          <ChipGroup
            label="Price"
            value={band}
            onChange={setBand}
            options={PRICE_BANDS.map(({ id, label }) => ({ id, label }))}
          />
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-pressed={!showClaimed}
            onClick={() => setShowClaimed((v) => !v)}
            className={chipClass(!showClaimed)}
          >
            Hide claimed
          </button>
          <label className="relative flex-1 sm:flex-none">
            <span className="sr-only">Sort by</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              className="h-11 w-full cursor-pointer appearance-none border border-current/25 bg-transparent pl-4 pr-10 text-sm outline-none transition-colors hover:border-current/60 focus-visible:border-current sm:h-10"
            >
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
            </select>
            <svg
              aria-hidden
              viewBox="0 0 12 12"
              className="pointer-events-none absolute right-4 top-1/2 h-3 w-3 -translate-y-1/2"
            >
              <path d="M2 4.5 6 8l4-3.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
            </svg>
          </label>
        </div>
      </div>

      <div className="font-display mt-6 flex flex-col gap-1 border-t border-current/15 pt-5 text-sm sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
        <p aria-live="polite" className="opacity-80">
          Showing {visible.length} of {items.length} gifts, {stillNeeded} still needed
        </p>
        {/* Prices are regular prices, so a store sale only ever surprises
            a guest in the good direction. */}
        <p className="opacity-70">Prices shown are regular prices. Sales show at the store.</p>
      </div>

      {visible.length ? (
        <ul className="mt-10 grid grid-cols-2 gap-x-5 gap-y-14 sm:grid-cols-3 sm:gap-x-8 lg:grid-cols-4 lg:gap-x-10 lg:gap-y-16">
          {visible.map((item) => (
            <li key={item.id} className="flex">
              <ItemCard
                item={item}
                mine={myClaims.filter((c) => c.itemId === item.id)}
                claimsOpen={claimsOpen}
                onClaim={setClaiming}
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className="font-display mt-16 text-center text-base font-light opacity-70">
          Nothing matches those filters.
        </p>
      )}

      <ClaimDialog item={claiming} onClose={() => setClaiming(null)} />
    </div>
  );
}

function chipClass(active: boolean) {
  return `h-11 shrink-0 whitespace-nowrap border px-4 text-sm transition-colors sm:h-10 ${
    active
      ? "border-[var(--c-dark)] bg-[var(--c-dark)] text-[var(--c-light)]"
      : "border-current/25 hover:border-current/60"
  }`;
}

/**
 * One row of filter chips. On phones the row scrolls sideways instead of
 * wrapping, so the filters stay two short rows above the list.
 */
function ChipGroup<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: { id: T; label: string }[];
}) {
  return (
    <fieldset className="-mx-6 min-w-0 sm:mx-0">
      <legend className="sr-only">{label}</legend>
      <div className="flex gap-2 overflow-x-auto px-6 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden">
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            aria-pressed={value === option.id}
            onClick={() => onChange(option.id)}
            className={chipClass(value === option.id)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
