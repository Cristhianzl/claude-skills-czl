import { film } from "../film.config";
import { Cursor, CursorPath, INOUT, type Scene, Shot, drawEdge, fitText, runEdge } from "../kit";
import { PartRow, partAt } from "./parts";

const ROW = 550;

/** Brand, then the product, then each part of the film dragged in by a named cursor. */
export const intro: Scene = {
  id: "intro",
  View: () => (
    <>
      <div className="abs row brand" style={{ left: 0, width: 1920, top: 420, justifyContent: "center", gap: 34 }}>
        <img src="/img/logo.svg" width={170} height={170} alt="" />
        <span className="display" style={{ fontSize: 150 }}>
          {film.brand}
        </span>
      </div>
      <Shot
        id="hero"
        src={film.hero.src}
        pageWidth={film.hero.pageWidth}
        box={{ x: 310, y: 300, w: 1300, h: 731 }}
        crop={{ x: 0, y: 0, w: film.hero.pageWidth }}
      />
      <h1
        className="abs display headline"
        style={{ left: 0, width: 1920, top: 250, textAlign: "center", fontSize: fitText(film.headline, 104) }}
      >
        {film.headline}
      </h1>
      <PartRow y={ROW} value="promise" />
      {film.parts.map((part) => (
        <Cursor key={part.id} id={part.id} name={part.cursor} color={part.color} />
      ))}
    </>
  ),
  build: (tl, b) => {
    const swap = b.b.at - 0.2;
    tl.to(".brand", { opacity: [0, 1] }, 0.15, 0.8).to(".brand", { scale: [0.94, 1] }, 0.15, 0.8);
    tl.to(".brand", { y: [0, -335], scale: [1, 0.52] }, b.a.at - 0.25, 1, INOUT);
    tl.to(".shot-hero", { opacity: [0, 1], y: [420, 0], scale: [0.92, 1] }, b.a.at - 0.15, 1.1);
    tl.to(".shot-hero img", { scale: [1, 1.025] }, b.a.at, swap - b.a.at + 0.4, "linear");
    tl.to(".shot-hero", { opacity: [1, 0], scale: [1, 0.94] }, swap, 0.45, "easeIn");
    tl.show(".headline", swap + 0.35, 30, 0.7);

    const lastIndex = film.parts.length - 1;
    film.parts.forEach((part, index) => {
      const place = partAt(index, ROW);
      const enter = b.b.at + 0.15 + index * 0.45;
      const from = index === 0 ? { x: -620, y: 0 } : index === lastIndex ? { x: 620, y: 0 } : { x: 0, y: 560 };
      const grip = { x: place.x + place.w * 0.62, y: ROW + 40 };
      tl.to(`.node-${part.id}`, { opacity: [0, 1] }, enter, 0.2).to(
        `.node-${part.id}`,
        { x: [from.x, 0], y: [from.y, 0] },
        enter,
        1.1
      );
      new CursorPath(tl, part.id, { x: grip.x + from.x, y: grip.y + from.y }, enter)
        .carry(grip, enter, 1.1)
        .go({ x: grip.x + 20, y: ROW + 285 }, enter + 1.3);
      const spoken = b.c.at + (b.c.dur * index) / film.parts.length;
      tl.to(`.done-${part.id}`, { opacity: [0, 1], scale: [0.4, 1] }, spoken + 0.3, 0.35).pulse(
        `.node-${part.id}`,
        spoken + 0.1,
        1.06,
        0.7
      );
      if (index < lastIndex) {
        drawEdge(tl, `part${index}`, b.b.at + 1.45 + index * 0.3);
        runEdge(tl, `part${index}`, spoken + 0.8, b.c.at + b.c.dur - spoken);
      }
    });
  }
};
