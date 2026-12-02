-- Update for projects that already ran schema.sql before this change.
-- Paste into Supabase → SQL Editor → Run (once).
-- The leaderboard now shows students' full names instead of masking them (王○○).
create or replace function public.leaderboard() returns json language sql stable security definer set search_path = public as $$
  with c as (
    select p.id, p.name, coalesce(p.dept, '—') dept, count(*) meals
    from reservations r join profiles p on p.id = r.user_id
    where r.status = 'collected' and r.collected_at >= semester_start() group by p.id
  )
  select json_build_object(
    'students', coalesce((select json_agg(x) from (select name, dept, meals, id = auth.uid() as me
                                                   from c order by meals desc limit 10) x), '[]'),
    'departments', coalesce((select json_agg(x) from (select dept, sum(meals)::int meals from c group by dept order by 2 desc limit 10) x), '[]'))
$$;
