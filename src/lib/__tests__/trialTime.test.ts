import { describe, expect, it } from "vitest";
import {
  getDisplayDaysRemainingFromMs,
  getDisplayDaysRemainingFromParts,
} from "@/lib/trialTime";

describe("trialTime", () => {
  it("returns 0 for non-positive ms", () => {
    expect(getDisplayDaysRemainingFromMs(0)).toBe(0);
    expect(getDisplayDaysRemainingFromMs(-100)).toBe(0);
  });

  it("ceils to the next day for partial days", () => {
    const dayMs = 24 * 60 * 60 * 1000;
    expect(getDisplayDaysRemainingFromMs(dayMs)).toBe(1);
    expect(getDisplayDaysRemainingFromMs(dayMs - 1)).toBe(1);
    expect(getDisplayDaysRemainingFromMs(dayMs + 1)).toBe(2);
  });

  it("computes display days from countdown parts", () => {
    expect(getDisplayDaysRemainingFromParts({ days: 0, hours: 0, minutes: 0, seconds: 0 })).toBe(0);
    expect(getDisplayDaysRemainingFromParts({ days: 0, hours: 23, minutes: 0, seconds: 0 })).toBe(1);
    expect(getDisplayDaysRemainingFromParts({ days: 1, hours: 0, minutes: 0, seconds: 0 })).toBe(1);
    expect(getDisplayDaysRemainingFromParts({ days: 1, hours: 1, minutes: 0, seconds: 0 })).toBe(2);
  });
});
