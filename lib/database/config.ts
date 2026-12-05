export type DatabaseEnvironment = "development" | "preview" | "production" | "test";
export type DatabaseConfig = {
  environment: DatabaseEnvironment;
  expectedDatabase: string;
  connectionString: string;
  migrationConnectionString: string;
};
export class DatabaseConfigurationError extends Error {
  constructor(readonly kind: "missing" | "invalid") {
    super(kind === "missing" ? "Database configuration is incomplete." : "Database configuration is invalid.");
    this.name = "DatabaseConfigurationError";
  }
}
const loopback = new Set(["localhost", "127.0.0.1", "[::1]"]);

export function readDatabaseConfig(env: Readonly<Record<string, string | undefined>> = process.env): DatabaseConfig {
  if (!env.DATABASE_URL || !env.APP_ENV || !env.EXPECTED_DATABASE_NAME) {
    throw new DatabaseConfigurationError("missing");
  }
  if (!["development", "preview", "production", "test"].includes(env.APP_ENV)) {
    throw new DatabaseConfigurationError("invalid");
  }
  const environment = env.APP_ENV as DatabaseEnvironment;
  if (env.VERCEL_ENV && env.VERCEL_ENV !== environment) {
    throw new DatabaseConfigurationError("invalid");
  }
  const expectedDatabase = env.EXPECTED_DATABASE_NAME;
  const connectionString = env.DATABASE_URL;
  const migrationConnectionString = env.DIRECT_URL || connectionString;
  for (const value of [connectionString, migrationConnectionString]) {
    try {
      const url = new URL(value);
      const database = decodeURIComponent(url.pathname.slice(1));
      if (!["postgresql:", "postgres:"].includes(url.protocol) || !url.hostname || !url.username ||
          /CHANGE_ME|YOUR_PASSWORD|YOUR_HOST/i.test(value) || database !== expectedDatabase ||
          (url.searchParams.has("schema") && url.searchParams.get("schema") !== "public")) {
        throw new Error();
      }
      const local = loopback.has(url.hostname);
      if (environment === "development" && (!local || database !== "usma_dev")) throw new Error();
      if (environment === "test" && (!local || database !== "usma_test")) throw new Error();
      if (["preview", "production"].includes(environment) && local) throw new Error();
      if (!local && !["require", "verify-ca", "verify-full"].includes(url.searchParams.get("sslmode") ?? "")) throw new Error();
    } catch {
      // Never put a connection string or parser error in a thrown message.
      throw new DatabaseConfigurationError("invalid");
    }
  }
  return { environment, expectedDatabase, connectionString, migrationConnectionString };
}

export function assertWriteTarget(config: DatabaseConfig, explicitTarget: string | undefined,
  options: { operation?: "migrate" | "seed"; confirmProductionMigration?: boolean } = {}) {
  if (explicitTarget !== config.expectedDatabase) {
    throw new Error("Pass --target followed by the expected database name before writing.");
  }
  if (config.environment === "production" &&
      (options.operation !== "migrate" || !options.confirmProductionMigration)) {
    throw new Error("Production writes are blocked. Only a reviewed migration with --confirm-production-migration is allowed; demo seeding is never allowed.");
  }
}

export function redactDatabaseOutput(text: string, connections: string[]) {
  let safe = text.replace(/postgres(?:ql)?:\/\/[^\s"'<>]+/gi, "[redacted PostgreSQL URL]");
  for (const value of connections) {
    try {
      const password = new URL(value).password;
      for (const secret of [password, decodeURIComponent(password)]) {
        if (secret) safe = safe.split(secret).join("[redacted]");
      }
    } catch { /* Ignore malformed input; never report its contents. */ }
  }
  return safe;
}
