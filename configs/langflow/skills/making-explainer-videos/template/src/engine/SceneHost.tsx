import { useAnimate } from "motion/react";
import { useLayoutEffect } from "react";
import { PAN, STEP } from "./camera";
import { Timeline } from "./timeline";
import { timingOf } from "./timing";
import type { Scene } from "./types";

export interface Playback {
  time: number;
  pause: () => void;
}

export function SceneHost({
  scene,
  index,
  onReady
}: {
  scene: Scene;
  index: number;
  onReady: (id: string, playback: Playback) => void;
}) {
  const [scope, animate] = useAnimate<HTMLElement>();
  const { dur, beats } = timingOf(scene.id);
  useLayoutEffect(() => {
    const timeline = new Timeline(dur + PAN);
    scene.build(timeline, beats, scope.current);
    for (const problem of timeline.problems(scope.current)) console.warn(`[${scene.id}] ${problem}`);
    const playback = animate(timeline.build()) as unknown as Playback;
    playback.pause();
    onReady(scene.id, playback);
  }, []);
  return (
    <section ref={scope} className="scene" data-scene={scene.id} style={{ left: index * STEP }}>
      <scene.View beats={beats} />
    </section>
  );
}
