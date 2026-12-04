import { spawn } from "node:child_process";
import { once } from "node:events";
import { access, mkdir, rm, stat, writeFile } from "node:fs/promises";
import { availableParallelism, totalmem } from "node:os";
import { join } from "node:path";
import ffmpegPath from "ffmpeg-static";
import { ffmpeg, options, readTiming, root, serveFilm } from "./lib.mjs";

const BYTES_PER_WORKER = 1.5e9;
const safeWorkers = Math.max(1, Math.floor(Math.min(9, availableParallelism() - 2, totalmem() / BYTES_PER_WORKER)));

const { values } = options({
  fps: { type: "string", default: "60" },
  workers: { type: "string", default: String(safeWorkers) },
  from: { type: "string", default: "0" },
  to: { type: "string" },
  title: { type: "string", default: "" },
  out: { type: "string", default: "out/film.mp4" }
});

const FROZEN_SECONDS = 2.5;
const VOICE_FILTER = "highpass=f=70,loudnorm=I=-16:TP=-1.5:LRA=9,aresample=48000";
const COLOR_FILTER = "scale=out_range=tv:out_color_matrix=bt709:flags=lanczos+accurate_rnd+full_chroma_int,format=yuv420p";
const COLOR_TAGS = "-colorspace bt709 -color_primaries bt709 -color_trc bt709";

const fps = Number(values.fps);
const workers = Number(values.workers);
const { total } = await readTiming();
const from = Number(values.from);
const to = Math.min(Number(values.to ?? total), total);
const first = Math.round(from * fps);
const count = Math.round(to * fps) - first;
const segments = join(root, "out", "segments");

await access(join(root, "audio", "narration.wav")).catch(() => {
  console.error('There is no narration yet. Run "npm run narrate" first.');
  process.exit(1);
});

/** An ffmpeg that turns the PNG frames written to its stdin into one H.264 segment. */
function encoder(path) {
  const input = `-y -loglevel error -f image2pipe -framerate ${fps} -c:v png -i - -vf ${COLOR_FILTER}`;
  const output = `-c:v libx264 -preset slow -crf 19 -tune animation -g ${fps * 2} ${COLOR_TAGS} -threads 2`;
  const child = spawn(ffmpegPath, [...`${input} ${output}`.split(" "), path], { stdio: ["pipe", "inherit", "inherit"] });
  return { stdin: child.stdin, closed: once(child, "close") };
}

let done = 0;
async function renderSegment(film, index) {
  const start = first + Math.floor((count * index) / workers);
  const end = first + Math.floor((count * (index + 1)) / workers);
  const page = await film.openPage((line) => index === 0 && console.warn(`! ${line}`));
  const devtools = await page.context().newCDPSession(page);
  const { stdin, closed } = encoder(join(segments, `${index}.mp4`));
  for (let frame = start; frame < end; frame++) {
    await page.evaluate((seconds) => window.__seek(seconds), frame / fps);
    const { data } = await devtools.send("Page.captureScreenshot", { format: "png", optimizeForSpeed: true });
    if (!stdin.write(Buffer.from(data, "base64"))) await once(stdin, "drain");
    done++;
  }
  stdin.end();
  const [exitCode] = await closed;
  if (exitCode !== 0) throw new Error(`ffmpeg could not encode segment ${index}`);
  await page.context().browser().close();
}

const started = Date.now();
await rm(segments, { recursive: true, force: true });
await mkdir(segments, { recursive: true });
const film = await serveFilm();
const progress = setInterval(() => console.log(`${done}/${count} frames, ${Math.round((Date.now() - started) / 1000)}s`), 15_000);
await Promise.all(Array.from({ length: workers }, (_, index) => renderSegment(film, index)));
clearInterval(progress);
await film.close();

await writeFile(
  join(segments, "list.txt"),
  Array.from({ length: workers }, (_, index) => `file '${index}.mp4'`).join("\n"),
  "utf8"
);
const video = "-f concat -safe 0 -i out/segments/list.txt";
const voice = `-ss ${from} -t ${to - from} -i audio/narration.wav`;
const mux = `-map 0:v -map 1:a -c:v copy -af ${VOICE_FILTER} -c:a aac -b:a 160k -ac 2 -movflags +faststart`;
await ffmpeg([...`${video} ${voice} ${mux}`.split(" "), "-metadata", `title=${values.title}`, values.out]);

const inspect = `-vf freezedetect=n=-70dB:d=${FROZEN_SECONDS} -af ebur128=framelog=quiet -f null -`;
const report = await ffmpeg(["-i", values.out, ...inspect.split(" ")]);
const { size } = await stat(join(root, values.out));
const loudness = report.match(/I:\s+(-[\d.]+ LUFS)/)?.[1] ?? "no voice";
console.log(
  `${values.out}  ${(to - from).toFixed(1)}s  ${(size / 1e6).toFixed(1)} MB  ${loudness}  rendered in ${Math.round((Date.now() - started) / 1000)}s`
);

const starts = [...report.matchAll(/freeze_start: ([\d.]+)/g)].map((match) => Number(match[1]) + from);
const lengths = [...report.matchAll(/freeze_duration: ([\d.]+)/g)].map((match) => Number(match[1]));
starts.forEach((start, index) =>
  console.warn(`! almost nothing moves for ${(lengths[index] ?? to - start).toFixed(1)}s at ${start.toFixed(1)}s`)
);
