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
  if (!["check", "migrate", "seed", "setup-videos", "check-videos", "setup-clubs", "check-clubs", "setup-player-cleanup", "check-player-cleanup"].includes(command)) throw new Error("Unknown database command.");
  const config = readDatabaseConfig();
  const targetIndex = process.argv.indexOf("--target");
  if (!["check", "check-videos", "check-clubs", "check-player-cleanup"].includes(command)) assertWriteTarget(config, targetIndex < 0 ? undefined : process.argv[targetIndex + 1], {
    operation: command === "seed" ? "seed" : "migrate",
    confirmProductionMigration: process.argv.includes("--confirm-production-migration"),
  });
  if (config.environment === "production" && ["migrate", "setup-videos", "setup-clubs", "setup-player-cleanup"].includes(command) && !process.env.DIRECT_URL) {
    throw new Error("Production migrations require an explicit private DIRECT_URL for the migration identity.");
  }
  let runtimeRole = "";
  // Check both live connection targets before any schema/data mutation.
  for (const connectionString of new Set([config.connectionString, config.migrationConnectionString])) {
    const connection = new Client({ connectionString, connectionTimeoutMillis: 5000, query_timeout: 5000 });
    try {
      await connection.connect();
      const result = await connection.query<{ database: string; role: string }>("SELECT current_database() AS database, current_user AS role");
      if (result.rows[0]?.database !== config.expectedDatabase) throw new Error("Database target mismatch.");
      if (connectionString === config.connectionString) runtimeRole = result.rows[0].role;
    } finally { await connection.end(); }
  }
  console.log(`Verified target: ${config.environment} / ${config.expectedDatabase}`);
  if (["migrate", "setup-videos", "setup-clubs", "setup-player-cleanup"].includes(command)) {
    console.log("Applying reviewed additive migrations. No reset, drop or forced schema push is used.");
    const result = spawnSync(process.execPath, [path.resolve("node_modules/prisma/build/index.js"), "migrate", "deploy", "--config", "prisma7.config.ts"], {
      encoding: "utf8", env: process.env, timeout: 120000,
    });
    const safe = redactDatabaseOutput((result.stdout ?? "") + (result.stderr ?? ""), [config.connectionString, config.migrationConnectionString]);
    console.log(safe);
    if (result.error || result.status !== 0) throw new Error("Migration did not complete. Inspect the reviewed output; do not reset the database.");
    if (command === "migrate") return;
    if (!runtimeRole) throw new Error("Could not identify the configured runtime role.");
    const migration = new Client({ connectionString: config.migrationConnectionString, connectionTimeoutMillis: 5000, query_timeout: 5000 });
    try {
      await migration.connect();
      // Role comes from current_user on the runtime connection, never a CLI string.
      const quotedRole = '"' + runtimeRole.replaceAll('"', '""') + '"';
      if (command === "setup-player-cleanup") {
        await migration.query(`GRANT EXECUTE ON FUNCTION public.delete_unused_player_archive(uuid, timestamptz) TO ${quotedRole}`);
      } else {
        const table = command === "setup-clubs" ? "opponent_clubs" : "club_videos";
        await migration.query(`GRANT SELECT, INSERT, UPDATE ON TABLE public.${table} TO ${quotedRole}`);
      }
    } finally { await migration.end(); }
    console.log(command === "setup-player-cleanup" ? "Restricted archive-cleanup function enabled. No player was deleted and no general player DELETE permission was granted." : "Read/create/update granted on the requested feature table to the configured runtime role. No delete, schema or role privileges were granted.");
  }
  const db = getDatabaseClient();
  if (["setup-player-cleanup", "check-player-cleanup"].includes(command)) {
    const [access] = await db.$queryRaw<Array<{ ready: boolean|null; generalDelete: boolean }>>`SELECT has_function_privilege(current_user, to_regprocedure('public.delete_unused_player_archive(uuid,timestamp with time zone)'), 'EXECUTE') AS ready, has_table_privilege(current_user, 'public.players', 'DELETE') AS "generalDelete"`;
    if (!access?.ready) throw new Error("Archive cleanup is not enabled. Run the reviewed setup-player-cleanup command with the private migration profile.");
    if (access.generalDelete) throw new Error("The runtime has general player DELETE permission. Review its privileges; only the restricted cleanup function is needed.");
    console.log("Archive cleanup ready: restricted EXECUTE verified, general player DELETE denied. No record changed.");
    return;
  }
  if (["setup-videos", "check-videos"].includes(command)) {
    const permissions = await db.$queryRaw<Array<{ read: boolean; insert: boolean; update: boolean }>>`SELECT has_table_privilege(current_user, 'public.club_videos', 'SELECT') AS read, has_table_privilege(current_user, 'public.club_videos', 'INSERT') AS insert, has_table_privilege(current_user, 'public.club_videos', 'UPDATE') AS update`;
    if (!permissions[0]?.read || !permissions[0]?.insert || !permissions[0]?.update) throw new Error("Video-table access is incomplete. Run the reviewed setup-videos command with the private migration profile.");
    await db.clubVideo.findFirst({ select: { id: true } });
    console.log("Videos ready: runtime read/create/update verified. No video was added or published by setup.");
    return;
  }
  if (["setup-clubs", "check-clubs"].includes(command)) {
    const permissions = await db.$queryRaw<Array<{ read: boolean; insert: boolean; update: boolean }>>`SELECT has_table_privilege(current_user, 'public.opponent_clubs', 'SELECT') AS read, has_table_privilege(current_user, 'public.opponent_clubs', 'INSERT') AS insert, has_table_privilege(current_user, 'public.opponent_clubs', 'UPDATE') AS update`;
    if (!permissions[0]?.read || !permissions[0]?.insert || !permissions[0]?.update) throw new Error("Opponent-table access is incomplete. Run the reviewed setup-clubs command with the private migration profile.");
    await db.opponentClub.findFirst({ select: { id: true } });
    console.log("Clubs ready: runtime read/create/update verified. No club was added, imported or published by setup.");
    return;
  }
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
