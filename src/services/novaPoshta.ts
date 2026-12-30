import "server-only";
import { unstable_cache } from "next/cache";
import { splitIntoParcels } from "@/lib/delivery/deliveryPrice";
import type {
  NpSettlement,
  NpTrackingStatus,
  NpWarehouse,
  WarehouseKind,
} from "@/types/novaPoshta";

const API_URL = "https://api.novaposhta.ua/v2.0/json/";
const TIMEOUT_MS = 8000;
const RETRY_DELAY_MS = 400;
const DAY_SECONDS = 24 * 60 * 60;

const MAX_SETTLEMENTS = 15;
const MAX_WAREHOUSES = 100;
// Стільки ТТН НП приймає в одному запиті трекінгу
const TRACKING_BATCH_SIZE = 100;

// Довідник типів складів НП (Address.getWarehouseTypes)
const WAREHOUSE_TYPE = {
  postOffice: "841339c7-591a-42e2-8233-7a0a00f0ed6f",
  cargoOffice: "9a68df70-0267-42a8-bb5c-37f427e36ee4",
  postomat: "f9316480-5f2d-425d-bc2c-ac7cd29decf0",
} as const;

// Коди помилок НП «City not found» і «CityRecipient not found»
const CITY_NOT_FOUND_CODES = ["20000900768", "20000200103"];

// Звідки відправляємо: м. Бар
const SENDER_CITY_REF = "2f74cb93-c870-11dd-88ed-001d92f78697";

const SETTLEMENT_TYPE_ORDER = ["м.", "смт", "с-ще", "с."];

export class NovaPoshtaError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NovaPoshtaError";
  }
}

// НП працює, але такого населеного пункту в неї немає (наприклад, давно
// збережений у браузері). Повторювати запит немає сенсу
export class NovaPoshtaCityNotFoundError extends NovaPoshtaError {
  constructor() {
    super("City not found");
    this.name = "NovaPoshtaCityNotFoundError";
  }
}

interface NpResponse<T> {
  success: boolean;
  data: T[];
  errors: string[];
  errorCodes?: string[];
}

interface RawSettlement {
  Present: string;
  MainDescription: string;
  DeliveryCity: string;
  Warehouses: number;
  SettlementTypeCode: string;
}

interface RawSettlementsPage {
  TotalCount: number;
  Addresses: RawSettlement[];
}

interface RawWarehouse {
  Ref: string;
  CityRef: string;
  Number: string;
  Description: string;
  ShortAddress: string;
  CategoryOfWarehouse: string;
  PostMachineType: string;
  TotalMaxWeightAllowed: string;
  WarehouseStatus: string;
  DenyToSelect: string;
}

interface RawTrackingDocument {
  Number: string;
  StatusCode: string;
  Status: string;
  ScheduledDeliveryDate: string;
}

interface RawDocumentPrice {
  Cost: number | string;
}

type NpModel = "Address" | "TrackingDocument" | "InternetDocument";

async function request<T>(
  apiKey: string,
  modelName: NpModel,
  calledMethod: string,
  methodProperties: Record<string, unknown>,
): Promise<T[]> {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      apiKey,
      modelName,
      calledMethod,
      methodProperties,
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new NovaPoshtaError(`HTTP ${response.status}`);
  }

  const json = (await response
    .json()
    .catch(() => null)) as NpResponse<T> | null;

  if (!json) {
    throw new NovaPoshtaError("Відповідь не у форматі JSON");
  }

  if (!json.success) {
    if (json.errorCodes?.some((code) => CITY_NOT_FOUND_CODES.includes(code))) {
      throw new NovaPoshtaCityNotFoundError();
    }

    throw new NovaPoshtaError(json.errors.join("; ") || "Невідома помилка");
  }

  return json.data;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isWorthRetrying(error: unknown): error is NovaPoshtaError {
  return (
    error instanceof NovaPoshtaError &&
    !(error instanceof NovaPoshtaCityNotFoundError)
  );
}

// НП не пропускає кілька одночасних запитів з одним ключем,
// а довідники й трекінг віддає і без ключа. Тому: з ключем → без ключа → ще раз.
async function callNovaPoshta<T>(
  modelName: NpModel,
  calledMethod: string,
  methodProperties: Record<string, unknown>,
): Promise<T[]> {
  const apiKey = process.env.NOVA_POSHTA_API_KEY ?? "";

  if (apiKey) {
    try {
      return await request<T>(
        apiKey,
        modelName,
        calledMethod,
        methodProperties,
      );
    } catch (error) {
      if (!isWorthRetrying(error)) throw error;
      console.warn(`Nova Poshta ${calledMethod} з ключем: ${error.message}`);
    }
  }

  try {
    return await request<T>("", modelName, calledMethod, methodProperties);
  } catch (error) {
    if (!isWorthRetrying(error)) throw error;
    await wait(RETRY_DELAY_MS);
    return request<T>("", modelName, calledMethod, methodProperties);
  }
}

function callAddressApi<T>(
  calledMethod: string,
  methodProperties: Record<string, unknown>,
): Promise<T[]> {
  return callNovaPoshta<T>("Address", calledMethod, methodProperties);
}

function normalizeText(text: string): string {
  return text.toLocaleLowerCase("uk").replace(/[’ʼ`]/g, "'").trim();
}

function settlementTypeRank(typeCode: string): number {
  const index = SETTLEMENT_TYPE_ORDER.indexOf(typeCode);
  return index === -1 ? SETTLEMENT_TYPE_ORDER.length : index;
}

async function fetchSettlements(query: string): Promise<NpSettlement[]> {
  const pages = await callAddressApi<RawSettlementsPage>("searchSettlements", {
    CityName: query,
    Limit: "50",
    Page: "1",
  });

  const normalizedQuery = normalizeText(query);

  const matchRank = (settlement: RawSettlement): number => {
    const name = normalizeText(settlement.MainDescription);
    if (name === normalizedQuery) return 0;
    if (name.startsWith(normalizedQuery)) return 1;
    return 2;
  };

  const seen = new Set<string>();

  return (pages[0]?.Addresses ?? [])
    .filter(
      (settlement) => settlement.Warehouses > 0 && settlement.DeliveryCity,
    )
    .sort(
      (a, b) =>
        matchRank(a) - matchRank(b) ||
        settlementTypeRank(a.SettlementTypeCode) -
          settlementTypeRank(b.SettlementTypeCode) ||
        b.Warehouses - a.Warehouses,
    )
    .filter((settlement) => {
      if (seen.has(settlement.DeliveryCity)) return false;
      seen.add(settlement.DeliveryCity);
      return true;
    })
    .slice(0, MAX_SETTLEMENTS)
    .map((settlement) => ({
      cityRef: settlement.DeliveryCity,
      name: settlement.MainDescription,
      label: settlement.Present,
      warehousesCount: settlement.Warehouses,
    }));
}

// Прибираємо те, куди клієнт не зможе отримати посилку:
// склади фулфілменту, поштомати "тільки для мешканців", закриті відділення
function toWarehouse(raw: RawWarehouse): NpWarehouse | null {
  if (
    raw.CategoryOfWarehouse === "Fulfillment" ||
    raw.PostMachineType === "ForResidentsOfEntrance" ||
    raw.DenyToSelect === "1" ||
    /closed/i.test(raw.WarehouseStatus)
  ) {
    return null;
  }

  const maxWeightKg = Number(raw.TotalMaxWeightAllowed);

  return {
    ref: raw.Ref,
    cityRef: raw.CityRef,
    number: raw.Number,
    kind: raw.CategoryOfWarehouse === "Postomat" ? "postomat" : "branch",
    name: raw.Description,
    shortAddress: raw.ShortAddress,
    maxWeightKg: maxWeightKg > 0 ? maxWeightKg : null,
  };
}

function toWarehouses(rawList: RawWarehouse[]): NpWarehouse[] {
  return rawList
    .map(toWarehouse)
    .filter((warehouse): warehouse is NpWarehouse => warehouse !== null);
}

function warehouseNumber(warehouse: NpWarehouse): number {
  const value = Number.parseInt(warehouse.number, 10);
  return Number.isNaN(value) ? Number.MAX_SAFE_INTEGER : value;
}

// Відділень у місті небагато (у Києві ~650): беремо всі раз на добу,
// а пошук по номеру чи вулиці робимо самі, без нових запитів до НП
async function fetchBranches(cityRef: string): Promise<NpWarehouse[]> {
  const branches: NpWarehouse[] = [];

  // По черзі, не паралельно — через обмеження НП
  const typeRefs = [WAREHOUSE_TYPE.postOffice, WAREHOUSE_TYPE.cargoOffice];

  for (const typeRef of typeRefs) {
    const rawList = await callAddressApi<RawWarehouse>("getWarehouses", {
      CityRef: cityRef,
      TypeOfWarehouseRef: typeRef,
      Limit: "1000",
      Page: "1",
    });

    branches.push(...toWarehouses(rawList));
  }

  return branches;
}

// Поштоматів у великому місті тисячі, тому шукаємо через НП
async function fetchPostomats(
  cityRef: string,
  query: string,
): Promise<NpWarehouse[]> {
  const rawList = await callAddressApi<RawWarehouse>("getWarehouses", {
    CityRef: cityRef,
    TypeOfWarehouseRef: WAREHOUSE_TYPE.postomat,
    ...(query ? { FindByString: query } : {}),
    Limit: "300",
    Page: "1",
  });

  return toWarehouses(rawList);
}

async function fetchWarehouseByRef(ref: string): Promise<NpWarehouse | null> {
  const warehouses = await callAddressApi<RawWarehouse>("getWarehouses", {
    Ref: ref,
    Limit: "1",
  });

  return warehouses[0] ? toWarehouse(warehouses[0]) : null;
}

export const searchSettlements = unstable_cache(
  fetchSettlements,
  ["np-settlements"],
  { revalidate: DAY_SECONDS },
);

const getBranches = unstable_cache(fetchBranches, ["np-branches"], {
  revalidate: DAY_SECONDS,
});

const getPostomats = unstable_cache(fetchPostomats, ["np-postomats"], {
  revalidate: DAY_SECONDS,
});

export async function getWarehouses(
  cityRef: string,
  kind: WarehouseKind,
  query: string,
): Promise<NpWarehouse[]> {
  const normalizedQuery = normalizeText(query);

  const warehouses =
    kind === "postomat"
      ? await getPostomats(cityRef, query)
      : (await getBranches(cityRef)).filter((branch) =>
          normalizeText(`${branch.name} ${branch.shortAddress}`).includes(
            normalizedQuery,
          ),
        );

  // Точний збіг номера ("25" → №25) — першим
  const exactNumber = query.replace(/\D/g, "");

  return [...warehouses]
    .sort(
      (a, b) =>
        Number(b.number === exactNumber) - Number(a.number === exactNumber) ||
        warehouseNumber(a) - warehouseNumber(b),
    )
    .slice(0, MAX_WAREHOUSES);
}

export const getWarehouseByRef = unstable_cache(
  fetchWarehouseByRef,
  ["np-warehouse"],
  { revalidate: DAY_SECONDS },
);

async function fetchDeliveryPrice(
  cityRef: string,
  kind: WarehouseKind,
  weightKg: number,
  sum: number,
): Promise<number> {
  const parcels = splitIntoParcels(weightKg);

  const [document] = await callNovaPoshta<RawDocumentPrice>(
    "InternetDocument",
    "getDocumentPrice",
    {
      CitySender: SENDER_CITY_REF,
      CityRecipient: cityRef,
      ServiceType:
        kind === "postomat" ? "WarehousePostomat" : "WarehouseWarehouse",
      CargoType: "Parcel",
      Weight: String(weightKg),
      SeatsAmount: String(parcels.length),
      // Без розмірів НП не приймає, а малі не впливають на ціну: рахуємо за вагою
      OptionsSeat: parcels.map((parcelKg) => ({
        weight: String(parcelKg),
        volumetricWidth: "10",
        volumetricLength: "10",
        volumetricHeight: "10",
      })),
      Cost: String(sum),
    },
  );
  const price = Math.round(Number(document?.Cost));

  if (!(price > 0)) {
    throw new NovaPoshtaError("Немає ціни у відповіді");
  }

  return price;
}

/** Скільки покупець заплатить за доставку посилки з м. Бар, грн */
export const getDeliveryPrice = unstable_cache(
  fetchDeliveryPrice,
  ["np-price"],
  { revalidate: DAY_SECONDS },
);

// "24-12-2026 13:00:00" → "24.12.2026 13:00"
function formatNpDate(value: string): string | null {
  const match = /^(\d{2})[.-](\d{2})[.-](\d{4})(?:\s+(\d{2}):(\d{2}))?/.exec(
    value.trim(),
  );

  if (!match) return null;

  const [, day, month, year, hours, minutes] = match;
  const date = `${day}.${month}.${year}`;
  return hours ? `${date} ${hours}:${minutes}` : date;
}

/**
 * Поточний статус посилок у НП. Телефон одержувача дає повнішу відповідь.
 * Живі дані, тому без кешу.
 */
export async function getTrackingStatuses(
  documents: { ttn: string; phone: string }[],
): Promise<NpTrackingStatus[]> {
  const statuses: NpTrackingStatus[] = [];

  for (let start = 0; start < documents.length; start += TRACKING_BATCH_SIZE) {
    const batch = documents.slice(start, start + TRACKING_BATCH_SIZE);

    const rawList = await callNovaPoshta<RawTrackingDocument>(
      "TrackingDocument",
      "getStatusDocuments",
      {
        Documents: batch.map(({ ttn, phone }) => ({
          DocumentNumber: ttn,
          Phone: phone.replace(/\D/g, ""),
        })),
      },
    );

    for (const raw of rawList) {
      const statusCode = Number(raw.StatusCode);
      if (!raw.Number || Number.isNaN(statusCode)) continue;

      statuses.push({
        ttn: raw.Number,
        statusCode,
        status: raw.Status,
        scheduledDeliveryDate: formatNpDate(raw.ScheduledDeliveryDate ?? ""),
      });
    }
  }

  return statuses;
}
