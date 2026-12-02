import type { Metadata } from "next";

import Hero from "@/components/Hero";
import Essentials from "@/components/sections/Essentials";
import Faq from "@/components/sections/Faq";
import Opening from "@/components/sections/Opening";
import Registry from "@/components/sections/Registry";
import RsvpCta from "@/components/sections/RsvpCta";
import Schedule from "@/components/sections/Schedule";
import Travel from "@/components/sections/Travel";
import { pageMeta } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";
import { FAQS } from "@/lib/constants";

export const metadata: Metadata = pageMeta({
  title: "Olivia and Tucker's Wedding | The Wilts, Galloway, Ohio",
  description:
    "Olivia and Tucker are getting married on Friday, October 1st, 2027 at The Darby House in Galloway, Ohio. The schedule, travel, hotels, registry and RSVP.",
  path: "/",
});

/** The Common Questions section, for search engines. */
const FAQ_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQS.map((f) => ({
    "@type": "Question",
    name: f.question,
    acceptedAnswer: { "@type": "Answer", text: f.answer },
  })),
};

/**
 * One page. Section order is free: each section declares its own surface, so
 * these can be reordered without anything else needing to change. Adjacent
 * sections sharing a surface collapse the gap between them, which is handled by
 * the spacing rule in globals.css.
 */
export default function Home() {
  return (
    <main data-wash className="flex flex-1 flex-col">
      <JsonLd data={FAQ_SCHEMA} />
      <Hero />
      <Opening />
      <Essentials />
      <Schedule />
      {/* The wedding party has its own page, /wedding-party. The registry
          has one too (/registry), and a short version sits here so guests
          find it without leaving. */}
      <Travel />
      <Registry />
      <Faq />
      <RsvpCta />
    </main>
  );
}
