import { AudioLines, FileText, Timer } from "lucide-react";
import { type Beats, Edges, Heading, INOUT, type Scene, drawEdge, playCaptions, runEdge, soft, tone } from "../kit";

const BARS = Array.from({ length: 72 }, (_, i) => 18 + 70 * Math.abs(Math.sin(i * 0.9) * Math.cos(i * 0.37)));
const TRACK = 752;
const COLORS = ["primary", "success", "warning"] as const;

const Waveform = ({ className, color }: { className?: string; color: string }) => (
  <div className={className} style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
    <div className="row" style={{ width: TRACK, height: "100%", gap: 4 }}>
      {BARS.map((height, i) => (
        <i key={i} style={{ flex: 1, height: `${height}%`, borderRadius: 99, background: color }} />
      ))}
    </div>
  </div>
);

function layout(beats: Beats) {
  const list = Object.values(beats);
  const spoken = list.reduce((sum, beat) => sum + beat.dur, 0);
  let left = 0;
  return list.map((beat) => {
    const width = (beat.dur / spoken) * TRACK;
    left += width;
    return { ...beat, left: left - width, width };
  });
}

/** Text lights up as it is read, and measured values become a small timeline. */
export const voice: Scene = {
  id: "voice",
  part: 0,
  View: ({ beats }) => (
    <>
      <Heading
        title="Start with the script"
        captions={[
          "One sentence, one idea",
          <b>Spoken by a model on your computer</b>,
          <b>Measured, so the motion follows the voice</b>
        ]}
      />
      <Edges
        list={[
          { id: "speak", from: { x: 892, y: 430 }, to: { x: 988, y: 430 } },
          { id: "time", from: { x: 892, y: 780 }, to: { x: 988, y: 780 } }
        ]}
      />
      <div className="panel" style={{ left: 120, top: 300, width: 760, height: 640 }}>
        <div className="panel-head">
          <FileText size={26} color={tone("primary")} />
          script.json
        </div>
        <div style={{ display: "grid", gap: 18, padding: 24 }}>
          {Object.entries(beats).map(([id, beat], i) => (
            <p
              key={id}
              className={`line-of-${i}`}
              style={{
                height: 162,
                padding: "22px 26px",
                borderRadius: 14,
                borderLeft: `6px solid ${tone(COLORS[i])}`,
                background: "var(--raised)",
                fontSize: 32,
                lineHeight: 1.38
              }}
            >
              {beat.text}
            </p>
          ))}
        </div>
      </div>
      {[
        ["Voice", 300, 290],
        ["Timing", 620, 320]
      ].map(([name, top, height]) => (
        <div key={name} className={`abs placeholder soon-${name}`} style={{ left: 1000, top, width: 800, height }}>
          {name}
        </div>
      ))}
      <div className="panel voice-panel" style={{ left: 1000, top: 300, width: 800, height: 290 }}>
        <div className="panel-head">
          <AudioLines size={26} color={tone("flow")} />
          Voice
        </div>
        <div style={{ position: "relative", height: 180, margin: "20px 24px" }}>
          <Waveform color="var(--border-strong)" />
          <Waveform className="heard" color={tone("flow")} />
        </div>
      </div>
      <div className="panel time-panel" style={{ left: 1000, top: 620, width: 800, height: 320 }}>
        <div className="panel-head">
          <Timer size={26} color={tone("warning")} />
          Timing
        </div>
        <div style={{ position: "relative", margin: "34px 24px" }}>
          {layout(beats).map((beat, i) => (
            <div
              key={beat.text}
              className={`slot-${i}`}
              style={{
                position: "absolute",
                left: beat.left,
                width: beat.width - 8,
                height: 96,
                display: "grid",
                placeItems: "center",
                borderRadius: 12,
                border: `2px solid ${tone(COLORS[i])}`,
                background: soft(COLORS[i], 24),
                fontSize: 30,
                fontWeight: 580,
                transformOrigin: "left"
              }}
            >
              {beat.dur.toFixed(1)} s
            </div>
          ))}
          {layout(beats).map((beat, i) => (
            <i
              key={beat.text}
              className={`mark-${i}`}
              style={{
                position: "absolute",
                left: beat.left,
                top: 124,
                width: 44,
                height: 44,
                borderRadius: 12,
                background: tone(COLORS[i])
              }}
            />
          ))}
          <i
            className="playhead"
            style={{ position: "absolute", left: -3, top: -14, width: 5, height: 196, borderRadius: 99, background: "var(--fg)" }}
          />
        </div>
      </div>
    </>
  ),
  build: (tl, b) => {
    const beats = layout(b);
    playCaptions(tl, [0.35, b.b.at, b.c.at]);
    beats.forEach((beat, i) => {
      tl.to(`.line-of-${i}`, { opacity: [0, i === 0 ? 1 : 0.35], x: [-50, 0] }, beats[0].at + 0.1 + i * 1.1, 0.6);
      if (i > 0) tl.to(`.line-of-${i}`, { opacity: [0.35, 1] }, beat.at, 0.4);
    });

    tl.to(".soon-Voice", { opacity: [0, 1] }, 1.1, 0.4).hide(".soon-Voice", b.b.at - 0.3, 0.3);
    tl.to(".soon-Timing", { opacity: [0, 1] }, 1.3, 0.4).hide(".soon-Timing", b.c.at - 0.3, 0.3);
    tl.show(".voice-panel", b.b.at - 0.3);
    drawEdge(tl, "speak", b.b.at - 0.1, 0.4);
    runEdge(tl, "speak", b.b.at + 0.3, 8);
    tl.to(".heard", { width: ["0%", "100%"] }, b.b.at, b.c.at - b.b.at + b.c.dur * 0.5, "linear");

    tl.show(".time-panel", b.c.at - 0.3);
    drawEdge(tl, "time", b.c.at - 0.1, 0.4);
    runEdge(tl, "time", b.c.at + 0.3, 5);
    beats.forEach((_, i) => tl.to(`.slot-${i}`, { opacity: [0, 1], scaleX: [0, 1] }, b.c.at + 0.2 + i * 0.45, 0.55));
    const play = b.c.at + 2.1;
    const length = 2.9;
    tl.to(".playhead", { opacity: [0, 1] }, play - 0.2, 0.2).to(".playhead", { x: [0, TRACK] }, play, length, "linear");
    beats.forEach((beat, i) =>
      tl.to(`.mark-${i}`, { opacity: [0, 1], scale: [0.3, 1], rotate: [-90, 0] }, play + (beat.left / TRACK) * length, 0.4, INOUT)
    );
  }
};
