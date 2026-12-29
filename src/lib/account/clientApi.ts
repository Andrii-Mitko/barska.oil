import { deliverySelectionSchema } from "@/lib/delivery/deliverySelection";
import type { CustomerProfileData } from "@/types/customerProfile";
import type { NpDeliverySelection } from "@/types/novaPoshta";

function readProfile(data: unknown): CustomerProfileData | null {
  if (typeof data !== "object" || data === null) return null;

  const { name, email, phone, delivery } = data as Record<string, unknown>;

  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof phone !== "string"
  ) {
    return null;
  }

  const parsedDelivery = deliverySelectionSchema.safeParse(delivery);

  return {
    name,
    email,
    phone,
    delivery: parsedDelivery.success ? parsedDelivery.data : null,
  };
}

/**
 * Дані покупця для кошика.
 * null — гість (або не вдалося), undefined — запит скасували.
 */
export async function fetchCustomerProfile(
  signal: AbortSignal,
): Promise<CustomerProfileData | null | undefined> {
  try {
    const response = await fetch("/api/account/profile", { signal });
    if (!response.ok) return null;
    return readProfile(await response.json());
  } catch {
    return signal.aborted ? undefined : null;
  }
}

// Після замовлення з кабінету: ці дані підставляться наступного разу
export function rememberCheckoutDetails(details: {
  name: string;
  phone: string;
  delivery?: NpDeliverySelection;
}): void {
  fetch("/api/account/profile/remember", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(details),
    keepalive: true,
  }).catch(() => {
    // Не критично: адресу можна змінити в кабінеті
  });
}
