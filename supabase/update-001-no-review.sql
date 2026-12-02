-- Update for projects that already ran schema.sql before 2026-12-02.
-- Paste into Supabase → SQL Editor → Run (once).
-- 1) Organizations no longer need approval  2) student_id is filled from the email automatically

alter table public.organizations alter column faculty_name drop not null;
alter table public.organizations alter column faculty_email drop not null;
alter table public.organizations alter column status set default 'approved';
update public.organizations set status = 'approved' where status = 'pending';

create or replace function public.apply_org(p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); oid uuid;
begin
  if uid is null then raise exception 'NOT_SIGNED_IN'; end if;
  if exists (select 1 from org_members where user_id = uid) then raise exception 'ALREADY_IN_ORG'; end if;
  if coalesce(trim(p->>'name_zh'), '') = '' then raise exception 'MISSING_FIELDS'; end if;
  insert into organizations (name_en, name_zh, faculty_name, faculty_email, status, created_by)
  values (coalesce(nullif(trim(p->>'name_en'), ''), trim(p->>'name_zh')), trim(p->>'name_zh'), nullif(trim(p->>'faculty_name'), ''), nullif(trim(p->>'faculty_email'), ''), 'approved', uid)
  returning id into oid;
  insert into org_members values (oid, uid);
  return oid;
end $$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from app_config c where split_part(lower(new.email), '@', 2) = any (c.allowed_domains)) then
    raise exception 'EMAIL_DOMAIN_NOT_ALLOWED';
  end if;
  insert into profiles (id, email, student_id) values (new.id, new.email, split_part(new.email, '@', 1));
  return new;
end $$;

-- fill in student_id for people who already signed up
update public.profiles set student_id = split_part(email, '@', 1) where coalesce(student_id, '') = '';
