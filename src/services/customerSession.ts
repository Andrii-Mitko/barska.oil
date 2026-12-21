import "server-only";
import { headers } from "next/headers";
import { auth, type CustomerSession } from "@/lib/auth/auth";
import { ensureMongoConnected } from "@/lib/db/mongoClient";

export async function getCustomerSession(): Promise<CustomerSession | null> {
  await ensureMongoConnected();
  return auth.api.getSession({ headers: await headers() });
}

export async function getSessionFromRequest(
  request: Request,
): Promise<CustomerSession | null> {
  await ensureMongoConnected();
  return auth.api.getSession({ headers: request.headers });
}
