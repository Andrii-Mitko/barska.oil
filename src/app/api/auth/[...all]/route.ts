import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth/auth";
import { ensureMongoConnected } from "@/lib/db/mongoClient";
import { withOtpSendStatus } from "@/lib/auth/otpSendStatus";

const handlers = toNextJsHandler(auth);

export async function GET(request: Request): Promise<Response> {
  await ensureMongoConnected();
  return handlers.GET(request);
}

export async function POST(request: Request): Promise<Response> {
  await ensureMongoConnected();
  return withOtpSendStatus(request, handlers.POST);
}
