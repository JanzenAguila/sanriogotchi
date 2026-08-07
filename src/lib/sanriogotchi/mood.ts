import {
  happyLines,
  hungryLines,
  lonelyLines,
  neutralLines,
  sleepyLines,
} from "../../data/greetings";
import {
  HAPPY_STAT_THRESHOLD,
  LOW_STAT_THRESHOLD,
} from "./constants";
import type { Mood, SaveState } from "./types";

export function currentMood(state: SaveState): Mood {
  if (!state.lightsOn) return "sleepy";
  if (state.hunger < LOW_STAT_THRESHOLD) return "hungry";
  if (state.happiness < LOW_STAT_THRESHOLD) return "lonely";
  if (
    state.happiness >= HAPPY_STAT_THRESHOLD &&
    state.hunger >= LOW_STAT_THRESHOLD
  ) {
    return "happy";
  }
  return "neutral";
}

export function linesForMood(mood: Mood): string[] {
  if (mood === "happy") return happyLines;
  if (mood === "hungry") return hungryLines;
  if (mood === "lonely") return lonelyLines;
  if (mood === "sleepy") return sleepyLines;
  return neutralLines;
}

export class LinePicker {
  private lastGreetingIndex = -1;
  private lastFoodIndex = -1;

  pick(list: string[], kind: "greet" | "food", name: string): string {
    if (!list.length) return "";
    const previous = kind === "food" ? this.lastFoodIndex : this.lastGreetingIndex;
    let index = Math.floor(Math.random() * list.length);
    if (list.length > 1) {
      while (index === previous) {
        index = Math.floor(Math.random() * list.length);
      }
    }
    if (kind === "food") this.lastFoodIndex = index;
    else this.lastGreetingIndex = index;
    return list[index].replaceAll("{name}", name);
  }
}
