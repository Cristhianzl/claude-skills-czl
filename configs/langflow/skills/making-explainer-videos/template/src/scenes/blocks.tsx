import { Package, ShoppingCart, Truck } from "lucide-react";
import {
  Cursor,
  CursorPath,
  Edges,
  Heading,
  INOUT,
  Node,
  type Place,
  type Scene,
  drawEdge,
  inputOf,
  outputOf,
  playCaptions,
  rgb,
  runEdge,
  tone,
  typeText
} from "../kit";

const BLOCK = { w: 440, size: 1.2 };
const PLACES = {
  order: { x: 120, y: 450, ...BLOCK },
  stock: { x: 740, y: 560, ...BLOCK },
  ship: { x: 1360, y: 450, ...BLOCK }
} satisfies Record<string, Place>;
const IDEA = "“We ship the same day.”";

/** Blocks dropped on a canvas by named cursors, then a question that a person answers. */
export const blocks: Scene = {
  id: "blocks",
  part: 1,
  View: () => (
    <>
      <Heading
        title="Turn ideas into pictures"
        captions={["From a sentence to something you can watch", <b>Every cursor has a name</b>, <b>People decide on screen</b>]}
      />
      <p className="abs display idea" style={{ left: 120, top: 300, width: 1680, textAlign: "center", fontSize: 72 }} />
      <Edges
        list={[
          { id: "check", from: outputOf(PLACES.order), to: inputOf(PLACES.stock) },
          { id: "send", from: outputOf(PLACES.stock), to: inputOf(PLACES.ship) }
        ]}
      />
      <Node
        id="order"
        at={PLACES.order}
        title="New order"
        icon={ShoppingCart}
        color="primary"
        label="Item"
        value="2 blue mugs"
        output
      />
      <Node
        id="stock"
        at={PLACES.stock}
        title="Check stock"
        icon={Package}
        color="flow"
        label="On the shelf"
        value="14 mugs"
        input
        output
      />
      <Node
        id="ship"
        at={PLACES.ship}
        title="Ship"
        icon={Truck}
        color="success"
        label="Leaves"
        value={<span className="today">Today, 4 PM</span>}
        input
      />
      <div
        className="panel floating ask"
        style={{ left: 1220, top: 730, width: 580, padding: "26px 30px", borderColor: tone("warning") }}
      >
        <p style={{ fontSize: 29, fontWeight: 560 }}>Ship this order today?</p>
        <div className="row" style={{ gap: 14, marginTop: 24 }}>
          <span className="button solid yes">Ship it</span>
          <span className="button">Wait</span>
        </div>
      </div>
      <Cursor id="ana" name="Ana" color="primary" />
      <Cursor id="leo" name="Leo" color="success" />
      <Cursor id="you" name="You" color="fg" />
    </>
  ),
  build: (tl, b, root) => {
    playCaptions(tl, [0.35, b.b.at, b.c.at]);
    typeText(tl, root, ".idea", IDEA, b.a.at + 0.3, 1.8);
    tl.to(".idea", { y: [230, 0], scale: [1.7, 1] }, b.b.at - 0.5, 0.8, INOUT);

    const drop = (id: keyof typeof PLACES, cursor: CursorPath, at: number, dx: number, dy: number) => {
      const grip = { x: PLACES[id].x + 220, y: PLACES[id].y + 42 };
      tl.to(`.node-${id}`, { opacity: [0, 1] }, at, 0.15).to(`.node-${id}`, { x: [dx, 0], y: [dy, 0] }, at, 0.9);
      cursor.carry(grip, at, 0.9);
    };
    const start = b.b.at;
    const ana = new CursorPath(tl, "ana", { x: PLACES.order.x + 40, y: PLACES.order.y + 342 }, start);
    const leo = new CursorPath(tl, "leo", { x: PLACES.ship.x + 400, y: PLACES.ship.y + 342 }, start + 0.5);
    drop("order", ana, start, -180, 300);
    drop("ship", leo, start + 0.5, 180, 300);
    drop("stock", ana, start + 1.2, -200, 260);

    ana
      .go({ x: PLACES.stock.x - 8, y: inputOf(PLACES.stock).y }, start + 2.2, 0.5)
      .go({ x: PLACES.stock.x + 120, y: PLACES.stock.y + 290 }, start + 2.9, 0.6)
      .leave(b.c.at);
    drawEdge(tl, "check", start + 2.2, 0.5);
    leo
      .go({ x: PLACES.ship.x - 8, y: inputOf(PLACES.ship).y }, start + 2.5, 0.5)
      .go({ x: PLACES.ship.x + 250, y: PLACES.ship.y + 285 }, start + 3.2, 0.6)
      .leave(b.c.at);
    drawEdge(tl, "send", start + 2.6, 0.5);

    const done = (id: string, at: number) => tl.to(`.done-${id}`, { opacity: [0, 1], scale: [0.4, 1] }, at, 0.3);
    runEdge(tl, "check", start + 3.3, 2.4);
    done("order", start + 3.3);
    done("stock", start + 4.3);

    const click = b.c.at + 2.4;
    tl.pop(".ask", b.c.at + 0.3).to(".node-ship", { borderColor: [rgb("border-strong"), rgb("warning")] }, b.c.at + 0.2, 0.3);
    new CursorPath(tl, "you", { x: 1720, y: 1010 }, b.c.at + 0.8).go({ x: 1308, y: 834 }, b.c.at + 1.2, 0.9).click(click);
    tl.pulse(".yes", click, 0.93, 0.26).hide(".ask", click + 0.5, 0.3);
    tl.to(".node-ship", { borderColor: [rgb("warning"), rgb("success")] }, click + 0.6, 0.3).pulse(
      ".node-ship",
      click + 0.7,
      1.06
    );
    runEdge(tl, "send", click + 0.5, 3);
    done("ship", click + 0.8);
    tl.to(".today", { opacity: [0, 1] }, click + 0.8, 0.3);
  }
};
