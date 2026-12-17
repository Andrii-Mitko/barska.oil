export const ADMIN_SESSION_COOKIE = "admin_session";

// 7 днів
export const ADMIN_SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

interface AdminSessionPayload {
  exp: number;
  sid: string;
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";

  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function fromBase64Url(value: string): Uint8Array<ArrayBuffer> {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(
    base64.length + ((4 - (base64.length % 4)) % 4),
    "=",
  );
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);

  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }

  return bytes;
}

async function getSigningKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

function isSessionPayload(value: unknown): value is AdminSessionPayload {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as AdminSessionPayload).exp === "number" &&
    typeof (value as AdminSessionPayload).sid === "string"
  );
}

export async function createAdminSessionToken(secret: string): Promise<string> {
  const payload: AdminSessionPayload = {
    exp: Math.floor(Date.now() / 1000) + ADMIN_SESSION_TTL_SECONDS,
    sid: crypto.randomUUID(),
  };

  const encodedPayload = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const key = await getSigningKey(secret);
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(encodedPayload),
  );

  return `${encodedPayload}.${toBase64Url(new Uint8Array(signature))}`;
}

/**
 * true — токен справжній і не прострочений.
 * Будь-яка помилка (обрізаний, підроблений, старий формат) — false.
 */
export async function verifyAdminSessionToken(
  token: string | undefined,
  secret: string | undefined,
): Promise<boolean> {
  if (!token || !secret) {
    return false;
  }

  const [encodedPayload, encodedSignature, extra] = token.split(".");

  if (!encodedPayload || !encodedSignature || extra !== undefined) {
    return false;
  }

  try {
    const key = await getSigningKey(secret);

    // verify порівнює підпис за сталий час — без підказок для зломщика
    const isValid = await crypto.subtle.verify(
      "HMAC",
      key,
      fromBase64Url(encodedSignature),
      encoder.encode(encodedPayload),
    );

    if (!isValid) {
      return false;
    }

    const payload: unknown = JSON.parse(
      decoder.decode(fromBase64Url(encodedPayload)),
    );

    if (!isSessionPayload(payload)) {
      return false;
    }

    return payload.exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}
