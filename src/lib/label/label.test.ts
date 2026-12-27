import { describe, expect, it } from "vitest";
import { getLabelRows, LABEL_VALUE_MAX } from "@/lib/label/labelFields";
import { applyLabelPreset, OIL_LABEL_PRESETS } from "@/lib/label/labelPresets";
import { labelInfoSchema } from "@/validations/labelInfo.schema";

describe("getLabelRows", () => {
  it("показує лише заповнені поля у сталому порядку", () => {
    const rows = getLabelRows({
      standard: "ДСТУ 4492:2005",
      storage: "   ",
      composition: "Олія соняшникова",
    });

    expect(rows).toEqual([
      { title: "Склад", value: "Олія соняшникова" },
      { title: "Стандарт", value: "ДСТУ 4492:2005" },
    ]);
  });

  it("не падає на старих товарах без даних з етикетки", () => {
    expect(getLabelRows(undefined)).toEqual([]);
    expect(getLabelRows(null)).toEqual([]);
  });
});

describe("applyLabelPreset", () => {
  it("заповнює порожні поля і не чіпає введене вручну", () => {
    const result = applyLabelPreset(
      { composition: "Свій склад", standard: " " },
      OIL_LABEL_PRESETS.refined,
    );

    expect(result.composition).toBe("Свій склад");
    expect(result.standard).toBe("ДСТУ 4492:2005");
    expect(result.manufacturer).toContain("Інтерпром");
  });

  it("не вигадує масу нетто та умови зберігання", () => {
    const result = applyLabelPreset({}, OIL_LABEL_PRESETS.refined);

    expect(result.netWeight).toBeUndefined();
    expect(result.storage).toBeUndefined();
  });
});

describe("OIL_LABEL_PRESETS", () => {
  it("має різний термін придатності для рафінованої та нерафінованої олії", () => {
    expect(OIL_LABEL_PRESETS.refined.shelfLife).toMatch(/^18 місяців/);
    expect(OIL_LABEL_PRESETS["cold-pressed"].shelfLife).toMatch(/^12 місяців/);
  });
});

describe("labelInfoSchema", () => {
  it("прибирає порожні поля, щоб вони зникли з бази", () => {
    const result = labelInfoSchema.parse({
      composition: "  Олія соняшникова  ",
      netWeight: "",
      storage: "   ",
    });

    expect(result).toEqual({ composition: "Олія соняшникова" });
  });

  it("відхиляє задовгий текст і відкидає невідомі поля", () => {
    const tooLong = "а".repeat(LABEL_VALUE_MAX + 1);

    expect(labelInfoSchema.safeParse({ storage: tooLong }).success).toBe(false);
    expect(labelInfoSchema.parse({ price: "1", $set: "x" })).toEqual({});
  });

  it("приймає всі готові тексти", () => {
    for (const preset of Object.values(OIL_LABEL_PRESETS)) {
      expect(labelInfoSchema.parse(preset)).toEqual(preset);
    }
  });
});
