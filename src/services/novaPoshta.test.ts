import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  NovaPoshtaCityNotFoundError,
  NovaPoshtaError,
  getWarehouses,
} from "@/services/novaPoshta";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));

const CITY_REF = "11111111-1111-1111-1111-111111111111";
const fetchMock = vi.fn();

function answer(body: object) {
  fetchMock.mockImplementation(() =>
    Promise.resolve(new Response(JSON.stringify(body))),
  );
}

describe("getWarehouses", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("NOVA_POSHTA_API_KEY", "test-key");
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  it("невідомий населений пункт — окрема помилка, без повторних запитів", async () => {
    answer({
      success: false,
      data: [],
      errors: ["City not found"],
      errorCodes: ["20000900768"],
    });

    await expect(getWarehouses(CITY_REF, "branch", "")).rejects.toBeInstanceOf(
      NovaPoshtaCityNotFoundError,
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("інші помилки НП пробує ще двічі", async () => {
    answer({ success: false, data: [], errors: ["To many requests"] });

    const result = getWarehouses(CITY_REF, "branch", "");

    await expect(result).rejects.toBeInstanceOf(NovaPoshtaError);
    await expect(result).rejects.not.toBeInstanceOf(
      NovaPoshtaCityNotFoundError,
    );
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});
