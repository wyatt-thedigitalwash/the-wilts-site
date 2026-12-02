/**
 * Engraved botanical toile behind a section, in the site's sage ink on linen.
 *
 * The flowers are a seamless tile cut from public-domain engravings (credits
 * in tools/design-eval/backdrop/toile/CREDITS.md), drawn as a CSS mask over
 * --c-toile, so the ink color is a token rather than baked into the image.
 * Each variant adds a second mask that decides where the pattern shows, so
 * text can sit on clear cream while the pattern lives around it.
 *
 * Use it through Section's `backdrop` prop, which also makes the section the
 * positioning and stacking context. Styles live in globals.css (.backdrop-*).
 *
 *   wash     faint all over, clearing toward the middle where the text is
 *   margins  full strength in the side gutters, fading out before the column
 *   frame    full strength around the edges, clear center
 *   band     full strength edge to edge, for a strip with no text on it
 */
export type BackdropVariant = "wash" | "margins" | "frame" | "band";

export default function Backdrop({ variant }: { variant: BackdropVariant }) {
  return (
    <>
      <div aria-hidden className={`backdrop-ink backdrop-${variant}`} />
      {/* Linen over the ink too, the way the weave shows through printed
          lines on fabric. The section's own linen is switched off under a
          backdrop so the weave is not doubled. */}
      <div aria-hidden className="backdrop-linen" />
    </>
  );
}
