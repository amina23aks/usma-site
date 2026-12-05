import "server-only";
import { getDatabaseClient } from "./client";
import { readDatabaseConfig } from "./config";

let cached: { key: string; healthy: boolean; until: number } | undefined;
let pending: { key: string; result: Promise<boolean> } | undefined;

/** A cheap read-only probe: no row counts, content, credentials or driver errors. */
export async function isDatabaseHealthy(): Promise<boolean> {
  try {
    const config = readDatabaseConfig();
    const key = `${config.environment}:${config.expectedDatabase}:${config.connectionString}`;
    if (cached?.key === key && cached.until > Date.now()) return cached.healthy;
    if (pending?.key === key) return pending.result;
    const result = (async () => {
      let healthy = false;
      try {
        const [row] = await getDatabaseClient().$queryRaw<Array<{
          database: string; articles_readable: boolean | null; matches_readable: boolean | null; limits_readable: boolean | null;
        }>>`SELECT current_database() AS database,
          has_table_privilege(current_user, to_regclass('public.articles'), 'SELECT') AS articles_readable,
          has_table_privilege(current_user, to_regclass('public.matches'), 'SELECT') AS matches_readable,
          has_table_privilege(current_user, to_regclass('public.request_limits'), 'SELECT') AS limits_readable`;
        healthy = row?.database === config.expectedDatabase && row.articles_readable === true && row.matches_readable === true && row.limits_readable === true;
      } catch { /* Never return or log database error details. */ }
      cached = { key, healthy, until: Date.now() + (healthy ? 10000 : 2000) };
      return healthy;
    })();
    pending = { key, result };
    try { return await result; }
    finally { if (pending?.result === result) pending = undefined; }
  } catch { return false; }
}
