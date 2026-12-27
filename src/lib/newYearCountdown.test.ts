import { describe, expect, it } from "vitest";
import { formatCountdown, getNewYearCountdown } from "@/lib/newYearCountdown";

function at(isoTime: string) {
  return getNewYearCountdown(Math.floor(Date.parse(isoTime) / 60_000));
}

function textAt(isoTime: string) {
  const countdown = at(isoTime);
  return countdown && formatCountdown(countdown);
}

describe("getNewYearCountdown", () => {
  it("рахує час до півночі за Києвом", () => {
    expect(at("2026-12-27T16:49:00+02:00")).toEqual({
      year: 2027,
      days: 4,
      hours: 7,
      minutes: 11,
    });
  });

  it("не залежить від часового поясу покупця", () => {
    expect(at("2026-12-31T21:00:00Z")).toEqual(at("2026-12-31T23:00:00+02:00"));
    expect(at("2026-12-31T21:00:00Z")).toMatchObject({ days: 0, hours: 1 });
  });

  it("показує останню хвилину, а опівночі зникає", () => {
    expect(textAt("2026-12-31T23:59:59+02:00")).toBe("1 хвилина");
    expect(at("2027-01-01T00:00:00+02:00")).toBeNull();
    expect(at("2027-01-10T12:00:00+02:00")).toBeNull();
  });

  it("починається 1 грудня", () => {
    expect(at("2026-11-30T23:59:00+02:00")).toBeNull();
    expect(at("2026-12-01T00:00:00+02:00")).toMatchObject({ days: 31 });
  });
});

describe("formatCountdown", () => {
  it("ставить слова у правильну форму", () => {
    const base = { year: 2027 };

    expect(formatCountdown({ ...base, days: 1, hours: 21, minutes: 2 })).toBe(
      "1 день 21 година 2 хвилини",
    );
    expect(formatCountdown({ ...base, days: 3, hours: 12, minutes: 14 })).toBe(
      "3 дні 12 годин 14 хвилин",
    );
  });

  it("прибирає нулі лише на початку", () => {
    const base = { year: 2027, days: 0 };

    expect(formatCountdown({ ...base, hours: 5, minutes: 0 })).toBe(
      "5 годин 0 хвилин",
    );
    expect(formatCountdown({ ...base, hours: 0, minutes: 41 })).toBe(
      "41 хвилина",
    );
  });
});
