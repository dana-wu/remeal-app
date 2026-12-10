import { createContext, useContext, useEffect, useCallback, useMemo, useRef, useState } from 'react';
import { supabase } from './supabase.js';
import { counts, hm, ymd, md, addMin, nowHM, semesterStart, KG_PER_MEAL } from './data.js';

// Device-only settings, including the last sign-in email for this browser.
const LOCAL = 'remeal-local-v2';
const loadLocal = () => { try { return { lang: 'zh', role: 'student', seen: [], ...JSON.parse(localStorage.getItem(LOCAL) || '{}') }; } catch { return { lang: 'zh', role: 'student', seen: [] }; } };
const saveLocal = s => { try { localStorage.setItem(LOCAL, JSON.stringify(s)); } catch { /* storage unavailable */ } };

const EMPTY_DB = { uid: null, email: '', profile: null, orgs: [], myOrgId: null, listings: [], reservations: [], waitlist: null, notifications: [] };

const ERRORS = {
  SOLD_OUT: ['Sorry, this meal just ran out. You can join the waitlist.', '手慢了，餐點剛好被訂完，可以加入候補。'],
  ALREADY_BOOKED: ['You already have a reservation. Collect or cancel it first.', '你已經有一筆預約，請先取餐或取消。'],
  BOOKING_CLOSED: ['Booking for this listing has closed.', '這個活動已截止預約。'],
  LISTING_CLOSED: ['This listing has ended.', '這個活動已結束。'],
  PAUSED: ['Booking is paused for 7 days after 3 no-shows.', '累計 3 次未取餐，暫停預約 7 天。'],
  LATE_LIMIT: ['You have used both late cancellations this semester. Please collect your meal.', '本學期的 2 次逾時取消已用完，請準時取餐。'],
  BAD_TIME: ['That time is no longer available. Pick another time.', '這個時間已無法選擇，請換一個時間。'],
  NOT_FULL: ['Portions are still available — book directly.', '還有名額，可以直接預約。'],
  ALREADY_WAITING: ['You are already on a waitlist. Leave it first.', '你已經在候補其他餐點，請先退出。'],
  PROFILE_INCOMPLETE: ['Please finish your profile first.', '請先完成個人資料。'],
  NOT_ORGANIZER: ['Only members of this organization can do that.', '只有該主辦單位的成員可以操作。'],
  ORG_NOT_APPROVED: ['Your organization is not approved to publish yet.', '你的主辦單位尚未取得發布資格。'],
  TOTAL_TOO_LOW: ['Portions can’t be lower than what is already reserved.', '份數不能少於已預約的數量。'],
  ALREADY_IN_ORG: ['You already belong to an organization.', '你已經屬於一個主辦單位。'],
  MISSING_FIELDS: ['Please fill in all required fields.', '請填寫所有必填欄位。'],
  USER_NOT_FOUND: ['No account with that email. Ask them to log in once first.', '找不到這個信箱，請對方先登入一次。'],
  EMAIL_DOMAIN_NOT_ALLOWED: ['Please use your NCCU email.', '請使用政大信箱。'],
  NOT_SIGNED_IN: ['Please log in again.', '請重新登入。'],
};
const errText = (e, lang) => {
  const m = (e && (e.message || String(e))) || 'Error';
  const k = Object.keys(ERRORS).find(x => m.includes(x)) || (m.includes('Database error saving new user') ? 'EMAIL_DOMAIN_NOT_ALLOWED' : null);
  return k ? ERRORS[k][lang === 'zh' ? 1 : 0] : m;
};

const ms = d => (d ? new Date(d).getTime() : null);
// A listing is over (taken down) even if the organizer never pressed "End listing" when either
//  · every portion has been collected, or
//  · booking has closed and nobody is still due to pick up (no open reservations or waitlist offers).
// Past the deadline with pickups still pending it stays up, and the organizer can still extend the deadline.
const isOver = (x, closed) => (x.collected_count || 0) >= x.total || (closed && (x.reserved_count || 0) + (x.offered_count || 0) === 0);

// Turn database rows into the shapes the screens already use
export function build(db, loc, ui) {
  const now = Date.now(); const sem = semesterStart().getTime();
  const orgById = Object.fromEntries(db.orgs.map(o => [o.id, o]));
  const resByListing = {};
  for (const r of db.reservations) if (r.listing_id) (resByListing[r.listing_id] = resByListing[r.listing_id] || []).push(r);

  const listings = {};
  for (const x of db.listings) {
    const o = orgById[x.org_id];
    const mine = x.org_id === db.myOrgId;
    listings[x.id] = {
      id: x.id, owner: x.org_id, img: x.img, building: x.building, pin: x.pin || null, veg: x.veg, total: x.total, ended: x.ended,
      event: { en: x.event_en, zh: x.event_zh }, meal: { en: x.meal_en, zh: x.meal_zh },
      allergens: { en: x.allergens_en, zh: x.allergens_zh }, storage: { en: x.storage_en, zh: x.storage_zh },
      org: o ? { en: o.name_en, zh: o.name_zh } : { en: '', zh: '' },
      bookBy: hm(x.book_by), bookByAt: ms(x.book_by), date: ymd(x.book_by), closed: ms(x.book_by) < now, over: isOver(x, ms(x.book_by) < now),
      isNew: now - ms(x.created_at) < 30 * 60 * 1000,
      reservedCount: x.reserved_count, collectedCount: x.collected_count, offeredCount: x.offered_count, waitlist: x.waiting_count,
      reservations: mine ? (resByListing[x.id] || []).map(r => ({
        id: r.id, name: { en: r.name_snapshot, zh: r.name_snapshot }, code: r.code, status: r.status,
        arrive: hm(r.arrive_at), pickupBy: hm(r.pickup_by), extended: r.extended, time: hm(r.collected_at),
      })) : [],
    };
  }
  const order = Object.values(listings).sort((a, b) => a.bookByAt - b.bookByAt).map(l => l.id);

  const myRes = db.reservations.filter(r => r.user_id === db.uid && listings[r.listing_id]).sort((a, b) => ms(b.booked_at) - ms(a.booked_at));
  const toBooking = r => ({
    id: r.id, listingId: r.listing_id, code: r.code, status: r.status, bookedAt: ms(r.booked_at),
    arrive: hm(r.arrive_at), pickupBy: hm(r.pickup_by), deadline: ms(r.pickup_by), collectedAt: hm(r.collected_at),
    seen: loc.seen.includes(r.id), late: r.late_cancel,
  });
  const active = myRes.find(r => r.status === 'reserved');
  const recent = myRes.find(r => (r.status === 'collected' || r.status === 'expired') && !r.dismissed && now - ms(r.pickup_by) < 12 * 3600e3);
  const booking = active ? toBooking(active) : recent ? toBooking(recent) : ui.cancelled;

  const w = db.waitlist;
  const waitlist = w ? { listingId: w.listing_id, position: w.position, status: 'waiting', offered: w.status === 'offered', offeredUntil: ms(w.offered_until) } : ui.leftWait;

  const thisSem = myRes.filter(r => ms(r.booked_at) >= sem);
  const collected = thisSem.filter(r => r.status === 'collected');
  const months = [...Array(5)].map((_, i) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 4 + i); return d; });
  const monthMeals = months.map(d => myRes.filter(r => r.status === 'collected' && ymd(r.collected_at).slice(0, 7) === ymd(d).slice(0, 7)).length);
  const monthKg = monthMeals.map(n => Math.round(n * KG_PER_MEAL * 10) / 10);

  const p = db.profile || {};
  const myOrg = db.myOrgId ? orgById[db.myOrgId] || null : null;
  return {
    lang: loc.lang, role: loc.role, uid: db.uid, email: db.email, lastEmail: loc.lastEmail || '', hasPassword: !!db.hasPassword, profile: db.profile,
    org: myOrg, orgActive: !!myOrg && myOrg.status === 'approved' && (!myOrg.valid_until || myOrg.valid_until >= ymd(now)),
    listings, order, booking, waitlist,
    lateCancels: thisSem.filter(r => r.late_cancel).length,
    noShows: thisSem.filter(r => r.status === 'expired').length,
    history: myRes.filter(r => r.status === 'collected' && (!booking || booking.id !== r.id)).map(r => {
      const l = listings[r.listing_id];
      return { id: r.id, img: l.img, meal: l.meal, event: l.event, date: ymd(r.collected_at) === ymd(now) ? { en: 'Today', zh: '今天' } : { en: md(r.collected_at), zh: md(r.collected_at) }, kg: KG_PER_MEAL };
    }),
    impact: { meals: collected.length, kg: Math.round(collected.length * KG_PER_MEAL * 10) / 10, months: monthKg, monthMeals, monthLabels: months.map(d => d.getMonth() + 1) },
    notify: p.notify || {}, accessibility: p.accessibility_status === 'approved', accessibilityStatus: p.accessibility_status || 'none',
    notifications: db.notifications,
    flash: ui.flash, error: ui.error,
  };
}

const Ctx = createContext(null);

export function StoreProvider({ children }) {
  const [db, setDb] = useState(EMPTY_DB);
  const [loc, setLoc] = useState(loadLocal);
  const [ui, setUi] = useState({ flash: null, error: null, cancelled: null, leftWait: null });
  const [ready, setReady] = useState(false);
  const [clock, setClock] = useState(Date.now()); // re-derive "closed" / "over" as time passes, not only on reload
  const [stack, setStack] = useState([{ name: 'splash' }]);
  const authGeneration = useRef(0);
  useEffect(() => saveLocal(loc), [loc]);
  const lang = loc.lang;
  const t = useCallback((en, zh) => (lang === 'zh' ? zh : en), [lang]);
  const L = useCallback(o => (o == null ? '' : typeof o === 'string' ? o : o[lang] || o.en || o.zh || ''), [lang]);

  const refresh = useCallback(async ({ ensureProfile = false } = {}) => {
    const generation = authGeneration.current;
    const { data: { session } } = await supabase.auth.getSession();
    if (generation !== authGeneration.current) return EMPTY_DB;
    if (!session) { setDb(EMPTY_DB); return EMPTY_DB; }
    const uid = session.user.id; const since = semesterStart().toISOString();
    const [p, ls, os, mem, rs, w, ns] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', uid).maybeSingle(),
      supabase.from('listings').select('*').gte('book_by', since).order('book_by'),
      supabase.from('organizations').select('*'),
      supabase.from('org_members').select('org_id').eq('user_id', uid),
      supabase.from('reservations').select('*').gte('booked_at', since),
      supabase.rpc('my_waitlist'),
      supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(30),
    ]);
    if (generation !== authGeneration.current) return EMPTY_DB;
    const profile = ensureProfile && !p.error && !p.data
      ? await supabase.rpc('ensure_my_profile').single()
      : p;
    if (generation !== authGeneration.current) return EMPTY_DB;
    const err = [profile, ls, os, mem, rs, w, ns].find(x => x.error);
    if (err) { setUi(u => ({ ...u, error: err.error.message })); }
    const next = {
      uid, email: session.user.email, hasPassword: !!(session.user.user_metadata || {}).has_password, profile: profile.data, orgs: os.data || [], myOrgId: mem.data && mem.data[0] ? mem.data[0].org_id : null,
      listings: ls.data || [], reservations: rs.data || [], waitlist: w.data || null, notifications: ns.data || [],
    };
    setDb(next);
    return next;
  }, []);

  // first load + keep in sync with auth changes
  useEffect(() => {
    let alive = true;
    refresh().then(() => {
      if (!alive) return;
      // opening the site always starts on the Welcome screen; "Get started" goes on from there
      setStack([{ name: 'welcome' }]);
      setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange(() => { setTimeout(refresh, 0); });
    return () => { alive = false; sub.subscription.unsubscribe(); };
  }, []);

  // realtime: any change to the data this user can see → reload (debounced)
  const timer = useRef(null);
  useEffect(() => {
    if (!db.uid) return;
    const later = () => { clearTimeout(timer.current); timer.current = setTimeout(refresh, 300); };
    const ch = supabase.channel('remeal-' + db.uid);
    for (const table of ['listings', 'reservations', 'waitlist', 'organizations', 'profiles']) ch.on('postgres_changes', { event: '*', schema: 'public', table }, later);
    ch.on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${db.uid}` }, ({ new: n }) => {
      later();
      try { if (document.hidden && 'Notification' in window && Notification.permission === 'granted') new Notification(lang === 'zh' ? n.title_zh : n.title_en, { body: lang === 'zh' ? n.body_zh : n.body_en, icon: './img/logo.svg' }); } catch { /* not supported */ }
    });
    ch.subscribe();
    // housekeeping (expire missed pickups, move the waitlist, reminders)
    const tick = () => { setClock(Date.now()); supabase.rpc('tick').then(() => {}); }; // builders are lazy: .then() sends the request
    tick(); const i = setInterval(tick, 30000);
    const onVis = () => { if (!document.hidden) { tick(); refresh(); } };
    document.addEventListener('visibilitychange', onVis);
    return () => { supabase.removeChannel(ch); clearInterval(i); document.removeEventListener('visibilitychange', onVis); };
  }, [db.uid, lang]);

  const state = useMemo(() => build(db, loc, ui), [db, loc, ui, clock]);
  const stateRef = useRef(state); stateRef.current = state;

  const dispatch = useCallback(async a => {
    const s = stateRef.current;
    const fail = error => { setUi(u => ({ ...u, error: errText(error, loc.lang) })); return { error }; };
    const call = async (promise, after) => {
      const { data, error } = await promise;
      if (error) return fail(error);
      await refresh(); if (after) after(data);
      return { data };
    };
    switch (a.type) {
      case 'lang': setLoc(l => ({ ...l, lang: l.lang === 'en' ? 'zh' : 'en' })); return {};
      case 'role': setLoc(l => ({ ...l, role: a.role })); return {};
      case 'flash': setUi(u => ({ ...u, flash: a.msg })); return {};
      case 'error': setUi(u => ({ ...u, error: a.msg })); return {};
      case 'seenCollected': if (s.booking) setLoc(l => ({ ...l, seen: [...l.seen.slice(-50), s.booking.id] })); return {};
      case 'logout': {
        const { error } = await supabase.auth.signOut({ scope: 'local' });
        if (error) return fail(error);
        authGeneration.current += 1;
        setLoc(l => ({ ...l, role: 'student', lastEmail: s.email || l.lastEmail }));
        setDb(EMPTY_DB);
        return {};
      }
      case 'toggle': {
        const notify = { ...s.notify, [a.key]: !s.notify[a.key] };
        setDb(d => ({ ...d, profile: { ...d.profile, notify } }));
        return call(supabase.from('profiles').update({ notify }).eq('id', s.uid));
      }
      case 'saveProfile': return call(supabase.from('profiles').update(a.data).eq('id', s.uid).select('id').single());
      case 'accessibility': return call(supabase.rpc('request_accessibility', { p_on: s.accessibilityStatus === 'none' }));
      case 'book': setUi(u => ({ ...u, cancelled: null })); return call(supabase.rpc('book', { p_listing: a.id, p_arrive: a.arriveAt.toISOString() }));
      case 'cancel': return call(supabase.rpc('cancel_booking'), r => setUi(u => ({ ...u, cancelled: { id: r.id, listingId: r.listing_id, code: r.code, status: 'cancelled', late: r.late_cancel } })));
      case 'clearBooking': case 'finishCollected':
        setUi(u => ({ ...u, cancelled: null }));
        return s.booking && s.booking.status !== 'cancelled' && s.booking.status !== 'reserved' ? call(supabase.rpc('dismiss_booking', { p_res: s.booking.id })) : {};
      case 'joinWaitlist': setUi(u => ({ ...u, leftWait: null })); return call(supabase.rpc('join_waitlist', { p_listing: a.id }));
      case 'leaveWaitlist': { const w = s.waitlist; return call(supabase.rpc('leave_waitlist'), () => setUi(u => ({ ...u, leftWait: w && { ...w, status: 'left' } }))); }
      case 'checkIn': return call(supabase.rpc('check_in', { p_listing: a.listingId, p_code: a.code, p_method: a.method || 'scan' }));
      case 'publish': return call(supabase.rpc('publish_listing', { p: a.data }), () => setUi(u => ({ ...u, flash: 'published' })));
      case 'editListing': return call(supabase.rpc('update_listing', { p_id: a.id, p: a.data }), () => setUi(u => ({ ...u, flash: 'saved' })));
      case 'endListing': return call(supabase.rpc('end_listing', { p_id: a.id }));
      case 'applyOrg': return call(supabase.rpc('apply_org', { p: a.data }));
      case 'addMember': return call(supabase.rpc('add_org_member', { p_email: a.email }));
      case 'tick': return call(supabase.rpc('tick'));
      case 'readNotifications': return call(supabase.rpc('mark_notifications_read'));
      default: return {};
    }
  }, [refresh, loc.lang]);

  const nav = useCallback((name, params = {}) => setStack(st => [...st, { name, params }]), []);
  const replace = useCallback((name, params = {}) => setStack(st => [...st.slice(0, -1), { name, params }]), []);
  const reset = useCallback((name, params = {}) => setStack([{ name, params }]), []);
  const back = useCallback(() => setStack(st => (st.length > 1 ? st.slice(0, -1) : st)), []);
  const clearError = useCallback(() => setUi(u => ({ ...u, error: null })), []);

  return <Ctx.Provider value={{ state, dispatch, stack, nav, replace, reset, back, t, L, lang, ready, refresh, clearError }}>{children}</Ctx.Provider>;
}

export const useApp = () => useContext(Ctx);
export { counts, addMin, nowHM };
