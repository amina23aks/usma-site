import { config as loadEnv } from "dotenv";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { Client } from "pg";
import { readDatabaseConfig, assertWriteTarget, redactDatabaseOutput } from "../lib/database/config";
import { getDatabaseClient } from "../lib/database/client";
import { getDatabaseReadiness } from "../lib/database/readiness";

const envFileIndex = process.argv.indexOf("--env-file");
const explicitEnvFile = envFileIndex >= 0 ? process.argv[envFileIndex + 1] : undefined;
const loaded = loadEnv({ path: explicitEnvFile || ".env", quiet: true, override: Boolean(explicitEnvFile) });
async function main() {
  if (envFileIndex >= 0 && (!explicitEnvFile || loaded.error)) throw new Error("The requested private environment file could not be loaded.");
  const command = process.argv[2];
  if (!["check", "migrate", "seed"].includes(command)) throw new Error("Unknown database command.");
  const config = readDatabaseConfig();
  const targetIndex = process.argv.indexOf("--target");
  if (command !== "check") assertWriteTarget(config, targetIndex < 0 ? undefined : process.argv[targetIndex + 1], {
    operation: command as "migrate" | "seed",
    confirmProductionMigration: process.argv.includes("--confirm-production-migration"),
  });
  if (config.environment === "production" && command === "migrate" && !process.env.DIRECT_URL) {
    throw new Error("Production migrations require an explicit private DIRECT_URL for the migration identity.");
  }
  // Check both live connection targets before any schema/data mutation.
  for (const connectionString of new Set([config.connectionString, config.migrationConnectionString])) {
    const connection = new Client({ connectionString, connectionTimeoutMillis: 5000, query_timeout: 5000 });
    try {
      await connection.connect();
      const result = await connection.query<{ database: string }>("SELECT current_database() AS database");
      if (result.rows[0]?.database !== config.expectedDatabase) throw new Error("Database target mismatch.");
    } finally { await connection.end(); }
  }
  console.log(`Verified target: ${config.environment} / ${config.expectedDatabase}`);
  if (command === "migrate") {
    console.log("Applying reviewed additive migrations. No reset, drop or forced schema push is used.");
    const result = spawnSync(process.execPath, [path.resolve("node_modules/prisma/build/index.js"), "migrate", "deploy", "--config", "prisma7.config.ts"], {
      encoding: "utf8", env: process.env, timeout: 120000,
    });
    const safe = redactDatabaseOutput((result.stdout ?? "") + (result.stderr ?? ""), [config.connectionString, config.migrationConnectionString]);
    console.log(safe);
    if (result.error || result.status !== 0) throw new Error("Migration did not complete. Inspect the reviewed output; do not reset the database.");
    return;
  }
  const db = getDatabaseClient();
  if (command === "seed") {
    const category = await db.newsCategory.findFirst({ orderBy: { name: "asc" } });
    if (!category) throw new Error("Create a news category before demo seeding.");
    // Existing records are never overwritten; these are deliberately fictional.
    for (const published of [false, true]) {
      const slug = published ? "demo-premiere-publication" : "demo-connexion-prisma";
      await db.article.upsert({ where: { slug }, update: {}, create: {
        slug, category: category.name, title: published ? "Publication de démonstration" : "Brouillon de connexion",
        excerpt: "Donnée fictive pour vérifier la persistance PostgreSQL.",
        body: "Ce contenu sert uniquement à tester la connexion. Il n’est pas une actualité du club.",
        status: published ? "PUBLISHED" : "DRAFT", publishedAt: published ? new Date() : null,
      } });
    }
    await db.match.upsert({ where: { slug: "demo-resultat-zero" }, update: {}, create: {
      slug: "demo-resultat-zero", opponent: "Club de démonstration", competition: "Championnat démo",
      status: "FINISHED", usmaGoals: 0, opponentGoals: 0,
    } });
    await db.match.upsert({ where: { slug: "demo-rencontre-a-confirmer" }, update: {}, create: {
      slug: "demo-rencontre-a-confirmer", opponent: "Club de démonstration", competition: "Championnat démo",
      status: "SCHEDULED", kickoffAt: null,
    } });
    console.log("Demo seed applied without overwriting existing records. Published news can appear on the connected site; matches stay private until explicitly published from /admin/matchs.");
  }
  const status = await getDatabaseReadiness();
  if (status.state !== "ready") throw new Error(`Read-only check: ${status.state}. Follow docs/database-setup.md.`);
  console.log(`Tables ready: ${status.articles} article(s), ${status.matches} match(es).`);
}
main().catch((error) => {
  // Do not dump driver errors or stacks: they can contain connection details.
  const safeMessage = error instanceof Error && !error.name.startsWith("Prisma") ?
    redactDatabaseOutput(error.message, [process.env.DATABASE_URL ?? "", process.env.DIRECT_URL ?? ""]) : "Database operation failed. Check configuration, access and migrations.";
  console.error(safeMessage);
  process.exitCode = 1;
}).finally(async () => {
  try { await getDatabaseClient().$disconnect(); } catch { /* No configured client to close. */ }
});
