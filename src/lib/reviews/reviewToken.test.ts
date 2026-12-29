import { beforeEach, describe, expect, it, vi } from "vitest";
import { getReviewPath, readReviewToken } from "@/lib/reviews/reviewToken";

const ORDER_ID = "6560f1c2a1b2c3d4e5f60789";
const OTHER_ID = "6560f1c2a1b2c3d4e5f60780";

function getToken(orderId: string): string {
  return getReviewPath(orderId)!.replace("/review/", "");
}

describe("посилання на відгук", () => {
  beforeEach(() => {
    vi.stubEnv("BETTER_AUTH_SECRET", "test-secret");
  });

  it("відкриває своє замовлення", () => {
    expect(readReviewToken(getToken(ORDER_ID))).toBe(ORDER_ID);
  });

  it("з чужим номером або підробленим підписом не працює", () => {
    const signature = getToken(ORDER_ID).slice(ORDER_ID.length + 1);

    expect(readReviewToken(`${OTHER_ID}-${signature}`)).toBeNull();
    expect(readReviewToken(`${ORDER_ID}-${"a".repeat(22)}`)).toBeNull();
    expect(readReviewToken(ORDER_ID)).toBeNull();
    expect(readReviewToken("")).toBeNull();
  });

  it("без секрету посилань не робить", () => {
    const token = getToken(ORDER_ID);
    vi.stubEnv("BETTER_AUTH_SECRET", "");

    expect(getReviewPath(ORDER_ID)).toBeNull();
    expect(readReviewToken(token)).toBeNull();
  });
});
