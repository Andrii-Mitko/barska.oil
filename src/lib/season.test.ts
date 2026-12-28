import { describe, expect, it } from "vitest";
import { isNewYearSeason } from "@/lib/season";

function isSeasonAt(isoTime: string) {
  return isNewYearSeason(Date.parse(isoTime));
}

describe("isNewYearSeason", () => {
  it("вмикається 5 грудня опівночі за Києвом", () => {
    expect(isSeasonAt("2027-12-04T23:59:59+02:00")).toBe(false);
    expect(isSeasonAt("2027-12-05T00:00:00+02:00")).toBe(true);
  });

  it("діє через Новий рік і вимикається 7 січня", () => {
    expect(isSeasonAt("2027-12-31T23:59:59+02:00")).toBe(true);
    expect(isSeasonAt("2028-01-01T00:00:00+02:00")).toBe(true);
    expect(isSeasonAt("2028-01-06T23:59:59+02:00")).toBe(true);
    expect(isSeasonAt("2028-01-07T00:00:00+02:00")).toBe(false);
  });

  it("працює щороку, а решту року вимкнено", () => {
    for (const year of [2026, 2030, 2040]) {
      expect(isSeasonAt(`${year}-12-20T12:00:00+02:00`)).toBe(true);
      expect(isSeasonAt(`${year}-01-03T12:00:00+02:00`)).toBe(true);
    }

    for (const month of ["02", "05", "08", "11"]) {
      expect(isSeasonAt(`2027-${month}-15T12:00:00+02:00`)).toBe(false);
    }
  });
});
