/**
 * Animated aurora curtain. Layered sine "ribbons" drift across the canvas; their
 * amplitude, brightness, and count scale with the aurora index (0–1). Purely
 * decorative atmosphere — the canvas is aria-hidden and every datum is in the
 * HUD text — so it's safe to animate, and it freezes when paused / reduced-motion.
 *
 * Time is injected into draw() so motion is deterministic and testable-adjacent;
 * no clock is read inside.
 */
export class AuroraCurtain {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly bands = [
    { hue: "#5cf2a0", yFrac: 0.55, speed: 0.00018, wavelength: 0.9, phase: 0 },
    { hue: "#36e0d0", yFrac: 0.62, speed: 0.00012, wavelength: 1.3, phase: 1.7 },
    { hue: "#8a6cff", yFrac: 0.7, speed: 0.00022, wavelength: 0.7, phase: 3.1 },
  ];

  constructor(private readonly canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("2D canvas context unavailable");
    this.ctx = ctx;
  }

  /** Draw the curtain at time `now` (ms) for an aurora index in [0,1]. */
  draw(now: number, intensity: number): void {
    const dpr = window.devicePixelRatio || 1;
    const w = this.canvas.width / dpr;
    const h = this.canvas.height / dpr;
    const { ctx } = this;
    ctx.clearRect(0, 0, w, h);
    if (intensity <= 0.001) return;

    ctx.globalCompositeOperation = "lighter";
    const activeBands = Math.max(1, Math.round(this.bands.length * Math.min(1, intensity + 0.3)));

    for (let b = 0; b < activeBands; b++) {
      const band = this.bands[b];
      const amp = h * (0.04 + 0.16 * intensity);
      const baseY = h * band.yFrac;
      const alpha = 0.08 + 0.32 * intensity;

      const grad = ctx.createLinearGradient(0, baseY - amp - h * 0.25, 0, baseY + amp);
      grad.addColorStop(0, "rgba(0,0,0,0)");
      grad.addColorStop(1, hexToRgba(band.hue, alpha));

      ctx.beginPath();
      ctx.moveTo(0, h);
      const step = Math.max(6, w / 120);
      for (let x = 0; x <= w; x += step) {
        const phase = band.phase + now * band.speed;
        const y =
          baseY +
          Math.sin((x / w) * Math.PI * 2 * band.wavelength + phase) * amp +
          Math.sin((x / w) * Math.PI * 6 * band.wavelength + phase * 1.7) * amp * 0.3;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
  }
}

function hexToRgba(hex: string, alpha: number): string {
  const h = hex.replace("#", "");
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
