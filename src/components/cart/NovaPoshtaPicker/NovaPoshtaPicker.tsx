"use client";

import { useCallback, useRef, type MouseEvent } from "react";
import Image from "next/image";
import AsyncCombobox from "@/components/forms/AsyncCombobox/AsyncCombobox";
import { getWarehouseWeightProblem } from "@/lib/cart/cartWeight";
import { fetchSettlements, fetchWarehouses } from "@/lib/novaPoshta/clientApi";
import type {
  NpDeliverySelection,
  NpSettlement,
  NpWarehouse,
  WarehouseKind,
} from "@/types/novaPoshta";
import styles from "./NovaPoshtaPicker.module.css";

const KIND_OPTIONS: { value: WarehouseKind; label: string }[] = [
  { value: "branch", label: "Відділення" },
  { value: "postomat", label: "Поштомат" },
];

interface NovaPoshtaPickerProps {
  value: NpDeliverySelection;
  onChange: (value: NpDeliverySelection) => void;
  cartWeightKg: number;
  cityError?: string;
  warehouseError?: string;
}

export default function NovaPoshtaPicker({
  value,
  onChange,
  cartWeightKg,
  cityError,
  warehouseError,
}: NovaPoshtaPickerProps) {
  const { city, kind, warehouse } = value;
  const cityRef = city?.cityRef ?? "";
  const isPostomat = kind === "postomat";

  const warehouseInputRef = useRef<HTMLInputElement>(null);

  // Одразу відкриваємо список відділень: поле стає активним після оновлення
  const openWarehouses = () => {
    setTimeout(() => warehouseInputRef.current?.focus(), 0);
  };

  const selectCity = (next: NpSettlement | null) => {
    onChange({ city: next, kind, warehouse: null });
    if (next) openWarehouses();
  };

  // Клік мишею чи пальцем по «Відділення» / «Поштомат» відкриває список.
  // Стрілки на клавіатурі (detail === 0) фокус не забирають.
  const handleKindClick = (event: MouseEvent<HTMLLabelElement>) => {
    if (city && event.detail > 0) openWarehouses();
  };

  const loadWarehouses = useCallback(
    (query: string, signal: AbortSignal) =>
      fetchWarehouses(cityRef, kind, query, signal),
    [cityRef, kind],
  );

  const getDisabledReason = (item: NpWarehouse) =>
    getWarehouseWeightProblem(item, cartWeightKg);

  // Кошик змінили вже після вибору відділення
  const selectedWeightProblem = warehouse
    ? getWarehouseWeightProblem(warehouse, cartWeightKg)
    : null;

  return (
    <fieldset className={styles.fieldset}>
      <legend className={styles.legend}>
        <Image
          className={styles.logo}
          src="/images/nova-poshta.svg"
          alt=""
          width={24}
          height={24}
          unoptimized
        />
        Доставка Новою Поштою
      </legend>

      <AsyncCombobox<NpSettlement>
        id="np-city"
        label="Населений пункт"
        placeholder="Почніть вводити, наприклад: Бар"
        selected={city}
        onSelect={selectCity}
        loadOptions={fetchSettlements}
        getKey={(item) => item.cityRef}
        getLabel={(item) => item.label}
        renderOption={(item) => item.label}
        minQueryLength={2}
        shortQueryText="Введіть щонайменше 2 літери"
        emptyText="Нічого не знайшли. Перевірте назву."
        error={cityError}
      />

      <div
        className={styles.kinds}
        role="radiogroup"
        aria-label="Де забрати посилку"
      >
        {KIND_OPTIONS.map((option) => (
          <label
            key={option.value}
            onClick={handleKindClick}
            className={
              option.value === kind
                ? `${styles.kind} ${styles.kindActive}`
                : styles.kind
            }
          >
            <input
              className={styles.kindInput}
              type="radio"
              name="np-kind"
              value={option.value}
              checked={option.value === kind}
              onChange={() =>
                onChange({ city, kind: option.value, warehouse: null })
              }
            />
            {option.label}
          </label>
        ))}
      </div>

      <AsyncCombobox<NpWarehouse>
        id="np-warehouse"
        inputRef={warehouseInputRef}
        label={isPostomat ? "Поштомат" : "Відділення"}
        placeholder={
          city ? "Номер або вулиця" : "Спочатку оберіть населений пункт"
        }
        disabled={!city}
        selected={warehouse}
        onSelect={(next) => onChange({ city, kind, warehouse: next })}
        loadOptions={loadWarehouses}
        sourceKey={`${cityRef}|${kind}`}
        getKey={(item) => item.ref}
        getLabel={(item) => item.name}
        renderOption={(item) => item.name}
        getDisabledReason={getDisabledReason}
        emptyText={
          isPostomat
            ? "Поштоматів не знайшли. Спробуйте інший номер або відділення."
            : "Відділень не знайшли. Спробуйте інший номер."
        }
        error={warehouseError ?? selectedWeightProblem ?? undefined}
      />
    </fieldset>
  );
}
