// x / y = position on the 2400 × 1644 NCCU campus map images in public/img
export const MAP_SIZE = { w: 2400, h: 1644 };
// Buildings an organizer can pick on the map. box = [x1, y1, x2, y2] tap area, given on the 1600-px-wide map and
// scaled to the 2400-px images. x / y = where the pin points: the middle of the box's top edge, so the pin doesn't hide the building.
// `short` on the first four keeps the text of listings saved before buildings could be picked.
const B = (campus, en, zh, pinEn, pinZh, box, extra = {}) => ({ campus, name: { en, zh }, pin: { en: pinEn, zh: pinZh }, box: box.map(n => Math.round(n * 1.5)),
  x: Math.round((box[0] + box[2]) * 0.75), y: Math.round(box[1] * 1.5) + 4, ...extra });
export const BUILDINGS = {
  // downhill
  general: B('downhill', 'General Building of Colleges', '綜合院館', 'General Bldg', '綜合院館', [430, 700, 520, 790], { short: { en: 'General Bldg 270405', zh: '綜合院館 270405' } }),
  commerce: B('downhill', 'College of Commerce', '商學院', 'Commerce', '商學院', [725, 600, 770, 645], { short: { en: 'Commerce Bldg · 1F Lobby', zh: '商學院 1F 大廳' } }),
  siwei: B('downhill', 'Si Wei Hall', '四維堂', 'Si Wei Hall', '四維堂', [658, 695, 712, 740], { short: { en: 'Si Wei Hall · Lobby', zh: '四維堂 大廳' } }),
  info: B('downhill', 'Information Building', '資訊大樓', 'Info Bldg', '資訊大樓', [568, 582, 618, 615], { short: { en: 'Info Bldg · 1F', zh: '資訊大樓 1F' } }),
  yixian: B('downhill', 'Yi Xian Building', '逸仙樓', 'Yi Xian', '逸仙樓', [768, 582, 808, 615]),
  jhixi: B('downhill', 'Jhi Xi Building', '志希樓', 'Jhi Xi', '志希樓', [685, 582, 722, 615]),
  guofu: B('downhill', 'Guo Fu Building', '果夫樓', 'Guo Fu', '果夫樓', [628, 582, 668, 615]),
  jiying: B('downhill', 'Ji Ying Building', '集英樓', 'Ji Ying', '集英樓', [468, 580, 560, 615]),
  dazhi: B('downhill', 'Da Zhi Building', '大智樓', 'Da Zhi', '大智樓', [400, 582, 465, 612]),
  daren: B('downhill', 'Da Ren Building', '大仁樓', 'Da Ren', '大仁樓', [400, 624, 465, 650]),
  dayong: B('downhill', 'Da Yong Building', '大勇樓', 'Da Yong', '大勇樓', [400, 660, 470, 688]),
  journalism: B('downhill', 'Journalism Building', '新聞館', 'Journalism', '新聞館', [515, 618, 565, 650]),
  computer: B('downhill', 'Computer Center', '電子計算機中心', 'Computer Ctr', '計中', [570, 617, 650, 645]),
  research: B('downhill', 'Research Building', '研究大樓', 'Research', '研究大樓', [700, 537, 745, 568]),
  syuesih: B('downhill', 'Syue Sih Building', '學思樓', 'Syue Sih', '學思樓', [760, 537, 800, 568]),
  clubs: B('downhill', 'Student Club Center', '樂活館', 'Club Center', '樂活館', [595, 548, 628, 575]),
  health: B('downhill', 'Health Center', '健康中心', 'Health Ctr', '健康中心', [705, 488, 770, 515]),
  admin: B('downhill', 'Administration Building', '行政大樓', 'Admin Bldg', '行政大樓', [580, 695, 645, 765]),
  library: B('downhill', 'Main Library', '中正圖書館', 'Main Library', '中正圖書館', [718, 690, 790, 770]),
  fengyu: B('downhill', 'Feng Yu Building', '風雩樓', 'Feng Yu', '風雩樓', [655, 740, 720, 775]),
  romansq: B('downhill', 'Roman Square', '扇形廣場', 'Roman Sq.', '扇形廣場', [505, 662, 575, 690]),
  gym: B('downhill', 'Gymnasium', '體育館', 'Gym', '體育館', [470, 830, 560, 890]),
  swim: B('downhill', 'Swimming Pool', '游泳館', 'Pool', '游泳館', [850, 740, 925, 785]),
  plum: B('downhill', 'Plum Garden', '李園', 'Plum Garden', '李園', [880, 660, 935, 695]),
  jingtang: B('downhill', 'Jing Tang Building', '井塘樓', 'Jing Tang', '井塘樓', [935, 695, 1000, 735]),
  socialsci: B('downhill', 'Social Sciences Information Center', '社資中心', 'Social Sci. Ctr', '社資中心', [985, 655, 1140, 695]),
  dahsian: B('downhill', 'Dah Hsian Library', '達賢圖書館', 'Dah Hsian Lib.', '達賢圖書館', [930, 345, 1000, 410]),
  ihouse: B('downhill', 'International House (I-House)', '國際學人暨學生會館', 'I-House', '國際會館', [495, 240, 560, 290]),
  // uphill
  comm: B('uphill', 'College of Communication', '傳播學院', 'Communication', '傳播學院', [760, 325, 830, 385]),
  daofan: B('uphill', 'Dao Fan Building', '道藩樓', 'Dao Fan', '道藩樓', [705, 375, 765, 410]),
  auditorium: B('uphill', 'Art Culture Center Auditorium', '藝文中心大禮堂', 'Auditorium', '大禮堂', [575, 465, 640, 510]),
  artcenter: B('uphill', 'Art Culture Center', '藝文中心', 'Art Center', '藝文中心', [505, 545, 575, 600]),
  bainian: B('uphill', 'Bai Nian Building', '百年樓', 'Bai Nian', '百年樓', [715, 495, 790, 540]),
  jitao: B('uphill', 'Ji Tao Building', '季陶樓', 'Ji Tao', '季陶樓', [660, 555, 730, 595]),
  intl: B('uphill', 'International Building', '國際大樓', 'Intl Bldg', '國際大樓', [580, 600, 665, 640]),
  zq9caf: B('uphill', 'Zi Qiang Cafeteria', '自強九舍餐廳', 'Zi Qiang Cafe', '自強餐廳', [520, 770, 610, 810]),
  incub: B('uphill', 'Research & Innovation-Incubation Center', '研究暨創新育成總中心', 'Incubation Ctr', '育成中心', [910, 700, 990, 800]),
};

// The building under a tap on the map (a little slack around each box; the smallest box wins), or null.
export function buildingAt(campus, x, y, slack = 18) {
  let best = null, bestArea = Infinity;
  for (const [k, b] of Object.entries(BUILDINGS)) {
    if (b.campus !== campus) continue;
    const [x1, y1, x2, y2] = b.box;
    if (x < x1 - slack || x > x2 + slack || y < y1 - slack || y > y2 + slack) continue;
    const area = (x2 - x1) * (y2 - y1); if (area < bestArea) { best = k; bestArea = area; }
  }
  return best;
}

// Floor / room the organizer typed (both optional): "2" → "2F", "260" → "Room 260" / "260 教室".
const floorTxt = f => { f = (f || '').trim(); return !f ? '' : /^\d+$/.test(f) ? `${f}F` : f; };
const roomTxt = (r, zh) => { r = (r || '').trim(); return !r ? '' : /^\d+$/.test(r) ? (zh ? `${r} 教室` : `Room ${r}`) : r; };
export const withDetail = (name, pin) => ({
  en: [name.en, floorTxt(pin && pin.floor), roomTxt(pin && pin.room, false)].filter(Boolean).join(' · '),
  zh: [name.zh, floorTxt(pin && pin.floor), roomTxt(pin && pin.room, true)].filter(Boolean).join(' '),
});

// A listing's pickup place. Three kinds:
//  · an old BUILDINGS key in `building` (listings made before map pins)
//  · pin.b = a building picked on the map (+ optional pin.floor / pin.room)
//  · free text in `building` plus an optional map pin { campus, x, y }. custom = no spot on the map.
export const place = (k, pin) => {
  if (BUILDINGS[k]) return { key: k, ...BUILDINGS[k], short: BUILDINGS[k].short || BUILDINGS[k].name };
  const bk = pin && pin.b && BUILDINGS[pin.b];
  if (bk) return { key: pin.b, ...bk, short: withDetail(bk.name, pin) };
  const txt = { en: k, zh: k };
  const near = pinnedBuilding(pin); // pinned before buildings could be picked: use the building under the pin, keep the typed text
  if (near) return { key: near, ...BUILDINGS[near], short: withDetail(txt, pin) };
  return { custom: !pin, pin: txt, name: txt, short: withDetail(txt, pin), ...(pin ? { campus: pin.campus, x: pin.x, y: pin.y } : {}) };
};
// Listings at the same building share one pin on the student map.
export const placeKey = (k, pin) => (BUILDINGS[k] ? k : pin && pin.b && BUILDINGS[pin.b] ? pin.b : pinnedBuilding(pin) || (!pin ? k : `${pin.campus}:${pin.x}:${pin.y}:${k}`));
function pinnedBuilding(pin) { return pin && !pin.b && pin.campus ? buildingAt(pin.campus, pin.x, pin.y) : null; }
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
    building: '', pin: null, floor: '', room: '', total: 10, date: ymd(inOneHour), bookBy: hm(inOneHour), img: 'bento', veg: false,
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
// Short department names for tight spots like the leaderboard table.
const DEPT_SHORT = {
  資訊管理學系: ['資管系', 'MIS'], 財務管理學系: ['財管系', 'Finance'], 企業管理學系: ['企管系', 'BA'], 會計學系: ['會計系', 'Accounting'],
  金融學系: ['金融系', 'Banking'], 國際經營與貿易學系: ['國貿系', 'IB'], 統計學系: ['統計系', 'Statistics'], 風險管理與保險學系: ['風管系', 'RMI'],
  經濟學系: ['經濟系', 'Economics'], 財政學系: ['財政系', 'Public Finance'], 公共行政學系: ['公行系', 'Public Admin'], 地政學系: ['地政系', 'Land Econ'],
  政治學系: ['政治系', 'PoliSci'], 社會學系: ['社會系', 'Sociology'], 民族學系: ['民族系', 'Ethnology'], 外交學系: ['外交系', 'Diplomacy'],
  法律學系: ['法律系', 'Law'], 中國文學系: ['中文系', 'Chinese Lit'], 歷史學系: ['歷史系', 'History'], 哲學系: ['哲學系', 'Philosophy'], 教育學系: ['教育系', 'Education'],
  心理學系: ['心理系', 'Psychology'], 應用數學系: ['應數系', 'Math'], 資訊科學系: ['資科系', 'CS'], 傳播學院: ['傳院', 'Comm'],
  英國語文學系: ['英文系', 'English'], 日本語文學系: ['日文系', 'Japanese'], 韓國語文學系: ['韓文系', 'Korean'], 歐洲語文學系: ['歐文系', 'European Lang'],
  斯拉夫語文學系: ['斯語系', 'Slavic'], 阿拉伯語文學系: ['阿語系', 'Arabic'], 土耳其語文學系: ['土語系', 'Turkish'], 東南亞語文學系: ['東南亞系', 'SE Asian'],
  數位內容與科技學士學位學程: ['數位內容', 'DCT'], 電子物理學士學位學程: ['電物學程', 'EP'], 人工智慧應用學士學位學程: ['AI 學程', 'AI'], 國際學院: ['國際學院', 'Intl College'],
};
export const deptShort = (zh, lang) => { const d = DEPT_SHORT[zh]; return d ? d[lang === 'zh' ? 0 : 1] : deptName(zh, lang); };
