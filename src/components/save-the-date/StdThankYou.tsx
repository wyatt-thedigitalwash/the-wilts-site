import Link from "next/link";
import type { ReactNode } from "react";

/** Each piece rises in; the delay (inline, below) staggers them. */
const RISE =
  "motion-safe:animate-[std-rise_700ms_cubic-bezier(.2,.7,.2,1)_both]";
const after = (ms: number) => ({ animationDelay: `${ms}ms` });

/**
 * The thank you after an address is sent. Each piece rises in a beat after
 * the one before, so the page settles in rather than appearing all at once.
 */
export default function StdThankYou({
  first,
  thanks,
}: {
  first: string;
  thanks: ReactNode;
}) {
  return (
    <div>
      <p
        className={`font-script text-center text-5xl text-[#1f2a22] sm:text-6xl ${RISE}`}
        style={after(0)}
      >
        Thank you{first ? `, ${first}` : ""}
      </p>
      <p
        className={`font-display mt-3 text-center text-[13px] font-normal uppercase tracking-[0.24em] text-[#1f2a22] ${RISE}`}
        style={after(140)}
      >
        Your invitation will find you
      </p>
      <div className={`mt-10 ${RISE}`} style={after(300)}>
        {thanks}
      </div>
      <p className={`mt-10 text-center ${RISE}`} style={after(480)}>
        <Link
          href="/"
          className="font-display inline-flex min-h-11 items-center border-b border-[#1f2a22]/40 text-xs font-normal uppercase tracking-[0.2em] text-[#1f2a22] transition-[opacity,border-color] hover:border-[#1f2a22] hover:opacity-70"
        >
          Visit our wedding site
        </Link>
      </p>
    </div>
  );
}
