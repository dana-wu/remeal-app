// x / y = position on the 2400 × 1644 NCCU campus map images in public/img
export const MAP_SIZE = { w: 2400, h: 1644 };
export const BUILDINGS = {
  general: { pin: { en: 'General Bldg', zh: '綜合院館' }, name: { en: 'General Building of Colleges', zh: '綜合院館' }, short: { en: 'General Bldg 270405', zh: '綜合院館 270405' }, campus: 'downhill', x: 723, y: 1095 },
  commerce: { pin: { en: 'Commerce', zh: '商學院' }, name: { en: 'College of Commerce', zh: '商學院' }, short: { en: 'Commerce Bldg · 1F Lobby', zh: '商學院 1F 大廳' }, campus: 'downhill', x: 1126, y: 935 },
  siwei: { pin: { en: 'Si Wei Hall', zh: '四維堂' }, name: { en: 'Si Wei Hall', zh: '四維堂' }, short: { en: 'Si Wei Hall · Lobby', zh: '四維堂 大廳' }, campus: 'downhill', x: 1028, y: 1064 },
  info: { pin: { en: 'Info Bldg', zh: '資訊大樓' }, name: { en: 'Information Building', zh: '資訊大樓' }, short: { en: 'Info Bldg · 1F', zh: '資訊大樓 1F' }, campus: 'downhill', x: 893, y: 899 },
};

// A listing's pickup place: one of BUILDINGS, or text the organizer typed (no map pin)
export const place = k => BUILDINGS[k] || { custom: true, pin: { en: k, zh: k }, name: { en: k, zh: k }, short: { en: k, zh: k } };

// ── time helpers (all times shown in Taiwan time) ──
const TZ = 'Asia/Taipei';
export const hm = d => (d == null ? '' : new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(d)));
export const ymd = d => new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(d));
export const md = d => new Intl.DateTimeFormat('en-US', { timeZone: TZ, month: 'numeric', day: 'numeric' }).format(new Date(d)).replace(/\//, '/');
export const tpe = (date, time) => new Date(`${date}T${time}:00+08:00`); // "2026-11-30", "18:30" → Date
export const nowHM = () => hm(Date.now());
export const addMin = (t, m) => { const [h, mm] = t.split(':').map(Number); const x = h * 60 + mm + m; return `${String(Math.floor(x / 60) % 24).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };
export function semesterStart(now = new Date()) {
  const [y, m] = ymd(now).split('-').map(Number);
  return m >= 8 ? tpe(`${y}-08-01`, '00:00') : m >= 2 ? tpe(`${y}-02-01`, '00:00') : tpe(`${y - 1}-08-01`, '00:00');
}
export function semesterName(lang, now = new Date()) {
  const [y, m] = ymd(now).split('-').map(Number);
  const fall = m >= 8 || m < 2; const yr = m < 2 ? y - 1 : y;
  return lang === 'zh' ? `${yr} ${fall ? '秋季' : '春季'}` : `${fall ? 'Fall' : 'Spring'} ${yr}`;
}

export const counts = l => {
  const reserved = l.reservedCount || 0, collected = l.collectedCount || 0, offered = l.offeredCount || 0;
  return { reserved, collected, offered, available: Math.max(0, l.total - reserved - collected - offered) };
};

export const KG_PER_MEAL = 0.7;
export const PHOTOS = ['bento', 'sandwich', 'salad', 'riceball', 'fruit'];

export const blankListing = () => {
  const inOneHour = new Date(Date.now() + 60 * 60 * 1000);
  return {
    event: { en: '', zh: '' }, meal: { en: '', zh: '' }, allergens: { en: '', zh: '' }, storage: { en: 'Keep chilled', zh: '冷藏保存' },
    building: 'general', total: 10, date: ymd(inOneHour), bookBy: hm(inOneHour), img: 'bento', veg: false,
  };
};

export const DEPARTMENTS = [
  ['資訊管理學系', 'MIS'], ['財務管理學系', 'Finance'], ['企業管理學系', 'Business Administration'], ['會計學系', 'Accounting'],
  ['金融學系', 'Money and Banking'], ['國際經營與貿易學系', 'International Business'], ['統計學系', 'Statistics'], ['風險管理與保險學系', 'Risk Management and Insurance'],
  ['經濟學系', 'Economics'], ['財政學系', 'Public Finance'], ['公共行政學系', 'Public Administration'], ['地政學系', 'Land Economics'],
  ['政治學系', 'Political Science'], ['社會學系', 'Sociology'], ['民族學系', 'Ethnology'], ['外交學系', 'Diplomacy'],
  ['法律學系', 'Law'], ['中國文學系', 'Chinese Literature'], ['歷史學系', 'History'], ['哲學系', 'Philosophy'], ['教育學系', 'Education'],
  ['心理學系', 'Psychology'], ['應用數學系', 'Mathematical Sciences'], ['資訊科學系', 'Computer Science'],
  ['傳播學院', 'College of Communication'], ['英國語文學系', 'English'], ['日本語文學系', 'Japanese'], ['韓國語文學系', 'Korean'],
  ['歐洲語文學系', 'European Languages'], ['斯拉夫語文學系', 'Slavic Languages'], ['阿拉伯語文學系', 'Arabic'], ['土耳其語文學系', 'Turkish'],
  ['國際學院', 'International College'], ['其他', 'Other'],
];
export const deptName = (zh, lang) => { const d = DEPARTMENTS.find(x => x[0] === zh); return lang === 'zh' || !d ? zh : d[1]; };
