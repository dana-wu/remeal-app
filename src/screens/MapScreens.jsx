import { useState } from 'react';
import { useApp, counts } from '../store.jsx';
import { place, placeKey, MAP_CENTER } from '../data.js';
import PanMap from '../PanMap.jsx';
import { Screen, Header, Btn, Card, Pill, Icon, Food, Globe, StudentTabs, Sheet, Segmented, Banner, Toggle, Row } from '../ui.jsx';


// Open listings grouped by where they are on the map: { key: { b: place, list } }. Listings without a pin are left out.
function useListingsByPlace(filters) {
  const { state } = useApp();
  const by = {};
  for (const id of state.order) {
    const l = state.listings[id]; if (l.ended || l.closed) continue; // booking closed = off the map, like Home
    if (filters.veg && !l.veg) continue;
    if (filters.available && counts(l).available === 0) continue;
    const b = place(l.building, l.pin); if (b.custom) continue;
    const k = placeKey(l.building, l.pin);
    (by[k] = by[k] || { b, list: [] }).list.push(l);
  }
  return by;
}

export function MapScreen() {
  const { nav, t, L } = useApp();
  const [campus, setCampus] = useState('downhill');
  const [sel, setSel] = useState(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filters, setFilters] = useState({ veg: false, available: false });
  const by = useListingsByPlace(filters);
  const pins = Object.entries(by).filter(([, g]) => g.b.campus === campus);
  const nFilters = (filters.veg ? 1 : 0) + (filters.available ? 1 : 0);
  return (
    <Screen tabs={<StudentTabs active="map" />}>
      <div className="between"><div className="big-title">{t('Map', '地圖')}</div><Globe /></div>
      <div className="search"><Icon n="search" s={18} /><span>{t('Search buildings', '搜尋大樓')}</span></div>
      <div className="between"><Segmented value={campus} onChange={v => { setCampus(v); setSel(null); }} items={[['downhill', t('Downhill', '山下')], ['uphill', t('Uphill', '山上')]]} />
        <button className={'chip' + (nFilters ? ' on' : '')} onClick={() => setFiltersOpen(true)}><Icon n="filter" s={14} />{t('Filters', '篩選')}{nFilters ? ` · ${nFilters}` : ''}</button></div>
      <PanMap key={campus} src={`./img/map-${campus}.jpg`} alt={t('NCCU campus map', '政大校園地圖')} height={470} zoom={0.6} center={MAP_CENTER[campus]}
        pins={pins.map(([k, { b, list }]) => ({ key: k, x: b.x, y: b.y, label: L(b.pin), count: list.length, focus: sel === k, onClick: () => setSel(k) }))} />
      <div className="muted small">{t('Drag to explore · pinch or scroll to zoom', '拖曳查看其他區域 · 雙指或滾輪縮放')}</div>
      {!pins.length && <Banner tone="acc" icon="info" title={campus === 'uphill' ? t('No meals uphill right now', '山上目前沒有餐點') : t('No meals match your filters', '沒有符合篩選的餐點')} />}
      <div className="muted small">ⓘ {t('Map: NCCU official campus map', '地圖來源：政大官方校園地圖')}</div>
      {sel && by[sel] && <Sheet onClose={() => setSel(null)}>
        <div className="between"><div><div className="h2">{L(by[sel].b.name)}</div><div className="muted small">{t(campus === 'downhill' ? 'Downhill' : 'Uphill', campus === 'downhill' ? '山下' : '山上')} · {t(`${by[sel].list.length} listing${by[sel].list.length > 1 ? 's' : ''}`, `${by[sel].list.length} 個活動`)}</div></div><button className="icon-btn" onClick={() => setSel(null)}><Icon n="x" s={16} /></button></div>
        {by[sel].list.map(l => { const c = counts(l); return (
          <Card key={l.id} onClick={() => { setSel(null); nav('meal', { id: l.id }); }}><div className="rowflex"><Food k={l.img} h={48} r={10} style={{ width: 48 }} /><div className="grow"><b>{L(l.meal)}</b><div className="muted small">{L(l.event)}</div>
            <div className="muted small rowflex" style={{ gap: 4 }}><Icon n="pin" s={12} />{L(place(l.building, l.pin).short)}</div>
            {c.available ? <span className="small" style={{ color: 'var(--p)' }}>{t(`${c.available} left`, `剩 ${c.available} 份`)}</span> : <span className="small" style={{ color: 'var(--red)' }}>{t(`Full · ${l.waitlist} waiting`, `已額滿 · ${l.waitlist} 人候補`)}</span>}</div><Icon n="right" s={18} c="#8A9B97" /></div></Card>); })}
        <Btn onClick={() => { const b = sel; setSel(null); nav('buildingList', { b, ...filters }); }}>{t('View all meals', '查看全部餐點')}</Btn>
      </Sheet>}
      {filtersOpen && <Sheet onClose={() => setFiltersOpen(false)}>
        <div className="between"><div className="h2">{t('Filters', '篩選')}</div><button className="icon-btn" onClick={() => setFiltersOpen(false)}><Icon n="x" s={16} /></button></div>
        <Card><Row icon="leaf" title={t('Vegetarian only', '只看素食')} right={<Toggle on={filters.veg} onChange={() => setFilters(f => ({ ...f, veg: !f.veg }))} />} />
          <Row icon="check" title={t('Available only', '只看還有名額')} sub={t('Hide full listings', '隱藏已額滿的活動')} right={<Toggle on={filters.available} onChange={() => setFilters(f => ({ ...f, available: !f.available }))} />} /></Card>
        <div className="rowflex"><Btn kind="secondary" onClick={() => setFilters({ veg: false, available: false })}>{t('Reset', '重設')}</Btn><Btn onClick={() => setFiltersOpen(false)}>{t('Show results', '顯示結果')}</Btn></div>
      </Sheet>}
    </Screen>
  );
}

export function BuildingList({ params }) {
  const { nav, t, L } = useApp();
  const g = useListingsByPlace({ veg: params.veg, available: params.available })[params.b];
  if (!g) return <Screen tabs={<StudentTabs active="map" />}><Header title={t('Map', '地圖')} /><Banner tone="acc" icon="info" title={t('No meals here right now', '這裡目前沒有餐點')} /></Screen>;
  const { b, list } = g;
  return (
    <Screen tabs={<StudentTabs active="map" />}>
      <Header title={L(b.name)} />
      <div className="chips"><Pill>{t(b.campus === 'downhill' ? 'Downhill' : 'Uphill', b.campus === 'downhill' ? '山下' : '山上')}</Pill><Pill tone="gray">{t(`${list.length} listing${list.length > 1 ? 's' : ''}`, `${list.length} 個活動`)}</Pill></div>
      {list.map(l => { const c = counts(l); return (
        <Card key={l.id}><div className="rowflex"><Food k={l.img} h={64} r={12} style={{ width: 64 }} /><div className="grow"><b>{L(l.event)}</b><div className="muted small">{L(l.org)}</div></div></div>
          <Row icon="food" title={L(l.meal)} sub={c.available ? t(`${c.available} left`, `剩 ${c.available} 份`) : t(`Full · ${l.waitlist} waiting`, `已額滿 · ${l.waitlist} 人候補`)} />
          <Row icon="clock" title={t(`Book by ${l.bookBy}`, `${l.bookBy} 前預約`)} />
          <Btn kind="secondary" onClick={() => nav('meal', { id: l.id })}>{t('View meals', '查看餐點')}</Btn></Card>); })}
    </Screen>
  );
}

export function PickupLocation({ params }) {
  const { state, back, t, L } = useApp(); const l = state.listings[params.id]; const b = place(l.building, l.pin);
  const mine = state.booking && state.booking.status === 'reserved' && state.booking.listingId === l.id ? state.booking : null;
  return (
    <Screen bottom={<Btn onClick={back}>{t('Back', '返回')}</Btn>}>
      <Header title={t('Pickup location', '取餐地點')} />
      {b.custom ? <Banner tone="acc" icon="info" title={t('This pickup place isn’t on the campus map.', '這個取餐地點沒有標在校園地圖上。')} />
        : <PanMap src={`./img/map-${b.campus}.jpg`} height={400} zoom={0.6} center={{ x: b.x, y: b.y - 60 }} pins={[{ key: 'b', x: b.x, y: b.y, label: L(b.name), icon: 'pin', focus: true }]} />}
      <Card><div className="muted small">{b.custom ? t('Pickup location', '取餐地點') : t('Pickup building', '取餐大樓')}</div><div className="h2">{L(b.name)}</div>
        {!b.custom && <Row icon="pin" title={L(b.short)} sub={t(b.campus === 'downhill' ? 'Downhill' : 'Uphill', b.campus === 'downhill' ? '山下' : '山上')} />}
        <Row icon="clock" title={mine ? t(`Pick up by ${mine.pickupBy}`, `${mine.pickupBy} 前取餐`) : t(`Book by ${l.bookBy}`, `${l.bookBy} 前預約`)} /></Card>
    </Screen>
  );
}
