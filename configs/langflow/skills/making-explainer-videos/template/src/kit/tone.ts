export type Tone = "primary" | "success" | "flow" | "warning" | "danger" | "accent" | "muted" | "fg";
type Token = Tone | "bg" | "card" | "raised" | "border" | "border-strong";

export const tone = (name: Token) => `var(--${name})`;
export const soft = (name: Tone, percent = 17) => `color-mix(in oklab, var(--${name}) ${percent}%, transparent)`;

/** A token as rgb(). Motion interpolates numbers, so animated colors need this instead of tone(). */
export function rgb(name: Token): string {
  const probe = document.createElement("i");
  probe.style.color = tone(name);
  document.body.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color;
}
