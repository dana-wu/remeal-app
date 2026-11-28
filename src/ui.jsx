import { useState } from 'react';
import { ICONS } from './icons.js';
import { useApp } from './store.jsx';

export function Icon({ n, s = 20, c = 'currentColor', w = 2, style }) {
  return <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" style={style} aria-hidden dangerouslySetInnerHTML={{ __html: ICONS[n] || '' }} />;
}

export const Logo = ({ s = 40 }) => <img src="./img/logo.svg" width={s} height={s * 227 / 240} alt="re:meal" />;

export function Food({ k, h = 140, r = 14, style }) {
  // tries .png, then .jpg, then falls back to a placeholder
  const [ext, setExt] = useState(0); const EXT = ['png', 'jpg'];
  if (!k || ext >= EXT.length) return <div className="food-ph" style={{ height: h, borderRadius: r, ...style }}><Icon n="food" s={Math.min(36, h / 3)} c="#2D605B" /></div>;
  return <img className="food" src={`./img/${k}.${EXT[ext]}`} onError={() => setExt(e => e + 1)} style={{ height: h, borderRadius: r, ...style }} alt="" />;
}

export function StatusBar({ dark }) {
  return (
    <div className={'statusbar' + (dark ? ' dark' : '')}>
      <span>9:41</span>
      <span className="sb-icons" aria-hidden>
        <svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor"><rect x="0" y="8" width="3" height="4" rx="1" /><rect x="5" y="5.5" width="3" height="6.5" rx="1" /><rect x="10" y="3" width="3" height="9" rx="1" /><rect x="15" y="0" width="3" height="12" rx="1" /></svg>
        <svg width="16" height="12" viewBox="0 0 16 12" fill="currentColor"><path d="M8 2.2c2.3 0 4.4.9 6 2.4l1.4-1.5A10.6 10.6 0 0 0 8 .1 10.6 10.6 0 0 0 .6 3.1L2 4.6a8.6 8.6 0 0 1 6-2.4Z" /><path d="M8 5.9c1.3 0 2.5.5 3.4 1.3l1.4-1.5A7 7 0 0 0 8 3.8a7 7 0 0 0-4.8 1.9l1.4 1.5c.9-.8 2.1-1.3 3.4-1.3Z" /><path d="M8 9.4 10 7.4a2.9 2.9 0 0 0-4 0Z" transform="translate(0 1.6)" /></svg>
        <svg width="26" height="12" viewBox="0 0 26 12" fill="none"><rect x=".5" y=".5" width="22" height="11" rx="3.2" stroke="currentColor" opacity=".4" /><rect x="2" y="2" width="19" height="8" rx="2" fill="currentColor" /><path d="M24 4v4a2 2 0 0 0 0-4Z" fill="currentColor" opacity=".4" /></svg>
      </span>
    </div>
  );
}

export function Globe() {
  const { dispatch } = useApp();
  return <button className="icon-btn" aria-label="Language" onClick={() => dispatch({ type: 'lang' })}><Icon n="globe" s={18} /></button>;
}

export function Header({ title, back = true, right, onBack }) {
  const { back: goBack } = useApp();
  return (
    <div className="header">
      {back ? <button className="icon-btn" aria-label="Back" onClick={onBack || goBack}><Icon n="back" s={20} /></button> : <span className="hdr-sp" />}
      <h1>{title}</h1>
      {right ?? <Globe />}
    </div>
  );
}

export function Screen({ children, bottom, tabs, bg, dark, className = '' }) {
  return (
    <div className={'screen ' + className} style={bg ? { background: bg } : undefined}>
      <StatusBar dark={dark} />
      <div className="scroll">{children}</div>
      {bottom && <div className="bottom-bar">{bottom}</div>}
      {tabs}
    </div>
  );
}

export function Btn({ children, kind = 'primary', icon, onClick, disabled, small, style }) {
  return <button className={`btn ${kind}${small ? ' small' : ''}`} onClick={onClick} disabled={disabled} style={style}>{icon && <Icon n={icon} s={18} />}{children}</button>;
}

export const Card = ({ children, className = '', onClick, style }) => <div className={'card ' + className + (onClick ? ' tap' : '')} onClick={onClick} style={style}>{children}</div>;
export const Pill = ({ children, tone = 'mint', icon }) => <span className={'pill ' + tone}>{icon && <Icon n={icon} s={13} />}{children}</span>;
export const Section = ({ children }) => <div className="section-label">{children}</div>;

export function Row({ icon, title, sub, right, onClick, danger }) {
  return (
    <div className={'row' + (onClick ? ' tap' : '')} onClick={onClick}>
      {icon && <span className={'row-ic' + (danger ? ' danger' : '')}><Icon n={icon} s={18} /></span>}
      <div className="row-txt"><div className={'row-title' + (danger ? ' danger' : '')}>{title}</div>{sub && <div className="row-sub">{sub}</div>}</div>
      {right !== undefined ? right : onClick && <Icon n="right" s={18} c="#8A9B97" />}
    </div>
  );
}

export const Toggle = ({ on, onChange }) => <button role="switch" aria-checked={on} className={'toggle' + (on ? ' on' : '')} onClick={e => { e.stopPropagation(); onChange(); }}><span /></button>;

export function Segmented({ items, value, onChange }) {
  return <div className="seg">{items.map(([k, label]) => <button key={k} className={value === k ? 'on' : ''} onClick={() => onChange(k)}>{label}</button>)}</div>;
}

export function Sheet({ children, onClose }) {
  return <div className="sheet-wrap" onClick={onClose}><div className="sheet" onClick={e => e.stopPropagation()}><div className="grabber" />{children}</div></div>;
}

export function Stat({ label, value, tone }) {
  return <div className={'stat ' + (tone || '')}><div className="stat-l">{label}</div><div className="stat-v">{value}</div></div>;
}

export function KV({ k, v, strong }) {
  return <div className="kv"><span>{k}</span><b className={strong || ''}>{v}</b></div>;
}

export function Banner({ tone = 'mint', icon = 'check', title, children }) {
  return <div className={'banner ' + tone}><Icon n={icon} s={18} /><div><b>{title}</b>{children && <div className="banner-sub">{children}</div>}</div></div>;
}

export function StudentTabs({ active }) {
  const { reset, t, state } = useApp();
  const booked = state.booking && state.booking.status === 'reserved';
  const tabs = [['home', 'home', t('Home', '首頁')], ['map', 'map', t('Map', '地圖')], ['bookings', 'cal', t('Bookings', '預約')], ['profile', 'user', t('Profile', '我的')]];
  return <nav className="tabbar">{tabs.map(([k, ic, label]) => <button key={k} className={active === k ? 'on' : ''} onClick={() => reset(k === 'home' && booked ? 'home' : k)}><span className="tab-ic"><Icon n={ic} s={20} /></span>{label}</button>)}</nav>;
}

export function OrgTabs({ active }) {
  const { reset, t } = useApp();
  const tabs = [['listings', 'list', t('Listings', '活動')], ['scan', 'scan', t('Scan', '掃描')], ['orgProfile', 'user', t('Profile', '我的')]];
  return <nav className="tabbar">{tabs.map(([k, ic, label]) => <button key={k} className={active === k ? 'on' : ''} onClick={() => reset(k)}><span className="tab-ic"><Icon n={ic} s={20} /></span>{label}</button>)}</nav>;
}

// Deterministic QR-like pattern (visual only)
export function QR({ code, size = 168 }) {
  const n = 25; let seed = [...code].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 2 ** 32);
  const cells = [];
  const finder = (x, y) => (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let on;
    if (finder(x, y)) { const fx = x % (n - 7) === x ? x : x - (n - 7), fy = y >= n - 7 ? y - (n - 7) : y; const lx = x >= n - 7 ? x - (n - 7) : fx; on = lx === 0 || lx === 6 || fy === 0 || fy === 6 || (lx >= 2 && lx <= 4 && fy >= 2 && fy <= 4); }
    else on = rnd() > 0.52;
    if (on) cells.push(<rect key={x + '-' + y} x={x} y={y} width="1.02" height="1.02" />);
  }
  return <svg width={size} height={size} viewBox={`-1 -1 ${n + 2} ${n + 2}`} fill="#14302C" shapeRendering="crispEdges" aria-label="QR code">{cells}</svg>;
}
