import Image from "next/image";

import Section from "@/components/Section";
import { PHOTO_MAT, WHITE_CARD } from "@/components/card";
import { HOTELS, SITE, TRAVEL } from "@/lib/constants";

/**
 * The venue address, a map link, and the couple's hotel blocks (HOTELS in
 * constants).
 *
 * The visual is a photo on a photo: the pavilion at full width with the entrance
 * sign centred on top of it, matted in cream so it reads as a mounted print
 * rather than a rendering glitch. The two sources are close but not identical in
 * shape (3:4 outer, 2:3 inner), so the inner is sized by width and left to find
 * its own height rather than being forced into the outer's ratio.
 *
 * Two different stacking orders, hence the order utilities. From lg up this is a
 * single centred column reading heading, photo, address. Below lg the photo
 * leads and the text sits under it, left aligned, which is the order it has
 * always had on phones. DOM order matches the desktop reading order so the
 * document still makes sense to a screen reader.
 */
export default function Travel() {
  return (
    <Section id="travel" surface="light" label="Travel">
      <div className="mx-auto flex max-w-xl flex-col gap-12 lg:gap-14">
        <header className="order-2 lg:order-1 lg:text-center">
          <span aria-hidden className="font-script block text-4xl opacity-85 sm:text-5xl">Getting</span>
          <h2 className="font-display -mr-[0.22em] mt-1 text-3xl font-light uppercase tracking-[0.22em] sm:text-4xl">
            <span className="sr-only">Getting </span>There
          </h2>
        </header>

        <div className="relative order-1 mx-auto w-full max-w-md lg:order-2 lg:max-w-xl">
          <Image
            src="/images/darbyhouse/thedarbyhouse2.jpg"
            alt="The pavilion at The Darby House, an open timber structure framed by trees"
            width={720}
            height={960}
            sizes="(min-width: 1024px) 576px, (min-width: 640px) 448px, 100vw"
            quality={85}
            className={`h-auto w-full ${PHOTO_MAT}`}
          />

          <div className="absolute inset-0 flex items-center justify-center">
            <Image
              src="/images/darbyhouse/thedarbyhouse4.jpg"
              alt="The stone entrance sign for The Darby House at Darby Dan Farm"
              width={640}
              height={960}
              sizes="(min-width: 1024px) 300px, (min-width: 640px) 233px, 52vw"
              quality={85}
              className={`h-auto w-[52%] ${PHOTO_MAT}`}
            />
          </div>
        </div>

        <div className="order-3 lg:text-center">
          <address className="font-display text-lg font-normal not-italic leading-relaxed sm:text-xl">
            {SITE.venue}
            <br />
            {SITE.street}
            <br />
            {SITE.cityZip}
          </address>

          <a
            href={TRAVEL.mapHref}
            target="_blank"
            rel="noopener noreferrer"
            className="font-display mt-8 inline-block border-b border-current/40 pb-1 text-xs font-normal uppercase tracking-[0.25em] transition-[opacity,border-color] hover:border-current hover:opacity-70"
          >
            Open in maps
          </a>

          {/* On a white card, like the FAQ and registry, so the toile never
              runs behind the small print guests need to read. */}
          <div className={`mx-auto mt-14 max-w-md px-6 py-10 text-center sm:px-10 ${WHITE_CARD}`}>
            <h3 className="font-display text-xs font-medium uppercase tracking-[0.22em] text-[#1c2118]/85">
              Where to stay
            </h3>
            <ul className="mt-7 divide-y divide-[#1c2118]/15">
              {HOTELS.map((hotel) => (
                <li key={hotel.href} className="py-7 first:pt-0 last:pb-0">
                  <p className="font-display text-lg font-medium leading-snug sm:text-xl">{hotel.name}</p>
                  {hotel.area && (
                    <p className="font-display mt-1.5 text-base font-normal text-[#1c2118]/90">{hotel.area}</p>
                  )}
                  {/* One fact per line ("block, price" splits), so nothing wraps mid-phrase on a phone. */}
                  {hotel.detail.split(", ").map((line) => (
                    <p key={line} className="font-display mt-0.5 text-base font-normal text-[#1c2118]/90">
                      {line}
                    </p>
                  ))}
                  <a
                    href={hotel.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-display mt-4 inline-block border-b border-current/50 pb-1 text-xs font-medium uppercase tracking-[0.2em] transition-[opacity,border-color] hover:border-current hover:opacity-70"
                  >
                    Book a room
                    <span className="sr-only"> at {hotel.name} (opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </Section>
  );
}
