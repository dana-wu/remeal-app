// x / y = position on the 2400 × 1644 NCCU campus map images in public/img
export const MAP_SIZE = { w: 2400, h: 1644 };
export const BUILDINGS = {
  general: { pin: { en: 'General Bldg', zh: '綜合院館' }, name: { en: 'General Building of Colleges', zh: '綜合院館' }, short: { en: 'General Bldg 270405', zh: '綜合院館 270405' }, campus: 'downhill', x: 723, y: 1095 },
  commerce: { pin: { en: 'Commerce', zh: '商學院' }, name: { en: 'College of Commerce', zh: '商學院' }, short: { en: 'Commerce Bldg · 1F Lobby', zh: '商學院 1F 大廳' }, campus: 'downhill', x: 1126, y: 935 },
  siwei: { pin: { en: 'Si Wei Hall', zh: '四維堂' }, name: { en: 'Si Wei Hall', zh: '四維堂' }, short: { en: 'Si Wei Hall · Lobby', zh: '四維堂 大廳' }, campus: 'downhill', x: 1028, y: 1064 },
  info: { pin: { en: 'Info Bldg', zh: '資訊大樓' }, name: { en: 'Information Building', zh: '資訊大樓' }, short: { en: 'Info Bldg · 1F', zh: '資訊大樓 1F' }, campus: 'downhill', x: 893, y: 899 },
};

// A listing's pickup place: one of the old BUILDINGS keys (listings made before map pins), or the text the organizer
// typed plus an optional map pin { campus, x, y }. custom = no spot on the map.
export const place = (k, pin) => BUILDINGS[k] || { custom: !pin, pin: { en: k, zh: k }, name: { en: k, zh: k }, short: { en: k, zh: k }, ...(pin ? { campus: pin.campus, x: pin.x, y: pin.y } : {}) };
export const placeKey = (k, pin) => (BUILDINGS[k] || !pin ? k : `${pin.campus}:${pin.x}:${pin.y}:${k}`);
export const MAP_CENTER = { downhill: { x: 930, y: 1000 }, uphill: { x: 1300, y: 900 } };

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
    building: '', pin: null, total: 10, date: ymd(inOneHour), bookBy: hm(inOneHour), img: 'bento', veg: false,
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
  ['東南亞語文學系', 'Southeast Asian Languages'], ['數位內容與科技學士學位學程', 'Digital Content and Technologies'], ['電子物理學士學位學程', 'Electronic Physics'], ['人工智慧應用學士學位學程', 'AI Applications'],
  ['國際學院', 'International College'], ['其他', 'Other'],
];
// Digits 4–6 of an NCCU student ID → department (the Chinese name, as in DEPARTMENTS).
// Codes from NCCU's unit list (schwebap.nccu.edu.tw/pawb01/selPrj.aspx) and the registrar's code table
// (aca.nccu.edu.tw/download/rulesdata/912fired.pdf): bachelor's = x0x, master's/PhD = the same department + 50.
// The College of Communication's departments map to 傳播學院 to match DEPARTMENTS.
// Institutes not in DEPARTMENTS, and unknown codes, leave the department empty.
export const DEPT_CODES = {
  101: '中國文學系', 102: '教育學系', 103: '歷史學系', 104: '哲學系',
  202: '政治學系', 203: '外交學系', 204: '社會學系', 205: '財政學系', 206: '公共行政學系', 207: '地政學系', 208: '經濟學系', 209: '民族學系',
  301: '國際經營與貿易學系', 302: '金融學系', 303: '會計學系', 304: '統計學系', 305: '企業管理學系', 306: '資訊管理學系', 307: '財務管理學系', 308: '風險管理與保險學系',
  401: '傳播學院', 402: '傳播學院', 403: '傳播學院', 404: '傳播學院', 405: '傳播學院',
  501: '英國語文學系', 502: '阿拉伯語文學系', 504: '斯拉夫語文學系', 506: '日本語文學系', 507: '韓國語文學系', 508: '土耳其語文學系', 509: '歐洲語文學系', 510: '東南亞語文學系',
  601: '法律學系',
  701: '應用數學系', 702: '心理學系', 703: '資訊科學系', 781: '數位內容與科技學士學位學程', 782: '電子物理學士學位學程', 783: '人工智慧應用學士學位學程',
  // master's / PhD
  151: '中國文學系', 152: '教育學系', 153: '歷史學系', 154: '哲學系',
  252: '政治學系', 253: '外交學系', 254: '社會學系', 255: '財政學系', 256: '公共行政學系', 257: '地政學系', 258: '經濟學系', 259: '民族學系',
  351: '國際經營與貿易學系', 352: '金融學系', 353: '會計學系', 354: '統計學系', 355: '企業管理學系', 356: '資訊管理學系', 357: '財務管理學系', 358: '風險管理與保險學系',
  451: '傳播學院', 452: '傳播學院', 453: '傳播學院',
  551: '英國語文學系', 554: '斯拉夫語文學系', 556: '日本語文學系',
  651: '法律學系',
  751: '應用數學系', 752: '心理學系', 753: '資訊科學系',
};
export const deptFromStudentId = id => DEPT_CODES[String(id || '').slice(3, 6)] || '';
export const deptName =(zh, lang) => { const d = DEPARTMENTS.find(x => x[0] === zh); return lang === 'zh' || !d ? zh : d[1]; };
