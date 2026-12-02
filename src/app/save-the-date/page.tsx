import type { Metadata } from "next";

import SaveTheDate from "@/components/save-the-date/SaveTheDate";
import StdThanks from "@/components/save-the-date/StdThanks";
import { collectionEnabled } from "@/lib/save-the-date/store";
import { breadcrumbs, pageMeta, SAVE_THE_DATE_IMAGE } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";

export const metadata: Metadata = pageMeta({
  title: "Save the Date | The Wilts, Galloway, Ohio",
  description:
    "Open your save the date from Olivia and Tucker, marrying Friday, October 1st, 2027 at The Darby House in Galloway, Ohio, and send us your mailing address.",
  path: "/save-the-date",
  image: SAVE_THE_DATE_IMAGE,
});

/**
 * The save the date, reached from the QR code on the printed card (/std
 * redirects here). Full screen with no site header or footer, on the site's
 * linen and toile. See SaveTheDate for the flow.
 */
export default function SaveTheDatePage() {
  return (
    <main data-immersive data-wash className="relative min-h-svh flex-1 overflow-x-clip">
      <JsonLd data={breadcrumbs("Save the Date", "/save-the-date")} />
      <SaveTheDate thanks={<StdThanks />} enabled={collectionEnabled()} />
    </main>
  );
}
