import { describe, it, expect } from "vitest";
import {
  auroraIndex,
  stormLevel,
  auroraViewingLatitude,
} from "../src/metrics/aurora";

describe("auroraIndex", () => {
  it("is zero for northward IMF and slow wind", () => {
    expect(auroraIndex(5, 300)).toBe(0);
  });
  it("rises as Bz turns more southward", () => {
    expect(auroraIndex(-10, 400)).toBeGreaterThan(auroraIndex(-2, 400));
  });
  it("rises with solar wind speed", () => {
    expect(auroraIndex(-5, 700)).toBeGreaterThan(auroraIndex(-5, 350));
  });
  it("saturates at 1 for extreme drivers", () => {
    expect(auroraIndex(-40, 1200)).toBe(1);
  });
  it("handles nulls as no contribution", () => {
    expect(auroraIndex(null, null)).toBe(0);
    expect(auroraIndex(null, 800)).toBeGreaterThan(0);
  });
});

describe("stormLevel", () => {
  it("maps Kp onto the NOAA G-scale", () => {
    expect(stormLevel(2).key).toBe("g0");
    expect(stormLevel(5).key).toBe("g1");
    expect(stormLevel(6).key).toBe("g2");
    expect(stormLevel(7).key).toBe("g3");
    expect(stormLevel(8).key).toBe("g4");
    expect(stormLevel(9).key).toBe("g5");
  });
});

describe("auroraViewingLatitude", () => {
  it("pushes the oval equatorward as Kp climbs", () => {
    expect(auroraViewingLatitude(0)).toBe(66);
    expect(auroraViewingLatitude(9)).toBeLessThan(auroraViewingLatitude(0));
  });
});
