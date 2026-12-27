import type { Instrumentation } from "next";
import { SENTRY_DSN } from "@/lib/monitoring/dsn";

const isMonitoringEnabled =
  Boolean(SENTRY_DSN) && process.env.NEXT_RUNTIME === "nodejs";

export async function register() {
  if (!isMonitoringEnabled) return;

  const { initServerMonitoring } = await import("@/lib/monitoring/sentryServer");
  initServerMonitoring();
}

// Помилки, які ніхто не перехопив: сторінки, API, серверні компоненти
export const onRequestError: Instrumentation.onRequestError = async (...args) => {
  if (!isMonitoringEnabled) return;

  const { reportRequestError } = await import("@/lib/monitoring/sentryServer");
  await reportRequestError(...args);
};
