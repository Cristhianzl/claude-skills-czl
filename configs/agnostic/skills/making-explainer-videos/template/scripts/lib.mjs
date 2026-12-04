import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import ffmpegPath from "ffmpeg-static";
import { chromium } from "playwright";
import { build, preview } from "vite";

export const STAGE = { width: 1920, height: 1080 };
export const root = fileURLToPath(new URL("..", import.meta.url));

export const readTiming = async () => JSON.parse(await readFile(new URL("../src/timing.json", import.meta.url), "utf8"));

export function options(config, allowPositionals = false) {
  try {
    return parseArgs({ options: config, allowPositionals });
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}

/** Runs ffmpeg and returns what it logged. */
export function ffmpeg(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(ffmpegPath, ["-y", "-hide_banner", ...args], { cwd: root, stdio: ["ignore", "ignore", "pipe"] });
    let log = "";
    child.stderr.on("data", (chunk) => (log += chunk));
    child.on("error", reject);
    child.on("close", (code) => (code === 0 ? resolve(log) : reject(new Error(`ffmpeg failed:\n${log.slice(-2000)}`))));
  });
}

/** Builds the film and serves it; every page it opens is ready to seek. */
export async function serveFilm() {
  await build({ root, logLevel: "error" });
  const server = await preview({ root, logLevel: "error", preview: { host: "127.0.0.1", port: 4390 } });
  const url = server.resolvedUrls.local[0];
  return {
    async openPage(onLog = () => {}) {
      const browser = await chromium.launch({
        args: ["--disable-frame-rate-limit", "--disable-gpu-vsync", "--force-color-profile=srgb"]
      });
      const page = await browser.newPage({ viewport: STAGE });
      page.on("pageerror", (error) => onLog(`error: ${error.message}`));
      page.on("console", (message) => ["warning", "error"].includes(message.type()) && onLog(message.text()));
      await page.goto(url);
      await page
        .waitForFunction(() => window.__seek, null, { timeout: 20_000 })
        .catch(() => {
          throw new Error("The film did not start. Run `npm run typecheck`, and read the errors above.");
        });
      await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((image) => image.decode())]));
      return page;
    },
    close: () => new Promise((done) => server.httpServer.close(done))
  };
}
