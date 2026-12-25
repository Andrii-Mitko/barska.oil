import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ADMIN_SESSION_TTL_SECONDS,
  createAdminSessionToken,
  verifyAdminSessionToken,
} from "@/lib/auth/adminSession";

const SECRET = "test-secret-that-is-long-enough";

function toBase64Url(text: string): string {
  return Buffer.from(text).toString("base64url");
}

describe("admin session token", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("приймає щойно створений токен", async () => {
    const token = await createAdminSessionToken(SECRET);

    expect(await verifyAdminSessionToken(token, SECRET)).toBe(true);
  });

  it("щоразу створює новий токен", async () => {
    const first = await createAdminSessionToken(SECRET);
    const second = await createAdminSessionToken(SECRET);

    expect(first).not.toBe(second);
  });

  it("відхиляє токен, підписаний іншим секретом", async () => {
    const token = await createAdminSessionToken("other-secret");

    expect(await verifyAdminSessionToken(token, SECRET)).toBe(false);
  });

  it("відхиляє підроблений термін дії", async () => {
    const token = await createAdminSessionToken(SECRET);
    const [, signature] = token.split(".");
    const forgedPayload = toBase64Url(
      JSON.stringify({ exp: 9_999_999_999, sid: "forged" }),
    );

    expect(await verifyAdminSessionToken(`${forgedPayload}.${signature}`, SECRET)).toBe(
      false,
    );
  });

  it("діє 7 днів і після цього стає недійсним", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-25T10:00:00Z"));
    const token = await createAdminSessionToken(SECRET);

    vi.setSystemTime(new Date(Date.now() + (ADMIN_SESSION_TTL_SECONDS - 60) * 1000));
    expect(await verifyAdminSessionToken(token, SECRET)).toBe(true);

    vi.setSystemTime(new Date(Date.now() + 120 * 1000));
    expect(await verifyAdminSessionToken(token, SECRET)).toBe(false);
  });

  it.each([undefined, "", "abc", "a.b.c", "a.", ".b", "не-base64.підпис"])(
    "відхиляє зіпсований токен %s",
    async (token) => {
      expect(await verifyAdminSessionToken(token, SECRET)).toBe(false);
    },
  );

  it("без секрету не пускає нікого", async () => {
    const token = await createAdminSessionToken(SECRET);

    expect(await verifyAdminSessionToken(token, undefined)).toBe(false);
    expect(await verifyAdminSessionToken(token, "")).toBe(false);
  });
});
