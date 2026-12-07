-- Run as postgres in pgAdmin / usma_dev AFTER the migration completes.
BEGIN;
DO $$ BEGIN
  IF current_database() <> 'usma_dev' THEN
    RAISE EXCEPTION 'Wrong target: connect to usma_dev first.';
  END IF;
END $$;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.articles, public.matches TO usma_dev_app;
-- No schema CREATE, ownership or _prisma_migrations access is granted to the app.
-- After both reviewed migrations have been applied:
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.request_limits TO usma_dev_app;
-- After 20261207120000_news_media has been applied:
GRANT SELECT, INSERT, UPDATE ON TABLE public.media_assets TO usma_dev_app;

COMMIT;
