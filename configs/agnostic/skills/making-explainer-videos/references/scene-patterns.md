# Scene patterns

Pictures that explained well, by kind of idea. Pick one, adapt it, and keep to one per scene. The last column names the starter scene to copy from, or the pieces to use.

| The idea | What the viewer sees | Start from |
|---|---|---|
| **Parts that work together** | Named cursors drag blocks in from off screen, lines connect them, data runs through, checks appear | `blocks.tsx` |
| **A person stays in control** | Work stops at a small dialog. "You" moves in, clicks, and the work continues | `blocks.tsx` |
| **What it looks like today** | The whole screen, then a ring around one region, then that region enlarged beside it | `screens.tsx` |
| **Using the real product** | A named cursor drags a real card across the real screen. Capture the screen with the card hidden (`--hide`), and once with it visible. Cut the card out with a second `Shot` whose `box` is `onStage(screen, card)` and whose `crop` is the card, then move it | `screens.tsx` |
| **Speed, or many at once** | Lanes race at different speeds, then merge into one result | `render.tsx` |
| **Measured, scored, or ordered in time** | Bars or segments whose length is the real value, and a marker that travels across | `voice.tsx` |
| **Something wrong gets fixed** | A grid where one item turns red and the rest dim, then it turns green | `review.tsx` |
| **A limit fills up, then gets relief** | Blocks drop into a fixed-width bar until it is full and turns red. Then blocks shrink, merge, or leave, and "Free space" appears | `tl.to` on `x` and `width` |
| **An assistant doing work** | A chat panel on the left, where each step ticks off as the same step happens on a canvas on the right | `panel` + `blocks.tsx` |
| **Several brands or tools can do it** | Tabs across the panel. The selection slides to the next one, and each does a different part of the same job | `panel` with a sliding background |
| **Two forms of the same thing** | Blocks on one side, code or text on the other. Change one, and the matching piece on the other side pulses | `typeText` + `pulse` |
| **Undo, versions** | A change happens, a row of versions appears, "You" picks the previous one, and the change reverts | `Cursor` + a sliding selection |
| **Isolated and safe** | "Your server" on the left stays untouched. Work happens inside a dashed box that shrinks away at the end, and only the result crosses over | `panel` with dashed border |
| **Using a website for you** | A light browser window inside the dark stage. A named cursor clicks through it, and the answer lands in a block | `panel` + `Cursor` |
| **Sorting incoming requests** | Messages arrive in a list. Two named cursors drag each one to the right column, where it becomes a card with a label | `carry` + cards |
| **Taking turns** | A row of people with a crown or ring that moves one step at a time | `Avatar` + `tl.to` on `x` |
| **A competition or ranking** | Rows with progress bars overtake each other, then the winner gets a mark | `tl.to` on `y`, one value per round |
| **Say it differently** | The old headline gets struck through and rises away, and the new one takes its place | two stacked lines |
| **Short videos or posts** | Cards with a big question, then the answer slides in below, a play button pops, and a progress bar runs | `Shot` + `pop` |

## Combining them

- **Before and after** is the strongest shape for a feature: ten seconds of the problem, then the same picture with the feature in it.
- Use dashed placeholders (`placeholder`) for what will arrive later. The stage never looks empty, and people know where to look.
- Carry one thing through the scene. The same order, message, or person from start to end beats three different examples.
- Put real values in the blocks: "2 blue mugs", never "Input 1".
- Vary the pattern between neighboring scenes. The same entrance five times feels like a slide deck.
- Label invented numbers on screen: "Example scores", "Sample content".
