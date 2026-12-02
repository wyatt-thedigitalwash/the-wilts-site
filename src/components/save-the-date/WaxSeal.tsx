import { useId } from "react";

/**
 * The couple's wax seal: thyme green wax poured in an uneven round, a pressed
 * disc with a beaded border, and the script W from their crest debossed in
 * the middle. Drawn in SVG so it is crisp at any size and needs no image.
 *
 * Light comes from the top left: the wax has a soft sheen there, and the
 * pressed W and ring catch a highlight on their lower right edges, the way a
 * real impression reads.
 */

/** Uneven outline of poured wax, the same every render. */
const BLOB = (() => {
  const pts: string[] = [];
  for (let i = 0; i < 180; i++) {
    const t = (i / 180) * Math.PI * 2;
    const r =
      52 *
      (1 + 0.035 * Math.sin(5 * t + 1.3) + 0.025 * Math.sin(9 * t + 0.4) + 0.018 * Math.sin(14 * t + 2.1));
    pts.push(`${(r * Math.cos(t)).toFixed(2)},${(r * Math.sin(t)).toFixed(2)}`);
  }
  return `M${pts.join("L")}Z`;
})();

/** Wax colors, light to dark, plus the pressed disc and the W's two tones. */
const PALETTES = {
  thyme: { wax: ["#75805a", "#4d563a", "#2d3322"], disc: ["#525b3e", "#3b4330"], w: ["#20261a", "#5c6646"], edge: "#232818" },
  // Forest, tone on tone with the forest envelope, a touch glossier.
  forest: { wax: ["#466050", "#2a3b30", "#121b16"], disc: ["#2d3f33", "#1d2b22"], w: ["#09110c", "#3a5142"], edge: "#0b120e" },
} as const;

/** A jagged crack down the middle; each half of the seal is clipped to one side. */
const CRACK = "M3 -64 L-1 -44 L5 -27 L-3 -9 L4 6 L-2 22 L5 40 L0 64";
const HALF = {
  left: `M-64 -64 L3 -64 L-1 -44 L5 -27 L-3 -9 L4 6 L-2 22 L5 40 L0 64 L-64 64 Z`,
  right: `M64 -64 L3 -64 L-1 -44 L5 -27 L-3 -9 L4 6 L-2 22 L5 40 L0 64 L64 64 Z`,
};

export default function WaxSeal({
  className = "",
  palette = "thyme",
  half,
  cracked = false,
}: {
  className?: string;
  palette?: keyof typeof PALETTES;
  /** Draw only one side of the seal, so it can break along the crack. */
  half?: "left" | "right";
  /** Show the broken edge (only once it has actually cracked). */
  cracked?: boolean;
}) {
  const id = useId().replace(/:/g, "");
  const u = (name: string) => `url(#${name}-${id})`;
  const c = PALETTES[palette];

  return (
    <svg viewBox="-62 -62 124 124" className={className} aria-hidden>
      <defs>
        <radialGradient id={`wax-${id}`} cx="35%" cy="30%" r="80%">
          <stop offset="0" stopColor={c.wax[0]} />
          <stop offset="0.45" stopColor={c.wax[1]} />
          <stop offset="1" stopColor={c.wax[2]} />
        </radialGradient>
        <radialGradient id={`disc-${id}`} cx="60%" cy="65%" r="75%">
          <stop offset="0" stopColor={c.disc[0]} />
          <stop offset="1" stopColor={c.disc[1]} />
        </radialGradient>
        <linearGradient id={`rim-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="rgb(240 238 215 / 0.38)" />
          <stop offset="0.5" stopColor="rgb(240 238 215 / 0.05)" />
          <stop offset="1" stopColor="rgb(0 0 0 / 0.35)" />
        </linearGradient>
        <filter id={`soft-${id}`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="2" />
        </filter>
        {half && (
          <clipPath id={`half-${id}`}>
            <path d={HALF[half]} />
          </clipPath>
        )}
        <clipPath id={`blob-${id}`}>
          <path d={BLOB} />
        </clipPath>
        <mask id={`w-${id}`} style={{ maskType: "alpha" }}>
          <image href="/images/monogram-w.svg" x="-27" y="-21.5" width="54" height="43" />
        </mask>
      </defs>

      <g clipPath={half ? u("half") : undefined}>
      {/* Shadow on the paper: a tight contact shadow and a softer cast one. */}
      <path d={BLOB} transform="translate(2.5 4)" fill="rgb(0 0 0 / 0.45)" filter={u("soft")} />
      <path d={BLOB} transform="translate(0.6 1.2)" fill="rgb(0 0 0 / 0.5)" />
      {/* The wax. */}
      <path d={BLOB} fill={u("wax")} />
      {/* Rounded rim: lit along the top left, in shadow at the bottom right. */}
      <path d={BLOB} fill="none" stroke={u("rim")} strokeWidth="3.5" opacity="0.9" />

      {/* Pressed disc: dark upper left inner edge, light lower right. */}
      <circle r="40" fill={u("disc")} />
      <circle r="40" fill="none" stroke={c.edge} strokeWidth="2" transform="translate(-0.8 -0.8)" opacity="0.7" />
      <circle r="40" fill="none" stroke="rgb(240 238 215 / 0.32)" strokeWidth="1.2" transform="translate(0.9 0.9)" />

      {/* Beaded border inside the disc. */}
      <circle r="34.5" fill="none" stroke="rgb(240 238 215 / 0.28)" strokeWidth="1.6" strokeLinecap="round" strokeDasharray="0.01 3.6" transform="translate(0.5 0.5)" />
      <circle r="34.5" fill="none" stroke={c.edge} strokeWidth="1.6" strokeLinecap="round" strokeDasharray="0.01 3.6" />

      {/* The W, raised from the same wax: shadow on its lower right edges,
          light on its upper left, the body a shade lighter than the disc. */}
      <g mask={u("w")} transform="translate(1 1.1)" opacity="0.85">
        <rect x="-30" y="-25" width="60" height="50" fill={c.w[0]} />
      </g>
      <g mask={u("w")} transform="translate(-0.6 -0.6)" opacity="0.4">
        <rect x="-30" y="-25" width="60" height="50" fill="#f0eed7" />
      </g>
      <g mask={u("w")}>
        <rect x="-30" y="-25" width="60" height="50" fill={c.w[1]} />
      </g>

      {/* Sheen where the light hits the rounded wax. */}
      <ellipse cx="-20" cy="-26" rx="17" ry="8" transform="rotate(-32 -20 -26)" fill="#fff" opacity="0.16" filter={u("soft")} />
      </g>
      {/* The broken face of the crack catches a little light. */}
      {half && cracked && (
        <g clipPath={u("blob")}>
          <path d={CRACK} fill="none" stroke="rgb(255 255 240 / 0.22)" strokeWidth="1" transform={`translate(${half === "left" ? -0.6 : 0.6} 0)`} />
        </g>
      )}
    </svg>
  );
}
