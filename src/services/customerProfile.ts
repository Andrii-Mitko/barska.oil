import { connectToDatabase } from "@/lib/db/mongodb";
import { deliverySelectionSchema } from "@/lib/delivery/deliverySelection";
import { CustomerProfile } from "@/models/CustomerProfile";
import type { CustomerSession } from "@/lib/auth/auth";
import type { CustomerProfileData } from "@/types/customerProfile";
import type { NpDeliverySelection } from "@/types/novaPoshta";
import type { CustomerProfileUpdate } from "@/validations/customerProfile.schema";

export async function getCustomerProfile(
  session: CustomerSession,
): Promise<CustomerProfileData> {
  await connectToDatabase();

  const profile = await CustomerProfile.findOne({ userId: session.user.id })
    .lean();

  const delivery = deliverySelectionSchema.safeParse(profile?.delivery);

  return {
    // Ім'я з Google підставляємо, поки покупець не вказав своє
    name: profile?.name || session.user.name || "",
    email: session.user.email,
    phone: profile?.phone ?? "",
    delivery: delivery.success ? delivery.data : null,
  };
}

export async function saveCustomerProfile(
  userId: string,
  data: CustomerProfileUpdate,
): Promise<void> {
  await connectToDatabase();

  await CustomerProfile.updateOne(
    { userId },
    {
      $set: { name: data.name, phone: data.phone, delivery: data.delivery },
    },
    { upsert: true },
  );
}

/**
 * Після замовлення запам'ятовуємо дані для наступного разу:
 * ім'я й телефон — якщо їх ще немає, відділення — останнє обране.
 */
export async function rememberCheckoutDetails(
  userId: string,
  details: { name: string; phone: string; delivery?: NpDeliverySelection },
): Promise<void> {
  await connectToDatabase();

  const profile = await CustomerProfile.findOne({ userId })
    .select("name phone")
    .lean();

  await CustomerProfile.updateOne(
    { userId },
    {
      $set: {
        ...(details.delivery ? { delivery: details.delivery } : {}),
        ...(profile?.name ? {} : { name: details.name }),
        ...(profile?.phone ? {} : { phone: details.phone }),
      },
    },
    { upsert: true },
  );
}
