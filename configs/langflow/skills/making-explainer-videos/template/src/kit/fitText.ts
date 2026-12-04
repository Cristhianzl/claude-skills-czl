const STAGE_TEXT_WIDTH = 1680;
const AVERAGE_LETTER = 0.54;

/** The largest font size, up to `max`, that keeps one line of display text inside the margins. */
export const fitText = (text: string, max: number) =>
  Math.min(max, Math.floor(STAGE_TEXT_WIDTH / (text.length * AVERAGE_LETTER)));
