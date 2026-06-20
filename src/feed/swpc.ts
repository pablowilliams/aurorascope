import type { KpPoint, SolarWindPoint, SwpcTable } from "./types";

/**
 * Parsers for the NOAA SWPC real-time products. These files are quirky: the
 * plasma and magnetometer feeds are arrays whose FIRST row is a header of column
 * names, values are strings, and gaps appear as null/"". The K-index feed is an
 * array of objects with a capitalised "Kp" key. All parsing is pure and
 * unit-tested; the network lives in poller.ts.
 *
 * SWPC timestamps are UTC but lack a "Z"; we normalise to ISO-UTC before parsing
 * so the browser doesn't interpret them in local time.
 */

/** Parse "YYYY-MM-DD HH:MM:SS(.sss)" (UTC, no zone) to epoch ms. */
export function parseSwpcTime(s: string): number {
  // Accept both space- and T-separated, with or without trailing Z.
  const iso = s.trim().replace(" ", "T").replace(/Z?$/, "Z");
  return Date.parse(iso);
}

function num(v: string | null | undefined): number | null {
  if (v == null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

/** Map a SWPC table's header names to column indices. */
function headerIndex(table: SwpcTable): Record<string, number> {
  const idx: Record<string, number> = {};
  const header = table[0] ?? [];
  header.forEach((name, i) => (idx[name] = i));
  return idx;
}

/** Parse the plasma product (time, density, speed, temperature). */
export function parsePlasma(table: SwpcTable): Map<number, { speed: number | null; density: number | null }> {
  const out = new Map<number, { speed: number | null; density: number | null }>();
  if (!Array.isArray(table) || table.length < 2) return out;
  const h = headerIndex(table);
  for (let i = 1; i < table.length; i++) {
    const row = table[i];
    const t = parseSwpcTime(row[h["time_tag"]]);
    if (!Number.isFinite(t)) continue;
    out.set(t, { speed: num(row[h["speed"]]), density: num(row[h["density"]]) });
  }
  return out;
}

/** Parse the magnetometer product (time, bx, by, bz, lon, lat, bt). */
export function parseMag(table: SwpcTable): Map<number, { bz: number | null; bt: number | null }> {
  const out = new Map<number, { bz: number | null; bt: number | null }>();
  if (!Array.isArray(table) || table.length < 2) return out;
  const h = headerIndex(table);
  for (let i = 1; i < table.length; i++) {
    const row = table[i];
    const t = parseSwpcTime(row[h["time_tag"]]);
    if (!Number.isFinite(t)) continue;
    out.set(t, { bz: num(row[h["bz_gsm"]]), bt: num(row[h["bt"]]) });
  }
  return out;
}

/**
 * Merge plasma + mag products into a single time-sorted solar-wind series.
 * Only timestamps present in BOTH feeds yield a complete point; others are kept
 * with nulls so the series stays continuous for the sparkline.
 */
export function mergeSolarWind(plasma: SwpcTable, mag: SwpcTable): SolarWindPoint[] {
  const p = parsePlasma(plasma);
  const m = parseMag(mag);
  const times = new Set<number>([...p.keys(), ...m.keys()]);
  const out: SolarWindPoint[] = [];
  for (const t of times) {
    const pv = p.get(t);
    const mv = m.get(t);
    out.push({
      time: t,
      speed: pv?.speed ?? null,
      density: pv?.density ?? null,
      bz: mv?.bz ?? null,
      bt: mv?.bt ?? null,
    });
  }
  out.sort((a, b) => a.time - b.time);
  return out;
}

/** The most recent point that has both a speed and a Bz (a "complete" reading). */
export function latestComplete(series: SolarWindPoint[]): SolarWindPoint | null {
  for (let i = series.length - 1; i >= 0; i--) {
    if (series[i].speed != null && series[i].bz != null) return series[i];
  }
  return series.length ? series[series.length - 1] : null;
}

/** Parse the planetary K-index product (array of objects with a "Kp" key). */
export function parseKp(rows: Array<{ time_tag?: string; Kp?: number }>): KpPoint[] {
  if (!Array.isArray(rows)) return [];
  const out: KpPoint[] = [];
  for (const r of rows) {
    if (r == null || typeof r.Kp !== "number") continue;
    const time = r.time_tag ? parseSwpcTime(r.time_tag) : NaN;
    if (!Number.isFinite(time)) continue;
    out.push({ time, kp: r.Kp });
  }
  out.sort((a, b) => a.time - b.time);
  return out;
}

/** Latest Kp value, or null. */
export function latestKp(points: KpPoint[]): number | null {
  return points.length ? points[points.length - 1].kp : null;
}
