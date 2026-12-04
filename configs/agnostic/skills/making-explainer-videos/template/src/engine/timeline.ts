import type { AnimationSequence } from "motion/react";

export type Ease = "linear" | "easeInOut" | "easeOut" | "easeIn" | [number, number, number, number];
export const OUT: Ease = [0.22, 1, 0.36, 1];
export const INOUT: Ease = [0.65, 0, 0.35, 1];

type Value = number | string;
interface Segment {
  at: number;
  dur: number;
  values: Value[];
  ease: Ease;
}
interface Track {
  selector: string;
  prop: string;
  segments: Segment[];
}

const EPS = 0.0004;
const OVERLAP_TOLERANCE = 0.02;

/** Collects moves and emits one full-length keyframe track per element and property, so any instant can be seeked. */
export class Timeline {
  private tracks = new Map<string, Track>();
  private callbacks: { fn: (progress: number) => void; segments: Segment[] }[] = [];

  constructor(readonly total: number) {}

  to(selector: string, props: Record<string, Value[]>, at: number, dur = 0.6, ease: Ease = OUT): this {
    for (const [prop, values] of Object.entries(props)) {
      const key = `${selector}|${prop}`;
      const track = this.tracks.get(key) ?? { selector, prop, segments: [] };
      track.segments.push({ at, dur, values, ease });
      this.tracks.set(key, track);
    }
    return this;
  }

  /** Holds a value from the first frame until the next move of that property. */
  set(selector: string, props: Record<string, Value>): this {
    for (const [prop, value] of Object.entries(props)) this.to(selector, { [prop]: [value, value] }, 0, 0.01);
    return this;
  }

  fn(fn: (progress: number) => void, at: number, dur: number, ease: Ease = "linear"): this {
    this.callbacks.push({ fn, segments: [{ at, dur, values: [0, 1], ease }] });
    return this;
  }

  show(selector: string, at: number, dy = 22, dur = 0.55): this {
    return this.to(selector, { opacity: [0, 1], y: [dy, 0] }, at, dur);
  }

  pop(selector: string, at: number, dur = 0.45): this {
    return this.to(selector, { opacity: [0, 1], scale: [0.86, 1] }, at, dur);
  }

  hide(selector: string, at: number, dur = 0.4): this {
    return this.to(selector, { opacity: [1, 0] }, at, dur, "easeOut");
  }

  pulse(selector: string, at: number, peak = 1.05, dur = 0.5): this {
    return this.to(selector, { scale: [1, peak, 1] }, at, dur);
  }

  /** Mistakes that would render silently wrong: a selector that matches nothing, or two moves fighting over a property. */
  problems(root: HTMLElement): string[] {
    const found: string[] = [];
    for (const { selector, prop, segments } of this.tracks.values()) {
      if (!root.querySelector(selector)) found.push(`"${selector}" matches no element (${prop})`);
      const sorted = [...segments].sort((a, b) => a.at - b.at);
      sorted.slice(1).forEach((next, i) => {
        const overlap = sorted[i].at + sorted[i].dur - next.at;
        if (overlap > OVERLAP_TOLERANCE) {
          found.push(
            `"${selector}" ${prop}: the move at ${next.at.toFixed(2)}s starts ${overlap.toFixed(2)}s before the previous one ends`
          );
        }
      });
      const last = sorted[sorted.length - 1];
      if (last.at > this.total) found.push(`"${selector}" ${prop}: the move at ${last.at.toFixed(2)}s is after the scene ends`);
    }
    return found;
  }

  build(): AnimationSequence {
    const sequence: unknown[] = [];
    for (const { selector, prop, segments } of this.tracks.values()) {
      const { values, options } = this.keyframes(segments);
      sequence.push([selector, { [prop]: values }, options]);
    }
    for (const { fn, segments } of this.callbacks) {
      const { values, options } = this.keyframes(segments);
      sequence.push([fn, values, options]);
    }
    return sequence as AnimationSequence;
  }

  private keyframes(segments: Segment[]) {
    const sorted = [...segments].sort((a, b) => a.at - b.at);
    const times = [0];
    const values: Value[] = [sorted[0].values[0]];
    const eases: Ease[] = [];
    const push = (time: number, value: Value, ease: Ease) => {
      times.push(Math.min(Math.max(time, times[times.length - 1] + EPS), this.total));
      values.push(value);
      eases.push(ease);
    };
    for (const segment of sorted) {
      const held = values[values.length - 1];
      push(segment.at, held, "linear");
      if (segment.values[0] !== held) push(segment.at + EPS, segment.values[0], "linear");
      const steps = segment.values.length - 1;
      for (let i = 1; i <= steps; i++) push(segment.at + (segment.dur * i) / steps, segment.values[i], segment.ease);
    }
    push(this.total, values[values.length - 1], "linear");
    return { values, options: { at: 0, duration: this.total, times: times.map((t) => t / this.total), ease: eases } };
  }
}
