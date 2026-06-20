import { describe, it, expect } from "vitest";
import { kpToAngle, colorForKp } from "../src/metrics/scale";

describe("kpToAngle", () => {
  const start = 0;
  const sweep = Math.PI; // 180° for an easy check
  it("maps Kp 0 to the start and Kp 9 to the full sweep", () => {
    expect(kpToAngle(0, start, sweep)).toBeCloseTo(0, 9);
    expect(kpToAngle(9, start, sweep)).toBeCloseTo(Math.PI, 9);
  });
  it("is monotonic and clamps out-of-range Kp", () => {
    expect(kpToAngle(4.5, start, sweep)).toBeCloseTo(Math.PI / 2, 9);
    expect(kpToAngle(-3, start, sweep)).toBe(0);
    expect(kpToAngle(20, start, sweep)).toBeCloseTo(Math.PI, 9);
  });
});

describe("colorForKp", () => {
  it("returns a valid 6-digit hex across the whole range", () => {
    for (const kp of [0, 3, 4, 5, 6, 7, 8, 9]) {
      expect(colorForKp(kp).color).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });
  it("shifts colour between quiet and storm", () => {
    expect(colorForKp(1).color).not.toBe(colorForKp(8).color);
  });
});
