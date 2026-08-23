export const SAVE_KEY = "sanriogotchi-save";
export const SOUND_MUTE_KEY = "sanriogotchi-sound-muted";
export const BEDTIME_SNOOZE_KEY = "sanriogotchi-bedtime-snooze";
export const CHANGELOG_SEEN_KEY = "sanriogotchi-changelog-seen";

export const SPRITE_AWAKE = "/pochacco.png";
export const SPRITE_SLEEP = "/pochacco-sleep.png";
export const SPRITE_HAPPY = "/pochacco-happy.png";
export const SPRITE_SAD = "/pochacco-sad.png";

export const HUNGER_DECAY_PER_MIN = 1.2;
export const HAPPINESS_DECAY_PER_MIN = 0.9;
/** Multiply decay rates while lights are off (slows, does not pause). */
export const SLEEP_DECAY_FACTOR = 0.4;
/** Extra happiness drain per minute while a puddle is waiting. */
export const POOP_HAPPINESS_PENALTY_PER_MIN = 1.2;
/** Cap catch-up so multi-day absences don't wipe meters in one hit. */
export const MAX_OFFLINE_DECAY_MS = 8 * 60 * 60 * 1000;
/** Show welcome-back summary after this much real time away. */
export const OFFLINE_SUMMARY_MS = 15 * 60 * 1000;
export const FEED_AMOUNT = 22;
export const FEED_COOLDOWN_MS = 8000;
export const GAME_WIN_HAPPINESS = 10;
export const MEMORY_MATCH_HAPPINESS = 4;
export const TIMING_WIN_HAPPINESS = 10;
export const JUMP_WIN_HAPPINESS = 12;
export const JUMP_CLEAR_GOAL = 5;
export const RPS_WIN_HAPPINESS = 10;
export const RPS_ROUNDS = 3;
export const CATCH_WIN_HAPPINESS = 12;
export const CATCH_GOAL = 5;
export const CATCH_MISS_LIMIT = 3;
export const SLOTS_TRIPLE_HAPPINESS = 14;
export const SLOTS_PAIR_HAPPINESS = 6;
export const GAME_ROUNDS = 3;
export const TICK_MS = 5000;
export const DAY_MS = 24 * 60 * 60 * 1000;
export const LOW_STAT_THRESHOLD = 25;
export const HAPPY_STAT_THRESHOLD = 70;
export const HAPPY_MOOD_MS = 3800;
export const NIGHT_START_HOUR = 22;
export const NIGHT_END_HOUR = 7;
export const CLEAN_HAPPINESS = 5;
export const POOP_CHANCE_AFTER_FEED = 0.65;
/** Chance each tick to gently nag about an uncleared puddle. */
export const POOP_NAG_CHANCE = 0.2;
