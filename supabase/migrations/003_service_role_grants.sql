-- =====================================================================
-- 003 — Privileges for the service role (secret key)
--
-- Newer Supabase projects don't grant table access to roles automatically.
-- The server uses the secret key for "Admin → New user"; without these
-- grants that fails with "permission denied for table profiles".
-- Safe to run more than once.
-- =====================================================================

grant usage on schema public to service_role;
grant all on all tables    in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- Tables/functions created later get the same access.
alter default privileges in schema public grant all on tables    to service_role;
alter default privileges in schema public grant all on sequences to service_role;
alter default privileges in schema public grant execute on functions to service_role;
