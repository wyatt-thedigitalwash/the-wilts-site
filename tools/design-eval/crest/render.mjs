// Renders SVGs to PNG with headless Chrome, and builds the visual board.
//   node render.mjs svg <in.svg> <out.png> <width> <height> [bg] [viewBox]
//   node render.mjs board <ref.png> <full.svg> <mono.svg> <out.png> [refViewBox]
// Playwright is resolved through require(), so NODE_PATH can point at any
// node_modules that has it (see README).
import { createRequire } from "module";
import fs from "fs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const [mode, ...args] = process.argv.slice(2);
const uri = (p) => `data:${p.endsWith(".svg") ? "image/svg+xml" : "image/png"};base64,${fs.readFileSync(p).toString("base64")}`;
const withViewBox = (svgPath, vb) => {
  let s = fs.readFileSync(svgPath, "utf8");
  if (vb) s = s.replace(/viewBox="[^"]*"/, `viewBox="${vb}"`);
  return `data:image/svg+xml;base64,${Buffer.from(s).toString("base64")}`;
};

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ deviceScaleFactor: 1 });

if (mode === "svg") {
  const [inp, out, w, h, bg = "#f5f3ec", vb] = args;
  await page.setViewportSize({ width: +w, height: +h });
  await page.setContent(`<body style="margin:0;background:${bg}"><img src="${withViewBox(inp, vb)}" style="display:block;width:${w}px;height:${h}px"></body>`);
  await page.waitForLoadState("load");
  await page.screenshot({ path: out });
} else if (mode === "board") {
  const [ref, full, mono, out, refVb] = args;
  const mask = (size, bg, ink, extra = "") =>
    `<div style="background:${bg};width:${size * 2.2}px;height:${size * 1.8}px;display:flex;align-items:center;justify-content:center;${extra}">
       <div style="width:${size}px;height:${size}px;background:${ink};-webkit-mask:url(${uri(mono)}) center/contain no-repeat"></div></div>`;
  const label = (t) => `<div style="font:600 15px system-ui;color:#333;margin:18px 0 8px">${t}</div>`;
  const crop = (src, x, y, w, h, scale) =>
    `<div style="width:${w * scale}px;height:${h * scale}px;overflow:hidden;background:#f5f3ec;position:relative">
       <img src="${src}" style="position:absolute;left:${-x * scale}px;top:${-y * scale}px;width:${1168 * scale}px;height:${1134 * scale}px"></div>`;
  const fullAligned = withViewBox(full, refVb || "0 0 1168 1134");
  const html = `<body style="margin:0;padding:24px;background:#dcd8d0;width:1700px">
    ${label("Reference (left) vs candidate (right), 800px")}
    <div style="display:flex;gap:24px"><img src="${uri(ref)}" style="width:800px;height:777px"><img src="${fullAligned}" style="width:800px;height:777px;background:#f5f3ec"></div>
    ${label("Detail at 2x: upper left vine, bottom center flower (reference above, candidate below)")}
    <div style="display:flex;gap:24px">${crop(uri(ref), 200, 150, 300, 260, 2)}${crop(uri(ref), 400, 830, 360, 200, 2)}</div>
    <div style="display:flex;gap:24px;margin-top:12px">${crop(fullAligned, 200, 150, 300, 260, 2)}${crop(fullAligned, 400, 830, 360, 200, 2)}</div>
    ${label("In use: footer 200px (cream on dark), header 64px (ink on cream, white on photo)")}
    <div style="display:flex;gap:24px;align-items:center">
      ${mask(200, "#15120e", "#ede8e0")}
      ${mask(64, "#f7f4ef", "#1c2118")}
      ${mask(64, "radial-gradient(circle at 30% 40%,#5d6e4f,#2f3a2c 70%)", "#ffffff", "")}
      ${mask(44, "#f7f4ef", "#1c2118")}
    </div></body>`;
  await page.setViewportSize({ width: 1750, height: 900 });
  await page.setContent(html);
  await page.waitForLoadState("load");
  await page.screenshot({ path: out, fullPage: true });
}
await browser.close();
