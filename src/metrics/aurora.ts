/**
 * Aurora & geomagnetic-storm math.
 *
 * The dominant driver of auroral activity is the southward component of the
 * interplanetary magnetic field (negative Bz): when the IMF points south it
 * reconnects with Earth's field and dumps energy into the magnetosphere. Solar
 * wind speed modulates how hard it's driven. We fold both into a 0–1 "aurora
 * index" — a transparent proxy, not a physical model — and map the planetary
 * K-index onto NOAA's G-scale for storm severity.
 */

/**
 * Aurora drive index in [0,1]. Northward IMF (Bz ≥ 0) contributes nothing from
 * the field term; speed always contributes a little because a fast wind raises
 * baseline activity. Weighted 60% Bz / 40% speed.
 */
export function auroraIndex(bz: number | null, speed: number | null): number {
  const bzTerm = bz != null && bz < 0 ? clamp01(-bz / 15) : 0; // -15nT → full
  const speedTerm = speed != null ? clamp01((speed - 300) / 500) : 0; // 300→800 km/s
  return clamp01(bzTerm * 0.6 + speedTerm * 0.4);
}

export interface StormLevel {
  /** NOAA G-scale key: g0 (none) through g5 (extreme). */
  key: "g0" | "g1" | "g2" | "g3" | "g4" | "g5";
  /** Short label. */
  label: string;
  /** Plain description for the announcement. */
  description: string;
}

/** Map Kp (0–9) onto the NOAA geomagnetic storm G-scale. */
export function stormLevel(kp: number): StormLevel {
  if (kp >= 9) return { key: "g5", label: "G5", description: "Extreme geomagnetic storm" };
  if (kp >= 8) return { key: "g4", label: "G4", description: "Severe geomagnetic storm" };
  if (kp >= 7) return { key: "g3", label: "G3", description: "Strong geomagnetic storm" };
  if (kp >= 6) return { key: "g2", label: "G2", description: "Moderate geomagnetic storm" };
  if (kp >= 5) return { key: "g1", label: "G1", description: "Minor geomagnetic storm" };
  return { key: "g0", label: "G0", description: "No storm" };
}

/**
 * Rough equatorward edge of the auroral oval as a viewing latitude — higher Kp
 * pushes aurora toward the equator. Returns approximate geomagnetic latitude
 * (degrees) at which aurora may be overhead. Purely indicative.
 */
export function auroraViewingLatitude(kp: number): number {
  // Kp 0 ≈ 66°, dropping ~2° per Kp step (a commonly cited rule of thumb).
  return Math.round(66 - clamp(kp, 0, 9) * 2);
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}
function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}
