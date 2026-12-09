-- re:meal · Supabase schema
-- Paste this whole file into Supabase → SQL Editor → Run. Safe to run once on a new project.
-- All writes go through the RPC functions below (security definer), so the rules
-- (no overbooking, waitlist order, late-cancel limit, organizer-only check-in) live in the database.

create extension if not exists pgcrypto;

-- ───────────────────────── config ─────────────────────────
create table public.app_config (
  id int primary key default 1 check (id = 1),
  allowed_domains text[] not null default '{nccu.edu.tw,g.nccu.edu.tw}'
);
insert into public.app_config default values;

-- ───────────────────────── tables ─────────────────────────
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text not null,
  name text,
  student_id text,
  dept text,
  kind text not null default 'student' check (kind in ('student', 'staff')),
  accessibility_status text not null default 'none' check (accessibility_status in ('none', 'pending', 'approved')),
  is_admin boolean not null default false,
  notify jsonb not null default '{"pause":false,"pickup":true,"waitlist":true,"newFood":true,"weekly":false,"orgNew":true,"orgWindow":true,"orgUncollected":true,"orgSummary":true}',
  created_at timestamptz not null default now()
);

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name_en text not null,
  name_zh text not null,
  faculty_name text,
  faculty_email text,
  status text not null default 'approved' check (status in ('pending', 'approved', 'revoked')),
  valid_until date,
  created_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now()
);

create table public.org_members (
  org_id uuid references public.organizations on delete cascade,
  user_id uuid references public.profiles on delete cascade,
  primary key (org_id, user_id)
);

create table public.listings (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations on delete cascade,
  event_en text not null, event_zh text not null,
  meal_en text not null, meal_zh text not null,
  allergens_en text not null default '', allergens_zh text not null default '',
  storage_en text not null default '', storage_zh text not null default '',
  building text not null,
  pin jsonb, -- map spot { campus, x, y } the organizer tapped; null = not on the map
  total int not null check (total > 0),
  book_by timestamptz not null,
  img text not null default 'bento',
  veg boolean not null default false,
  ended boolean not null default false,
  reserved_count int not null default 0,
  collected_count int not null default 0,
  offered_count int not null default 0,
  waiting_count int not null default 0,
  window_notified boolean not null default false,
  emailed_at timestamptz, -- set once the "new listing" email has gone out (notify-new-listing function)
  created_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now()
);

create table public.reservations (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  code text not null unique,
  name_snapshot text not null,
  status text not null default 'reserved' check (status in ('reserved', 'collected', 'cancelled', 'expired')),
  extended boolean not null default false,
  arrive_at timestamptz not null,
  pickup_by timestamptz not null,
  booked_at timestamptz not null default now(),
  cancelled_at timestamptz,
  late_cancel boolean not null default false,
  collected_at timestamptz,
  checked_in_by uuid references public.profiles on delete set null,
  method text,
  reminded boolean not null default false,
  dismissed boolean not null default false
);
create unique index one_active_reservation_per_user on public.reservations (user_id) where status = 'reserved';
create index on public.reservations (listing_id, status);

create table public.waitlist (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  status text not null default 'waiting' check (status in ('waiting', 'offered', 'booked', 'left', 'expired')),
  offered_until timestamptz,
  created_at timestamptz not null default now()
);
create unique index one_active_waitlist_per_user on public.waitlist (user_id) where status in ('waiting', 'offered');
create index on public.waitlist (listing_id, status, created_at);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  kind text not null,
  title_en text not null, title_zh text not null,
  body_en text not null default '', body_zh text not null default '',
  listing_id uuid references public.listings on delete cascade,
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.notifications (user_id, created_at desc);

-- ───────────────────────── helpers (not callable by clients) ─────────────────────────
create function public.semester_start() returns timestamptz language sql stable as $$
  select case
    when extract(month from now() at time zone 'Asia/Taipei') >= 8 then make_timestamptz(extract(year from now() at time zone 'Asia/Taipei')::int, 8, 1, 0, 0, 0, 'Asia/Taipei')
    when extract(month from now() at time zone 'Asia/Taipei') >= 2 then make_timestamptz(extract(year from now() at time zone 'Asia/Taipei')::int, 2, 1, 0, 0, 0, 'Asia/Taipei')
    else make_timestamptz(extract(year from now() at time zone 'Asia/Taipei')::int - 1, 8, 1, 0, 0, 0, 'Asia/Taipei')
  end $$;

create function public.hm(t timestamptz) returns text language sql stable as $$
  select to_char(t at time zone 'Asia/Taipei', 'HH24:MI') $$;

create function public.is_org_member(p_org uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from org_members where org_id = p_org and user_id = auth.uid()) $$;

create function public.recount(p uuid) returns void language sql security definer set search_path = public as $$
  update listings l set
    reserved_count  = (select count(*) from reservations r where r.listing_id = p and r.status = 'reserved'),
    collected_count = (select count(*) from reservations r where r.listing_id = p and r.status = 'collected'),
    offered_count   = (select count(*) from waitlist w where w.listing_id = p and w.status = 'offered'),
    waiting_count   = (select count(*) from waitlist w where w.listing_id = p and w.status = 'waiting')
  where l.id = p $$;

-- In-app notification, respecting the user's notification settings (pref = key in profiles.notify, or null = always)
create function public.notify_user(p_user uuid, p_kind text, p_pref text, t_en text, t_zh text, b_en text, b_zh text, p_listing uuid)
returns void language plpgsql security definer set search_path = public as $$
declare n jsonb;
begin
  select notify into n from profiles where id = p_user;
  if n is null or coalesce((n->>'pause')::boolean, false) then return; end if;
  if p_pref is not null and not coalesce((n->>p_pref)::boolean, true) then return; end if;
  insert into notifications (user_id, kind, title_en, title_zh, body_en, body_zh, listing_id)
  values (p_user, p_kind, t_en, t_zh, coalesce(b_en, ''), coalesce(b_zh, ''), p_listing);
end $$;

create function public.notify_org(p_org uuid, p_kind text, p_pref text, t_en text, t_zh text, b_en text, b_zh text, p_listing uuid)
returns void language plpgsql security definer set search_path = public as $$
declare m record;
begin
  for m in select user_id from org_members where org_id = p_org loop
    perform notify_user(m.user_id, p_kind, p_pref, t_en, t_zh, b_en, b_zh, p_listing);
  end loop;
end $$;

-- Offer freed portions to the next people on the waitlist (5 minutes each to confirm)
create function public.promote(p uuid) returns void language plpgsql security definer set search_path = public as $$
declare l listings; w waitlist;
begin
  loop
    perform recount(p);
    select * into l from listings where id = p;
    exit when l.ended or now() > l.book_by or l.total - l.reserved_count - l.collected_count - l.offered_count <= 0;
    select * into w from waitlist where listing_id = p and status = 'waiting' order by created_at limit 1 for update skip locked;
    exit when not found;
    update waitlist set status = 'offered', offered_until = now() + interval '5 minutes' where id = w.id;
    perform notify_user(w.user_id, 'offer', 'waitlist',
      'A portion opened: ' || l.meal_en, '候補到了：' || l.meal_zh,
      'Book within 5 minutes to keep it. ' || l.event_en, '請在 5 分鐘內完成預約。' || l.event_zh, p);
  end loop;
end $$;

-- Time-based housekeeping: expire missed pickups and stale offers, close waitlists after booking ends.
create function public.expire_due() returns void language plpgsql security definer set search_path = public as $$
declare r record; touched uuid[] := '{}'; x record;
begin
  perform pg_advisory_xact_lock(724001);
  for r in update reservations set status = 'expired' where status = 'reserved' and pickup_by < now() returning listing_id, user_id loop
    touched := touched || r.listing_id;
    perform notify_user(r.user_id, 'expired', null, 'Pickup missed', '未在期限內取餐',
      'Your reservation expired and counts as a no-show.', '預約已逾時，計入爽約 1 次。', r.listing_id);
  end loop;
  for r in update waitlist set status = 'expired' where status = 'offered' and offered_until < now() returning listing_id loop
    touched := touched || r.listing_id;
  end loop;
  for r in update waitlist w set status = 'expired' from listings l
           where w.listing_id = l.id and w.status = 'waiting' and (l.ended or l.book_by < now()) returning w.listing_id loop
    touched := touched || r.listing_id;
  end loop;
  for x in select distinct u from unnest(touched) u loop
    perform promote(x.u);
  end loop;
end $$;

-- ───────────────────────── RPCs for the app ─────────────────────────

-- Called by every open app every 30 s (and optionally by pg_cron every minute).
create function public.tick() returns void language plpgsql security definer set search_path = public as $$
declare r record; l record;
begin
  perform expire_due();
  -- "2 min before your pickup window closes"
  for r in update reservations set reminded = true
           where status = 'reserved' and not reminded and pickup_by - now() <= interval '2 minutes'
           returning user_id, listing_id, pickup_by loop
    perform notify_user(r.user_id, 'reminder', 'pickup', 'Pick up by ' || hm(r.pickup_by), '請在 ' || hm(r.pickup_by) || ' 前取餐',
      'Your pickup window is about to close.', '取餐時限快到了。', r.listing_id);
  end loop;
  -- organizers: 15 min before booking closes
  for l in update listings set window_notified = true
           where not ended and not window_notified and book_by - now() <= interval '15 minutes' and book_by > now()
           returning id, org_id, event_en, event_zh, book_by loop
    perform notify_org(l.org_id, 'window', 'orgWindow', 'Booking closes at ' || hm(l.book_by), hm(l.book_by) || ' 截止預約',
      l.event_en, l.event_zh, l.id);
  end loop;
end $$;

create function public.book(p_listing uuid, p_arrive timestamptz) returns public.reservations
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); prof profiles; l listings; off waitlist; r reservations;
        c text; ext boolean; n int; last_ns timestamptz;
begin
  if uid is null then raise exception 'NOT_SIGNED_IN'; end if;
  perform expire_due();
  select * into prof from profiles where id = uid;
  if prof.name is null then raise exception 'PROFILE_INCOMPLETE'; end if;
  select * into l from listings where id = p_listing for update;
  if not found or l.ended then raise exception 'LISTING_CLOSED'; end if;
  if exists (select 1 from reservations where user_id = uid and status = 'reserved') then raise exception 'ALREADY_BOOKED'; end if;
  select count(*), max(pickup_by) into n, last_ns from reservations where user_id = uid and status = 'expired' and booked_at >= semester_start();
  if n >= 3 and last_ns > now() - interval '7 days' then raise exception 'PAUSED'; end if;

  select * into off from waitlist where listing_id = p_listing and user_id = uid and status = 'offered' and offered_until > now() for update;
  if found then
    update waitlist set status = 'booked' where id = off.id;
  else
    if now() > l.book_by then raise exception 'BOOKING_CLOSED'; end if;
    if l.total - l.reserved_count - l.collected_count - l.offered_count < 1 then raise exception 'SOLD_OUT'; end if;
  end if;

  if p_arrive is null or p_arrive < now() - interval '5 minutes' or p_arrive > greatest(l.book_by, now() + interval '15 minutes') then
    raise exception 'BAD_TIME';
  end if;
  ext := prof.accessibility_status = 'approved';

  loop -- unique code; the last 4 digits are also unique within the listing (backup code)
    c := 'RM-' || to_char(now() at time zone 'Asia/Taipei', 'YYMM') || '-' || lpad(floor(random() * 10000)::int::text, 4, '0');
    exit when not exists (select 1 from reservations where code = c or (listing_id = p_listing and right(code, 4) = right(c, 4)));
  end loop;

  insert into reservations (listing_id, user_id, code, name_snapshot, extended, arrive_at, pickup_by)
  values (p_listing, uid, c, prof.name, ext, p_arrive, p_arrive + make_interval(mins => 15 + case when ext then 5 else 0 end))
  returning * into r;
  update waitlist set status = 'left' where user_id = uid and status = 'waiting';
  perform recount(p_listing);
  perform notify_org(l.org_id, 'orgNew', 'orgNew', 'New reservation · ' || l.event_en, '新預約 · ' || l.event_zh,
    prof.name || ' · pick up by ' || hm(r.pickup_by), prof.name || ' · ' || hm(r.pickup_by) || ' 前取餐', l.id);
  return r;
end $$;

create function public.cancel_booking() returns public.reservations
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); r reservations; l listings; late boolean; used int;
begin
  select * into r from reservations where user_id = uid and status = 'reserved' for update;
  if not found then raise exception 'NO_BOOKING'; end if;
  late := now() - r.booked_at > interval '5 minutes';
  if late then
    select count(*) into used from reservations where user_id = uid and late_cancel and booked_at >= semester_start();
    if used >= 2 then raise exception 'LATE_LIMIT'; end if;
  end if;
  update reservations set status = 'cancelled', cancelled_at = now(), late_cancel = late where id = r.id returning * into r;
  select * into l from listings where id = r.listing_id;
  perform promote(r.listing_id);
  perform notify_org(l.org_id, 'orgNew', 'orgNew', 'Reservation cancelled · ' || l.event_en, '預約已取消 · ' || l.event_zh,
    r.name_snapshot, r.name_snapshot, l.id);
  return r;
end $$;

create function public.join_waitlist(p_listing uuid) returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); l listings;
begin
  if uid is null then raise exception 'NOT_SIGNED_IN'; end if;
  perform expire_due();
  select * into l from listings where id = p_listing for update;
  if not found or l.ended or now() > l.book_by then raise exception 'BOOKING_CLOSED'; end if;
  if l.total - l.reserved_count - l.collected_count - l.offered_count > 0 then raise exception 'NOT_FULL'; end if;
  if exists (select 1 from waitlist where user_id = uid and status in ('waiting', 'offered')) then raise exception 'ALREADY_WAITING'; end if;
  insert into waitlist (listing_id, user_id) values (p_listing, uid);
  perform recount(p_listing);
end $$;

create function public.leave_waitlist() returns void
language plpgsql security definer set search_path = public as $$
declare w waitlist;
begin
  update waitlist set status = 'left' where user_id = auth.uid() and status in ('waiting', 'offered') returning * into w;
  if found then perform promote(w.listing_id); end if;
end $$;

create function public.my_waitlist() returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('id', w.id, 'listing_id', w.listing_id, 'status', w.status, 'offered_until', w.offered_until,
    'position', (select count(*) + 1 from waitlist o where o.listing_id = w.listing_id and o.status = 'waiting' and o.created_at < w.created_at))
  from waitlist w where w.user_id = auth.uid() and w.status in ('waiting', 'offered') limit 1 $$;

create function public.dismiss_booking(p_res uuid) returns void language sql security definer set search_path = public as $$
  update reservations set dismissed = true where id = p_res and user_id = auth.uid() and status <> 'reserved' $$;

create function public.request_accessibility(p_on boolean) returns text
language plpgsql security definer set search_path = public as $$
declare s text;
begin
  update profiles set accessibility_status = case
      when not p_on then 'none'
      when accessibility_status = 'approved' then 'approved'
      else 'pending' end
  where id = auth.uid() returning accessibility_status into s;
  return s;
end $$;

-- Organizer scans a QR / types a backup code. Returns { kind: ok|already|expired|wrongEvent|notFound, res, other }
create function public.check_in(p_listing uuid, p_code text, p_method text default 'scan') returns json
language plpgsql security definer set search_path = public as $$
declare q text := upper(trim(coalesce(p_code, ''))); l listings; r reservations; o listings;
begin
  select * into l from listings where id = p_listing;
  if not found or not is_org_member(l.org_id) then raise exception 'NOT_ORGANIZER'; end if;
  if q = '' then return json_build_object('kind', 'notFound'); end if;
  perform expire_due();
  select * into r from reservations
   where listing_id = p_listing and status in ('reserved', 'collected', 'expired')
     and (upper(code) = q or (length(q) >= 4 and right(code, 4) = right(q, 4)))
   order by (status = 'reserved') desc, booked_at desc limit 1 for update;
  if found then
    if r.status = 'collected' then return json_build_object('kind', 'already', 'res', to_json(r)); end if;
    if r.status = 'expired' then return json_build_object('kind', 'expired', 'res', to_json(r)); end if;
    update reservations set status = 'collected', collected_at = now(), checked_in_by = auth.uid(), method = p_method
     where id = r.id returning * into r;
    perform recount(p_listing);
    return json_build_object('kind', 'ok', 'res', to_json(r));
  end if;
  select * into r from reservations where upper(code) = q and listing_id <> p_listing and status in ('reserved', 'collected') limit 1;
  if found then
    select * into o from listings where id = r.listing_id;
    return json_build_object('kind', 'wrongEvent', 'res', json_build_object('name_snapshot', r.name_snapshot, 'code', r.code),
      'other', json_build_object('event_en', o.event_en, 'event_zh', o.event_zh, 'building', o.building));
  end if;
  return json_build_object('kind', 'notFound');
end $$;

create function public.apply_org(p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); oid uuid;
begin
  if uid is null then raise exception 'NOT_SIGNED_IN'; end if;
  if exists (select 1 from org_members where user_id = uid) then raise exception 'ALREADY_IN_ORG'; end if;
  if coalesce(trim(p->>'name_zh'), '') = '' then raise exception 'MISSING_FIELDS'; end if;
  -- no review step: a new organization can publish right away (admin can still set status = 'revoked')
  insert into organizations (name_en, name_zh, faculty_name, faculty_email, status, created_by)
  values (coalesce(nullif(trim(p->>'name_en'), ''), trim(p->>'name_zh')), trim(p->>'name_zh'), nullif(trim(p->>'faculty_name'), ''), nullif(trim(p->>'faculty_email'), ''), 'approved', uid)
  returning id into oid;
  insert into org_members values (oid, uid);
  return oid;
end $$;

-- Lets a member of an approved organization add a teammate by NCCU email (they must have logged in once).
create function public.add_org_member(p_email text) returns void
language plpgsql security definer set search_path = public as $$
declare oid uuid; target uuid;
begin
  select org_id into oid from org_members where user_id = auth.uid() limit 1;
  if oid is null then raise exception 'NOT_ORGANIZER'; end if;
  select id into target from profiles where lower(email) = lower(trim(p_email));
  if target is null then raise exception 'USER_NOT_FOUND'; end if;
  insert into org_members values (oid, target) on conflict do nothing;
end $$;

create function public.assert_publisher(p_org uuid) returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_org_member(p_org) then raise exception 'NOT_ORGANIZER'; end if;
  if not exists (select 1 from organizations where id = p_org and status = 'approved' and (valid_until is null or valid_until >= current_date)) then
    raise exception 'ORG_NOT_APPROVED';
  end if;
end $$;

create function public.publish_listing(p jsonb) returns uuid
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

create function public.update_listing(p_id uuid, p jsonb) returns void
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

create function public.end_listing(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare l listings; done int; missed int; dropped int := 0; r record;
begin
  select * into l from listings where id = p_id for update;
  if not found or not is_org_member(l.org_id) then raise exception 'NOT_ORGANIZER'; end if;
  if l.ended then return; end if;
  update listings set ended = true where id = p_id;
  -- Reservations not yet picked up are cancelled by the organizer: no late-cancel or no-show penalty for the student.
  for r in update reservations set status = 'cancelled', cancelled_at = now(), late_cancel = false
           where listing_id = p_id and status = 'reserved' returning user_id loop
    dropped := dropped + 1;
    perform notify_user(r.user_id, 'ended', null, 'Event ended · ' || l.meal_en, '活動已結束 · ' || l.meal_zh,
      'The organizer ended ' || l.event_en || '. Your reservation was cancelled and does not count against you.',
      '主辦方已結束「' || l.event_zh || '」，你的預約已自動取消，不會計入違規。', p_id);
  end loop;
  for r in update waitlist set status = 'expired' where listing_id = p_id and status in ('waiting', 'offered') returning user_id loop
    perform notify_user(r.user_id, 'ended', 'waitlist', 'Event ended · ' || l.meal_en, '活動已結束 · ' || l.meal_zh,
      'The organizer ended ' || l.event_en || '. Your waitlist spot was removed.',
      '主辦方已結束「' || l.event_zh || '」，你的候補已取消。', p_id);
  end loop;
  perform recount(p_id);
  select count(*) filter (where status = 'collected'), count(*) filter (where status = 'expired') into done, missed from reservations where listing_id = p_id;
  perform notify_org(l.org_id, 'summary', 'orgSummary', 'Event summary · ' || l.event_en, '活動摘要 · ' || l.event_zh,
    done || ' collected · ' || missed || ' no-shows · ' || dropped || ' cancelled at end · ' || round(done * 0.7, 1) || ' kg CO₂e avoided',
    '已領取 ' || done || ' 份 · 未領取 ' || missed || ' 份 · 結束時取消 ' || dropped || ' 份 · 減少 ' || round(done * 0.7, 1) || ' kg CO₂e', p_id);
end $$;

create function public.mark_notifications_read() returns void language sql security definer set search_path = public as $$
  update notifications set read = true where user_id = auth.uid() and not read $$;

create function public.campus_stats() returns json language sql stable security definer set search_path = public as $$
  select json_build_object('meals', count(*), 'kg', round(count(*) * 0.7, 1))
  from reservations where status = 'collected' and collected_at >= semester_start() $$;

create function public.leaderboard() returns json language sql stable security definer set search_path = public as $$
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

-- Admin helpers (or just edit the tables in Supabase → Table Editor)
create function public.admin_set_org(p_org uuid, p_status text, p_valid_until date default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from profiles where id = auth.uid() and is_admin) then raise exception 'NOT_ADMIN'; end if;
  update organizations set status = p_status, valid_until = coalesce(p_valid_until, valid_until) where id = p_org;
end $$;

create function public.admin_set_accessibility(p_user uuid, p_status text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from profiles where id = auth.uid() and is_admin) then raise exception 'NOT_ADMIN'; end if;
  update profiles set accessibility_status = p_status where id = p_user;
end $$;

-- ───────────────────────── sign-up: NCCU email only ─────────────────────────
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from app_config c where split_part(lower(new.email), '@', 2) = any (c.allowed_domains)) then
    raise exception 'EMAIL_DOMAIN_NOT_ALLOWED';
  end if;
  insert into profiles (id, email, student_id) values (new.id, new.email, split_part(new.email, '@', 1));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ───────────────────────── permissions ─────────────────────────
alter table public.app_config enable row level security;
alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.org_members enable row level security;
alter table public.listings enable row level security;
alter table public.reservations enable row level security;
alter table public.waitlist enable row level security;
alter table public.notifications enable row level security;

-- explicit grants (works even if the project doesn't auto-expose new tables); RLS below still limits rows
grant usage on schema public to anon, authenticated;
-- server-side code (Edge Functions) runs as service_role: it bypasses RLS but still needs table privileges
grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
grant select on public.profiles, public.organizations, public.org_members, public.listings, public.reservations, public.waitlist, public.notifications to authenticated;

create policy "own profile" on public.profiles for select to authenticated using (id = auth.uid());
create policy "edit own profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
revoke update on public.profiles from anon, authenticated;
grant update (name, student_id, dept, kind, notify) on public.profiles to authenticated;

create policy "approved or own orgs" on public.organizations for select to authenticated using (status = 'approved' or public.is_org_member(id));
create policy "own memberships" on public.org_members for select to authenticated using (user_id = auth.uid());
create policy "listings are public to members" on public.listings for select to authenticated using (true);
create policy "own or my org's reservations" on public.reservations for select to authenticated
  using (user_id = auth.uid() or exists (select 1 from public.listings l where l.id = listing_id and public.is_org_member(l.org_id)));
create policy "own waitlist" on public.waitlist for select to authenticated using (user_id = auth.uid());
create policy "own notifications" on public.notifications for select to authenticated using (user_id = auth.uid());

-- clients may only call the app RPCs, not the internal helpers
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.tick(), public.book(uuid, timestamptz), public.cancel_booking(), public.join_waitlist(uuid),
  public.leave_waitlist(), public.my_waitlist(), public.dismiss_booking(uuid), public.request_accessibility(boolean),
  public.check_in(uuid, text, text), public.apply_org(jsonb), public.add_org_member(text), public.publish_listing(jsonb),
  public.update_listing(uuid, jsonb), public.end_listing(uuid), public.mark_notifications_read(), public.campus_stats(),
  public.leaderboard(), public.admin_set_org(uuid, text, date), public.admin_set_accessibility(uuid, text),
  public.is_org_member(uuid), public.semester_start(), public.hm(timestamptz) to authenticated;

-- ───────────────────────── realtime + photo storage ─────────────────────────
alter publication supabase_realtime add table public.listings, public.reservations, public.waitlist, public.notifications, public.organizations, public.profiles;

insert into storage.buckets (id, name, public) values ('listing-photos', 'listing-photos', true) on conflict (id) do nothing;
create policy "upload listing photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'listing-photos' and (storage.foldername(name))[1] = auth.uid()::text);
