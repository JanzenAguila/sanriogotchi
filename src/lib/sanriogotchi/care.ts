import {
  CLEAN_HAPPINESS,
  FEED_AMOUNT,
  FEED_COOLDOWN_MS,
  POOP_CHANCE_AFTER_FEED,
} from "./constants";
import type { SaveState } from "./types";
import { clamp } from "./utils";

export type FeedResult =
  | { ok: true }
  | { ok: false; reason: "asleep" | "cooldown" };

/** Apply a successful feed; caller must have already applied decay. */
export function applyFeed(state: SaveState, now = Date.now()): FeedResult {
  if (!state.lightsOn) return { ok: false, reason: "asleep" };
  if (now - state.lastFeedAt < FEED_COOLDOWN_MS) {
    return { ok: false, reason: "cooldown" };
  }
  state.hunger = clamp(state.hunger + FEED_AMOUNT, 0, 100);
  state.lastFeedAt = now;
  return { ok: true };
}

export function applyCleanPoop(state: SaveState): boolean {
  if (!state.hasPoop) return false;
  state.hasPoop = false;
  state.happiness = clamp(state.happiness + CLEAN_HAPPINESS, 0, 100);
  return true;
}

export function toggleLights(state: SaveState): void {
  state.lightsOn = !state.lightsOn;
}

/** Whether a puddle should be scheduled after a feed. */
export function shouldSchedulePoop(state: SaveState): boolean {
  if (state.hasPoop || !state.lightsOn) return false;
  return Math.random() <= POOP_CHANCE_AFTER_FEED;
}

/** Delay before a post-feed puddle appears (ms). */
export function poopAppearDelayMs(): number {
  return 6000 + Math.random() * 10000;
}

export function renamePlayer(state: SaveState, name: string): boolean {
  const trimmed = name.trim();
  if (!trimmed) return false;
  state.playerName = trimmed.slice(0, 24);
  return true;
}
