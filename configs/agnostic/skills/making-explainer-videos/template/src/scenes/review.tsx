import { Cursor, CursorPath, Heading, type Scene, Shot, type Tone, playCaptions, rgb, soft } from "../kit";

const COLUMNS = 3;
const TILE = { w: 544, h: 306, gap: 24 };
const TILES = Array.from({ length: 6 }, (_, i) => ({ column: i % COLUMNS, row: Math.floor(i / COLUMNS) }));
const BROKEN = 4;
const SHEET_TILE = 640;
const boxOf = ({ column, row }: (typeof TILES)[number]) => ({
  x: 120 + column * (TILE.w + TILE.gap),
  y: 300 + row * (TILE.h + TILE.gap),
  w: TILE.w,
  h: TILE.h
});
const broken = boxOf(TILES[BROKEN]);

/** A grid where one item is wrong, gets marked, and turns right. */
export const review: Scene = {
  id: "review",
  part: 2,
  View: () => (
    <>
      <Heading
        title="Look before you render"
        captions={["The whole film on one sheet", <b>Find what's missing</b>, <b>Fix it, and look again</b>]}
      />
      {TILES.map((tile, i) => (
        <Shot
          key={i}
          id={`frame${i}`}
          src="example-sheet.png"
          pageWidth={SHEET_TILE * COLUMNS}
          box={boxOf(tile)}
          crop={{ x: tile.column * SHEET_TILE, y: tile.row * 360, w: SHEET_TILE }}
        >
          {i === BROKEN && <div className="abs blank" style={{ inset: 0, background: "var(--bg)" }} />}
        </Shot>
      ))}
      <span
        className="abs pill empty"
        style={{ left: broken.x + 152, top: broken.y + 128, background: soft("danger", 26), fontSize: 26, padding: "10px 20px" }}
      >
        Nothing on screen
      </span>
      <Cursor id="you" name="You" color="fg" />
    </>
  ),
  build: (tl, b) => {
    playCaptions(tl, [0.35, b.b.at, b.c.at]);
    TILES.forEach((_, i) => tl.show(`.shot-frame${i}`, 0.9 + i * 0.28, 40));
    const mark = b.b.at + 0.5;
    const fix = b.c.at + 0.5;
    const others = TILES.map((_, i) => i).filter((i) => i !== BROKEN);
    others.forEach((i) =>
      tl
        .to(`.shot-frame${i} img`, { opacity: [1, 0.35] }, mark, 0.4)
        .to(`.shot-frame${i} img`, { opacity: [0.35, 1] }, fix + 0.5, 0.5)
    );
    const ring = (width: number, color: Tone | "border-strong") => `0 0 0 ${width}px ${rgb(color)}`;
    tl.to(`.shot-frame${BROKEN}`, { boxShadow: [ring(1.5, "border-strong"), ring(5, "danger")] }, mark, 0.3);
    tl.pop(".empty", mark + 0.2).hide(".empty", fix, 0.2);
    new CursorPath(tl, "you", { x: 1500, y: 1020 }, mark + 0.6)
      .go({ x: broken.x + 300, y: broken.y + 220 }, mark + 0.8, 0.9)
      .click(fix - 0.1);
    tl.hide(".blank", fix + 0.1, 0.5);
    tl.to(`.shot-frame${BROKEN}`, { boxShadow: [ring(5, "danger"), ring(5, "success")] }, fix + 0.3, 0.3).pulse(
      `.shot-frame${BROKEN}`,
      fix + 0.4,
      1.04
    );
  }
};
