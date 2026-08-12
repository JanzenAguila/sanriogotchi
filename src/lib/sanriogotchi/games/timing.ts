import { TIMING_WIN_HAPPINESS } from "../constants";

export type TimingUi = {
  status: HTMLElement;
  marker: HTMLElement;
  zone: HTMLElement;
  tap: HTMLButtonElement;
  again: HTMLButtonElement;
};

export class TimingGame {
  private raf = 0;
  private startedAt = 0;
  private over = false;
  private won = false;
  /** Position 0–1 along the track. */
  private pos = 0;
  private zoneStart = 0.42;
  private zoneWidth = 0.18;

  constructor(private readonly ui: TimingUi) {}

  start(): void {
    this.stop();
    this.over = false;
    this.won = false;
    this.zoneStart = 0.28 + Math.random() * 0.4;
    this.zoneWidth = 0.14 + Math.random() * 0.08;
    this.ui.zone.style.left = `${this.zoneStart * 100}%`;
    this.ui.zone.style.width = `${this.zoneWidth * 100}%`;
    this.ui.status.textContent = "Tap when the sparkle is in the glow!";
    this.ui.again.hidden = true;
    this.ui.tap.hidden = false;
    this.ui.tap.disabled = false;
    this.startedAt = performance.now();
    const tick = (now: number) => {
      if (this.over) return;
      const t = (now - this.startedAt) / 1000;
      // Bounce 0→1→0
      const cycle = t % 2;
      this.pos = cycle <= 1 ? cycle : 2 - cycle;
      this.ui.marker.style.left = `${this.pos * 100}%`;
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  stop(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  tap(onFinished: (won: boolean, gain: number) => void): void {
    if (this.over) return;
    this.over = true;
    this.stop();
    this.ui.tap.disabled = true;
    this.ui.tap.hidden = true;
    const inZone =
      this.pos >= this.zoneStart && this.pos <= this.zoneStart + this.zoneWidth;
    this.won = inZone;
    this.ui.again.hidden = false;
    if (inZone) {
      this.ui.status.textContent = `Perfect! Happiness +${TIMING_WIN_HAPPINESS}`;
      onFinished(true, TIMING_WIN_HAPPINESS);
    } else {
      this.ui.status.textContent = "Almost — try again?";
      onFinished(false, 0);
    }
  }
}
