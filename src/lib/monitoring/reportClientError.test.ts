import { beforeEach, describe, expect, it, vi } from "vitest";

const sentryClient = vi.hoisted(() => ({ captureException: vi.fn() }));

vi.mock("@/lib/monitoring/sentryClient", () => sentryClient);

function siteError(message = "crash"): Error {
  const error = new Error(message);
  error.stack = `Error: ${message}\n    at https://barskaoil.com.ua/_next/static/chunks/a.js:1:1`;
  return error;
}

async function loadReport(dsn = "https://key@example.com/1") {
  vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", dsn);
  vi.resetModules();
  return (await import("@/lib/monitoring/reportClientError")).reportClientError;
}

describe("reportClientError", () => {
  beforeEach(() => {
    sentryClient.captureException.mockReset();
  });

  it("надсилає помилку сайту", async () => {
    const reportClientError = await loadReport();
    const error = siteError();

    await reportClientError(error);

    expect(sentryClient.captureException).toHaveBeenCalledWith(error);
  });

  it("без DSN нічого не робить", async () => {
    const reportClientError = await loadReport("");

    await reportClientError(siteError());

    expect(sentryClient.captureException).not.toHaveBeenCalled();
  });

  it("ігнорує розширення браузера і не-помилки", async () => {
    const reportClientError = await loadReport();
    const extensionError = new Error("noise");
    extensionError.stack = "Error: noise\n    at chrome-extension://abc/content.js:1:1";

    await reportClientError(extensionError);
    await reportClientError(null);
    await reportClientError("рядок");

    expect(sentryClient.captureException).not.toHaveBeenCalled();
  });

  it("не дублює помилку, яку вже зафіксував сервер", async () => {
    const reportClientError = await loadReport();

    await reportClientError(Object.assign(siteError(), { digest: "843472590" }));

    expect(sentryClient.captureException).not.toHaveBeenCalled();
  });

  it("шле не більше 5 помилок з однієї сторінки", async () => {
    const reportClientError = await loadReport();

    for (let index = 0; index < 20; index += 1) {
      await reportClientError(siteError(`loop ${index}`));
    }

    expect(sentryClient.captureException).toHaveBeenCalledTimes(5);
  });
});
