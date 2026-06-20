import { kpToAngle, colorForKp } from "../metrics/scale";

/**
 * Circular Kp gauge (0–9) over a 270° arc. Draws a dim track, a glowing value
 * arc whose colour follows the storm palette, tick marks at each integer Kp, and
 * a large numeric readout. Colours are read from CSS custom properties where
 * available so the gauge matches the theme. Decorative: the same numbers exist
 * as text in the HUD, so this canvas is aria-hidden.
 */
export class KpGauge {
  private readonly ctx: CanvasRenderingContext2D;
  private track = "rgba(180, 200, 255, 0.12)";
  private text = "#e7ecff";

  // 270° arc, opening at the bottom: start at 135° (lower-left), sweep clockwise.
  private readonly start = (135 * Math.PI) / 180;
  private readonly sweep = (270 * Math.PI) / 180;

  constructor(private readonly canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("2D canvas context unavailable");
    this.ctx = ctx;
    this.readTheme();
  }

  readTheme(): void {
    const cs = getComputedStyle(this.canvas);
    this.track = cs.getPropertyValue("--gauge-track").trim() || this.track;
    this.text = cs.getPropertyValue("--text").trim() || this.text;
  }

  draw(kp: number | null): void {
    const dpr = window.devicePixelRatio || 1;
    const w = this.canvas.width / dpr;
    const h = this.canvas.height / dpr;
    const { ctx } = this;
    ctx.clearRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2 + h * 0.06;
    const r = Math.min(w, h) * 0.38;

    // Track.
    ctx.lineWidth = Math.max(6, r * 0.16);
    ctx.lineCap = "round";
    ctx.strokeStyle = this.track;
    ctx.beginPath();
    ctx.arc(cx, cy, r, this.start, this.start + this.sweep);
    ctx.stroke();

    // Integer ticks.
    ctx.strokeStyle = this.track;
    ctx.lineWidth = 2;
    for (let k = 0; k <= 9; k++) {
      const a = kpToAngle(k, this.start, this.sweep);
      const r0 = r + r * 0.12;
      const r1 = r + r * 0.2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.stroke();
    }

    if (kp != null) {
      const color = colorForKp(kp).color;
      const end = kpToAngle(kp, this.start, this.sweep);

      // Glowing value arc.
      ctx.save();
      ctx.shadowColor = color;
      ctx.shadowBlur = r * 0.3;
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(6, r * 0.16);
      ctx.beginPath();
      ctx.arc(cx, cy, r, this.start, end);
      ctx.stroke();
      ctx.restore();

      // Numeric readout.
      ctx.fillStyle = this.text;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `700 ${r * 0.72}px ui-sans-serif, system-ui, sans-serif`;
      ctx.fillText(kp.toFixed(kp % 1 === 0 ? 0 : 1), cx, cy);
      ctx.font = `600 ${r * 0.2}px ui-sans-serif, system-ui, sans-serif`;
      ctx.fillStyle = color;
      ctx.fillText("Kp", cx, cy + r * 0.5);
    } else {
      ctx.fillStyle = this.text;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `700 ${r * 0.4}px ui-sans-serif, system-ui, sans-serif`;
      ctx.fillText("—", cx, cy);
    }
  }
}
