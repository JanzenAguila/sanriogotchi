import {
  CATCH_GOAL,
  CATCH_MISS_LIMIT,
  CATCH_WIN_HAPPINESS,
} from "../constants";

export type CatchUi = {
  status: HTMLElement;
  score: HTMLElement;
  item: HTMLElement;
  basket: HTMLElement;
  left: HTMLButtonElement;
  right: HTMLButtonElement;
  again: HTMLButtonElement;
};

const ITEMS = ["🍎", "🍓", "🍪", "⭐", "🎾"];

export class CatchGame {
  private raf = 0;
  private over = false;
  private caught = 0;
  private misses = 0;
  private lane = 1;
  private itemLane = 1;
  private itemY = -0.15;
  private speed = 0.55;
  private waiting = false;
  private onFinished: ((won: boolean, gain: number) => void) | null = null;

  constructor(private readonly ui: CatchUi) {}

  start(onFinished?: (won: boolean, gain: number) => void): void {
    this.stop();
    this.onFinished = onFinished ?? null;
    this.over = false;
    this.caught = 0;
    this.misses = 0;
    this.lane = 1;
    this.speed = 0.55;
    this.waiting = false;
    this.ui.again.hidden = true;
    this.ui.left.hidden = false;
    this.ui.right.hidden = false;
    this.ui.left.disabled = false;
    this.ui.right.disabled = false;
    this.ui.status.textContent = "Catch the snacks!";
    this.placeBasket();
    this.spawnItem();
    this.syncScore();
    this.raf = requestAnimationFrame(() => this.tick());
  }

  stop(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  move(dir: -1 | 1): void {
    if (this.over) return;
    this.lane = Math.max(0, Math.min(2, this.lane + dir));
    this.placeBasket();
  }

  private placeBasket(): void {
    this.ui.basket.style.left = `${(this.lane + 0.5) * (100 / 3)}%`;
  }

  private spawnItem(): void {
    this.itemLane = Math.floor(Math.random() * 3);
    this.itemY = -0.15;
    this.ui.item.textContent = ITEMS[Math.floor(Math.random() * ITEMS.length)];
    this.ui.item.hidden = false;
    this.ui.item.style.left = `${(this.itemLane + 0.5) * (100 / 3)}%`;
    this.ui.item.style.top = `${this.itemY * 100}%`;
  }

  private syncScore(): void {
    this.ui.score.textContent = `Caught ${this.caught}/${CATCH_GOAL} · Miss ${this.misses}/${CATCH_MISS_LIMIT}`;
  }

  private tick(): void {
    if (this.over) return;

    if (!this.waiting) {
      this.itemY += this.speed * (1 / 60);
      this.ui.item.style.top = `${this.itemY * 100}%`;

      if (this.itemY >= 0.78) {
        const hit = this.itemLane === this.lane;
        this.ui.item.hidden = true;
        if (hit) {
          this.caught += 1;
          this.ui.status.textContent = "Nice catch!";
        } else {
          this.misses += 1;
          this.ui.status.textContent = "Missed it…";
        }
        this.syncScore();

        if (this.caught >= CATCH_GOAL) {
          this.finish(true, CATCH_WIN_HAPPINESS, `Yum haul! Happiness +${CATCH_WIN_HAPPINESS}`);
          return;
        }
        if (this.misses >= CATCH_MISS_LIMIT) {
          this.finish(false, 0, "Too many misses — try again?");
          return;
        }

        this.waiting = true;
        this.speed = Math.min(1.05, this.speed + 0.05);
        window.setTimeout(() => {
          if (this.over) return;
          this.waiting = false;
          this.spawnItem();
        }, 320);
      }
    }

    this.raf = requestAnimationFrame(() => this.tick());
  }

  private finish(won: boolean, gain: number, message: string): void {
    this.over = true;
    this.stop();
    this.ui.left.disabled = true;
    this.ui.right.disabled = true;
    this.ui.left.hidden = true;
    this.ui.right.hidden = true;
    this.ui.again.hidden = false;
    this.ui.item.hidden = true;
    this.ui.status.textContent = message;
    this.onFinished?.(won, gain);
  }
}
