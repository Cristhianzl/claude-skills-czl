import { STEP } from "./camera";

const EDGE = 1934;
const HIGH = 460;
const LOW = 620;

/** The dashed line the camera follows from one scene to the next. */
export function Wire({ left, flip }: { left: number; flip: boolean }) {
  const [from, to] = flip ? [LOW, HIGH] : [HIGH, LOW];
  return (
    <svg className="wire" style={{ left: left + EDGE }} width={STEP - EDGE - 14} height={1080}>
      <path d={`M 0 ${from} C 190 ${from}, 162 ${to}, 352 ${to}`} />
    </svg>
  );
}
