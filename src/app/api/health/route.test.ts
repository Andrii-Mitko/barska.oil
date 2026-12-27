import { describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/health/route";

const db = vi.hoisted(() => ({ connectToDatabase: vi.fn() }));

vi.mock("@/lib/db/mongodb", () => db);

describe("GET /api/health", () => {
  it("200, коли база відповідає", async () => {
    const command = vi.fn().mockResolvedValue({ ok: 1 });
    db.connectToDatabase.mockResolvedValue({ connection: { db: { command } } });

    const response = await GET();

    expect(response.status).toBe(200);
    expect(command).toHaveBeenCalledWith({ ping: 1 });
  });

  it("503 без подробиць збою, коли база недоступна", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    db.connectToDatabase.mockRejectedValue(new Error("mongodb://user:pass@host"));

    const response = await GET();

    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ status: "error" });
  });
});
