import type { CSSProperties, ReactNode } from "react";

import WaxSeal from "./WaxSeal";

/**
 * The back of a forest green envelope, seen flat: four folded flaps of felt
 * paper meeting under a wax seal, modeled on the couple's reference. On phones
 * it fills the screen; on desktop it is a landscape envelope on the page.
 *
 * Geometry: four long folds run corner to corner and cross above and below
 * the seal. The top and bottom flaps sit lowest, the right flap over them, and
 * the left flap on top, its tip reaching past the middle where the seal holds
 * it down. `top` is how far down the top flap reaches (a fraction of height).
 *
 * Opening (`step`), everything moving, nothing fading in or out mid-flight:
 *   1 the seal is pressed
 *   2 it cracks in two
 *   3 the flaps open, top layer first. Phone: each is flung outward, lifting
 *     toward the viewer as it slides off its edge of the screen. Desktop:
 *     each turns a full half turn on its hinge and lies flat beside the
 *     envelope, showing its cream toile liner.
 *   4 (the card comes forward; see SaveTheDate)
 *   5 what is left melts away: the inner shadow on a phone, the unfolded
 *     cream liners on desktop.
 *
 * There is no background change to transition. The inside of the envelope
 * is open to the page itself (the site's linen and toile), shaded only by a
 * soft inner shadow, so once the flaps are gone the card is already sitting
 * on the final background.
 *
 * Only flat faces ever fade. Fading a turned flap as a whole makes the
 * browser flatten it, which redraws or drops its faces in a single frame.
 *
 * Every transform keeps the same list of functions in every state, so the
 * browser animates each one (translate, then rotate) instead of guessing a
 * path between two matrices.
 */

/** Felt tones by flap, matched to the reference's flap-to-flap light steps. */
const TONE = { top: "#212c24", left: "#263129", right: "#202c23", bottom: "#1f2a22", inside: "#121c14" };

/**
 * Forest felt. The texture is pre-blended into the image (felt-forest.webp is
 * felt.webp overlaid on #212c24) rather than blended live: Safari drops CSS
 * blend modes inside 3D-transformed layers, which turned the envelope grey on
 * iPhones. Each flap's small tone step is a flat tint laid over the felt.
 */
const SHADE: Record<keyof typeof TONE, string> = {
  top: "transparent",
  left: "rgb(255 255 255 / 0.023)",
  right: "rgb(0 0 0 / 0.03)",
  bottom: "rgb(0 0 0 / 0.055)",
  inside: "rgb(0 0 0 / 0.45)",
};
const felt = (tone: keyof typeof TONE): CSSProperties => ({
  backgroundColor: TONE[tone],
  backgroundImage: `linear-gradient(${SHADE[tone]}, ${SHADE[tone]}), url(/images/paper/felt-forest.webp)`,
  backgroundSize: "100% 100%, 256px",
});

/** Hide a face when it turns away. Safari still wants the prefixed property. */
const FACE: CSSProperties = { backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" };

/** Opening: when each flap starts after step 3, and how long it turns. */
const STAGGER = { left: 0, right: 70, top: 140, bottom: 170 } as const;
const TURN_MS = 920;
/** The unfolded envelope dissolving into the page. */
const MELT = "opacity 700ms cubic-bezier(.4,0,.2,1)";

type Name = "left" | "right" | "top" | "bottom";

/** The envelope's cream liner, printed with the site's toile. */
function Liner() {
  return (
    <div className="absolute inset-0 bg-[#ece5d3]">
      <div
        className="absolute inset-0 bg-[#9da08a] opacity-70"
        style={{
          mask: "url(/images/backdrop/toile.webp) 0 0 / 300px repeat",
          WebkitMask: "url(/images/backdrop/toile.webp) 0 0 / 300px repeat",
        }}
      />
    </div>
  );
}

/** "12.5% 40%, ..." (a clip polygon) as "12.5,40 ..." (SVG points). */
const mirrorEdge = (poly: string) =>
  poly
    .split(",")
    .map((pt) => pt.trim().replace(/%/g, "").replace(/\s+/, ","))
    .join(" ");

export default function Envelope({
  step,
  width,
  height,
  top,
  sealSize,
  card,
  cardStyle,
  topText,
  bottomText,
  phone,
  instant = false,
}: {
  step: number;
  width: number;
  height: number;
  top: number;
  sealSize: number;
  card: ReactNode;
  cardStyle: CSSProperties;
  topText?: ReactNode;
  bottomText?: ReactNode;
  phone: boolean;
  /** Reduced motion: jump between states. */
  instant?: boolean;
}) {
  const tipX = 0.25 / top; // where the left and right flaps' edges meet
  const p = (x: number, y: number) => `${(x * 100).toFixed(2)}% ${(y * 100).toFixed(2)}%`;
  const q = (x: number, y: number) => `${(x * 100).toFixed(2)},${(y * 100).toFixed(2)}`;
  const open = step >= 3;
  const leaving = step >= 5;
  /** Desktop: the unfolded envelope dissolves once the card is forward. */
  const dissolve = leaving && !phone;
  // Phone flaps travel past their edge by half again their own depth, so the
  // lifted, slightly enlarged flap is fully off screen when it stops.
  const fling = { x: (tipX * width * 1.5 + 60), y: (top * height * 1.5 + 60) };

  const FLAPS: Record<
    Name,
    { poly: string; mirror: string; edge: string; origin: string; axis: "X" | "Y"; turn: number; z: number; extra?: ReactNode }
  > = {
    left: {
      poly: `${p(0, 0)}, ${p(0, 1)}, ${p(tipX, 0.5)}`,
      mirror: `${p(1, 0)}, ${p(1, 1)}, ${p(1 - tipX, 0.5)}`,
      edge: `${q(0, 0)} ${q(tipX, 0.5)} ${q(0, 1)}`,
      origin: "0 50%",
      axis: "Y",
      turn: -180,
      z: 4,
    },
    right: {
      poly: `${p(1, 0)}, ${p(1, 1)}, ${p(1 - tipX, 0.5)}`,
      mirror: `${p(0, 0)}, ${p(0, 1)}, ${p(tipX, 0.5)}`,
      edge: `${q(1, 0)} ${q(1 - tipX, 0.5)} ${q(1, 1)}`,
      origin: "100% 50%",
      axis: "Y",
      turn: 180,
      z: 3,
    },
    top: {
      poly: `${p(0, 0)}, ${p(1, 0)}, ${p(0.5, top)}`,
      mirror: `${p(0, 1)}, ${p(1, 1)}, ${p(0.5, 1 - top)}`,
      edge: `${q(0, 0)} ${q(0.5, top)} ${q(1, 0)}`,
      origin: "50% 0",
      axis: "X",
      turn: 180,
      z: 2,
      extra: topText,
    },
    bottom: {
      poly: `${p(0, 1)}, ${p(1, 1)}, ${p(0.5, 1 - top)}`,
      mirror: `${p(0, 0)}, ${p(1, 0)}, ${p(0.5, top)}`,
      edge: `${q(0, 1)} ${q(0.5, 1 - top)} ${q(1, 1)}`,
      origin: "50% 100%",
      axis: "X",
      turn: -180,
      z: 2,
      extra: bottomText,
    },
  };

  const motion = (name: Name) =>
    instant
      ? "none"
      : dissolve
        ? "none"
        : `transform ${TURN_MS}ms ${phone ? "cubic-bezier(.55,0,.3,1)" : "cubic-bezier(.45,0,.2,1)"} ${STAGGER[name]}ms`;
  const turnOf = (name: Name) => {
    const f = FLAPS[name];
    if (phone) {
      const away = { left: [-fling.x, 0], right: [fling.x, 0], top: [0, -fling.y], bottom: [0, fling.y] }[name];
      const tilt = (f.turn / 180) * 50; // lift toward the viewer, same direction as the full turn
      return `translate3d(${open ? away[0] : 0}px, ${open ? away[1] : 0}px, 0) rotate${f.axis}(${open ? tilt : 0}deg)`;
    }
    return `translate3d(0, 0px, 0) rotate${f.axis}(${open ? f.turn : 0}deg)`;
  };

  return (
    <div className="relative" style={{ width, height, perspective: Math.max(width, height) * 2.2 }}>
      {/* Inside of the envelope. Phone: open to the page, shaded by a soft
          inner shadow, so there is no floor to see once the flaps are gone.
          Desktop: lined in the same cream toile as the flaps, so the opened
          envelope reads as one lined piece; it dissolves with them. */}
      {phone ? (
        <div
          className="absolute inset-0 shadow-[inset_0_0_90px_rgb(20_28_22/0.35)]"
          style={{ opacity: step >= 4 ? 0 : 1, transition: instant ? "none" : MELT }}
        />
      ) : (
        <div className="absolute inset-0" style={{ opacity: leaving ? 0 : 1, transition: instant ? "none" : MELT }}>
          <Liner />
          <div className="absolute inset-0 shadow-[inset_0_0_40px_rgb(40_44_30/0.28)]" />
        </div>
      )}

      <div className="absolute left-1/2 top-1/2" style={cardStyle}>
        {card}
      </div>

      {(Object.keys(FLAPS) as Name[]).map((name) => {
        const f = FLAPS[name];
        return (
          <div
            key={name}
            className="absolute inset-0 [transform-style:preserve-3d] [will-change:transform]"
            style={{
              transform: turnOf(name),
              transformOrigin: f.origin,
              transition: motion(name),
              zIndex: f.z,
            }}
          >
            {/* Outside: felt, a lit fold edge, a shadow on what lies beneath. */}
            <div
              className="absolute inset-0"
              style={{
                ...FACE,
                filter: "drop-shadow(0 2px 1.5px rgb(0 0 0 / 0.7)) drop-shadow(0 8px 16px rgb(0 0 0 / 0.4))",
                visibility: dissolve ? "hidden" : "visible",
              }}
            >
              <div className="absolute inset-0" style={{ ...felt(name), clipPath: `polygon(${f.poly})` }}>
                <div className="absolute inset-0 bg-[linear-gradient(160deg,rgb(255_255_240/0.08),transparent_50%,rgb(0_0_0/0.2))]" />
                {f.extra}
              </div>
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" aria-hidden>
                <polyline points={f.edge} fill="none" stroke="rgb(240 236 214 / 0.3)" strokeWidth="1.3" vectorEffect="non-scaling-stroke" />
              </svg>
            </div>
            {/* Inside: the cream toile liner, seen as the flap turns over. */}
            {/* Only this flat face fades: fading the turned flap itself would
                make the browser flatten it and redraw the outside. */}
            <div
              className="absolute inset-0"
              style={{ ...FACE, transform: `rotate${f.axis}(180deg)`, opacity: dissolve ? 0 : 1, transition: instant ? "none" : MELT }}
            >
              <div className="absolute inset-0" style={{ clipPath: `polygon(${f.mirror})` }}>
                <Liner />
                <div className="absolute inset-0 bg-[linear-gradient(160deg,rgb(0_0_0/0.12),transparent_45%)]" />
              </div>
              {/* A fine edge, so the liner reads as paper against the cream page. */}
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" aria-hidden>
                <polygon points={mirrorEdge(f.mirror)} fill="none" stroke="rgb(120 124 100 / 0.55)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
              </svg>
            </div>
          </div>
        );
      })}

      {/* The seal, in two halves that turn with their flaps and vanish once
          they face away. */}
      {(["left", "right"] as const).map((half) => (
        <div
          key={half}
          className="pointer-events-none absolute inset-0 z-[5]"
          style={{
            ...FACE,
            transform: turnOf(half),
            transformOrigin: FLAPS[half].origin,
            transition: motion(half),
          }}
        >
          <div
            className="absolute left-1/2 top-1/2"
            style={{
              width: sealSize,
              height: sealSize,
              transform: `translate(-50%, -50%) scale(${step === 1 ? 0.95 : 1}) translateX(${step >= 2 ? (half === "left" ? -3 : 3) : 0}px) rotate(${step >= 2 ? (half === "left" ? -4 : 4) : 0}deg)`,
              transition: instant ? "none" : "transform 200ms ease-out",
            }}
          >
            <WaxSeal palette="forest" half={half} cracked={step >= 2} className="h-full w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}
