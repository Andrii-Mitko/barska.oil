import { describe, expect, it } from "vitest";
import { getOilCharacteristics } from "@/lib/product/oilCharacteristics";
import type { PressType } from "@/types/product";

function getValue(pressType: PressType, volumeMl: number, title: string) {
  return getOilCharacteristics({ pressType, volumeMl }).find(
    (item) => item.title === title,
  )?.value;
}

describe("getOilCharacteristics", () => {
  it("має різний термін придатності для рафінованої та нерафінованої олії", () => {
    expect(getValue("refined", 1000, "Термін придатності")).toMatch(/^18 міс/);
    expect(getValue("cold-pressed", 1000, "Термін придатності")).toMatch(
      /^12 міс/,
    );
  });

  it("показує масу нетто лише там, де вона відома з етикетки", () => {
    expect(getValue("refined", 5000, "Маса нетто")).toBe("4600 г");
    expect(getValue("refined", 1000, "Маса нетто")).toBeUndefined();
    expect(getValue("cold-pressed", 5000, "Маса нетто")).toBeUndefined();
  });

  it("не падає на невідомому виді олії", () => {
    const pressType = "rapeseed" as PressType;

    expect(getOilCharacteristics({ pressType, volumeMl: 1000 })).toEqual([]);
  });
});
