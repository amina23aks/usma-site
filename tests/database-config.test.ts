import test from "node:test";
import assert from "node:assert/strict";
import { readDatabaseConfig, assertWriteTarget, redactDatabaseOutput } from "../lib/database/config";
const local = { APP_ENV: "development", EXPECTED_DATABASE_NAME: "usma_dev", DATABASE_URL: "postgresql://app:private-value@localhost:5432/usma_dev" };
test("local target is explicit and direct credentials can be separate", () => {
  const config = readDatabaseConfig({ ...local, DIRECT_URL: "postgresql://migrator:other-value@127.0.0.1:5432/usma_dev" });
  assert.equal(config.expectedDatabase, "usma_dev");
  assertWriteTarget(config, "usma_dev");
  assert.throws(() => assertWriteTarget(config, undefined));
  assert.throws(() => assertWriteTarget(config, "usma_training"));
});
test("wrong database, placeholder, insecure hosted target and mismatched deployment are rejected", () => {
  const cases = [
    { ...local, DATABASE_URL: "postgresql://app:private-value@localhost:5432/usma_training" },
    { ...local, DIRECT_URL: "postgresql://app:private-value@localhost:5432/usma_restore_test" },
    { ...local, DATABASE_URL: "postgresql://app:CHANGE_ME@localhost:5432/usma_dev" },
    { ...local, APP_ENV: "preview" },
    { ...local, APP_ENV: "preview", DATABASE_URL: "postgresql://app:private-value@db.example/usma_dev" },
    { ...local, VERCEL_ENV: "production" },
    { ...local, DATABASE_URL: "invalid private-value" },
    { ...local, DATABASE_URL: local.DATABASE_URL + "?schema=private" },
  ];
  for (const env of cases) assert.throws(() => readDatabaseConfig(env));
  assert.throws(() => readDatabaseConfig({}), /incomplete/);
});
test("preview runtime and direct URLs use TLS and the expected database", () => {
  const config = readDatabaseConfig({ APP_ENV: "preview", VERCEL_ENV: "preview", EXPECTED_DATABASE_NAME: "neondb",
    DATABASE_URL: "postgresql://app:private-value@db-pooler.example/neondb?sslmode=verify-full",
    DIRECT_URL: "postgresql://migrator:private-value@db.example/neondb?sslmode=verify-full" });
  assert.equal(config.environment, "preview");
});
test("production requires the exact target and explicit migration confirmation, and never allows demo seeding", () => {
  const config = readDatabaseConfig({ APP_ENV: "production", VERCEL_ENV: "production", EXPECTED_DATABASE_NAME: "usma_prod",
    DATABASE_URL: "postgresql://app:private-value@db.example/usma_prod?sslmode=verify-full" });
  assert.throws(() => assertWriteTarget(config, "usma_prod"), /blocked/);
  assert.throws(() => assertWriteTarget(config, "usma_prod", { operation: "migrate" }), /blocked/);
  assert.throws(() => assertWriteTarget(config, "other", { operation: "migrate", confirmProductionMigration: true }), /--target/);
  assert.throws(() => assertWriteTarget(config, "usma_prod", { operation: "seed", confirmProductionMigration: true }), /blocked/);
  assert.doesNotThrow(() => assertWriteTarget(config, "usma_prod", { operation: "migrate", confirmProductionMigration: true }));
});
test("integration tests can only use the isolated loopback usma_test database", () => {
  const config = readDatabaseConfig({ APP_ENV: "test", EXPECTED_DATABASE_NAME: "usma_test", DATABASE_URL: "postgresql://app:test-only@127.0.0.1:55432/usma_test" });
  assertWriteTarget(config, "usma_test");
  assert.throws(() => readDatabaseConfig({ ...local, APP_ENV: "test" }));
});
test("errors redact raw URLs and encoded or decoded passwords", () => {
  const url = "postgresql://app:private%40value@db.example/db";
  const result = redactDatabaseOutput(`failed ${url} secret=private@value encoded=private%40value`, [url]);
  assert.ok(!result.includes("private"));
  assert.ok(!result.includes("postgresql://"));
});
