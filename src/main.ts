import { SwpcFeed, type FeedStatus, type SpaceWeather } from "./feed/poller";
import { latestComplete, latestKp } from "./feed/swpc";
import type { SolarWindPoint } from "./feed/types";
import { auroraIndex } from "./metrics/aurora";
import { colorForKp } from "./metrics/scale";
import { KpGauge } from "./render/gauge";
import { AuroraCurtain } from "./render/curtain";
import { Sparkline } from "./render/sparkline";
import { Hud } from "./ui/hud";
import { Controls } from "./ui/controls";

/**
 * Entry point. Two independent clocks: data refresh (SWPC poll, 60s) drives the
 * gauge, sparklines, and HUD text; a separate rAF loop animates ONLY the
 * decorative aurora curtain and is the only thing "Pause" / reduced-motion
 * stops — so the readouts stay live even when motion is off.
 */

const $ = <T extends HTMLElement>(id: string): T => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`missing #${id}`);
  return el as T;
};

function sizeCanvas(canvas: HTMLCanvasElement): void {
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = Math.max(1, Math.floor(rect.width * dpr));
  canvas.height = Math.max(1, Math.floor(rect.height * dpr));
  const ctx = canvas.getContext("2d");
  if (ctx) ctx.scale(dpr, dpr);
}

function main(): void {
  const gaugeCanvas = $("kp-gauge") as HTMLCanvasElement;
  const curtainCanvas = $("curtain") as HTMLCanvasElement;
  const bzCanvas = $("bz-spark") as HTMLCanvasElement;
  const speedCanvas = $("speed-spark") as HTMLCanvasElement;
  [gaugeCanvas, curtainCanvas, bzCanvas, speedCanvas].forEach(sizeCanvas);

  const gauge = new KpGauge(gaugeCanvas);
  const curtain = new AuroraCurtain(curtainCanvas);
  const bzSpark = new Sparkline(bzCanvas);
  const speedSpark = new Sparkline(speedCanvas);

  const hud = new Hud({
    kp: $("kp-val"),
    storm: $("storm"),
    aurora: $("aurora-index"),
    speed: $("wind-speed"),
    density: $("wind-density"),
    bz: $("imf-bz"),
    bt: $("imf-bt"),
    latitude: $("view-lat"),
    status: $("status-badge"),
    live: $("live-region"),
    connLive: $("conn-live-region"),
  });
  const bzSummary = $("bz-summary");
  const speedSummary = $("speed-summary");

  let latest: SolarWindPoint | null = null;
  let kp: number | null = null;
  let intensity = 0;
  let paused = false;

  const renderData = (data: SpaceWeather): void => {
    latest = latestComplete(data.wind);
    kp = latestKp(data.kp);
    intensity = auroraIndex(latest?.bz ?? null, latest?.speed ?? null);

    hud.update(latest, kp, performance.now());
    gauge.draw(kp);

    const color = colorForKp(kp ?? 0).color;
    const bz = data.wind.map((p) => p.bz);
    const speed = data.wind.map((p) => p.speed);
    bzSpark.draw(bz, sparkMin(bz, -10), sparkMax(bz, 10), color, 0);
    speedSpark.draw(speed, sparkMin(speed, 300), sparkMax(speed, 600), color);

    // Text equivalent of the (aria-hidden) trend charts for screen readers (M1).
    bzSummary.textContent = trendSummary(bz, "nanotesla", 1);
    speedSummary.textContent = trendSummary(speed, "kilometres per second", 0);
  };

  const feed = new SwpcFeed({
    onData: renderData,
    onStatus: (s: FeedStatus) => hud.updateStatus(s),
  });

  new Controls({ pause: $("pause-btn") as HTMLButtonElement }, {
    onPause: (p) => {
      paused = p;
    },
  });

  window.addEventListener("resize", () => {
    [gaugeCanvas, curtainCanvas, bzCanvas, speedCanvas].forEach(sizeCanvas);
    gauge.readTheme();
    gauge.draw(kp);
  });

  // Animate ONLY the decorative curtain here.
  function frame(now: number): void {
    if (!paused) curtain.draw(now, intensity);
    hud.flush(now);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  feed.start();
  window.addEventListener("beforeunload", () => feed.stop());
}

/** Spoken trend equivalent of a sparkline: direction, latest value, and range. */
function trendSummary(values: (number | null)[], unit: string, dp: number): string {
  const nums = values.filter((v): v is number => v != null);
  if (nums.length === 0) return "No data available.";
  const latest = nums[nums.length - 1];
  const first = nums[0];
  const min = Math.min(...nums);
  const max = Math.max(...nums);
  const delta = latest - first;
  const dir =
    Math.abs(delta) < (max - min) * 0.1 ? "steady" : delta > 0 ? "rising" : "falling";
  return (
    `Two-hour trend ${dir}. Latest ${latest.toFixed(dp)} ${unit}, ` +
    `ranging ${min.toFixed(dp)} to ${max.toFixed(dp)}.`
  );
}

/** Lower bound for a sparkline scale: min of data, floored by a sensible default. */
function sparkMin(values: (number | null)[], fallback: number): number {
  const nums = values.filter((v): v is number => v != null);
  return nums.length ? Math.min(fallback, ...nums) : fallback;
}
function sparkMax(values: (number | null)[], fallback: number): number {
  const nums = values.filter((v): v is number => v != null);
  return nums.length ? Math.max(fallback, ...nums) : fallback;
}

main();
