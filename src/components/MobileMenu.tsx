"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { NAV, SITE } from "@/lib/constants";

import Crest from "./Crest";

/**
 * Phone menu: a Menu button that opens a full-screen dark page of links.
 *
 * A native <dialog> opened with showModal(), so focus trapping, Escape to close
 * and the inert page behind it come from the browser. It renders in the top
 * layer, so the header's blur and fixed positioning do not clip it. Page
 * scrolling is locked while it is open (see globals.css).
 *
 * The dialog deliberately carries no data-bg: the header reads [data-bg] to
 * pick its surface and would mistake an open menu for a section.
 */
export default function MobileMenu({
  pathname,
  buttonClassName,
}: {
  pathname: string;
  buttonClassName: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const close = () => ref.current?.close();

  // Back and forward buttons change the route without a click in the menu.
  useEffect(() => {
    ref.current?.close();
  }, [pathname]);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="site-menu"
        onClick={() => {
          ref.current?.showModal();
          setOpen(true);
        }}
        className={`font-display -mr-2 flex h-12 items-center gap-3 px-2 text-sm font-light uppercase tracking-[0.2em] transition-opacity hover:opacity-70 ${buttonClassName}`}
      >
        Menu
        <span aria-hidden className="flex w-6 flex-col gap-[7px]">
          <span className="h-px w-full bg-current" />
          <span className="h-px w-full bg-current" />
        </span>
      </button>

      <dialog
        id="site-menu"
        ref={ref}
        aria-label="Menu"
        onClose={() => setOpen(false)}
        className="m-0 h-dvh max-h-none w-full max-w-none border-0 bg-[var(--c-dark)] p-0 text-[#ede8e0] opacity-0 transition-[opacity,display,overlay] transition-discrete duration-300 ease-out backdrop:bg-transparent open:opacity-100 motion-reduce:transition-none starting:open:opacity-0"
      >
        <div className="flex min-h-full flex-col px-5 pb-10">
          {/* Mirrors the header bar, so the crest and the button stay put. */}
          <div className="flex h-20 shrink-0 items-center justify-between">
            <Link href="/" aria-label="The Wilts, home" onClick={close} className="block transition-opacity hover:opacity-70">
              <Crest className="h-15 w-15 bg-current" />
            </Link>
            <button
              type="button"
              onClick={close}
              className="font-display -mr-2 flex h-12 items-center gap-3 px-2 text-sm font-light uppercase tracking-[0.2em] transition-opacity hover:opacity-70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-current"
            >
              Close
              <svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4">
                <path d="M2 2l12 12M14 2 2 14" stroke="currentColor" strokeWidth="1.2" />
              </svg>
            </button>
          </div>

          <nav aria-label="Menu" className="flex flex-1 items-center justify-center py-10">
            <ul className="flex flex-col items-center gap-9">
              {NAV.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={close}
                    aria-current={pathname === item.href ? "page" : undefined}
                    className="font-display -mr-[0.22em] block text-[26px] font-light uppercase tracking-[0.22em] transition-opacity hover:opacity-70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-current aria-[current=page]:underline aria-[current=page]:decoration-1 aria-[current=page]:underline-offset-[10px]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <p className="font-display shrink-0 text-center text-[11px] font-light uppercase leading-loose tracking-[0.25em] opacity-60">
            {SITE.dateLong}
            <br />
            {SITE.venue}, {SITE.city}
          </p>
        </div>
      </dialog>
    </>
  );
}
