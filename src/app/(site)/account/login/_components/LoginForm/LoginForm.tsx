"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/authClient";
import styles from "./LoginForm.module.css";

const RESEND_SECONDS = 60;
const CODE_LENGTH = 6;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface AuthError {
  code?: string;
  status?: number;
}

const ERROR_MESSAGES: Record<string, string> = {
  INVALID_OTP: "Невірний код. Перевірте лист і спробуйте ще раз.",
  OTP_EXPIRED: "Код застарів. Надішліть новий.",
  TOO_MANY_ATTEMPTS: "Забагато невдалих спроб. Надішліть новий код.",
  INVALID_EMAIL: "Перевірте адресу пошти.",
  EMAIL_SEND_FAILED:
    "Не вдалося надіслати лист із кодом. Спробуйте пізніше — замовити можна й без входу.",
};

function getErrorMessage(error: AuthError): string {
  if (error.status === 429) {
    return "Забагато спроб. Спробуйте через кілька хвилин.";
  }

  return (
    (error.code && ERROR_MESSAGES[error.code]) ||
    "Не вдалося виконати вхід. Спробуйте ще раз за хвилину."
  );
}

interface LoginFormProps {
  nextPath: string;
  googleEnabled: boolean;
  googleFailed: boolean;
}

export default function LoginForm({
  nextPath,
  googleEnabled,
  googleFailed,
}: LoginFormProps) {
  const router = useRouter();
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(
    googleFailed ? "Не вдалося увійти через Google. Спробуйте ще раз." : null,
  );
  const [secondsLeft, setSecondsLeft] = useState(0);

  const isCoolingDown = secondsLeft > 0;

  // Зворотний відлік до повторної відправки коду
  useEffect(() => {
    if (!isCoolingDown) return;

    const timer = setInterval(() => {
      setSecondsLeft((seconds) => Math.max(0, seconds - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [isCoolingDown]);

  const sendCode = async (address: string) => {
    setIsPending(true);
    setError(null);

    const { error: sendError } = await authClient.emailOtp.sendVerificationOtp(
      { email: address, type: "sign-in" },
    );

    setIsPending(false);

    if (sendError) {
      setError(getErrorMessage(sendError));
      return false;
    }

    setSecondsLeft(RESEND_SECONDS);
    return true;
  };

  const handleEmailSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const address = email.trim().toLowerCase();

    if (!EMAIL_REGEX.test(address)) {
      setError("Введіть адресу пошти, наприклад name@gmail.com");
      return;
    }

    setEmail(address);

    if (await sendCode(address)) {
      setCode("");
      setStep("code");
    }
  };

  const handleCodeSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (code.length !== CODE_LENGTH) {
      setError(`Введіть ${CODE_LENGTH} цифр із листа`);
      return;
    }

    setIsPending(true);
    setError(null);

    const { error: signInError } = await authClient.signIn.emailOtp({
      email,
      otp: code,
    });

    if (signInError) {
      setIsPending(false);
      setError(getErrorMessage(signInError));
      return;
    }

    router.replace(nextPath);
    router.refresh();
  };

  const handleGoogle = async () => {
    setIsPending(true);
    setError(null);

    const { error: googleError } = await authClient.signIn.social({
      provider: "google",
      callbackURL: nextPath,
      errorCallbackURL: `/account/login?error=google&next=${encodeURIComponent(nextPath)}`,
    });

    // Без помилки браузер уже переходить на сторінку Google
    if (googleError) {
      setIsPending(false);
      setError(getErrorMessage(googleError));
    }
  };

  const changeEmail = () => {
    setStep("email");
    setCode("");
    setError(null);
  };

  return (
    <div className={styles.wrapper}>
      {step === "email" ? (
        <form className={styles.form} onSubmit={handleEmailSubmit} noValidate>
          <label className={styles.label} htmlFor="login-email">
            Електронна пошта
          </label>
          <input
            id="login-email"
            className={styles.input}
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="name@gmail.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={isPending}
            required
          />
          <p className={styles.hint}>
            Надішлемо 6-значний код. Пароль не потрібен.
          </p>

          <button className={styles.submit} type="submit" disabled={isPending}>
            {isPending ? "Надсилаємо..." : "Отримати код"}
          </button>
        </form>
      ) : (
        <form className={styles.form} onSubmit={handleCodeSubmit} noValidate>
          <p className={styles.sentTo}>
            Код надіслано на <strong>{email}</strong>. Перевірте також папку
            «Спам».
          </p>

          <label className={styles.label} htmlFor="login-code">
            Код із листа
          </label>
          <input
            id="login-code"
            className={`${styles.input} ${styles.codeInput}`}
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={CODE_LENGTH}
            placeholder="••••••"
            value={code}
            onChange={(event) =>
              setCode(event.target.value.replace(/\D/g, "").slice(0, CODE_LENGTH))
            }
            disabled={isPending}
            autoFocus
            required
          />

          <button className={styles.submit} type="submit" disabled={isPending}>
            {isPending ? "Перевіряємо..." : "Увійти"}
          </button>

          <div className={styles.secondaryActions}>
            <button
              type="button"
              className={styles.textButton}
              onClick={() => sendCode(email)}
              disabled={isPending || isCoolingDown}
            >
              {isCoolingDown
                ? `Надіслати ще раз через ${secondsLeft} с`
                : "Надіслати код ще раз"}
            </button>
            <button
              type="button"
              className={styles.textButton}
              onClick={changeEmail}
              disabled={isPending}
            >
              Змінити пошту
            </button>
          </div>
        </form>
      )}

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      {googleEnabled && step === "email" && (
        <>
          <p className={styles.divider}>або</p>
          <button
            type="button"
            className={styles.googleButton}
            onClick={handleGoogle}
            disabled={isPending}
          >
            <svg
              className={styles.googleIcon}
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.56c2.08-1.92 3.28-4.74 3.28-8.09Z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76c-.98.66-2.23 1.06-3.72 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.11A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.44.34-2.11V7.05H2.18A11 11 0 0 0 1 12c0 1.78.43 3.45 1.18 4.95l3.66-2.84Z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.2 1.64l3.15-3.15A10.96 10.96 0 0 0 12 1 11 11 0 0 0 2.18 7.05l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38Z"
              />
            </svg>
            Увійти через Google
          </button>
        </>
      )}
    </div>
  );
}
