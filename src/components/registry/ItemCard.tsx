"use client";

import Image from "next/image";
import { useTransition } from "react";

import { undoClaim } from "@/app/registry/actions";
import { STORES, type RegistryItemView } from "@/lib/registry/types";

import { formatPrice } from "./format";
import { forgetClaim, type MyClaim } from "./myClaims";

type Props = {
  item: RegistryItemView;
  /** Claims this browser made on this item, which it may undo. */
  mine: MyClaim[];
  claimsOpen: boolean;
  onClaim: (item: RegistryItemView) => void;
};

export default function ItemCard({ item, mine, claimsOpen, onClaim }: Props) {
  const [undoing, startUndo] = useTransition();
  const store = STORES[item.store].name;
  const taken = item.remaining === 0;
  const mineQty = mine.reduce((sum, c) => sum + c.quantity, 0);

  function undo() {
    startUndo(async () => {
      for (const claim of mine) {
        await undoClaim(claim.id, claim.token);
        forgetClaim(claim.id);
      }
    });
  }

  return (
    <article className="flex w-full flex-col">
      <div
        className={`relative aspect-square overflow-hidden bg-white transition-opacity ${
          taken && !mineQty ? "opacity-45" : ""
        }`}
      >
        {item.image ? (
          <Image
            src={item.image}
            alt={item.name}
            fill
            sizes="(min-width: 1024px) 280px, (min-width: 640px) 33vw, 50vw"
            className={
              item.imageFit === "cover" ? "object-cover" : "object-contain p-5 sm:p-7"
            }
          />
        ) : (
          // Crate & Barrel photos are not captured yet. A quiet type tile holds
          // the space and is replaced as soon as an image path is filled in.
          <div
            role="img"
            aria-label={item.name}
            className="flex h-full flex-col items-center justify-center px-6 text-center text-[#1c2118]"
          >
            <span className="font-display text-sm font-light uppercase tracking-[0.25em] opacity-70">
              {item.brand}
            </span>
            <span className="mt-3 block h-px w-8 bg-current opacity-30" />
          </div>
        )}

        {taken && (
          <span className="font-display absolute left-3 top-3 bg-[var(--c-dark)] px-3 py-1.5 text-[11px] font-normal uppercase tracking-[0.14em] text-[var(--c-light)]">
            {mineQty ? "Yours" : "Claimed"}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col pt-5">
        <p className="font-display text-[11px] font-normal uppercase tracking-[0.16em] opacity-75">
          {store}
        </p>
        <h3 className="font-display mt-2 text-base font-normal leading-snug">
          {item.name}
        </h3>

        <p className="font-display mt-2 text-base font-normal">
          {formatPrice(item.price)}
        </p>

        {item.quantityRequested > 1 && !taken && (
          <p className="font-display mt-1 text-sm font-normal opacity-80">
            {item.remaining} of {item.quantityRequested} still needed
          </p>
        )}

        <div className="mt-auto space-y-5 pt-5">
          {mineQty > 0 && (
            <div className="border-t border-current/15 pt-4">
              <p className="font-display text-sm font-normal leading-relaxed opacity-85">
                You marked {mineQty > 1 ? `${mineQty} of these` : "this"} as bought.
              </p>
              <button
                type="button"
                onClick={undo}
                disabled={undoing}
                className="font-display mt-2 border-b border-current/40 pb-0.5 text-xs font-normal uppercase tracking-[0.14em] opacity-80 hover:opacity-100 disabled:opacity-50"
              >
                {undoing ? "Undoing" : "Undo"}
              </button>
            </div>
          )}
          {taken && !mineQty && (
            <p className="font-display border-t border-current/15 pt-4 text-sm font-normal opacity-80">
              Someone has this covered.
            </p>
          )}
          {!taken && (
            <div className="flex flex-col gap-2.5">
              <a
                href={item.buyUrl}
                target="_blank"
                rel="noopener noreferrer"
                // Fixed height: "Buy on Crate & Barrel" wraps on phones, and the
                // buttons in a row should still line up.
                className="font-display flex h-12 items-center justify-center bg-[var(--c-dark)] px-3 text-center text-xs font-normal uppercase leading-tight tracking-[0.12em] text-[var(--c-light)] transition-opacity hover:opacity-90 sm:tracking-[0.14em]"
              >
                Buy on {store}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
              {claimsOpen && (
                <button
                  type="button"
                  onClick={() => onClaim(item)}
                  className="font-display flex h-12 items-center justify-center border border-current/40 px-3 text-center text-xs font-normal uppercase tracking-[0.14em] transition-colors hover:border-current"
                >
                  I bought this
                </button>
              )}
              <a
                href={item.productUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-display mt-1 self-center text-sm font-normal underline decoration-current/40 underline-offset-4 opacity-80 hover:opacity-100 hover:decoration-current"
              >
                Product details
                <span className="sr-only"> for {item.name} (opens in a new tab)</span>
              </a>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
