import { AsyncLocalStorage } from "node:async_hooks";

const SEND_OTP_PATH = "/email-otp/send-verification-otp";

export const EMAIL_SEND_FAILED = "EMAIL_SEND_FAILED";

const storage = new AsyncLocalStorage<{ failed: boolean }>();

/**
 * Better Auth ковтає помилку відправки листа і все одно відповідає
 * «код надіслано». Позначаємо збій, щоб покупець побачив чесну помилку.
 * Повертає false, якщо виклик не з HTTP-запиту на відправку коду.
 */
export function markOtpSendFailed(): boolean {
  const status = storage.getStore();
  if (!status) return false;

  status.failed = true;
  return true;
}

export async function withOtpSendStatus(
  request: Request,
  handler: (request: Request) => Promise<Response>,
): Promise<Response> {
  if (!new URL(request.url).pathname.endsWith(SEND_OTP_PATH)) {
    return handler(request);
  }

  const status = { failed: false };
  const response = await storage.run(status, () => handler(request));

  if (status.failed && response.ok) {
    return Response.json(
      { code: EMAIL_SEND_FAILED, message: "Email could not be sent" },
      { status: 503 },
    );
  }

  return response;
}
