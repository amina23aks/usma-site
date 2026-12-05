import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../generated/prisma/client";
import { readDatabaseConfig } from "./config";

const globalDatabase = globalThis as unknown as { usmaPrisma?: PrismaClient };
let client: PrismaClient | undefined;
export function getDatabaseClient() {
  if (client) return client;
  const { connectionString } = readDatabaseConfig();
  const adapter = new PrismaPg({
    connectionString, max: 3, connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 10000, query_timeout: 5000,
  });
  client = globalDatabase.usmaPrisma ?? new PrismaClient({ adapter, log: [] });
  if (process.env.NODE_ENV !== "production") globalDatabase.usmaPrisma = client;
  return client;
}
