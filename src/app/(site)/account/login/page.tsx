import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { isGoogleEnabled } from "@/lib/auth/auth";
import { getSafeNextPath } from "@/lib/auth/safeNextPath";
import { PRIVACY_PAGE } from "@/lib/shop/legalPages";
import { getCustomerSession } from "@/services/customerSession";
import LoginForm from "./_components/LoginForm/LoginForm";
import styles from "../account.module.css";

export const metadata: Metadata = {
  title: "Вхід до кабінету",
};

interface LoginPageProps {
  searchParams: Promise<{
    next?: string | string[];
    error?: string | string[];
  }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { next, error } = await searchParams;
  const nextPath = getSafeNextPath(next);

  if (await getCustomerSession()) {
    redirect(nextPath);
  }

  return (
    <div className={styles.page}>
      <div className="container">
        <h1 className={styles.title}>Вхід до кабінету</h1>
        <p className={styles.lead}>
          У кабінеті — ваші замовлення, відстеження посилок і збережена адреса
          доставки. Замовляти можна й без входу.
        </p>

        <div className={styles.section}>
          <LoginForm
            nextPath={nextPath}
            googleEnabled={isGoogleEnabled}
            googleFailed={error !== undefined}
          />
          <p className={styles.consent}>
            Входячи, ви погоджуєтеся з{" "}
            <Link href={PRIVACY_PAGE.href}>політикою конфіденційності</Link>.
          </p>
        </div>
      </div>
    </div>
  );
}
