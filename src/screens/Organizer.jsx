import { useEffect, useRef, useState } from 'react';
import { useApp, counts } from '../store.jsx';
import { BUILDINGS, PHOTOS, blankListing, tpe, ymd } from '../data.js';
import { supabase } from '../supabase.js';
import { NotificationList } from './StudentMore.jsx';
import { Screen, Header, Btn, Card, Pill, Icon, Food, Globe, OrgTabs, StatusBar, Row, Banner, Toggle, Segmented, Section, Stat, KV } from '../ui.jsx';

const myListings = state => (state.org ? state.order.map(id => state.listings[id]).filter(l => l.owner === state.org.id) : []);
const initials = name => (name || '').split(/\s+/).filter(w => /^[A-Z]/.test(w) && !/^(NCCU|Club|Society)$/.test(w)).map(w => w[0]).join('').slice(0, 2) || (name || '?').slice(0, 2);
const dateText = (d, t) => (d ? t(new Date(d + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }), d.replaceAll('-', '/')) : '—');
const pickupRate = ls => { const c = ls.reduce((a, l) => a + l.collectedCount, 0); const m = ls.filter(l => l.ended || l.closed).reduce((a, l) => a + l.reservations.filter(r => r.status === 'expired').length, 0); return c + m ? Math.round((c / (c + m)) * 100) + '%' : '—'; };
const fill = o => ({ en: (o.en || '').trim() || (o.zh || '').trim(), zh: (o.zh || '').trim() || (o.en || '').trim() });
const toPayload = v => { const e = fill(v.event), m = fill(v.meal), a = fill(v.allergens), st = fill(v.storage);
  return { event_en: e.en, event_zh: e.zh, meal_en: m.en, meal_zh: m.zh, allergens_en: a.en, allergens_zh: a.zh, storage_en: st.en, storage_zh: st.zh,
    building: v.building, total: v.total, book_by: tpe(v.date, v.bookBy).toISOString(), img: v.img, veg: v.veg }; };
const formError = (v, t) => (!fill(v.event).en ? t('Enter an event name.', '請填寫活動名稱。') : !fill(v.meal).en ? t('Enter the meal.', '請填寫餐點。')
  : !(tpe(v.date, v.bookBy) > new Date()) ? t('Booking must close in the future.', '預約截止時間必須晚於現在。') : null);

export function Eligibility() {
  const { reset, t, L, dispatch, back, state } = useApp();
  const o = state.org;
  const [f, setF] = useState({ name_zh: '', name_en: '', faculty_name: '', faculty_email: '' });
  const set = (k, v) => setF(x => ({ ...x, [k]: v }));
  const mine = myListings(state);
  const steps = o ? [
    ['check', t('Organizer info submitted', '已提交主辦資訊'), `${L({ en: o.name_en, zh: o.name_zh })} · ${dateText(ymd(o.created_at), t)}`, null],
    ['users', t('Faculty co-organizer review', '指導老師審核'), `${o.faculty_name} · ${o.faculty_email}`, o.status === 'approved' ? t('Approved', '已核准') : o.status === 'revoked' ? t('Revoked', '已撤銷') : t('Pending', '審核中')],
    ['shield', t('Publishing access granted', '已取得發布資格'), state.orgActive ? t(`Valid until ${dateText(o.valid_until, t)}`, `有效至 ${dateText(o.valid_until, t)}`) : t('After approval', '核准後開通'), state.orgActive ? t('Active', '使用中') : null],
  ] : [];
  return (
    <div className="screen">
      <div style={{ background: 'var(--p)', color: '#fff', borderRadius: '0 0 28px 28px', padding: '0 20px 22px' }}>
        <div style={{ margin: '0 -20px' }}><StatusBar dark /></div>
        <div className="between" style={{ marginTop: 4 }}><button className="icon-btn" style={{ background: 'rgba(255,255,255,.15)', border: 0, color: '#fff' }} onClick={back}><Icon n="back" s={20} /></button><button className="chip" style={{ background: 'rgba(255,255,255,.15)', border: 0, color: '#fff' }} onClick={() => dispatch({ type: 'lang' })}>{t('中文 / EN', 'EN / 中文')}</button></div>
        <div style={{ fontSize: 28, fontWeight: 700, marginTop: 14 }}>{t('Publisher eligibility', '發布資格')}</div>
        <div style={{ opacity: .85, marginTop: 4 }}>{t('Organizers need faculty co-organizer approval before posting leftover food.', '主辦方須經指導老師核准，才能發布剩餘食物。')}</div>
      </div>
      <div className="scroll" style={{ paddingTop: 16 }}>
        {!o ? <>
          <div className="h3">{t('Apply for publishing access', '申請發布資格')}</div>
          <Card>
            <label className="field">{t('Organization name (Chinese)', '單位名稱（中文）')}<input value={f.name_zh} onChange={e => set('name_zh', e.target.value)} placeholder="政大辯論社" /></label>
            <label className="field">{t('Organization name (English)', '單位名稱（英文）')}<input value={f.name_en} onChange={e => set('name_en', e.target.value)} placeholder="NCCU Debate Club" /></label>
            <label className="field">{t('Faculty co-organizer', '指導老師')}<input value={f.faculty_name} onChange={e => set('faculty_name', e.target.value)} /></label>
            <label className="field">{t('Faculty email', '指導老師信箱')}<input type="email" value={f.faculty_email} onChange={e => set('faculty_email', e.target.value)} placeholder="…@nccu.edu.tw" /></label>
          </Card>
          <div className="muted small">ⓘ {t('The re:meal team checks with your faculty co-organizer, then turns on publishing access.', 're:meal 管理員向指導老師確認後，就會開通發布資格。')}</div>
        </> : <>
          <Card>{steps.map(([ic, a, b, pill]) => <Row key={a} icon={ic} title={a} sub={b} right={pill ? <Pill tone={o.status === 'approved' ? 'mint' : 'acc'}>{pill}</Pill> : null} />)}</Card>
          <div className="h3">{t('Your publisher profile', '你的主辦方資料')}</div>
          <Card><div className="rowflex"><div style={{ width: 52, height: 52, borderRadius: 14, background: 'var(--mint)', color: 'var(--p)', display: 'grid', placeItems: 'center', fontWeight: 700 }}>{initials(o.name_en)}</div><div><b>{L({ en: o.name_en, zh: o.name_zh })}</b><div className="muted small">{t('Student organization', '學生社團')}</div></div></div>
            <KV k={t('Faculty co-organizer', '指導老師')} v={o.faculty_name} /><KV k={t('Events published', '已發布活動')} v={mine.length} /><KV k={t('Pickup rate', '領取率')} v={pickupRate(mine)} /></Card>
          <div className="muted small">ⓘ {t('Faculty can revoke access at any time.', '指導老師可隨時撤銷資格。')}</div>
        </>}
      </div>
      <div className="bottom-bar">
        {!o ? <Btn disabled={!f.name_zh.trim() || !f.faculty_name.trim() || !f.faculty_email.trim()} onClick={() => dispatch({ type: 'applyOrg', data: f })}>{t('Submit application', '送出申請')}</Btn>
          : state.orgActive ? <Btn onClick={() => { dispatch({ type: 'role', role: 'organizer' }); reset('listings'); }}>{t('Go to My listings', '前往我的活動')}</Btn>
          : <Btn kind="secondary" onClick={() => reset('home')}>{t('Browse meals while you wait', '先去看看餐點')}</Btn>}
      </div>
    </div>
  );
}

function ListingCard({ l }) {
  const { nav, t, L } = useApp(); const c = counts(l);
  return (
    <Card>
      <div className="chips"><Pill icon="check">{t('Published', '已發布')}</Pill>{l.isNew && <Pill tone="acc">{t('New', '新')}</Pill>}{l.ended && <Pill tone="gray">{t('Ended', '已結束')}</Pill>}{!l.ended && l.closed && <Pill tone="gray">{t('Booking closed', '已截止預約')}</Pill>}</div>
      <div className="rowflex"><Food k={l.img} h={56} r={12} style={{ width: 56 }} /><div><b>{L(l.event)}</b><div className="muted small">{L(l.meal)} · {t(`Booking closes ${l.bookBy}`, `${l.bookBy} 截止預約`)}</div></div></div>
      <div className="stats"><Stat label={t('Available', '可預約')} value={c.available} /><Stat tone="acc" label={t('Reserved', '已預約')} value={c.reserved} /><Stat tone="blue" label={t('Collected', '已領取')} value={c.collected} /></div>
      <Btn onClick={() => nav('manage', { id: l.id })}>{t('Manage listing', '管理活動')}</Btn>
    </Card>
  );
}

export function Listings() {
  const { state, nav, t, L, dispatch } = useApp(); const mine = myListings(state); const o = state.org || {};
  const active = mine.filter(l => !l.ended), past = mine.filter(l => l.ended);
  return (
    <Screen tabs={<OrgTabs active="listings" />}>
      <div className="between"><div className="big-title">{t('My listings', '我的活動')}</div><div className="rowflex"><Globe />{state.orgActive && <Btn small kind="soft" icon="plus" onClick={() => nav('newListing')}>{t('New listing', '新增活動')}</Btn>}</div></div>
      {state.flash === 'published' && <Banner icon="check" title={t('Listing published', '活動已發布')}><span onClick={() => dispatch({ type: 'flash', msg: null })}>{t('Students can now see it on Home and the map.', '學生現在可以在首頁和地圖上看到。')}</span></Banner>}
      {state.orgActive ? <Banner icon="shield" title={t(`${o.name_en} · Publishing access active`, `${o.name_zh} · 發布資格有效`)}>{t(`Faculty co-organizer: ${o.faculty_name} · Valid until ${dateText(o.valid_until, t)}`, `指導老師：${o.faculty_name} · 有效至 ${dateText(o.valid_until, t)}`)}</Banner>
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
      <label className="field">{t('Building', '大樓')}<select value={v.building} onChange={e => set({ ...v, building: e.target.value })}>{Object.entries(BUILDINGS).map(([k, b]) => <option key={k} value={k}>{L(b.short)}</option>)}</select></label>
      <div className="rowflex"><label className="field" style={{ flex: 1 }}>{t('Date', '日期')}<input type="date" value={v.date} onChange={e => set({ ...v, date: e.target.value })} /></label>
        <label className="field" style={{ flex: 1 }}>{t('Booking closes', '預約截止')}<input type="time" value={v.bookBy} onChange={e => set({ ...v, bookBy: e.target.value })} /></label></div></Card>
    <Card><div className="h3">{t('Meals', '餐點')}</div>
      <label className="field">{t('Meal', '餐點')}<input value={tx('meal')} onChange={e => setTx('meal', e.target.value)} /></label>
      <label className="field">{t('Portions', '份數')}<input type="number" min="1" value={v.total} onChange={e => set({ ...v, total: Math.max(1, +e.target.value || 1) })} /></label>
      <label className="field">{t('Allergens', '過敏原')}<input value={tx('allergens')} onChange={e => setTx('allergens', e.target.value)} placeholder={t('e.g. Egg · Milk', '例：蛋 · 牛奶')} /></label>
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
  const { reset, back, t, L, dispatch, state } = useApp(); const v = params.v; const b = BUILDINGS[v.building]; const [busy, setBusy] = useState(false);
  const p = toPayload(v);
  const publish = async () => { setBusy(true); const r = await dispatch({ type: 'publish', data: { ...p, org_id: state.org.id } }); setBusy(false); if (!r.error) reset('listings'); };
  return (
    <Screen bottom={<><Btn disabled={busy} onClick={publish}>{busy ? t('Publishing…', '發布中…') : t('Publish listing', '發布活動')}</Btn><button className="btn link" onClick={back}>{t('Edit details', '修改內容')}</button></>}>
      <Header title={t('Preview listing', '預覽活動')} />
      <Banner tone="acc" icon="info" title={t('This is how students will see your listing.', '學生會看到這樣的活動頁。')} />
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
      <Card><div className="rowflex"><Food k={l.img} h={56} r={12} style={{ width: 56 }} /><div><Pill icon="check">{t('Published', '已發布')}</Pill><b style={{ display: 'block', marginTop: 4 }}>{L(l.event)}</b><div className="muted small">{L(BUILDINGS[l.building].short)} · {t(`closes ${l.bookBy}`, `${l.bookBy} 截止`)}</div></div></div></Card>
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
        ? <Banner tone="red" icon="alert" title={t('End this listing? Students can no longer book or join the waitlist.', '確定結束活動？學生將無法再預約或候補。')}><div className="rowflex" style={{ marginTop: 8 }}><Btn small kind="secondary" onClick={() => setConfirmEnd(false)}>{t('Keep open', '先不要')}</Btn><Btn small kind="danger" onClick={() => { setConfirmEnd(false); dispatch({ type: 'endListing', id: l.id }); }}>{t('End listing', '結束活動')}</Btn></div></Banner>
        : <button className="btn link red" onClick={() => setConfirmEnd(true)}>{t('End listing', '結束活動')}</button>)}
    </Screen>
  );
}

export function EditListing({ params }) {
  const { state, back, t, dispatch } = useApp(); const l = state.listings[params.id]; const c = counts(l);
  const [v, setV] = useState({ event: l.event, meal: l.meal, allergens: l.allergens, storage: l.storage, building: l.building, date: l.date, bookBy: l.bookBy, total: l.total, img: l.img, veg: l.veg });
  const min = c.reserved + c.collected + c.offered;
  const save = async () => { if (v.total < min) return dispatch({ type: 'error', msg: t(`Portions can't go below ${min}.`, `份數不能少於 ${min}。`) });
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

export function Scan({ params = {} }) {
  const { state, nav, t, L, dispatch } = useApp();
  const mine = myListings(state).filter(l => !l.ended);
  const [id, setId] = useState(params.id || (mine[0] && mine[0].id));
  const [code, setCode] = useState(''); const busy = useRef(false);
  const l = state.listings[id];
  if (!l) return <Screen tabs={<OrgTabs active="scan" />}><div className="big-title">{t('Scan pickup code', '掃描取餐碼')}</div><Card><div className="muted">{t('No active listing to scan for.', '沒有進行中的活動。')}</div></Card></Screen>;
  const c = counts(l);
  const handle = async (raw, method) => {
    if (busy.current || !raw.trim()) return; busy.current = true;
    const before = counts(l);
    const r = await dispatch({ type: 'checkIn', listingId: id, code: raw, method });
    busy.current = false;
    if (r.error) return;
    nav('scanResult', { ...r.data, id, before, code: raw });
  };
  return (
    <Screen tabs={<OrgTabs active="scan" />}>
      <div className="between"><div className="big-title">{t('Scan pickup code', '掃描取餐碼')}</div><Globe /></div>
      {mine.length > 1 ? <select className="search" value={id} onChange={e => setId(e.target.value)}>{mine.map(x => <option key={x.id} value={x.id}>{L(x.event)}</option>)}</select>
        : <div className="muted">{L(l.event)} · {t(`${c.reserved} awaiting pickup`, `${c.reserved} 人待取餐`)}</div>}
      <div className="viewfinder" aria-label="Scan">
        <Camera onCode={text => handle(text, 'scan')} />
        <div className="overlay" style={{ position: 'relative', width: 180, height: 180 }}>{['tl', 'tr', 'bl', 'br'].map(k => <span key={k} style={{ position: 'absolute', width: 36, height: 36, border: '4px solid #fff', borderRadius: 6, [k[0] === 't' ? 'top' : 'bottom']: 0, [k[1] === 'l' ? 'left' : 'right']: 0, [k[0] === 't' ? 'borderBottom' : 'borderTop']: 0, [k[1] === 'l' ? 'borderRight' : 'borderLeft']: 0 }} />)}<div className="scanline" /></div>
        <div className="overlay" style={{ position: 'absolute', bottom: 16 }}>{c.reserved ? t('Point the camera at the student’s QR code', '將鏡頭對準學生的 QR code') : t('Everyone has collected their meal', '所有人都已領取')}</div>
      </div>
      <Card><div className="h3">{t('Can’t scan? Enter the backup code', '無法掃描？輸入備用取餐碼')}</div>
        <label className="field">{t('Backup pickup code (or last 4 digits)', '備用取餐碼（或末 4 碼）')}<input value={code} onChange={e => setCode(e.target.value)} placeholder="RM-2611-0472" /></label>
        <Btn disabled={!code.trim()} onClick={() => handle(code, 'code')}>{t('Confirm pickup', '確認取餐')}</Btn></Card>
      <Btn kind="secondary" icon="list" onClick={() => nav('listMode', { id })}>{t('List mode', '名單模式')}</Btn>
    </Screen>
  );
}

export function ScanResult({ params }) {
  const { state, nav, back, t, L } = useApp(); const l = state.listings[params.id];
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
        {other && <><KV k={t('This code belongs to', '此取餐碼屬於')} v={L({ en: other.event_en, zh: other.event_zh })} strong="red" /><KV k={t('Pickup location', '取餐地點')} v={BUILDINGS[other.building] ? L(BUILDINGS[other.building].short) : other.building} /><KV k={t('Current event', '目前場次')} v={L(l.event)} /></>}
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
        <KV k={t('Faculty co-organizer', '指導老師')} v={o.faculty_name || '—'} /><KV k={t('Publishing access', '發布資格')} v={state.orgActive ? t(`Valid until ${dateText(o.valid_until, t)}`, `有效至 ${dateText(o.valid_until, t)}`) : t('Not active', '未生效')} /><KV k={t('Pickup rate', '領取率')} v={pickupRate(myListings(state))} /></Card>
      <Banner tone="acc" icon="info" title={t('Faculty can revoke publishing access at any time.', '指導老師可隨時撤銷發布資格。')} />
      <Card><div className="h3">{t('Add a teammate', '新增社團幹部')}</div>
        <label className="field">{t('Their NCCU email (they must log in once first)', '對方的政大信箱（需先登入過一次）')}<input type="email" value={email} onChange={e => setEmail(e.target.value)} /></label>
        {state.flash === 'member' && <Banner icon="check" title={t('Teammate added', '已新增幹部')} />}
        <Btn small kind="secondary" disabled={!email.trim()} onClick={add}>{t('Add', '新增')}</Btn></Card>
      <Card><Row icon="bell" title={t('Notifications', '通知')} sub={t('Choose what we tell you about', '選擇要接收的通知')} onClick={() => nav('orgNotifications')} />
        <Row icon="users" title={t('Student mode', '學生模式')} sub={t('Browse and book meals', '瀏覽並預約餐點')} onClick={() => { dispatch({ type: 'role', role: 'student' }); reset('home'); }} /></Card>
      <button className="btn link red" onClick={async () => { await dispatch({ type: 'logout' }); reset('welcome'); }}>{t('Log out', '登出')}</button>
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
