import { Clapperboard, type LucideIcon, PenLine, Shapes } from "lucide-react";
import type { Tone } from "./kit/tone";

interface Part {
  id: string;
  title: string;
  icon: LucideIcon;
  color: Tone;
  /** Shown inside the block in the intro and the outro. */
  label: string;
  promise: string;
  recap: string;
  /** One line per scene of this part, shown on its chapter card. */
  items: string[];
  /** Who drags this block in during the intro. */
  cursor: string;
}

interface FilmConfig {
  brand: string;
  headline: string;
  closing: string;
  /** Button that "You" presses in the outro. Leave it out when the product has no such moment. */
  action?: string;
  /** Opening screenshot in public/img, and the width of the window it was taken in. */
  hero: { src: string; pageWidth: number };
  parts: Part[];
}

export const film: FilmConfig = {
  brand: "Explainer",
  headline: "How this video is made",
  closing: "Now make yours.",
  action: "Render",
  hero: { src: "example-screen.png", pageWidth: 1920 },
  parts: [
    {
      id: "write",
      title: "Write",
      icon: PenLine,
      color: "primary",
      label: "Start with",
      promise: "What you want to say",
      recap: "A clear script",
      items: ["Script and voice"],
      cursor: "Writer"
    },
    {
      id: "animate",
      title: "Animate",
      icon: Shapes,
      color: "success",
      label: "Turn it into",
      promise: "Something to watch",
      recap: "One picture per idea",
      items: ["Blocks and cursors", "Real screens"],
      cursor: "Designer"
    },
    {
      id: "render",
      title: "Render",
      icon: Clapperboard,
      color: "warning",
      label: "End with",
      promise: "One video file",
      recap: "A careful look",
      items: ["One sheet of frames", "Many browsers at once"],
      cursor: "Editor"
    }
  ]
};
