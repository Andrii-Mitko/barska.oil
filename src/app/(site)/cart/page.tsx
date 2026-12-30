"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useCart } from "@/context/CartContext";
import { useDeliveryPrice } from "@/hooks/useDeliveryPrice";
import {
  CUSTOMER_COMMENT_MAX,
  checkoutSchema,
  type CheckoutInput,
} from "@/validations/checkout.schema";
import {
  readSavedDelivery,
  saveDelivery,
  toDeliveryInput,
} from "@/lib/delivery/deliverySelection";
import {
  fetchCustomerProfile,
  rememberCheckoutDetails,
} from "@/lib/account/clientApi";
import { authClient } from "@/lib/auth/authClient";
import {
  PICKUP_ADDRESS,
  formatDeliveryAddress,
} from "@/lib/delivery/formatDeliveryAddress";
import {
  estimateCartWeightKg,
  getWarehouseWeightProblem,
} from "@/lib/cart/cartWeight";
import { getDeliveryPriceQuery } from "@/lib/delivery/deliveryPrice";
import { SHOP_PHONE, SHOP_PHONE_DISPLAY } from "@/lib/shop/contacts";
import { OFFER_PAGE, PRIVACY_PAGE } from "@/lib/shop/legalPages";
import {
  COD_FEE,
  PAYMENT_METHODS_BY_DELIVERY,
  getPrepaymentFrom,
  isPaymentAllowed,
} from "@/lib/shop/payment";
import {
  DISPATCH_AFTER_CONFIRMATION,
  DISPATCH_AFTER_PAYMENT,
} from "@/lib/shop/terms";
import type { NpDeliverySelection } from "@/types/novaPoshta";
import type { DeliveryMethod, PaymentMethod } from "@/types/order";
import styles from "./cart.module.css";
import BackButton from "@/components/ui/BackButton/BackButton";
import NovaPoshtaPicker from "@/components/cart/NovaPoshtaPicker/NovaPoshtaPicker";
import RadioCards, {
  type RadioCardOption,
} from "@/components/forms/RadioCards/RadioCards";
import DeliveryNote from "./_components/DeliveryNote/DeliveryNote";
import OrderSuccess, {
  type PlacedOrder,
} from "./_components/OrderSuccess/OrderSuccess";
import PickupInfo from "./_components/PickupInfo/PickupInfo";

type SubmitError =
  | { kind: "unavailable"; message: string; slugs: string[] }
  | { kind: "delivery"; message: string }
  | { kind: "validation" }
  | { kind: "rateLimit" }
  | { kind: "server" };

type AccountState =
  | { status: "loading" }
  | { status: "guest" }
  | { status: "customer"; email: string; hasName: boolean };

const DELIVERY_OPTIONS: RadioCardOption<DeliveryMethod>[] = [
  {
    value: "nova_poshta",
    label: "Нова Пошта",
    hint: "Послуги доставки оплачує замовник за тарифами Нової Пошти",
  },
  { value: "pickup", label: "Самовивіз", hint: "Безкоштовно, м. Бар" },
];

const REQUISITES_HINT = "Реквізити повідомимо, коли підтвердимо замовлення";

function getPaymentOptions(
  deliveryMethod: DeliveryMethod,
  prepaymentFrom: number | undefined,
): RadioCardOption<PaymentMethod>[] {
  const options: Record<
    PaymentMethod,
    Omit<RadioCardOption<PaymentMethod>, "value">
  > = {
    cash_on_delivery: {
      label: "Післяплата",
      hint: prepaymentFrom
        ? `Для цього замовлення потрібна передоплата від ${prepaymentFrom} ₴, решту сплатите карткою або готівкою на Новій Пошті. Комісія за переказ: ${COD_FEE}`
        : `Сплатите карткою або готівкою, коли отримаєте посилку. Комісія Нової Пошти за переказ: ${COD_FEE}`,
    },
    bank_transfer: {
      label:
        deliveryMethod === "pickup"
          ? "Переказ на рахунок заздалегідь"
          : "На рахунок",
      hint: REQUISITES_HINT,
    },
    cash_on_pickup: { label: "Готівкою на місці" },
    card_on_pickup: { label: "Карткою на місці", hint: "Є термінал" },
    transfer_on_pickup: { label: "Переказ на рахунок на місці" },
  };

  return PAYMENT_METHODS_BY_DELIVERY[deliveryMethod].map((value) => ({
    value,
    ...options[value],
  }));
}

interface UnavailableResponseItem {
  productSlug: string;
  productName: string;
}

// Безпечно дістаємо список недоступних товарів з відповіді сервера
function readUnavailableSlugs(data: unknown): string[] {
  if (typeof data !== "object" || data === null || !("unavailable" in data)) {
    return [];
  }

  const { unavailable } = data;

  if (!Array.isArray(unavailable)) {
    return [];
  }

  return unavailable
    .filter(
      (item): item is UnavailableResponseItem =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as UnavailableResponseItem).productSlug === "string",
    )
    .map((item) => item.productSlug);
}

function readTelegramUrl(data: unknown): string | null {
  if (typeof data !== "object" || data === null || !("telegramUrl" in data)) {
    return null;
  }

  const url = (data as Record<string, unknown>).telegramUrl;
  return typeof url === "string" && url.startsWith("https://t.me/")
    ? url
    : null;
}

function readNumberField(data: unknown, field: string): number | null {
  if (typeof data !== "object" || data === null || !(field in data)) {
    return null;
  }

  const value = (data as Record<string, unknown>)[field];
  return typeof value === "number" ? value : null;
}

function readErrorMessage(data: unknown, fallback: string): string {
  if (
    typeof data === "object" &&
    data !== null &&
    "error" in data &&
    typeof data.error === "string"
  ) {
    return data.error;
  }

  return fallback;
}

export default function CartPage() {
  const { items, updateQuantity, removeItem, totalSum, clearCart } = useCart();
  const [placedOrder, setPlacedOrder] = useState<PlacedOrder | null>(null);
  const [submitError, setSubmitError] = useState<SubmitError | null>(null);
  const [delivery, setDelivery] =
    useState<NpDeliverySelection>(readSavedDelivery);
  const [account, setAccount] = useState<AccountState>({ status: "loading" });

  const {
    register,
    control,
    handleSubmit,
    setValue,
    getValues,
    resetField,
    formState: { errors, isSubmitting, isSubmitted },
  } = useForm<CheckoutInput>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      deliveryMethod: "nova_poshta",
      delivery: toDeliveryInput(delivery),
    },
  });

  const [deliveryMethod, paymentMethod] = useWatch({
    control,
    name: ["deliveryMethod", "paymentMethod"],
  });
  const isPickup = deliveryMethod === "pickup";

  // Покупець увійшов у кабінет — підставляємо його дані в порожні поля
  useEffect(() => {
    const controller = new AbortController();

    fetchCustomerProfile(controller.signal).then((profile) => {
      if (profile === undefined) return;

      if (!profile) {
        setAccount({ status: "guest" });
        return;
      }

      setAccount({
        status: "customer",
        email: profile.email,
        hasName: Boolean(profile.name),
      });

      if (!getValues("customerName") && profile.name) {
        setValue("customerName", profile.name);
      }

      if (!getValues("phone") && profile.phone) {
        setValue("phone", profile.phone);
      }

      // Вибір у цьому браузері важливіший за збережений у кабінеті
      if (!readSavedDelivery().warehouse && profile.delivery?.warehouse) {
        setDelivery(profile.delivery);
        saveDelivery(profile.delivery);

        if (getValues("deliveryMethod") === "nova_poshta") {
          setValue("delivery", toDeliveryInput(profile.delivery));
        }
      }
    });

    return () => controller.abort();
  }, [getValues, setValue]);

  const cartWeightKg = estimateCartWeightKg(items);
  const codPrepaymentFrom = getPrepaymentFrom("cash_on_delivery", {
    totalSum,
    weightKg: cartWeightKg,
  });

  const deliveryPrice = useDeliveryPrice(
    delivery,
    isPickup ? null : getDeliveryPriceQuery(cartWeightKg, totalSum),
  );

  const changeDelivery = (next: NpDeliverySelection) => {
    setDelivery(next);
    saveDelivery(next);
    setValue("delivery", toDeliveryInput(next), {
      shouldValidate: isSubmitted,
    });

    if (submitError?.kind === "delivery") {
      setSubmitError(null);
    }
  };

  const changeDeliveryMethod = (next: DeliveryMethod) => {
    setValue("deliveryMethod", next);
    setValue(
      "delivery",
      next === "pickup" ? undefined : toDeliveryInput(delivery),
      { shouldValidate: isSubmitted },
    );

    // Готівку на місці не заплатиш на Новій Пошті, і навпаки
    if (paymentMethod && !isPaymentAllowed(next, paymentMethod)) {
      resetField("paymentMethod");
    }

    if (submitError?.kind === "delivery") {
      setSubmitError(null);
    }
  };

  // Показуємо тільки ті недоступні товари, що ще лежать у кошику.
  // Прибрав усі — помилка зникає сама.
  const unavailableSlugs =
    submitError?.kind === "unavailable"
      ? submitError.slugs.filter((slug) =>
          items.some((item) => item.productSlug === slug),
        )
      : [];

  const unavailableItems = items.filter((item) =>
    unavailableSlugs.includes(item.productSlug),
  );

  const visibleError =
    submitError?.kind === "unavailable" && unavailableItems.length === 0
      ? null
      : submitError;

  const removeUnavailable = () => {
    unavailableItems.forEach((item) => removeItem(item.productSlug));
    setSubmitError(null);
  };

  const onSubmit = async (data: CheckoutInput) => {
    setSubmitError(null);

    const weightProblem =
      data.delivery && delivery.warehouse
        ? getWarehouseWeightProblem(delivery.warehouse, cartWeightKg)
        : null;

    if (weightProblem) {
      setSubmitError({
        kind: "delivery",
        message: weightProblem,
      });
      return;
    }

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          items: items.map((item) => ({
            productSlug: item.productSlug,
            quantity: item.quantity,
          })),
        }),
      });

      const responseData: unknown = await response.json().catch(() => null);

      if (response.ok) {
        const fromAccount = account.status === "customer";

        if (account.status === "customer") {
          rememberCheckoutDetails({
            name: data.customerName,
            phone: data.phone,
            ...(data.delivery ? { delivery } : {}),
          });

          // Ім'я для шапки сайту, якщо в кабінеті його ще немає
          if (!account.hasName) {
            void authClient.updateUser({ name: data.customerName });
          }
        }

        setPlacedOrder({
          orderNumber: readNumberField(responseData, "orderNumber"),
          totalSum: readNumberField(responseData, "totalSum") ?? totalSum,
          deliveryMethod: data.deliveryMethod,
          deliveryAddress: data.delivery
            ? formatDeliveryAddress(data.delivery)
            : PICKUP_ADDRESS,
          paymentMethod: data.paymentMethod,
          prepaymentFrom:
            readNumberField(responseData, "prepaymentFrom") ?? undefined,
          telegramUrl: readTelegramUrl(responseData),
          fromAccount,
        });
        clearCart();
        window.scrollTo({ top: 0 });
        return;
      }

      if (response.status === 409) {
        setSubmitError({
          kind: "unavailable",
          message: readErrorMessage(
            responseData,
            "Деяких товарів уже немає в наявності.",
          ),
          slugs: readUnavailableSlugs(responseData),
        });
        return;
      }

      // Відділення закрилось або зникло з довідника НП
      if (response.status === 422) {
        changeDelivery({ ...delivery, warehouse: null });
        setSubmitError({
          kind: "delivery",
          message: readErrorMessage(
            responseData,
            "Оберіть, будь ласка, інше відділення.",
          ),
        });
        return;
      }

      if (response.status === 400) {
        setSubmitError({ kind: "validation" });
        return;
      }

      if (response.status === 429) {
        setSubmitError({ kind: "rateLimit" });
        return;
      }

      setSubmitError({ kind: "server" });
    } catch (error) {
      // Немає інтернету або сервер не відповів
      console.error(error);
      setSubmitError({ kind: "server" });
    }
  };

  if (placedOrder) {
    return (
      <div className={styles.page}>
        <div className="container">
          <OrderSuccess order={placedOrder} />
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className={styles.page}>
        <div className="container">
          <p className={styles.empty}>Кошик порожній.</p>
          <Link href="/catalog" className={styles.backLink}>
            Перейти до каталогу
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className="container">
        <BackButton fallbackHref="/catalog" label="Назад до каталогу" />
        <h1 className={styles.title}>Кошик</h1>

        <div className={styles.list}>
          {items.map((item) => {
            const subtotal = item.pricePerUnit * item.quantity;
            const isUnavailable = unavailableSlugs.includes(item.productSlug);

            return (
              <div
                key={item.productSlug}
                className={
                  isUnavailable
                    ? `${styles.item} ${styles.itemUnavailable}`
                    : styles.item
                }
              >
                <div className={styles.itemInfo}>
                  <p className={styles.itemName}>{item.productName}</p>
                  <p className={styles.itemMeta}>
                    {item.pricePerUnit} ₴/{item.unit ?? "шт"}
                  </p>
                  {isUnavailable && (
                    <p className={styles.unavailableBadge}>Немає в наявності</p>
                  )}
                </div>

                <div className={styles.itemControls}>
                  <div className={styles.quantity}>
                    <button
                      type="button"
                      className={styles.quantityButton}
                      aria-label={`Зменшити кількість: ${item.productName}`}
                      onClick={() =>
                        updateQuantity(
                          item.productSlug,
                          Math.max(1, item.quantity - 1),
                        )
                      }
                    >
                      −
                    </button>
                    <span className={styles.quantityValue}>
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      className={styles.quantityButton}
                      aria-label={`Збільшити кількість: ${item.productName}`}
                      onClick={() =>
                        updateQuantity(item.productSlug, item.quantity + 1)
                      }
                    >
                      +
                    </button>
                  </div>

                  <p className={styles.subtotal}>{subtotal} ₴</p>

                  <button
                    type="button"
                    className={styles.removeButton}
                    onClick={() => removeItem(item.productSlug)}
                  >
                    Видалити
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <p className={styles.total}>Разом: {totalSum} ₴</p>

        <form className={styles.form} onSubmit={handleSubmit(onSubmit)}>
          {account.status === "guest" && (
            <p className={styles.accountHint}>
              Маєте кабінет?{" "}
              <Link
                href="/account/login?next=/cart"
                className={styles.callLink}
              >
                Увійдіть
              </Link>{" "}
              — підставимо ваші дані, а замовлення з&apos;явиться в «Моїх
              замовленнях». Можна й без входу.
            </p>
          )}
          {account.status === "customer" && (
            <p className={styles.accountHint}>
              Ви увійшли як <strong>{account.email}</strong>. Замовлення
              з&apos;явиться в{" "}
              <Link href="/account/orders" className={styles.callLink}>
                кабінеті
              </Link>
              .
            </p>
          )}

          <div className={styles.field}>
            <label className={styles.label} htmlFor="customerName">
              ПІБ
            </label>
            <input
              id="customerName"
              className={styles.input}
              {...register("customerName")}
            />
            {errors.customerName && (
              <span className={styles.error}>
                {errors.customerName.message}
              </span>
            )}
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="phone">
              Телефон
            </label>
            <input
              id="phone"
              className={styles.input}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="+380 XX XXX XX XX"
              {...register("phone")}
            />
            {errors.phone && (
              <span className={styles.error}>{errors.phone.message}</span>
            )}
          </div>

          <RadioCards
            name="deliveryMethod"
            legend="Спосіб отримання"
            options={DELIVERY_OPTIONS}
            value={deliveryMethod}
            onChange={changeDeliveryMethod}
          />

          {isPickup ? (
            <PickupInfo />
          ) : (
            <>
              <NovaPoshtaPicker
                value={delivery}
                onChange={changeDelivery}
                cartWeightKg={cartWeightKg}
                cityError={errors.delivery?.cityRef?.message}
                warehouseError={
                  delivery.city
                    ? errors.delivery?.warehouseRef?.message
                    : undefined
                }
              />
              <DeliveryNote
                price={deliveryPrice}
                // Вага мішка є лише в комбікорму
                isOwnProduction={items.every((item) => !item.weightKg)}
              />
            </>
          )}

          <Controller
            name="paymentMethod"
            control={control}
            render={({ field, fieldState }) => (
              <RadioCards
                name={field.name}
                legend="Спосіб оплати"
                options={getPaymentOptions(deliveryMethod, codPrepaymentFrom)}
                value={field.value}
                onChange={field.onChange}
                firstInputRef={field.ref}
                error={fieldState.error?.message}
              />
            )}
          />

          <div className={styles.field}>
            <label className={styles.label} htmlFor="customerComment">
              Коментар до замовлення (необов&apos;язково)
            </label>
            <textarea
              id="customerComment"
              className={`${styles.input} ${styles.textarea}`}
              rows={3}
              maxLength={CUSTOMER_COMMENT_MAX}
              placeholder={
                isPickup
                  ? "Наприклад: заберу в суботу зранку"
                  : "Наприклад: зателефонуйте перед відправкою"
              }
              {...register("customerComment")}
            />
            {errors.customerComment && (
              <span className={styles.error}>
                {errors.customerComment.message}
              </span>
            )}
          </div>

          {visibleError && (
            <div className={styles.formError} role="alert">
              {visibleError.kind === "unavailable" && (
                <>
                  <p className={styles.formErrorTitle}>
                    {visibleError.message}
                  </p>
                  <ul className={styles.formErrorList}>
                    {unavailableItems.map((item) => (
                      <li key={item.productSlug}>{item.productName}</li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    className={styles.formErrorAction}
                    onClick={removeUnavailable}
                  >
                    Прибрати їх з кошика
                  </button>
                </>
              )}

              {visibleError.kind === "delivery" && (
                <p className={styles.formErrorTitle}>{visibleError.message}</p>
              )}

              {visibleError.kind === "validation" && (
                <p className={styles.formErrorTitle}>
                  Перевірте, будь ласка, дані у формі та спробуйте ще раз.
                </p>
              )}

              {visibleError.kind === "rateLimit" && (
                <>
                  <p className={styles.formErrorTitle}>
                    Забагато заявок підряд. Спробуйте за 10 хвилин.
                  </p>
                  <p className={styles.formErrorText}>
                    Або зателефонуйте нам:{" "}
                    <a href={`tel:${SHOP_PHONE}`} className={styles.callLink}>
                      {SHOP_PHONE_DISPLAY}
                    </a>
                  </p>
                </>
              )}

              {visibleError.kind === "server" && (
                <>
                  <p className={styles.formErrorTitle}>
                    Не вдалося надіслати заявку. Спробуйте ще раз за хвилину.
                  </p>
                  <p className={styles.formErrorText}>
                    Або просто зателефонуйте нам — оформимо замовлення по
                    телефону:{" "}
                    <a href={`tel:${SHOP_PHONE}`} className={styles.callLink}>
                      {SHOP_PHONE_DISPLAY}
                    </a>
                  </p>
                </>
              )}
            </div>
          )}

          {/* Пастка для ботів: людина цього поля не бачить */}
          <div className={styles.honeypot} aria-hidden="true">
            <label htmlFor="website">Не заповнюйте це поле</label>
            <input
              id="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              {...register("website")}
            />
          </div>

          {!isPickup && (
            <p className={styles.terms}>
              Відправимо{" "}
              <strong>
                {paymentMethod === "cash_on_delivery" && !codPrepaymentFrom
                  ? DISPATCH_AFTER_CONFIRMATION
                  : DISPATCH_AFTER_PAYMENT}
              </strong>
              , а якщо встигнемо, то вже того ж дня.
            </p>
          )}

          <button
            className={styles.submit}
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Надсилаємо..." : "Оформити замовлення"}
          </button>

          <p className={styles.consent}>
            Натискаючи кнопку, ви погоджуєтеся з умовами{" "}
            <Link href={OFFER_PAGE.href} target="_blank">
              публічної оферти
            </Link>{" "}
            та{" "}
            <Link href={PRIVACY_PAGE.href} target="_blank">
              політикою конфіденційності
            </Link>
            .
          </p>
        </form>
      </div>
    </div>
  );
}
