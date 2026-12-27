import type { ExhaustiveDataCollection } from "@sentry/nextjs";
import { SENTRY_DSN } from "@/lib/monitoring/dsn";
import { scrubEvent } from "@/lib/monitoring/scrubEvent";

// За замовчуванням SDK збирає cookie, тіла запитів і значення змінних.
// Там імена, телефони й адреси покупців, тому вимикаємо все.
const NO_PERSONAL_DATA = {
  userInfo: false,
  cookies: false,
  httpHeaders: false,
  httpBodies: [],
  urlQueryParams: false,
  graphQL: { document: false, variables: false },
  genAI: { inputs: false, outputs: false },
  mcp: { inputs: false, outputs: false },
  databaseQueryData: false,
  queues: false,
  stackFrameVariables: false,
  frameContextLines: 5,
} satisfies ExhaustiveDataCollection;

export const sharedSentryOptions = {
  dsn: SENTRY_DSN,
  dataCollection: NO_PERSONAL_DATA,
  beforeSend: scrubEvent,
};
