-- Update for projects that already ran schema.sql before this change.
-- Paste into Supabase → SQL Editor → Run (once).
-- Ending a listing now cancels reservations that were not picked up (no penalty) and notifies those students and the waitlist.
create or replace function public.end_listing(p_id uuid) returns void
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
