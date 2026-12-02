import Link from "next/link";

/** Shown while RSVP_OPEN is false. DRAFT copy. */
export default function RsvpClosedNote() {
  return (
    <div className="text-center">
      <p className="font-display text-base font-normal leading-relaxed opacity-85">
        RSVPs open with the formal invitations. For now, save the date and send
        us your mailing address so your invitation finds you.
      </p>
      <Link
        href="/save-the-date"
        className="font-display mt-8 inline-flex items-center justify-center bg-[var(--c-dark)] px-10 py-4 text-xs font-normal uppercase tracking-[0.16em] text-[#ede8e0] btn-solid"
      >
        Save the date
      </Link>
    </div>
  );
}
