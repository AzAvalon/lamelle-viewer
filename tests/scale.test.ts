import { describe, expect, it } from "vitest";
import { scaleBar } from "../src/lib/scale";

describe("scaleBar", () => {
  it("picks a round length that fits", () => {
    // 0.25 µm/px at full resolution: 120 px are 30 µm, the bar is 20 µm (80 px)
    expect(scaleBar(0.25, 0)).toEqual({ px: 80, label: "20 µm" });
  });

  it("follows the zoom", () => {
    // zoomed out 4 times: 1 µm per screen pixel, 100 µm in 100 px
    expect(scaleBar(0.25, -2)).toEqual({ px: 100, label: "100 µm" });
    // far out: millimetres
    expect(scaleBar(0.5, -6)?.label).toBe("2 mm");
  });

  it("is null without a resolution", () => {
    expect(scaleBar(0, 0)).toBeNull();
    expect(scaleBar(Number.NaN, 0)).toBeNull();
  });
});
