import { placeOf, sharedAddresses, type SavedAddress } from "@/lib/dashboard/data";

import { Empty, Stat, TAG, formatSent } from "./ui";

/**
 * Every address sent from the save the date, newest first. Server rendered;
 * search is a plain GET form, so it works without any script.
 *
 * Two flags help with the invitation list:
 * - "Sent again": the same name sent a newer address. The export uses the
 *   newest one only.
 * - "Shared address": two different names at one street and ZIP, so the
 *   couple can decide whether that is one invitation or two.
 */
export default function AddressList({ rows, query }: { rows: SavedAddress[]; query: string }) {
  const current = rows.filter((r) => !r.superseded);
  const shared = sharedAddresses(rows);
  const states = new Set(current.map((r) => r.state)).size;
  const notes = current.filter((r) => r.note).length;

  const q = query.trim().toLowerCase();
  const shown = q
    ? rows.filter((r) => [r.first, r.last, r.street, r.city, r.state, r.zip, r.note ?? ""].join(" ").toLowerCase().includes(q))
    : rows;

  return (
    <section aria-labelledby="addresses-heading">
      <h2 id="addresses-heading" className="sr-only">Save the date addresses</h2>
      <dl className="grid grid-cols-3 gap-3 sm:max-w-xl">
        <Stat label="Addresses" value={current.length} />
        <Stat label="States" value={states} />
        <Stat label="Notes" value={notes} />
      </dl>

      <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <form role="search" className="flex w-full max-w-md items-end gap-3">
          <label className="flex-1">
            <span className="font-display block text-[11px] font-normal uppercase tracking-[0.16em] opacity-70">Search</span>
            <input
              name="q"
              defaultValue={query}
              placeholder="Name, city, ZIP"
              className="font-display mt-1 w-full border-b border-current/35 bg-transparent py-2 text-base font-normal outline-none transition-colors placeholder:text-current/35 focus:border-current"
            />
          </label>
          <button type="submit" className="font-display btn-outline min-h-11 border border-current/40 px-5 text-[11px] font-normal uppercase tracking-[0.16em]">
            Search
          </button>
        </form>
        <a
          href="/dashboard/export"
          download
          className="font-display btn-solid inline-flex min-h-11 items-center justify-center bg-[var(--c-dark)] px-6 text-[11px] font-normal uppercase tracking-[0.16em] text-[#ede8e0]"
        >
          Download CSV
        </a>
      </div>

      {q && (
        <p className="font-display mt-4 text-sm font-normal opacity-70">
          {shown.length} {shown.length === 1 ? "match" : "matches"} for &ldquo;{query}&rdquo;.{" "}
          <a href="/dashboard" className="border-b border-current/40 transition-opacity hover:opacity-70">Clear</a>
        </p>
      )}

      {rows.length === 0 ? (
        <Empty title="No addresses yet" body="When guests open the save the date and send their address, they show up here, newest first." />
      ) : shown.length === 0 ? (
        <Empty title="No matches" body="Try a last name, a city, or a ZIP code." />
      ) : (
        <ul className="mt-6 divide-y divide-[#1c2118]/10 border-y border-[#1c2118]/10 bg-white">
          {shown.map((r) => (
            <li key={r.id} className={`grid gap-x-6 gap-y-1 px-4 py-4 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_minmax(0,1fr)_auto] sm:px-5 ${r.superseded ? "opacity-55" : ""}`}>
              <div>
                <p className="font-display text-base font-normal">
                  {r.first} {r.last}
                </p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {r.superseded && <span className={TAG}>Sent again later</span>}
                  {!r.superseded && shared.has(placeOf(r)) && <span className={TAG}>Shared address</span>}
                </div>
              </div>
              <address className="font-display text-sm font-normal not-italic leading-relaxed opacity-85">
                {r.street}
                {r.line2 ? `, ${r.line2}` : ""}
                <br />
                {r.city}, {r.state} {r.zip}
              </address>
              <p className="font-display text-sm font-normal leading-relaxed opacity-80">{r.note ?? <span className="opacity-40">No note</span>}</p>
              <p className="font-display text-xs font-normal opacity-55 sm:text-right">{formatSent(r.createdAt)}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
