import {
  CHANGELOG_SEEN_KEY,
  DAY_MS,
  HAPPINESS_DECAY_PER_MIN,
  HUNGER_DECAY_PER_MIN,
  MAX_OFFLINE_DECAY_MS,
  POOP_HAPPINESS_PENALTY_PER_MIN,
  SAVE_KEY,
  SLEEP_DECAY_FACTOR,
} from "./constants";
import type { DecayResult, SaveState } from "./types";
import { clamp } from "./utils";

export function createDefaultState(playerName: string, now = Date.now()): SaveState {
  return {
    playerName,
    hunger: 80,
    happiness: 80,
    bornAt: now,
    lastTickAt: now,
    lightsOn: true,
    changelogSeenVersion: "",
    lastFeedAt: 0,
    hasPoop: false,
  };
}

export function loadState(): SaveState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SaveState>;
    if (!parsed || typeof parsed.playerName !== "string" || !parsed.playerName) {
      return null;
    }
    const now = Date.now();
    let lastTickAt = Number(parsed.lastTickAt) || now;
    // Clock skew / future stamps would skip decay forever
    if (lastTickAt > now) lastTickAt = now;

    return {
      ...createDefaultState(parsed.playerName, now),
      ...parsed,
      hunger: clamp(Number(parsed.hunger) || 80, 0, 100),
      happiness: clamp(Number(parsed.happiness) || 80, 0, 100),
      bornAt: Number(parsed.bornAt) || now,
      lastTickAt,
      lightsOn: parsed.lightsOn !== false,
      changelogSeenVersion: String(parsed.changelogSeenVersion || ""),
      lastFeedAt: Number(parsed.lastFeedAt) || 0,
      hasPoop: Boolean(parsed.hasPoop),
    };
  } catch {
    return null;
  }
}

export function saveState(state: SaveState): void {
  localStorage.setItem(SAVE_KEY, JSON.stringify(state));
}

export function clearState(): void {
  localStorage.removeItem(SAVE_KEY);
}

export function readStandaloneChangelogSeen(): string {
  return localStorage.getItem(CHANGELOG_SEEN_KEY) || "";
}

export function writeStandaloneChangelogSeen(version: string): void {
  localStorage.setItem(CHANGELOG_SEEN_KEY, version);
}

/**
 * Apply hunger/happiness decay since lastTickAt.
 * Caps applied offline time so long absences don't zero meters instantly.
 */
export function applyDecay(state: SaveState, now = Date.now()): DecayResult {
  if (state.lastTickAt > now) state.lastTickAt = now;

  const elapsedMs = Math.max(0, now - state.lastTickAt);
  if (elapsedMs <= 0) {
    return { elapsedMs: 0, appliedMs: 0, hungerLost: 0, happinessLost: 0 };
  }

  const appliedMs = Math.min(elapsedMs, MAX_OFFLINE_DECAY_MS);
  const elapsedMin = appliedMs / 60000;
  const hungerBefore = state.hunger;
  const happinessBefore = state.happiness;
  const sleepFactor = state.lightsOn ? 1 : SLEEP_DECAY_FACTOR;
  const hungerRate = HUNGER_DECAY_PER_MIN * sleepFactor;
  let happinessRate = HAPPINESS_DECAY_PER_MIN * sleepFactor;
  if (state.hasPoop) {
    happinessRate += POOP_HAPPINESS_PENALTY_PER_MIN * sleepFactor;
  }

  state.hunger = clamp(state.hunger - hungerRate * elapsedMin, 0, 100);
  state.happiness = clamp(state.happiness - happinessRate * elapsedMin, 0, 100);
  state.lastTickAt = now;

  if (!Number.isFinite(state.hunger)) state.hunger = hungerBefore;
  if (!Number.isFinite(state.happiness)) state.happiness = happinessBefore;
  if (!Number.isFinite(state.lastTickAt)) state.lastTickAt = now;

  return {
    elapsedMs,
    appliedMs,
    hungerLost: hungerBefore - state.hunger,
    happinessLost: happinessBefore - state.happiness,
  };
}

export function ageDays(state: SaveState, now = Date.now()): number {
  return Math.max(0, Math.floor((now - state.bornAt) / DAY_MS));
}
