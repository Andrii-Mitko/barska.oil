export type WarehouseKind = "branch" | "postomat";

export interface NpSettlement {
  cityRef: string;
  name: string;
  label: string;
  warehousesCount: number;
}

export interface NpWarehouse {
  ref: string;
  cityRef: string;
  number: string;
  kind: WarehouseKind;
  name: string;
  shortAddress: string;
  // Обмеження ваги від самої НП (null — без обмеження)
  maxWeightKg: number | null;
}

export interface NpDeliverySelection {
  city: NpSettlement | null;
  kind: WarehouseKind;
  warehouse: NpWarehouse | null;
}

export interface NpTrackingStatus {
  ttn: string;
  statusCode: number;
  status: string;
  scheduledDeliveryDate: string | null;
}
