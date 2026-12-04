import { AppWindow, AudioLines, Clapperboard, Play } from "lucide-react";
import timing from "../timing.json";
import {
  Edges,
  Heading,
  Node,
  type Place,
  type Scene,
  type Tone,
  drawEdge,
  inputOf,
  playCaptions,
  runEdge,
  soft,
  tone
} from "../kit";

const BROWSERS = [0.86, 1, 0.78, 0.94];
const LANES = [
  ...BROWSERS.map((speed, i) => ({ name: `Browser ${i + 1}`, icon: AppWindow, color: "primary" as Tone, speed })),
  { name: "Voice", icon: AudioLines, color: "flow" as Tone, speed: 1 }
];
const LANE = { x: 120, y: 310, w: 1060, h: 100, gap: 24 };
const FILE: Place = { x: 1400, y: 506, w: 400 };
const FILE_HEIGHT = 182;
const laneY = (i: number) => LANE.y + i * (LANE.h + LANE.gap);
const length = `${Math.floor(timing.total / 60)} min ${Math.round(timing.total % 60)} s`;

/** Work split into parallel lanes that race, then merge into one result. */
export const render: Scene = {
  id: "render",
  part: 2,
  View: () => (
    <>
      <Heading title="Render it" captions={["Several browsers draw at once", <b>Then everything becomes one file</b>]} />
      <Edges
        list={LANES.map((lane, i) => ({
          id: `lane${i}`,
          color: lane.color,
          from: { x: LANE.x + LANE.w + 6, y: laneY(i) + LANE.h / 2 },
          to: inputOf(FILE)
        }))}
      />
      {LANES.map(({ name, icon: Icon, color }, i) => (
        <div
          key={name}
          className={`panel row lane-${i}`}
          style={{ left: LANE.x, top: laneY(i), width: LANE.w, height: LANE.h, gap: 20, padding: "0 28px" }}
        >
          <Icon size={32} color={tone(color)} />
          <span style={{ width: 160, fontSize: 28, fontWeight: 560 }}>{name}</span>
          <div style={{ flex: 1, height: 24, borderRadius: 99, background: "var(--raised)", overflow: "hidden" }}>
            <div
              className={`fill-${i}`}
              style={{ height: 24, borderRadius: 99, background: tone(color), transformOrigin: "left" }}
            />
          </div>
        </div>
      ))}
      <div className="abs placeholder slot" style={{ left: FILE.x, top: FILE.y, width: FILE.w, height: FILE_HEIGHT }}>
        Your video
      </div>
      <Node id="file" at={FILE} title="film.mp4" icon={Clapperboard} color="success" label="Length" value={length} input />
      <span
        className="abs play"
        style={{
          left: FILE.x + FILE.w - 74,
          top: FILE.y + 110,
          width: 46,
          height: 46,
          display: "grid",
          placeItems: "center",
          borderRadius: 99,
          background: soft("success", 30),
          color: tone("success")
        }}
      >
        <Play size={22} fill="currentColor" />
      </span>
    </>
  ),
  build: (tl, b) => {
    playCaptions(tl, [0.35, b.b.at]);
    const start = b.a.at + 0.6;
    const race = b.b.at - start - 0.3;
    LANES.forEach(({ speed }, i) => {
      tl.show(`.lane-${i}`, 0.7 + i * 0.12, 20, 0.45).to(
        `.fill-${i}`,
        { scaleX: [0, 0.45 * speed, 1] },
        start,
        race * (1.7 - speed * 0.7) * 0.85,
        "easeInOut"
      );
      drawEdge(tl, `lane${i}`, b.b.at + i * 0.1, 0.5);
      runEdge(tl, `lane${i}`, b.b.at + 0.6 + i * 0.1, 3.4);
    });
    tl.to(".slot", { opacity: [0, 1] }, 1.4, 0.5).hide(".slot", b.b.at + 0.5, 0.3);
    tl.pop(".node-file", b.b.at + 0.6);
    tl.to(".done-file", { opacity: [0, 1], scale: [0.4, 1] }, b.b.at + 2.4, 0.35)
      .pulse(".node-file", b.b.at + 2.4)
      .pop(".play", b.b.at + 2.6);
  }
};
