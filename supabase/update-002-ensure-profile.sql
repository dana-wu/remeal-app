-- Restore a missing profile for the authenticated, verified email owner.
create or replace function public.ensure_my_profile()
returns setof public.profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  account_id uuid := auth.uid();
  account_email text;
begin
  if account_id is null then
    raise exception 'NOT_SIGNED_IN';
  end if;

  select u.email into account_email
  from auth.users u
  where u.id = account_id and u.email_confirmed_at is not null;

  if account_email is null or not exists (
    select 1 from public.app_config c
    where split_part(lower(account_email), '@', 2) = any (c.allowed_domains)
  ) then
    raise exception 'EMAIL_DOMAIN_NOT_ALLOWED';
  end if;

  insert into public.profiles (id, email, student_id)
  values (account_id, account_email, split_part(account_email, '@', 1))
  on conflict (id) do nothing;

  return query select p.* from public.profiles p where p.id = account_id;
end;
$$;

revoke all on function public.ensure_my_profile() from public, anon;
grant execute on function public.ensure_my_profile() to authenticated;
