import type {
  NpSettlement,
  NpWarehouse,
  WarehouseKind,
} from "@/types/novaPoshta";

const FALLBACK_ERROR = "Не вдалося завантажити дані Нової Пошти";

async function getJson(url: string, signal: AbortSignal): Promise<unknown> {
  const response = await fetch(url, { signal });
  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      typeof data === "object" &&
      data !== null &&
      "error" in data &&
      typeof data.error === "string"
        ? data.error
        : FALLBACK_ERROR;

    throw new Error(message);
  }

  return data;
}

function readList<T>(data: unknown, field: string): T[] {
  if (typeof data !== "object" || data === null || !(field in data)) {
    throw new Error(FALLBACK_ERROR);
  }

  const list = (data as Record<string, unknown>)[field];

  if (!Array.isArray(list)) {
    throw new Error(FALLBACK_ERROR);
  }

  return list as T[];
}

export async function fetchSettlements(
  query: string,
  signal: AbortSignal,
): Promise<NpSettlement[]> {
  const params = new URLSearchParams({ q: query });
  const data = await getJson(`/api/np/settlements?${params}`, signal);
  return readList<NpSettlement>(data, "settlements");
}

export async function fetchWarehouses(
  cityRef: string,
  kind: WarehouseKind,
  query: string,
  signal: AbortSignal,
): Promise<NpWarehouse[]> {
  const params = new URLSearchParams({ cityRef, kind, q: query });
  const data = await getJson(`/api/np/warehouses?${params}`, signal);
  return readList<NpWarehouse>(data, "warehouses");
}

export async function fetchDeliveryPrice(
  query: string,
  signal: AbortSignal,
): Promise<number> {
  const data = await getJson(`/api/np/price?${query}`, signal);

  if (
    typeof data !== "object" ||
    data === null ||
    !("price" in data) ||
    typeof data.price !== "number"
  ) {
    throw new Error(FALLBACK_ERROR);
  }

  return data.price;
}
