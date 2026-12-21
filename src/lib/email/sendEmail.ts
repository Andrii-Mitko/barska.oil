import "server-only";
import { SITE_NAME } from "@/lib/seo/config";

const BREVO_API_URL = "https://api.brevo.com/v3/smtp/email";
const TIMEOUT_MS = 10_000;

interface SendEmailParams {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export function isEmailConfigured(): boolean {
  return Boolean(process.env.BREVO_API_KEY && process.env.EMAIL_FROM);
}

export async function sendEmail({
  to,
  subject,
  html,
  text,
}: SendEmailParams): Promise<void> {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.EMAIL_FROM;

  if (!apiKey || !senderEmail) {
    throw new Error("Не задано BREVO_API_KEY або EMAIL_FROM");
  }

  const response = await fetch(BREVO_API_URL, {
    method: "POST",
    headers: {
      accept: "application/json",
      "api-key": apiKey,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      sender: { name: SITE_NAME, email: senderEmail },
      to: [{ email: to }],
      subject,
      htmlContent: html,
      textContent: text,
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  if (!response.ok) {
    // Причину відмови Brevo лишаємо в логах, назовні не віддаємо
    console.error("Brevo email error:", response.status, await response.text());
    throw new Error("Не вдалося надіслати лист");
  }
}
