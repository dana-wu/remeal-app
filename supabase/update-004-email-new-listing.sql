-- Update for projects that already ran schema.sql before this change.
-- Paste into Supabase → SQL Editor → Run (once).
-- Remembers which listings were already emailed, so the "new listing" email goes out at most once per listing.
alter table public.listings add column if not exists emailed_at timestamptz;
-- Listings that existed before this change should never be emailed.
update public.listings set emailed_at = created_at where emailed_at is null;
-- The email function runs as service_role; give it table access (projects without automatic API grants don't have it).
grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
