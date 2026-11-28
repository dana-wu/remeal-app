import { createContext, useContext, useEffect, useReducer, useCallback, useState } from 'react';
import { seedState, counts, MY_CODE, NEW_LISTING } from './data.js';

const KEY = 'remeal-state-v1';
const load = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); return s && s.listings ? s : seedState(); } catch { return seedState(); } };
const save = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage unavailable */ } };

const PICKUP_WINDOW_MS = 25 * 60 * 1000; // pass is valid ~25 min after booking (shown as "pick up by")

function reducer(s, a) {
  const L = id => s.listings[id];
  const setListing = (id, fn) => ({ ...s.listings, [id]: fn(L(id)) });
  switch (a.type) {
    case 'replace': return a.state;
    case 'reset': return { ...seedState(), lang: s.lang };
    case 'lang': return { ...s, lang: s.lang === 'en' ? 'zh' : 'en' };
    case 'role': return { ...s, role: a.role, verified: a.verified ?? s.verified };
    case 'logout': return { ...s, role: null };
    case 'flash': return { ...s, flash: a.msg };
    case 'toggle': return { ...s, notify: { ...s.notify, [a.key]: !s.notify[a.key] } };
    case 'accessibility': return { ...s, accessibility: !s.accessibility };
    case 'book': {
      if (s.booking && s.booking.status === 'reserved') return s;
      const l = L(a.id); if (counts(l).available < 1) return s;
      const pickupBy = addMin(a.arrive, 15 + (s.accessibility ? 5 : 0));
      const me = { id: 'me', me: true, name: { en: 'Student A (you)', zh: '學生 A（你）' }, code: MY_CODE, status: 'reserved', arrive: a.arrive, extended: s.accessibility };
      return { ...s, listings: setListing(a.id, x => ({ ...x, reservations: [me, ...x.reservations.filter(r => !r.me)] })),
        booking: { listingId: a.id, code: MY_CODE, status: 'reserved', bookedAt: Date.now(), arrive: a.arrive, pickupBy, deadline: Date.now() + PICKUP_WINDOW_MS } };
    }
    case 'cancel': {
      const b = s.booking; if (!b) return s;
      const late = Date.now() - b.bookedAt > 5 * 60 * 1000;
      return { ...s, listings: setListing(b.listingId, x => ({ ...x, reservations: x.reservations.filter(r => !r.me) })),
        booking: { ...b, status: 'cancelled', late }, lateCancels: s.lateCancels + (late ? 1 : 0) };
    }
    case 'clearBooking': return { ...s, booking: null };
    case 'joinWaitlist': {
      const l = L(a.id);
      return { ...s, waitlist: { listingId: a.id, position: l.waitlist + 1, status: 'waiting' }, listings: setListing(a.id, x => ({ ...x, waitlist: x.waitlist + 1 })) };
    }
    case 'leaveWaitlist': {
      const w = s.waitlist; if (!w) return s;
      return { ...s, waitlist: { ...w, status: 'left' }, listings: setListing(w.listingId, x => ({ ...x, waitlist: Math.max(0, x.waitlist - 1) })) };
    }
    case 'checkIn': { // organizer marks a reservation as collected
      const l = L(a.listingId); const r = l.reservations.find(x => x.id === a.resId); if (!r || r.status !== 'reserved') return s;
      const time = a.time || nowHM();
      let next = { ...s, listings: setListing(a.listingId, x => ({ ...x, reservations: x.reservations.map(y => y.id === a.resId ? { ...y, status: 'collected', time } : y) })) };
      if (r.me && s.booking) next = { ...next, booking: { ...s.booking, status: 'collected', collectedAt: time, seen: false },
        impact: { ...s.impact, meals: s.impact.meals + 1, kg: Math.round((s.impact.kg + 0.7) * 10) / 10 } };
      return next;
    }
    case 'seenCollected': return s.booking ? { ...s, booking: { ...s.booking, seen: true } } : s;
    case 'finishCollected': {
      const b = s.booking; if (!b) return s; const l = L(b.listingId);
      return { ...s, booking: null, history: [{ id: 'h' + Date.now(), img: l.img, meal: l.meal, event: l.event, date: { en: 'Today', zh: '今天' }, kg: 0.7 }, ...s.history] };
    }
    case 'publish': {
      const id = 'practice';
      const l = { ...NEW_LISTING, ...a.data, id, owner: 'debate', org: { en: 'NCCU Debate Club', zh: '政大辯論社' }, reservations: [], waitlist: 0, isNew: true };
      return { ...s, listings: { ...s.listings, [id]: l }, order: [...s.order.filter(x => x !== id), id], flash: 'published' };
    }
    case 'editListing': return { ...s, listings: setListing(a.id, x => ({ ...x, ...a.data })), flash: 'saved' };
    case 'endListing': return { ...s, listings: setListing(a.id, x => ({ ...x, ended: true })) };
    default: return s;
  }
}

export const addMin = (hm, m) => { const [h, mm] = hm.split(':').map(Number); const t = h * 60 + mm + m; return `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
// Demo clock: the app opens at 18:10 on event day and runs in real time from there,
// so pickup windows (book by 18:30, pick up by 18:35) line up with the seed data.
const T0 = Date.now();
export const nowHM = () => addMin('18:10', Math.floor((Date.now() - T0) / 60000));

const Ctx = createContext(null);

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, load);
  useEffect(() => { save(state); }, [state]);
  // keep tabs in sync: organizer checking in on one tab updates the student's pass on another
  useEffect(() => {
    const on = e => { if (e.key === KEY && e.newValue) dispatch({ type: 'replace', state: JSON.parse(e.newValue) }); };
    window.addEventListener('storage', on); return () => window.removeEventListener('storage', on);
  }, []);
  const [stack, setStack] = useState(() => [{ name: state.role === 'organizer' ? 'listings' : state.role === 'student' ? 'home' : 'welcome' }]);
  const nav = useCallback((name, params = {}) => setStack(st => [...st, { name, params }]), []);
  const replace = useCallback((name, params = {}) => setStack(st => [...st.slice(0, -1), { name, params }]), []);
  const reset = useCallback((name, params = {}) => setStack([{ name, params }]), []);
  const back = useCallback(() => setStack(st => (st.length > 1 ? st.slice(0, -1) : st)), []);
  const lang = state.lang;
  const t = useCallback((en, zh) => (lang === 'zh' ? zh : en), [lang]);
  const L = useCallback(o => (o == null ? '' : typeof o === 'string' ? o : o[lang] ?? o.en), [lang]);
  return <Ctx.Provider value={{ state, dispatch, stack, nav, replace, reset, back, t, L, lang }}>{children}</Ctx.Provider>;
}

export const useApp = () => useContext(Ctx);
export { counts };
