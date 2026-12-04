import { mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { chromium } from "playwright";
import { options, root } from "./lib.mjs";

const HELP = `npm run capture -- <url> <name.png> [options]

  Saves a sharp screenshot of a running product to public/img/<name.png>. Also opens file:// pages.

  --width 1280 --height 720   size of the browser window; a smaller window means larger text in the film
  --wait "text=Orders"        wait for this element first
  --click "text=New order"    click before the photo; repeat it to reach a state several steps in
  --hide ".email, .avatar"    leave these elements out, for private data or a card that will be animated
  --measure ".card"           print where an element is, to use in crop and onStage; repeatable
  --dark                      ask the page for its dark theme
  --login out/state.json      signed-in session saved with: npx playwright open --save-storage=out/state.json <url>`;

const { values, positionals } = options(
  {
    width: { type: "string", default: "1280" },
    height: { type: "string", default: "720" },
    wait: { type: "string" },
    click: { type: "string", multiple: true, default: [] },
    hide: { type: "string" },
    measure: { type: "string", multiple: true, default: [] },
    dark: { type: "boolean" },
    login: { type: "string" }
  },
  true
);
const [url, name] = positionals;
if (!url || !name) {
  console.log(HELP);
  process.exit(1);
}

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: Number(values.width), height: Number(values.height) },
  deviceScaleFactor: 2,
  colorScheme: values.dark ? "dark" : "light",
  storageState: values.login
});
await page.goto(url, { waitUntil: "load" });
if (values.wait) await page.locator(values.wait).first().waitFor();
for (const selector of values.click) await page.locator(selector).first().click();
await page.evaluate(() => document.fonts.ready);
for (const selector of values.measure) {
  const box = await page.locator(selector).first().boundingBox();
  const [x, y, w, h] = [box.x, box.y, box.width, box.height].map((value) => Math.round(value * 10) / 10);
  console.log(`${selector}  { x: ${x}, y: ${y}, w: ${w}, h: ${h} }`);
}
if (values.hide) await page.addStyleTag({ content: `${values.hide} { visibility: hidden !important; }` });

const path = join(root, "public", "img", name);
await mkdir(dirname(path), { recursive: true });
await page.screenshot({ path, animations: "disabled" });
await browser.close();
console.log(`${path}  pageWidth={${values.width}}`);
