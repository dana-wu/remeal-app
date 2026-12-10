import { useEffect, useState } from 'react';
import { useApp, counts, addMin } from '../store.jsx';
import { place, deptFromStudentId, hm } from '../data.js';
import { supabase } from '../supabase.js';
import { Screen, Header, Btn, Card, Pill, Icon, Logo, Food, Globe, StudentTabs, Row, Banner, KV, QR, Sheet, StatusBar } from '../ui.jsx';

function profileLoadMessage(t, account) {
  return account.uid
    ? t('Could not load your profile. Please try again.', '暫時無法載入個人資料，請重試。')
    : t('Could not load your sign-in session. Please try again.', '暫時無法讀取登入狀態，請重試。');
}

export function Welcome() {
  const { nav, reset, t, dispatch, state, refresh } = useApp();
  const start = async () => {
    if (!state.uid) return nav('login');
    const account = await refresh({ ensureProfile: true });
    if (!account.uid) return nav('login');
    if (!account.profile) return dispatch({ type: 'error', msg: profileLoadMessage(t, account) });
    if (!account.profile.name) return nav('verify');
    reset(state.role === 'organizer' && state.orgActive ? 'listings' : 'home');
  };
  return (
    <Screen bg="linear-gradient(180deg,#DDF4EF 0%,#F7FAF9 60%)">
      <div className="between"><span /><button className="chip" onClick={() => dispatch({ type: 'lang' })}>{t('中文 / EN', 'EN / 中文')}</button></div>
      <div style={{ textAlign: 'center', marginTop: 40 }}><Logo s={150} /></div>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 44, fontWeight: 800, color: 'var(--p)' }}>Re:meal</div>
        <div className="h2" style={{ marginTop: 4 }}>{t('Give food a second life.', '讓食物有第二次生命。')}</div>
        <p className="muted">{t('Rescue surplus food from NCCU events. Share more, waste less.', '拯救政大活動的剩餘食物。多分享，少浪費。')}</p>
      </div>
      <Card><Row icon="food" title={t('Find free meals on campus', '在校園找免費餐點')} sub={t('Reserve, collect and make an impact.', '預約、領取，一起做出改變。')} /></Card>
      <div style={{ flex: 1 }} />
      <Btn onClick={start}>{t('Get started', '開始使用')}</Btn>
    </Screen>
  );
}

const DOMAINS = ['nccu.edu.tw', 'g.nccu.edu.tw'];
const CODE_LEN = 6; // matches "Email OTP Length" in the Supabase dashboard
const MAIL_SUFFIX = '@g.nccu.edu.tw'; // students type only their ID; a full address (staff) is used as typed
const toMail = v => { const x = v.trim().toLowerCase(); return !x ? '' : x.includes('@') ? x : x + MAIL_SUFFIX; };
const PW_LEN = 6; // passwords are exactly 6 digits
const pwDigits = v => v.replace(/\D/g, '').slice(0, PW_LEN);
const PwField = ({ label, value, onChange, hint }) => (
  <label className="field">{label}<input type="password" inputMode="numeric" autoComplete="new-password" maxLength={PW_LEN} value={value}
    onChange={e => onChange(pwDigits(e.target.value))} onCompositionEnd={e => onChange(pwDigits(e.target.value))} />{hint && <span className="muted small">{hint}</span>}</label>
);

// One real input laid over CODE_LEN boxes, so typing, paste, autofill and backspace all behave like a normal field.
function CodeBoxes({ value, onChange, onDone }) {
  const [focus, setFocus] = useState(false);
  const set = raw => {
    const v = raw.replace(/\D/g, '').slice(0, CODE_LEN);
    onChange(v);
    if (v.length === CODE_LEN && v !== value) onDone(v);
  };
  return (
    <div className="otp-boxes">
      {Array.from({ length: CODE_LEN }, (_, i) => (
        <span key={i} className={'otp-box' + (focus && i === Math.min(value.length, CODE_LEN - 1) ? ' on' : '')}>{value[i] || ''}</span>
      ))}
      <input inputMode="numeric" autoComplete="one-time-code" maxLength={CODE_LEN} value={value} aria-label="code"
        onChange={e => set(e.target.value)} onCompositionEnd={e => set(e.target.value)}
        onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} />
    </div>
  );
}
export function Login({ params = {} }) {
  const { replace, reset, t, dispatch, refresh, state } = useApp();
  const [mode, setMode] = useState('password');
  const [email, setEmail] = useState((state.lastEmail || '').replace(MAIL_SUFFIX, '')); const [pw, setPw] = useState(''); const [code, setCode] = useState('');
  const [sent, setSent] = useState(false); const [busy, setBusy] = useState(false);
  const [authenticatedBy, setAuthenticatedBy] = useState(null);
  const mail = toMail(email);
  const okDomain = DOMAINS.includes(mail.split('@')[1] || '');
  const err = msg => dispatch({ type: 'error', msg });
  const done = async viaCode => {
    setAuthenticatedBy(viaCode ? 'code' : 'password');
    setBusy(true);
    const d = await refresh({ ensureProfile: true });
    setBusy(false);
    if (!d.profile) return err(profileLoadMessage(t, d));
    if (!d.profile.name) return replace('verify', { next: params.next, passwordAuthenticated: !viaCode });
    if (viaCode && (mode === 'recovery' || !d.hasPassword)) return replace('password', { fromLogin: true });
    dispatch({ type: 'role', role: 'student' }); reset('home');
  };
  const signIn = async () => {
    if (busy) return;
    if (!okDomain) return err(t('Please use your NCCU email (…@nccu.edu.tw).', '請使用政大信箱（…@nccu.edu.tw）。'));
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: mail, password: pw });
    if (error) { setBusy(false); return err(t('Wrong email or password. First time here? Create an account.', '信箱或密碼錯誤。第一次使用請先註冊。')); }
    await done(false);
  };
  const send = async () => {
    if (busy) return;
    if (!okDomain) return err(t('Please use your NCCU email (…@nccu.edu.tw).', '請使用政大信箱（…@nccu.edu.tw）。'));
    setBusy(true);
    const { error } = await supabase.auth.signInWithOtp({ email: mail, options: { shouldCreateUser: mode === 'register', emailRedirectTo: window.location.origin + window.location.pathname } });
    setBusy(false);
    if (error) return err(error.message.includes('Database error') ? t('Please use your NCCU email.', '請使用政大信箱。') : error.message);
    setSent(true);
  };
  const verify = async (token = code) => {
    if (busy) return;
    setBusy(true);
    const { error } = await supabase.auth.verifyOtp({ email: mail, token: token.trim(), type: 'email' });
    if (error) { setBusy(false); return err(t('Wrong or expired code. Try again.', '驗證碼錯誤或已過期，請再試一次。')); }
    await done(true);
  };
  const changeMode = next => {
    setMode(next);
    setSent(false);
    setCode('');
    setPw('');
  };
  const emailField = <label className="field">{t('NCCU email', '政大信箱')}<div className={'mail-field' + (sent ? ' off' : '')}>
    <input type="email" inputMode="email" autoComplete="username" autoCapitalize="none" value={email} disabled={sent} onChange={e => setEmail(e.target.value.trim())} placeholder="113xxxxxx" />
    {!email.includes('@') && <span className="suffix">{MAIL_SUFFIX}</span>}</div>
    <span className="muted small">{t('Students: type your student ID. Staff: type your full email.', '學生輸入學號即可；教職員請輸入完整信箱。')}</span></label>;
  return (
    <Screen>
      <Header title="" />
      <div className="h3" style={{ color: 'var(--p)' }}>Re:meal</div>
      <div className="big-title">{mode === 'password' ? t('Log in', '登入') : mode === 'register' ? t('Create an account', '註冊帳號') : t('Reset password', '重設密碼')}</div>
      {authenticatedBy ? <>
        <p className="muted">{t('Continue to load your account without entering your credentials again.', '請繼續載入帳號，不用重新輸入驗證碼或密碼。')}</p>
        <Btn disabled={busy} onClick={() => done(authenticatedBy === 'code')}>{busy ? t('Loading…', '載入中…') : t('Retry', '重試')}</Btn>
      </> : mode === 'password' ? <>
        {emailField}
        <label className="field">{t('Password', '密碼')}<input type="password" autoComplete="current-password" value={pw} onChange={e => setPw(e.target.value)} onKeyDown={e => e.key === 'Enter' && email && pw && signIn()} /></label>
        <Btn disabled={busy || !email.trim() || !pw} onClick={signIn}>{busy ? t('Logging in…', '登入中…') : t('Log in', '登入')}</Btn>
        <button className="btn link" disabled={busy} onClick={() => changeMode('register')}>{t('First time here? Create an account', '第一次使用？註冊帳號')}</button>
        <button className="btn link" disabled={busy} onClick={() => changeMode('recovery')}>{t('Forgot password?', '忘記密碼？')}</button>
      </> : <>
        <p className="muted">{mode === 'register'
          ? t('Verify your NCCU email, then fill in your profile and set a password.', '先驗證政大信箱，再填寫個人資料並設定密碼。')
          : t('Enter the code sent to your registered email to set a new password.', '請輸入寄到你註冊信箱的驗證碼，再設定新密碼。')}</p>
        {emailField}
        {!sent ? <Btn disabled={busy || !email.trim()} onClick={send}>{busy ? t('Sending…', '寄送中…') : t('Send verification code', '寄送驗證碼')}</Btn> : <>
          <label className="field">{t('Code from your email', '信件中的驗證碼')}<CodeBoxes value={code} onChange={setCode} onDone={v => !busy && verify(v)} /></label>
          <div className="muted small">{t('Check your inbox and enter the verification code here.', '請查看信箱，並在這裡輸入驗證碼。')}</div>
          <Btn disabled={busy || code.length < CODE_LEN} onClick={() => verify()}>{busy ? t('Checking…', '驗證中…') : t('Verify email', '驗證信箱')}</Btn>
          <button className="btn link" disabled={busy} onClick={() => { setSent(false); setCode(''); }}>{t('Use a different email', '換一個信箱')}</button>
        </>}
        <button className="btn link" disabled={busy} onClick={() => changeMode('password')}>{t('I have a password', '我已經有密碼了')}</button>
      </>}
    </Screen>
  );
}

// Saves the password and remembers on the account that one is set.
// "Same as your current password" is not an error here — the password is already what the user wants.
async function savePassword(pw) {
  const { error } = await supabase.auth.updateUser({ password: pw, data: { has_password: true } });
  if (!error) return null;
  if (/different from the old password|same_password/i.test(`${error.code || ''} ${error.message || ''}`)) {
    const { error: metadataError } = await supabase.auth.updateUser({ data: { has_password: true } });
    return metadataError;
  }
  return error;
}

// Set or change the password used for future logins
export function Password({ params = {} }) {
  const { reset, back, t, dispatch } = useApp();
  const [pw, setPw] = useState(''); const [pw2, setPw2] = useState(''); const [busy, setBusy] = useState(false);
  const ok = pw.length === PW_LEN && pw === pw2;
  const finish = () => (params.fromLogin ? (dispatch({ type: 'role', role: 'student' }), reset('home')) : back());
  const save = async () => {
    setBusy(true);
    const error = await savePassword(pw);
    setBusy(false);
    if (error) return dispatch({ type: 'error', msg: error.message });
    dispatch({ type: 'flash', msg: 'password' }); finish();
  };
  return (
    <Screen bottom={<Btn disabled={!ok || busy} onClick={save}>{busy ? t('Saving…', '儲存中…') : t('Save password', '儲存密碼')}</Btn>}>
      <Header title={t('Set password', '設定密碼')} />
      <p className="muted">{t('Next time, log in with your NCCU email and this password — no code needed.', '下次用政大信箱和這組密碼就能登入，不用再收驗證碼。')}</p>
      <PwField label={t('New password (6 digits)', '新密碼（6 位數字）')} value={pw} onChange={setPw} />
      <PwField label={t('Confirm password', '再輸入一次')} value={pw2} onChange={setPw2} />
      {pw2 && pw !== pw2 && <div className="small" style={{ color: 'var(--red)' }}>{t('Passwords don’t match.', '兩次輸入的密碼不一樣。')}</div>}
    </Screen>
  );
}

export function Verify({ params = {} }) {
  const { replace, back, t, state, dispatch } = useApp();
  const p = state.profile || {};
  const local = (state.email || '').split('@')[0];
  const isStudent = /^\d+$/.test(local); // student addresses are the student ID; anything else is staff
  const [f, setF] = useState({ kind: p.kind || (isStudent ? 'student' : 'staff'), name: p.name || '', student_id: p.student_id || (isStudent ? local : ''), dept: p.dept || (isStudent ? deptFromStudentId(local) : '') });
  const set = (k, v) => setF(x => ({ ...x, [k]: v }));
  const first = params.next !== 'settings';
  const needPw = first && !state.hasPassword && !params.passwordAuthenticated;
  const [pw, setPw] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  // first time: only a nickname (+ password); kind, student ID and department come from the email.
  // Editing later: nickname and student ID; department and accessibility live in Settings.
  const ok = f.name.trim() && (first || f.kind === 'staff' || f.student_id.trim())
    && (!needPw || (pw.length === PW_LEN && pw === confirmation));
  const save = async () => {
    if (!ok || busy) return;
    setBusy(true);
    try {
      // A saved name marks the profile complete, so save the password first.
      if (needPw) {
        const error = await savePassword(pw);
        if (error) return dispatch({ type: 'error', msg: error.message });
      }
      const data = first ? { ...f, dept: f.dept || null } : {};
      const r = await dispatch({ type: 'saveProfile', data: { ...data, name: f.name.trim(), student_id: f.student_id.trim() || null } });
      if (r.error) return;
      if (!first) back(); else replace('rules', params);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Screen bottom={<Btn disabled={!ok || busy} onClick={save}>{busy ? t('Saving…', '儲存中…') : t('Continue', '繼續')}</Btn>}>
      <Header title="" />
      <div className="rowflex"><Logo s={44} /><div><div className="muted small">Re:meal · NCCU</div><div className="h2">{first ? t('Complete your registration', '完成註冊') : t('Edit profile', '編輯個人資料')}</div></div></div>
      {first ? <>
        <p className="muted">{t('Pick a nickname and a 6-digit password, and you’re ready to go.', '設定暱稱和 6 位數密碼，就可以開始使用。')}</p>
        <label className="field">{t('NCCU email', '政大信箱')}<div className="search" style={{ color: 'var(--ink)' }}><Icon n="bell" s={16} />{state.email}<span style={{ flex: 1 }} /><Pill icon="check">{t('Verified', '已驗證')}</Pill></div></label>
        <label className="field">{t('Nickname', '暱稱')}<input value={f.name} onChange={e => set('name', e.target.value)} autoComplete="nickname" /><span className="muted small">{t('Organizers see this when you pick up.', '取餐時主辦方會看到這個名稱。')}</span></label>
        {needPw && <PwField label={t('Password (6 digits)', '密碼（6 位數字）')} value={pw} onChange={setPw} hint={t('Next time, log in with your email and this password.', '下次用信箱和這組密碼登入，不用再收驗證碼。')} />}
        {needPw && <PwField label={t('Confirm password', '再輸入一次密碼')} value={confirmation} onChange={setConfirmation} />}
        {needPw && confirmation && pw !== confirmation && <div className="small" style={{ color: 'var(--red)' }}>{t('Passwords don’t match.', '兩次輸入的密碼不一樣。')}</div>}
      </> : <>
        <label className="field">{t('Nickname', '暱稱')}<input value={f.name} onChange={e => set('name', e.target.value)} autoComplete="nickname" /></label>
        {f.kind === 'student' && <label className="field">{t('Student ID', '學號')}<input value={f.student_id} inputMode="numeric" onChange={e => set('student_id', e.target.value.replace(/\D/g, ''))} placeholder="113xxxxxx" /></label>}
      </>}
    </Screen>
  );
}

// First-time explainer: one account can both pick up and share meals. Steps are plain text (not cards) so they don't
// look tappable; the only actions are the Q&A link and the button at the bottom.
export function Rules({ params = {} }) {
  const { reset, nav, t, dispatch } = useApp();
  const sections = [
    ['food', t('Get a meal', '領取餐點'), [
      [t('Find & reserve', '找餐點並預約'), t('Check the location and pickup deadline.', '確認取餐地點和取餐期限。')],
      [t('Get your QR code', '拿到 QR code'), t('Find your pickup pass in My bookings.', '在「我的預約」找到取餐證。')],
      [t('Show QR & collect', '出示 QR code 取餐'), t('Arrive on time. The host scans your code.', '準時到場，主辦方掃碼後就能取餐。')],
    ]],
    ['box', t('Share a meal', '分享餐點'), [
      [t('Add your meal', '新增餐點'), t('Enter the meal details.', '填寫餐點資訊。')],
      [t('Set pickup details', '設定取餐資訊'), t('Add portions, location and deadline.', '填寫份數、地點和截止時間。')],
      [t('Publish & hand over', '發布並交付'), t('Publish your listing, then scan QR codes at pickup.', '發布活動，取餐時掃描同學的 QR code。')],
    ]],
  ];
  const go = () => { if (params.next === 'eligibility') return reset('eligibility'); dispatch({ type: 'role', role: 'student' }); reset('home'); };
  return (
    <Screen bottom={<Btn onClick={go}>{t('Let’s get started', '開始使用')}<Icon n="arrow" s={20} /></Btn>}>
      <Header title={t('How it works', '使用方式')} />
      <div style={{ textAlign: 'center' }}><div className="h2" style={{ fontSize: 24 }}>{t('Share food. Save meals.', '分享食物，搶救剩食。')}</div>
        <div className="muted" style={{ fontSize: 14, marginTop: 4 }}>{t('One account. You can do both.', '同一個帳號，兩種都能做。')}</div></div>
      {sections.map(([ic, title, steps], i) => (
        <section key={ic} className={'how' + (i ? ' how-sep' : '')}>
          <div className="how-head"><Icon n={ic} s={24} w={1.8} /><span className="hl">{title}</span></div>
          <ol className="steps">{steps.map(([a, b], j) => (
            <li key={a}><span className="step-n">{j + 1}</span><div><div className="h3">{a}</div><div className="muted">{b}</div></div></li>))}
          </ol>
        </section>))}
      <button className="how-qa" onClick={() => nav('faq')}>
        <b>{t('Questions? View Q&A', '有問題嗎？查看常見問題')}<Icon n="arrow" s={16} /></b>
        <span className="muted small">{t('Also in Profile.', '也可以在「我的」裡找到。')}</span>
      </button>
    </Screen>
  );
}

export function MealCard({ l, onOpen }) {
  const { L, t } = useApp(); const c = counts(l); const full = c.available === 0;
  return (
    <Card onClick={onOpen} style={{ padding: 0, overflow: 'hidden' }}>
      <Food k={l.img} h={150} r={0} />
      <div style={{ padding: '4px 16px 16px', display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div className="between"><div className="h3" style={{ fontSize: 17 }}>{L(l.event)}</div>{l.closed ? <Pill tone="gray">{t('Booking closed', '已截止預約')}</Pill> : full ? <Pill tone="red">{t(`Full · ${l.waitlist} waiting`, `已額滿 · ${l.waitlist} 人候補`)}</Pill> : <Pill>{t(`${c.available} left`, `剩 ${c.available} 份`)}</Pill>}</div>
        <div className="muted">{L(l.org)} · {L(l.meal)}</div>
        <div className="between"><div className="muted rowflex" style={{ gap: 4 }}><Icon n="pin" s={14} />{L(place(l.building, l.pin).short)} · <Icon n="clock" s={14} />{t(`Book by ${l.bookBy}`, `${l.bookBy} 前預約`)}</div></div>
      </div>
    </Card>
  );
}

export function Home() {
  const { state, nav, t, L } = useApp();
  const [q, setQ] = useState(''); const [f, setF] = useState('all');
  const b = state.booking && state.booking.status === 'reserved' ? state.booking : null;
  const done = state.booking && state.booking.status === 'collected' ? state.booking : null;
  const offer = state.waitlist && state.waitlist.offered ? state.waitlist : null;
  const list = state.order.map(id => state.listings[id]).filter(l => !l.ended && !l.over)
    .filter(l => f === 'all' || (f === 'veg' ? l.veg : true))
    .filter(l => !q || [L(l.event), L(l.meal), L(place(l.building, l.pin).name)].join(' ').toLowerCase().includes(q.toLowerCase()));
  return (
    <Screen tabs={<StudentTabs active="home" />}>
      <div className="between">
        <div className="rowflex" style={{ gap: 6 }}><Logo s={30} /><b style={{ fontSize: 22, color: 'var(--p)' }}>Re:meal</b></div>
        <div className="rowflex" style={{ gap: 8 }}><Globe /><button className="icon-btn" aria-label={t('FAQ', '常見問題')} onClick={() => nav('faq')}><Icon n="help" s={18} /></button><button className="icon-btn" aria-label="Settings" onClick={() => nav('settings')}><Icon n="gear" s={18} /></button></div>
      </div>
      {state.booking && state.booking.status === 'expired' && <div className="banner acc tap" style={{ cursor: 'pointer' }} onClick={() => nav('pass')}><Icon n="clock" s={18} /><b className="grow">{t('Pickup missed — your spot was released', '未在期限內取餐，名額已釋出')}</b><span>{t('Details', '查看')} ›</span></div>}
      {done && <div className="banner dark" style={{ cursor: 'pointer' }} onClick={() => nav('pass')}><Icon n="check" s={18} /><b className="grow">{t(`Meal collected at ${done.collectedAt}`, `已於 ${done.collectedAt} 領取餐點`)}</b><span>{t('View record', '查看紀錄')} ›</span></div>}
      {b && <div className="banner acc tap" style={{ cursor: 'pointer' }} onClick={() => nav('pass')}><Icon n="cal" s={18} /><b className="grow">{t(`Pickup today by ${b.pickupBy}`, `今天 ${b.pickupBy} 前取餐`)}</b><span>{t('View pass', '查看取餐證')} ›</span></div>}
      {offer && state.listings[offer.listingId] && <div className="banner acc tap" style={{ cursor: 'pointer' }} onClick={() => nav('meal', { id: offer.listingId })}><Icon n="bell" s={18} /><b className="grow">{t(`A portion opened! Book by ${hm(offer.offeredUntil)}`, `候補到了！請在 ${hm(offer.offeredUntil)} 前預約`)}</b><span>{t('Book', '預約')} ›</span></div>}
      <div className="search"><Icon n="search" s={18} /><input value={q} onChange={e => setQ(e.target.value)} placeholder={t('Search meals or buildings', '搜尋餐點或大樓')} /></div>
      <Card className="mint" onClick={() => nav('impact')}><Row icon="leaf" title={t('Share campus meals, reduce food waste', '分享校園餐點，減少食物浪費')} sub={t(`You avoided ${state.impact.kg} kg CO₂e this semester`, `本學期已減少 ${state.impact.kg} kg CO₂e`)} onClick={() => nav('impact')} /></Card>
      <div className="chips">{[['all', t('All', '全部')], ['meal', t('Meals', '餐點')], ['veg', t('Vegetarian', '素食')]].map(([k, l]) => <button key={k} className={'chip' + (f === k ? ' on' : '')} onClick={() => setF(k)}>{l}</button>)}</div>
      <Card className="mint" onClick={() => nav('map')}><Row icon="map" title={t('Explore campus map', '探索校園地圖')} sub={t('Find meals by building, downhill or uphill', '依大樓找餐點，山下山上都可查')} onClick={() => nav('map')} /></Card>
      <div className="between"><div className="h2">{t('Available now', '目前可領取')}</div><span className="muted">{t(`${list.length} listings`, `${list.length} 個活動`)}</span></div>
      {list.map(l => <MealCard key={l.id} l={l} onOpen={() => nav('meal', { id: l.id })} />)}
      {!list.length && <div className="empty"><div className="circle"><Icon n="search" /></div><div className="muted">{t('No meals match your search.', '沒有符合的餐點。')}</div></div>}
    </Screen>
  );
}

export function Meal({ params }) {
  const { state, nav, t, L } = useApp(); const l = state.listings[params.id];
  if (!l) return <Screen><Header title={t('Meal details', '餐點詳情')} /><div className="empty"><b>{t('This listing is no longer available.', '這個活動已不存在。')}</b></div></Screen>;
  const c = counts(l); const full = c.available === 0;
  const myB = state.booking && state.booking.status === 'reserved' ? state.booking : null;
  const onWait = state.waitlist && state.waitlist.status === 'waiting' && state.waitlist.listingId === l.id;
  const offer = onWait && state.waitlist.offered;
  const bld = place(l.building, l.pin);
  let bottom;
  if (myB && myB.listingId === l.id) bottom = <Btn icon="qr" onClick={() => nav('pass')}>{t('View pickup pass', '查看取餐證')}</Btn>;
  else if (offer && !myB) bottom = <><Btn onClick={() => nav('review', { id: l.id })}>{t('Book your portion', '預約保留給你的餐點')}</Btn><div className="muted small" style={{ textAlign: 'center' }}>{t(`Held for you until ${hm(state.waitlist.offeredUntil)}`, `為你保留到 ${hm(state.waitlist.offeredUntil)}`)}</div></>;
  else if (l.ended || l.over || l.closed) bottom = <div className="muted" style={{ textAlign: 'center' }}>{t('Booking for this listing has closed.', '這個活動已截止預約。')}</div>;
  else if (full) bottom = <>{onWait ? <Btn onClick={() => nav('waitStatus')}>{t('View waitlist status', '查看候補狀態')}</Btn> : <Btn onClick={() => nav('joinWait', { id: l.id })}>{t('Join waitlist', '加入候補')}</Btn>}<div className="muted small" style={{ textAlign: 'center' }}>{t('No meal is reserved while you are on the waitlist.', '候補期間不會保留餐點給你。')}</div></>;
  else if (myB) bottom = <><div className="muted small" style={{ textAlign: 'center' }}>{t('You already have a reservation. Collect or cancel it first.', '你已經有一筆預約，請先取餐或取消。')}</div><Btn kind="secondary" onClick={() => nav('pass')}>{t('View my pickup pass', '查看我的取餐證')}</Btn></>;
  else bottom = <Btn onClick={() => nav('review', { id: l.id })}>{t('Review booking', '確認預約內容')}</Btn>;
  return (
    <Screen bottom={bottom}>
      <Header title={t('Meal details', '餐點詳情')} />
      <Food k={l.img} h={170} />
      <Card><div className="h2" style={{ fontSize: 22 }}>{L(l.event)}</div><div className="muted rowflex" style={{ gap: 4 }}>{t('Organizer', '主辦單位')}: {L(l.org)} <Icon n="check" s={14} c="#2D605B" /></div></Card>
      <Card>
        <div className="h3">{t('Pickup location & time', '取餐地點與時間')}</div>
        <Row icon="pin" title={L(bld.short)} right={<button className="btn link" onClick={() => nav('pickupLocation', { id: l.id })}>{t('View location', '查看位置')}</button>} />
        <Row icon="clock" title={t(`Book by ${l.bookBy}`, `${l.bookBy} 前預約`)} sub={t('Pick up within 15 min of your arrival time', '請於預計抵達時間後 15 分鐘內取餐')} />
        {state.accessibility && <Row icon="access" title={t('+5 min extended pickup time', '延長取餐時間 +5 分鐘')} sub={t('Applied to your account', '已套用至你的帳號')} />}
      </Card>
      <div className="h3">{t('Choose a meal', '選擇餐點')}</div>
      <Card style={{ borderColor: 'var(--p)', borderWidth: 2 }}>
        <div className="rowflex"><Food k={l.img} h={48} r={10} style={{ width: 48 }} /><div className="grow"><b>{L(l.meal)}</b><div className="muted small">{L(l.allergens)}</div></div>
          {full ? <Pill tone="red">{t(`Full · ${l.waitlist} waiting`, `已額滿 · ${l.waitlist} 人候補`)}</Pill> : <Pill>{t(`${c.available} of ${l.total} left`, `剩 ${c.available} / ${l.total}`)}</Pill>}</div>
      </Card>
      <KV k={t('Allergens', '過敏原')} v={L(l.allergens)} />
      <KV k={t('Storage', '保存方式')} v={L(l.storage)} />
    </Screen>
  );
}

// Arrival choices: from now (rounded up to 5 min) until booking closes, at most 6 options
function arrivalOptions(l, offer) {
  const step = 5 * 60e3; const start = Math.ceil(Date.now() / step) * step;
  const end = offer ? Math.max(l.bookByAt, Date.now() + 15 * 60e3) : l.bookByAt;
  if (end < start) return [];
  const n = Math.floor((end - start) / step) + 1;
  if (n <= 6) return [...Array(n)].map((_, i) => start + i * step);
  return [...new Set([...Array(6)].map((_, i) => start + Math.round(((end - start) / 5) * i / step) * step))];
}

export function Review({ params }) {
  const { state, nav, replace, t, L, dispatch } = useApp(); const l = state.listings[params.id];
  const offer = state.waitlist && state.waitlist.offered && state.waitlist.listingId === l.id;
  const options = arrivalOptions(l, offer);
  const [arrive, setArrive] = useState(options[0]); const [busy, setBusy] = useState(false);
  const a = options.includes(arrive) ? arrive : options[0];
  const pickupBy = a ? hm(a + (15 + (state.accessibility ? 5 : 0)) * 60e3) : '—';
  const left = Math.max(0, 2 - state.lateCancels);
  const confirm = async () => { setBusy(true); const r = await dispatch({ type: 'book', id: l.id, arriveAt: new Date(a) }); setBusy(false); if (!r.error) replace('pass'); };
  return (
    <Screen bottom={<><Btn disabled={!a || busy} onClick={confirm}>{busy ? t('Booking…', '預約中…') : t('Confirm booking', '確認預約')}</Btn><button className="btn link" onClick={() => nav('meal', { id: l.id })}>{t('Change meal or time', '更改餐點或時間')}</button></>}>
      <Header title={t('Review booking', '確認預約內容')} />
      <Card>
        <div className="rowflex"><Food k={l.img} h={56} r={12} style={{ width: 56 }} /><div><b>{L(l.meal)} × 1</b><div className="muted small">{L(l.event)}</div><div className="muted small">{L(l.org)}</div></div></div>
        <KV k={t('Pickup location', '取餐地點')} v={L(place(l.building, l.pin).short)} />
        <div className="field">{t('Estimated arrival', '預計抵達')}<div className="chips">{options.map(o => <button key={o} className={'chip' + (o === a ? ' on' : '')} onClick={() => setArrive(o)}>{hm(o)}</button>)}</div>{!options.length && <span>{t('Booking has closed.', '已截止預約。')}</span>}</div>
        <KV k={t('Pick up by', '取餐期限')} v={pickupBy} />
        {state.accessibility && <div className="small" style={{ color: 'var(--accD)', textAlign: 'right' }}>{t('Includes +5 min extended time', '含延長 5 分鐘')}</div>}
        <KV k={t('Allergens', '過敏原')} v={L(l.allergens)} />
      </Card>
      <Card>
        <div className="h3">{t('Cancellation policy', '取消規定')}</div>
        <div className="muted">✓ {t('Free cancellation within 5 min of booking.', '預約後 5 分鐘內可免費取消。')}</div>
        <div className="muted">ⓘ {t('After 5 min, a cancellation counts toward your limit (max 2 per semester).', '超過 5 分鐘取消會計入次數（每學期最多 2 次）。')}</div>
        <Banner tone="acc" icon="info" title={t(`You have ${left} of 2 late cancellations left this semester.`, `本學期還剩 ${left} / 2 次逾時取消。`)} />
      </Card>
      <Banner icon="scan" title={t('At pickup, the organizer scans your QR code to confirm collection.', '取餐時，主辦方會掃描你的 QR code 確認領取。')} />
    </Screen>
  );
}

function useCountdown(deadline) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i); }, []);
  const ms = Math.max(0, (deadline || 0) - now); const m = Math.floor(ms / 60000), s = Math.floor(ms / 1000) % 60;
  return { text: `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`, expired: ms === 0 };
}

export function Pass() {
  const { state, nav, replace, back, t, L, dispatch } = useApp();
  const b = state.booking; const [sheet, setSheet] = useState(false);
  const cd = useCountdown(b && b.deadline);
  useEffect(() => { if (b && b.status === 'collected' && !b.seen) replace('collectedMoment'); }, [b && b.status]);
  if (!b || b.status === 'cancelled') return <NoPass />;
  const l = state.listings[b.listingId]; if (!l) return <NoPass />; const bld = place(l.building, l.pin);
  if (b.status === 'expired' || (b.status === 'reserved' && cd.expired)) return <Expired l={l} b={b} />;
  if (b.status === 'collected') return <Record />;
  const late = Date.now() - b.bookedAt > 5 * 60 * 1000;
  return (
    <Screen>
      <Header title={t('Pickup pass', '取餐證')} />
      <Banner icon="check" title={t('Reserved — 1 meal held for you', '已預約 — 已為你保留 1 份餐點')} />
      <Card>
        <div className="between" style={{ alignItems: 'flex-start' }}>
          <div><div className="muted">{t('Pick up by', '取餐期限')}</div><div style={{ fontSize: 34, fontWeight: 800 }}>{b.pickupBy}</div></div>
          <div style={{ borderLeft: '1px solid var(--line)', paddingLeft: 16 }}><div className="muted">{t('Time left to pick up', '取餐剩餘時間')}</div><div style={{ fontSize: 34, fontWeight: 800 }}>{cd.text}</div><div className="muted small">min : sec</div></div>
        </div>
        {state.accessibility && <Pill tone="acc" icon="access">{t('+5 min extended time included', '已含延長 5 分鐘')}</Pill>}
      </Card>
      <Card><div className="rowflex"><QR code={b.code} size={120} /><div><div className="muted small">{t('Backup pickup code', '備用取餐碼')}</div><div className="pill mint" style={{ fontSize: 15, margin: '6px 0' }}>{b.code}</div><div className="muted small">{t('Show the QR code or tell this code to the organizer.', '出示 QR code，或告訴主辦方這組號碼。')}</div></div></div>
        <div className="pill gray"><span className="dot" style={{ background: '#3FB37F' }} />{t('Live · updates when the organizer scans', '即時連線中 · 主辦方掃描後會自動更新')}</div></Card>
      <Card>
        <Row icon="food" title={`${L(l.meal)} × 1`} />
        <Row icon="cal" title={L(l.event)} />
        <Row icon="pin" title={L(bld.short)} right={<button className="btn link" onClick={() => nav('pickupLocation', { id: l.id })}>{t('View location', '查看位置')}</button>} />
        <Row icon="check" title={t('Organizer', '主辦單位') + ': ' + L(l.org)} />
      </Card>
      <Banner icon="info" title={t('Collection is confirmed only when the organizer scans your code.', '主辦方掃描你的取餐碼後才算完成領取。')} />
      <Btn icon="cal" onClick={() => nav('bookings')}>{t('Go to My bookings', '前往我的預約')}</Btn>
      <div style={{ textAlign: 'center' }}><button className="btn link red" onClick={() => setSheet(true)}>{t('Cancel booking', '取消預約')}</button>
        <div className="muted small">{late ? t('Cancelling now counts toward your limit', '現在取消會計入取消次數') : t('Free cancellation for the first 5 minutes', '預約後 5 分鐘內取消不計次')}</div></div>
      {sheet && <Sheet onClose={() => setSheet(false)}>
        <div className="h2">{t('Cancel this booking?', '要取消這筆預約嗎？')}</div>
        <Card><div className="rowflex"><Food k={l.img} h={44} r={10} style={{ width: 44 }} /><div><b>{L(l.meal)} × 1</b><div className="muted small">{t(`Pick up by ${b.pickupBy}`, `${b.pickupBy} 前取餐`)} · {L(bld.short)}</div></div></div></Card>
        {late ? <Banner tone="red" icon="alert" title={t('This cancellation counts toward your limit', '這次取消會計入次數')}>{t(`After cancelling: ${state.lateCancels + 1} of 2 late cancellations used this semester.`, `取消後：本學期已使用 ${state.lateCancels + 1} / 2 次逾時取消。`)}</Banner>
          : <Banner icon="check" title={t('Free cancellation', '免費取消')}>{t('You booked less than 5 minutes ago, so this won’t count.', '預約未滿 5 分鐘，不會計入次數。')}</Banner>}
        <div className="muted small">{t('Your reserved meal will become available to others.', '你保留的餐點會開放給其他人。')}</div>
        <Btn onClick={() => setSheet(false)}>{t('Keep booking', '保留預約')}</Btn>
        <Btn kind="danger" onClick={async () => { const r = await dispatch({ type: 'cancel' }); setSheet(false); if (!r.error) nav('bookings', { cancelled: true }); }}>{t('Confirm cancellation', '確認取消')}</Btn>
      </Sheet>}
    </Screen>
  );
}

function NoPass() {
  const { reset, t } = useApp();
  return <Screen><Header title={t('Pickup pass', '取餐證')} /><div className="empty"><div className="circle"><Icon n="qr" /></div><b>{t('No active pickup pass', '目前沒有取餐證')}</b><Btn kind="soft" small onClick={() => reset('home')}>{t('Browse meals', '瀏覽餐點')}</Btn></div></Screen>;
}

function Expired({ l, b }) {
  const { reset, nav, t, L, dispatch, state } = useApp();
  useEffect(() => { if (b.status === 'reserved') dispatch({ type: 'tick' }); }, []);
  const ns = b.status === 'expired' ? state.noShows : state.noShows + 1;
  return (
    <Screen bottom={<><Btn onClick={() => { dispatch({ type: 'clearBooking' }); reset('home'); }}>{t('Browse other meals', '查看其他剩食')}</Btn><Btn kind="secondary" onClick={() => nav('bookings')}>{t('Go to My bookings', '前往我的預約')}</Btn></>}>
      <Header title={t('Pickup pass', '取餐證')} />
      <Banner tone="acc" icon="clock" title={t('Expired — your spot went to another student', '已逾時 — 名額已釋出給其他同學')} />
      <Card><div className="between"><div><div className="muted">{t('Pick up by', '取餐期限')}</div><div style={{ fontSize: 30, fontWeight: 800, textDecoration: 'line-through', color: 'var(--mut2)' }}>{b.pickupBy}</div></div><div><div className="muted">{t('Status', '目前狀態')}</div><div style={{ fontSize: 28, fontWeight: 800, color: 'var(--accD)' }}>{t('Released', '已釋出')}</div></div></div></Card>
      <Card><div className="rowflex"><div className="food-ph" style={{ width: 88, height: 88, borderRadius: 12 }}><Icon n="xcircle" s={28} c="#5B6F6B" /></div><div><div className="muted small">{t('Backup pickup code', '備用取餐碼')}</div><div style={{ textDecoration: 'line-through', fontWeight: 700 }}>{b.code}</div><div className="muted small">{t('This code can no longer be checked in.', '此取餐碼已無法核銷。')}</div></div></div></Card>
      <Card><Row icon="food" title={`${L(l.meal)} × 1`} /><Row icon="cal" title={L(l.event)} /></Card>
      <Banner tone="red" icon="alert" title={t(`This counts as 1 no-show (${ns} of 3). After 3, booking is paused for 7 days.`, `這次未領取已計入爽約 1 次（累計 ${ns} / 3）。累計 3 次將暫停預約 7 天。`)} />
    </Screen>
  );
}

export function CollectedMoment() {
  const { state, replace, t, L, dispatch } = useApp(); const b = state.booking; const l = b && state.listings[b.listingId];
  useEffect(() => { dispatch({ type: 'seenCollected' }); navigator.vibrate && navigator.vibrate(120); const i = setTimeout(() => replace('pass'), 2200); return () => clearTimeout(i); }, []);
  if (!l) return null;
  return (
    <div className="screen collected" onClick={() => replace('pass')}>
      <StatusBar dark />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 }}>
        <div className="check-big"><div><Icon n="check" s={48} c="#2D605B" w={3} /></div></div>
        <div style={{ fontSize: 34, fontWeight: 800 }}>{t('Collected!', '已領取！')}</div>
        <div style={{ opacity: .85 }}>{b.collectedAt} · {t(`checked in by ${L(l.org)}`, `由主辦方 ${L(l.org)} 核銷`)}</div>
        <div style={{ background: 'rgba(255,255,255,.14)', borderRadius: 16, padding: '14px 22px', textAlign: 'center' }}><b style={{ fontSize: 20 }}>{L(l.meal)} × 1</b><div className="small" style={{ opacity: .8 }}>{L(l.event)} · {L(place(l.building, l.pin).short)}</div></div>
      </div>
      <div className="small" style={{ textAlign: 'center', paddingBottom: 40, opacity: .8 }}>{t('Showing your pickup record…', '即將顯示領取紀錄…')}</div>
    </div>
  );
}

export function Record() {
  const { state, replace, t, L } = useApp(); const b = state.booking; const l = state.listings[b.listingId];
  return (
    <Screen bottom={<Btn onClick={() => replace('mealCollected')}>{t('Done', '完成')}</Btn>}>
      <Header title={t('Pickup pass', '取餐證')} />
      <div className="banner dark"><Icon n="check" s={18} /><b>{t(`Collected — today ${b.collectedAt}`, `已領取 — 今天 ${b.collectedAt}`)}</b></div>
      <Card>
        <div style={{ alignSelf: 'center', width: 130, height: 130, border: '2px dashed var(--p)', borderRadius: 18, background: 'var(--mint2)', display: 'grid', placeItems: 'center', color: 'var(--p)', fontWeight: 700 }}><div style={{ textAlign: 'center' }}><Icon n="check" s={34} /><div>{t('Checked in', '已核銷')}</div></div></div>
        <KV k={t('Collected at', '領取時間')} v={t(`Today ${b.collectedAt}`, `今天 ${b.collectedAt}`)} />
        <KV k={t('Checked in by', '核銷單位')} v={L(l.org)} />
        <KV k={t('Item', '品項')} v={`${L(l.meal)} × 1`} />
        <KV k={t('Pickup code', '取餐碼')} v={b.code} />
      </Card>
      <Card className="mint"><Row icon="leaf" title={t('You rescued 1 meal', '你救下了 1 份剩食')} sub={t(`${state.impact.meals} meals this semester`, `本學期累計 ${state.impact.meals} 份`)} /></Card>
    </Screen>
  );
}

export function MealCollected() {
  const { state, reset, nav, t, dispatch } = useApp();
  const finish = to => { dispatch({ type: 'finishCollected' }); reset(to); };
  return (
    <Screen bottom={<><Btn onClick={() => { dispatch({ type: 'finishCollected' }); reset('home'); nav('impact'); }}>{t('View impact', '查看我的影響力')}</Btn><Btn kind="secondary" onClick={() => finish('home')}>{t('Explore more meals', '探索更多餐點')}</Btn></>}>
      <div className="empty" style={{ marginTop: 60 }}>
        <div className="circle" style={{ width: 84, height: 84, background: 'var(--mint)' }}><Icon n="check" s={40} w={3} /></div>
        <div className="h2" style={{ fontSize: 26 }}>{t('You rescued a meal!', '你成功拯救了一份餐點！')}</div>
        <div className="muted">{t('The organizer confirmed your pickup. Enjoy your meal.', '主辦方已確認你的領取，請慢用。')}</div>
      </div>
      <div className="stats" style={{ gridTemplateColumns: '1fr 1fr' }}><div className="stat"><div className="stat-v">+10</div><div className="stat-l">{t('eco points', '環保點數')}</div></div><div className="stat"><div className="stat-v">0.7 kg</div><div className="stat-l">{t('CO₂e avoided', '減少 CO₂e')}</div></div></div>
    </Screen>
  );
}

export function JoinWait({ params }) {
  const { state, replace, t, L, dispatch } = useApp(); const l = state.listings[params.id];
  return (
    <Screen bottom={<Btn onClick={async () => { const r = await dispatch({ type: 'joinWaitlist', id: l.id }); if (!r.error) replace('waitStatus'); }}>{t('Join waitlist', '加入候補')}</Btn>}>
      <Header title={t('Join waitlist', '加入候補')} />
      <Card><div className="rowflex"><Food k={l.img} h={56} r={12} style={{ width: 56 }} /><div><b>{L(l.meal)}</b><div className="muted small">{L(l.event)}</div></div></div>
        <KV k={t('People waiting', '目前候補人數')} v={l.waitlist} /><KV k={t('Your position', '你的順位')} v={`#${l.waitlist + 1}`} /></Card>
      <Banner icon="bell" title={t('We’ll notify you when a portion opens.', '有餐點釋出時，我們會通知你。')}>{t('You’ll have 5 minutes to confirm. Leaving the waitlist never counts toward your limit.', '你會有 5 分鐘可以確認。退出候補不計入取消次數。')}</Banner>
    </Screen>
  );
}

export function WaitStatus() {
  const { state, nav, replace, t, L, dispatch } = useApp(); const w = state.waitlist;
  if (!w || w.status !== 'waiting') return <Screen><Header title={t('Waitlist', '候補')} /><div className="empty"><b>{t('You are not on any waitlist', '目前沒有候補中的餐點')}</b></div></Screen>;
  const l = state.listings[w.listingId];
  return (
    <Screen bottom={<><Btn icon="cal" onClick={() => nav('bookings', { tab: 'waitlist' })}>{t('Go to My bookings', '前往我的預約')}</Btn><Btn kind="danger" onClick={async () => { const r = await dispatch({ type: 'leaveWaitlist' }); if (!r.error) replace('bookings', { tab: 'waitlist', left: true }); }}>{t('Leave waitlist', '退出候補')}</Btn></>}>
      <Header title={t('Waitlist', '候補')} />
      {w.offered && <Card className="mint" style={{ alignItems: 'center', textAlign: 'center' }}>
        <Icon n="bell" s={32} />
        <div className="h2">{t('A portion opened for you!', '候補到了！')}</div>
        <div className="muted">{t(`It’s held for you until ${hm(w.offeredUntil)}.`, `餐點為你保留到 ${hm(w.offeredUntil)}。`)}</div>
        <Btn onClick={() => nav('review', { id: l.id })}>{t('Book now', '立即預約')}</Btn></Card>}
      {!w.offered && <Card className="mint" style={{ alignItems: 'center', textAlign: 'center' }}>
        <div style={{ width: 88, height: 88, borderRadius: 99, background: 'var(--p)', color: '#fff', display: 'grid', placeItems: 'center', fontSize: 30, fontWeight: 800 }}>#{w.position}</div>
        <div className="h2">{t(`You're #${w.position} in line`, `你是候補第 ${w.position} 位`)}</div><Pill tone="gray">{t('No meal reserved yet', '尚未保留餐點')}</Pill></Card>}
      <Card><div className="rowflex"><Food k={l.img} h={56} r={12} style={{ width: 56 }} /><div className="grow"><b>{L(l.meal)}</b><div className="muted small">{L(l.event)}</div><div className="muted small">{L(place(l.building, l.pin).short)}</div></div><button className="btn link" onClick={() => nav('pickupLocation', { id: l.id })}>{t('View location', '查看位置')}</button></div>
        <KV k={t('Allergens', '過敏原')} v={L(l.allergens)} /></Card>
      <Card><div className="h3">{t('What happens next', '接下來的流程')}</div>
        <div className="muted">1 · {t('We’ll notify you when a portion becomes available.', '有餐點釋出時，我們會通知你。')}</div>
        <div className="muted">2 · {t(`Open the notification to review and book the meal. Booking closes at ${l.bookBy}.`, `打開通知即可確認並預約餐點，${l.bookBy} 截止。`)}</div>
        <div className="muted">3 · {t('Leaving the waitlist has no penalty and does not count toward your limit.', '退出候補不會受罰，也不計入取消次數。')}</div></Card>
    </Screen>
  );
}
