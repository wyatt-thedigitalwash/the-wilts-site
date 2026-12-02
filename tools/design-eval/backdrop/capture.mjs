// Screenshot a section of the running site at the reference's scale (3x), in
// two passes: as rendered, and with all text hidden so the harness can measure
// what sits behind the text.
//
//   node capture.mjs <url> <selector> <out-prefix> [width=390] [variant]
//
// [variant] previews a Backdrop variant (wash, margins, frame, band) on the
// section without changing any code, the same markup Section renders.
//
// Writes <out-prefix>.png, <out-prefix>-bg.png and <out-prefix>-text.json (the
// boxes and colors of every text element, in screenshot pixels).
import { chromium } from "playwright";

const [url, selector, out, width = "390", variant] = process.argv.slice(2);
if (!url || !selector || !out) {
  console.error("usage: node capture.mjs <url> <selector> <out-prefix> [width]");
  process.exit(1);
}

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: Number(width), height: 900 }, deviceScaleFactor: 3 });
// "load", not "networkidle": the dev server keeps a socket open forever.
await page.goto(url, { waitUntil: "load" });
await page.waitForTimeout(1200);
// Hide the fixed header and the dev-server badge so neither lands in a shot.
await page.addStyleTag({ content: "header,nextjs-portal{display:none!important}" });
const el = page.locator(selector).first();
if (variant) {
  await el.evaluate((sec, v) => {
    sec.dataset.backdrop = v;
    sec.classList.add("relative", "isolate");
    for (const cls of ["backdrop-linen", `backdrop-ink backdrop-${v}`]) {
      const d = document.createElement("div");
      d.className = cls;
      d.setAttribute("aria-hidden", "");
      sec.prepend(d);
    }
  }, variant);
}
await el.scrollIntoViewIfNeeded();
await page.waitForTimeout(400);
await el.screenshot({ path: `${out}.png` });

const text = await el.evaluate((root) => {
  const r0 = root.getBoundingClientRect();
  const out = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.textContent.trim()) continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    const cs = getComputedStyle(n.parentElement);
    for (const r of range.getClientRects()) {
      // Text laid over a photo is judged against the photo, not the page
      // background, so mark it and let the gate skip it.
      const under = document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      const onImage = under.some((e) => e.tagName === "IMG" || e.tagName === "PICTURE" || e.tagName === "VIDEO");
      out.push({
        onImage,
        x: (r.left - r0.left) * 3, y: (r.top - r0.top) * 3, w: r.width * 3, h: r.height * 3,
        color: cs.color, size: parseFloat(cs.fontSize), weight: cs.fontWeight,
      });
    }
  }
  return out;
});
const fs = await import("node:fs");
fs.writeFileSync(`${out}-text.json`, JSON.stringify(text));

await el.evaluate((root) => {
  for (const n of root.querySelectorAll("*")) n.style.setProperty("color", "transparent", "important");
  for (const img of root.querySelectorAll("img, picture, svg")) img.style.setProperty("visibility", "hidden", "important");
});
await el.screenshot({ path: `${out}-bg.png` });
await browser.close();
