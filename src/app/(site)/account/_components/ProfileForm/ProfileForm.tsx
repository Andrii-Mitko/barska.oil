"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import NovaPoshtaPicker from "@/components/cart/NovaPoshtaPicker/NovaPoshtaPicker";
import { EMPTY_DELIVERY } from "@/lib/delivery/deliverySelection";
import { authClient } from "@/lib/auth/authClient";
import { customerProfileSchema } from "@/validations/customerProfile.schema";
import type { CustomerProfileData } from "@/types/customerProfile";
import type { NpDeliverySelection } from "@/types/novaPoshta";
import styles from "./ProfileForm.module.css";

const fieldsSchema = customerProfileSchema.pick({ name: true, phone: true });

type ProfileFieldsInput = z.input<typeof fieldsSchema>;
type ProfileFields = z.output<typeof fieldsSchema>;

type SaveState =
  | { kind: "idle" }
  | { kind: "saved" }
  | { kind: "error"; message: string };

function readError(data: unknown): string {
  if (
    typeof data === "object" &&
    data !== null &&
    "error" in data &&
    typeof data.error === "string"
  ) {
    return data.error;
  }

  return "Не вдалося зберегти. Спробуйте ще раз.";
}

interface ProfileFormProps {
  initialProfile: CustomerProfileData;
}

export default function ProfileForm({ initialProfile }: ProfileFormProps) {
  const router = useRouter();
  const [delivery, setDelivery] = useState<NpDeliverySelection>(
    initialProfile.delivery ?? EMPTY_DELIVERY,
  );
  const [saveState, setSaveState] = useState<SaveState>({ kind: "idle" });
  const [savedName, setSavedName] = useState(initialProfile.name);
  const { data: session } = authClient.useSession();
  const sessionName = session ? session.user.name : null;
  const requestedNameRef = useRef<string | null>(null);

  // Ім'я з кабінету показуємо в шапці сайту: передаємо його в сесію.
  // Кожне ім'я — не більше одного запиту, щоб не зациклитись при збої.
  useEffect(() => {
    if (sessionName === null || !savedName || sessionName === savedName) return;
    if (requestedNameRef.current === savedName) return;

    requestedNameRef.current = savedName;
    void authClient.updateUser({ name: savedName });
  }, [sessionName, savedName]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFieldsInput, unknown, ProfileFields>({
    resolver: zodResolver(fieldsSchema),
    defaultValues: { name: initialProfile.name, phone: initialProfile.phone },
  });

  const changeDelivery = (next: NpDeliverySelection) => {
    setDelivery(next);
    setSaveState({ kind: "idle" });
  };

  const onSubmit = async (fields: ProfileFields) => {
    setSaveState({ kind: "idle" });

    try {
      const response = await fetch("/api/account/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...fields,
          // Без міста адресу не зберігаємо
          delivery: delivery.city ? delivery : null,
        }),
      });

      if (response.status === 401) {
        router.replace("/account/login?next=/account");
        return;
      }

      if (!response.ok) {
        const data: unknown = await response.json().catch(() => null);
        setSaveState({ kind: "error", message: readError(data) });
        return;
      }

      setSaveState({ kind: "saved" });
      setSavedName(fields.name);
    } catch {
      setSaveState({ kind: "error", message: "Немає зв'язку із сервером." });
    }
  };

  return (
    <form
      className={styles.form}
      onSubmit={handleSubmit(onSubmit)}
      onChange={() => setSaveState({ kind: "idle" })}
    >
      <div className={styles.field}>
        <span className={styles.label}>Пошта для входу</span>
        <p className={styles.email}>{initialProfile.email}</p>
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="profile-name">
          ПІБ
        </label>
        <input
          id="profile-name"
          className={styles.input}
          autoComplete="name"
          // Значення вже в HTML, щоб поле не блимало порожнім до завантаження JS
          defaultValue={initialProfile.name}
          {...register("name")}
        />
        {errors.name && (
          <span className={styles.error}>{errors.name.message}</span>
        )}
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="profile-phone">
          Телефон
        </label>
        <input
          id="profile-phone"
          className={styles.input}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="+380 XX XXX XX XX"
          defaultValue={initialProfile.phone}
          {...register("phone")}
        />
        {errors.phone && (
          <span className={styles.error}>{errors.phone.message}</span>
        )}
      </div>

      <NovaPoshtaPicker
        value={delivery}
        onChange={changeDelivery}
        cartWeightKg={0}
      />

      {saveState.kind === "error" && (
        <p className={styles.formError} role="alert">
          {saveState.message}
        </p>
      )}

      <div className={styles.actions}>
        <button className={styles.submit} type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Зберігаємо..." : "Зберегти"}
        </button>
        {saveState.kind === "saved" && (
          <p className={styles.saved} role="status">
            Збережено ✓
          </p>
        )}
      </div>
    </form>
  );
}
