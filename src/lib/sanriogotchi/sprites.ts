import {
  HAPPY_MOOD_MS,
  LOW_STAT_THRESHOLD,
  SPRITE_AWAKE,
  SPRITE_HAPPY,
  SPRITE_SAD,
  SPRITE_SLEEP,
} from "./constants";
import type { SaveState } from "./types";

export class SpriteController {
  private happyUntil = 0;
  private happyTimer = 0;

  constructor(private readonly img: HTMLImageElement) {}

  sync(state: SaveState): void {
    if (!state.lightsOn) {
      this.img.src = SPRITE_SLEEP;
      this.img.alt = "Pochacco sleeping";
      return;
    }
    if (Date.now() < this.happyUntil) {
      this.img.src = SPRITE_HAPPY;
      this.img.alt = "Pochacco happy";
      return;
    }
    if (
      state.hunger < LOW_STAT_THRESHOLD ||
      state.happiness < LOW_STAT_THRESHOLD
    ) {
      this.img.src = SPRITE_SAD;
      this.img.alt = "Pochacco sad";
      return;
    }
    this.img.src = SPRITE_AWAKE;
    this.img.alt = "Pochacco";
  }

  flashHappy(state: SaveState): void {
    this.happyUntil = Date.now() + HAPPY_MOOD_MS;
    this.sync(state);
    window.clearTimeout(this.happyTimer);
    this.happyTimer = window.setTimeout(() => this.sync(state), HAPPY_MOOD_MS + 50);
  }

  clear(): void {
    window.clearTimeout(this.happyTimer);
    this.happyUntil = 0;
  }
}
