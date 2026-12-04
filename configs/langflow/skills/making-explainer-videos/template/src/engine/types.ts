import type { ReactNode } from "react";
import type { Timeline } from "./timeline";

/** One narrated sentence: when it starts inside its scene, and how long the voice takes, in seconds. */
export interface Beat {
  at: number;
  dur: number;
  text: string;
}
export type Beats = Record<string, Beat>;

export interface Scene {
  /** Must match an id in script.json. */
  id: string;
  /** Index into film.config.ts parts; lights up the progress map. Leave out for the intro, chapters, and outro. */
  part?: number;
  View: (props: { beats: Beats }) => ReactNode;
  build: (timeline: Timeline, beats: Beats, root: HTMLElement) => void;
}

export interface SceneTiming {
  id: string;
  start: number;
  dur: number;
  beats: Beats;
}

declare global {
  interface Window {
    __seek?: (seconds: number) => Promise<void>;
  }
}
