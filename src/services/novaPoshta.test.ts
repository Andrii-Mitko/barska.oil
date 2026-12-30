import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  NovaPoshtaCityNotFoundError,
  NovaPoshtaError,
  getDeliveryPrice,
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

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("NOVA_POSHTA_API_KEY", "test-key");
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

describe("getWarehouses", () => {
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

describe("getDeliveryPrice", () => {
  it("питає ціну з м. Бар і ділить важке замовлення на місця до 30 кг", async () => {
    answer({ success: true, data: [{ Cost: 400.25 }], errors: [] });

    await expect(getDeliveryPrice(CITY_REF, "branch", 45, 500)).resolves.toBe(
      400,
    );

    const body = JSON.parse(String(fetchMock.mock.calls[0][1].body));
    expect(body).toMatchObject({
      modelName: "InternetDocument",
      calledMethod: "getDocumentPrice",
      methodProperties: {
        CitySender: "2f74cb93-c870-11dd-88ed-001d92f78697",
        CityRecipient: CITY_REF,
        ServiceType: "WarehouseWarehouse",
        Weight: "45",
        SeatsAmount: "2",
        OptionsSeat: [{ weight: "30" }, { weight: "15" }],
        Cost: "500",
      },
    });
  });

  it("для поштомата просить тариф поштомата", async () => {
    answer({ success: true, data: [{ Cost: 145 }], errors: [] });
    await getDeliveryPrice(CITY_REF, "postomat", 5, 500);

    const body = JSON.parse(String(fetchMock.mock.calls[0][1].body));
    expect(body.methodProperties.ServiceType).toBe("WarehousePostomat");
  });

  it("порожня відповідь — помилка, а не 0 ₴", async () => {
    answer({ success: true, data: [], errors: [] });

    await expect(
      getDeliveryPrice(CITY_REF, "branch", 5, 500),
    ).rejects.toBeInstanceOf(NovaPoshtaError);
  });
});
