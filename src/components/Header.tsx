"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, type CSSProperties } from "react";

import { NAV } from "@/lib/constants";

import Crest from "./Crest";
import MobileMenu from "./MobileMenu";

/** Height of the bar, and the probe point at its vertical middle. */
const BAR = 80;
const PROBE = BAR / 2;

/** How far into a full-bleed photo the bar stays clear before it turns solid. */
const PHOTO_CLEAR_SCROLL = 120;

/** Routes whose first section is a full-bleed photo (data-photo). */
const PHOTO_HERO_ROUTES = new Set(["/"]);

/** Fired after a route change so the bar re-reads the new page. */
const RECHECK = "wilts:header-recheck";

function subscribe(onChange: () => void) {
  let frame = 0;
  const schedule = () => {
    if (frame) return;
    frame = window.requestAnimationFrame(() => {
      frame = 0;
      onChange();
    });
  };

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule, { passive: true });
  window.addEventListener(RECHECK, schedule);
  return () => {
    window.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", schedule);
    window.removeEventListener(RECHECK, schedule);
    if (frame) window.cancelAnimationFrame(frame);
  };
}

/**
 * Which surface the bar should wear, or "photo" while it is over a full-bleed
 * image. Returns a plain string so useSyncExternalStore can compare snapshots
 * by value.
 */
function getSnapshot() {
  // :not(header) matters. This bar sets its own data-bg, and being fixed at the
  // top it always spans the probe point, so an unscoped query would match the
  // header first and latch it on whatever surface it happened to adopt.
  const sections = document.querySelectorAll<HTMLElement>("[data-bg]:not(header)");
  for (const section of sections) {
    const rect = section.getBoundingClientRect();
    if (rect.top > PROBE || rect.bottom <= PROBE) continue;

    if (section.dataset.photo === undefined) return section.dataset.bg ?? "dark";

    // Clear only for the first stretch of scrolling. The hero's type starts
    // 210 to 300px below the bar depending on the screen, so leaving at 120px
    // gives the fade time to finish before any of it scrolls up under the nav,
    // and long before the next section slides under.
    if (-rect.top < PHOTO_CLEAR_SCROLL) return "photo";
    const next = section.nextElementSibling as HTMLElement | null;
    return next?.dataset.bg ?? "light";
  }
  // Above the first section or past the last one.
  return window.scrollY < PROBE ? "photo" : "dark";
}

/**
 * Fixed nav that takes on the surface it is passing over.
 *
 * A single "scrolled" style does not work here: the page alternates between
 * cream and near black, so a white bar that reads correctly over the schedule
 * is wrong over Travel. The bar reads the surface beneath it and adopts that
 * surface's colour and ink instead.
 *
 * Over any full-bleed photograph it goes fully transparent with white type,
 * since there is no palette surface to blend into. Mark such sections with
 * data-photo.
 *
 * Every property that differs between states (background, blur, border, ink,
 * text shadow, crest shadow) is always present and only its value changes, so
 * all of it crossfades together instead of some of it popping.
 */
export default function Header() {
  const pathname = usePathname();
  // The server cannot measure the page, so it guesses from the route. Pages
  // without a photo hero start on cream, which avoids a flash of white type.
  const state = useSyncExternalStore(subscribe, getSnapshot, () =>
    PHOTO_HERO_ROUTES.has(pathname) ? "photo" : "light",
  );
  const overPhoto = state === "photo";

  // Remember the state we came from, to pick the fade length. Leaving or
  // entering a photo is a slow, soft fade. Light to dark flips surface and ink
  // at once, so the crossfade passes through a low contrast midpoint: keep that
  // window brief.
  const [current, setCurrent] = useState(state);
  const [previous, setPrevious] = useState(state);
  if (current !== state) {
    setPrevious(current);
    setCurrent(state);
  }
  const duration = overPhoto || previous === "photo" ? 500 : 250;

  // After client navigation the new page is in the DOM, but no scroll event
  // has fired to tell the bar.
  useEffect(() => {
    window.dispatchEvent(new Event(RECHECK));
  }, [pathname]);

  const half = Math.ceil(NAV.length / 2);
  const left = NAV.slice(0, half);
  const right = NAV.slice(half);

  return (
    <header
      data-bg={overPhoto ? undefined : state}
      className={`fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color,color,backdrop-filter,box-shadow] duration-(--bar-fade) ease-out motion-reduce:transition-none ${
        state === "light"
          ? "border-transparent shadow-[0_1px_0_rgb(0_0_0/0.05),0_10px_24px_-18px_rgb(0_0_0/0.25)]"
          : overPhoto
            ? "border-transparent"
            : "border-current/10"
      }`}
      style={
        {
          "--bar-fade": `${duration}ms`,
          // On cream the bar is the same linen paper as the page (the weave
          // layer below), slightly see-through so the toile softens behind it
          // instead of the bar reading as a flat strip laid on top.
          backgroundColor: overPhoto
            ? "transparent"
            : state === "light"
              ? "color-mix(in srgb, var(--c-paper) 80%, transparent)"
              : `color-mix(in srgb, var(--c-${state}) 94%, transparent)`,
          backdropFilter: overPhoto ? "blur(0px)" : "blur(16px)",
          WebkitBackdropFilter: overPhoto ? "blur(0px)" : "blur(16px)",
        } as CSSProperties
      }
    >
      {/* Linen weave, faded in and out with the bar so it never pops. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[url(/images/backdrop/linen.webp)] bg-size-[256px] mix-blend-multiply transition-opacity duration-(--bar-fade) ease-out motion-reduce:transition-none"
        style={{ opacity: state === "light" ? 1 : 0 }}
      />
      {/* Phones: crest on the left, a Menu button on the right that opens a
          full-screen menu. Four labels and the crest do not fit on one phone
          row at a size that reads well. */}
      <div className="flex h-20 items-center justify-between px-5 md:hidden">
        <HomeCrest overPhoto={overPhoto} className="h-15 w-15" />
        <MobileMenu pathname={pathname} buttonClassName={ink(overPhoto)} />
      </div>

      {/* From 768px: three columns, the outer two equal, so the crest sits at
          the true center however wide the labels on either side are. */}
      <nav
        aria-label="Primary"
        className="hidden h-20 grid-cols-[1fr_auto_1fr] items-center gap-12 px-10 md:grid"
      >
        <ul className="flex items-center justify-end gap-10">
          {left.map((item) => (
            <NavItem key={item.href} item={item} pathname={pathname} overPhoto={overPhoto} />
          ))}
        </ul>
        <HomeCrest overPhoto={overPhoto} className="h-16 w-16" />
        <ul className="flex items-center justify-start gap-10">
          {right.map((item) => (
            <NavItem key={item.href} item={item} pathname={pathname} overPhoto={overPhoto} />
          ))}
        </ul>
      </nav>
    </header>
  );
}

/** White with a soft shadow over photos, the surface's own ink otherwise. Both
    states always set color and text-shadow, so the change crossfades. */
function ink(overPhoto: boolean) {
  return `transition-[color,text-shadow,opacity] duration-(--bar-fade) ease-out motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 ${
    overPhoto
      ? "text-white [text-shadow:0_2px_12px_rgba(0,0,0,0.5)] focus-visible:outline-white"
      : "text-current [text-shadow:0_2px_12px_rgba(0,0,0,0)] focus-visible:outline-current"
  }`;
}

function HomeCrest({ overPhoto, className }: { overPhoto: boolean; className: string }) {
  return (
    <Link
      href="/"
      aria-label="The Wilts, home"
      className={`block transition-opacity hover:opacity-70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 ${
        overPhoto ? "focus-visible:outline-white" : "focus-visible:outline-current"
      }`}
    >
      <Crest
        className={`${className} transition-[background-color,filter] duration-(--bar-fade) ease-out motion-reduce:transition-none ${
          overPhoto
            ? "bg-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)]"
            : "bg-current drop-shadow-[0_2px_8px_rgba(0,0,0,0)]"
        }`}
      />
    </Link>
  );
}

/** Short labels from 768px, full labels from 1024px. */
function NavItem({
  item,
  pathname,
  overPhoto,
}: {
  item: (typeof NAV)[number];
  pathname: string;
  overPhoto: boolean;
}) {
  return (
    <li>
      <Link
        href={item.href}
        aria-current={pathname === item.href ? "page" : undefined}
        className={`font-display whitespace-nowrap text-base font-light uppercase tracking-[0.2em] transition-opacity hover:opacity-70 aria-[current=page]:underline aria-[current=page]:decoration-1 aria-[current=page]:underline-offset-8 lg:tracking-[0.22em] ${ink(overPhoto)}`}
      >
        <span className="lg:hidden">{item.short}</span>
        <span className="hidden lg:inline">{item.label}</span>
      </Link>
    </li>
  );
}
