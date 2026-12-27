import { describe, expect, it } from "vitest";
import { getOilCharacteristics } from "@/lib/product/oilCharacteristics";
import type { CategorySlug } from "@/types/category";

function getValue(category: CategorySlug, volumeMl: number, title: string) {
  return getOilCharacteristics(category, volumeMl).find(
    (item) => item.title === title,
  )?.value;
}

describe("getOilCharacteristics", () => {
  it("має свій термін придатності для кожного виду олії", () => {
    const title = "Термін придатності";

    expect(getValue("sunflower-refined", 1000, title)).toMatch(/^18 міс/);
    expect(getValue("sunflower-cold-pressed", 1000, title)).toMatch(/^12 міс/);
    expect(getValue("rapeseed", 1000, title)).toMatch(/^24 міс/);
  });

  it("не називає ріпакову олію соняшниковою", () => {
    expect(getValue("rapeseed", 5000, "Склад")).toMatch(/^Олія ріпакова/);
  });

  it("показує масу нетто лише там, де вона відома з етикетки", () => {
    const title = "Маса нетто";

    expect(getValue("sunflower-refined", 1000, title)).toBe("920 г");
    expect(getValue("sunflower-refined", 10000, title)).toBe("9200 г");
    expect(getValue("rapeseed", 5000, title)).toBe("4600 г");
    expect(getValue("sunflower-refined", 3000, title)).toBeUndefined();
    expect(getValue("sunflower-cold-pressed", 5000, title)).toBeUndefined();
  });

  it("не падає на невідомій категорії", () => {
    expect(getOilCharacteristics("corn" as CategorySlug, 1000)).toEqual([]);
  });
});
