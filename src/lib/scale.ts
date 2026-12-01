// A scale bar: a round length in micrometres and its width on screen.

export interface ScaleBar {
  /** Width on screen, in CSS pixels. */
  px: number;
  label: string;
}

/**
 * The longest round length (1, 2 or 5 times a power of ten, in µm) at most `maxPx` wide on
 * screen, for a slide of `mpp` µm per pixel at full resolution seen at deck.gl zoom `zoom`.
 */
export function scaleBar(mpp: number, zoom: number, maxPx = 120): ScaleBar | null {
  if (!(mpp > 0) || !Number.isFinite(mpp) || !Number.isFinite(zoom)) return null;
  const umPerPx = mpp / 2 ** zoom;
  const longest = maxPx * umPerPx;
  const power = 10 ** Math.floor(Math.log10(longest));
  const step = [5, 2, 1].find((s) => s * power <= longest) ?? 1;
  const um = step * power;
  return { px: um / umPerPx, label: formatLength(um) };
}

function formatLength(um: number): string {
  if (um >= 1000) return `${round(um / 1000)} mm`;
  if (um >= 1) return `${round(um)} µm`;
  return `${round(um * 1000)} nm`;
}

function round(v: number): string {
  return String(Number(v.toPrecision(3)));
}
