import type { ReactNode } from "react";
import type { Timeline } from "../engine/timeline";

/** Scene title with one line under it that changes as the narration moves on. */
export const Heading = ({ title, captions }: { title: string; captions: ReactNode[] }) => (
  <>
    <h1 className="title">{title}</h1>
    {captions.map((caption, index) => (
      <p key={index} className={`caption caption-${index}`}>
        {caption}
      </p>
    ))}
  </>
);

export function playCaptions(timeline: Timeline, starts: number[]) {
  starts.forEach((at, index) => {
    timeline.to(`.caption-${index}`, { opacity: [0, 1], y: [14, 0] }, at, 0.45);
    const next = starts[index + 1];
    if (next !== undefined) timeline.to(`.caption-${index}`, { opacity: [1, 0], y: [0, -12] }, next - 0.22, 0.25, "easeIn");
  });
}
