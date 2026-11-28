import { useState } from 'react';
import { useApp, counts, nowHM, addMin } from '../store.jsx';
import { BUILDINGS, NEW_LISTING } from '../data.js';
import { Screen, Header, Btn, Card, Pill, Icon, Food, Globe, OrgTabs, StatusBar, Row, Banner, Toggle, Segmented, Section, Stat, KV } from '../ui.jsx';

const MINE = 'debate';
const myListings = state => state.order.map(id => state.listings[id]).filter(l => l.owner === MINE);

export function Eligibility() {
  const { reset, t, dispatch, back } = useApp();
  const steps = [['check', t('Organizer info submitted', '已提交主辦資訊'), t('NCCU Debate Club · Nov 10', '政大辯論社 · 11/10'), null], ['users', t('Faculty co-organizer review', '指導老師審核'), t('Prof. Chen · Dept. of MIS', '陳老師 · 資管系'), t('Approved', '已核准')], ['shield', t('Publishing access granted', '已取得發布資格'), t('Valid until Jan 31, 2027', '有效至 2027/1/31'), t('Active', '使用中')]];
  return (
    <div className="screen">
      <div style={{ background: 'var(--p)', color: '#fff', borderRadius: '0 0 28px 28px', padding: '0 20px 22px' }}>
        <div style={{ margin: '0 -20px' }}><StatusBar dark /></div>
        <div className="between" style={{ marginTop: 4 }}><button className="icon-btn" style={{ background: 'rgba(255,255,255,.15)', border: 0, color: '#fff' }} onClick={back}><Icon n="back" s={20} /></button><button className="chip" style={{ background: 'rgba(255,255,255,.15)', border: 0, color: '#fff' }} onClick={() => dispatch({ type: 'lang' })}>{t('中文 / EN', 'EN / 中文')}</button></div>
        <div style={{ fontSize: 28, fontWeight: 700, marginTop: 14 }}>{t('Publisher eligibility', '發布資格')}</div>
        <div style={{ opacity: .85, marginTop: 4 }}>{t('Organizers need faculty co-organizer approval before posting leftover food.', '主辦方須經指導老師核准，才能發布剩餘食物。')}</div>
      </div>
      <div className="scroll" style={{ paddingTop: 16 }}>
        <Card>{steps.map(([ic, a, b, pill]) => <Row key={a} icon={ic} title={a} sub={b} right={pill ? <Pill>{pill}</Pill> : null} />)}</Card>
        <div className="h3">{t('Your publisher profile', '你的主辦方資料')}</div>
        <Card><div className="rowflex"><div style={{ width: 52, height: 52, borderRadius: 14, background: 'var(--mint)', color: 'var(--p)', display: 'grid', placeItems: 'center', fontWeight: 700 }}>DC</div><div><b>{t('NCCU Debate Club', '政大辯論社')}</b><div className="muted small">{t('Student organization', '學生社團')}</div></div></div>
          <KV k={t('Faculty co-organizer', '指導老師')} v={t('Prof. Chen', '陳老師')} /><KV k={t('Events published', '已發布活動')} v="4" /><KV k={t('Pickup rate', '領取率')} v="96%" /></Card>
        <div className="muted small">ⓘ {t('Faculty can revoke access at any time.', '指導老師可隨時撤銷資格。')}</div>
      </div>
      <div className="bottom-bar"><div className="rowflex"><Btn kind="secondary">{t('Invite faculty', '邀請老師')}</Btn><Btn onClick={() => { dispatch({ type: 'role', role: 'organizer' }); reset('listings'); }}>{t('Go to My listings', '前往我的活動')}</Btn></div></div>
    </div>
  );
}

function ListingCard({ l }) {
  const { nav, t, L } = useApp(); const c = counts(l);
  return (
    <Card>
      <div className="chips"><Pill icon="check">{t('Published', '已發布')}</Pill>{l.isNew && <Pill tone="acc">{t('New', '新')}</Pill>}{l.ended && <Pill tone="gray">{t('Ended', '已結束')}</Pill>}</div>
      <div className="rowflex"><Food k={l.img} h={56} r={12} style={{ width: 56 }} /><div><b>{L(l.event)}</b><div className="muted small">{L(l.meal)} · {t(`Booking closes ${l.bookBy}`, `${l.bookBy} 截止預約`)}</div></div></div>
      <div className="stats"><Stat label={t('Available', '可預約')} value={c.available} /><Stat tone="acc" label={t('Reserved', '已預約')} value={c.reserved} /><Stat tone="blue" label={t('Collected', '已領取')} value={c.collected} /></div>
      <Btn onClick={() => nav('manage', { id: l.id })}>{t('Manage listing', '管理活動')}</Btn>
    </Card>
  );
}

export function Listings() {
  const { state, nav, t, dispatch } = useApp(); const mine = myListings(state);
  const active = mine.filter(l => !l.ended), past = mine.filter(l => l.ended);
  return (
    <Screen tabs={<OrgTabs active="listings" />}>
      <div className="between"><div className="big-title">{t('My listings', '我的活動')}</div><div className="rowflex"><Globe /><Btn small kind="soft" icon="plus" onClick={() => nav('newListing')}>{t('New listing', '新增活動')}</Btn></div></div>
      {state.flash === 'published' && <Banner icon="check" title={t('Listing published', '活動已發布')}><span onClick={() => dispatch({ type: 'flash', msg: null })}>{t('Students can now see it on Home and the map.', '學生現在可以在首頁和地圖上看到。')}</span></Banner>}
      <Banner icon="shield" title={t('NCCU Debate Club · Publishing access active', '政大辯論社 · 發布資格有效')}>{t('Faculty co-organizer: Prof. Chen · Valid until Jan 31, 2027', '指導老師：陳老師 · 有效至 2027/1/31')}</Banner>
      <div className="h3">{t('Active', '進行中')}</div>
      {active.map(l => <ListingCard key={l.id} l={l} />)}
      {!active.length && <Card><div className="empty"><b>{t('No active listings', '目前沒有進行中的活動')}</b><Btn small kind="soft" icon="plus" onClick={() => nav('newListing')}>{t('New listing', '新增活動')}</Btn></div></Card>}
      <div className="h3">{t('Past', '已結束')}</div>
      {past.map(l => <ListingCard key={l.id} l={l} />)}
      <Card><Row icon="list" title={t('3 earlier events', '3 場過去的活動')} sub={t('Pickup rate 96%', '領取率 96%')} /></Card>
    </Screen>
  );
}

function ListingForm({ v, set }) {
  const { t, L, lang } = useApp();
  const tx = k => v[k][lang];
  const setTx = (k, val) => set({ ...v, [k]: { ...v[k], [lang]: val } });
  return <>
    <Card><div className="h3">{t('Event', '活動')}</div>
      <label className="field">{t('Event name', '活動名稱')}<input value={tx('event')} onChange={e => setTx('event', e.target.value)} /></label>
      <label className="field">{t('Photo', '照片')}<div className="rowflex"><Food k={v.img} h={64} r={12} style={{ width: 64 }} /><Btn small kind="secondary" icon="camera">{t('Change photo', '更換照片')}</Btn></div></label></Card>
    <Card><div className="h3">{t('Pickup', '取餐')}</div>
      <label className="field">{t('Building', '大樓')}<select value={v.building} onChange={e => set({ ...v, building: e.target.value })}>{Object.entries(BUILDINGS).map(([k, b]) => <option key={k} value={k}>{L(b.name)}</option>)}</select></label>
      <label className="field">{t('Booking closes', '預約截止')}<input type="time" value={v.bookBy} onChange={e => set({ ...v, bookBy: e.target.value })} /></label></Card>
    <Card><div className="h3">{t('Meals', '餐點')}</div>
      <label className="field">{t('Meal', '餐點')}<input value={tx('meal')} onChange={e => setTx('meal', e.target.value)} /></label>
      <label className="field">{t('Portions', '份數')}<input type="number" min="1" value={v.total} onChange={e => set({ ...v, total: Math.max(1, +e.target.value || 1) })} /></label>
      <label className="field">{t('Allergens', '過敏原')}<input value={tx('allergens')} onChange={e => setTx('allergens', e.target.value)} /></label>
      <label className="rowflex small"><Toggle on={v.veg} onChange={() => set({ ...v, veg: !v.veg })} />{t('Vegetarian', '素食')}</label></Card>
  </>;
}

export function NewListing() {
  const { nav, t } = useApp(); const [v, setV] = useState(NEW_LISTING);
  return (
    <Screen bottom={<Btn icon="search" onClick={() => nav('previewListing', { v })}>{t('Preview listing', '預覽活動')}</Btn>}>
      <Header title={t('New listing', '新增活動')} />
      <div className="chips"><Pill>1 {t('Details', '內容')}</Pill><Pill tone="gray">2 {t('Preview', '預覽')}</Pill><Pill tone="gray">3 {t('Publish', '發布')}</Pill></div>
      <ListingForm v={v} set={setV} />
    </Screen>
  );
}

export function PreviewListing({ params }) {
  const { reset, back, t, L, dispatch } = useApp(); const v = params.v; const b = BUILDINGS[v.building];
  return (
    <Screen bottom={<><Btn onClick={() => { dispatch({ type: 'publish', data: v }); reset('listings'); }}>{t('Publish listing', '發布活動')}</Btn><button className="btn link" onClick={back}>{t('Edit details', '修改內容')}</button></>}>
      <Header title={t('Preview listing', '預覽活動')} />
      <Banner tone="acc" icon="info" title={t('This is how students will see your listing.', '學生會看到這樣的活動頁。')} />
      <Food k={v.img} h={170} />
      <Card><div className="between"><div className="h2">{L(v.event)}</div><Pill>{t(`${v.total} left`, `剩 ${v.total} 份`)}</Pill></div><div className="muted">{t('NCCU Debate Club', '政大辯論社')}</div>
        <Row icon="pin" title={L(b.short)} /><Row icon="clock" title={t(`Book by ${v.bookBy} · pick up within 15 min`, `${v.bookBy} 前預約 · 15 分鐘內取餐`)} /></Card>
      <Card><div className="h3">{t('Meals', '餐點')}</div><div className="between"><b>{L(v.meal)}</b><Pill>{t(`${v.total} portions`, `${v.total} 份`)}</Pill></div><div className="muted small">{L(v.allergens)}</div></Card>
    </Screen>
  );
}

export function Manage({ params }) {
  const { state, nav, t, L, dispatch } = useApp(); const l = state.listings[params.id]; const c = counts(l);
  const [tab, setTab] = useState('awaiting');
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
      <Card>{rows.slice(0, 6).map(r => <Row key={r.id} icon="user" title={L(r.name)} sub={`${L(l.meal)} · ${tab === 'awaiting' ? t(`pick up by ${addMin(r.arrive, r.extended ? 20 : 15)}`, `${addMin(r.arrive, r.extended ? 20 : 15)} 前取餐`) : t(`collected ${r.time || ''}`, `${r.time || ''} 已領取`)}`} right={tab === 'awaiting' ? <Pill tone="acc">{r.extended ? '+5 min' : t('Pending', '待取餐')}</Pill> : <Pill icon="check">{t('Done', '完成')}</Pill>} />)}
        {!rows.length && <div className="muted" style={{ textAlign: 'center' }}>{t('Nobody here yet', '目前沒有資料')}</div>}
        {rows.length > 6 && <button className="btn link" onClick={() => nav('listMode', { id: l.id })}>{t(`See all ${rows.length}`, `查看全部 ${rows.length} 筆`)}</button>}</Card>
      <Btn kind="secondary" icon="list" onClick={() => nav('listMode', { id: l.id })}>{t('List mode', '名單模式')}</Btn>
      <Btn kind="secondary" icon="edit" onClick={() => nav('editListing', { id: l.id })}>{t('Edit listing', '編輯活動')}</Btn>
      {!l.ended && <button className="btn link red" onClick={() => dispatch({ type: 'endListing', id: l.id })}>{t('End listing', '結束活動')}</button>}
    </Screen>
  );
}

export function EditListing({ params }) {
  const { state, back, t, dispatch } = useApp(); const l = state.listings[params.id]; const c = counts(l);
  const [v, setV] = useState({ event: l.event, meal: l.meal, allergens: l.allergens, building: l.building, bookBy: l.bookBy, total: l.total, img: l.img, veg: l.veg });
  const min = c.reserved + c.collected;
  return (
    <Screen bottom={<Btn onClick={() => { dispatch({ type: 'editListing', id: l.id, data: { ...v, total: Math.max(min, v.total) } }); back(); }}>{t('Save changes', '儲存變更')}</Btn>}>
      <Header title={t('Edit listing', '編輯活動')} />
      <div className="chips"><Pill icon="check">{t('Published', '已發布')}</Pill><Pill tone="acc">{t(`${c.reserved} reserved`, `已預約 ${c.reserved} 份`)}</Pill></div>
      <ListingForm v={v} set={setV} />
      <div className="muted small">ⓘ {t(`Portions can't go below ${min} (already reserved or collected).`, `份數不能少於 ${min}（已預約或已領取）。`)}</div>
    </Screen>
  );
}

function findCode(state, listingId, raw) {
  const q = raw.trim().toUpperCase(); if (!q) return null;
  const match = r => r.code.toUpperCase() === q || r.code.endsWith(q.slice(-4)) && q.length >= 4;
  const here = state.listings[listingId].reservations.find(match);
  if (here) return { listingId, r: here };
  for (const id of state.order) { if (id === listingId) continue; const r = state.listings[id].reservations.find(match); if (r) return { listingId: id, r, other: true }; }
  return { none: true };
}

export function Scan({ params = {} }) {
  const { state, nav, t, L, dispatch } = useApp();
  const mine = myListings(state).filter(l => !l.ended);
  const [id, setId] = useState(params.id || (mine[0] && mine[0].id));
  const [code, setCode] = useState('');
  const l = state.listings[id];
  if (!l) return <Screen tabs={<OrgTabs active="scan" />}><div className="big-title">{t('Scan pickup code', '掃描取餐碼')}</div><Card><div className="muted">{t('No active listing to scan for.', '沒有進行中的活動。')}</div></Card></Screen>;
  const c = counts(l);
  const handle = found => {
    if (!found) return;
    if (found.none) return nav('scanResult', { kind: 'notFound', code, id });
    if (found.other) return nav('scanResult', { kind: 'wrongEvent', id, other: found.listingId, resId: found.r.id });
    if (found.r.status === 'collected') return nav('scanResult', { kind: 'already', id, resId: found.r.id });
    const before = counts(l);
    dispatch({ type: 'checkIn', listingId: id, resId: found.r.id, time: nowHM() });
    nav('scanResult', { kind: 'ok', id, resId: found.r.id, before });
  };
  const next = () => { const r = l.reservations.find(x => x.me && x.status === 'reserved') || l.reservations.find(x => x.status === 'reserved'); if (r) handle({ listingId: id, r }); };
  return (
    <Screen tabs={<OrgTabs active="scan" />}>
      <div className="between"><div className="big-title">{t('Scan pickup code', '掃描取餐碼')}</div><Globe /></div>
      {mine.length > 1 ? <select className="search" value={id} onChange={e => setId(e.target.value)}>{mine.map(x => <option key={x.id} value={x.id}>{L(x.event)}</option>)}</select>
        : <div className="muted">{L(l.event)} · {t(`${c.reserved} awaiting pickup`, `${c.reserved} 人待取餐`)}</div>}
      <div className="viewfinder" onClick={next} role="button" aria-label="Scan">
        <div style={{ position: 'relative', width: 180, height: 180 }}>{['tl', 'tr', 'bl', 'br'].map(k => <span key={k} style={{ position: 'absolute', width: 36, height: 36, border: '4px solid #fff', borderRadius: 6, [k[0] === 't' ? 'top' : 'bottom']: 0, [k[1] === 'l' ? 'left' : 'right']: 0, [k[0] === 't' ? 'borderBottom' : 'borderTop']: 0, [k[1] === 'l' ? 'borderRight' : 'borderLeft']: 0 }} />)}<div className="scanline" /></div>
        <div style={{ position: 'absolute', bottom: 16 }}>{c.reserved ? t('Point the camera at the student’s QR code', '將鏡頭對準學生的 QR code') : t('Everyone has collected their meal', '所有人都已領取')}</div>
      </div>
      <Card><div className="h3">{t('Can’t scan? Enter the backup code', '無法掃描？輸入備用取餐碼')}</div>
        <label className="field">{t('Backup pickup code', '備用取餐碼')}<input value={code} onChange={e => setCode(e.target.value)} placeholder="RM-2611-0472" /></label>
        <Btn disabled={!code.trim()} onClick={() => handle(findCode(state, id, code))}>{t('Confirm pickup', '確認取餐')}</Btn></Card>
      <Btn kind="secondary" icon="list" onClick={() => nav('listMode', { id })}>{t('List mode', '名單模式')}</Btn>
    </Screen>
  );
}

export function ScanResult({ params }) {
  const { state, nav, back, t, L } = useApp(); const l = state.listings[params.id];
  const r = params.resId && (state.listings[params.other || params.id].reservations.find(x => x.id === params.resId));
  const after = counts(l); const before = params.before;
  if (params.kind === 'ok') return (
    <Screen bottom={<><Btn onClick={() => nav('manage', { id: l.id })}>{t('Back to listing', '回到活動')}</Btn><Btn kind="secondary" icon="scan" onClick={back}>{t('Scan next code', '掃描下一位')}</Btn></>}>
      <div className="empty" style={{ marginTop: 50 }}><div className="circle" style={{ width: 84, height: 84, background: 'var(--mint)' }}><Icon n="check" s={40} w={3} /></div>
        <div className="h2" style={{ fontSize: 26 }}>{t('Pickup confirmed', '已確認領取')}</div><div className="muted">{t('The student’s meal is marked as collected.', '這位同學的餐點已標記為已領取。')}</div></div>
      <Card><div className="rowflex"><Food k={l.img} h={48} r={10} style={{ width: 48 }} /><div><b>{L(r.name)} · {L(l.meal)} × 1</b><div className="muted small">{L(l.event)}</div></div></div>
        <div className="muted small">{t(`Reserved ${before.reserved} → ${after.reserved} · Collected ${before.collected} → ${after.collected}`, `已預約 ${before.reserved} → ${after.reserved} · 已領取 ${before.collected} → ${after.collected}`)}</div></Card>
    </Screen>
  );
  const E = {
    already: ['check', 'mint', t('This code was already collected', '此取餐碼已領取過'), t('Don’t hand out a second meal — this one was checked in earlier.', '請勿重複交餐，這份餐點稍早已完成核銷。')],
    wrongEvent: ['xcircle', 'red', t('Code is for a different event', '不是本場活動的取餐碼'), t('Ask them to check they’re at the right pickup point. Nothing was checked in.', '請對方確認是否走錯取餐地點；這次掃描不會核銷任何餐點。')],
    notFound: ['alert', 'acc', t('Code not found', '找不到這組取餐碼'), t('Check the code with the student and try again.', '請和同學確認號碼後再試一次。')],
  }[params.kind];
  const other = params.other && state.listings[params.other];
  return (
    <Screen bottom={<><Btn onClick={back}>{t('Keep scanning', '繼續掃描')}</Btn><Btn kind="secondary" icon="list" onClick={() => nav('listMode', { id: l.id })}>{t('View check-in records', '查看核銷紀錄')}</Btn></>}>
      <Header title={t('Scan result', '核銷結果')} />
      <div className="empty"><div className="circle" style={{ width: 72, height: 72, background: E[1] === 'red' ? 'var(--redL)' : E[1] === 'acc' ? 'var(--accL)' : 'var(--mint)', color: E[1] === 'red' ? 'var(--red)' : E[1] === 'acc' ? 'var(--accD)' : 'var(--p)' }}><Icon n={E[0]} s={32} /></div>
        <div className="h2">{E[2]}</div><div className="muted">{E[3]}</div></div>
      {r && <Card>
        {params.kind === 'already' && <KV k={t('First check-in', '首次核銷')} v={r.time || '—'} strong="red" />}
        {other && <><KV k={t('This code belongs to', '此取餐碼屬於')} v={L(other.event)} strong="red" /><KV k={t('Pickup location', '取餐地點')} v={L(BUILDINGS[other.building].short)} /><KV k={t('Current event', '目前場次')} v={L(l.event)} /></>}
        <KV k={t('Booked by', '預約人')} v={L(r.name)} /><KV k={t('Pickup code', '取餐碼')} v={r.code} /></Card>}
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
        right={tab === 'awaiting' ? <Btn small onClick={() => dispatch({ type: 'checkIn', listingId: l.id, resId: r.id, time: nowHM() })}>{t('Check in', '核銷')}</Btn> : <Pill icon="check">{r.time || t('Done', '完成')}</Pill>} />)}
        {!rows.length && <div className="muted" style={{ textAlign: 'center' }}>{t('Nobody here', '沒有資料')}</div>}</Card>
      <div className="muted small">ⓘ {t('Manual check-ins record who did it and when.', '手動核銷會記錄操作人員與時間。')}</div>
    </Screen>
  );
}

export function OrgProfile() {
  const { nav, reset, t, dispatch } = useApp();
  return (
    <Screen tabs={<OrgTabs active="orgProfile" />}>
      <div className="between"><div className="big-title">{t('Profile', '我的')}</div><Globe /></div>
      <Card><div className="rowflex"><div style={{ width: 52, height: 52, borderRadius: 14, background: 'var(--p)', color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 700 }}>DC</div><div><b>{t('NCCU Debate Club', '政大辯論社')}</b><div className="muted small">{t('Student organization', '學生社團')}</div></div></div>
        <KV k={t('Faculty co-organizer', '指導老師')} v={t('Prof. Chen', '陳老師')} /><KV k={t('Publishing access', '發布資格')} v={t('Valid until Jan 31, 2027', '有效至 2027/1/31')} /><KV k={t('Pickup rate', '領取率')} v="96%" /></Card>
      <Banner tone="acc" icon="info" title={t('Faculty can revoke publishing access at any time.', '指導老師可隨時撤銷發布資格。')} />
      <Card><Row icon="bell" title={t('Notifications', '通知')} sub={t('Choose what we tell you about', '選擇要接收的通知')} onClick={() => nav('orgNotifications')} />
        <Row icon="users" title={t('Student mode', '學生模式')} sub={t('Browse and book meals', '瀏覽並預約餐點')} onClick={() => { dispatch({ type: 'role', role: 'student', verified: true }); reset('home'); }} /></Card>
      <button className="btn link red" onClick={() => { dispatch({ type: 'logout' }); reset('welcome'); }}>{t('Log out', '登出')}</button>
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
    </Screen>
  );
}
