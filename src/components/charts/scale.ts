/**
 * The bit of maths both charts share.
 *
 * A chart library would bring this plus a rendering engine plus an animation system whose easing
 * curves this project is not allowed to use (PLAN.md §3.1). Two charts need about twenty lines of
 * geometry, so here they are.
 */

export interface Plot {
  /** Inner drawing area, after the axis gutters. */
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Axis {
  plot: Plot;
  /** Value at the top of the plot. */
  max: number;
  min: number;
  /** Maps a value to a y coordinate inside the plot. */
  toY: (value: number) => number;
  /** Evenly spaced tick values, top first. */
  ticks: number[];
}

export interface AxisOptions {
  width: number;
  height: number;
  /** Room on the left for the value labels. */
  gutterLeft?: number;
  /** Room at the bottom for the day labels. */
  gutterBottom?: number;
  paddingTop?: number;
  min?: number;
  max: number;
  tickCount?: number;
}

export function buildAxis({
  width,
  height,
  gutterLeft = 26,
  gutterBottom = 22,
  paddingTop = 8,
  min = 0,
  max,
  tickCount = 4,
}: AxisOptions): Axis {
  const plot: Plot = {
    x: gutterLeft,
    y: paddingTop,
    width: Math.max(0, width - gutterLeft),
    height: Math.max(0, height - gutterBottom - paddingTop),
  };

  // A flat series would divide by zero and put every point on the axis line.
  const span = max - min === 0 ? 1 : max - min;

  const toY = (value: number): number =>
    plot.y + plot.height - ((Math.min(max, Math.max(min, value)) - min) / span) * plot.height;

  const ticks: number[] = [];
  for (let index = tickCount; index >= 0; index -= 1) {
    ticks.push(min + (span * index) / tickCount);
  }

  return { plot, max, min, toY, ticks };
}

/**
 * A round number at or above the tallest bar.
 *
 * Bars that reach exactly the top of the plot look clipped, and an axis labelled 7 is harder to
 * read than one labelled 8. Never below `floor`, so an empty week still draws a sensible grid
 * rather than a single line at zero.
 */
export function niceMax(values: number[], floor = 4): number {
  const peak = Math.max(floor, ...values);
  const step = peak <= 8 ? 2 : peak <= 20 ? 5 : 10;
  return Math.ceil(peak / step) * step;
}

/** Evenly spaced band centres across the plot — the x position of each bar or point. */
export function bandCentres(plot: Plot, count: number): number[] {
  if (count === 0) return [];
  const band = plot.width / count;
  return Array.from({ length: count }, (_, index) => plot.x + band * index + band / 2);
}

/**
 * Which labels to actually draw.
 *
 * Thirty day labels on a phone is a grey smear, so a month shows about six. Always keeps the first
 * and last, because those two are what tell you what window you are looking at.
 */
export function labelStride(count: number, maxLabels = 7): number {
  return Math.max(1, Math.ceil(count / maxLabels));
}
