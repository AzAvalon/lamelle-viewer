import type { DeepZoom } from "lamelle";
import { describe, expect, it } from "vitest";
import { fitZoom, tileBounds, tileRef, topLevel } from "../src/lib/deepzoom";

// a 1000 x 600 slide, tiles of 254 with an overlap of 1: levels down to 1 x 1
function deepZoom(width: number, height: number, tileSize = 254, overlap = 1): DeepZoom {
  const levels: Array<[number, number]> = [];
  let [w, h] = [width, height];
  for (;;) {
    levels.unshift([w, h]);
    if (w === 1 && h === 1) break;
    [w, h] = [Math.max(1, Math.ceil(w / 2)), Math.max(1, Math.ceil(h / 2))];
  }
  const tiles = levels.map(([lw, lh]) => [
    Math.ceil(lw / tileSize),
    Math.ceil(lh / tileSize),
  ]) as Array<[number, number]>;
  return { tileSize, overlap, limitBounds: false, composedLevels: false, levels, tiles };
}

describe("tileRef", () => {
  const dz = deepZoom(1000, 600);

  it("maps zoom 0 to the full resolution", () => {
    expect(topLevel(dz)).toBe(10);
    expect(tileRef(dz, { x: 3, y: 2, z: 0 })).toEqual({ level: 10, col: 3, row: 2 });
  });

  it("maps negative zooms to coarser levels", () => {
    expect(tileRef(dz, { x: 0, y: 0, z: -2 })).toEqual({ level: 8, col: 0, row: 0 });
    expect(tileRef(dz, { x: 0, y: 0, z: -10 })).toEqual({ level: 0, col: 0, row: 0 });
  });

  it("is null outside the pyramid", () => {
    expect(tileRef(dz, { x: 4, y: 0, z: 0 })).toBeNull();
    expect(tileRef(dz, { x: 0, y: 3, z: 0 })).toBeNull();
    expect(tileRef(dz, { x: 0, y: 0, z: -11 })).toBeNull();
    expect(tileRef(dz, { x: 0, y: 0, z: 1 })).toBeNull();
    expect(tileRef(dz, { x: -1, y: 0, z: 0 })).toBeNull();
  });
});

describe("tileBounds", () => {
  const dz = deepZoom(1000, 600);

  it("places a full-resolution tile with its overlap", () => {
    // tile (1, 1): pixels 254..508 plus one on each side
    expect(tileBounds(dz, { level: 10, col: 1, row: 1 }, 256, 256)).toEqual([253, 253, 509, 509]);
    // the first tile has no overlap on its left and top
    expect(tileBounds(dz, { level: 10, col: 0, row: 0 }, 255, 255)).toEqual([0, 0, 255, 255]);
  });

  it("scales a coarser level's tile to full-resolution pixels", () => {
    // level 9 is half the resolution: its tile (1, 0) starts at 2 * (254 - 1)
    expect(tileBounds(dz, { level: 9, col: 1, row: 0 }, 247, 255)).toEqual([506, 0, 1000, 510]);
  });
});

describe("fitZoom", () => {
  it("fits the limiting side", () => {
    expect(fitZoom(1000, 600, 500, 600)).toBe(-1);
    expect(fitZoom(1000, 500, 1000, 1000)).toBe(0);
    expect(fitZoom(0, 600, 500, 600)).toBe(0);
  });
});
