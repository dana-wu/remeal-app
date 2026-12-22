import { useEffect, useRef, useState } from 'react';
import { useApp, counts } from '../store.jsx';
import { BUILDINGS, place, buildingAt, PHOTOS, blankListing, tpe, MAP_CENTER } from '../data.js';
import PanMap from '../PanMap.jsx';
import { supabase } from '../supabase.js';
import { useScanner, forgetScan } from '../scanner.js';
import { NotificationList } from './StudentMore.jsx';
import { Screen, Header, Btn, Card, Pill, Icon, Food, Globe, OrgTabs, StatusBar, Row, Banner, Toggle, Segmented, Section, Stat, KV } from '../ui.jsx';

const myListings = state => (state.org ? state.order.map(id => state.listings[id]).filter(l => l.owner === state.org.id) : []);
const initials = name => (name || '').split(/\s+/).filter(w => /^[A-Z]/.test(w) && !/^(NCCU|Club|Society)$/.test(w)).map(w => w[0]).join('').slice(0, 2) || (name || '?').slice(0, 2);
const pickupRate = ls => { const c = ls.reduce((a, l) => a + l.collectedCount, 0); const m = ls.filter(l => l.ended || l.closed).reduce((a, l) => a + l.reservations.filter(r => r.status === 'expired').length, 0); return c + m ? Math.round((c / (c + m)) * 100) + '%' : '—'; };
const fill = o => ({ en: (o.en || '').trim() || (o.zh || '').trim(), zh: (o.zh || '').trim() || (o.en || '').trim() });
// The pin saved with a listing: { campus, x, y } + b (building key, if one was picked) + optional floor / room.
const pickupPin = v => { if (!v.pin) return null; const { campus, x, y, b } = v.pin; const floor = (v.floor || '').trim(), room = (v.room || '').trim();
  return { campus, x, y, ...(b ? { b } : {}), ...(floor ? { floor } : {}), ...(room ? { room } : {}) }; };
// `building` keeps a readable text too (emails, older app versions): the full Chinese text for a picked building, else what the organizer typed.
const pickupText = v => { const pin = pickupPin(v); return pin && pin.b ? place('', pin).short.zh : v.building.trim(); };
const toPayload = v => { const e = fill(v.event), m = fill(v.meal), a = allergenText(v), st = fill(v.storage);
  return { event_en: e.en, event_zh: e.zh, meal_en: m.en, meal_zh: m.zh, allergens_en: a.en, allergens_zh: a.zh, storage_en: st.en, storage_zh: st.zh,
    building: pickupText(v), pin: pickupPin(v), total: +v.total, book_by: tpe(v.date, v.bookBy).toISOString(), img: v.img, veg: v.veg }; };
// Quick-pick allergens / foods some students don't eat. The form keeps the picks (v.picks, indexes) apart from the typed "other"
// text (v.allergens); on save both become one allergens text per language, joined with " · ".
const ALLERGENS = [['Beef', '牛肉'], ['Pork', '豬肉'], ['Seafood', '海鮮'], ['Egg', '蛋'], ['Dairy', '奶製品'], ['Peanut', '花生']];
// Typed items are separated by commas (either width), 、, ; or ·. A space separates them too, but only in text with no Latin
// letters, so "芝麻 芒果" is two items and "sesame oil" stays one.
const splitList = s => (s || '').split(/\s*[·・、,，;；]\s*/).map(x => x.trim()).filter(Boolean)
  .flatMap(x => (/[A-Za-z]/.test(x) ? [x.replace(/\s+/g, ' ')] : x.split(/\s+/)));
const chipIndex = tok => ALLERGENS.findIndex(([en, zh]) => tok.toLowerCase() === en.toLowerCase() || tok === zh);
const allergenText = v => { const o = fill(v.allergens), picks = [...(v.picks || [])].sort((a, b) => a - b);
  const join = (i, other) => { const typed = splitList(other).filter(tok => !picks.includes(chipIndex(tok)));
    return [...new Set([...picks.map(k => ALLERGENS[k][i]), ...typed])].join(' · '); };
  return { en: join(0, o.en), zh: join(1, o.zh) }; };
// A saved listing's text back into picks + the rest (comma-separated, as the hint asks), for editing.
const splitAllergens = a => { const picks = new Set(); const rest = (s, sep) => splitList(s).filter(tok => { const i = chipIndex(tok); if (i < 0) return true; picks.add(i); return false; }).join(sep);
  const allergens = { en: rest(a.en, ', '), zh: rest(a.zh, '，') }; return { picks: [...picks], allergens }; };
// Keep only digits. With 注音 on, the number-row keys type ㄅㄉˇˋㄓˊ˙ㄚㄞㄢ, so map those (and full-width ０-９) back to 1-0.
const ZHUYIN_ROW = 'ㄅㄉˇˋㄓˊ˙ㄚㄞㄢ';
const digits = s => s.replace(/[０-９]/g, d => String.fromCharCode(d.charCodeAt(0) - 0xFEE0))
  .replace(/./g, ch => { const i = ZHUYIN_ROW.indexOf(ch); return i < 0 ? ch : String((i + 1) % 10); }).replace(/\D/g, '').slice(0, 4);
// A pickup spot must be picked on the map, so every listing shows on the student map; a spot that isn't a known building needs a name.
const pickupError = (v, t) => (!v.pin ? t('Tap the pickup building on the map.', '請在地圖上點選取餐地點。')
  : !v.pin.b && !v.building.trim() ? t('Enter a name for the pickup spot you marked.', '請填寫你標示的取餐位置名稱。') : null);
const formError = (v, t) => (!fill(v.event).en ? t('Enter an event name.', '請填寫活動名稱。') : pickupError(v, t) ? pickupError(v, t)
  : !fill(v.meal).en ? t('Enter the meal.', '請填寫餐點。') : !(+v.total >= 1) ? t('Enter how many portions (at least 1).', '請填寫份數（至少 1 份）。')
  : !(tpe(v.date, v.bookBy) > new Date()) ? t('Booking must close in the future.', '預約截止時間必須晚於現在。') : null);

// Create an organizer unit — no review step: publishing works right away
export function Eligibility() {
  const { reset, t, L, dispatch, back, state } = useApp();
  const o = state.org;
  const [f, setF] = useState({ name_zh: '', name_en: '' }); const [busy, setBusy] = useState(false);
  const set = (k, v) => setF(x => ({ ...x, [k]: v }));
  const go = () => { dispatch({ type: 'role', role: 'organizer' }); reset('listings'); };
  useEffect(() => { if (state.orgActive) go(); }, [state.orgActive]);
  const create = async () => { setBusy(true); const r = await dispatch({ type: 'applyOrg', data: f }); setBusy(false); if (!r.error) go(); };
  return (
    <div className="screen">
      <div style={{ background: 'var(--p)', color: '#fff', borderRadius: '0 0 28px 28px', padding: '0 20px 22px' }}>
        <div style={{ margin: '0 -20px' }}><StatusBar dark /></div>
        <div className="between" style={{ marginTop: 4 }}><button className="icon-btn" style={{ background: 'rgba(255,255,255,.15)', border: 0, color: '#fff' }} onClick={back}><Icon n="back" s={20} /></button><button className="chip" style={{ background: 'rgba(255,255,255,.15)', border: 0, color: '#fff' }} onClick={() => dispatch({ type: 'lang' })}>{t('中文 / EN', 'EN / 中文')}</button></div>
        <div style={{ fontSize: 28, fontWeight: 700, marginTop: 14 }}>{t('Become an organizer', '成為主辦方')}</div>
        <div style={{ opacity: .85, marginTop: 4 }}>{t('Create your organization to start posting leftover food.', '建立你的主辦單位，就能開始發布剩餘食物。')}</div>
      </div>
      <div className="scroll" style={{ paddingTop: 16 }}>
        {!o ? <Card>
          <label className="field">{t('Organization name (Chinese)', '單位名稱（中文）')}<input value={f.name_zh} onChange={e => set('name_zh', e.target.value)} placeholder="政大辯論社" /></label>
          <label className="field">{t('Organization name (English, optional)', '單位名稱（英文，選填）')}<input value={f.name_en} onChange={e => set('name_en', e.target.value)} placeholder="NCCU Debate Club" /></label>
        </Card> : <Banner tone="red" icon="alert" title={t(`${o.name_en} can’t publish right now`, `${o.name_zh} 目前無法發布活動`)}>{t('Publishing was turned off by the Re:meal admin.', '發布功能已被 Re:meal 管理員停用。')}</Banner>}
      </div>
      <div className="bottom-bar">
        {!o ? <Btn disabled={busy || !f.name_zh.trim()} onClick={create}>{busy ? t('Creating…', '建立中…') : t('Create and start publishing', '建立並開始發布')}</Btn>
          : <Btn kind="secondary" onClick={() => reset('home')}>{t('Back to meals', '回到餐點')}</Btn>}
      </div>
    </div>
  );
}

function ListingCard({ l }) {
  const { nav, t, L } = useApp(); const c = counts(l);
  return (
    <Card>
      <div className="chips"><Pill icon="check">{t('Published', '已發布')}</Pill>{l.isNew && <Pill tone="acc">{t('New', '新')}</Pill>}{(l.ended || l.over) && <Pill tone="gray">{t('Ended', '已結束')}</Pill>}{!l.ended && !l.over && l.closed && <Pill tone="gray">{t('Booking closed', '已截止預約')}</Pill>}</div>
      <div className="rowflex"><Food k={l.img} h={56} r={12} style={{ width: 56 }} /><div><b>{L(l.event)}</b><div className="muted small">{L(l.meal)} · {t(`Booking closes ${l.bookBy}`, `${l.bookBy} 截止預約`)}</div></div></div>
      <div className="stats"><Stat label={t('Available', '可預約')} value={c.available} /><Stat tone="acc" label={t('Reserved', '已預約')} value={c.reserved} /><Stat tone="blue" label={t('Collected', '已領取')} value={c.collected} /></div>
      <Btn onClick={() => nav('manage', { id: l.id })}>{t('Manage listing', '管理活動')}</Btn>
    </Card>
  );
}

export function Listings() {
  const { state, nav, t, L, dispatch } = useApp(); const mine = myListings(state); const o = state.org || {};
  // a listing moves to Past when the organizer ends it, or on its own once it's over (all collected, or closed with nobody left to pick up)
  const active = mine.filter(l => !l.ended && !l.over), past = mine.filter(l => l.ended || l.over);
  return (
    <Screen tabs={<OrgTabs active="listings" />}>
      <div className="between"><div className="big-title">{t('My listings', '我的活動')}</div><div className="rowflex"><Globe />{state.orgActive && <Btn small kind="soft" icon="plus" onClick={() => nav('newListing')}>{t('New listing', '新增活動')}</Btn>}</div></div>
      {state.flash === 'published' && <Banner icon="check" title={t('Listing published', '活動已發布')}><span onClick={() => dispatch({ type: 'flash', msg: null })}>{t('Students can now see it on Home and the map.', '學生現在可以在首頁和地圖上看到。')}</span></Banner>}
      {state.orgActive ? <Banner icon="shield" title={L({ en: o.name_en, zh: o.name_zh })}>{t('You can publish and manage listings.', '可以發布與管理活動。')}</Banner>
        : <Banner tone="red" icon="alert" title={t('Publishing access is not active', '發布資格未生效')}>{t('You can still scan pickups for existing listings.', '仍可為既有活動核銷取餐。')}</Banner>}
      <div className="h3">{t('Active', '進行中')}</div>
      {active.map(l => <ListingCard key={l.id} l={l} />)}
      {!active.length && <Card><div className="empty"><b>{t('No active listings', '目前沒有進行中的活動')}</b><Btn small kind="soft" icon="plus" onClick={() => nav('newListing')}>{t('New listing', '新增活動')}</Btn></div></Card>}
      <div className="h3">{t('Past', '已結束')}</div>
      {past.map(l => <ListingCard key={l.id} l={l} />)}
      {!past.length && <div className="muted small">{t('No past events this semester.', '本學期還沒有已結束的活動。')}</div>}
      {past.length > 0 && <Card><Row icon="list" title={t(`${past.length} past events`, `${past.length} 場過去的活動`)} sub={t(`Pickup rate ${pickupRate(past)}`, `領取率 ${pickupRate(past)}`)} /></Card>}
    </Screen>
  );
}

function PhotoPicker({ v, set }) {
  const { t, state, dispatch } = useApp(); const file = useRef(null); const [busy, setBusy] = useState(false);
  const upload = async f => {
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) return dispatch({ type: 'error', msg: t('Photo must be under 5 MB.', '照片需小於 5 MB。') });
    setBusy(true);
    const path = `${state.uid}/${Date.now()}-${f.name.replace(/[^\w.]/g, '_')}`;
    const { error } = await supabase.storage.from('listing-photos').upload(path, f, { contentType: f.type });
    setBusy(false);
    if (error) return dispatch({ type: 'error', msg: error.message });
    set({ ...v, img: supabase.storage.from('listing-photos').getPublicUrl(path).data.publicUrl });
  };
  return <label className="field">{t('Photo', '照片')}
    <div className="photo-pick">{PHOTOS.map(k => <button key={k} type="button" className={v.img === k ? 'on' : ''} onClick={() => set({ ...v, img: k })}><Food k={k} h={52} r={10} style={{ width: 52 }} /></button>)}
      {/^https?:/.test(v.img) && <button type="button" className="on"><Food k={v.img} h={52} r={10} style={{ width: 52 }} /></button>}</div>
    <input ref={file} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => upload(e.target.files[0])} />
    <Btn small kind="secondary" icon="camera" disabled={busy} onClick={() => file.current.click()}>{busy ? t('Uploading…', '上傳中…') : t('Upload your own photo', '上傳自己的照片')}</Btn></label>;
}

// Organizer taps a building on the campus map: the pin moves onto it and the pickup field fills in with its name.
// Tapping a spot that isn't a known building drops a pin there, and the organizer types its name.
function PickupPicker({ v, set }) {
  const { t, L } = useApp();
  const [campus, setCampus] = useState(v.pin ? v.pin.campus : 'downhill');
  const b = v.pin && v.pin.b ? BUILDINGS[v.pin.b] : null;
  const here = v.pin && v.pin.campus === campus;
  const tap = p => { const k = buildingAt(campus, p.x, p.y);
    if (k) set({ ...v, building: '', pin: { campus, x: BUILDINGS[k].x, y: BUILDINGS[k].y, b: k } });
    else set({ ...v, building: v.pin && !v.pin.b ? v.building : '', pin: { campus, ...p } }); };
  const side = c => (c === 'downhill' ? t('Downhill', '山下') : t('Uphill', '山上'));
  const preview = v.pin ? L(place(v.building.trim() || '…', pickupPin(v)).short) : '';
  return <>
    <div className="field">{t('Pickup location', '取餐地點')}
      <div className={'pick-sel' + (v.pin ? ' on' : '')}>
        <Icon n="pin" s={18} />
        {b ? <div className="grow"><b>{L(b.name)}</b><div className="small">{side(b.campus)} · {t('picked on the map', '已在地圖上選取')}</div></div>
          : v.pin ? <input className="grow" value={v.building} maxLength={40} autoFocus onChange={e => set({ ...v, building: e.target.value })} placeholder={t('Name this spot, e.g. Si Wei Blvd booth', '幫這個位置取名，例：四維道攤位')} />
          : <span className="grow">{t('Tap a building on the map below', '請在下方地圖點選取餐大樓')}</span>}
        {b && <Icon n="check" s={18} />}
      </div></div>
    <Segmented value={campus} onChange={setCampus} items={[['downhill', t('Downhill', '山下')], ['uphill', t('Uphill', '山上')]]} />
    <PanMap key={campus} src={`./img/map-${campus}.jpg`} alt={t('NCCU campus map', '政大校園地圖')} height={280} zoom={0.55} center={here ? v.pin : MAP_CENTER[campus]}
      pins={here ? [{ key: 'pin', x: v.pin.x, y: v.pin.y, icon: 'pin', label: b ? L(b.pin) : v.building.trim() || t('Pickup', '取餐'), focus: true }] : []}
      onTap={tap} />
    <div className="muted small">{!v.pin ? t('Tap the building where students pick up. Drag or pinch to move the map.', '點同學要去取餐的大樓，地點會自動填入。可拖曳、縮放地圖。')
      : b ? t('Wrong building? Tap another one.', '選錯了？直接點其他大樓就能更換。')
      : t('No building here, so a pin was dropped. Name the spot above, or tap a building instead.', '這裡沒有對應的大樓，已放上標記。請在上方幫位置取名，或改點一棟大樓。')}</div>
    <div className="rowflex"><label className="field" style={{ flex: 1 }}>{t('Floor (optional)', '樓層（選填）')}<input value={v.floor || ''} maxLength={10} onChange={e => set({ ...v, floor: e.target.value })} placeholder={t('e.g. 2', '例：2')} /></label>
      <label className="field" style={{ flex: 1.4 }}>{t('Room (optional)', '教室／位置（選填）')}<input value={v.room || ''} maxLength={30} onChange={e => set({ ...v, room: e.target.value })} placeholder={t('e.g. 260 or Lobby', '例：260、大廳')} /></label></div>
    {v.pin && <Banner icon="pin" title={t('Students will see', '同學會看到')}>{preview}</Banner>}
  </>;
}

function ListingForm({ v, set }) {
  const { t, L, lang } = useApp();
  const tx = k => v[k][lang];
  const setTx = (k, val) => set({ ...v, [k]: { ...v[k], [lang]: val } });
  return <>
    <div className="muted small">ⓘ {t('Fill in English; add Chinese by switching language with the globe. Empty fields copy the other language.', '目前填寫中文；用地球按鈕切換語言可補英文，空白欄位會沿用另一種語言。')}</div>
    <Card><div className="h3">{t('Event', '活動')}</div>
      <label className="field">{t('Event name', '活動名稱')}<input value={tx('event')} onChange={e => setTx('event', e.target.value)} /></label>
      <PhotoPicker v={v} set={set} /></Card>
    <Card><div className="h3">{t('Pickup', '取餐')}</div>
      <PickupPicker v={v} set={set} />
      <div className="rowflex"><label className="field" style={{ flex: 1 }}>{t('Date', '日期')}<input type="date" value={v.date} onChange={e => set({ ...v, date: e.target.value })} /></label>
        <label className="field" style={{ flex: 1 }}>{t('Booking closes', '預約截止')}<input type="time" value={v.bookBy} onChange={e => set({ ...v, bookBy: e.target.value })} /></label></div></Card>
    <Card><div className="h3">{t('Meals', '餐點')}</div>
      <label className="field">{t('Meal', '餐點')}<input value={tx('meal')} onChange={e => setTx('meal', e.target.value)} /></label>
      <div className="field">{t('Portions', '份數')}<div className="rowflex">
        <Btn small kind="secondary" onClick={() => set({ ...v, total: Math.max(1, (+v.total || 0) - 1) })}>−</Btn>
        <input type="text" inputMode="numeric" aria-label={t('Portions', '份數')} style={{ textAlign: 'center' }} value={v.total} onChange={e => set({ ...v, total: digits(e.target.value) })} onCompositionEnd={e => set({ ...v, total: digits(e.target.value) })} placeholder="10" />
        <Btn small kind="secondary" onClick={() => set({ ...v, total: Math.min(9999, (+v.total || 0) + 1) })}>+</Btn></div></div>
      <div className="field">{t('Allergens / contains', '過敏原／含有食材')}
        <div className="chips">{ALLERGENS.map(([en, zh], i) => { const picks = v.picks || [], on = picks.includes(i);
          return <button key={en} type="button" aria-pressed={on} className={'chip' + (on ? ' on' : '')} onClick={() => set({ ...v, picks: on ? picks.filter(k => k !== i) : [...picks, i] })}>{on && <Icon n="check" s={14} />}{t(en, zh)}</button>; })}</div>
        <input value={tx('allergens')} onChange={e => setTx('allergens', e.target.value)} aria-label={t('Other allergens', '其他過敏原')} placeholder={t('Others, e.g. Sesame, Mango', '其他，例：芝麻，芒果')} /></div>
      <label className="field">{t('Storage', '保存方式')}<input value={tx('storage')} onChange={e => setTx('storage', e.target.value)} /></label>
      <label className="rowflex small"><Toggle on={v.veg} onChange={() => set({ ...v, veg: !v.veg })} />{t('Vegetarian', '素食')}</label></Card>
  </>;
}

export function NewListing() {
  const { nav, t, dispatch } = useApp(); const [v, setV] = useState(blankListing);
  const next = () => { const e = formError(v, t); if (e) return dispatch({ type: 'error', msg: e }); nav('previewListing', { v }); };
  return (
    <Screen bottom={<Btn icon="search" onClick={next}>{t('Preview listing', '預覽活動')}</Btn>}>
      <Header title={t('New listing', '新增活動')} />
      <div className="chips"><Pill>1 {t('Details', '內容')}</Pill><Pill tone="gray">2 {t('Preview', '預覽')}</Pill><Pill tone="gray">3 {t('Publish', '發布')}</Pill></div>
      <ListingForm v={v} set={setV} />
    </Screen>
  );
}

export function PreviewListing({ params }) {
  const { reset, back, t, L, dispatch, state } = useApp(); const v = params.v; const b = place(pickupText(v), pickupPin(v)); const [busy, setBusy] = useState(false);
  const p = toPayload(v);
  const publish = async () => { setBusy(true); const r = await dispatch({ type: 'publish', data: { ...p, org_id: state.org.id } }); setBusy(false); if (!r.error) reset('listings'); };
  return (
    <Screen bottom={<><Btn disabled={busy} onClick={publish}>{busy ? t('Publishing…', '發布中…') : t('Publish listing', '發布活動')}</Btn><button className="btn link" onClick={back}>{t('Edit details', '修改內容')}</button></>}>
      <Header title={t('Preview listing', '預覽活動')} />
      <Banner tone="acc" icon="eye" title={t('This is how students will see your listing.', '學生會看到這樣的活動頁。')} />
      <Food k={v.img} h={170} />
      <Card><div className="between"><div className="h2">{L({ en: p.event_en, zh: p.event_zh })}</div><Pill>{t(`${v.total} left`, `剩 ${v.total} 份`)}</Pill></div><div className="muted">{L({ en: state.org.name_en, zh: state.org.name_zh })}</div>
        <Row icon="pin" title={L(b.short)} /><Row icon="clock" title={t(`${v.date} · book by ${v.bookBy} · pick up within 15 min`, `${v.date} · ${v.bookBy} 前預約 · 15 分鐘內取餐`)} /></Card>
      <Card><div className="h3">{t('Meals', '餐點')}</div><div className="between"><b>{L({ en: p.meal_en, zh: p.meal_zh })}</b><Pill>{t(`${v.total} portions`, `${v.total} 份`)}</Pill></div><div className="muted small">{L({ en: p.allergens_en, zh: p.allergens_zh })}</div></Card>
    </Screen>
  );
}

export function Manage({ params }) {
  const { state, nav, t, L, dispatch } = useApp(); const l = state.listings[params.id]; const c = counts(l);
  const [tab, setTab] = useState('awaiting'); const [confirmEnd, setConfirmEnd] = useState(false);
  const rows = l.reservations.filter(r => (tab === 'awaiting' ? r.status === 'reserved' : r.status === 'collected'));
  const flash = params.flash;
  return (
    <Screen tabs={<OrgTabs active="listings" />}>
      <Header title={t('Manage listing', '管理活動')} />
      {flash && <Banner icon="check" title={flash} />}
      {state.flash === 'saved' && <Banner icon="check" title={t('Changes saved', '已儲存變更')} />}
      <Card><div className="rowflex"><Food k={l.img} h={56} r={12} style={{ width: 56 }} /><div><Pill icon="check">{t('Published', '已發布')}</Pill><b style={{ display: 'block', marginTop: 4 }}>{L(l.event)}</b><div className="muted small">{L(place(l.building, l.pin).short)} · {t(`closes ${l.bookBy}`, `${l.bookBy} 截止`)}</div></div></div></Card>
      <div className="stats"><Stat label={t('Available', '可預約')} value={c.available} /><Stat tone="acc" label={t('Reserved', '已預約')} value={c.reserved} /><Stat tone="blue" label={t('Collected', '已領取')} value={c.collected} /></div>
      <Btn icon="scan" onClick={() => nav('scan', { id: l.id })}>{t('Scan pickup code', '掃描取餐碼')}</Btn>
      <Segmented value={tab} onChange={setTab} items={[['awaiting', t(`Awaiting pickup (${c.reserved})`, `待取餐（${c.reserved}）`)], ['collected', t(`Collected (${c.collected})`, `已領取（${c.collected}）`)]]} />
      <Card>{rows.slice(0, 6).map(r => <Row key={r.id} icon="user" title={L(r.name)} sub={`${L(l.meal)} · ${tab === 'awaiting' ? t(`pick up by ${r.pickupBy}`, `${r.pickupBy} 前取餐`) : t(`collected ${r.time || ''}`, `${r.time || ''} 已領取`)}`} right={tab === 'awaiting' ? <Pill tone="acc">{r.extended ? '+5 min' : t('Pending', '待取餐')}</Pill> : <Pill icon="check">{t('Done', '完成')}</Pill>} />)}
        {!rows.length && <div className="muted" style={{ textAlign: 'center' }}>{t('Nobody here yet', '目前沒有資料')}</div>}
        {rows.length > 6 && <button className="btn link" onClick={() => nav('listMode', { id: l.id })}>{t(`See all ${rows.length}`, `查看全部 ${rows.length} 筆`)}</button>}</Card>
      <Btn kind="secondary" icon="list" onClick={() => nav('listMode', { id: l.id })}>{t('List mode', '名單模式')}</Btn>
      <Btn kind="secondary" icon="edit" onClick={() => nav('editListing', { id: l.id })}>{t('Edit listing', '編輯活動')}</Btn>
      <div className="stats"><Stat label={t('Waitlist', '候補')} value={l.waitlist} /><Stat tone="acc" label={t('Offered', '候補保留中')} value={c.offered} /><Stat tone="blue" label={t('No-shows', '未取餐')} value={l.reservations.filter(r => r.status === 'expired').length} /></div>
      {!l.ended && (confirmEnd
        ? <Banner tone="red" icon="alert" title={t('End this listing? Students can no longer book or join the waitlist, and reservations not yet picked up will be cancelled.', '確定結束活動？學生將無法再預約或候補，尚未取餐的預約也會自動取消。')}><div className="rowflex" style={{ marginTop: 8 }}><Btn small kind="secondary" onClick={() => setConfirmEnd(false)}>{t('Keep open', '先不要')}</Btn><Btn small kind="danger" onClick={() => { setConfirmEnd(false); dispatch({ type: 'endListing', id: l.id }); }}>{t('End listing', '結束活動')}</Btn></div></Banner>
        : <button className="btn link red" onClick={() => setConfirmEnd(true)}>{t('End listing', '結束活動')}</button>)}
    </Screen>
  );
}

export function EditListing({ params }) {
  const { state, back, t, L, dispatch } = useApp(); const l = state.listings[params.id]; const c = counts(l);
  const old = BUILDINGS[l.building]; // listings made before map pins: the building key becomes a picked building
  const pin = old ? { campus: old.campus, x: old.x, y: old.y, b: l.building } : l.pin;
  const [v, setV] = useState({ event: l.event, meal: l.meal, ...splitAllergens(l.allergens), storage: l.storage, date: l.date,
    building: pin && pin.b ? '' : l.building, pin, floor: (pin && pin.floor) || '', room: (pin && pin.room) || '', bookBy: l.bookBy, total: l.total, img: l.img, veg: l.veg });
  const min = c.reserved + c.collected + c.offered;
  const save = async () => { const e = pickupError(v, t) || (!(+v.total >= 1) ? t('Enter how many portions (at least 1).', '請填寫份數（至少 1 份）。') : null);
    if (e) return dispatch({ type: 'error', msg: e });
    if (+v.total < min) return dispatch({ type: 'error', msg: t(`Portions can't go below ${min}.`, `份數不能少於 ${min}。`) });
    const r = await dispatch({ type: 'editListing', id: l.id, data: toPayload(v) }); if (!r.error) back(); };
  return (
    <Screen bottom={<Btn onClick={save}>{t('Save changes', '儲存變更')}</Btn>}>
      <Header title={t('Edit listing', '編輯活動')} />
      <div className="chips"><Pill icon="check">{t('Published', '已發布')}</Pill><Pill tone="acc">{t(`${c.reserved} reserved`, `已預約 ${c.reserved} 份`)}</Pill></div>
      <ListingForm v={v} set={setV} />
      <div className="muted small">ⓘ {t(`Portions can't go below ${min} (already reserved or collected).`, `份數不能少於 ${min}（已預約或已領取）。`)}</div>
    </Screen>
  );
}

// Live camera that reads QR codes (needs https or localhost, and camera permission)
function Camera({ onCode }) {
  const { t } = useApp(); const [err, setErr] = useState(null);
  const cb = useRef(onCode); cb.current = onCode;
  useEffect(() => {
    let scanner = null, starting = null, stopped = false, last = '', lastAt = 0;
    import('html5-qrcode').then(({ Html5Qrcode }) => {
      if (stopped) return;
      scanner = new Html5Qrcode('qr-reader', { verbose: false });
      starting = scanner.start({ facingMode: 'environment' }, { fps: 10, qrbox: 220 }, text => {
        const now = Date.now(); if (text === last && now - lastAt < 4000) return; last = text; lastAt = now; cb.current(text);
      }, () => {}).catch(e => setErr(String(e && e.message ? e.message : e)));
    });
    return () => { stopped = true; if (starting) starting.then(() => scanner.stop()).then(() => scanner.clear()).catch(() => {}); };
  }, []);
  return <>
    <div className="cam"><div id="qr-reader" /></div>
    {err && <div className="overlay" style={{ padding: 20, textAlign: 'center' }}>{t('Camera unavailable — allow camera access, or use the backup code below.', '無法使用相機 — 請允許相機權限，或使用下方的備用取餐碼。')}</div>}
  </>;
}

// Checks a code in and opens the result. A USB scanner works on every screen that uses this, without pressing anything.
function useCheckIn(id, open) {
  const { state, dispatch, t } = useApp(); const busy = useRef(false);
  const handle = async (raw, method) => {
    if (busy.current || !raw.trim()) return; busy.current = true;
    const before = counts(state.listings[id]);
    const r = await dispatch({ type: 'checkIn', listingId: id, code: raw, method });
    busy.current = false;
    if (r.error) return forgetScan();
    open('scanResult', { ...r.data, id, before, code: raw });
  };
  useScanner(code => {
    if (!state.listings[id]) return;
    if (busy.current) { forgetScan(); dispatch({ type: 'error', msg: t('Still checking in the last person. Please scan again.', '上一位還在核銷中，請再掃一次。') }); return; }
    handle(code, 'scan');
  });
  return handle;
}

export function Scan({ params = {} }) {
  const { state, nav, t, L } = useApp();
  const mine = myListings(state).filter(l => !l.ended && !l.over);
  const [id, setId] = useState(params.id || (mine[0] && mine[0].id));
  const [code, setCode] = useState(''); const checkIn = useCheckIn(id, nav);
  const l = state.listings[id];
  if (!l) return <Screen tabs={<OrgTabs active="scan" />}><div className="big-title">{t('Scan pickup code', '掃描取餐碼')}</div><Card><div className="muted">{t('No active listing to scan for.', '沒有進行中的活動。')}</div></Card></Screen>;
  const c = counts(l);
  return (
    <Screen tabs={<OrgTabs active="scan" />}>
      <div className="between"><div className="big-title">{t('Scan pickup code', '掃描取餐碼')}</div><Globe /></div>
      {mine.length > 1 ? <select className="search" value={id} onChange={e => { setId(e.target.value); e.target.blur(); }}>{mine.map(x => <option key={x.id} value={x.id}>{L(x.event)}</option>)}</select>
        : <div className="muted">{L(l.event)} · {t(`${c.reserved} awaiting pickup`, `${c.reserved} 人待取餐`)}</div>}
      <div className="viewfinder" aria-label="Scan">
        <Camera onCode={text => checkIn(text, 'scan')} />
        <div className="overlay" style={{ position: 'relative', width: 180, height: 180 }}>{['tl', 'tr', 'bl', 'br'].map(k => <span key={k} style={{ position: 'absolute', width: 36, height: 36, border: '4px solid #fff', borderRadius: 6, [k[0] === 't' ? 'top' : 'bottom']: 0, [k[1] === 'l' ? 'left' : 'right']: 0, [k[0] === 't' ? 'borderBottom' : 'borderTop']: 0, [k[1] === 'l' ? 'borderRight' : 'borderLeft']: 0 }} />)}<div className="scanline" /></div>
        <div className="overlay" style={{ position: 'absolute', bottom: 16 }}>{c.reserved ? t('Point the camera at the student’s QR code', '將鏡頭對準學生的 QR code') : t('Everyone has collected their meal', '所有人都已領取')}</div>
      </div>
      <Card><div className="h3">{t('Can’t scan? Enter the backup code', '無法掃描？輸入備用取餐碼')}</div>
        <label className="field">{t('Backup pickup code (or last 4 digits)', '備用取餐碼（或末 4 碼）')}<input value={code} onChange={e => setCode(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) checkIn(code, 'code'); }} placeholder="RM-2611-0472" /></label>
        <Btn disabled={!code.trim()} onClick={() => checkIn(code, 'code')}>{t('Confirm pickup', '確認取餐')}</Btn></Card>
      <Btn kind="secondary" icon="list" onClick={() => nav('listMode', { id })}>{t('List mode', '名單模式')}</Btn>
    </Screen>
  );
}

export function ScanResult({ params }) {
  const { state, nav, replace, back, t, L } = useApp(); const l = state.listings[params.id];
  useCheckIn(params.id, replace); // the next person can be scanned straight from here
  const r = params.res ? { name: params.res.name_snapshot, code: params.res.code, time: params.res.collected_at ? new Date(params.res.collected_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Taipei' }) : null } : null;
  const after = counts(l); const before = params.before;
  if (params.kind === 'ok') return (
    <Screen bottom={<><Btn onClick={() => nav('manage', { id: l.id })}>{t('Back to listing', '回到活動')}</Btn><Btn kind="secondary" icon="scan" onClick={back}>{t('Scan next code', '掃描下一位')}</Btn></>}>
      <div className="empty" style={{ marginTop: 50 }}><div className="circle" style={{ width: 84, height: 84, background: 'var(--mint)' }}><Icon n="check" s={40} w={3} /></div>
        <div className="h2" style={{ fontSize: 26 }}>{t('Pickup confirmed', '已確認領取')}</div><div className="muted">{t('The student’s meal is marked as collected.', '這位同學的餐點已標記為已領取。')}</div></div>
      <Card><div className="rowflex"><Food k={l.img} h={48} r={10} style={{ width: 48 }} /><div><b>{r.name} · {L(l.meal)} × 1</b><div className="muted small">{L(l.event)}</div></div></div>
        <div className="muted small">{t(`Reserved ${before.reserved} → ${after.reserved} · Collected ${before.collected} → ${after.collected}`, `已預約 ${before.reserved} → ${after.reserved} · 已領取 ${before.collected} → ${after.collected}`)}</div></Card>
    </Screen>
  );
  const E = {
    already: ['check', 'mint', t('This code was already collected', '此取餐碼已領取過'), t('Don’t hand out a second meal — this one was checked in earlier.', '請勿重複交餐，這份餐點稍早已完成核銷。')],
    expired: ['clock', 'acc', t('This reservation expired', '這筆預約已逾時'), t('The pickup deadline passed and the portion was released. Nothing was checked in.', '已超過取餐期限，名額已釋出；這次掃描不會核銷任何餐點。')],
    wrongEvent: ['xcircle', 'red', t('Code is for a different event', '不是本場活動的取餐碼'), t('Ask them to check they’re at the right pickup point. Nothing was checked in.', '請對方確認是否走錯取餐地點；這次掃描不會核銷任何餐點。')],
    notFound: ['alert', 'acc', t('Code not found', '找不到這組取餐碼'), t('Check the code with the student and try again.', '請和同學確認號碼後再試一次。')],
  }[params.kind] || [];
  const other = params.other;
  return (
    <Screen bottom={<><Btn onClick={back}>{t('Keep scanning', '繼續掃描')}</Btn><Btn kind="secondary" icon="list" onClick={() => nav('listMode', { id: l.id })}>{t('View check-in records', '查看核銷紀錄')}</Btn></>}>
      <Header title={t('Scan result', '核銷結果')} />
      <div className="empty"><div className="circle" style={{ width: 72, height: 72, background: E[1] === 'red' ? 'var(--redL)' : E[1] === 'acc' ? 'var(--accL)' : 'var(--mint)', color: E[1] === 'red' ? 'var(--red)' : E[1] === 'acc' ? 'var(--accD)' : 'var(--p)' }}><Icon n={E[0]} s={32} /></div>
        <div className="h2">{E[2]}</div><div className="muted">{E[3]}</div></div>
      {r && <Card>
        {params.kind === 'already' && <KV k={t('First check-in', '首次核銷')} v={r.time || '—'} strong="red" />}
        {other && <><KV k={t('This code belongs to', '此取餐碼屬於')} v={L({ en: other.event_en, zh: other.event_zh })} strong="red" /><KV k={t('Pickup location', '取餐地點')} v={L(place(other.building).short)} /><KV k={t('Current event', '目前場次')} v={L(l.event)} /></>}
        <KV k={t('Booked by', '預約人')} v={r.name} /><KV k={t('Pickup code', '取餐碼')} v={r.code} /></Card>}
    </Screen>
  );
}

export function ListMode({ params }) {
  const { state, t, L, dispatch } = useApp(); const l = state.listings[params.id]; const c = counts(l);
  const [tab, setTab] = useState('awaiting'); const [q, setQ] = useState('');
  const rows = l.reservations.filter(r => (tab === 'awaiting' ? r.status === 'reserved' : r.status === 'collected'))
    .filter(r => !q || (L(r.name) + r.code).toLowerCase().includes(q.toLowerCase()));
  return (
    <Screen>
      <Header title={t('Reservations', '預約名單')} />
      <div className="search"><Icon n="search" s={18} /><input value={q} onChange={e => setQ(e.target.value)} placeholder={t('Enter code ending or name', '輸入取餐碼尾碼或姓名')} /></div>
      <Segmented value={tab} onChange={setTab} items={[['awaiting', t(`Awaiting ${c.reserved}`, `待領取 ${c.reserved}`)], ['collected', t(`Collected ${c.collected}`, `已領取 ${c.collected}`)]]} />
      <Card>{rows.map(r => <Row key={r.id} icon="user" title={L(r.name)} sub={`${L(l.meal)} × 1 · ${t('ends', '尾碼')} ${r.code.slice(-4)}`}
        right={tab === 'awaiting' ? <Btn small onClick={() => dispatch({ type: 'checkIn', listingId: l.id, code: r.code, method: 'manual' })}>{t('Check in', '核銷')}</Btn> : <Pill icon="check">{r.time || t('Done', '完成')}</Pill>} />)}
        {!rows.length && <div className="muted" style={{ textAlign: 'center' }}>{t('Nobody here', '沒有資料')}</div>}</Card>
      <div className="muted small">ⓘ {t('Manual check-ins record who did it and when.', '手動核銷會記錄操作人員與時間。')}</div>
    </Screen>
  );
}

export function OrgProfile() {
  const { state, nav, reset, t, L, dispatch } = useApp(); const o = state.org || {};
  const [email, setEmail] = useState('');
  const add = async () => { const r = await dispatch({ type: 'addMember', email }); if (!r.error) { setEmail(''); dispatch({ type: 'flash', msg: 'member' }); } };
  return (
    <Screen tabs={<OrgTabs active="orgProfile" />}>
      <div className="between"><div className="big-title">{t('Profile', '我的')}</div><Globe /></div>
      <Card><div className="rowflex"><div style={{ width: 52, height: 52, borderRadius: 14, background: 'var(--p)', color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 700 }}>{initials(o.name_en)}</div><div><b>{L({ en: o.name_en, zh: o.name_zh })}</b><div className="muted small">{t('Student organization', '學生社團')} · {state.email}</div></div></div>
        <KV k={t('Events published', '已發布活動')} v={myListings(state).length} /><KV k={t('Pickup rate', '領取率')} v={pickupRate(myListings(state))} /></Card>
      <Card><div className="h3">{t('Add a teammate', '新增社團幹部')}</div>
        <label className="field">{t('Their NCCU email (they must log in once first)', '對方的政大信箱（需先登入過一次）')}<input type="email" value={email} onChange={e => setEmail(e.target.value)} /></label>
        {state.flash === 'member' && <Banner icon="check" title={t('Teammate added', '已新增幹部')} />}
        <Btn small kind="secondary" disabled={!email.trim()} onClick={add}>{t('Add', '新增')}</Btn></Card>
      <Card><Row icon="bell" title={t('Notifications', '通知')} sub={t('Choose what we tell you about', '選擇要接收的通知')} onClick={() => nav('orgNotifications')} />
        <Row icon="users" title={t('Student mode', '學生模式')} sub={t('Browse and book meals', '瀏覽並預約餐點')} onClick={() => { dispatch({ type: 'role', role: 'student' }); reset('home'); }} /></Card>
      <button className="btn link red" onClick={async () => { const result = await dispatch({ type: 'logout' }); if (!result.error) reset('welcome'); }}>{t('Log out', '登出')}</button>
    </Screen>
  );
}

export function OrgNotifications() {
  const { state, dispatch, t } = useApp(); const n = state.notify; const tg = k => () => dispatch({ type: 'toggle', key: k });
  return (
    <Screen>
      <Header title={t('Notifications', '通知')} />
      <Card className="mint"><Row icon="bell" title={t('Pause all notifications', '暫停所有通知')} sub={t('Turn off anytime, turn back on anytime', '隨時可關閉，也隨時可重新開啟')} right={<Toggle on={n.pause} onChange={tg('pause')} />} /></Card>
      <Section>{t('Your listings', '你的活動')}</Section>
      <Card><Row icon="clock" title={t('New reservations', '新預約')} sub={t('When a student books or cancels', '學生預約或取消時')} right={<Toggle on={n.orgNew} onChange={tg('orgNew')} />} />
        <Row icon="hourglass" title={t('Pickup window reminders', '取餐時段提醒')} sub={t('15 min before pickup opens and closes', '開放取餐與截止前 15 分鐘')} right={<Toggle on={n.orgWindow} onChange={tg('orgWindow')} />} /></Card>
      <Section>{t('Uncollected meals', '未領取餐點')}</Section>
      <Card><Row icon="food" title={t('Uncollected at deadline', '截止時仍未領取')} sub={t('Meals still waiting when pickup closes', '取餐截止後還沒被領走的份數')} right={<Toggle on={n.orgUncollected} onChange={tg('orgUncollected')} />} /></Card>
      <Section>{t('Impact', '影響力')}</Section>
      <Card><Row icon="leaf" title={t('Event summary', '活動結束摘要')} sub={t('Pickup rate and CO₂e after each event', '每場活動的領取率與 CO₂e')} right={<Toggle on={n.orgSummary} onChange={tg('orgSummary')} />} /></Card>
      <NotificationList />
    </Screen>
  );
}
