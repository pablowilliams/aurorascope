/**
 * Minimal sparkline for a numeric series (e.g. Bz or solar-wind speed over the
 * last two hours). A reference line can be drawn (used to mark Bz = 0, the
 * north/south boundary). Decorative — values are also in the HUD text.
 */
export class Sparkline {
  private readonly ctx: CanvasRenderingContext2D;

  constructor(private readonly canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("2D canvas context unavailable");
    this.ctx = ctx;
  }

  /**
   * Draw `values` (nulls = gaps) scaled to [min,max]. If `zeroLine` is set, a
   * dashed reference is drawn at that data value.
   */
  draw(
    values: (number | null)[],
    min: number,
    max: number,
    color: string,
    zeroLine?: number,
  ): void {
    const dpr = window.devicePixelRatio || 1;
    const w = this.canvas.width / dpr;
    const h = this.canvas.height / dpr;
    const { ctx } = this;
    ctx.clearRect(0, 0, w, h);
    if (values.length === 0) return;

    const range = Math.max(1e-6, max - min);
    const x = (i: number) => (values.length === 1 ? w / 2 : (i / (values.length - 1)) * w);
    const y = (v: number) => h - ((v - min) / range) * h;

    if (zeroLine != null && zeroLine >= min && zeroLine <= max) {
      ctx.strokeStyle = "rgba(231, 236, 255, 0.22)";
      ctx.setLineDash([3, 3]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, y(zeroLine));
      ctx.lineTo(w, y(zeroLine));
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.lineJoin = "round";
    let pen = false;
    ctx.beginPath();
    values.forEach((v, i) => {
      if (v == null) {
        pen = false;
        return;
      }
      const px = x(i);
      const py = y(v);
      if (!pen) {
        ctx.moveTo(px, py);
        pen = true;
      } else ctx.lineTo(px, py);
    });
    ctx.stroke();
  }
}
