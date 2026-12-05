import "server-only";
import { getDatabaseClient } from "./client";
import { DatabaseConfigurationError, readDatabaseConfig } from "./config";
export type DatabaseReadiness = {
  state: "missing" | "invalid" | "unreachable" | "migration-required" | "ready";
  environment?: string;
  articles?: number;
  matches?: number;
};
export async function getDatabaseReadiness(): Promise<DatabaseReadiness> {
  try {
    const config = readDatabaseConfig();
    const db = getDatabaseClient();
    const identity = await db.$queryRaw<Array<{ database: string }>>`SELECT current_database() AS database`;
    if (identity[0]?.database !== config.expectedDatabase) return { state: "invalid", environment: config.environment };
    const [articles, matches] = await Promise.all([db.article.count(), db.match.count(), db.requestLimit.count()]);
    return { state: "ready", environment: config.environment, articles, matches };
  } catch (error) {
    if (error instanceof DatabaseConfigurationError) return { state: error.kind };
    const code = error && typeof error === "object" && "code" in error ? error.code : undefined;
    return { state: code === "P2021" || code === "P2022" ? "migration-required" : "unreachable" };
  }
}
