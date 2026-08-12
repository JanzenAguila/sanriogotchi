export type ChangelogEntry = {
  version: string;
  date: string;
  title: string;
  summary: string;
  highlights: string[];
};

/** Newest first. Bump `LATEST_VERSION` when you add an entry. */
export const LATEST_VERSION = "0.5.0";

export const changelog: ChangelogEntry[] = [
  {
    version: "0.5.0",
    date: "2026-08-12",
    title: "More classic play",
    summary:
      "Four new Tamagotchi-style minigames join the roster — jump, catch, duel, and spin.",
    highlights: [
      "Jumping — clear rocks with a well-timed hop",
      "Rock paper scissors — best of three vs Pochacco",
      "Catching — scoop falling snacks before they drop",
      "Slots — tiny lucky spins for a happiness treat",
    ],
  },
  {
    version: "0.4.1",
    date: "2026-08-12",
    title: "Sparkle fix & softer care",
    summary:
      "Sparkle Tap works again, you can rename without starting over, sleep slows the meters, and puddles tug a little on happiness.",
    highlights: [
      "Sparkle Tap marker moves again (timing bug fixed)",
      "Rename yourself from Stats without wiping meters",
      "Lights off slows hunger and happiness decay (doesn't freeze them)",
      "Leaving a puddle gently drains happiness — tidying feels nicer too",
    ],
  },
  {
    version: "0.4.0",
    date: "2026-08-07",
    title: "More playtime under new skies",
    summary:
      "Three cozy minigames, a soft welcome-back note after you've been away, and a sky that follows the day.",
    highlights: [
      "Pick High/Low, Memory Match, or Sparkle Tap from Game",
      "A gentle “welcome back” summary when you return",
      "Day, noon, and night backdrops from your clock",
      "A light little puddle after snacks — tap to tidy (no mean penalties)",
      "Smarter offline meter catch-up (won't wipe everything after a long nap)",
      "Fresher happy / sad / sleep art",
    ],
  },
  {
    version: "0.3.1",
    date: "2026-08-07",
    title: "Tidier insides",
    summary:
      "The code got a big clean-up so new features are easier to add — same Pochacco love on the outside.",
    highlights: [
      "Screens and dialogs split into components",
      "Care logic organized into small modules",
      "Styles sorted by sky, play UI, and modals",
    ],
  },
  {
    version: "0.3.0",
    date: "2026-08-04",
    title: "Soft sounds & softer nights",
    summary:
      "Pochacco talks with more feelings, little sparkles pop on care, and bedtime gets a gentle nudge.",
    highlights: [
      "Mood-based chat: happy, hungry, lonely, sleepy, and everyday lines",
      "Optional soft sounds (toggle in Stats)",
      "Tiny reaction bursts when you care for him",
      "A polite “lights off?” reminder at night",
      "Smoother taps on phones",
    ],
  },
  {
    version: "0.2.2",
    date: "2026-08-04",
    title: "Big feelings",
    summary: "Pochacco’s face now shows when he’s thrilled — or needs a little care.",
    highlights: [
      "Happy face after a snack or a good game",
      "Sad face when hunger or happiness gets low",
    ],
  },
  {
    version: "0.2.1",
    date: "2026-08-04",
    title: "Sweet dreams",
    summary: "When the lights go out, Pochacco actually looks asleep.",
    highlights: [
      "A sleepy standing sprite while lights are off",
      "He wakes back up when you turn the lights on",
    ],
  },
  {
    version: "0.2.0",
    date: "2026-08-04",
    title: "Care mode!",
    summary:
      "Pochacco now needs a little love — feed him, tuck him in, play a game, and check his vibes.",
    highlights: [
      "Feed, Lights, Game, and Stats buttons under Pochacco",
      "Hunger and happiness that gently change over time",
      "Your friendship is remembered when you come back",
      "A tiny high/low guessing game for happy boosts",
      "This changelog popup (hi!)",
    ],
  },
  {
    version: "0.1.0",
    date: "2026-08-03",
    title: "Hello, friend",
    summary: "The very first hello — meet Pochacco and chat with him.",
    highlights: [
      "Tell Pochacco your name",
      "Tap him for a friendly speech bubble",
      "A soft sky to float under",
    ],
  },
];
