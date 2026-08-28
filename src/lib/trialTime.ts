const DAY_MS = 24 * 60 * 60 * 1000;

export function getDisplayDaysRemainingFromMs(timeRemainingMs: number): number {
  if (!Number.isFinite(timeRemainingMs)) return 0;
  if (timeRemainingMs <= 0) return 0;
  return Math.ceil(timeRemainingMs / DAY_MS);
}

export type CountdownParts = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isExpired: boolean;
  timeRemainingMs: number;
};

export function calculateCountdownFromEndDate(endDateMs: number): CountdownParts {
  const now = Date.now();
  const timeRemainingMs = Math.max(0, endDateMs - now);
  const days = Math.floor(timeRemainingMs / DAY_MS);
  const hours = Math.floor((timeRemainingMs % DAY_MS) / (60 * 60 * 1000));
  const minutes = Math.floor((timeRemainingMs % (60 * 60 * 1000)) / (60 * 1000));
  const seconds = Math.floor((timeRemainingMs % (60 * 1000)) / 1000);

  return {
    days,
    hours,
    minutes,
    seconds,
    isExpired: timeRemainingMs <= 0,
    timeRemainingMs,
  };
}

/**
 * Converts a (days,hours,minutes,seconds) countdown into the human-facing "days remaining" value.
 * Example: 0d 23h -> 1 day remaining.
 */
export function getDisplayDaysRemainingFromParts(parts: CountdownParts): number {
  const days = Math.max(0, Math.floor(parts.days || 0));
  const hasRemainder =
    (parts.hours ?? 0) > 0 || (parts.minutes ?? 0) > 0 || (parts.seconds ?? 0) > 0;
  return days + (hasRemainder && days >= 0 ? 1 : 0);
}
