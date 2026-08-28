import { useEffect, useState } from "react";
import {
  calculateCountdownFromEndDate,
  type CountdownParts,
} from "@/lib/trialTime";

const EXPIRED_COUNTDOWN: CountdownParts = {
  days: 0,
  hours: 0,
  minutes: 0,
  seconds: 0,
  isExpired: true,
  timeRemainingMs: 0,
};

/** Live countdown driven by server trialEndDate (single source of truth). */
export function useTrialCountdown(trialEndDate?: number) {
  const [countdown, setCountdown] = useState<CountdownParts>(() =>
    trialEndDate ? calculateCountdownFromEndDate(trialEndDate) : EXPIRED_COUNTDOWN
  );

  useEffect(() => {
    if (!trialEndDate) {
      setCountdown(EXPIRED_COUNTDOWN);
      return;
    }

    setCountdown(calculateCountdownFromEndDate(trialEndDate));
    const interval = setInterval(() => {
      setCountdown(calculateCountdownFromEndDate(trialEndDate));
    }, 1000);

    return () => clearInterval(interval);
  }, [trialEndDate]);

  return countdown;
}
