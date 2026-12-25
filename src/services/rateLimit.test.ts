import { afterEach, describe, expect, it, vi } from "vitest";
import { isRateLimited } from "@/services/rateLimit";

const rateLimit = vi.hoisted(() => ({ countDocuments: vi.fn(), create: vi.fn() }));

vi.mock("@/models/RateLimit", () => ({ RateLimit: rateLimit }));

const OPTIONS = { limit: 5, windowMs: 10 * 60 * 1000 };

describe("isRateLimited", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("пропускає запит і рахує спробу, поки ліміт не вичерпано", async () => {
    rateLimit.countDocuments.mockResolvedValue(4);

    expect(await isRateLimited("order:1.2.3.4", OPTIONS)).toBe(false);
    expect(rateLimit.create).toHaveBeenCalledWith({ key: "order:1.2.3.4" });
  });

  it("блокує запит, коли ліміт вичерпано", async () => {
    rateLimit.countDocuments.mockResolvedValue(5);

    expect(await isRateLimited("order:1.2.3.4", OPTIONS)).toBe(true);
    expect(rateLimit.create).not.toHaveBeenCalled();
  });

  it("рахує лише спроби за останні 10 хвилин", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-25T10:00:00Z"));
    rateLimit.countDocuments.mockResolvedValue(0);

    await isRateLimited("admin-login:1.2.3.4", OPTIONS);

    expect(rateLimit.countDocuments).toHaveBeenCalledWith({
      key: "admin-login:1.2.3.4",
      createdAt: { $gte: new Date("2026-12-25T09:50:00Z") },
    });
  });
});
