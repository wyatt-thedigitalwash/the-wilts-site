import type { ReactNode } from "react";

import Crest from "./Crest";

/**
 * A white card in an engraved frame: notched corners, an outer rule and a
 * finer inner rule (public/images/frames/notched.svg, drawn with border-image
 * so the corners never stretch), with the couple's crest in a white medallion
 * breaking the top edge. For the one card on a page that should feel like the
 * formal centerpiece, such as the printed program on Wedding Party.
 */
export default function EngravedCard({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`relative mt-12 border-[20px] border-transparent [border-image:url(/images/frames/notched.svg)_20_fill_stretch] ${className}`}
    >
      <span
        aria-hidden
        className="absolute left-1/2 top-0 grid h-20 w-20 -translate-x-1/2 -translate-y-[calc(50%+10px)] place-items-center rounded-full bg-white sm:h-24 sm:w-24"
      >
        <Crest className="h-14 w-14 bg-[#8f927b] sm:h-[4.25rem] sm:w-[4.25rem]" />
      </span>
      {children}
    </div>
  );
}
