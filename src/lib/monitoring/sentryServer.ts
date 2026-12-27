import type { Instrumentation } from "next";
import { after } from "next/server";
import * as Sentry from "@sentry/nextjs";
import { sharedSentryOptions } from "@/lib/monitoring/options";

const FLUSH_TIMEOUT_MS = 2000;

export function initServerMonitoring(): void {
  const client = Sentry.init({
    ...sharedSentryOptions,
    maxBreadcrumbs: 0,
    // Усі catch у проєкті пишуть console.error, звідси помилки й потрапляють у Sentry
    integrations: [Sentry.captureConsoleIntegration({ levels: ["error"] })],
    // Попередження самого Node.js, наприклад «(node:8) ExperimentalWarning: ...»
    ignoreErrors: [/^\(node:\d+\) /],
  });

  // Vercel зупиняє функцію одразу після відповіді, тож просимо дочекатися відправки
  client?.on("preprocessEvent", () => {
    try {
      after(() => Sentry.flush(FLUSH_TIMEOUT_MS));
    } catch {
      // Поза запитом after недоступний, там на відправку чекає reportRequestError
    }
  });
}

export const reportRequestError: Instrumentation.onRequestError = async (
  ...args
) => {
  Sentry.captureRequestError(...args);
  await Sentry.flush(FLUSH_TIMEOUT_MS);
};
