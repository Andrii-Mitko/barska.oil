import * as Sentry from "@sentry/nextjs";
import { sharedSentryOptions } from "@/lib/monitoring/options";

Sentry.init({
  ...sharedSentryOptions,
  // Власні обробники вже є в instrumentation-client, інакше помилка прийде двічі
  integrations: (defaults) =>
    defaults.filter((integration) => integration.name !== "GlobalHandlers"),
  // Обрив інтернету в покупця — не помилка сайту
  ignoreErrors: ["Failed to fetch", "Load failed", "NetworkError", "AbortError"],
});

export const captureException = Sentry.captureException;
