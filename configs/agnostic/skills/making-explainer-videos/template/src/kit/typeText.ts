import type { Timeline } from "../engine/timeline";

/** Types text into an empty element. Use one call per element: a second one would keep rewriting the first. */
export function typeText(timeline: Timeline, root: HTMLElement, selector: string, text: string, at: number, dur: number) {
  const target = root.querySelector<HTMLElement>(selector);
  if (!target) throw new Error(`typeText: "${selector}" matches no element`);
  timeline.fn(
    (progress) => {
      target.textContent = text.slice(0, Math.round(progress * text.length));
    },
    at,
    dur
  );
}
