import { describe, expect, it } from "vitest";
import { formatRating, formatRatingCount } from "@/lib/reviews/formatRating";

describe("formatRating", () => {
  it("округлює до десятих і пише через кому", () => {
    expect(formatRating(4.761)).toBe("4,8");
    expect(formatRating(4)).toBe("4,0");
  });

  it("не показує 5,0, якщо є хоч одна нижча оцінка", () => {
    expect(formatRating(4.98)).toBe("4,9");
    expect(formatRating(5)).toBe("5,0");
  });
});

describe("formatRatingCount", () => {
  it.each([
    [1, "1 оцінка"],
    [3, "3 оцінки"],
    [11, "11 оцінок"],
    [838, "838 оцінок"],
    [841, "841 оцінка"],
  ])("%s", (count, expected) => {
    expect(formatRatingCount(count)).toBe(expected);
  });
});
