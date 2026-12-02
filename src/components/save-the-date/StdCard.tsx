import type { Ref } from "react";

import Crest from "../Crest";

/** Width over height: a 5 by 7 card, upright on phones and on its side on desktop. */
export const CARD_RATIO = { portrait: 5 / 7, landscape: 7 / 5 } as const;

const INK = "#1f2a22";

/** Type sizes and spacing for each orientation, in container units. */
const PORTRAIT = {
  pad: "px-[12cqw]",
  crest: "h-[21cqw] w-[21cqw]",
  heading: "mt-[4cqw] text-[15.5cqw]",
  names: "mt-[6cqw] text-[4.2cqw]",
  details: "mt-[6cqw] text-[3.2cqw]",
  follow: "mt-[6cqw] text-[5.6cqw]",
};
const LANDSCAPE = {
  pad: "px-[12cqw]",
  crest: "h-[12cqw] w-[12cqw]",
  heading: "mt-[1.6cqw] whitespace-nowrap text-[9cqw]",
  names: "mt-[3.4cqw] text-[2.6cqw]",
  details: "mt-[3.4cqw] text-[2cqw]",
  follow: "mt-[3.4cqw] text-[3.4cqw]",
};

/**
 * The save the date: a heavy cotton card in warm white, printed in forest ink.
 * An engraved double rule with notched corners frames it, the couple's crest
 * sits at the head, and the type is set the way a letterpress card would be:
 * script for the occasion, spaced capitals for names, date and place.
 *
 * Portrait on phones. Landscape on desktop, to match the landscape envelope it
 * comes out of. Both are one centered stack: crest, "Save the Date", the
 * names, then the date and place as one small block, and a script line.
 *
 * Sized in container units so it reads the same at any size and stays crisp
 * while it is scaled during the opening.
 */
export default function StdCard({
  headingRef,
  landscape = false,
}: {
  headingRef?: Ref<HTMLHeadingElement>;
  landscape?: boolean;
}) {
  // One centered stack in both orientations. The landscape card is shorter for
  // its width, so its type runs smaller and tighter to fit the same stack.
  const t = landscape ? LANDSCAPE : PORTRAIT;
  return (
    <div
      className={`@container relative w-full overflow-hidden rounded-[2px] shadow-[0_1px_2px_rgb(0_0_0/0.18),0_20px_44px_-12px_rgb(10_16_12/0.5)] ${landscape ? "aspect-[7/5]" : "aspect-[5/7]"}`}
      style={{ color: INK, backgroundColor: "#faf7f0" }}
    >
      {/* Cotton paper: the site's linen weave, faint, plus a soft light falloff. */}
      <div aria-hidden className="absolute inset-0 bg-[url(/images/backdrop/linen.webp)] bg-size-[180px] opacity-60 mix-blend-multiply" />
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(120%_90%_at_30%_15%,rgb(255_255_255/0.5),transparent_60%)]" />

      <div
        aria-hidden
        className={`absolute border-transparent [border-image:url(/images/frames/notched-forest.svg)_20_stretch] ${landscape ? "inset-[3.8cqw] border-[3.2cqw]" : "inset-[5.5cqw] border-[4.5cqw]"}`}
      />

      <div className={`absolute inset-0 flex flex-col items-center justify-center text-center ${t.pad}`}>
        <Crest className={`${t.crest} bg-[#1f2a22]/85`} />
        <h1 ref={headingRef} tabIndex={-1} className={`font-script leading-[0.92] outline-none ${t.heading}`}>
          Save the Date
        </h1>
        <p className={`font-display font-normal uppercase tracking-[0.28em] ${t.names}`}>
          Olivia <span className="font-script text-[1.45em] normal-case leading-none tracking-normal">&amp;</span> Tucker
        </p>
        {/* Date and place as one quiet block. The venue shares a line with
            the city on the wide card, and gets its own line on a phone. */}
        <p className={`font-display font-normal uppercase leading-[2] tracking-[0.3em] opacity-80 ${t.details}`}>
          October 1, 2027
          <br />
          {landscape ? (
            "The Darby House, Galloway, Ohio"
          ) : (
            <>
              The Darby House
              <br />
              Galloway, Ohio
            </>
          )}
        </p>
        <p className={`font-script whitespace-nowrap leading-none opacity-80 ${t.follow}`}>Formal invitation to follow</p>
      </div>
    </div>
  );
}
