import { useState } from 'react';
import { useApp, counts } from '../store.jsx';
import { BUILDINGS, detectBuildingFromText } from '../data.js';
import PanMap from '../PanMap.jsx';
import { Screen, Header, Btn, Card, Pill, Icon, Food, Globe, StudentTabs, Sheet, Segmented, Banner, Toggle, Row } from '../ui.jsx';

// 從活動名稱中提取主辦方自行輸入的詳細教室／樓層（例如「秋季辯論（綜院 270405）」→「綜院 270405」）
function extractCustomLocation(l, b, L) {
  const titleZh = l.event?.zh || '';
  const match = titleZh.match(/（(.+?)）/);
  if (match && match[1]) return match[1];
  return b ? L(b.short) : '';
}

function useListingsByBuilding(filters, searchText = '') {
  const { state, L } = useApp();
  const by = {};
  const q = searchText.trim().toLowerCase();

  for (const id of state.order) {
    const l = state.listings[id];
    if (!l || l.ended) continue;
    if (filters.veg && !l.veg) continue;
    if (filters.available && counts(l).available === 0) continue;

    const bKey = BUILDINGS[l.building] ? l.building : 'general';
    const b = BUILDINGS[bKey];

    // 支援關鍵字搜尋（大樓名稱、教室代碼如 270、活動或餐點名稱）
    if (q) {
      const searchable = `${L(b.name)} ${L(b.short)} ${L(l.event)} ${L(l.meal)} ${(b.keywords || []).join(' ')}`.toLowerCase();
      if (!searchable.includes(q)) continue;
    }

    (by[bKey] = by[bKey] || []).push(l);
  }
  return by;
}

export function MapScreen() {
  const { nav, t, L } = useApp();
  const [campus, setCampus] = useState('downhill');
  const [sel, setSel] = useState(null);
  const [query, setQuery] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filters, setFilters] = useState({ veg: false, available: false });

  const by = useListingsByBuilding(filters, query);

  // 僅當該棟大樓「確實有進行中的真實活動」時才投放出針頭，完全不顯示預設空建築針頭
  const pins = Object.entries(BUILDINGS).filter(([k, b]) => b.campus === campus && by[k] && by[k].length > 0);
  const nFilters = (filters.veg ? 1 : 0) + (filters.available ? 1 : 0);

  // 當使用者在搜尋框輸入山上大樓（如「大仁樓」或「200」），自動切換到山上地圖
  const handleSearch = val => {
    setQuery(val);
    setSel(null);
    if (val.trim()) {
      const detected = detectBuildingFromText(val);
      if (detected.matched && detected.building.campus !== campus) {
        setCampus(detected.building.campus);
      }
    }
  };

  return (
    <Screen tabs={<StudentTabs active="map" />}>
      <div className="between"><div className="big-title">{t('Map', '地圖')}</div><Globe /></div>

      {/* 升級為真正可打字搜尋的搜尋框 */}
      <div className="search">
        <Icon n="search" s={18} />
        <input
          value={query}
          onChange={e => handleSearch(e.target.value)}
          placeholder={t('Search building, room (e.g. 270) or meal', '搜尋大樓、教室代碼（如 270）或餐點')}
        />
        {query && (
          <button type="button" onClick={() => handleSearch('')} style={{ border: 0, background: 'transparent', color: '#8A9B97', cursor: 'pointer' }}>
            <Icon n="x" s={14} />
          </button>
        )}
      </div>

      <div className="between">
        <Segmented value={campus} onChange={v => { setCampus(v); setSel(null); }} items={[['downhill', t('Downhill', '山下')], ['uphill', t('Uphill', '山上')]]} />
        <button className={'chip' + (nFilters ? ' on' : '')} onClick={() => setFiltersOpen(true)}>
          <Icon n="filter" s={14} />{t('Filters', '篩選')}{nFilters ? ` · ${nFilters}` : ''}
        </button>
      </div>

      <PanMap
        key={campus}
        src={`./img/map-${campus}.jpg`}
        alt={t('NCCU campus map', '政大校園地圖')}
        height={470}
        zoom={0.6}
        center={campus === 'downhill' ? { x: 930, y: 1000 } : { x: 1300, y: 900 }}
        pins={pins.map(([k, b]) => {
          const totalAvail = by[k].reduce((sum, item) => sum + counts(item).available, 0);
          return {
            key: k,
            x: b.x,
            y: b.y,
            label: `${L(b.pin)} (${totalAvail})`,
            count: by[k].length,
            focus: sel === k,
            onClick: () => setSel(k)
          };
        })}
      />

      <div className="muted small">{t('Drag to explore · pinch or scroll to zoom', '拖曳查看其他區域 · 雙指或滾輪縮放')}</div>

      {!pins.length && (
        <Banner
          tone="acc"
          icon="info"
          title={
            query
              ? t('No meals match your search', '找不到符合搜尋條件的活動餐點')
              : (campus === 'uphill' ? t('No meals uphill right now', '山上目前沒有餐點') : t('No active meals on map right now', '目前地圖上尚無進行中的活動餐點'))
          }
        />
      )}

      <div className="muted small">ⓘ {t('Map: NCCU official campus map', '地圖來源：政大官方校園地圖')}</div>

      {sel && BUILDINGS[sel] && by[sel] && (
        <Sheet onClose={() => setSel(null)}>
          <div className="between">
            <div>
              <div className="h2">{L(BUILDINGS[sel].name)}</div>
              <div className="muted small">
                {t(campus === 'downhill' ? 'Downhill' : 'Uphill', campus === 'downhill' ? '山下' : '山上')} · {t(`${by[sel].length} listing${by[sel].length > 1 ? 's' : ''}`, `${by[sel].length} 個活動`)}
              </div>
            </div>
            <button className="icon-btn" onClick={() => setSel(null)}><Icon n="x" s={16} /></button>
          </div>
          {by[sel].map(l => {
            const c = counts(l);
            const customLoc = extractCustomLocation(l, BUILDINGS[sel], L);
            return (
              <Card key={l.id} onClick={() => { setSel(null); nav('meal', { id: l.id }); }}>
                <div className="rowflex">
                  <Food k={l.img} h={48} r={10} style={{ width: 48 }} />
                  <div className="grow">
                    <b>{L(l.meal)}</b>
                    <div className="muted small">{L(l.event)}</div>
                    <div className="muted small" style={{ color: 'var(--p)', fontWeight: 600 }}>📍 {customLoc}</div>
                    {c.available
                      ? <span className="small" style={{ color: 'var(--p)' }}>{t(`${c.available} left`, `剩 ${c.available} 份`)}</span>
                      : <span className="small" style={{ color: 'var(--red)' }}>{t(`Full · ${l.waitlist} waiting`, `已額滿 · ${l.waitlist} 人候補`)}</span>}
                  </div>
                  <Icon n="right" s={18} c="#8A9B97" />
                </div>
              </Card>
            );
          })}
          <Btn onClick={() => { const b = sel; setSel(null); nav('buildingList', { b, ...filters }); }}>{t('View all meals', '查看全部餐點')}</Btn>
        </Sheet>
      )}

      {filtersOpen && (
        <Sheet onClose={() => setFiltersOpen(false)}>
          <div className="between"><div className="h2">{t('Filters', '篩選')}</div><button className="icon-btn" onClick={() => setFiltersOpen(false)}><Icon n="x" s={16} /></button></div>
          <Card>
            <Row icon="leaf" title={t('Vegetarian only', '只看素食')} right={<Toggle on={filters.veg} onChange={() => setFilters(f => ({ ...f, veg: !f.veg }))} />} />
            <Row icon="check" title={t('Available only', '只看還有名額')} sub={t('Hide full listings', '隱藏已額滿的活動')} right={<Toggle on={filters.available} onChange={() => setFilters(f => ({ ...f, available: !f.available }))} />} />
          </Card>
          <div className="rowflex">
            <Btn kind="secondary" onClick={() => setFilters({ veg: false, available: false })}>{t('Reset', '重設')}</Btn>
            <Btn onClick={() => setFiltersOpen(false)}>{t('Show results', '顯示結果')}</Btn>
          </div>
        </Sheet>
      )}
    </Screen>
  );
}

export function BuildingList({ params }) {
  const { nav, t, L } = useApp();
  const b = BUILDINGS[params.b] || BUILDINGS.general;
  const by = useListingsByBuilding({ veg: params.veg, available: params.available });
  const list = by[params.b] || [];
  return (
    <Screen tabs={<StudentTabs active="map" />}>
      <Header title={L(b.name)} />
      <div className="chips">
        <Pill>{t(b.campus === 'downhill' ? 'Downhill' : 'Uphill', b.campus === 'downhill' ? '山下' : '山上')}</Pill>
        <Pill tone="gray">{t(`${list.length} listing${list.length > 1 ? 's' : ''}`, `${list.length} 個活動`)}</Pill>
      </div>
      {list.map(l => {
        const c = counts(l);
        const customLoc = extractCustomLocation(l, b, L);
        return (
          <Card key={l.id}>
            <div className="rowflex">
              <Food k={l.img} h={64} r={12} style={{ width: 64 }} />
              <div className="grow">
                <b>{L(l.event)}</b>
                <div className="muted small">{L(l.org)} · 📍 {customLoc}</div>
              </div>
            </div>
            <Row icon="food" title={L(l.meal)} sub={c.available ? t(`${c.available} left`, `剩 ${c.available} 份`) : t(`Full · ${l.waitlist} waiting`, `已額滿 · ${l.waitlist} 人候補`)} />
            <Row icon="clock" title={t(`Book by ${l.bookBy}`, `${l.bookBy} 前預約`)} />
            <Btn kind="secondary" onClick={() => nav('meal', { id: l.id })}>{t('View meals', '查看餐點')}</Btn>
          </Card>
        );
      })}
    </Screen>
  );
}

export function PickupLocation({ params }) {
  const { state, back, t, L } = useApp();
  const l = state.listings[params.id];
  const b = BUILDINGS[l.building] || BUILDINGS.general;
  const customLoc = extractCustomLocation(l, b, L);
  const mine = state.booking && state.booking.status === 'reserved' && state.booking.listingId === l.id ? state.booking : null;
  return (
    <Screen bottom={<Btn onClick={back}>{t('Back', '返回')}</Btn>}>
      <Header title={t('Pickup location', '取餐地點')} />
      <PanMap src={`./img/map-${b.campus}.jpg`} height={400} zoom={0.6} center={{ x: b.x, y: b.y - 60 }} pins={[{ key: 'b', x: b.x, y: b.y, label: L(b.name), icon: 'pin', focus: true }]} />
      <Card>
        <div className="muted small">{t('Pickup building', '取餐大樓')}</div>
        <div className="h2">{L(b.name)}</div>
        <Row icon="pin" title={customLoc} sub={t(b.campus === 'downhill' ? 'Downhill' : 'Uphill', b.campus === 'downhill' ? '山下' : '山上')} />
        <Row icon="clock" title={mine ? t(`Pick up by ${mine.pickupBy}`, `${mine.pickupBy} 前取餐`) : t(`Book by ${l.bookBy}`, `${l.bookBy} 前預約`)} />
      </Card>
    </Screen>
  );
}