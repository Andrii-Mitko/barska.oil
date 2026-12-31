import { describe, expect, it } from "vitest";
import { findFeedGroup, getFeedShortName, groupFeeds } from "./feedGroups";

const CASES: [name: string, weightKg: number, slug: string, short: string][] = [
  ["Фініш для бройлерів 10 кг", 10, "broilers", "Фініш 10 кг"],
  ["старт для несучки", 25, "layers", "Старт 25 кг"],
  ["Для качок та гусей 25 кг", 25, "waterfowl", "25 кг"],
  ["росток для дрібної птиці", 25, "small-poultry", "Росток 25 кг"],
];

describe("комбікорм у меню", () => {
  it.each(CASES)("%s", (name, weightKg, slug, short) => {
    const [entry, ...others] = groupFeeds([{ name, weightKg }]);

    expect(entry.group.slug).toBe(slug);
    expect(others).toEqual([]);
    expect(getFeedShortName({ name, weightKg }, entry.group)).toBe(short);
  });

  it("не показує груп без товарів", () => {
    expect(groupFeeds([{ name: "Корм для кролів" }])).toEqual([]);
  });
});

describe("findFeedGroup", () => {
  it("невідома група в посиланні — весь комбікорм", () => {
    expect(findFeedGroup("broilers")?.label).toBe("Для бройлерів");
    expect(findFeedGroup("constructor")).toBeUndefined();
    expect(findFeedGroup(undefined)).toBeUndefined();
  });
});
