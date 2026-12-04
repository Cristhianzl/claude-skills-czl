import { useLayoutEffect, useRef } from "react";
import { film } from "../film.config";
import { scenes } from "../scenes";
import { PAN, STEP, cameraX, clamp } from "./camera";
import { ProgressMap } from "./ProgressMap";
import { type Playback, SceneHost } from "./SceneHost";
import { timingOf } from "./timing";
import { Wire } from "./Wire";

const GRID = 40;
const nextFrame = () => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())));

/** 1 while a scene of a part is on screen, fading at the edges of that part. */
function mapOpacity(index: number, seconds: number): number {
  const part = scenes[index].part;
  const { start, dur } = timingOf(scenes[index].id);
  const fadeIn = scenes[index - 1]?.part === part ? 1 : clamp((seconds - start - 0.3) / 0.4);
  const fadeOut = scenes[index + 1]?.part === part ? 1 : clamp((start + dur - 0.3 - seconds) / 0.4);
  return Math.min(fadeIn, fadeOut);
}

export function Film() {
  const world = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const map = useRef<HTMLDivElement>(null);
  const playbacks = useRef(new Map<string, Playback>());

  useLayoutEffect(() => {
    const sections = scenes.map((scene) => world.current!.querySelector<HTMLElement>(`[data-scene="${scene.id}"]`)!);
    const steps = [...map.current!.querySelectorAll<HTMLElement>("li")];

    const seekScene = (index: number, seconds: number) => {
      const { start, dur } = timingOf(scenes[index].id);
      const visible = seconds >= start - PAN && seconds <= start + dur + PAN;
      sections[index].style.display = visible ? "block" : "none";
      if (visible) playbacks.current.get(scenes[index].id)!.time = Math.max(0, Math.min(seconds - start, dur + PAN - 0.001));
    };

    window.__seek = (seconds: number) => {
      const x = cameraX(scenes, seconds);
      world.current!.style.transform = `translate3d(${-x}px, 0, 0)`;
      grid.current!.style.backgroundPositionX = `${-(x % GRID)}px`;
      scenes.forEach((_, index) => seekScene(index, seconds));

      const current = scenes.findIndex(
        ({ id }) => seconds >= timingOf(id).start && seconds < timingOf(id).start + timingOf(id).dur
      );
      const part = scenes[current]?.part;
      map.current!.style.opacity = part === undefined ? "0" : String(mapOpacity(current, seconds));
      steps.forEach((step, index) => {
        step.className = part === undefined || index > part ? "" : index === part ? "now" : "past";
      });
      return nextFrame();
    };
  }, []);

  return (
    <main className="film">
      <div ref={grid} className="grid" />
      <div ref={world} className="world">
        {scenes.map((scene, index) => (
          <SceneHost key={scene.id} scene={scene} index={index} onReady={(id, playback) => playbacks.current.set(id, playback)} />
        ))}
        {scenes.slice(1).map((scene, index) => (
          <Wire key={scene.id} left={index * STEP} flip={index % 2 === 1} />
        ))}
      </div>
      <ProgressMap ref={map} labels={film.parts.map((part) => part.title)} />
    </main>
  );
}
