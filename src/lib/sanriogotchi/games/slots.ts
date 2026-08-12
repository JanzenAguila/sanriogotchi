import {
  SLOTS_PAIR_HAPPINESS,
  SLOTS_TRIPLE_HAPPINESS,
} from "../constants";

export type SlotsUi = {
  status: HTMLElement;
  reels: [HTMLElement, HTMLElement, HTMLElement];
  spin: HTMLButtonElement;
  again: HTMLButtonElement;
};

const SYMBOLS = ["🍒", "⭐", "🦴", "🎾", "💖"];

export class SlotsGame {
  private over = false;
  private spinTimer = 0;
  private onFinished: ((won: boolean, gain: number) => void) | null = null;

  constructor(private readonly ui: SlotsUi) {}

  start(onFinished?: (won: boolean, gain: number) => void): void {
    this.stop();
    this.onFinished = onFinished ?? null;
    this.over = false;
    this.ui.again.hidden = true;
    this.ui.spin.hidden = false;
    this.ui.spin.disabled = false;
    this.ui.reels[0].textContent = "❔";
    this.ui.reels[1].textContent = "❔";
    this.ui.reels[2].textContent = "❔";
    this.ui.status.textContent = "Spin for a lucky treat!";
  }

  stop(): void {
    window.clearInterval(this.spinTimer);
    this.spinTimer = 0;
  }

  spin(): void {
    if (this.over) return;
    this.ui.spin.disabled = true;
    this.ui.status.textContent = "Spinning…";

    let ticks = 0;
    this.spinTimer = window.setInterval(() => {
      for (const reel of this.ui.reels) {
        reel.textContent = SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];
      }
      ticks += 1;
      if (ticks >= 12) {
        this.stop();
        this.reveal();
      }
    }, 70);
  }

  private reveal(): void {
    const result = SYMBOLS.map(
      () => SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)],
    ) as [string, string, string];
    this.ui.reels[0].textContent = result[0];
    this.ui.reels[1].textContent = result[1];
    this.ui.reels[2].textContent = result[2];

    this.over = true;
    this.ui.spin.hidden = true;
    this.ui.again.hidden = false;

    const [a, b, c] = result;
    if (a === b && b === c) {
      this.ui.status.textContent = `Jackpot! Happiness +${SLOTS_TRIPLE_HAPPINESS}`;
      this.onFinished?.(true, SLOTS_TRIPLE_HAPPINESS);
      return;
    }
    if (a === b || b === c || a === c) {
      this.ui.status.textContent = `Nice pair! Happiness +${SLOTS_PAIR_HAPPINESS}`;
      this.onFinished?.(true, SLOTS_PAIR_HAPPINESS);
      return;
    }
    this.ui.status.textContent = "No match — spin again?";
    this.onFinished?.(false, 0);
  }
}
