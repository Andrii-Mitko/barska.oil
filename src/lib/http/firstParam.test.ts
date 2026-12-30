import { describe, expect, it } from "vitest";
import { firstParam } from "@/lib/http/firstParam";

describe("firstParam", () => {
  it("з повторених параметрів бере перший", () => {
    expect(firstParam(["олія", "макуха"])).toBe("олія");
  });

  it("звичайний параметр і його відсутність не чіпає", () => {
    expect(firstParam("олія")).toBe("олія");
    expect(firstParam(undefined)).toBeUndefined();
  });
});
