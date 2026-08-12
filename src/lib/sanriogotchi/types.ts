export type SaveState = {
  playerName: string;
  hunger: number;
  happiness: number;
  bornAt: number;
  lastTickAt: number;
  lightsOn: boolean;
  changelogSeenVersion: string;
  lastFeedAt: number;
  hasPoop: boolean;
};

export type Mood = "happy" | "hungry" | "lonely" | "sleepy" | "neutral";

export type ReactionKind = "crumbs" | "wake" | "hearts" | "sparkle";

export type SoundKind = "feed" | "win" | "lights" | "tap" | "ui";

export type SkyPeriod = "day" | "noon" | "night";

export type GameId =
  | "highlow"
  | "memory"
  | "timing"
  | "jump"
  | "rps"
  | "catch"
  | "slots";

export type DecayResult = {
  elapsedMs: number;
  appliedMs: number;
  hungerLost: number;
  happinessLost: number;
};
