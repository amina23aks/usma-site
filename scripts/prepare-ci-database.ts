import { Client } from "pg";
async function main() {
  const target = process.env.TEST_OWNER_DATABASE_URL;
  if (!target) throw new Error("Provide an isolated TEST_OWNER_DATABASE_URL.");
  const url = new URL(target);
  if (!["localhost", "127.0.0.1"].includes(url.hostname) || url.pathname !== "/usma_test" || process.env.APP_ENV !== "test") throw new Error("CI setup refuses owner databases.");
  const client = new Client({ connectionString: target });
  try {
    await client.connect();
    await client.query("CREATE ROLE test_migrator LOGIN PASSWORD 'isolated_migrator' NOSUPERUSER NOCREATEDB NOCREATEROLE");
    await client.query("CREATE ROLE test_app LOGIN PASSWORD 'isolated_app' NOSUPERUSER NOCREATEDB NOCREATEROLE");
    await client.query("ALTER DATABASE usma_test OWNER TO test_migrator");
    await client.query("REVOKE CREATE ON SCHEMA public FROM PUBLIC");
    await client.query("GRANT USAGE ON SCHEMA public TO test_app");
    console.log("Fresh isolated CI roles ready.");
  } finally { await client.end(); }

}
main().catch(() => { console.error("Isolated CI database setup failed."); process.exitCode = 1; });
