# Review and render

## Look, scene by scene

`npm run sheet -- <scene> --every 1`, then open `out/sheet.png`. The printed lines name each frame, left to right. Full-size frames are in `out/frames`.

Read the frames in order and say out loud what a viewer understands at each one. Then check:

**Story**
- [ ] With the sound off, the scene still tells its idea
- [ ] Each picture arrives when its sentence starts, not after it ends
- [ ] The last frame before the camera leaves is complete and calm for about a second

**Frame**
- [ ] No region bigger than a third of the stage stays empty while the voice speaks
- [ ] Nothing is cut at an edge, hidden under a cursor label, or overlapping
- [ ] All text reads at half size (`--width 960`), like on a shared screen in a meeting
- [ ] Every click lands on its button. Check that exact moment at `--width 1600`

**Truth**
- [ ] What's on screen matches what the voice says, word for word where they share words
- [ ] Planned things say "next" or "planned", and invented data says "example"
- [ ] No names, emails, keys, or addresses of real people or systems

Then run `npm run sheet` for the whole film and compare neighbors: do two scenes look the same, does one feel heavier than the rest, does the progress map match the parts?

Fix, and look again. A film usually needs two or three rounds.

## Render

```bash
npm run render -- --title "Title for the file"
```

A four-minute film at 60 frames per second takes 2 to 3 minutes on a 14-core laptop. For a quick look at motion, render only a part: `--fps 30 --from 20 --to 45 --out out/draft.mp4`.

How the output is built, if you need to change it in `scripts/render.mjs`:

| Choice | Reason |
|---|---|
| Each frame is seeked, then photographed | The film is smooth on a slow computer, because nothing is recorded live |
| PNG frames | JPEG frames shifted the dark background toward green |
| H.264, yuv420p, bt709 tags | Plays in browsers, chat apps, and slides, with the same colors everywhere |
| One encoded segment per browser, joined without re-encoding | Uses every core and loses no quality |
| Voice at -16 LUFS, peak -1.5 dB | Same loudness as podcasts and most web video |

A line like `! almost nothing moves for 3.1s at 42.0s` names a moment to look at. Give it life (a pulse on what the voice mentions, a slow zoom on a screenshot, data running through a line), shorten a `hold`, or leave it if the pause is intended.

## Deliver

- Copy `out/film.mp4` to where the user wants it, with a descriptive name.
- Keep the project folder without `node_modules`, `dist`, and `out`. It's small, and it's the only way to change the film later.
- A cover image: `npm run sheet -- intro:11 --width 1920 --out out/cover.png`.
- To change one sentence: edit `script.json`, run `narrate`, `listen`, and `sheet` for that scene, then `render`. The rest moves by itself.
- The video is private until the user decides where it goes. Ask before you upload it anywhere.
