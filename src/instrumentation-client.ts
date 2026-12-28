import { reportClientError } from "@/lib/monitoring/reportClientError";

// Zod для швидкості пробує eval, а CSP сайту його забороняє, і браузер писав би
// порушення на кожній сторінці. Це те саме, що config({ jitless: true }) із Zod,
// але без імпорту: він додав би 5 КБ до кожної сторінки.
Object.assign(globalThis, { __zod_globalConfig: { jitless: true } });

window.addEventListener("error", (event) => {
  void reportClientError(event.error);
});

window.addEventListener("unhandledrejection", (event) => {
  void reportClientError(event.reason);
});
