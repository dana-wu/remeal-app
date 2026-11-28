import { useState } from 'react';
import { useApp } from '../store.jsx';
import { BUILDINGS, LEADERBOARD } from '../data.js';
import { Screen, Header, Btn, Card, Pill, Icon, Food, Globe, StudentTabs, Row, Banner, Toggle, Segmented, Section } from '../ui.jsx';

export function Bookings({ params = {} }) {
  const { state, nav, reset, t, L } = useApp();
  const [tab, setTab] = useState(params.tab || 'upcoming');
  const b = state.booking; const w = state.waitlist;
  const used = state.lateCancels;
  const policy = <Card><Row icon="info" title={t(`Late cancellations · Fall 2026: ${used} of 2 used`, `逾時取消 · 2026 秋季：已用 ${used} / 2 次`)} sub={t('Free within 5 min of booking. Leaving a waitlist never counts.', '預約後 5 分鐘內取消免費；退出候補不計次。')} /></Card>;
  return (
    <Screen tabs={<StudentTabs active="bookings" />}>
      <div className="between"><div className="big-title">{t('My bookings', '我的預約')}</div><Globe /></div>
      <Segmented value={tab} onChange={setTab} items={[['upcoming', t('Upcoming', '即將取餐')], ['waitlist', t('Waitlist', '候補')], ['history', t('History', '歷史紀錄')]]} />
      {tab === 'upcoming' && <>
        {b && b.status === 'cancelled' && params.cancelled && <Banner tone="red" icon="xcircle" title={t('Booking cancelled', '已取消預約')}>{t(`${L(state.listings[b.listingId].meal)} at ${L(state.listings[b.listingId].event)} is now available to others.`, `${L(state.listings[b.listingId].event)}的${L(state.listings[b.listingId].meal)}已開放給其他人。`)}</Banner>}
        {b && b.status === 'collected' && (() => { const l = state.listings[b.listingId]; return (
          <Card><Pill icon="check">{t('Collected', '已領取')}</Pill>
            <div className="rowflex"><Food k={l.img} h={60} r={12} style={{ width: 60 }} /><div><b>{L(l.meal)} × 1</b><div className="muted small">{L(l.event)}</div><div className="muted small">{t(`Checked in at ${b.collectedAt}`, `${b.collectedAt} 已核銷`)}</div></div></div>
            <Btn small onClick={() => nav('pass')}>{t('View pickup record', '查看領取紀錄')}</Btn></Card>); })()}
        {b && b.status === 'reserved' ? (() => { const l = state.listings[b.listingId]; return (
          <Card>
            <Pill icon="check">{t('Reserved', '已預約')}</Pill>
            <div className="rowflex"><Food k={l.img} h={60} r={12} style={{ width: 60 }} /><div><b>{L(l.meal)} × 1</b><div className="muted small">{L(l.event)}</div><div className="muted small">{L(BUILDINGS[l.building].short)}</div></div></div>
            <div className="banner acc"><Icon n="clock" s={16} /><b className="grow">{t(`Pick up by ${b.pickupBy}`, `${b.pickupBy} 前取餐`)}</b><span className="small">{t(`arrive ${b.arrive}`, `${b.arrive} 抵達`)}</span></div>
            <div className="rowflex"><Btn small onClick={() => nav('pass')} style={{ flex: 1 }}>{t('View pass', '查看取餐證')}</Btn><Btn small kind="secondary" onClick={() => nav('review', { id: l.id })} style={{ flex: 1 }}>{t('Details', '預約內容')}</Btn></div>
          </Card>); })()
          : !(b && b.status === 'collected') && <Card><div className="empty"><div className="circle"><Icon n="cal" /></div><b>{t('No upcoming bookings', '目前沒有即將取餐的預約')}</b><Btn kind="soft" small onClick={() => reset('home')}>{t('Browse meals', '瀏覽餐點')}</Btn></div></Card>}
        {policy}
      </>}
      {tab === 'waitlist' && <>
        {w && w.status === 'left' && params.left && <Banner icon="check" title={t('You left the waitlist', '已退出候補')}>{t(`${L(state.listings[w.listingId].meal)} at ${L(state.listings[w.listingId].event)} was removed. This never counts toward your limit.`, `${L(state.listings[w.listingId].event)}的${L(state.listings[w.listingId].meal)}候補已取消，不計入取消次數。`)}</Banner>}
        {w && w.status === 'waiting' ? (() => { const l = state.listings[w.listingId]; return (
          <Card>
            <Pill tone="acc" icon="hourglass">{t('Waitlist', '候補中')}</Pill>
            <div className="rowflex"><Food k={l.img} h={60} r={12} style={{ width: 60 }} /><div><b>{L(l.meal)}</b><div className="muted small">{L(l.event)}</div><b className="small">{t(`#${w.position} in line`, `候補第 ${w.position} 位`)}</b></div></div>
            <Pill tone="gray">{t('No meal reserved yet', '尚未保留餐點')}</Pill>
            <Btn small kind="secondary" onClick={() => nav('waitStatus')}>{t('View waitlist', '查看候補')}</Btn>
          </Card>); })()
          : <Card><div className="empty"><div className="circle"><Icon n="hourglass" /></div><b>{t('You are not on any waitlist', '目前沒有候補中的餐點')}</b><Btn kind="soft" small onClick={() => reset('home')}>{t('Browse meals', '瀏覽餐點')}</Btn></div></Card>}
      </>}
      {tab === 'history' && <>
        {state.history.map(h => <Card key={h.id}><div className="rowflex"><Food k={h.img} h={52} r={12} style={{ width: 52 }} /><div className="grow"><b>{L(h.meal)}</b><div className="muted small">{L(h.event)} · {t('Collected', '已領取')} {L(h.date)}</div><div className="muted small">{t(`${h.kg} kg CO₂e avoided`, `減少 ${h.kg} kg CO₂e`)}</div></div><Pill icon="check">{t('Collected', '已領取')}</Pill></div></Card>)}
        {policy}
      </>}
    </Screen>
  );
}

export function Profile() {
  const { state, nav, reset, t, dispatch } = useApp();
  return (
    <Screen tabs={<StudentTabs active="profile" />}>
      <div className="between"><div className="big-title">{t('Profile', '我的')}</div><Globe /></div>
      <Card><div className="rowflex"><div style={{ width: 52, height: 52, borderRadius: 99, background: 'var(--p)', color: '#fff', display: 'grid', placeItems: 'center', fontSize: 22, fontWeight: 700 }}>A</div><div><b>{t('NCCU Student', '政大學生')}</b><div className="muted small">student@nccu.edu.tw</div></div></div>
        <div className="chips"><Pill icon="check">{t('Verified student', '已驗證學生')}</Pill>{state.accessibility ? <Pill tone="acc" icon="access">{t('Extended pickup +5 min', '延長取餐 +5 分鐘')}</Pill> : <Pill tone="gray">{t('Standard pickup · 15 min', '一般取餐 · 15 分鐘')}</Pill>}</div></Card>
      <Card>
        <Row icon="leaf" title={t('My impact', '我的影響力')} sub={t(`${state.impact.kg} kg CO₂e avoided this semester`, `本學期減少 ${state.impact.kg} kg CO₂e`)} onClick={() => nav('impact')} />
        <Row icon="trophy" title={t('ESG leaderboard', 'ESG 排行榜')} sub={t('See how your department ranks', '看看你的系所排名')} onClick={() => nav('leaderboard')} />
        <Row icon="bell" title={t('Notifications', '通知')} sub={t('Choose what we tell you about', '選擇要接收的通知')} onClick={() => nav('notifications')} />
        <Row icon="gear" title={t('Settings', '設定')} sub={t('Language, accessibility, account', '語言、無障礙、帳號')} onClick={() => nav('settings')} />
      </Card>
      <Card><Row icon="users" title={t('Organizer mode', '主辦方模式')} sub={t('Switch to publish and manage listings', '切換以發布與管理活動')} onClick={() => { dispatch({ type: 'role', role: 'organizer' }); reset('listings'); }} /></Card>
      <button className="btn link red" onClick={() => { dispatch({ type: 'logout' }); reset('welcome'); }}>{t('Log out', '登出')}</button>
    </Screen>
  );
}

export function Impact() {
  const { state, nav, t } = useApp(); const im = state.impact;
  const max = Math.max(...im.months);
  return (
    <Screen>
      <Header title={t('My impact', '我的影響力')} />
      <Card style={{ background: 'var(--p)', color: '#fff', border: 0 }}>
        <div className="small" style={{ opacity: .8 }}>{t('Fall 2026', '2026 秋季')}</div>
        <div><span style={{ fontSize: 40, fontWeight: 800 }}>{im.kg}</span> kg CO₂e</div>
        <div className="small" style={{ opacity: .85 }}>{t(`avoided by rescuing ${im.meals} meals`, `透過拯救 ${im.meals} 份餐點減少`)}</div>
        <div className="stats">{[[Math.round(im.kg * 5) + ' km', t('of driving avoided', '相當少開車')], [Math.round(im.meals * 0.35 * 10) / 10 + ' kg', t('food saved', '拯救的食物')], [Math.round(im.kg / 21 * 10) / 10, t('tree-years', '樹木一年吸收量')]].map(([v, l]) => <div key={l} className="stat" style={{ background: 'rgba(255,255,255,.14)', color: '#fff' }}><div className="stat-v" style={{ fontSize: 18 }}>{v}</div><div className="stat-l" style={{ color: '#DDF4EF' }}>{l}</div></div>)}</div>
      </Card>
      <Card><div className="h3">{t('CO₂e avoided by month (kg)', '每月減少的 CO₂e（kg）')}</div>
        <div className="bars">{im.months.map((v, i) => <div key={i}><span>{v}</span><i style={{ height: (v / max) * 90 }} />{t(['Jul', 'Aug', 'Sep', 'Oct', 'Nov'][i], ['7月', '8月', '9月', '10月', '11月'][i])}</div>)}</div></Card>
      <Card><Row icon="users" title={t('All of NCCU this semester', '本學期全政大')} sub={t('1,284 meals · 842 kg CO₂e', '1,284 份餐點 · 842 kg CO₂e')} /></Card>
      <Btn kind="secondary" icon="trophy" onClick={() => nav('leaderboard')}>{t('ESG leaderboard', 'ESG 排行榜')}</Btn>
      <div className="muted small">ⓘ {t('Estimates assume 0.7 kg CO₂e avoided per rescued meal.', '估算基準：每份餐點約減少 0.7 kg CO₂e。')}</div>
    </Screen>
  );
}

export function Leaderboard() {
  const { t, lang } = useApp(); const [tab, setTab] = useState('students');
  const zh = lang === 'zh';
  return (
    <Screen>
      <Header title={t('ESG leaderboard', 'ESG 排行榜')} />
      <Segmented value={tab} onChange={setTab} items={[['students', t('Students', '個人')], ['departments', t('Departments', '系所')]]} />
      <Card>{tab === 'students'
        ? LEADERBOARD.students.map(([en, z, d, dz, n], i) => <Row key={en} icon={i < 3 ? 'trophy' : 'user'} title={`${i + 1}. ${zh ? z : en}`} sub={zh ? dz : d} right={<b style={{ color: en === 'You' ? 'var(--p)' : undefined }}>{t(`${n} meals`, `${n} 份`)}</b>} />)
        : LEADERBOARD.departments.map(([en, z, n], i) => <Row key={en} icon={i < 3 ? 'trophy' : 'users'} title={`${i + 1}. ${zh ? z : en}`} right={<b>{t(`${n} meals`, `${n} 份`)}</b>} />)}</Card>
      <div className="muted small">ⓘ {t('Sample ranking data for this prototype.', '此為原型示意資料。')}</div>
    </Screen>
  );
}

export function Notifications() {
  const { state, dispatch, t, nav } = useApp(); const n = state.notify; const tg = k => () => dispatch({ type: 'toggle', key: k });
  return (
    <Screen>
      <Header title={t('Notifications', '通知')} />
      <Card className="mint"><Row icon="bell" title={t('Pause all notifications', '暫停所有通知')} sub={t('Turn off anytime, turn back on anytime', '隨時可關閉，也隨時可重新開啟')} right={<Toggle on={n.pause} onChange={tg('pause')} />} /></Card>
      <Section>{t('Your bookings', '你的預約')}</Section>
      <Card><Row icon="clock" title={t('Pickup reminders', '取餐提醒')} sub={t('2 min before your pickup window closes', '取餐時限結束前 2 分鐘')} right={<Toggle on={n.pickup} onChange={tg('pickup')} />} />
        <Row icon="hourglass" title={t('Waitlist updates', '候補更新')} sub={t('When you move up or a portion opens', '順位前進或有餐點釋出時')} right={<Toggle on={n.waitlist} onChange={tg('waitlist')} />} /></Card>
      <Section>{t('Discover food', '探索餐點')}</Section>
      <Card><Row icon="food" title={t('New food published', '新餐點發布')} sub={t('Listings in buildings near you', '你附近大樓的活動')} right={<Toggle on={n.newFood} onChange={tg('newFood')} />} /></Card>
      <Section>{t('Impact', '影響力')}</Section>
      <Card><Row icon="leaf" title={t('Weekly impact summary', '每週影響力摘要')} sub={t('Your CO₂e saved each week', '你每週減少的 CO₂e')} right={<Toggle on={n.weekly} onChange={tg('weekly')} />} /></Card>
      <div className="h3">{t('Recent', '最近通知')}</div>
      <Card><Row icon="food" title={t('New: Finance Forum Lunch', '新活動：金融論壇午餐')} sub={t('24 portions · Commerce Bldg · book by 13:30', '24 份 · 商學院 · 13:30 前預約')} onClick={() => nav('meal', { id: 'finance' })} /></Card>
    </Screen>
  );
}

export function Settings() {
  const { state, dispatch, reset, t, nav } = useApp();
  return (
    <Screen>
      <Header title={t('Settings', '設定')} />
      <Card><div className="rowflex"><div style={{ width: 44, height: 44, borderRadius: 99, background: 'var(--p)', color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 700 }}>A</div><div><b>{t('NCCU Student', '政大學生')}</b><div className="muted small">student@nccu.edu.tw</div></div></div><Pill icon="check">{t('Signed in as student', '以學生身分登入')}</Pill></Card>
      <Section>{t('General', '一般')}</Section>
      <Card><Row icon="bell" title={t('Notifications', '通知')} sub={t('Choose what we tell you about', '選擇要接收的通知')} onClick={() => nav('notifications')} />
        <Row icon="globe" title={t('Language', '語言')} sub={t('English', '繁體中文')} right={<button className="chip" onClick={() => dispatch({ type: 'lang' })}>{t('中文', 'English')}</button>} />
        <Row icon="access" title={t('Accessibility support', '無障礙支援')} sub={t('Extended pickup time · approved', '延長取餐時間 · 已核准')} right={<Toggle on={state.accessibility} onChange={() => dispatch({ type: 'accessibility' })} />} /></Card>
      <Section>{t('Account', '帳號')}</Section>
      <Card><Row icon="logout" danger title={t('Log out', '登出')} onClick={() => { dispatch({ type: 'logout' }); reset('welcome'); }} /></Card>
      <div className="muted small">{t('Log out to switch between student and organizer accounts.', '登出後可以切換學生與主辦方帳號。')}</div>
      <button className="btn link" onClick={() => { if (confirm(t('Reset all demo data?', '要重設所有示範資料嗎？'))) { dispatch({ type: 'reset' }); reset('welcome'); } }}>{t('Reset demo data', '重設示範資料')}</button>
    </Screen>
  );
}
