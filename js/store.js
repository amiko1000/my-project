// שכבת נתונים — כרגע נשמר בדפדפן (localStorage). בשלב הבא אפשר להחליף לשרת/Firebase.
const KEY = 'booking-data-v1';

const DEFAULTS = {
  business: {
    name: 'העסק שלי',
    about: 'ברוכים הבאים! קבעו תור בקלות בכמה לחיצות.',
    address: 'רחוב הדוגמה 1, תל אביב',
    phone: '0500000000',
    whatsapp: '972500000000',
    instagram: '',
    tiktok: '',
    logo: '',     // קישור לתמונת לוגו
    cover: '',    // קישור לתמונת רקע
    color: '#f26522',
    gallery: [],  // קישורים לתמונות
    adminPin: '1234',
    slotStep: 15,          // דקות בין תחילת תורים אפשריים
    maxDaysAhead: 30,      // כמה ימים קדימה אפשר להזמין
    minNoticeMinutes: 60,  // התראה מינימלית לפני תור
    cancelHoursBefore: 3,  // עד כמה שעות לפני אפשר לבטל
  },
  services: [
    { id: 's1', name: 'תספורת גבר', duration: 30, price: 80, desc: '' },
    { id: 's2', name: 'תספורת + זקן', duration: 45, price: 110, desc: '' },
    { id: 's3', name: 'צבע', duration: 90, price: 250, desc: 'כולל חפיפה' },
  ],
  staff: [
    { id: 'p1', name: 'דני', services: ['s1', 's2', 's3'] },
    { id: 'p2', name: 'מיכל', services: ['s1', 's3'] },
  ],
  // 0=ראשון ... 6=שבת. ריק = סגור
  hours: {
    0: [{ from: '09:00', to: '19:00' }],
    1: [{ from: '09:00', to: '19:00' }],
    2: [{ from: '09:00', to: '13:00' }, { from: '16:00', to: '20:00' }],
    3: [{ from: '09:00', to: '19:00' }],
    4: [{ from: '09:00', to: '19:00' }],
    5: [{ from: '08:00', to: '14:00' }],
    6: [],
  },
  daysOff: [],        // ['2026-12-25']
  blocks: [],         // {id, staffId|'all', date, from, to, note}
  appointments: [],   // {id, serviceId, staffId, date, start, end, name, phone, notes, status, createdAt}
};

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const d = { ...structuredClone(DEFAULTS), ...JSON.parse(raw) }; d.business = { ...DEFAULTS.business, ...d.business }; return d; }
  } catch {}
  return structuredClone(DEFAULTS);
}

export function save(data) {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch {}
}

export const uid = () => Math.random().toString(36).slice(2, 10);

// ---------- עזרי זמן ----------
export const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
export const toTime = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const parseYmd = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const DAY_NAMES = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];

const overlaps = (a1, a2, b1, b2) => a1 < b2 && b1 < a2;

// מחזיר את השעות הפנויות לשירות/איש צוות/תאריך
export function freeSlots(data, serviceId, staffId, dateStr) {
  const service = data.services.find((s) => s.id === serviceId);
  if (!service || data.daysOff.includes(dateStr)) return [];
  const date = parseYmd(dateStr);
  const ranges = data.hours[date.getDay()] || [];
  const now = new Date();
  const minStart = ymd(now) === dateStr ? now.getHours() * 60 + now.getMinutes() + data.business.minNoticeMinutes : -1;

  const busy = [
    ...data.appointments.filter((a) => a.status === 'booked' && a.date === dateStr && a.staffId === staffId),
    ...data.blocks.filter((b) => b.date === dateStr && (b.staffId === 'all' || b.staffId === staffId))
      .map((b) => ({ start: b.from, end: b.to })),
  ].map((x) => [toMin(x.start), toMin(x.end)]);

  const slots = [];
  for (const r of ranges) {
    for (let t = toMin(r.from); t + service.duration <= toMin(r.to); t += data.business.slotStep) {
      if (t < minStart) continue;
      if (busy.some(([b1, b2]) => overlaps(t, t + service.duration, b1, b2))) continue;
      slots.push(toTime(t));
    }
  }
  return slots;
}

// אם לא נבחר איש צוות — כל מי שנותן את השירות
export function staffFor(data, serviceId) {
  return data.staff.filter((p) => p.services.includes(serviceId));
}
