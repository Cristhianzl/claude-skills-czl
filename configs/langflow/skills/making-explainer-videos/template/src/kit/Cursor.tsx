import { INOUT, OUT, type Timeline } from "../engine/timeline";
import type { Point } from "./Node";
import { type Tone, tone } from "./tone";

export const Cursor = ({ id, name, color }: { id: string; name: string; color: Tone }) => (
  <div className={`cursor cursor-${id}`}>
    <svg width="34" height="34" viewBox="0 0 18 18">
      <path d="M1 1 L1 15 L5 11.2 L7.8 17 L10.4 15.9 L7.7 10.2 L13 10.2 Z" fill={tone(color)} stroke="var(--bg)" />
    </svg>
    <span style={{ background: tone(color) }}>{name}</span>
  </div>
);

/** Moves one cursor and remembers where it is, so each step only says where to go next. */
export class CursorPath {
  private readonly selector: string;

  constructor(
    private readonly timeline: Timeline,
    id: string,
    private position: Point,
    at: number
  ) {
    this.selector = `.cursor-${id}`;
    timeline.set(this.selector, { x: position.x, y: position.y }).to(this.selector, { opacity: [0, 1] }, at, 0.3);
  }

  go(to: Point, at: number, dur = 0.7): this {
    return this.travel(to, at, dur, INOUT);
  }

  /** Same speed curve as an element dropped with the default easing, so the cursor looks like it is carrying it. */
  carry(to: Point, at: number, dur: number): this {
    return this.travel(to, at, dur, OUT);
  }

  click(at: number): this {
    this.timeline.to(`${this.selector} svg`, { scale: [1, 0.76, 1] }, at, 0.26);
    return this;
  }

  leave(at: number): void {
    this.timeline.hide(this.selector, at, 0.3);
  }

  private travel(to: Point, at: number, dur: number, ease: typeof INOUT): this {
    this.timeline.to(this.selector, { x: [this.position.x, to.x], y: [this.position.y, to.y] }, at, dur, ease);
    this.position = to;
    return this;
  }
}
