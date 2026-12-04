import { Play } from "lucide-react";
import { film } from "../film.config";
import { Cursor, CursorPath, type Scene, drawEdge, fitText, runEdge } from "../kit";
import { PartRow } from "./parts";

const BUTTON = { x: 845, y: 520, w: 230, h: 64 };
const CENTER = { x: BUTTON.x + BUTTON.w * 0.7, y: BUTTON.y + BUTTON.h * 0.6 };

/** Every part gets its check while the voice sums it up, then the closing line. */
export const outro: Scene = {
  id: "outro",
  View: () => (
    <>
      <PartRow y={240} value="recap" />
      {film.action && (
        <>
          <div
            className="abs button start"
            style={{
              left: BUTTON.x,
              top: BUTTON.y,
              width: BUTTON.w,
              height: BUTTON.h,
              background: "var(--primary)",
              borderColor: "var(--primary)"
            }}
          >
            <Play size={24} fill="currentColor" />
            {film.action}
          </div>
          <Cursor id="you" name="You" color="fg" />
        </>
      )}
      <p
        className="abs display closing"
        style={{ left: 0, width: 1920, top: 640, textAlign: "center", fontSize: fitText(film.closing, 132) }}
      >
        {film.closing}
      </p>
      <div
        className="abs row sign"
        style={{ left: 0, width: 1920, top: 825, justifyContent: "center", gap: 16, fontSize: 40, fontWeight: 600 }}
      >
        <img src="/img/logo.svg" width={50} height={50} alt="" />
        {film.brand}
      </div>
    </>
  ),
  build: (tl, b) => {
    if (film.action) {
      const click = 1.2;
      new CursorPath(tl, "you", { x: 1300, y: 720 }, 0.5)
        .go(CENTER, 0.65, 0.55)
        .click(click)
        .go({ x: 1200, y: 640 }, 1.5, 0.6)
        .leave(b.b.at - 0.6);
      tl.pulse(".start", click, 0.93, 0.28).hide(".start", b.b.at - 0.5, 0.3);
    }
    film.parts.forEach((part, index) => {
      const spoken = b.a.at + 0.2 + (b.a.dur * index) / film.parts.length;
      tl.to(`.done-${part.id}`, { opacity: [0, 1], scale: [0.4, 1] }, spoken, 0.35).pulse(`.node-${part.id}`, spoken, 1.06, 0.7);
      if (index < film.parts.length - 1) {
        drawEdge(tl, `part${index}`, 0, 0.01);
        runEdge(tl, `part${index}`, spoken, 7);
      }
    });
    tl.to(".closing", { opacity: [0, 1], y: [40, 0], scale: [0.96, 1] }, b.b.at - 0.1, 0.7).show(".sign", b.b.at + 0.8);
  }
};
