import "server-only";
import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;

if (!uri) {
  throw new Error("MONGODB_URI не заданий у .env");
}

const mongoUri: string = uri;

interface MongoState {
  client: MongoClient;
  // Після невдалого підключення драйвер закриває клієнт і сам не відновлює
  isClosed: boolean;
  connecting: Promise<MongoClient> | null;
}

const globalForMongo = globalThis as typeof globalThis & {
  authMongoState?: MongoState;
};

function createState(): MongoState {
  const client = new MongoClient(mongoUri, {
    maxPoolSize: 5,
    maxIdleTimeMS: 10_000,
    serverSelectionTimeoutMS: 10_000,
  });

  const state: MongoState = { client, isClosed: false, connecting: null };

  client.on("topologyClosed", () => {
    state.isClosed = true;
  });
  client.on("topologyOpening", () => {
    state.isClosed = false;
  });

  return state;
}

const state = (globalForMongo.authMongoState ??= createState());

// Окремий клієнт для входу покупців: better-auth працює з драйвером напряму
export const mongoClient = state.client;

export async function ensureMongoConnected(): Promise<void> {
  if (!state.isClosed) return;

  state.connecting ??= state.client.connect().finally(() => {
    state.connecting = null;
  });

  await state.connecting;
}
