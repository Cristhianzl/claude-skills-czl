import { type Tone, tone } from "./tone";

export const Avatar = ({ name, color, size = 52 }: { name: string; color: Tone; size?: number }) => (
  <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.42, background: tone(color) }}>
    {name[0]}
  </span>
);
