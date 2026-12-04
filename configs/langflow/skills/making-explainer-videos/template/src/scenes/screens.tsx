import { type Framing, Heading, INOUT, type Scene, Shot, onStage, playCaptions, tone } from "../kit";

const PAGE = 1920;
const WHOLE: Framing = { box: { x: 310, y: 280, w: 1300, h: 731 }, crop: { x: 0, y: 0, w: PAGE } };
const DETAIL = { x: 1190, y: 700, w: 640, h: 250 };
const RING = onStage(WHOLE, DETAIL);
const SHRINK = 0.62;
const LEFT = 120;

/** A whole screen first, then the region being discussed, enlarged beside it. */
export const screens: Scene = {
  id: "screens",
  part: 1,
  View: () => (
    <>
      <Heading title="Show the real thing" captions={["Start with the whole screen", <b>Then bring the detail up close</b>]} />
      <div className="abs whole" style={{ inset: 0, transformOrigin: `${WHOLE.box.x}px 645px` }}>
        <Shot id="whole" src="example-screen.png" pageWidth={PAGE} {...WHOLE} />
        <i
          className="abs ring"
          style={{
            left: RING.x,
            top: RING.y,
            width: RING.w,
            height: RING.h,
            borderRadius: 14,
            border: `6px solid ${tone("warning")}`
          }}
        />
      </div>
      <Shot id="detail" src="example-screen.png" pageWidth={PAGE} box={{ x: 980, y: 485, w: 820, h: 320 }} crop={DETAIL} />
    </>
  ),
  build: (tl, b) => {
    const move = b.b.at + 0.7;
    playCaptions(tl, [0.35, b.b.at]);
    tl.to(".whole", { opacity: [0, 1] }, 0.2, 0.4).to(".whole", { y: [70, 0] }, 0.2, 0.9);
    tl.to(".shot-whole img", { scale: [1, 1.03] }, 1.2, b.b.at - 1.7, "linear").to(
      ".shot-whole img",
      { scale: [1.03, 1] },
      b.b.at - 0.5,
      0.4
    );
    tl.to(".ring", { opacity: [0, 1], scale: [1.3, 1] }, b.b.at - 0.1, 0.5);
    tl.to(".whole", { x: [0, LEFT - WHOLE.box.x], scale: [1, SHRINK] }, move, 0.9, INOUT);
    tl.to(".shot-detail", { opacity: [0, 1], x: [-240, 0], scale: [0.5, 1] }, move + 0.35, 0.8);
  }
};
