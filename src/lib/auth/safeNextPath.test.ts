import { describe, expect, it } from "vitest";
import { getSafeNextPath } from "@/lib/auth/safeNextPath";

describe("getSafeNextPath", () => {
  it.each(["/account/orders", "/catalog?category=rafinovana", "/cart"])(
    "пропускає шлях усередині сайту: %s",
    (path) => {
      expect(getSafeNextPath(path)).toBe(path);
    },
  );

  it.each([
    "//evil.com",
    "https://evil.com",
    "evil.com",
    "/\\evil.com",
    "/account\n/evil",
    "/api/account/profile",
    "/account/login?next=/account",
    "",
  ])("не пускає на чужий сайт чи службовий шлях: %s", (path) => {
    expect(getSafeNextPath(path)).toBe("/account");
  });

  it.each([null, undefined, 42, ["/account"]])(
    "для не-рядка повертає кабінет: %s",
    (value) => {
      expect(getSafeNextPath(value)).toBe("/account");
    },
  );
});
