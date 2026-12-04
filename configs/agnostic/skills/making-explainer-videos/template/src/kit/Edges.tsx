import { INOUT, type Timeline } from "../engine/timeline";
import type { Point } from "./Node";
import { type Tone, tone } from "./tone";

export interface Edge {
  id: string;
  from: Point;
  to: Point;
  color?: Tone;
}

const PIXELS_PER_SECOND = 64;

function curve({ from, to }: Edge): string {
  const reach = Math.max(Math.abs(to.x - from.x) * 0.5, 36);
  return `M ${from.x} ${from.y} C ${from.x + reach} ${from.y}, ${to.x - reach} ${to.y}, ${to.x} ${to.y}`;
}

/** Connections between points. Put them before the nodes, so the nodes paint on top. */
export const Edges = ({ list }: { list: Edge[] }) => (
  <svg className="edges">
    {list.map((edge) => (
      <g key={edge.id} stroke={tone(edge.color ?? "flow")}>
        <path className={`edge-line line-${edge.id}`} d={curve(edge)} />
        <path className={`edge-flow flow-${edge.id}`} d={curve(edge)} />
      </g>
    ))}
  </svg>
);

export function drawEdge(timeline: Timeline, id: string, at: number, dur = 0.7) {
  timeline.to(`.line-${id}`, { pathLength: [0, 1], opacity: [0, 1, 1] }, at, dur, INOUT);
}

/** Dashes travel along the edge for `dur` seconds, as if data were moving. */
export function runEdge(timeline: Timeline, id: string, at: number, dur: number) {
  timeline
    .to(`.flow-${id}`, { opacity: [0, 1] }, at, 0.25)
    .to(`.flow-${id}`, { strokeDashoffset: [0, -Math.round(dur * PIXELS_PER_SECOND)] }, at, dur, "linear")
    .to(`.flow-${id}`, { opacity: [1, 0] }, at + dur, 0.3);
}
