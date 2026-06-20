import type { FeedStatus } from "../feed/poller";
import type { SolarWindPoint } from "../feed/types";
import { auroraIndex, auroraViewingLatitude, stormLevel } from "../metrics/aurora";

/**
 * Readout HUD plus the accessible announcement backbone. The gauge and curtain
 * are decorative canvases invisible to screen readers, so the polite
 * role="status" region is the real text equivalent: it announces storm-level
 * transitions ("Now G2, moderate geomagnetic storm") and notable swings in the
 * aurora index — debounced so it never floods assistive tech.
 */
export class Hud {
  private lastStorm: string | null = null;
  private lastAnnounce = 0;
  private pending: string | null = null;
  private prevStatus: FeedStatus | null = null;

  constructor(
    private readonly els: {
      kp: HTMLElement;
      storm: HTMLElement;
      aurora: HTMLElement;
      speed: HTMLElement;
      density: HTMLElement;
      bz: HTMLElement;
      bt: HTMLElement;
      latitude: HTMLElement;
      status: HTMLElement;
      live: HTMLElement;
      connLive: HTMLElement;
    },
  ) {}

  updateStatus(status: FeedStatus): void {
    const label = labelFor(status);
    this.els.status.textContent = label;
    this.els.status.dataset.state = status;
    this.els.status.setAttribute("aria-label", `Connection status: ${label}`);

    // Announce connection FAILURE/recovery only (steady "Live" stays silent), so
    // a screen-reader user is never left trusting stale data during an outage.
    if (status === "stalled" && this.prevStatus !== "stalled") {
      this.els.connLive.textContent =
        "Connection lost. Data may be out of date. Reconnecting…";
    } else if (status === "live" && this.prevStatus && this.prevStatus !== "live") {
      this.els.connLive.textContent = "Reconnected. Data is live again.";
    }
    this.prevStatus = status;
  }

  update(latest: SolarWindPoint | null, kp: number | null, now: number): void {
    const idx = auroraIndex(latest?.bz ?? null, latest?.speed ?? null);

    this.els.kp.textContent = kp == null ? "—" : kp.toFixed(kp % 1 === 0 ? 0 : 1);
    this.els.aurora.textContent = `${Math.round(idx * 100)}%`;
    this.els.speed.textContent = fmt(latest?.speed ?? null, 0, " km/s");
    this.els.density.textContent = fmt(latest?.density ?? null, 1, " p/cm³");
    this.els.bz.textContent = fmt(latest?.bz ?? null, 1, " nT");
    this.els.bt.textContent = fmt(latest?.bt ?? null, 1, " nT");

    if (kp != null) {
      const s = stormLevel(kp);
      this.els.storm.textContent = `${s.label} · ${s.description}`;
      this.els.storm.dataset.level = s.key;
      this.els.latitude.textContent = `≥ ${auroraViewingLatitude(kp)}° geomag.`;

      if (this.lastStorm !== null && s.key !== this.lastStorm) {
        this.pending =
          s.key === "g0"
            ? "Geomagnetic conditions have returned to quiet."
            : `${s.label}. ${s.description}. Aurora possible at lower latitudes.`;
      }
      this.lastStorm = s.key;
    }

    this.flush(now);
  }

  /** Emit a queued announcement if the debounce window has passed. */
  flush(now: number): void {
    if (this.pending == null) return;
    if (now - this.lastAnnounce < 5000) return;
    if (this.pending === this.els.live.textContent) {
      this.pending = null;
      return;
    }
    this.lastAnnounce = now;
    this.els.live.textContent = this.pending;
    this.pending = null;
  }
}

function fmt(v: number | null, dp: number, unit: string): string {
  return v == null ? "—" : `${v.toFixed(dp)}${unit}`;
}

function labelFor(status: FeedStatus): string {
  switch (status) {
    case "connecting":
      return "Connecting…";
    case "live":
      return "Live";
    case "stalled":
      return "Reconnecting…";
  }
}
