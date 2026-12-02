import type { Metadata } from "next";

import SaveTheDate from "@/components/save-the-date/SaveTheDate";
import StdThanks from "@/components/save-the-date/StdThanks";
import { collectionEnabled } from "@/lib/save-the-date/store";

export const metadata: Metadata = {
  title: "Save the Date | Olivia and Tucker",
  description:
    "Olivia and Tucker are getting married October 1st, 2027 at The Darby House. Open your save the date and send us your address for the invitation.",
};

/**
 * The save the date, reached from the QR code on the printed card (/std
 * redirects here). Full screen with no site header or footer, on the site's
 * linen and toile. See SaveTheDate for the flow.
 */
export default function SaveTheDatePage() {
  return (
    <main data-immersive data-wash className="relative min-h-svh flex-1 overflow-x-clip">
      <SaveTheDate thanks={<StdThanks />} enabled={collectionEnabled()} />
    </main>
  );
}
