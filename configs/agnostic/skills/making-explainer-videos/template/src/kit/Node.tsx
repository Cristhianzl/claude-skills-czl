import { Check, type LucideIcon } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { type Tone, soft, tone } from "./tone";

const HANDLE_Y = 104;
const HANDLE_OUT = 11;

export interface Point {
  x: number;
  y: number;
}
export interface Place extends Point {
  w: number;
  /** Scales the text and spacing inside the block. 1 fits a busy canvas; 1.2 or more when there are few blocks. */
  size?: number;
}
const handleY = ({ size = 1 }: Place) => HANDLE_Y * size;
export const inputOf = (node: Place): Point => ({ x: node.x - HANDLE_OUT, y: node.y + handleY(node) });
export const outputOf = (node: Place): Point => ({ x: node.x + node.w + HANDLE_OUT, y: node.y + handleY(node) });

interface NodeProps {
  id: string;
  at: Place;
  title: string;
  icon: LucideIcon;
  color: Tone;
  label?: string;
  value?: ReactNode;
  input?: boolean;
  output?: boolean;
  status?: boolean;
  style?: CSSProperties;
  children?: ReactNode;
}

/** A block on a canvas. Animate it as .node-{id}, its value as .value-{id}, and its check as .done-{id}. */
export function Node({
  id,
  at,
  title,
  icon: Icon,
  color,
  label,
  value,
  input,
  output,
  status = true,
  style,
  children
}: NodeProps) {
  return (
    <div
      className={`node node-${id}`}
      style={{ "--size": at.size ?? 1, left: at.x, top: at.y, width: at.w, ...style } as CSSProperties}
    >
      <div className="node-head">
        <span className="tile" style={{ background: soft(color), color: tone(color) }}>
          <Icon />
        </span>
        {title}
        {status && (
          <span className={`node-done done-${id}`}>
            <Check strokeWidth={2.6} />
          </span>
        )}
      </div>
      <div className="node-body">
        {label && (
          <div>
            <div className="node-label">{label}</div>
            <div className={`node-value value-${id}`}>{value}</div>
          </div>
        )}
        {children}
      </div>
      {input && <span className="handle" style={{ left: -HANDLE_OUT, top: handleY(at), background: tone(color) }} />}
      {output && <span className="handle" style={{ right: -HANDLE_OUT, top: handleY(at), background: tone(color) }} />}
    </div>
  );
}
