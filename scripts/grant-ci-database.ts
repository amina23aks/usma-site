import { Client } from "pg";
async function main() {
  const target = process.env.DIRECT_URL;
  if (!target) throw new Error("Provide an isolated migration connection.");
  const url = new URL(target);
  if (!["localhost", "127.0.0.1"].includes(url.hostname) || url.pathname !== "/usma_test" || url.username !== "test_migrator" || process.env.APP_ENV !== "test") throw new Error("CI grants refuse owner targets.");
  const client = new Client({ connectionString: target });
  try {
    await client.connect();
    await client.query("GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.articles, public.matches, public.request_limits, public.news_categories TO test_app");
    await client.query("GRANT SELECT, INSERT, UPDATE ON TABLE public.media_assets, public.players, public.club_videos, public.opponent_clubs TO test_app");
    await client.query("GRANT SELECT, INSERT, DELETE ON TABLE public.article_photos TO test_app");
    await client.query("GRANT EXECUTE ON FUNCTION public.delete_unused_player_archive(uuid, timestamptz) TO test_app");
  } finally { await client.end(); }

}
main().catch(() => { console.error("Isolated CI database setup failed."); process.exitCode = 1; });
