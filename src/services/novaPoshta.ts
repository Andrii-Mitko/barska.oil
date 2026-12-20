import "server-only";
import { unstable_cache } from "next/cache";
import type {
  NpSettlement,
  NpWarehouse,
  WarehouseKind,
} from "@/types/novaPoshta";

const API_URL = "https://api.novaposhta.ua/v2.0/json/";
const TIMEOUT_MS = 8000;
const DAY_SECONDS = 24 * 60 * 60;

const MAX_SETTLEMENTS = 15;
const MAX_WAREHOUSES = 100;

// Довідник типів складів НП (Address.getWarehouseTypes)
const WAREHOUSE_TYPE = {
  postOffice: "841339c7-591a-42e2-8233-7a0a00f0ed6f",
  cargoOffice: "9a68df70-0267-42a8-bb5c-37f427e36ee4",
  postomat: "f9316480-5f2d-425d-bc2c-ac7cd29decf0",
} as const;

const SETTLEMENT_TYPE_ORDER = ["м.", "смт", "с-ще", "с."];

export class NovaPoshtaError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NovaPoshtaError";
  }
}

interface NpResponse<T> {
  success: boolean;
  data: T[];
  errors: string[];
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

async function request<T>(
  apiKey: string,
  calledMethod: string,
  methodProperties: Record<string, unknown>,
): Promise<T[]> {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      apiKey,
      modelName: "Address",
      calledMethod,
      methodProperties,
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new NovaPoshtaError(`HTTP ${response.status}`);
  }

  const json = (await response.json()) as NpResponse<T>;

  if (!json.success) {
    throw new NovaPoshtaError(json.errors.join("; ") || "Невідома помилка");
  }

  return json.data;
}

// Довідники НП віддає і без ключа. Якщо ключ перестав працювати,
// оформлення не ламаємо, а пишемо в лог, щоб його замінити.
async function callAddressApi<T>(
  calledMethod: string,
  methodProperties: Record<string, unknown>,
): Promise<T[]> {
  const apiKey = process.env.NOVA_POSHTA_API_KEY ?? "";

  try {
    return await request<T>(apiKey, calledMethod, methodProperties);
  } catch (error) {
    if (
      apiKey &&
      error instanceof NovaPoshtaError &&
      /api ?key/i.test(error.message)
    ) {
      console.error("Nova Poshta: ключ API не працює —", error.message);
      return request<T>("", calledMethod, methodProperties);
    }

    throw error;
  }
}

function normalizeText(text: string): string {
  return text
    .toLocaleLowerCase("uk")
    .replace(/[’ʼ`]/g, "'")
    .trim();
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
    .filter((settlement) => settlement.Warehouses > 0 && settlement.DeliveryCity)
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

function warehouseNumber(warehouse: NpWarehouse): number {
  const value = Number.parseInt(warehouse.number, 10);
  return Number.isNaN(value) ? Number.MAX_SAFE_INTEGER : value;
}

async function fetchWarehouses(
  cityRef: string,
  kind: WarehouseKind,
  query: string,
): Promise<NpWarehouse[]> {
  const typeRefs =
    kind === "postomat"
      ? [WAREHOUSE_TYPE.postomat]
      : [WAREHOUSE_TYPE.postOffice, WAREHOUSE_TYPE.cargoOffice];

  const results = await Promise.all(
    typeRefs.map((typeRef) =>
      callAddressApi<RawWarehouse>("getWarehouses", {
        CityRef: cityRef,
        TypeOfWarehouseRef: typeRef,
        ...(query ? { FindByString: query } : {}),
        Limit: kind === "postomat" ? "300" : "1000",
        Page: "1",
      }),
    ),
  );

  // Точний збіг номера ("25" → №25) — першим
  const exactNumber = query.replace(/\D/g, "");

  return results
    .flat()
    .map(toWarehouse)
    .filter((warehouse): warehouse is NpWarehouse => warehouse !== null)
    .sort(
      (a, b) =>
        Number(b.number === exactNumber) - Number(a.number === exactNumber) ||
        warehouseNumber(a) - warehouseNumber(b),
    )
    .slice(0, MAX_WAREHOUSES);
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

export const getWarehouses = unstable_cache(
  fetchWarehouses,
  ["np-warehouses"],
  { revalidate: DAY_SECONDS },
);

export const getWarehouseByRef = unstable_cache(
  fetchWarehouseByRef,
  ["np-warehouse"],
  { revalidate: DAY_SECONDS },
);
