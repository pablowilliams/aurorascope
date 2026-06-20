import { mergeSolarWind, parseKp } from "./swpc";
import type { KpPoint, SolarWindPoint } from "./types";

const BASE = "https://services.swpc.noaa.gov";
const PLASMA = `${BASE}/products/solar-wind/plasma-2-hour.json`;
const MAG = `${BASE}/products/solar-wind/mag-2-hour.json`;
const KP = `${BASE}/products/noaa-planetary-k-index.json`;

export type FeedStatus = "connecting" | "live" | "stalled";

export interface SpaceWeather {
  wind: SolarWindPoint[];
  kp: KpPoint[];
}

export interface PollerCallbacks {
  onData: (data: SpaceWeather) => void;
  onStatus: (status: FeedStatus) => void;
}

/**
 * Polls the three NOAA SWPC products on an interval and emits a merged snapshot.
 * Ingestion is decoupled from rendering: we hand the caller data; the rAF loop
 * owns the canvas. SWPC updates roughly each minute, so a 60s poll is plenty.
 */
export class SwpcFeed {
  private timer: ReturnType<typeof setInterval> | null = null;
  private aborter: AbortController | null = null;

  constructor(
    private readonly cb: PollerCallbacks,
    private readonly intervalMs = 60_000,
  ) {}

  start(): void {
    this.cb.onStatus("connecting");
    void this.poll();
    this.timer = setInterval(() => void this.poll(), this.intervalMs);
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.aborter?.abort();
  }

  private async poll(): Promise<void> {
    this.aborter?.abort();
    this.aborter = new AbortController();
    const signal = this.aborter.signal;
    try {
      const [plasma, mag, kp] = await Promise.all([
        fetchJson(PLASMA, signal),
        fetchJson(MAG, signal),
        fetchJson(KP, signal),
      ]);
      this.cb.onData({
        wind: mergeSolarWind(plasma, mag),
        kp: parseKp(kp),
      });
      this.cb.onStatus("live");
    } catch (err) {
      if ((err as Error)?.name === "AbortError") return;
      this.cb.onStatus("stalled");
    }
  }
}

async function fetchJson(url: string, signal: AbortSignal): Promise<never> {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as never;
}
