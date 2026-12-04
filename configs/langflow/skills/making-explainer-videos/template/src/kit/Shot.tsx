import type { CSSProperties, ReactNode } from "react";

interface Region {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Framing {
  /** Where the frame sits on the stage. */
  box: Region;
  /** Region of the page to show, in the page's own CSS pixels. The height follows the box. */
  crop: Omit<Region, "h">;
}

interface ShotProps extends Framing {
  id: string;
  /** File in public/img. */
  src: string;
  /** Width of the browser window the screenshot was taken in. */
  pageWidth?: number;
  style?: CSSProperties;
  children?: ReactNode;
}

/** A region of a product screenshot. Animate the frame as .shot-{id}, or the picture inside as .shot-{id} img. */
export function Shot({ id, src, box, crop, pageWidth = 1280, style, children }: ShotProps) {
  const zoom = box.w / crop.w;
  return (
    <div className={`shot shot-${id}`} style={{ left: box.x, top: box.y, width: box.w, height: box.h, ...style }}>
      <img src={`/img/${src}`} alt="" style={{ width: pageWidth * zoom, left: -crop.x * zoom, top: -crop.y * zoom }} />
      {children}
    </div>
  );
}

/** Where a region of the page lands on the stage, to place rings, clicks, and cut-outs exactly over a screenshot. */
export function onStage({ box, crop }: Framing, page: Region): Region {
  const zoom = box.w / crop.w;
  return { x: box.x + (page.x - crop.x) * zoom, y: box.y + (page.y - crop.y) * zoom, w: page.w * zoom, h: page.h * zoom };
}
