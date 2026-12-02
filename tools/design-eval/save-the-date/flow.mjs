// Save the date harness: drives the whole flow in Chrome and scores how easy
// it is to open the envelope and send an address.
//
//   node flow.mjs [base=http://localhost:3003] [out=./out]
//
// Writes out/scorecard.json, out/filmstrip-<device>.png frames and prints a
// pass/fail list. Every check is something a guest would feel: how many taps,
// how long the opening takes, whether anything needs scrolling, whether text
// is readable over the photo, what happens on a mistake, and whether keyboard
// and reduced-motion users get through too.
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const BASE = process.argv[2] ?? "http://localhost:3003";
const OUT = path.resolve(process.argv[3] ?? "out");
fs.mkdirSync(OUT, { recursive: true });

const DEVICES = [
  { name: "phone-390", viewport: { width: 390, height: 844 }, touch: true },
  { name: "phone-375se", viewport: { width: 375, height: 667 }, touch: true },
  { name: "phone-360", viewport: { width: 360, height: 640 }, touch: true },
  { name: "desktop", viewport: { width: 1440, height: 900 }, touch: false },
];
const GUEST = { first: "Harness", last: "Tester", street: "1 Test Lane", city: "Columbus", zip: "43215" };
const LIMITS = { openMs: 3000, taps: 3, target: 44, contrast: 4.5 };

const results = [];
const check = (device, name, pass, detail = "") => results.push({ device, name, pass, detail });

function lum([r, g, b]) {
  const f = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
const ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);

/** Contrast of a line of text against the worst 5% of the background behind it
    (the lightest pixels for light text, the darkest for dark text). */
async function textContrast(page, locator) {
  const el = locator.first();
  const box = await el.boundingBox();
  if (!box) return null;
  // Hide just this text (and its shadow), shoot what is behind it, restore.
  const fg = await el.evaluate((n) => getComputedStyle(n).color.match(/[\d.]+/g).slice(0, 3).map(Number));
  await el.evaluate((n) => { n.dataset.evalPrev = n.getAttribute("style") ?? ""; n.style.setProperty("color", "transparent", "important"); n.style.setProperty("text-shadow", "none", "important"); });
  await page.waitForTimeout(50);
  const buf = await page.screenshot({ clip: box });
  await el.evaluate((n) => n.setAttribute("style", n.dataset.evalPrev));
  // Decode the PNG in the page (no image libraries needed here).
  const lightText = lum(fg) > 0.4;
  const worst = await page.evaluate(async ([b64, light]) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = img.width; c.height = img.height;
    const ctx = c.getContext("2d");
    ctx.drawImage(img, 0, 0);
    const d = ctx.getImageData(0, 0, c.width, c.height).data;
    const px = [];
    for (let i = 0; i < d.length; i += 4) px.push([d[i], d[i + 1], d[i + 2]]);
    px.sort((a, b) => (b[0] + b[1] + b[2] - (a[0] + a[1] + a[2])) * (light ? 1 : -1));
    return px[Math.floor(px.length * 0.05)];
  }, [buf.toString("base64"), lightText]);
  return ratio(fg, worst);
}

async function inViewport(page, locator) {
  const b = await locator.boundingBox();
  const v = page.viewportSize();
  return b && b.x >= 0 && b.y >= 0 && b.x + b.width <= v.width && b.y + b.height <= v.height;
}

async function smallTargets(page) {
  return page.evaluate((min) =>
    [...document.querySelectorAll("button, a, input, select, textarea")]
      .filter((el) => el.offsetParent && getComputedStyle(el).opacity !== "0" && !el.closest("[aria-hidden=true]"))
      .map((el) => ({ el: (el.textContent || el.getAttribute("aria-label") || el.name || el.tagName).trim().slice(0, 30), h: el.getBoundingClientRect().height }))
      .filter((t) => t.h < min && t.h > 0), LIMITS.target);
}

const browser = await chromium.launch({ channel: "chrome" });

for (const d of DEVICES) {
  const ctx = await browser.newContext({ viewport: d.viewport, hasTouch: d.touch, isMobile: d.touch, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  let taps = 0;
  // force: the envelope floats gently, and a finger does not wait for it to stop.
  const tap = async (loc) => {
    taps++;
    if (d.touch) await loc.tap({ force: true });
    else await loc.click({ force: true });
  };

  await page.goto(`${BASE}/save-the-date`, { waitUntil: "load" });
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  const envelope = page.getByRole("button", { name: /open the envelope/i });
  await envelope.waitFor();
  await page.waitForTimeout(600);

  check(d.name, "site header and footer hidden", !(await page.locator("body > header").isVisible()) && !(await page.locator("body > footer").isVisible()));
  check(d.name, "no sideways scroll", !(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)));
  check(d.name, "envelope fully on screen", await inViewport(page, envelope));
  check(d.name, "tap hint on screen", await inViewport(page, page.getByText(/tap (the envelope )?to open/i)));
  if (d.touch) {
    const box = await envelope.boundingBox();
    check(d.name, "envelope fills the phone screen", box.width >= d.viewport.width - 1 && box.height >= d.viewport.height - 1, `${Math.round(box.width)}x${Math.round(box.height)}`);
  } else {
    const box = await envelope.boundingBox();
    check(d.name, "desktop envelope is landscape and not full screen", box.width > box.height && box.width < d.viewport.width * 0.8, `${Math.round(box.width)}x${Math.round(box.height)}`);
  }
  // Worst case: the text color against the worst 5% of what is behind it.
  // Large script needs 3:1, small caps 4.5:1.
  for (const [label, text, need] of [["headline", /^Olivia & Tucker$/, 3], ["eyebrow", /got mail/i, 4.5], ["hint", /tap (the envelope )?to open/i, 4.5]]) {
    // Script headline only: the card inside the envelope also says the names.
    const cr = await textContrast(page, page.locator(label === "headline" ? "p.font-script" : "p", { hasText: text }));
    check(d.name, `${label} readable (>=${need}:1)`, cr >= need, cr?.toFixed(2));
  }
  await page.screenshot({ path: path.join(OUT, `${d.name}-0-sealed.png`) });

  // Open, filming as it goes.
  const t0 = Date.now();
  await tap(envelope);
  const cta = page.getByRole("button", { name: /send us your address/i });
  let frame = 0;
  const film = d.name === "phone-390" || d.name === "desktop";
  while (Date.now() - t0 < 3200) {
    if (film && frame < 24) await page.screenshot({ path: path.join(OUT, `${d.name}-film-${String(frame++).padStart(2, "0")}.png`) });
    const ready = await cta.evaluate((el) => getComputedStyle(el.parentElement).opacity === "1").catch(() => false);
    if (ready) break;
    await page.waitForTimeout(film ? 90 : 60);
  }
  const openMs = Date.now() - t0;
  check(d.name, `opens in under ${LIMITS.openMs}ms`, openMs < LIMITS.openMs, `${openMs}ms`);
  await page.waitForTimeout(300);
  check(d.name, "card fully on screen", await inViewport(page, page.locator("h1:has-text('Save the')").locator("xpath=ancestor::div[contains(@class,'@container')]")));
  check(d.name, "nothing left of the envelope behind the card", await page.evaluate(() => {
    const b = [...document.querySelectorAll("button")].find((x) => /open the envelope/i.test(x.getAttribute("aria-label") ?? ""));
    return getComputedStyle(b).boxShadow === "none";
  }));
  check(d.name, "next step button on screen, no scroll", await inViewport(page, cta));
  check(d.name, "focus moved to the card", await page.evaluate(() => document.activeElement?.tagName === "H1"));
  const small1 = await smallTargets(page);
  check(d.name, `tap targets >= ${LIMITS.target}px (card screen)`, small1.length === 0, JSON.stringify(small1));
  await page.screenshot({ path: path.join(OUT, `${d.name}-1-card.png`) });

  // Address form.
  await tap(cta);
  await page.getByLabel("First name").waitFor();
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(OUT, `${d.name}-2-form.png`), fullPage: true });
  const submit = page.getByRole("button", { name: /send my address/i });
  await submit.click();
  await page.waitForTimeout(900);
  const err = await page.locator("p[aria-live]").textContent();
  check(d.name, "empty submit explains what is missing", /first name/i.test(err ?? ""), err);
  check(d.name, "empty submit focuses the field", await page.evaluate(() => document.activeElement?.getAttribute("name") === "first"));
  await page.getByLabel("First name").fill(GUEST.first);
  await page.getByLabel("Last name").fill(GUEST.last);
  await page.getByLabel("Street address").fill(GUEST.street);
  await page.getByLabel("City").fill(GUEST.city);
  await page.getByLabel("ZIP code").fill("4321");
  await submit.click();
  await page.waitForTimeout(900);
  check(d.name, "bad ZIP is caught", /zip/i.test((await page.locator("p[aria-live]").textContent()) ?? ""));
  await page.getByLabel("ZIP code").fill(GUEST.zip);
  const small2 = await smallTargets(page);
  check(d.name, `tap targets >= ${LIMITS.target}px (form)`, small2.length === 0, JSON.stringify(small2));
  await tap(submit);
  await page.getByText(/thank you, harness/i).waitFor({ timeout: 8000 }).catch(() => {});
  check(d.name, "thank you greets by name", await page.getByText(/thank you, harness/i).isVisible());
  check(d.name, `done in ${LIMITS.taps} taps`, taps <= LIMITS.taps, `${taps} taps`);
  const links = await page.evaluate(() => [...document.querySelectorAll("a[href^='http']")].map((a) => a.href));
  check(d.name, "thank you links: maps, 2 hotels, 2 registries", ["maps.google", "marriott", "hilton", "crateandbarrel", "amazon"].every((k) => links.some((l) => l.includes(k))), links.length + " links");
  const small3 = await smallTargets(page);
  check(d.name, `tap targets >= ${LIMITS.target}px (thank you)`, small3.length === 0, JSON.stringify(small3));
  await page.screenshot({ path: path.join(OUT, `${d.name}-3-done.png`), fullPage: true });
  check(d.name, "no console errors", errors.length === 0, errors.join(" | ").slice(0, 300));
  await ctx.close();
}

// Reduced motion: the card should simply be there after the tap.
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/save-the-date`, { waitUntil: "load" });
  await page.getByRole("button", { name: /open the envelope/i }).click({ force: true });
  const t0 = Date.now();
  await page.getByRole("button", { name: /send us your address/i }).waitFor({ state: "visible" });
  await page.waitForFunction(() => [...document.querySelectorAll("button")].find((b) => /send us/i.test(b.textContent))?.parentElement && getComputedStyle([...document.querySelectorAll("button")].find((b) => /send us/i.test(b.textContent)).parentElement).opacity === "1");
  check("reduced-motion", "card appears without the animation", Date.now() - t0 < 900, `${Date.now() - t0}ms`);
  await ctx.close();
}

// Keyboard only.
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/save-the-date`, { waitUntil: "load" });
  await page.waitForTimeout(500);
  await page.keyboard.press("Tab");
  const onEnvelope = await page.evaluate(() => /open the envelope/i.test(document.activeElement?.getAttribute("aria-label") ?? ""));
  await page.keyboard.press("Enter");
  await page.waitForTimeout(2800);
  await page.keyboard.press("Tab");
  const onCta = await page.evaluate(() => /send us/i.test(document.activeElement?.textContent ?? ""));
  await page.keyboard.press("Enter");
  await page.waitForTimeout(700);
  await page.keyboard.press("Tab");
  const onField = await page.evaluate(() => document.activeElement?.getAttribute("name") === "first");
  check("keyboard", "Tab reaches the envelope first", onEnvelope);
  check("keyboard", "Enter opens it, Tab reaches the next step", onCta);
  check("keyboard", "the form is reachable", onField);
  await ctx.close();
}

await browser.close();

// The address must actually be stored: in Supabase when .env.local has its
// keys, else the local dev file. Supabase holds the couple's real list, so
// the harness deletes its own test rows once it has counted them.
const envFile = path.resolve(process.cwd(), ".env.local");
const env = fs.existsSync(envFile)
  ? Object.fromEntries(fs.readFileSync(envFile, "utf8").split("\n").filter((l) => /^[A-Z_]+=./.test(l)).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]))
  : {};
let saved = 0;
if (env.NEXT_PUBLIC_SUPABASE_URL && env.SUPABASE_SECRET_KEY) {
  const url = `${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/save_the_date_addresses?first_name=eq.${GUEST.first}&last_name=eq.${GUEST.last}`;
  const headers = { apikey: env.SUPABASE_SECRET_KEY, Authorization: `Bearer ${env.SUPABASE_SECRET_KEY}` };
  saved = (await (await fetch(`${url}&select=id`, { headers })).json()).length;
  await fetch(url, { method: "DELETE", headers });
} else {
  const store = path.resolve(process.cwd(), ".data/save-the-date.json");
  saved = fs.existsSync(store) ? JSON.parse(fs.readFileSync(store, "utf8")).filter((r) => r.first === GUEST.first).length : 0;
}
check("store", "addresses saved (one per device run)", saved >= DEVICES.length, `${saved} saved`);

const passed = results.filter((r) => r.pass).length;
fs.writeFileSync(path.join(OUT, "scorecard.json"), JSON.stringify({ passed, total: results.length, results }, null, 1));
for (const r of results) console.log(`${r.pass ? "PASS" : "FAIL"}  ${r.device.padEnd(14)} ${r.name}${r.detail ? `  (${r.detail})` : ""}`);
console.log(`\n${passed}/${results.length} checks passed`);
