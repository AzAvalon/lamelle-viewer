// Deep Zoom geometry for deck.gl's TileLayer in an OrthographicView.
//
// World units are pixels of the slide's full resolution. deck.gl's tile zoom z is 0 at full
// resolution, -1 at half, and so on; a tile at zoom z covers tileSize * 2^-z world units. Deep
// Zoom numbers its levels the other way: the last level is the full resolution, level 0 is 1 x 1.

import type { DeepZoom as Pyramid } from "lamelle";

/** The geometry of a Deep Zoom pyramid: what these functions need of lamelle's `DeepZoom`. */
export type DeepZoom = Pick<Pyramid, "levels" | "tiles" | "tileSize" | "overlap">;

export interface TileRef {
  level: number;
  col: number;
  row: number;
}

/** The index of the last (full resolution) Deep Zoom level. */
export function topLevel(dz: DeepZoom): number {
  return dz.levels.length - 1;
}

/** The Deep Zoom tile at deck.gl's tile index, or null outside the pyramid. */
export function tileRef(dz: DeepZoom, index: { x: number; y: number; z: number }): TileRef | null {
  const level = topLevel(dz) + index.z;
  if (!Number.isInteger(level) || level < 0 || level >= dz.levels.length) return null;
  const [cols, rows] = dz.tiles[level];
  const { x: col, y: row } = index;
  if (col < 0 || row < 0 || col >= cols || row >= rows) return null;
  return { level, col, row };
}

/**
 * The world rectangle `[left, top, right, bottom]` a tile's image covers. The image includes the
 * tile's overlap: `overlap` pixels on every side that has a neighbour.
 */
export function tileBounds(
  dz: DeepZoom,
  ref: TileRef,
  width: number,
  height: number,
): [number, number, number, number] {
  const scale = 2 ** (topLevel(dz) - ref.level);
  const x0 = ref.col * dz.tileSize - (ref.col > 0 ? dz.overlap : 0);
  const y0 = ref.row * dz.tileSize - (ref.row > 0 ? dz.overlap : 0);
  return [x0 * scale, y0 * scale, (x0 + width) * scale, (y0 + height) * scale];
}

/** The zoom that fits a `width` x `height` slide in a `viewWidth` x `viewHeight` view. */
export function fitZoom(
  width: number,
  height: number,
  viewWidth: number,
  viewHeight: number,
): number {
  if (width <= 0 || height <= 0 || viewWidth <= 0 || viewHeight <= 0) return 0;
  return Math.log2(Math.min(viewWidth / width, viewHeight / height));
}
