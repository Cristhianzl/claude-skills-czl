# Building scenes

## Contents

- [A scene](#a-scene)
- [The stage](#the-stage)
- [Moving things](#moving-things)
- [The kit](#the-kit)
- [Traps](#traps)

## A scene

`View` draws everything the scene will ever show, in its final position. `build` says when each thing moves. A scene never decides "what is on screen now": the engine can jump to any instant, in any order, because nine browsers draw different parts of the film at once.

```tsx
import { Inbox, ListChecks } from "lucide-react";
import { Edges, Heading, Node, type Place, type Scene, drawEdge, inputOf, outputOf, playCaptions, runEdge } from "../kit";

const MESSAGE: Place = { x: 260, y: 480, w: 420 };
const TASK: Place = { x: 1240, y: 480, w: 420 };

export const orders: Scene = {
  id: "orders",
  part: 0,
  View: () => (
    <>
      <Heading title="Orders become tasks" captions={["Every order is a message", <b>Now it turns into a task</b>]} />
      <Edges list={[{ id: "turn", from: outputOf(MESSAGE), to: inputOf(TASK) }]} />
      <Node id="message" at={MESSAGE} title="Message" icon={Inbox} color="primary" label="From Ana" value="2 blue mugs, please" output />
      <Node id="task" at={TASK} title="Task" icon={ListChecks} color="success" label="To do" value="Pack 2 blue mugs" input />
    </>
  ),
  build: (tl, b) => {
    playCaptions(tl, [0.35, b.b.at]);
    tl.show(".node-message", b.a.at);
    drawEdge(tl, "turn", b.b.at);
    runEdge(tl, "turn", b.b.at + 0.6, 3);
    tl.pop(".node-task", b.b.at + 0.5);
    tl.to(".done-message", { opacity: [0, 1] }, b.b.at + 0.4, 0.3).to(".done-task", { opacity: [0, 1] }, b.b.at + 1.6, 0.3);
  }
};
```

Add it to `src/scenes/index.ts`, in the order of `script.json`. `part` is the index in `film.config.ts` that lights up in the progress map.

Time is in seconds from the start of the scene. Anchor every move to a sentence (`b.b.at + 0.5`), never to a fixed second, or it breaks when the script changes. `b.b.dur` spreads a list over a sentence: item `i` of 3 appears at `b.b.at + (b.b.dur * i) / 3`.

## The stage

1920 by 1080 pixels, absolute positions.

| Area | Where |
|---|---|
| Side margins | 120 px, so content lives between x 120 and 1800 |
| Title, caption, progress map | y 74 to 220, placed by `Heading` and the engine |
| Picture | y 290 to 960. Fill it: an 800 px picture on a 1680 px stage looks lost |

Text is at least 20 px, and 24 px or more when it has to be read. A `Node` starts at 20 to 25 px, so give it `size: 1.2` or more when there are only a few on the stage: `{ x, y, w: 440, size: 1.2 }`. `fitText(text, 132)` keeps a big line inside the margins. Two lines of text are a lot. Keep the same thing in the same place across scenes.

## Moving things

`tl` collects moves. Selectors only see their own scene.

| Call | Effect |
|---|---|
| `tl.to(selector, { x: [from, to] }, at, seconds, ease)` | Any property. Arrays can have more than two steps: `scale: [1, 1.1, 1]` |
| `tl.set(selector, { x: 200 })` | Value from the first frame until that property's next move |
| `tl.show(selector, at)` | Fades in while rising a little |
| `tl.pop(selector, at)` | Fades in while growing. For dialogs, results, badges |
| `tl.hide(selector, at)` | Fades out |
| `tl.pulse(selector, at)` | Short beat, when the voice mentions something already there |
| `tl.fn(progress => ..., at, seconds)` | Runs your function with 0 to 1. For counters and text |

- Something hidden needs no setup: its first move starts at `opacity: 0`, and that value holds from the first frame.
- `x` and `y` are offsets from where `View` placed the element. `x: [-300, 0]` means "arrives from the left".
- `OUT` (default) is for things arriving, `INOUT` for things travelling, `"linear"` for slow zooms and progress.
- Typical lengths: 0.3 s for small changes, 0.5 to 0.7 s to appear, 0.8 to 1.1 s to cross the stage. Stagger lists by 0.1 to 0.3 s.

## The kit

| Piece | Notes |
|---|---|
| `Heading` + `playCaptions(tl, [times])` | One time per caption |
| `Node` | Animate `.node-{id}`, `.value-{id}`, `.done-{id}` (the check). `children` replaces or extends the value |
| `Edges` + `drawEdge`, `runEdge` | `inputOf(place)` and `outputOf(place)` give the dots of a node. Any `{x, y}` works too |
| `Cursor` + `CursorPath` | `new CursorPath(tl, id, start, at).go(point, at).click(at).leave(at)`. Use `carry` with the same time and length as the element it drags |
| `Shot` | A region of a screenshot. `crop` is in page pixels, `pageWidth` is the window it was captured in |
| `onStage(framing, region)` | Where a region of the page lands on the stage. Use it for rings, clicks, and cut-outs over a `Shot`, with the numbers from `capture --measure` |
| `typeText` | Types into an empty element |
| `Avatar` | A letter in a circle, for people |
| `tone("success")`, `soft("success", 20)` | A color, and its transparent version for backgrounds |
| `rgb("success")` | The same color as numbers. Needed when a color is animated |
| Classes | `panel`, `panel-head`, `floating`, `placeholder`, `button`, `button solid`, `pill`, `row`, `mono`, `display`, `abs` |

Need a new piece twice? Add it to `src/kit`. Need it once? Keep it in the scene.

## Traps

| You see | Why |
|---|---|
| `! ".x" matches no element` | Typo, or the element belongs to another scene |
| `! the move at 5.2s starts before the previous one ends` | Two moves own the same property. Delay one, or animate a wrapper |
| An element flashes at the start | Its first move is not its appearance. Give it an `opacity` move that starts at 0 |
| The stage is empty when the camera arrives | The first move starts too late. Have something in place from the first frame, or start it by 0.3 s |
| The cursor disappears over a button | They share a color. Give the cursor another one |
| Text flickers between two versions | Two `fn` or `typeText` calls write the same element. Use one, or two stacked elements that cross-fade |
| A color jumps instead of fading | It was given as `var(...)`. Use `rgb()` |
| Lines cross in front of blocks | `Edges` has to come before the nodes in `View` |
| A scaled element drifts | Scaling is from the center. Set `transformOrigin` |
| The click lands beside the button | Look at the exact moment with `npm run sheet -- scene:seconds --width 1600`, then correct the point. The tip of the arrow is the point |
| A random or time-based value | Every browser would draw it differently. Compute it from the index, never from `Math.random()` or the clock |
