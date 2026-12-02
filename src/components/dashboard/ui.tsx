/** Small shared pieces for the couple's dashboard. */

export const TAG =
  "font-display inline-flex items-center border border-current/25 px-1.5 py-0.5 text-[10px] font-normal uppercase tracking-[0.14em] opacity-80";

export function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="border border-[#1c2118]/10 bg-white px-4 py-3">
      <dt className="font-display text-[10px] font-normal uppercase tracking-[0.18em] opacity-60">{label}</dt>
      <dd className="font-display mt-1 text-2xl font-light">{value}</dd>
    </div>
  );
}

export function Empty({ title, body }: { title: string; body: string }) {
  return (
    <div className="mt-6 border border-dashed border-[#1c2118]/20 bg-white/60 px-6 py-14 text-center">
      <p className="font-script text-3xl opacity-80">{title}</p>
      <p className="font-display mx-auto mt-2 max-w-md text-sm font-normal leading-relaxed opacity-70">{body}</p>
    </div>
  );
}

/** "Dec 2, 3:14 PM", in Ohio time. */
export const formatSent = (iso: string) =>
  new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/New_York",
  }).format(new Date(iso));
