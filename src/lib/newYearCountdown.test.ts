import { describe, expect, it } from "vitest";
import {
  formatCountdown,
  getCountdownParts,
  getNewYearCountdown,
} from "@/lib/newYearCountdown";

function at(isoTime: string) {
  return getNewYearCountdown(Math.floor(Date.parse(isoTime) / 1000));
}

function textAt(isoTime: string) {
  const countdown = at(isoTime);
  return countdown && formatCountdown(countdown);
}

describe("getNewYearCountdown", () => {
  it("рахує час до півночі за Києвом", () => {
    expect(at("2026-12-28T16:20:15+02:00")).toEqual({
      year: 2027,
      days: 3,
      hours: 7,
      minutes: 39,
      seconds: 45,
    });
  });

  it("не залежить від часового поясу покупця", () => {
    expect(at("2026-12-31T21:00:00Z")).toEqual(at("2026-12-31T23:00:00+02:00"));
    expect(at("2026-12-31T21:00:00Z")).toMatchObject({ days: 0, hours: 1 });
  });

  it("вмикається 5 грудня разом з оформленням", () => {
    expect(at("2027-12-04T23:59:59+02:00")).toBeNull();
    expect(at("2027-12-05T00:00:00+02:00")).toMatchObject({
      year: 2028,
      days: 27,
      hours: 0,
    });
  });

  it("показує останню секунду, а опівночі зникає", () => {
    expect(textAt("2026-12-31T23:59:59+02:00")).toBe("01 с");
    expect(at("2027-01-01T00:00:00+02:00")).toBeNull();
    expect(at("2027-01-03T12:00:00+02:00")).toBeNull();
  });
});

describe("getCountdownParts", () => {
  it("ставить слова у правильну форму", () => {
    const parts = getCountdownParts({
      year: 2027,
      days: 1,
      hours: 22,
      minutes: 14,
      seconds: 41,
    });

    expect(parts.map(({ unit }) => unit)).toEqual([
      "день",
      "години",
      "хвилин",
      "секунда",
    ]);
  });
});

describe("formatCountdown", () => {
  it("тримає дві цифри й прибирає нулі лише на початку", () => {
    const base = { year: 2027, days: 0, hours: 5, minutes: 0, seconds: 9 };

    expect(formatCountdown({ ...base, days: 12 })).toBe(
      "12 дн 05 год 00 хв 09 с",
    );
    expect(formatCountdown(base)).toBe("05 год 00 хв 09 с");
    expect(formatCountdown({ ...base, hours: 0 })).toBe("09 с");
  });
});
