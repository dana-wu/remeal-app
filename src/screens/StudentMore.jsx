import { useEffect, useState } from 'react';
import { supabase } from '../supabase.js';
import { useApp } from '../store.jsx';
import { place, semesterName, deptName, DEPARTMENTS, hm, md } from '../data.js';
import { Screen, Header, Btn, Card, Pill, Icon, Food, Globe, StudentTabs, Row, Banner, Toggle, Segmented, Section } from '../ui.jsx';

export function Bookings({ params = {} }) {
  const { state, nav, reset, t, L, lang } = useApp();
  const [tab, setTab] = useState(params.tab || 'upcoming');
  const b = state.booking; const w = state.waitlist;
  const used = state.lateCancels;
  const policy = <Card><Row icon="info" title={t(`Late cancellations · ${semesterName('en')}: ${used} of 2 used`, `逾時取消 · ${semesterName('zh')}：已用 ${used} / 2 次`)} sub={t('Free within 5 min of booking. Leaving a waitlist never counts.', '預約後 5 分鐘內取消免費；退出候補不計次。')} /></Card>;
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
            <div className="rowflex"><Food k={l.img} h={60} r={12} style={{ width: 60 }} /><div><b>{L(l.meal)} × 1</b><div className="muted small">{L(l.event)}</div><div className="muted small">{L(place(l.building, l.pin).short)}</div></div></div>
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
        {!state.history.length && <Card><div className="empty"><div className="circle"><Icon n="leaf" /></div><b>{t('No meals rescued yet', '還沒有領取紀錄')}</b></div></Card>}
        {state.history.map(h => <Card key={h.id}><div className="rowflex"><Food k={h.img} h={52} r={12} style={{ width: 52 }} /><div className="grow"><b>{L(h.meal)}</b><div className="muted small">{L(h.event)} · {t('Collected', '已領取')} {L(h.date)}</div><div className="muted small">{t(`${h.kg} kg CO₂e avoided`, `減少 ${h.kg} kg CO₂e`)}</div></div><Pill icon="check">{t('Collected', '已領取')}</Pill></div></Card>)}
        {policy}
      </>}
    </Screen>
  );
}

function Me() {
  const { state, t, lang } = useApp(); const p = state.profile || {};
  return <div className="rowflex"><div style={{ width: 52, height: 52, borderRadius: 99, background: 'var(--p)', color: '#fff', display: 'grid', placeItems: 'center', fontSize: 22, fontWeight: 700 }}>{(p.name || 'A').slice(0, 1).toUpperCase()}</div>
    <div><b>{p.name || t('NCCU member', '政大成員')}</b><div className="muted small">{state.email}</div>{p.dept && <div className="muted small">{deptName(p.dept, lang)}{p.student_id ? ' · ' + p.student_id : ''}</div>}</div></div>;
}
const accPill = (state, t) => state.accessibility ? <Pill tone="acc" icon="access">{t('Extended pickup +5 min', '延長取餐 +5 分鐘')}</Pill>
  : state.accessibilityStatus === 'pending' ? <Pill tone="acc" icon="hourglass">{t('Accessibility: under review', '無障礙支援審核中')}</Pill>
  : <Pill tone="gray">{t('Standard pickup · 15 min', '一般取餐 · 15 分鐘')}</Pill>;

export function Profile() {
  const { state, nav, reset, t, dispatch } = useApp();
  return (
    <Screen tabs={<StudentTabs active="profile" />}>
      <div className="between"><div className="big-title">{t('Profile', '我的')}</div><Globe /></div>
      <Card><Me />
        <div className="chips"><Pill icon="check">{state.profile && state.profile.kind === 'staff' ? t('Verified staff', '已驗證教職員') : t('Verified student', '已驗證學生')}</Pill>{accPill(state, t)}</div></Card>
      <Card>
        <Row icon="leaf" title={t('My impact', '我的影響力')} sub={t(`${state.impact.kg} kg CO₂e avoided this semester`, `本學期減少 ${state.impact.kg} kg CO₂e`)} onClick={() => nav('impact')} />
        <Row icon="trophy" title={t('ESG leaderboard', 'ESG 排行榜')} sub={t('See how your department ranks', '看看你的系所排名')} onClick={() => nav('leaderboard')} />
        <Row icon="bell" title={t('Notifications', '通知')} sub={t('Choose what we tell you about', '選擇要接收的通知')} onClick={() => nav('notifications')} />
        <Row icon="gear" title={t('Settings', '設定')} sub={t('Language, accessibility, account', '語言、無障礙、帳號')} onClick={() => nav('settings')} />
        <Row icon="help" title={t('FAQ', '常見問題')} sub={t('Booking, pickup, cancelling and more', '預約、取餐、取消等規則')} onClick={() => nav('faq')} />
      </Card>
      <Card><Row icon="users" title={t('Organizer mode', '主辦方模式')} sub={state.orgActive ? t('Switch to publish and manage listings', '切換以發布與管理活動') : t('Create your organization to publish', '建立主辦單位就能發布活動')}
        onClick={() => { if (state.orgActive) { dispatch({ type: 'role', role: 'organizer' }); reset('listings'); } else nav('eligibility'); }} /></Card>
      <button className="btn link red" onClick={async () => { const result = await dispatch({ type: 'logout' }); if (!result.error) reset('welcome'); }}>{t('Log out', '登出')}</button>
    </Screen>
  );
}

const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const FOOD_KG_PER_MEAL = 0.35;

export function Impact() {
  const { state, nav, t, lang } = useApp(); const im = state.impact;
  const meals = im.monthMeals || im.months.map(kg => Math.round(kg / 0.7));
  const max = Math.max(1, ...meals);
  const mon = i => t(MONTHS_EN[im.monthLabels[i] - 1], im.monthLabels[i] + '月');
  const now = meals[meals.length - 1], diff = now - meals[meals.length - 2];
  const [campus, setCampus] = useState(null); const [how, setHow] = useState(false);
  useEffect(() => { supabase.rpc('campus_stats').then(({ data }) => setCampus(data)); }, []);
  return (
    <Screen>
      <Header title={t('My impact', '我的影響力')} />
      <div style={{ textAlign: 'center' }}><span className="chip">{t(semesterName('en'), semesterName('zh'))}</span></div>
      <div className="impact-hero">
        <Icon n="bowl" s={40} w={1.8} />
        <div className="impact-n">{im.meals}</div>
        <div className="h2">{lang === 'zh' ? <>份餐點<span className="hl">已被拯救</span></> : <>{im.meals === 1 ? 'meal' : 'meals'} <span className="hl">rescued</span></>}</div>
        <div className="muted">{t('Every meal makes a difference.', '每一份餐點都有意義。')}</div>
      </div>
      <div className="impact-2">
        <Card><div className="impact-v">{Math.round(im.meals * FOOD_KG_PER_MEAL * 10) / 10} kg</div><div className="muted">{t('Estimated food saved', '估計拯救的食物')}</div></Card>
        <Card><div className="impact-v">{im.kg} kg CO₂e</div><div className="muted">{t('Estimated emissions avoided', '估計減少的排放')}</div></Card>
      </div>
      <Card>
        <div className="between"><div className="h3">{t('Meals rescued by month', '每月拯救的餐點')}</div><span className="pill yellow">{mon(meals.length - 1)}</span></div>
        <div><div className="h2">{t(`${now} meal${now === 1 ? '' : 's'} this month`, `本月 ${now} 份`)}</div>
          <div className="muted">{diff === 0 ? t('Same as last month', '和上個月一樣') : t(`${diff > 0 ? '+' : ''}${diff} vs ${MONTHS_EN[im.monthLabels[meals.length - 2] - 1]}`, `比 ${im.monthLabels[meals.length - 2]} 月${diff > 0 ? '多' : '少'} ${Math.abs(diff)} 份`)}</div></div>
        <div className="bars">{meals.map((v, i) => <div key={i}><span className="bar-v">{v}</span><i style={{ height: Math.max(3, (v / max) * 90) }} /><span className={i === meals.length - 1 ? 'bar-now' : ''}>{mon(i)}</span></div>)}</div>
        <div className="muted small" style={{ textAlign: 'center' }}>{t('Completed pickups · last 5 months', '已完成的取餐 · 近 5 個月')}</div>
      </Card>
      <Card><div className="rowflex" style={{ gap: 14 }}><Icon n="users" s={30} w={1.6} c="var(--p)" /><div className="impact-div" />
        <div><div className="h3">{t('Campus impact', '全校影響力')}</div><div className="muted">{campus ? <>{t(`${campus.meals} meals rescued`, `已拯救 ${campus.meals} 份餐點`)}<br />{t(`${campus.kg} kg CO₂e estimated`, `估計減少 ${campus.kg} kg CO₂e`)}</> : '…'}</div></div></div></Card>
      <Btn kind="secondary" icon="trophy" onClick={() => nav('leaderboard')}>{t('View leaderboard', '查看排行榜')}<Icon n="arrow" s={18} /></Btn>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
        <button className="btn link" onClick={() => setHow(h => !h)}>{t('How we estimate impact', '影響力怎麼估算')} ⓘ</button>
        <div className="muted small" style={{ marginTop: 4 }}>{how ? t(`Each rescued meal counts as about ${FOOD_KG_PER_MEAL} kg of food and 0.7 kg CO₂e avoided. Only completed pickups count.`, `每份拯救的餐點約等於 ${FOOD_KG_PER_MEAL} kg 食物、減少 0.7 kg CO₂e；只計算已完成的取餐。`)
          : t('Estimates use 0.7 kg CO₂e per rescued meal.', '估算基準：每份餐點約減少 0.7 kg CO₂e。')}</div>
      </div>
    </Screen>
  );
}

// Top three on a podium (#1 in the middle, raised and yellow), the rest in a table.
export function Leaderboard() {
  const { t, lang } = useApp(); const [tab, setTab] = useState('students');
  const [d, setD] = useState(null);
  useEffect(() => { supabase.rpc('leaderboard').then(({ data }) => setD(data || { students: [], departments: [] })); }, []);
  const people = tab === 'students';
  const rows = d ? d[tab].map((r, i) => ({ ...r, rank: i + 1, label: people ? (r.me ? t('You', '你') : r.name) : deptName(r.dept, lang) })) : [];
  const meals = n => t(`${n} meal${n === 1 ? '' : 's'}`, `${n} 份`);
  const me = people && rows.find(r => r.me);
  const podium = [rows[1], rows[0], rows[2]].filter(Boolean);
  return (
    <Screen>
      <Header title={t('ESG leaderboard', 'ESG 排行榜')} />
      <div className="muted" style={{ textAlign: 'center', marginTop: -6 }}>{t(semesterName('en'), semesterName('zh'))} · {t('Completed pickups', '已完成的取餐')}</div>
      <Segmented value={tab} onChange={setTab} items={[['students', t('People', '個人')], ['departments', t('Departments', '系所')]]} />
      {!d ? <div className="muted" style={{ textAlign: 'center' }}>…</div>
        : !rows.length ? <Card><div className="muted" style={{ textAlign: 'center' }}>{t('No meals rescued yet this semester', '本學期還沒有人領取餐點')}</div></Card>
        : <>
          <div className="podium">{podium.map(r => (
            <div key={r.rank} className={`pod r${r.rank}` + (r.me ? ' me' : '')}>
              {r.rank === 1 && <Icon n="crown" s={22} w={1.8} />}
              <div className="pod-av">{people ? r.name.slice(0, 1) : <Icon n="users" s={18} />}</div>
              <b className="pod-name">{r.label}</b>
              <div className="muted">{meals(r.meals)}</div>
              <span className="pod-rank">#{r.rank}</span>
            </div>))}</div>
          {people && <div className="my-rank">{me ? <><span>{t('Your rank', '你的排名')} <b>#{me.rank}</b></span><i /><span>{t(`${me.meals} meals rescued`, `已拯救 ${me.meals} 份`)}</span></>
            : <span>{t('Not in the top 10 yet. Rescue a meal to climb!', '還沒進前 10 名，領一份餐點衝排名吧！')}</span>}</div>}
          {rows.length > 3 && <Card style={{ padding: '8px 16px' }}><table className="lb">
            <thead><tr><th>{t('Rank', '排名')}</th><th>{people ? t('Participant', '參與者') : t('Department', '系所')}</th><th>{t('Meals', '份數')}</th></tr></thead>
            <tbody>{rows.slice(3).map(r => <tr key={r.rank} className={r.me ? 'me' : ''}><td>{r.rank}</td><td><b>{r.label}</b>{people && <div className="muted small">{deptName(r.dept, lang)}</div>}</td><td>{r.meals}</td></tr>)}</tbody>
          </table></Card>}
        </>}
      <div className="muted small" style={{ textAlign: 'center' }}>{t('Ranked by meals rescued this semester.', '依本學期拯救的餐點數排名。')}{people && <><br />{t('Names are masked.', '姓名已部分遮蔽。')}</>}</div>
    </Screen>
  );
}

export function NotificationList() {
  const { state, nav, t, L, dispatch } = useApp();
  useEffect(() => { if (state.notifications.some(n => !n.read)) dispatch({ type: 'readNotifications' }); }, []);
  const [perm, setPerm] = useState(typeof Notification !== 'undefined' ? Notification.permission : 'unsupported');
  return <>
    {perm === 'default' && <Card><Row icon="bell" title={t('Show alerts on this device', '在這台裝置顯示提醒')} sub={t('Get a pop-up when the app is in the background', 'App 在背景時跳出提醒')} right={<Btn small kind="soft" onClick={() => Notification.requestPermission().then(setPerm)}>{t('Allow', '允許')}</Btn>} /></Card>}
    <div className="h3">{t('Recent', '最近通知')}</div>
    <Card>{state.notifications.map(n => <Row key={n.id} icon={n.kind === 'offer' ? 'bell' : n.kind === 'expired' || n.kind === 'ended' ? 'alert' : n.kind === 'reminder' ? 'clock' : 'food'}
      title={<>{!n.read && <span className="dot" style={{ background: 'var(--acc)', display: 'inline-block', marginRight: 6 }} />}{L({ en: n.title_en, zh: n.title_zh })}</>}
      sub={`${L({ en: n.body_en, zh: n.body_zh })} · ${md(n.created_at)} ${hm(n.created_at)}`}
      onClick={n.listing_id && state.listings[n.listing_id] ? () => nav(state.role === 'organizer' ? 'manage' : 'meal', { id: n.listing_id }) : undefined} />)}
      {!state.notifications.length && <div className="muted" style={{ textAlign: 'center' }}>{t('No notifications yet', '還沒有通知')}</div>}</Card>
  </>;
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
      <Card><Row icon="leaf" title={t('Weekly impact summary', '每週影響力摘要')} sub={t('Your CO₂e saved each week (coming soon)', '你每週減少的 CO₂e（即將推出）')} right={<Toggle on={n.weekly} onChange={tg('weekly')} />} /></Card>
      <NotificationList />
    </Screen>
  );
}

export function Settings() {
  const { state, dispatch, reset, t, nav, lang } = useApp();
  const p = state.profile || {};
  const year = /^\d{3}/.test(p.student_id || '') ? p.student_id.slice(0, 3) : ''; // class year = first 3 digits of the student ID
  const deptSub = [p.dept ? deptName(p.dept, lang) : t('Not set', '尚未設定'), year && t(`Class of ${year}`, `${year} 級`)].filter(Boolean).join(' · ');
  const accSub = state.accessibility ? t('Extended pickup time · approved', '延長取餐時間 · 已核准') : state.accessibilityStatus === 'pending' ? t('Extended pickup time · under review', '延長取餐時間 · 審核中') : t('Needs approval · +5 min to pick up', '需審核 · 通過後取餐時間 +5 分鐘');
  return (
    <Screen>
      <Header title={t('Settings', '設定')} />
      <Card><Me /><Pill icon="check">{state.role === 'organizer' ? t('Signed in as organizer', '以主辦方身分登入') : t('Signed in as student', '以學生身分登入')}</Pill></Card>
      <Section>{t('General', '一般')}</Section>
      <Card><Row icon="bell" title={t('Notifications', '通知')} sub={t('Choose what we tell you about', '選擇要接收的通知')} onClick={() => nav('notifications')} />
        <Row icon="globe" title={t('Language', '語言')} sub={t('English', '繁體中文')} right={<button className="chip" onClick={() => dispatch({ type: 'lang' })}>{t('中文', 'English')}</button>} />
        <Row icon="access" title={t('Accessibility support', '無障礙支援')} sub={<>{accSub}<br />{t('Your disability status is private. Organizers only see extended time.', '你的身心狀況會保密，主辦方只會看到延長時間。')}</>} right={<Toggle on={state.accessibilityStatus !== 'none'} onChange={() => dispatch({ type: 'accessibility' })} />} />
        <div className="row-pick"><Row icon="list" title={t('Department & year', '系級')} sub={deptSub} onClick={() => {}} />
          <select aria-label={t('Department', '系所')} value={p.dept || ''} onChange={e => dispatch({ type: 'saveProfile', data: { dept: e.target.value || null } })}>
            <option value="">{t('Not set', '尚未設定')}</option>{DEPARTMENTS.map(([zh, en]) => <option key={zh} value={zh}>{lang === 'zh' ? zh : en}</option>)}</select></div>
        <Row icon="user" title={t('Edit profile', '編輯個人資料')} sub={t('Nickname, student ID', '暱稱、學號')} onClick={() => nav('verify', { next: 'settings' })} />
        <Row icon="shield" title={t('Change password', '變更密碼')} sub={state.flash === 'password' ? t('Password saved', '密碼已儲存') : t('Log in without a code', '不用驗證碼就能登入')} onClick={() => nav('password')} /></Card>
      <Section>{t('Account', '帳號')}</Section>
      <Card><Row icon="logout" danger title={t('Log out', '登出')} onClick={async () => { const result = await dispatch({ type: 'logout' }); if (!result.error) reset('welcome'); }} /></Card>
      <div className="muted small">{t('Students and organizers use the same NCCU account. Switch modes from Profile.', '學生與主辦方使用同一個政大帳號，可在「我的」切換模式。')}</div>
    </Screen>
  );
}

export function Faq() {
  const { t } = useApp();
  const items = [
    [t('Who can use Re:meal?', '誰可以使用 Re:meal？'), t('NCCU students, faculty and staff. Log in with your NCCU email.', '政大學生與教職員都可以使用，用政大信箱登入。')],
    [t('How do I book a meal?', '怎麼預約餐點？'), t('Pick a meal, check the allergens and pickup location, then choose when you’ll arrive. You can hold one booking at a time.', '選一份餐點，確認過敏原和取餐地點，再選預計抵達時間。同一時間只能有一筆預約。')],
    [t('How do I pick up?', '怎麼取餐？'), t('Show the QR code on your pickup pass, or tell the organizer your backup code. Pick up within 15 minutes of your arrival time. It only counts once the organizer scans it.', '出示取餐證上的 QR code，或告訴主辦方備用取餐碼。請在預計抵達時間後 15 分鐘內取餐，主辦方掃描後才算完成領取。')],
    [t('Can I cancel?', '可以取消預約嗎？'), t('Cancelling within 5 minutes of booking is free. After that, you have 2 late cancellations per semester.', '預約後 5 分鐘內取消不計次。超過 5 分鐘取消算逾時取消，每學期最多 2 次。')],
    [t('What if I don’t show up?', '預約了沒去拿會怎樣？'), t('It counts as a no-show. After 3 no-shows, booking is paused for 7 days.', '會記一次爽約。累計 3 次爽約，會暫停預約 7 天。')],
    [t('The meal is full. What now?', '餐點額滿了怎麼辦？'), t('Join the waitlist. When a portion opens we’ll notify you, and you’ll have 5 minutes to book it. Leaving the waitlist never counts against you.', '可以加入候補。有餐點釋出時會通知你，你有 5 分鐘可以確認預約。退出候補不會被計次。')],
    [t('What is accessibility support?', '無障礙支援是什麼？'), t('If you need more time to pick up, turn it on in Settings. Once approved, every booking gets 5 extra minutes. Your status stays private; organizers only see the extra time.', '需要更多取餐時間的同學可以在「設定」開啟，審核通過後每次預約多 5 分鐘。你的身心狀況會保密，主辦方只會看到延長時間。')],
    [t('I forgot my password.', '忘記密碼怎麼辦？'), t('On the login screen, choose “Log in with a code”. We’ll email you a code, then you can set a new password.', '在登入頁點「用驗證碼登入」，收到信中的驗證碼登入後，就能重新設定密碼。')],
    [t('I want to share leftover food.', '我想分享剩餘的餐點'), t('Switch to organizer mode from Profile and apply to publish. Once approved you can post meals.', '到「我的」切換成主辦方模式並申請發布資格，通過後就能發布餐點。')],
  ];
  return (
    <Screen>
      <Header title={t('FAQ', '常見問題')} />
      <Card>{items.map(([q, a]) => <details key={q} className="faq"><summary>{q}</summary><p className="muted">{a}</p></details>)}</Card>
    </Screen>
  );
}
