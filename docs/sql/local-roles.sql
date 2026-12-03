-- Run as postgres in pgAdmin, connected specifically to usma_dev.
-- Creates dedicated login roles WITHOUT passwords; set passwords privately in pgAdmin.
BEGIN;
DO $$
BEGIN
  IF current_database() <> 'usma_dev' THEN
    RAISE EXCEPTION 'Wrong target: connect to usma_dev first.';
  END IF;
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'usma_dev_migrator') THEN
    CREATE ROLE usma_dev_migrator LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
  END IF;
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'usma_dev_app') THEN
    CREATE ROLE usma_dev_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
  END IF;
END $$;
GRANT CONNECT ON DATABASE usma_dev TO usma_dev_migrator, usma_dev_app;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE, CREATE ON SCHEMA public TO usma_dev_migrator;
GRANT USAGE ON SCHEMA public TO usma_dev_app;
COMMIT;
