/**
 * Visual scales for the Kp gauge and the storm-severity palette (observatory
 * glow theme: deep midnight, aurora green→violet).
 */

/** Map Kp (0–9) to a gauge sweep angle in radians over a 270° arc. */
export function kpToAngle(kp: number, startRad: number, sweepRad: number): number {
  const t = clamp(kp, 0, 9) / 9;
  return startRad + t * sweepRad;
}

export interface StormColor {
  /** Glow colour for the gauge arc / readouts at this Kp. */
  color: string;
}

/**
 * Kp → colour. Calm is aurora-green; rising activity shifts through teal and
 * violet to a hot magenta at storm levels — all chosen to read on midnight.
 */
export function colorForKp(kp: number): StormColor {
  if (kp >= 8) return { color: "#ff4db8" }; // magenta — severe/extreme
  if (kp >= 6) return { color: "#b06cff" }; // violet — strong/moderate storm
  if (kp >= 5) return { color: "#8a6cff" }; // indigo — minor storm
  if (kp >= 4) return { color: "#36e0d0" }; // teal — active
  return { color: "#5cf2a0" }; // green — quiet
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}
