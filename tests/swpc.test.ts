import { describe, it, expect } from "vitest";
import {
  parseSwpcTime,
  parsePlasma,
  parseMag,
  mergeSolarWind,
  latestComplete,
  parseKp,
  latestKp,
} from "../src/feed/swpc";

describe("parseSwpcTime", () => {
  it("treats the space-separated stamp as UTC", () => {
    const t = parseSwpcTime("2026-06-20 14:39:00.000");
    expect(t).toBe(Date.parse("2026-06-20T14:39:00.000Z"));
  });
  it("also accepts the ISO T form from the Kp feed", () => {
    expect(parseSwpcTime("2026-06-13T03:00:00")).toBe(Date.parse("2026-06-13T03:00:00Z"));
  });
});

const plasma = [
  ["time_tag", "density", "speed", "temperature"],
  ["2026-06-20 14:39:00.000", "7.81", "399.1", "80410"],
  ["2026-06-20 14:40:00.000", "", "401.0", "80000"],
];
const mag = [
  ["time_tag", "bx_gsm", "by_gsm", "bz_gsm", "lon_gsm", "lat_gsm", "bt"],
  ["2026-06-20 14:39:00.000", "-0.17", "5.52", "-2.91", "91.72", "27.80", "6.24"],
  ["2026-06-20 14:40:00.000", "-0.48", "5.54", "3.02", "94.99", "28.52", "6.29"],
];

describe("plasma/mag parsers", () => {
  it("maps columns by header name and coerces numbers", () => {
    const p = parsePlasma(plasma);
    const t = parseSwpcTime("2026-06-20 14:39:00.000");
    expect(p.get(t)).toEqual({ speed: 399.1, density: 7.81 });
  });
  it("represents empty cells as null", () => {
    const p = parsePlasma(plasma);
    const t = parseSwpcTime("2026-06-20 14:40:00.000");
    expect(p.get(t)?.density).toBeNull();
  });
  it("reads bz and bt from the mag table", () => {
    const m = parseMag(mag);
    const t = parseSwpcTime("2026-06-20 14:39:00.000");
    expect(m.get(t)).toEqual({ bz: -2.91, bt: 6.24 });
  });
});

describe("mergeSolarWind", () => {
  it("joins plasma + mag by timestamp, sorted ascending", () => {
    const s = mergeSolarWind(plasma, mag);
    expect(s).toHaveLength(2);
    expect(s[0].bz).toBe(-2.91);
    expect(s[0].speed).toBe(399.1);
    expect(s[0].time).toBeLessThan(s[1].time);
  });
  it("latestComplete returns the newest fully-populated point", () => {
    const s = mergeSolarWind(plasma, mag);
    const c = latestComplete(s);
    expect(c?.bz).toBe(3.02);
    expect(c?.speed).toBe(401.0);
  });
});

describe("parseKp", () => {
  it("parses objects with a Kp key and sorts by time", () => {
    const pts = parseKp([
      { time_tag: "2026-06-13T06:00:00", Kp: 2.67 },
      { time_tag: "2026-06-13T00:00:00", Kp: 3.0 },
    ]);
    expect(pts.map((p) => p.kp)).toEqual([3.0, 2.67]);
    expect(latestKp(pts)).toBe(2.67);
  });
  it("skips rows without a numeric Kp", () => {
    expect(parseKp([{ time_tag: "2026-06-13T06:00:00" }])).toEqual([]);
    expect(latestKp([])).toBeNull();
  });
});
