import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCustomerSession } from "@/services/customerSession";
import { getCustomerProfile } from "@/services/customerProfile";
import AccountNav from "./_components/AccountNav/AccountNav";
import ProfileForm from "./_components/ProfileForm/ProfileForm";
import LogoutButton from "./_components/LogoutButton/LogoutButton";
import styles from "./account.module.css";

export const metadata: Metadata = {
  title: "Особистий кабінет",
};

export default async function AccountPage() {
  const session = await getCustomerSession();

  if (!session) {
    redirect("/account/login?next=/account");
  }

  const profile = await getCustomerProfile(session);

  return (
    <div className={styles.page}>
      <div className="container">
        <h1 className={styles.title}>Особистий кабінет</h1>
        <p className={styles.lead}>
          Ці дані підставимо в кошик, щоб наступне замовлення зайняло хвилину.
        </p>

        <AccountNav active="/account" />

        <div className={styles.section}>
          <ProfileForm initialProfile={profile} />
        </div>

        <div className={styles.footer}>
          <LogoutButton />
        </div>
      </div>
    </div>
  );
}
