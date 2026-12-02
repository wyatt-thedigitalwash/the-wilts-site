import { RSVP_OPEN, SITE } from "@/lib/constants";

/** The opener shared by the lookup page and each household's page. */
export default function RsvpHeading({ greeting }: { greeting?: string }) {
  return (
    <div className="mx-auto max-w-xl text-center">
      <span aria-hidden className="font-script block text-4xl opacity-85 sm:text-5xl">Will you</span>
      <h1 className="font-display -mr-[0.22em] mt-1 text-3xl font-light uppercase tracking-[0.22em] sm:text-4xl">
        <span className="sr-only">Will you </span>Join Us
      </h1>
      {/* No deadline while RSVPs are closed: it would ask for something guests cannot do yet. */}
      {RSVP_OPEN && (
        <p className="font-display mx-auto mt-6 max-w-md text-sm font-normal leading-relaxed opacity-85 sm:text-base">
          {greeting ? `${greeting} ` : ""}Please respond by {SITE.rsvpDeadline}.
        </p>
      )}
    </div>
  );
}
