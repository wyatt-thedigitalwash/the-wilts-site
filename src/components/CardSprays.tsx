import type { CSSProperties } from "react";

/**
 * Engraved botanical sprays breaking out of two corners of a white card, in
 * the toile's sage ink. Five different pieces (cut from public-domain
 * engravings, see tools/design-eval/backdrop/toile/CREDITS.md) so cards next
 * to each other never repeat the same one. Pieces cut out of a larger plate
 * fade along the cut, and each placement turns that fade toward the card.
 *
 * Put it inside a card that is `relative`. Purely decorative. Each corner is
 * optional, so a row of cards can share a few sprays between them.
 */
export type Spray = "rose-spray" | "rose-bloom" | "rose-leaves" | "rose-stem" | "rosehip";

/** How each piece sits in each corner: rotation, and mirroring if needed. */
const PLACE: Record<Spray, { tl: string; br: string }> = {
  "rose-spray": { tl: "rotate(-32deg)", br: "rotate(148deg)" },
  "rose-bloom": { tl: "rotate(-38deg)", br: "rotate(180deg)" },
  "rose-leaves": { tl: "rotate(180deg) scaleX(-1)", br: "scaleX(-1) rotate(-12deg)" },
  "rose-stem": { tl: "rotate(180deg)", br: "rotate(-6deg)" },
  "rosehip": { tl: "rotate(-24deg)", br: "rotate(200deg)" },
};

export default function CardSprays({ tl, br }: { tl?: Spray; br?: Spray }) {
  return (
    <>
      {tl && (
        <span aria-hidden className="card-spray -left-9 -top-9 sm:-left-11 sm:-top-11" style={style(tl, PLACE[tl].tl)} />
      )}
      {br && (
        <span aria-hidden className="card-spray -bottom-9 -right-9 sm:-bottom-11 sm:-right-11" style={style(br, PLACE[br].br)} />
      )}
    </>
  );
}

function style(piece: Spray, transform: string): CSSProperties {
  const mask = `url(/images/sprays/${piece}.webp) center / contain no-repeat`;
  return { mask, WebkitMask: mask, transform };
}
