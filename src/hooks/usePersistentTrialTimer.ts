import { useState, useEffect, useCallback } from "react";

const TRIAL_END_STORAGE_KEY = "legalflow_trial_end_date";

export type CountdownParts = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isExpired: boolean;
  timeRemainingMs: number;
};

function calculateCountdown(endDateMs: number): CountdownParts {
  const now = Date.now();
  const timeRemainingMs = Math.max(0, endDateMs - now);

  const days = Math.floor(timeRemainingMs / (24 * 60 * 60 * 1000));
  const hours = Math.floor(
    (timeRemainingMs % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000)
  );
  const minutes = Math.floor(
    (timeRemainingMs % (60 * 60 * 1000)) / (60 * 1000)
  );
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

function getStoredTrialEnd(): number | null {
  try {
    const stored = localStorage.getItem(TRIAL_END_STORAGE_KEY);
    if (!stored) return null;
    const endDateMs = parseInt(stored, 10);
    return isNaN(endDateMs) ? null : endDateMs;
  } catch {
    return null;
  }
}

function setStoredTrialEnd(endDateMs: number) {
  try {
    localStorage.setItem(TRIAL_END_STORAGE_KEY, endDateMs.toString());
  } catch {
    // localStorage unavailable
  }
}

function removeStoredTrialEnd() {
  try {
    localStorage.removeItem(TRIAL_END_STORAGE_KEY);
  } catch {
    // localStorage unavailable
  }
}

export function usePersistentTrialTimer() {
  const [storedEndDate, setStoredEndDate] = useState<number | null>(() => getStoredTrialEnd());
  const [tick, setTick] = useState(0);

  const countdown = storedEndDate ? calculateCountdown(storedEndDate + tick - tick) : {
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    isExpired: true,
    timeRemainingMs: 0,
  };

  const setTrialEndDate = useCallback((endDateMs: number) => {
    setStoredTrialEnd(endDateMs);
    setStoredEndDate(endDateMs);
  }, []);

  const clearTrialEndDate = useCallback(() => {
    removeStoredTrialEnd();
    setStoredEndDate(null);
  }, []);

  useEffect(() => {
    if (storedEndDate === null) return;

    const interval = setInterval(() => {
      setTick((t) => t + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [storedEndDate]);

  return {
    countdown,
    setTrialEndDate,
    clearTrialEndDate,
    hasStoredTrial: storedEndDate !== null,
  };
}
