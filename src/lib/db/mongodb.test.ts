import { beforeEach, describe, expect, it, vi } from "vitest";

const mongooseMock = vi.hoisted(() => ({ connect: vi.fn() }));

vi.mock("mongoose", () => ({ default: mongooseMock }));

async function loadConnect() {
  vi.resetModules();
  Reflect.deleteProperty(globalThis, "mongooseConnection");
  return (await import("@/lib/db/mongodb")).connectToDatabase;
}

describe("connectToDatabase", () => {
  beforeEach(() => {
    vi.stubEnv("MONGODB_URI", "mongodb://localhost/test");
  });

  it("підключається один раз на кілька одночасних запитів", async () => {
    mongooseMock.connect.mockResolvedValue(mongooseMock);
    const connectToDatabase = await loadConnect();

    await Promise.all([connectToDatabase(), connectToDatabase()]);
    await connectToDatabase();

    expect(mongooseMock.connect).toHaveBeenCalledTimes(1);
  });

  it("після збою бази пробує підключитися знову", async () => {
    mongooseMock.connect
      .mockRejectedValueOnce(new Error("db down"))
      .mockResolvedValueOnce(mongooseMock);
    const connectToDatabase = await loadConnect();

    await expect(connectToDatabase()).rejects.toThrow("db down");
    await expect(connectToDatabase()).resolves.toBe(mongooseMock);
  });
});
