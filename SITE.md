# The Wilts Website Reference

## Event Info
- Site Name: The Wilts
- Type: Wedding website
- Date: Friday, October 1st, 2027 (verified: Oct 1 2027 does fall on a Friday)
- Venue: The Darby House
- Address: 801 Darby Creek Dr, Galloway, OH 43119
- RSVP Deadline: September 1st, 2027
- Website URL: https://www.thewilts.com (thewilts.com 308s to www in Vercel; www is canonical)
- Contact for guest questions: TBD

## Positioning
A wedding site for a couple marrying at The Darby House on a Friday evening in
October. Ceremony and cocktail hour outdoors, dinner and dancing indoors. The
site's job is to be beautiful enough that guests want to look at it, and useful
enough that the couple stops answering the same five questions by text. It
carries a large photo library, so images lead and copy stays short.

## Brand Voice
Warm, plain, unfussy. Short sentences. First person plural, "we" and "our", as
the couple speaking to people who already know and love them. No wedding cliche
("tie the knot", "say I do"). No exclamation points. No em dashes anywhere in
user-facing copy, per CLAUDE.md.

## Visual Direction

### Concept
No overarching gimmick. The site is a warm, restrained, photo-led one-pager.

REJECTED: an earlier concept called "Five Till Eleven" bound the palette to the
time of day, descending from afternoon cream to night as you scrolled. It was
dropped because it needed explaining to land, and wedding guests checking a date
on their phone were never going to decode it. The photography also worked
against it: every supplied photo is flat midday light, so the surface claimed
sunset while the images stayed noon. Do not reintroduce it.

The site is ONE PAGE. Schedule, Travel, Wedding Party and FAQ are sections, not
routes. The content does not justify separate pages and a
one-pager suits guests on phones.

Section order is now FREE. Each section declares its own surface, so sections can
be reordered without anything else changing.

| #  | Section             | Surface |
|----|---------------------|---------|
| 1  | Hero                | photo   |
| 2  | Opening words       | light   |
| 3  | The essentials      | light   |
| 4  | Schedule            | light   |
| 5  | Wedding party       | light   |
| 6  | Travel              | light   |
| 7  | Registry (short)    | light   |
| 8  | FAQ                 | light   |
| 9  | RSVP call to action | dark    |
| 10 | Footer              | dark    |

Rules:
- Photographs are NEVER tinted or overlaid to match a surface. They stay true.
- Every surface must pass WCAG AA for body text and UI.
- Surfaces are flat. No gradients between sections.
- Full-bleed photo sections carry `data-photo` so the fixed header knows to go
  transparent with white type instead of painting a surface over the image.

### Reference points
- Kinfolk / Cereal magazine for the restraint and the generous photo sizing
- Golden hour film photography, warm highlights and deep green shadow
- Classic engraved invitation typography for the lockups

### Anti-patterns for this project
- Script fonts used for anything but the wordmark and rare accents
- Countdown timers with big ticking numbers
- Stock florals, watercolor washes, chalkboard textures
- Autoplaying music
- Parallax on every section
- Tinting photographs to match the palette

## Colors

Two surfaces plus an unused accent. Declared as CSS variables in `globals.css`
and selected per section with `data-bg`.

| Surface | Background | Ink       | Accent    |
|---------|------------|-----------|-----------|
| light   | `#F7F4EF`  | `#1C2118` | `#9A8556` |
| dark    | `#2B2F25`  | `#EDE8E0` | `#D9B778` |
| accent  | `#EBDCC8`  | `#3A2A1C` | `#8C6A38` |

`accent` is defined but not used by any section yet. Supporting: deep foliage
green `#2F3A2C`, pulled from the engagement photos, for rules and borders.

NOT contrast-audited yet. Do this before launch.

### Linen and toile (added 2026-12-01, at the client's request)
Cream surfaces are printed on linen: a fine weave tile
(`public/images/backdrop/linen.webp`) multiplied over `--c-paper`, which is set
so the result averages out to `--c-light`. Every `data-bg="light"` section gets
it from globals.css.

Sections can also carry an engraved botanical toile in sage (`--c-toile`,
`#aaac97`) through Section's `backdrop` prop: `wash`, `margins`, `frame` or
`band` (see `src/components/Backdrop.tsx`). The toile is an original seamless
tile composed from public-domain engravings (credits in
`tools/design-eval/backdrop/toile/CREDITS.md`), modeled on a reference
wallpaper the client supplied, which is measured but never copied. Engraved
botanicals are a deliberate exception to the "stock florals" anti-pattern
below: one ink, line work, no watercolor. Harness, rebuild steps and scores:
`tools/design-eval/backdrop/README.md`.

Placement, decided 2026-12-01: a continuous page wash (`<main data-wash>`) on
the home, Wedding Party and Registry pages. It is drawn once per page, not per
section, so the pattern runs unbroken across section joins; cream sections
turn transparent over it, while the hero photo and dark sections cover it.
Faint down the middle (14% on desktop, 24% on phones) and stronger toward the
sides. Every section passes the harness readability gate (WCAG contrast with
at least 1.7x headroom). The per-section variants stay available.

White cards (`WHITE_CARD` in `src/components/card.ts`: double hairline) hold
the registry stores, the RSVP forms and the home FAQ. Engraved sprays break
out of their corners (`src/components/CardSprays.tsx`, five pieces in
`public/images/sprays/`, cut from the same public-domain plates). Registry:
a rose top left of Crate and Barrel and leaves bottom right of Amazon only.
FAQ and RSVP: rose spray top left, rose bloom bottom right.

The Wedding Party program is the one formal card (`EngravedCard.tsx`):
notched-corner double frame (`public/images/frames/notched.svg` via
border-image) with the crest in a white medallion on the top edge.

### Section spacing rule
`globals.css` implements the rule from CLAUDE.md against these three surface
names. Consecutive sections sharing a surface collapse the second one's top
padding; differing surfaces both keep full padding so the transition breathes.

Sections 2 through 7 are all `light`, so the collapse fires between every one of
them. The single surface change on the home page is FAQ into RSVP, which is the
only boundary that keeps a full double gap.

## Typography
- Display Font: Jost (`font-display`, Google, variable weight)
- Script Font: Parisienne (`font-script`, Google, 400)
- Body Font: not chosen yet, currently falls back to Geist (`font-sans`)
- Sizing scale for hero, section headers, body: TBD

Fonts are registered in `src/lib/fonts.ts` and exposed as Tailwind theme vars in
`src/app/globals.css`. The client supplied Monopolix and Aurora Script in
`/public/fonts`; both were tried and rejected for the wordmark and nothing loads
them now. They are still on disk if the direction changes.

## Logo
Crest: the couple's own mark, a script "W" in a floral frame with two swallows.
Redrawn 2026-12-01 as clean vector line art from their higher resolution
stamp: `public/images/wilts-crest-v2.svg` (full color) and
`public/images/wilts-crest-v2-mono.svg` (one color). The W is traced to within
1.3% of the original; the frame is made exactly mirror symmetric. The site
uses the one-color file as a CSS mask (`src/components/Crest.tsx`) so it takes
the ink of whatever it sits on: centered in the desktop header with the nav
split two and two around it, on the left on phones (white over photos), and
in place of the script "The Wilts" at the top of the footer. Harness and
rebuild steps: `tools/design-eval/crest/README.md`. The first trace
(`wilts-crest.svg`, `wilts-crest-mono.svg`) is no longer used.

Wordmark: the hero renders a staggered lockup: "The" in
Parisienne hangs up and to the left, slightly rotated, overlapping "Wilts" in
Jost Light, uppercase and letterspaced. Modeled on a "White Wedding" style
script-over-caps lockup. See `src/components/Hero.tsx`.

## Routes

The site is a one-pager. Schedule, Travel, Wedding Party and FAQ are SECTIONS on
`/`, not pages. The content does not justify separate pages
(Schedule is four lines, Travel is currently nothing) and
a one-pager suits guests on phones. See Visual Direction.

- [x] `/` Home, nine sections built. All images are real.
- [x] `/rsvp` and `/rsvp/[token]` RSVP, built 2026-12-01 with SAMPLE households
      (`src/lib/rsvp/sample-guests.json`, made-up people) until the real guest
      list arrives. `/rsvp/[token]` is the texted link: greets the household,
      one form for everyone, plus one only if allowed, dietary per person,
      song and note, then a summary with "Change our reply" until Sept 1.
      `/rsvp` is the lost-link fallback: exact first (or nickname) and last
      name, rate limited, "Found you" beat, no autocomplete. Replies are
      append only. Storage: Supabase (see Integrations), else `.data/`
      locally; off in production without Supabase.
      DRAFT copy on the confirmation. Still to do: guest list import into
      `rsvp_parties`, Resend confirmation email.
- [x] `/wedding-party` Wedding party, its own page at the client's request.
      Set as a printed program: honor attendants in a row, then "Standing with
      Olivia" and "Standing with Tucker" columns, one photo, RSVP call to action.
- [x] `/registry` Two cards linking out to the Crate and Barrel and Amazon
      registries. See Registry below.
- [x] `/save-the-date` (and `/std`, a 307 redirect for the printed QR code)
      Full screen, no site header or footer. Redesigned 2026-12-01 from the
      couple's felt-envelope reference, in Forest green instead of red:
      phones get the back of the envelope edge to edge (four felt flaps in an
      X, "You've got mail from Olivia & Tucker" on the top flap, "Tap to
      open" on the bottom); desktop gets a landscape envelope on the linen and
      toile page. One tap: the forest wax seal (their W, `WaxSeal.tsx`) presses
      and cracks in two, each half riding out on its flap, the four flaps
      fold away, and the card settles (about 2 seconds, skipped for reduced
      motion). The card (`StdCard.tsx`): 5x7 cotton white, forest ink,
      engraved notched double frame, crest, script and spaced capitals. Then
      the address form (compact: names, street and apt, city, state and ZIP
      share rows, and the note grows from one line, so the whole card fits
      on one screen down to a 375x667 phone) and a thank you with the day, both hotels and both
      registries. Card is landscape on desktop (to match the envelope),
      portrait on phones, and both are one centered stack: crest, "Save the
      Date", OLIVIA & TUCKER, then the date and place as one small block of
      spaced caps (OCTOBER 1, 2027 / THE DARBY HOUSE, GALLOWAY, OHIO; three
      lines on phones), then "Formal invitation to follow" in script. The
      desktop envelope is lined in cream toile.
      Addresses: Supabase table `save_the_date_addresses`, else
      `.data/save-the-date.json` locally; off in production without
      Supabase. Harnesses: `tools/design-eval/save-the-date/` (look 74.8,
      flow 97/97). Form and thank you copy is DRAFT.
- [ ] `/admin` Private dashboard, behind real auth, not in nav.
- [ ] `/gallery` The Gallery section was REMOVED from the home page. Photos and
      alt text are kept as `GALLERY` in `src/lib/constants.ts`.

### Nav
Four items: Details (anchor on `/`), Wedding Party, Registry, RSVP.
- From 768px: split two and two around the centered crest. 768 to 1023px uses
  the short label "Party".
- Below 768px: crest on the left, a Menu button on the right. It opens a
  full-screen dark menu (`src/components/MobileMenu.tsx`, a native dialog) with
  the four links large and the date and venue at the bottom. Decided 2026-12-01
  after one-row and two-row phone layouts were tried: four labels plus the crest
  do not fit one phone row at a size that reads well.
- The bar is clear over the hero photo for the first 120px of scrolling, then
  fades to the surface beneath it. All states crossfade together.

The footer links to every home section as `/#id` so they work from any page.

Add a footer with anchor links to every section for anyone who wants to jump.

### Section detail

All images are real; no placeholders remain. `priority` is on the hero only and
everything below the fold lazy loads.

1. **Hero.** Built. Full-bleed photo, staggered wordmark, date and venue.
   1 image.
2. **Opening words.** Two or three sentences from the couple. Deliberately the
   quietest thing on the site, and it lands directly after a full-bleed photo.
   Pure type on cream, the rhythm change is the point. No images.
3. **The essentials.** For the guest who wants one fact and to leave. Date,
   venue, attire, time. Letterspaced caps labels over larger values. The venue
   value anchors to Travel. No images.
4. **Schedule.** The four blocks, 5:00 music through 7 to 11 dinner and dancing,
   each paired with an image. The light moves most here. 4 images.
5. **Wedding party.** Eleven people. DECIDED: there are no wedding party photos
   and none are coming, so this is set as a printed program, two columns with a
   hairline between them, names over roles. Names are in Jost, not Parisienne:
   eleven names in script would break the anti-pattern rule above and would read
   as decoration rather than a list someone needs to scan. No images.
6. **Travel.** Address, map link, and one line saying hotel blocks are coming.
   Thin for now, grows later without anyone noticing it was thin. 1 image.
7. **FAQ.** Five questions, client copy near verbatim. Quiet and typographic.
   No images.
8. **RSVP call to action.** The September 1st 2027 deadline stated plainly. A guest who has already responded gets a different
    section here, something like "You're going. See you October 1st," rather than
    being asked again. 1 image.
9. **Footer.** Anchor links to every section, venue, date, photographer credit.

## CTAs
- Primary: RSVP
- Secondary: View the schedule

## Content

### Schedule
- 5:00pm Music starts
- 5:30pm Ceremony
- 6:00pm to 7:00pm Cocktail hour
- 7:00pm to 11:00pm Dinner and dancing

### Wedding Party

Bridesmaids:
- Tracia Wellman, Mother of the Bride and Matron of Honor
- Kathleen McEwan, Maid of Honor
- Hallie Geesaman, Bridesmaid
- Erica Swartsell, Bridesmaid
- Shelby Packard, Bridesmaid

Groomsmen:
- Brayden Beachler, Best Man
- Ethan Copeland, Groomsman
- Wyatt Geesman, Groomsman
- Connor Gowanny, Groomsman
- Owen Baumann, Groomsman
- Henry Wellman, Groomsman

### FAQ
Copy supplied by client, use close to verbatim:
- Is there a dress code? Formal attire. Please refrain from white dresses.
- Are children invited? No, unless stated on your invitation.
- Can I bring a plus one? Only if included on your invitation. Limited capacity.
- Will the wedding be indoors? Ceremony and cocktail hour are outdoors, weather
  permitting. Dinner and dancing are indoors.
- Is there parking? Yes, plenty. Do not leave vehicles overnight.

### Registry
- Crate and Barrel: https://www.crateandbarrel.com/gift-registry/olivia-wellman-and-tucker-wilt/r7619171
- Amazon: https://www.amazon.com/wedding/guest-view/2RP0PS3JDYSGH (includes the
  $1,000 Honeymoon Fund)

Lives at `/registry` as two cards that link out to the stores (`REGISTRIES` in
`src/lib/constants.ts`). Decided 2026-12-01: the site keeps no item list of its
own. A merged, filterable list with "I bought this" claims was built and then
dropped, because Crate and Barrel blocks automated reads (Akamai bot
challenge), so purchases and newly added items could never sync from it. The
stores already track what has been bought, so linking out is always accurate
and needs no upkeep. The card blurbs are DRAFT copy.

### Travel
Hotel blocks (`HOTELS` in `src/lib/constants.ts`), shown on Travel and after
the save the date:
- Fairfield by Marriott Inn & Suites Columbus Hilliard, Hilliard, Ohio.
  "Wellman-Wilt Wedding" block, $189 a night (read from Marriott 2026-12-01).
- Hilton, "Wellman-Wilt Wedding" block. THE LINK RETURNED HILTON'S 404 PAGE
  on 2026-12-01 and the hotel name could not be read. Confirm with the couple.

RSVPs are CLOSED until the formal invitations (`RSVP_OPEN = false` in
constants): /rsvp explains and links to the save the date, the RSVP call to
action asks for an address instead, and the RSVP actions refuse requests.

## RSVP System

### Guest flow
1. Couple texts each household a link containing a unique party token.
2. Token resolves the household, so the page greets them by name on arrival.
3. Fallback for a lost link: enter first and last name. On match, a beat, then
   "Found you, Hallie." and their party appears.
4. They RSVP for everyone in their household in one pass, per person.
5. Optional: dietary notes, song request, note to the couple.
6. Confirmation on screen and by email via Resend. Editable until Sept 1, 2027.

### Data
- `parties` (households): token, display name, seat count, plus-one allowed
- `guests`: party, first name, last name, nicknames for matching, RSVP status,
  dietary notes
- `submissions`: full audit log, who submitted what and when, so nothing is
  silently overwritten and any bad entry can be reverted
- `song_requests`, `guestbook_notes` (notes need moderation before display)

Plus-ones and children are enforced by the data, not the honor system. If a party
has no plus one, the form does not render the slot.

### Security notes
- The token in the link is the credential. Name lookup is the fallback only.
- Rate limit name lookups so the guest list cannot be enumerated by guessing.
- Never put guest names in URL query strings.
- No autocomplete on the name field, it would leak the guest list.
- Admin dashboard behind real authentication, not a secret URL.

### Admin dashboard
Counts (attending, declined, pending), dietary list for the caterer, song request
playlist, who has not responded, CSV import and export.

## Content Status

### Text Content
- [x] Schedule: final
- [x] FAQ: final, client supplied
- [x] Wedding party list: supplied, spellings need confirming (see Blocking)
- [ ] Couple's first names: MISSING, blocking
- [ ] Home page copy: not written
- [ ] Travel copy: blocked on hotel blocks
- [ ] RSVP confirmation email: not written

### Visual Content
- [x] Hero images: HeroDesktop.jpeg, MobileHero.jpeg in /public/images
- [x] Gallery photos: supplied, but the Gallery section is no longer on the page
- [ ] Wedding party portraits: status unknown
- [ ] Venue photos of The Darby House: status unknown
- [ ] OG image: not made
- [ ] Photographer credit: unknown

### Integrations
- [x] Database: Supabase, org "The Wilts" (Free plan), project
      `the-wilts` (ref pykmxxljzptfjvgmoezw), region us-east-2 (Ohio).
      Schema in `supabase/migrations/0001_init.sql`: save_the_date_addresses,
      rsvp_parties, rsvp_replies, rsvp_lookups. RLS on, no policies, anon and
      authenticated revoked: only the server (secret key) touches data.
      Env (.env.local locally, Vercel env for production):
      NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
      SUPABASE_SECRET_KEY (server only), SUPABASE_DB_PASSWORD (not used by
      the app), DASHBOARD_USERS (comma separated usernames), CRON_SECRET, and later
      RESEND_API_KEY, RESEND_FROM, BACKUP_EMAIL.
      Free plan: the project pauses after about a week without traffic.
      The flow harness deletes its own "Harness Tester" rows.
- [x] Couple's dashboard `/dashboard` (noindex, robots disallowed): username
      and password (Supabase Auth email+password under the hood: each
      username maps to <name>@dashboard.thewilts.invalid, no email is ever
      sent). Sign ups off; only DASHBOARD_USERS (olivia, tucker, wyatt) get
      in, checked on every page, action and the CSV route. Password for all
      three is the date, per Wyatt (see .data/dashboard-logins.txt); the
      project's minimum password length was lowered to 8 for it. Phone and
      email codes were dropped (texting needs paid Twilio). Save the dates
      tab (search, "sent again" and "shared address" flags, CSV of the
      newest entry per person) and RSVPs tab.
- [x] Keep-alive: Vercel Cron (vercel.json, daily 14:00 UTC) calls
      `/api/keep-alive`, which runs one tiny read so the free Supabase
      project never sits idle long enough to pause. Needs CRON_SECRET in the
      Vercel env (the route answers 404 without it).
- [x] Outage handling: if Supabase is unreachable, the save the date and
      RSVP forms keep what the guest typed and say "We couldn't save that
      just now. Please try again in a few minutes." (about 7 seconds in
      testing, while the client retries); the RSVP page and the dashboard
      show a plain message instead of the error page. A copy of the
      submission is emailed via `lib/backup.ts` once RESEND_API_KEY,
      RESEND_FROM and BACKUP_EMAIL are set.
- [ ] Resend domain verified: no
- [ ] Google Analytics: N/A for now
- [ ] Admin auth: not chosen

### Blocking Items for Launch
- Couple's first names are unknown. Needed for copy, meta, and alt text.
- Guest list needed to build party and plus-one structure.
- Hero image alt text is generic. Add the couple's names once known
  (`ALT` in `src/components/Hero.tsx`).
- Opening words copy is DRAFT, written by me, not the couple.
  (`OPENING_WORDS` in `src/lib/constants.ts`.)
- `/rsvp` is a STUB page so the nav does not 404. Real flow is blocked on the
  guest list and a database choice.
- Hilton room block link is broken (404) and its hotel name is unknown.
- Palette has not been contrast-audited. Do this before launch.

### Spellings to confirm
- "Hallie Geesaman" vs "Wyatt Geesman" are spelled differently in the source
  list. Probably the same family, so one is likely a typo.
- "Connor Gowanny".
- Tracia Wellman is listed as both Mother of the Bride and Matron of Honor.
  Confirm that is intended and how she wants it shown.
- Source list labelled every groomsman "Groomsmen". Using singular "Groomsman"
  on the page.

### Nice-to-Have (Post-Launch)
- Song requests compiled into a shared playlist for the DJ
- Guestbook wall of notes from guests
- Returning visitors greeted by name with a "You're going" state in the nav

## Notes
Client is building this for two close friends. Photo library is large, so lean
heavily on images throughout and keep copy short.

## Interaction

Everything pressable shows it on hover (pointer devices only):
- Solid dark buttons: `btn-solid` (a lighter step, a 1px lift, a shadow).
- Outlined buttons: `btn-outline` (full hairline, a wash of the text color, a 1px lift).
- Text links and nav: fade to 70%, underlines go full strength.
- The sealed envelope on desktop lifts slightly (on an inner layer, so the hover never flickers).
- Every enabled button gets the pointer cursor (Tailwind v4 resets it to the arrow); disabled ones show not-allowed.

## Pre-launch audits

### 1. Branding assets (done 2026-12-02)
- `public/favicon.ico` (16, 32, 48): the script W from the crest, cream on
  Thyme, rounded. The full crest is unreadable at tab size.
- `public/apple-touch-icon.png` (180), `android-chrome-192x192.png`,
  `android-chrome-512x512.png`: the full crest, cream on Thyme, opaque.
- `public/og-image.png` (1200x630): cream linen and toile, crest, "Olivia &
  Tucker", date, venue and city. `public/og-save-the-date.png`: Thyme felt like
  the envelope, "Save the Date"; used by /save-the-date (the link guests text).
- `public/site.webmanifest`: theme `#2B2F25` (Thyme), background `#F7F4EF`.
- The default `src/app/favicon.ico` was removed so it cannot override these.
- Rendered in Chrome from the site's own fonts and artwork; render script kept
  in the session scratchpad, not the repo.

### 2. SEO (done 2026-12-02)
- `src/lib/seo.ts`: SITE_URL, pageMeta() (title, description, canonical,
  Open Graph, Twitter card, robots) and breadcrumbs(). Root layout sets
  metadataBase, icons, manifest, default OG and robots index/follow;
  themeColor is in the `viewport` export (Next 16 moved it there).
- Titles "[Page] | The Wilts, Galloway, Ohio"; descriptions 149 to 155 chars.
- Sitemap: /, /save-the-date, /registry, /rsvp, /wedding-party.
  Not listed: /dashboard (also disallowed in robots), /rsvp/[token], /std.
- JSON-LD: WebSite on every page, FAQPage on home (from FAQS),
  BreadcrumbList on inner pages. LocalBusiness and Service do not apply to a
  wedding. Event was left out on purpose: Google lists Event markup in its
  public event search, which would advertise a private wedding.
- Headings: one h1 per page, no skipped levels. The script kickers ("The",
  "Getting", "Will you"...) are aria-hidden and repeated as sr-only text inside
  the heading, so headings read in full ("Getting There") with no visual change.
- The site is indexable. If the couple would rather not be found by name in
  Google, flip robots to noindex in layout.tsx and robots.ts.

### 4. Security (done 2026-12-02)
- Headers (next.config.ts): nosniff, DENY, X-XSS-Protection, strict referrer,
  Permissions-Policy. Verified on responses.
- 404 and error pages restyled to the site (wash, crest, spaced caps).
- No secrets in client code; the only env read in src/app is CRON_SECRET in the
  keep-alive route. NEXT_PUBLIC_ values are the URL and publishable key only.
- Forms: server-side validation and length limits on all; honeypots on the
  save the date, RSVP lookup, RSVP reply and dashboard sign in. No form takes
  an email address. Rate limits are stored in Supabase, not in memory (memory
  does not hold across Vercel instances): save the date 10/hour, RSVP lookups
  12/hour, replies 20/hour per visitor; dashboard sign in locks a visitor out
  for 15 minutes after 10 misses (`dashboard_sign_in_failures`,
  migration 0002). The audit's 3 per 5 minutes was not used: a household
  sharing one wifi would trip it.
- Errors: logged server side with console.error; guests and API callers get
  generic messages and JSON, never stack traces.

## Readability and photos (2026-12-02)
- Type rule: Jost Light only at heading size (2xl and up: section titles, the
  schedule times, the hero wordmark). Everything smaller is Regular, never
  faded below 85% ink, and labels are 11px minimum (links 12px).
- Photos on cream sit in a cotton paper mat: `photo-mat` in globals.css
  (`PHOTO_MAT` in card.ts). White over the linen weave, a soft sage edge at
  38% and a soft shadow. Chosen over a crisp hairline, a deckled edge and a
  pressed line (rendered side by side). Used by the schedule, the venue photos
  and the ring photo behind the essentials. Phone schedule photos no longer
  bleed off the screen edge; they keep the left and right stagger inside it.
- Home page has a short Registry section (after Getting There): the same line
  as /registry and both stores as small white cards linking straight out.
- Where to stay (home, Getting There) is on a white card like the FAQ and
  registry, so the toile never sits behind the hotel details. Names in
  Jost Medium; town, block and price each on their own line.
