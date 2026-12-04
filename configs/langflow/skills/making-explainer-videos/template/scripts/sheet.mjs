import { mkdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { ffmpeg, options, readTiming, root, serveFilm } from "./lib.mjs";

const HELP = `npm run sheet -- [moments] [--every 2] [--columns 4] [--width 640] [--out out/sheet.png]

  moments   "intro:3,blocks:7.5" (seconds inside a scene), "42" (seconds of the film), or "blocks" (that whole scene)
  Without moments, the whole film is sampled. --every sets the seconds between frames.`;

const { values, positionals } = options(
  {
    every: { type: "string", default: "3" },
    columns: { type: "string", default: "4" },
    width: { type: "string", default: "640" },
    out: { type: "string", default: "out/sheet.png" },
    help: { type: "boolean" }
  },
  true
);
if (values.help) {
  console.log(HELP);
  process.exit(0);
}

const timing = await readTiming();
const every = Number(values.every);
const range = (start, end) =>
  Array.from({ length: Math.ceil((end - start) / every) }, (_, i) => start + every / 2 + i * every).filter((t) => t < end);

function moments(spec) {
  const [id, offset] = spec.split(":");
  if (Number.isFinite(Number(id))) return [Number(id)];
  const scene = timing.scenes.find((candidate) => candidate.id === id);
  if (!scene) throw new Error(`No scene "${id}". Scenes: ${timing.scenes.map((s) => s.id).join(", ")}`);
  return offset === undefined ? range(scene.start, scene.start + scene.dur) : [scene.start + Number(offset)];
}

const label = (seconds) => {
  const scene = timing.scenes.findLast((candidate) => candidate.start <= seconds);
  return `${scene.id}:${(seconds - scene.start).toFixed(1)}`;
};

const seconds = positionals.length ? positionals.join(",").split(",").flatMap(moments) : range(0, timing.total);
const frames = join(root, "out", "frames");
await rm(frames, { recursive: true, force: true });
await mkdir(frames, { recursive: true });

const film = await serveFilm();
const logs = new Set();
const page = await film.openPage((line) => logs.add(line));
for (const [index, time] of seconds.entries()) {
  await page.evaluate((t) => window.__seek(t), time);
  await page.screenshot({ path: join(frames, `${String(index).padStart(3, "0")}.png`) });
}
await page.context().browser().close();
await film.close();

const columns = Math.min(Number(values.columns), seconds.length);
const rows = Math.ceil(seconds.length / columns);
await ffmpeg([
  "-framerate",
  "1",
  "-i",
  "out/frames/%03d.png",
  "-vf",
  `scale=${values.width}:-1,tile=${columns}x${rows}:padding=6:color=white`,
  "-frames:v",
  "1",
  values.out
]);

for (let row = 0; row < rows; row++)
  console.log(
    seconds
      .slice(row * columns, (row + 1) * columns)
      .map(label)
      .join("  ")
  );
for (const line of logs) console.warn(`! ${line}`);
console.log(`${values.out}  (full-size frames in out/frames)`);
