-- Update for projects that already ran schema.sql before 2026-12-09 (run after update-004).
-- Paste into Supabase → SQL Editor → Run (once).
-- Organizers mark the pickup spot by tapping the campus map: listings get a `pin` { campus, x, y }.

alter table public.listings add column if not exists pin jsonb;

create or replace function public.publish_listing(p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare oid uuid := (p->>'org_id')::uuid; lid uuid; l listings;
begin
  perform assert_publisher(oid);
  if (p->>'book_by')::timestamptz <= now() then raise exception 'BAD_TIME'; end if;
  insert into listings (org_id, event_en, event_zh, meal_en, meal_zh, allergens_en, allergens_zh, storage_en, storage_zh,
                        building, pin, total, book_by, img, veg, created_by)
  values (oid, p->>'event_en', p->>'event_zh', p->>'meal_en', p->>'meal_zh', coalesce(p->>'allergens_en', ''), coalesce(p->>'allergens_zh', ''),
          coalesce(p->>'storage_en', ''), coalesce(p->>'storage_zh', ''), p->>'building', nullif(p->'pin', 'null'::jsonb), (p->>'total')::int, (p->>'book_by')::timestamptz,
          coalesce(p->>'img', 'bento'), coalesce((p->>'veg')::boolean, false), auth.uid())
  returning * into l;
  -- tell students who opted in to "New food published"
  insert into notifications (user_id, kind, title_en, title_zh, body_en, body_zh, listing_id)
  select pr.id, 'newFood', 'New: ' || l.event_en, '新活動：' || l.event_zh,
         l.total || ' portions · book by ' || hm(l.book_by), l.total || ' 份 · ' || hm(l.book_by) || ' 前預約', l.id
  from profiles pr
  where pr.name is not null and not coalesce((pr.notify->>'pause')::boolean, false) and coalesce((pr.notify->>'newFood')::boolean, true)
    and pr.id not in (select user_id from org_members where org_id = oid);
  return l.id;
end $$;

create or replace function public.update_listing(p_id uuid, p jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare l listings;
begin
  select * into l from listings where id = p_id for update;
  if not found then raise exception 'LISTING_CLOSED'; end if;
  perform assert_publisher(l.org_id);
  if (p->>'total')::int < l.reserved_count + l.collected_count + l.offered_count then raise exception 'TOTAL_TOO_LOW'; end if;
  update listings set
    event_en = coalesce(p->>'event_en', event_en), event_zh = coalesce(p->>'event_zh', event_zh),
    meal_en = coalesce(p->>'meal_en', meal_en), meal_zh = coalesce(p->>'meal_zh', meal_zh),
    allergens_en = coalesce(p->>'allergens_en', allergens_en), allergens_zh = coalesce(p->>'allergens_zh', allergens_zh),
    storage_en = coalesce(p->>'storage_en', storage_en), storage_zh = coalesce(p->>'storage_zh', storage_zh),
    building = coalesce(p->>'building', building), pin = case when p ? 'pin' then nullif(p->'pin', 'null'::jsonb) else pin end, total = coalesce((p->>'total')::int, total),
    book_by = coalesce((p->>'book_by')::timestamptz, book_by), img = coalesce(p->>'img', img), veg = coalesce((p->>'veg')::boolean, veg),
    window_notified = case when (p->>'book_by') is not null and (p->>'book_by')::timestamptz <> book_by then false else window_notified end
  where id = p_id;
  perform promote(p_id);
end $$;
