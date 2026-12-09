-- Update for projects that already ran schema.sql before this change.
-- Paste into Supabase → SQL Editor → Run (once).
-- The leaderboard shows names with the middle hidden (林語蓉 → 林O蓉). Same function as in schema.sql.
create or replace function public.leaderboard() returns json language sql stable security definer set search_path = public as $$
  with c as (
    select p.id,
           -- show names with the middle hidden: 林語蓉 → 林O蓉, 王明 → 王O, 歐陽小明 → 歐OO明
           case when char_length(p.name) <= 1 then p.name
                when char_length(p.name) = 2 then left(p.name, 1) || 'O'
                else left(p.name, 1) || repeat('O', char_length(p.name) - 2) || right(p.name, 1) end as name,
           coalesce(p.dept, '—') dept, count(*) meals
    from reservations r join profiles p on p.id = r.user_id
    where r.status = 'collected' and r.collected_at >= semester_start() group by p.id
  )
  select json_build_object(
    'students', coalesce((select json_agg(x) from (select name, dept, meals, id = auth.uid() as me
                                                   from c order by meals desc limit 10) x), '[]'),
    'departments', coalesce((select json_agg(x) from (select dept, sum(meals)::int meals from c group by dept order by 2 desc limit 10) x), '[]'))
$$;
