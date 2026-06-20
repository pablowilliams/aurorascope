// Shared types for the NOAA SWPC space-weather feed.

/** One solar-wind sample (merged plasma + magnetic field at the same instant). */
export interface SolarWindPoint {
  /** Epoch milliseconds. */
  time: number;
  /** Bulk flow speed, km/s. */
  speed: number | null;
  /** Proton density, particles/cm³. */
  density: number | null;
  /** North–south IMF component (GSM), nT. NEGATIVE (southward) drives aurora. */
  bz: number | null;
  /** Total field magnitude, nT. */
  bt: number | null;
}

/** One planetary K-index estimate. */
export interface KpPoint {
  /** Epoch milliseconds. */
  time: number;
  /** Kp, 0–9 (may be fractional, e.g. 3.67). */
  kp: number;
}

/** SWPC "products" files are header-row + data-rows arrays of strings. */
export type SwpcTable = string[][];
