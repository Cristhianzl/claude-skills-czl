import timing from "../timing.json";
import type { SceneTiming } from "./types";

const all = timing.scenes as unknown as SceneTiming[];
const byId = new Map(all.map((scene) => [scene.id, scene]));

export function timingOf(id: string): SceneTiming {
  const found = byId.get(id);
  if (!found) throw new Error(`Scene "${id}" is not in timing.json. Add it to script.json and run "npm run narrate".`);
  return found;
}
