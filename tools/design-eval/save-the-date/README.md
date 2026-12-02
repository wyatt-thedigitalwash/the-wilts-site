# Save the date harnesses

Two harnesses: `envelope_eval.py` for how the envelope looks against the
couple's reference, and `flow.mjs` for how easy the whole flow is.

## Envelope look (`envelope_eval.py`)

The reference (`reference/mobile-closed.png`, gitignored) is an oxblood felt
envelope with an X of folds and a wax seal. The harness scores a phone
screenshot of our closed envelope against it on everything except color,
which must land on the site's Forest swatch (#1F2A22) instead:

```sh
python tools/design-eval/save-the-date/envelope_eval.py score shot.png
python tools/design-eval/save-the-date/envelope_eval.py board shot.png board.png
```

Parts: lightness, chroma and hue (against Forest), tone spread, paper grain,
the light step between each flap, seal position and size, fold angles, and a
coarse light-and-shadow layout correlation.

| Round | Score | Change |
|---|---|---|
| 1 | 60.3 | First build: mottled texture, seal too small, flap tones flat |
| 2 | 69.7 | Harness aimed at the exact Forest swatch; finer paper grain; lit fold edges |
| 3 | 74.6 | Flap tones solved for the reference's light steps; seal 0.16 of width |
| 4-6 | 74.8 | Deeper fold shadows; W raised in relief on the seal |

Where it stops: lightness (Forest is darker than the reference's red), and
layout, since ours carries "You've got mail" and "Tap to open" on the flaps
and the reference has no type. Both are deliberate.

## Flow (`flow.mjs`)

Drives `/save-the-date` end to end in Chrome and scores how easy it is to open
the envelope and send an address. Run it against the dev server after any
change to the flow:

```sh
npm i -D playwright        # once, in a scratch folder if you prefer
node tools/design-eval/save-the-date/flow.mjs http://localhost:3003 out/std
```

It writes `scorecard.json`, a screenshot of every stage per device, and a
filmstrip of the opening (`*-film-*.png`) to judge the motion by eye. Real
addresses are never touched: it submits a "Harness Tester" guest into the
local store, so clear `.data/save-the-date.json` afterward.

## What it checks, per device (390x844, 375x667, 360x640, 1440x900)

| Check | Bar |
|---|---|
| Taps from landing to thank you | 3 or fewer (open, continue, send) |
| Tap to "Send us your address" ready | under 3 seconds |
| Envelope, hint, card and next button on screen | no scrolling on any phone |
| White text over the photo | 3:1 for the large script, 4.5:1 for small caps, measured against the lightest 5% of the photo behind each line with the shadow removed |
| Tap targets | 44px tall or more on every screen |
| Empty submit | says what is missing and focuses that field |
| Bad ZIP | caught, and nothing already typed is lost |
| Thank you | greets by first name, links to maps, both hotels, both registries |
| Site header and footer | hidden; no sideways scroll; no console errors |

Plus one run with reduced motion (the card appears without the animation) and
one keyboard-only run (Tab and Enter get through), and a check that every run
saved an address.

## Round history (2026-12-01)

| Round | Result | What it found |
|---|---|---|
| 1 | 68/89 | White type unreadable on the bright blurred photo (1.2 to 2.7:1). Any failed submit wiped every field (React resets forms after an action), so no address ever saved. |
| 2 | 79/89 | Fields kept on error; photo dimmed. "Visit our wedding site" link only 21px tall. A harness bug measured the text against itself. |
| 3 | 87/89 | Harness fixed. Small eyebrow still 4.1:1 on short phones. |
| 4 | 88/89 | By eye: a paper texture layer spanning the envelope was washing out the card as it rose. Fixed. Desktop opening 3.2s. |
| 5 | 89/89 | Sequence tightened to about 2 seconds. |
| v4 | 97/97 | No background transition: the envelope's inside is open to the page, so the card is already on the final background when the flaps leave. Desktop liners dissolve instead of the envelope dropping. |
| v3 | 97/97 | Opening rebuilt: phone flaps flung off screen, desktop unfolds flat then drops (the drop read as a wipe and was removed in v4). |
| v2 | 97/97 | Forest felt envelope (full screen on phones, landscape on desktop), cracking seal, new card. Added checks: envelope fills the phone screen, desktop envelope is landscape and under 80% wide, nothing of the envelope left behind the card. |

## Judging the motion

`flow.mjs` times the opening but cannot see how it moves. For that, film it
slowed 4x (Chrome's animation playback rate plus scaled timers) and read the
frames as a contact sheet. Two problems were only caught this way:

- Fading a turned flap as a whole makes the browser flatten it: the liners
  flipped back to dark felt, or vanished in one frame. Fix: only flat faces
  ever fade (the liner face itself), never the turned flap.
- A pure hinge turn on a phone made each flap go edge-on and blink away.
  Fix: phone flaps lift 50 degrees while sliding past their edge.
