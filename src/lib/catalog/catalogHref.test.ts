import { describe, expect, it } from "vitest";
import { getCatalogHref } from "./catalogHref";

describe("getCatalogHref", () => {
  it.each([
    ["/catalog", "", "/catalog"],
    [
      "/catalog",
      "?sort=price-asc&category=sunflower-refined&q=5",
      "/catalog?category=sunflower-refined",
    ],
    ["/feed", "?for=broilers", "/feed?for=broilers"],
    ["/makukha", "?utm_source=viber", "/makukha"],
    ["/feed/start-dlya-nesuchky", "?for=x", "/feed/start-dlya-nesuchky"],
  ])("%s%s", (pathname, search, expected) => {
    expect(getCatalogHref(pathname, search)).toBe(expected);
  });
});
