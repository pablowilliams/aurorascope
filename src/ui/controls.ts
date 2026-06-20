export interface ControlCallbacks {
  onPause: (paused: boolean) => void;
}

/**
 * Keyboard-operable controls: a pause toggle for the aurora animation. Honors
 * prefers-reduced-motion by starting paused, so the curtain doesn't animate for
 * users who asked to avoid motion (the data readouts still populate, because
 * data refresh is separate from the animation loop).
 */
export class Controls {
  private paused = false;

  constructor(
    private readonly els: { pause: HTMLButtonElement },
    private readonly cb: ControlCallbacks,
  ) {
    this.els.pause.addEventListener("click", () => this.setPaused(!this.paused));

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) this.setPaused(true);
  }

  isPaused(): boolean {
    return this.paused;
  }

  private setPaused(paused: boolean): void {
    this.paused = paused;
    // Toggle-button pattern: fixed name, state via aria-pressed.
    this.els.pause.setAttribute("aria-pressed", String(paused));
    this.cb.onPause(paused);
  }
}
