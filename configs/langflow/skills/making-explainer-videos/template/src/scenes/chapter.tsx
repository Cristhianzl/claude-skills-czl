import { film } from "../film.config";
import { type Scene, drawEdge, runEdge } from "../kit";
import { PartRow } from "./parts";

/** Card that opens a part: its block grows and lists what comes next. Needs a "ch1", "ch2", ... scene in script.json. */
export const chapter = (current: number): Scene => {
  const { id, items } = film.parts[current];
  return {
    id: `ch${current + 1}`,
    View: () => (
      <PartRow y={400} focus={current}>
        {(index) =>
          film.parts[index].items.map((item) => (
            <div key={item} className={index === current ? "item" : undefined} style={{ fontSize: 29, padding: "3px 0" }}>
              {item}
            </div>
          ))
        }
      </PartRow>
    ),
    build: (tl) => {
      items.forEach((_, index) =>
        tl.to(`.node-${id} .item:nth-child(${index + 1})`, { opacity: [0, 1], x: [-16, 0] }, 0.45 + index * 0.1, 0.4)
      );
      tl.to(`.node-${id}`, { scale: [1, 1.06] }, 0.3, 0.6);
      film.parts.slice(1).forEach((_, index) => {
        drawEdge(tl, `part${index}`, 0, 0.01);
        if (index === current - 1) runEdge(tl, `part${index}`, 0.1, 3.2);
        else tl.set(`.flow-part${index}`, { opacity: 0 });
      });
    }
  };
};
