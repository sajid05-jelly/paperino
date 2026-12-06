import { MongoClient, Db } from "mongodb";

const uri = process.env.MONGODB_URI;
const options = {
  serverSelectionTimeoutMS: 2000,
  connectTimeoutMS: 2000,
  socketTimeoutMS: 4000,
};

let client: MongoClient | null = null;
let clientPromise: Promise<MongoClient> | null = null;

declare global {
  // Allow global `var` declarations in TypeScript
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

export function getMongoClientPromise(): Promise<MongoClient> | null {
  if (!uri) {
    return null;
  }

  if (process.env.NODE_ENV === "development") {
    // In development mode, use a global variable so that the value
    // is preserved across module reloads caused by HMR (Hot Module Replacement).
    if (!global._mongoClientPromise) {
      client = new MongoClient(uri, options);
      global._mongoClientPromise = client.connect().catch((err) => {
        global._mongoClientPromise = undefined;
        throw err;
      });
    }
    return global._mongoClientPromise;
  } else {
    // In production mode, it's best to not use a global variable.
    if (!clientPromise) {
      client = new MongoClient(uri, options);
      clientPromise = client.connect().catch((err) => {
        clientPromise = null;
        throw err;
      });
    }
    return clientPromise;
  }
}

export async function getMongoDb(dbName: string = "paperino", timeoutMs: number = 2200): Promise<Db | null> {
  const promise = getMongoClientPromise();
  if (!promise) return null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const mongoClient = await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`MongoDB connect timeout (${timeoutMs}ms)`)), timeoutMs);
      }),
    ]);
    return mongoClient.db(dbName);
  } catch (err) {
    console.warn("[MongoDB] Connection failed:", err);
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}
