"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

import Link from "next/link";

import AddressForm from "./AddressForm";
import Envelope from "./Envelope";
import StdCard, { CARD_RATIO } from "./StdCard";
import StdThankYou from "./StdThankYou";

type Stage = "sealed" | "opening" | "card" | "form" | "done";

/**
 * The save the date, start to finish: a sealed forest green envelope, one tap
 * to open it, the card lifting out, then the address form and a thank you.
 *
 * Phones get the envelope full screen, like holding it in your hand; desktop
 * gets a landscape envelope on the cream page. Opening is a timed sequence
 * (`step`, see Envelope): press the seal, crack it, swing the flaps open, bring
 * the card forward once every flap is past upright, then let the envelope go.
 * About 2 seconds; reduced motion jumps straight to the card.
 */
// ms after the tap for steps 1 to 5, then the card is ready. Step 4 waits
// until the last flap is past upright, so the card never pops over a flap.
const STEPS = [0, 140, 360, 1060, 1260, 1620] as const;

type Geo = { vw: number; vh: number; phone: boolean };

/** How long the sent form takes to fade away. */
const FORM_EXIT_MS = 380;

function measure(): Geo {
  return {
    vw: window.innerWidth,
    vh: window.innerHeight,
    phone: window.innerWidth < 768,
  };
}

export default function SaveTheDate({
  thanks,
  enabled,
}: {
  thanks: ReactNode;
  enabled: boolean;
}) {
  const [stage, setStage] = useState<Stage>("sealed");
  const [instant, setInstant] = useState(false);
  const [step, setStep] = useState(0);
  const [geo, setGeo] = useState<Geo | null>(null);
  const [first, setFirst] = useState("");
  /** The form is fading out, just before the thank you comes in. */
  const [leaving, setLeaving] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const update = () => setGeo(measure());
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const open = () => {
    if (stage !== "sealed") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setInstant(true);
      setStep(5);
      setStage("card");
      return;
    }
    setStage("opening");
    STEPS.forEach((t, i) =>
      window.setTimeout(() => (i < 5 ? setStep(i + 1) : setStage("card")), t),
    );
  };

  // Move focus with the story, so keyboard and screen reader users land on
  // what just appeared.
  useEffect(() => {
    if (stage === "card") headingRef.current?.focus({ preventScroll: true });
    if (stage === "form" || stage === "done")
      panelRef.current?.focus({ preventScroll: true });
  }, [stage]);

  // Sent: the form fades and lifts away, then the thank you rises in a piece
  // at a time (see StdThankYou), instead of swapping in a single frame.
  const onSaved = useCallback((name: string) => {
    setFirst(name);
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    setLeaving(true);
    window.setTimeout(
      () => {
        window.scrollTo({ top: 0 });
        setStage("done");
        setLeaving(false);
      },
      reduce ? 0 : FORM_EXIT_MS,
    );
  }, []);

  if (!geo) return <div className="min-h-svh" />;

  const { vw, vh, phone } = geo;
  // Envelope: the whole screen on a phone, a landscape envelope on desktop.
  const we = phone ? vw : Math.min(vw * 0.6, 780, (vh - 280) * 1.42);
  const he = phone ? vh : we / 1.42;
  const envY = phone ? vh / 2 : vh * 0.53;
  // The card once it is out, with room for the two buttons beneath it.
  // Portrait card on a phone; landscape on desktop, like the envelope.
  const ratio = phone ? CARD_RATIO.portrait : CARD_RATIO.landscape;
  const wc = phone
    ? Math.min(vw * 0.84, (vh - 210) * ratio, 440)
    : Math.min(vw * 0.62, (vh - 210) * ratio, 820);
  const hc = wc / ratio;
  const cardY = Math.max(hc / 2 + 20, (vh - 160) / 2);
  // Card poses: tucked in the envelope, lifting a little as the flaps open,
  // then forward to full size once the flaps are out of the way.
  const tucked = Math.min((he * 0.86) / hc, (we * 0.9) / wc);
  const pose =
    step >= 4
      ? { y: cardY - envY, s: 1 }
      : phone
        ? step >= 3
          ? { y: cardY - envY + he * 0.01, s: 0.94 }
          : { y: cardY - envY + he * 0.02, s: 0.92 }
        : step >= 3
          ? { y: -he * 0.02, s: tucked * 1.02 }
          : { y: 0, s: tucked };
  const cardStyle: CSSProperties = {
    width: wc,
    zIndex: step >= 4 ? 6 : 1,
    transform: `translate(-50%, -50%) translateY(${pose.y}px) scale(${pose.s})`,
    transition: instant
      ? "none"
      : step >= 4
        ? "transform 900ms cubic-bezier(.2,.8,.2,1)"
        : "transform 800ms cubic-bezier(.4,0,.2,1)",
  };
  const cream = "text-[#efe9d6]";
  const inPanel = stage === "form" || stage === "done";

  return (
    <>
      {/* The envelope scene. Fixed to the screen so nothing scrolls mid-animation. */}
      <div
        className={`fixed inset-0 overflow-hidden transition-opacity duration-500 ${inPanel ? "pointer-events-none opacity-0" : "opacity-100"}`}
        aria-hidden={inPanel}
      >
        {!phone && (
          <div
            className={`absolute inset-x-0 text-center text-[#1f2a22] transition-opacity duration-500 ${stage === "sealed" ? "opacity-100" : "opacity-0"}`}
            style={{ top: Math.max(24, envY - he / 2 - 150) }}
          >
            <p className="font-display text-sm font-normal uppercase tracking-[0.28em] opacity-80">
              You&apos;ve got mail from
            </p>
            <p className="font-script mt-2 text-6xl leading-tight">
              Olivia &amp; Tucker
            </p>
          </div>
        )}

        <div
          className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2"
          style={{ top: envY }}
        >
          <button
            type="button"
            onClick={open}
            disabled={stage !== "sealed"}
            aria-label="Open the envelope from Olivia and Tucker"
            className={`group block outline-none focus-visible:ring-2 focus-visible:ring-[#1f2a22] focus-visible:ring-offset-4 ${stage === "sealed" ? "cursor-pointer" : "cursor-default"}`}
          >
            {/* On desktop the sealed envelope lifts a little under the
                pointer. The lift is on this inner layer so the button itself
                stays put and its hover never flickers at the edges. */}
            <div
              className={`transition-[box-shadow,transform] duration-500 ${phone || step >= 3 ? "" : "shadow-[0_30px_60px_-20px_rgb(15_22_17/0.55)]"} ${stage === "sealed" && !phone ? "group-hover:-translate-y-1.5 group-hover:shadow-[0_44px_70px_-22px_rgb(15_22_17/0.6)]" : ""}`}
            >
              <Envelope
                step={step}
                phone={phone}
                instant={instant}
                width={we}
                height={he}
                top={phone ? 0.36 : 0.44}
                sealSize={phone ? Math.min(vw * 0.48, 270) : we * 0.22}
                cardStyle={cardStyle}
                card={<StdCard headingRef={headingRef} landscape={!phone} />}
                topText={
                  phone && (
                    <div
                      className={`absolute inset-x-0 top-[6svh] text-center ${cream}`}
                    >
                      <p className="font-display text-[11px] font-normal uppercase tracking-[0.3em] opacity-80">
                        You&apos;ve got mail from
                      </p>
                      <p className="font-script mt-1.5 text-[2.1rem] leading-tight">
                        Olivia &amp; Tucker
                      </p>
                    </div>
                  )
                }
                bottomText={
                  phone && (
                    <p
                      className={`font-display absolute inset-x-0 bottom-[6svh] text-center text-[11px] font-normal uppercase tracking-[0.3em] opacity-80 ${cream}`}
                    >
                      Tap to open
                    </p>
                  )
                }
              />
            </div>
          </button>
        </div>

        {!phone && (
          <p
            className={`font-display absolute inset-x-0 text-center text-sm font-normal uppercase tracking-[0.28em] text-[#1f2a22]/80 transition-opacity duration-500 ${stage === "sealed" ? "opacity-100" : "opacity-0"}`}
            style={{ top: envY + he / 2 + 36 }}
          >
            Tap the envelope to open
          </p>
        )}

        <div
          className={`absolute inset-x-0 flex flex-col items-center gap-4 px-6 transition-[opacity,transform] duration-400 ${stage === "card" ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"}`}
          style={{ top: cardY + hc / 2 + 22 }}
        >
          {/* A grid so both buttons take the wider one's width. */}
          <div className="grid gap-3">
            <button
              type="button"
              onClick={() => setStage("form")}
              tabIndex={stage === "card" ? 0 : -1}
              className="font-display inline-flex min-h-12 items-center justify-center bg-[#1f2a22] px-10 text-xs font-normal uppercase tracking-[0.18em] text-[#efe9d6] shadow-[0_10px_30px_-12px_rgb(0_0_0/0.5)] btn-solid"
            >
              Send us your address
            </button>
            <Link
              href="/"
              tabIndex={stage === "card" ? 0 : -1}
              className="font-display inline-flex min-h-12 items-center justify-center border border-[#1f2a22]/50 px-10 text-xs font-normal uppercase tracking-[0.18em] text-[#1f2a22] btn-outline"
            >
              Visit our website
            </Link>
          </div>
        </div>
      </div>

      {/* Address form, then the thank you. */}
      {/* Centered on the screen both ways. Auto margins rather than
          align-items, so anything taller than the screen scrolls from its
          top instead of being cut off above it. */}
      {inPanel && (
        <div className="flex min-h-svh flex-col px-4 py-8 sm:px-5">
          <div
            ref={panelRef}
            tabIndex={-1}
            className={`relative m-auto w-full ${stage === "form" ? "max-w-2xl" : "max-w-xl"} outline-none`}
          >
            {stage === "form" ? (
              <div
                className={`transition-[opacity,transform] ease-[cubic-bezier(.4,0,.2,1)] motion-reduce:transition-none motion-safe:animate-[std-rise_600ms_cubic-bezier(.2,.7,.2,1)] ${leaving ? "pointer-events-none -translate-y-3 scale-[.98] opacity-0" : ""}`}
                style={{ transitionDuration: `${FORM_EXIT_MS}ms` }}
              >
                {enabled ? (
                  <AddressForm onSaved={onSaved} />
                ) : (
                  <p className="font-display rounded-sm bg-white px-8 py-12 text-center text-base text-[#1c2118]">
                    We are not quite ready for addresses. Please check back
                    soon.
                  </p>
                )}
                <p className="mt-8 text-center">
                  <Link
                    href="/"
                    className="font-display inline-flex min-h-11 items-center border-b border-[#1f2a22]/40 text-xs font-normal uppercase tracking-[0.2em] text-[#1f2a22] transition-[opacity,border-color] hover:border-[#1f2a22] hover:opacity-70"
                  >
                    Visit our website
                  </Link>
                </p>
              </div>
            ) : (
              <StdThankYou first={first} thanks={thanks} />
            )}
          </div>
        </div>
      )}
    </>
  );
}
