import { timingOf } from "./timing";
import type { Scene } from "./types";

/** Distance between neighboring scenes on the long canvas; wider than the 1920 px frame, so a gap shows during the pan. */
export const STEP = 2300;
/** Seconds the camera takes to travel from one scene to the next. */
export const PAN = 0.95;

export const clamp = (value: number) => Math.min(1, Math.max(0, value));
const easeInOutCubic = (p: number) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);

export function cameraX(scenes: Scene[], seconds: number): number {
  return scenes.slice(1).reduce((x, scene) => {
    const departure = timingOf(scene.id).start - PAN / 2;
    return x + STEP * easeInOutCubic(clamp((seconds - departure) / PAN));
  }, 0);
}
