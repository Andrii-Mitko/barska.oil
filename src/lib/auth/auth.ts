import "server-only";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { emailOTP } from "better-auth/plugins";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { mongoClient } from "@/lib/db/mongoClient";
import { sendEmail } from "@/lib/email/sendEmail";
import { buildEmail } from "@/lib/email/emailLayout";
import { markOtpSendFailed } from "@/lib/auth/otpSendStatus";
import { SITE_NAME } from "@/lib/seo/config";

const CODE_TTL_MINUTES = 10;

const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;

export const isGoogleEnabled = Boolean(googleClientId && googleClientSecret);

export const auth = betterAuth({
  appName: SITE_NAME,
  database: mongodbAdapter(mongoClient.db()),
  session: {
    expiresIn: 60 * 60 * 24 * 60,
    updateAge: 60 * 60 * 24,
    // Сесія перевіряється з cookie, без запиту в БД на кожній сторінці
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },
  ...(googleClientId && googleClientSecret
    ? {
        socialProviders: {
          google: {
            clientId: googleClientId,
            clientSecret: googleClientSecret,
            prompt: "select_account" as const,
          },
        },
      }
    : {}),
  account: {
    // Вхід через Google і кодом на ту саму пошту — один і той самий кабінет
    accountLinking: { enabled: true, trustedProviders: ["google"] },
  },
  rateLimit: {
    enabled: true,
    storage: "database",
    window: 60,
    max: 60,
    customRules: {
      "/email-otp/send-verification-otp": { window: 600, max: 5 },
      "/sign-in/email-otp": { window: 600, max: 10 },
    },
  },
  plugins: [
    emailOTP({
      otpLength: 6,
      expiresIn: CODE_TTL_MINUTES * 60,
      allowedAttempts: 5,
      storeOTP: "hashed",
      async sendVerificationOTP({ email, otp, type }) {
        if (type !== "sign-in") return;

        const { html, text } = buildEmail(`Код для входу: ${otp}`, [
          `Ваш код для входу в кабінет «${SITE_NAME}»: ${otp}`,
          `Код діє ${CODE_TTL_MINUTES} хвилин.`,
          "Якщо ви не намагалися увійти, просто проігноруйте цей лист.",
        ]);

        try {
          await sendEmail({
            to: email,
            subject: `Код для входу: ${otp}`,
            html,
            text,
          });
        } catch (error) {
          console.error("Login code email failed:", error);
          // Покажемо покупцю помилку замість «код надіслано»
          if (!markOtpSendFailed()) throw error;
        }
      },
    }),
    // nextCookies має бути останнім
    nextCookies(),
  ],
});

export type CustomerSession = typeof auth.$Infer.Session;
