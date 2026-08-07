import type { SkyPeriod } from "./types";

/** Day / noon / night from the browser clock. */
export function skyPeriodFor(date = new Date()): SkyPeriod {
  const hour = date.getHours();
  if (hour >= 6 && hour < 11) return "day";
  if (hour >= 11 && hour < 17) return "noon";
  return "night";
}

export function syncSkyPeriod(date = new Date()): SkyPeriod {
  const period = skyPeriodFor(date);
  document.body.classList.remove("sky--day", "sky--noon", "sky--night");
  document.body.classList.add(`sky--${period}`);
  return period;
}
