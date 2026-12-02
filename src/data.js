// x / y = position on the 2400 × 1644 NCCU campus map images in public/img
export const MAP_SIZE = { w: 2400, h: 1644 };
export const BUILDINGS = {
  // ── 山下校區 (downhill) ──
  general: {
    pin: { en: 'General Bldg', zh: '綜合院館' },
    name: { en: 'General Building of Colleges', zh: '綜合院館' },
    short: { en: 'General Bldg 270405', zh: '綜合院館 270405' },
    campus: 'downhill', x: 723, y: 1095,
    keywords: ['綜合院館', '綜院', '南棟', '北棟', '270', '271']
  },
  commerce: {
    pin: { en: 'Commerce', zh: '商學院' },
    name: { en: 'College of Commerce', zh: '商學院' },
    short: { en: 'Commerce Bldg · 1F Lobby', zh: '商學院 1F 大廳' },
    campus: 'downhill', x: 1126, y: 935,
    keywords: ['商學院', '商院', '玉山廳', '國際廳', '260', '261']
  },
  siwei: {
    pin: { en: 'Si Wei Hall', zh: '四維堂' },
    name: { en: 'Si Wei Hall', zh: '四維堂' },
    short: { en: 'Si Wei Hall · Lobby', zh: '四維堂 大廳' },
    campus: 'downhill', x: 1028, y: 1064,
    keywords: ['四維堂', '四維']
  },
  info: {
    pin: { en: 'Info Bldg', zh: '資訊大樓' },
    name: { en: 'Information Building', zh: '資訊大樓' },
    short: { en: 'Info Bldg · 1F', zh: '資訊大樓 1F' },
    campus: 'downhill', x: 893, y: 899,
    keywords: ['資訊大樓', '資訊', '140']
  },
  admin: {
    pin: { en: 'Admin Bldg', zh: '行政大樓' },
    name: { en: 'Administration Building', zh: '行政大樓' },
    short: { en: 'Admin Bldg · 1F', zh: '行政大樓 1F' },
    campus: 'downhill', x: 960, y: 985,
    keywords: ['行政大樓', '行政', '校門口', '羅馬廣場']
  },
  daxian: {
    pin: { en: 'Dah Hsian Library', zh: '達賢圖書館' },
    name: { en: 'Dah Hsian Seetoo Library', zh: '達賢圖書館' },
    short: { en: 'Dah Hsian Library · 1F', zh: '達賢圖書館 1F' },
    campus: 'downhill', x: 1680, y: 1180,
    keywords: ['達賢', '達賢圖書館', '湖濱']
  },
  // ── 山上校區 (uphill) ──
  daren: {
    pin: { en: 'Da-Ren Bldg', zh: '大仁樓' },
    name: { en: 'Da-Ren Building', zh: '大仁樓' },
    short: { en: 'Da-Ren Bldg · 2F', zh: '大仁樓 2F' },
    campus: 'uphill', x: 1120, y: 780,
    keywords: ['大仁樓', '大仁', '200']
  },
  daofan: {
    pin: { en: 'Dao-Fan Bldg', zh: '道藩樓' },
    name: { en: 'Dao-Fan Building', zh: '道藩樓' },
    short: { en: 'Dao-Fan Bldg · 1F', zh: '道藩樓 1F' },
    campus: 'uphill', x: 1350, y: 710,
    keywords: ['道藩樓', '道藩', '210']
  },
  bainian: {
    pin: { en: 'Bai-Nian Bldg', zh: '百年樓' },
    name: { en: 'Bai-Nian Building', zh: '百年樓' },
    short: { en: 'Bai-Nian Bldg · 1F', zh: '百年樓 1F' },
    campus: 'uphill', x: 1580, y: 890,
    keywords: ['百年樓', '百年', '330']
  },
  jitao: {
    pin: { en: 'Ji-Tao Bldg', zh: '季陶樓' },
    name: { en: 'Ji-Tao Building', zh: '季陶樓' },
    short: { en: 'Ji-Tao Bldg · 1F', zh: '季陶樓 1F' },
    campus: 'uphill', x: 1490, y: 980,
    keywords: ['季陶樓', '季陶', '340']
  }
};

// ── 自動從主辦方自由填寫的地點字串，偵測對應大樓與地圖 (x, y) 座標 ──
export function detectBuildingFromText(rawText = '') {
  const clean = String(rawText).trim().toLowerCase();
  if (!clean) return { matched: false, key: 'general', building: BUILDINGS.general };

  for (const [key, b] of Object.entries(BUILDINGS)) {
    const hit = (b.keywords || []).some(kw => clean.includes(kw.toLowerCase()));
    if (hit) {
      return { matched: true, key, building: b };
    }
  }
  return { matched: false, key: 'admin', building: BUILDINGS.admin };
}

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
    building: 'general', customLocation: '', total: 10, date: ymd(inOneHour), bookBy: hm(inOneHour), img: 'bento', veg: false,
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