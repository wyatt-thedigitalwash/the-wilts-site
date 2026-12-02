const MASK = "url(/images/wilts-crest-v2-mono.svg) center / contain no-repeat";

/**
 * The couple's crest in one color. It is drawn as a CSS mask over the
 * background color, so it takes whatever ink it sits on: pass `bg-current` to
 * match the surrounding text, or a fixed color class such as `bg-white`.
 *
 * Decorative by default. Pass `label` when the crest stands in for text.
 */
export default function Crest({
  className = "",
  label,
}: {
  className?: string;
  label?: string;
}) {
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`block ${className}`}
      style={{ mask: MASK, WebkitMask: MASK }}
    />
  );
}
