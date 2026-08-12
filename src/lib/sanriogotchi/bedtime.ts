import {
  BEDTIME_SNOOZE_KEY,
  NIGHT_END_HOUR,
  NIGHT_START_HOUR,
} from "./constants";
import { isNightHours, todayKey } from "./utils";

export function isBedtimeSnoozed(now = new Date()): boolean {
  return localStorage.getItem(BEDTIME_SNOOZE_KEY) === todayKey(now);
}

export function snoozeBedtimeToday(now = new Date()): void {
  localStorage.setItem(BEDTIME_SNOOZE_KEY, todayKey(now));
}

export function shouldShowBedtimeNudge(
  playing: boolean,
  lightsOn: boolean,
  now = new Date(),
): boolean {
  if (!playing || !lightsOn) return false;
  if (!isNightHours(now, NIGHT_START_HOUR, NIGHT_END_HOUR)) return false;
  if (isBedtimeSnoozed(now)) return false;
  return true;
}

export function setBedtimeToastVisible(
  toast: HTMLElement,
  visible: boolean,
): void {
  toast.hidden = !visible;
}
