import { describe, expect, it } from "vitest";
import { parseCatalogView } from "./catalogView";

describe("parseCatalogView", () => {
  it.each(["grid", "large", "list"])("бере збережений вигляд %s", (view) => {
    expect(parseCatalogView(view)).toBe(view);
  });

  it.each([undefined, "", "constructor"])(
    "без вибору — плитка: %s",
    (value) => {
      expect(parseCatalogView(value)).toBe("grid");
    },
  );
});
