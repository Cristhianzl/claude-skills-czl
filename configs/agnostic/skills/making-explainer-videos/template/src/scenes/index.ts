import type { Scene } from "../engine/types";
import { blocks } from "./blocks";
import { chapter } from "./chapter";
import { intro } from "./intro";
import { outro } from "./outro";
import { render } from "./render";
import { review } from "./review";
import { screens } from "./screens";
import { voice } from "./voice";

/** Same order as script.json. */
export const scenes: Scene[] = [intro, chapter(0), voice, chapter(1), blocks, screens, chapter(2), review, render, outro];
