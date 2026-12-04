import { spawnSync } from "node:child_process";
import { access } from "node:fs/promises";
import ffmpegPath from "ffmpeg-static";
import { chromium } from "playwright";

const UV_HELP =
  process.platform === "win32"
    ? 'powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"'
    : "curl -LsSf https://astral.sh/uv/install.sh | sh";

const runs = (command, args) => spawnSync(command, args, { encoding: "utf8" }).status === 0;
const exists = (path) =>
  access(path).then(
    () => true,
    () => false
  );

const opensBrowser = async () => {
  try {
    await (await chromium.launch()).close();
    return true;
  } catch {
    return false;
  }
};

const checks = [
  { name: "ffmpeg", ok: (await exists(ffmpegPath)) && runs(ffmpegPath, ["-version"]), fix: "npm rebuild ffmpeg-static" },
  {
    name: "Chromium",
    ok: await opensBrowser(),
    fix: `npx playwright install ${process.platform === "linux" ? "--with-deps " : ""}chromium`
  },
  { name: "uv (runs the voice)", ok: runs("uv", ["--version"]), fix: `${UV_HELP}   then open a new terminal` }
];

for (const { name, ok, fix } of checks) console.log(ok ? `ok       ${name}` : `missing  ${name}\n         ${fix}`);
process.exit(checks.every((check) => check.ok) ? 0 : 1);
