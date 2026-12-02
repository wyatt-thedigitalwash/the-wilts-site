import { WHITE_CARD } from "@/components/card";
import { HOTELS, REGISTRIES, SITE, TRAVEL } from "@/lib/constants";

const H = "font-display text-[11px] font-normal uppercase tracking-[0.2em] text-[#1c2118]/70";
const LINK =
  "font-display inline-flex min-h-11 items-center border-b border-[#1c2118]/35 text-[11px] font-normal uppercase tracking-[0.2em] text-[#1c2118] transition-[opacity,border-color] hover:border-[#1c2118] hover:opacity-70";

/**
 * After the address is in: the day, where to stay, and the registry, briefly,
 * on one white card. Everything links out to the full details.
 */
export default function StdThanks() {
  return (
    <div className={`px-6 py-10 text-center text-[#1c2118] sm:px-12 sm:py-12 ${WHITE_CARD}`}>
      <section aria-labelledby="std-day">
        <h2 id="std-day" className={H}>The day</h2>
        <p className="font-display mt-3 text-xl font-light">{SITE.dateLong}</p>
        <p className="font-display mt-1 text-sm font-normal opacity-80">
          Ceremony at {SITE.ceremonyTime}. {SITE.attire} attire.
        </p>
        <p className="font-display mt-1 text-sm font-normal opacity-80">
          {SITE.venue}, {SITE.street}, {SITE.cityZip}
        </p>
        <a href={TRAVEL.mapHref} target="_blank" rel="noopener noreferrer" className={`${LINK} mt-2`}>
          Open in maps<span className="sr-only"> (opens in a new tab)</span>
        </a>
      </section>

      <section aria-labelledby="std-stay" className="mt-9 border-t border-[#1c2118]/15 pt-9">
        <h2 id="std-stay" className={H}>Where to stay</h2>
        <ul className="mt-4 space-y-5">
          {HOTELS.map((h) => (
            <li key={h.href}>
              <p className="font-display text-base font-normal">{h.name}</p>
              <p className="font-display mt-0.5 text-sm font-normal opacity-75">
                {[h.area, h.detail].filter(Boolean).join(". ")}
              </p>
              <a href={h.href} target="_blank" rel="noopener noreferrer" className={`${LINK} mt-1`}>
                Book a room<span className="sr-only"> at {h.name} (opens in a new tab)</span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="std-gifts" className="mt-9 border-t border-[#1c2118]/15 pt-9">
        <h2 id="std-gifts" className={H}>Registry</h2>
        <p className="font-display mx-auto mt-3 max-w-xs text-sm font-normal opacity-80">
          Having you there is the gift. If you would like to give something more:
        </p>
        <div className="mt-3 flex flex-wrap justify-center gap-x-8">
          {REGISTRIES.map((r) => (
            <a key={r.href} href={r.href} target="_blank" rel="noopener noreferrer" className={LINK}>
              {r.name}<span className="sr-only"> registry (opens in a new tab)</span>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
