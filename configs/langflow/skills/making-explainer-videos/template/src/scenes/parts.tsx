import type { ReactNode } from "react";
import { film } from "../film.config";
import { type Edge, Edges, Node, type Place, inputOf, outputOf, soft, tone } from "../kit";

const MARGIN = 160;
const WIDTH = 440;
const SIZE = 1.2;
const last = film.parts.length - 1;

/** Where each part's block sits when the parts stand side by side. Works for two to four parts. */
export const partAt = (index: number, y: number): Place => {
  const width = Math.min(WIDTH, (1920 - 2 * MARGIN - last * 80) / film.parts.length);
  const size = (SIZE * width) / WIDTH;
  const step = (1920 - 2 * MARGIN - width) / Math.max(1, last);
  return { x: MARGIN + index * step, y, w: width, size };
};

const links = (y: number): Edge[] =>
  film.parts
    .slice(1)
    .map((_, index) => ({ id: `part${index}`, from: outputOf(partAt(index, y)), to: inputOf(partAt(index + 1, y)) }));

interface PartRowProps {
  y: number;
  /** Text inside each block, or leave it out and use `children` per part. */
  value?: "promise" | "recap";
  focus?: number;
  children?: (index: number) => ReactNode;
}

export function PartRow({ y, value, focus, children }: PartRowProps) {
  return (
    <>
      <Edges list={links(y)} />
      {film.parts.map((part, index) => {
        const focused = focus === index;
        const style =
          focus === undefined
            ? undefined
            : {
                opacity: focused ? 1 : 0.55,
                borderColor: focused ? tone(part.color) : undefined,
                boxShadow: focused ? `0 0 0 7px ${soft(part.color, 20)}` : undefined
              };
        return (
          <Node
            key={part.id}
            id={part.id}
            at={partAt(index, y)}
            title={part.title}
            icon={part.icon}
            color={part.color}
            label={value && part.label}
            value={value && part[value]}
            input={index > 0}
            output={index < last}
            status={focus === undefined || index < focus}
            style={style}
          >
            {children?.(index)}
          </Node>
        );
      })}
    </>
  );
}
