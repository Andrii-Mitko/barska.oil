import { describe, expect, it } from "vitest";
import { config } from "zod";
import {
  getContentSecurityPolicy,
  getSecurityHeaders,
} from "@/lib/security/securityHeaders";

const DSN = "https://key@o1.ingest.de.sentry.io/2";

function getDirective(policy: string, name: string): string[] {
  const directive = policy
    .split("; ")
    .find((item) => item.startsWith(`${name} `));

  return directive ? directive.split(" ").slice(1) : [];
}

describe("getContentSecurityPolicy", () => {
  const policy = getContentSecurityPolicy({ isDev: false, sentryDsn: DSN });

  it("дозволяє скрипти лише зі свого домену та Google Analytics", () => {
    expect(getDirective(policy, "script-src")).toEqual([
      "'self'",
      "'unsafe-inline'",
      "https://www.googletagmanager.com",
    ]);
  });

  it("не дозволяє eval на робочому сайті", () => {
    expect(policy).not.toContain("unsafe-eval");
    expect(
      getContentSecurityPolicy({ isDev: true, sentryDsn: undefined }),
    ).toContain("'unsafe-eval'");
  });

  it("додає адресу Sentry без ключа", () => {
    expect(getDirective(policy, "connect-src")).toContain(
      "https://o1.ingest.de.sentry.io",
    );
    expect(policy).not.toContain("key@");
  });

  it("не ламається без Sentry або з неправильним DSN", () => {
    for (const sentryDsn of [undefined, "", "not a url"]) {
      const connect = getDirective(
        getContentSecurityPolicy({ isDev: false, sentryDsn }),
        "connect-src",
      );

      expect(connect).toHaveLength(4);
    }
  });

  it("забороняє вбудовувати сайт і плагіни", () => {
    expect(getDirective(policy, "frame-ancestors")).toEqual(["'none'"]);
    expect(getDirective(policy, "object-src")).toEqual(["'none'"]);
  });
});

describe("getSecurityHeaders", () => {
  it("віддає всі захисні заголовки", () => {
    const headers = getSecurityHeaders({ isDev: false, sentryDsn: DSN });
    const values = Object.fromEntries(
      headers.map(({ key, value }) => [key, value]),
    );

    expect(values).toMatchObject({
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "X-Frame-Options": "DENY",
      "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
    });
    expect(headers.some(({ key }) => key.startsWith("Content-Security"))).toBe(
      true,
    );
  });
});

describe("вимкнений eval у Zod", () => {
  it("Zod досі бере налаштування зі змінної, яку задає instrumentation-client", () => {
    expect(Reflect.get(globalThis, "__zod_globalConfig")).toBe(config());
  });
});
