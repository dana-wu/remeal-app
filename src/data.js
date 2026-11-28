// Seed data — mirrors the numbers used in the Figma prototype.
// x / y = position on the 2400 × 1644 NCCU campus map images in public/img
export const MAP_SIZE = { w: 2400, h: 1644 };
export const BUILDINGS = {
  general: { pin: { en: 'General Bldg', zh: '綜合院館' }, name: { en: 'General Building of Colleges', zh: '綜合院館' }, short: { en: 'General Bldg 270405', zh: '綜合院館 270405' }, campus: 'downhill', x: 723, y: 1095 },
  commerce: { pin: { en: 'Commerce', zh: '商學院' }, name: { en: 'College of Commerce', zh: '商學院' }, short: { en: 'Commerce Bldg · 1F Lobby', zh: '商學院 1F 大廳' }, campus: 'downhill', x: 1126, y: 935 },
  siwei: { pin: { en: 'Si Wei Hall', zh: '四維堂' }, name: { en: 'Si Wei Hall', zh: '四維堂' }, short: { en: 'Si Wei Hall · Lobby', zh: '四維堂 大廳' }, campus: 'downhill', x: 1028, y: 1064 },
  info: { pin: { en: 'Info Bldg', zh: '資訊大樓' }, name: { en: 'Information Building', zh: '資訊大樓' }, short: { en: 'Info Bldg · 1F', zh: '資訊大樓 1F' }, campus: 'downhill', x: 893, y: 899 },
};

const people = (letters, status, from = 0) => letters.split('').map((l, i) => ({
  id: `${status}-${l}`, name: { en: `Student ${l}`, zh: `學生 ${l}` }, code: `RM-2611-${String(1185 + (from + i) * 377).slice(-4)}`,
  status, arrive: ['18:20', '18:25', '18:30', '18:10', '18:15'][i % 5], extended: i === 1,
}));

export const MY_CODE = 'RM-2611-0472';

export function seedState() {
  return {
    lang: 'zh', role: null, verified: false, accessibility: true,
    listings: {
      debate: {
        id: 'debate', owner: 'debate', img: 'bento', building: 'general', veg: true,
        event: { en: 'Autumn Debate Finals Reception', zh: '秋季辯論決賽餐會' }, org: { en: 'NCCU Debate Club', zh: '政大辯論社' },
        meal: { en: 'Vegetarian bento', zh: '素食便當' }, allergens: { en: 'Soy · Gluten', zh: '大豆 · 麩質' },
        total: 20, bookBy: '18:30', storage: { en: 'Keep at room temperature', zh: '常溫保存' },
        reservations: [...people('BCDEFGHI', 'reserved'), ...people('JKLM', 'collected', 8)], waitlist: 0,
      },
      finance: {
        id: 'finance', owner: 'finance', img: 'sandwich', building: 'commerce', veg: false,
        event: { en: 'Finance Forum Lunch', zh: '金融論壇午餐' }, org: { en: 'NCCU Finance Society', zh: '政大金融研究社' },
        meal: { en: 'Chicken sandwich', zh: '雞肉三明治' }, allergens: { en: 'Egg · Milk · Gluten', zh: '蛋 · 牛奶 · 麩質' },
        total: 24, bookBy: '13:30', storage: { en: 'Keep chilled', zh: '冷藏保存' },
        reservations: people('ABCDEFGHIJKLMNOPQRSTUVWX', 'reserved').map((r, i) => ({ ...r, id: 'f' + i })), waitlist: 4,
      },
      hackathon: {
        id: 'hackathon', owner: 'coding', img: 'salad', building: 'info', veg: true,
        event: { en: 'Hackathon Wrap-up', zh: '黑客松成果分享會' }, org: { en: 'NCCU Coding Club', zh: '政大程式設計社' },
        meal: { en: 'Garden salad', zh: '田園沙拉' }, allergens: { en: 'Nuts', zh: '堅果' },
        total: 5, bookBy: '17:30', storage: { en: 'Keep chilled', zh: '冷藏保存' }, reservations: [], waitlist: 0,
      },
    },
    order: ['debate', 'finance', 'hackathon'],
    booking: null, // { listingId, code, status: reserved|collected|cancelled, bookedAt, arrive, pickupBy, collectedAt }
    waitlist: null, // { listingId, position, status: waiting|left }
    lateCancels: 1,
    history: [{ id: 'fruit', img: 'fruit', meal: { en: 'Fruit cup', zh: '水果杯' }, event: { en: 'Career Talk', zh: '職涯講座' }, date: { en: 'Nov 12', zh: '11/12' }, kg: 0.4 }],
    impact: { meals: 18, kg: 12.6, months: [1.4, 1.9, 3.1, 3.0, 3.2] },
    notify: { pause: false, pickup: true, waitlist: true, newFood: true, weekly: false, orgNew: true, orgWindow: true, orgUncollected: true, orgSummary: true },
    flash: null,
  };
}

export const counts = l => {
  const reserved = l.reservations.filter(r => r.status === 'reserved').length;
  const collected = l.reservations.filter(r => r.status === 'collected').length;
  return { reserved, collected, available: Math.max(0, l.total - reserved - collected) };
};

export const NEW_LISTING = {
  event: { en: 'Debate Practice Night', zh: '辯論社練習之夜' }, meal: { en: 'Salmon rice ball', zh: '鮭魚飯糰' },
  allergens: { en: 'Fish · Soy', zh: '魚 · 大豆' }, building: 'siwei', total: 12, bookBy: '20:00', img: 'riceball', veg: false,
  storage: { en: 'Keep chilled', zh: '冷藏保存' },
};

export const LEADERBOARD = {
  students: [['Amy L.', '林同學', 'MIS', '資管', 31], ['Kevin C.', '陳同學', 'Finance', '財管', 27], ['You', '你', 'MIS', '資管', 19], ['Iris W.', '王同學', 'Law', '法律', 17], ['Ben H.', '黃同學', 'CS', '資科', 15], ['Yuki T.', '曾同學', 'Diplomacy', '外交', 12]],
  departments: [['MIS', '資訊管理學系', 212], ['Finance', '財務管理學系', 187], ['CS', '資訊科學系', 160], ['Law', '法律學系', 141], ['Diplomacy', '外交學系', 98]],
};
