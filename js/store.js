// שכבת נתונים — Firebase (ענן) או localStorage (מצב הדגמה)
const KEY = 'booking-data-v2';

const DEFAULTS = {
  business: {
    name: 'Amiad-barber',
    about: 'ברוכים הבאים! קבעו תור בקלות בכמה לחיצות.',
    address: "עין שמש 9, גני תקווה, קומה ראשונה מש' אלעזר",
    phone: '0500000000',
    whatsapp: '972500000000',
    instagram: '',
    tiktok: '',
    google: 'https://g.page/r/Cek2byTNdt1hEBM/review', // קישור לכתיבת ביקורת בגוגל
    waze: '',     // קישור Waze או כתובת לניווט (ריק = לפי הכתובת)
    logo: 'icons/logo.png', // ברירת מחדל: הלוגו שבפרויקט (אפשר להחליף מהניהול)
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
    { id: 'p1', name: 'עמיעד', services: ['s1', 's2', 's3'] },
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

import { FIREBASE_CONFIG, ADMIN_EMAIL } from './config.js?v=1795988187';

// מצב ענן (Firebase) כשיש הגדרות ב-config.js, אחרת מצב הדגמה בדפדפן
export const cloud = !!FIREBASE_CONFIG.apiKey;
let fb = null;            // מודולי Firebase אחרי טעינה
const adminFrom = () => ymd(new Date(Date.now() - 70 * 864e5)); // כמה אחורה המנהל טוען תורים מלאים
const extra = new Map(); // תורים ישנים שנטענו לפי דרישה (יומן אחורה / חיפוש)
const UNIT = 15;          // נעילת זמן ביחידות של 15 דקות — מונע קביעה כפולה של אותה שעה
let data = null;          // כל הנתונים בזיכרון
const listeners = new Set();
const emit = () => listeners.forEach((f) => f(data));
export const onChange = (f) => listeners.add(f);
export const getData = () => data;

const SETTINGS_KEYS = ['business', 'services', 'staff', 'hours', 'daysOff', 'blocks'];
const merge = (saved = {}) => {
  const d = { ...structuredClone(DEFAULTS), ...saved };
  d.business = { ...DEFAULTS.business, ...(saved.business || {}) };
  d.appointments = d.appointments || [];
  d.waitlist = d.waitlist || [];
  return d;
};

// ---------- מצב הדגמה ----------
const local = {
  read() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } },
  write(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch {} },
};

// ---------- טעינה ----------
export async function init({ admin = false } = {}) {
  if (!cloud) {
    data = merge(local.read()); emit();
    // מצב הדגמה: עדכון כשנקבע תור בלשונית אחרת
    addEventListener('storage', (e) => { if (e.key === KEY) { Object.assign(data, merge(local.read())); emit(); } });
    return data;
  }
  const sdk = await import('./vendor/firebase.js?v=1795988187'); // Firebase SDK v10.12.2, ארוז בתוך הפרויקט
  const fApp = sdk.initializeApp(FIREBASE_CONFIG);
  fb = { ...sdk, db: sdk.getFirestore(fApp), auth: sdk.getAuth(fApp) };
  // לבדיקות בלבד: במחשב מקומי עם ?emulator — עובדים מול עותק מקומי של Firebase ולא מול הנתונים האמיתיים
  if (location.hostname === 'localhost' && new URLSearchParams(location.search).has('emulator')) {
    sdk.connectFirestoreEmulator(fb.db, '127.0.0.1', 8080);
    sdk.connectAuthEmulator(fb.auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  }
  data = merge();
  const snap = await fb.getDoc(fb.doc(fb.db, 'config', 'main'));
  if (snap.exists()) Object.assign(data, merge(snap.data()), { appointments: [] });
  fb.onSnapshot(fb.doc(fb.db, 'config', 'main'), (s) => { if (s.exists()) { Object.assign(data, merge(s.data()), { appointments: data.appointments }); emit(); } });
  if (admin) {
    // מנהל: תורים מלאים מ-70 יום אחורה והלאה (יומן, התראות, החודש הנוכחי בסטטיסטיקות)
    await new Promise((resolve, reject) => {
      fb.onSnapshot(fb.query(fb.collection(fb.db, 'slots'), fb.where('date', '>=', adminFrom())), (s) => {
        const details = new Map(data.appointments.map((a) => [a.id, a]));
        const fresh = s.docs.map((d) => ({ ...(details.get(d.id) || {}), ...d.data(), id: d.id }));
        const ids = new Set(fresh.map((a) => a.id));
        data.appointments = [...fresh, ...[...extra.values()].filter((a) => !ids.has(a.id))];
        emit(); resolve();
      }, reject);
    });
  } else {
    // לקוח: רק דף "שעות תפוסות" אחד לכל חודש (2–3 קריאות במקום קריאה לכל תור)
    const months = [...new Set(Array.from({ length: (data.business.maxDaysAhead || 30) + 1 }, (_, i) =>
      ymd(new Date(Date.now() + i * 864e5)).slice(0, 7)))];
    const busy = {};
    const rebuild = () => {
      data.appointments = Object.values(busy).flatMap((m) => Object.entries(m).map(([id, e]) =>
        ({ id, date: e.d, start: e.s, end: e.e, staffId: e.p, status: 'booked' })));
    };
    await Promise.all(months.map((ym) => new Promise((resolve, reject) => {
      fb.onSnapshot(fb.doc(fb.db, 'busy', ym), (s) => { busy[ym] = s.data()?.slots || {}; rebuild(); emit(); resolve(); }, reject);
    })));
  }
  return data;
}

// ---------- הגדרות העסק (מנהל בלבד) ----------
export async function saveSettings() {
  const settings = Object.fromEntries(SETTINGS_KEYS.map((k) => [k, data[k]]));
  if (!cloud) { local.write({ ...local.read(), ...settings }); emit(); return; }
  delete settings.business.adminPin;
  await fb.setDoc(fb.doc(fb.db, 'config', 'main'), settings);
}

// ---------- קביעת תור ----------
const MY = 'my-bookings';
export const myBookings = () => { try { return JSON.parse(localStorage.getItem(MY)) || []; } catch { return []; } };
const addMine = (b) => { try { localStorage.setItem(MY, JSON.stringify([...myBookings(), b])); } catch {} };
const randKey = () => Array.from(crypto.getRandomValues(new Uint8Array(18)), (b) => b.toString(16).padStart(2, '0')).join('');

// מזהי "מנעולים" לכל רבע שעה שהתור תופס. אם המנעול כבר קיים — Firebase דוחה את הקביעה.
const lockIds = (a) => {
  const ids = [], st = toMin(a.start), en = toMin(a.end);
  for (let u = Math.floor(st / UNIT) * UNIT; u < en; u += UNIT) ids.push(`${a.date}_${a.staffId}_${String(u).padStart(4, '0')}`);
  return ids;
};
const busyEntry = (a) => ({ d: a.date, s: a.start, e: a.end, p: a.staffId });

export async function book(a, { mine = true } = {}) {
  const key = randKey();
  const slot = { serviceId: a.serviceId, staffId: a.staffId, date: a.date, start: a.start, end: a.end, status: 'booked', createdAt: Date.now() };
  const priv = { name: a.name, phone: a.phone, notes: a.notes };
  let id;
  if (!cloud) {
    const d = local.read();
    const clash = (d.appointments || []).some((x) => x.status === 'booked' && x.date === a.date && x.staffId === a.staffId &&
      toMin(x.start) < toMin(a.end) && toMin(a.start) < toMin(x.end));
    if (clash && toMin(a.end) > toMin(a.start)) throw Object.assign(new Error('taken'), { code: 'taken' });
    id = uid(); d.appointments = [...(d.appointments || []), { id, ...slot, ...priv }]; local.write(d);
    data.appointments.push({ id, ...slot, ...priv }); emit();
  } else {
    const ref = fb.doc(fb.collection(fb.db, 'slots')); id = ref.id;
    const batch = fb.writeBatch(fb.db);
    batch.set(ref, slot);
    batch.set(fb.doc(fb.db, 'customers', id), { ...priv, date: slot.date });
    batch.set(fb.doc(fb.db, 'cancelKeys', key), { slot: id }); // מפתח סודי לביטול — רק מי שקבע את התור יודע אותו
    batch.set(fb.doc(fb.db, 'busy', slot.date.slice(0, 7)), { slots: { [id]: busyEntry(slot) }, last: id }, { merge: true });
    for (const lid of lockIds(slot)) batch.set(fb.doc(fb.db, 'locks', lid), { a: id });
    try { await batch.commit(); }
    catch (e) { if (e.code === 'permission-denied') throw Object.assign(new Error('taken'), { code: 'taken' }); throw e; }
  }
  if (mine) addMine({ id, key, date: slot.date, start: slot.start, end: slot.end, staffId: slot.staffId, serviceId: slot.serviceId });
  return { id, ...slot, ...priv };
}

// a = התור (מזהה, תאריך, שעות, איש צוות). לקוח מבטל עם המפתח הסודי שנשמר אצלו; מנהל בלי מפתח
export async function cancel(a, key) {
  if (typeof a === 'string') a = data.appointments.find((x) => x.id === a) || myBookings().find((x) => x.id === a) || { id: a };
  const id = a.id;
  if (!cloud) {
    const d = local.read(); const x = (d.appointments || []).find((y) => y.id === id); if (x) x.status = 'cancelled'; local.write(d);
    const m = data.appointments.find((y) => y.id === id); if (m) m.status = 'cancelled'; emit(); return;
  }
  const batch = fb.writeBatch(fb.db);
  batch.update(fb.doc(fb.db, 'slots', id), key ? { status: 'cancelled', cancelKey: key } : { status: 'cancelled' });
  if (a.date) {
    batch.set(fb.doc(fb.db, 'busy', a.date.slice(0, 7)), { slots: { [id]: fb.deleteField() }, last: id }, { merge: true });
    if (a.start && a.end && a.staffId) for (const lid of lockIds(a)) batch.delete(fb.doc(fb.db, 'locks', lid));
  }
  await batch.commit();
}

// ---------- רשימת המתנה ----------
export async function joinWaitlist(w) {
  const entry = { date: w.date, serviceId: w.serviceId, name: w.name, phone: w.phone, notes: w.notes || '', createdAt: Date.now() };
  if (!cloud) { const d = local.read(); d.waitlist = [...(d.waitlist || []), { id: uid(), ...entry }]; local.write(d); data.waitlist = d.waitlist; emit(); return; }
  await fb.setDoc(fb.doc(fb.collection(fb.db, 'waitlist')), entry);
}
export async function removeWaitlist(id) {
  if (!cloud) { const d = local.read(); d.waitlist = (d.waitlist || []).filter((x) => x.id !== id); local.write(d); data.waitlist = d.waitlist; emit(); return; }
  await fb.deleteDoc(fb.doc(fb.db, 'waitlist', id));
}

// ---------- כניסת מנהל ----------
const AUTH_MSG = {
  'auth/invalid-credential': 'סיסמה שגויה. אם זו הפעם הראשונה, לחצו "כניסה ראשונה / שכחתי סיסמה".',
  'auth/wrong-password': 'סיסמה שגויה.',
  'auth/user-not-found': 'עדיין לא הוגדרה סיסמה. לחצו "כניסה ראשונה / שכחתי סיסמה".',
  'auth/too-many-requests': 'יותר מדי ניסיונות. חכו כמה דקות ונסו שוב.',
  'auth/weak-password': 'הסיסמה חלשה מדי — לפחות 6 תווים.',
  'auth/operation-not-allowed': 'הכניסה עם מייל וסיסמה לא מופעלת ב-Firebase (Authentication ← Sign-in method ← Email/Password ← Enable).',
  'auth/network-request-failed': 'אין חיבור לאינטרנט.',
};
const authErr = (e) => new Error(AUTH_MSG[e.code] || `הכניסה נכשלה (${e.code || e.message})`);

// כניסה: במצב הדגמה עם קוד, במצב ענן עם מייל וסיסמה
export async function adminLogin(pin) {
  if (!cloud) {
    if (pin !== data.business.adminPin) throw new Error('קוד שגוי');
    try { sessionStorage.setItem('admin', '1'); } catch {} return;
  }
  let res;
  try { res = await fb.signInWithEmailAndPassword(fb.auth, ADMIN_EMAIL, pin); } catch (e) { throw authErr(e); }
  if (!res.user.emailVerified) {
    await fb.sendEmailVerification(res.user).catch(() => {});
    await fb.signOut(fb.auth);
    throw new Error(`שלחנו מייל אימות ל-${ADMIN_EMAIL}. לחצו על הקישור במייל (בדקו גם בספאם) ואז היכנסו שוב.`);
  }
}

// כניסה ראשונה: יוצר חשבון עם הסיסמה ושולח מייל אימות. אם כבר יש חשבון — שולח מייל לאיפוס סיסמה
export async function adminSetup(password) {
  try {
    const res = await fb.createUserWithEmailAndPassword(fb.auth, ADMIN_EMAIL, password);
    await fb.sendEmailVerification(res.user); await fb.signOut(fb.auth);
    return `נשלח מייל אימות ל-${ADMIN_EMAIL}. לחצו על הקישור במייל (בדקו גם בספאם), ואז היכנסו עם הסיסמה שבחרתם.`;
  } catch (e) {
    if (e.code !== 'auth/email-already-in-use') throw authErr(e);
    await fb.sendPasswordResetEmail(fb.auth, ADMIN_EMAIL).catch((x) => { throw authErr(x); });
    return `נשלח מייל ל-${ADMIN_EMAIL} עם קישור לבחירת סיסמה (בדקו גם בספאם). אחרי שתבחרו סיסמה — היכנסו איתה כאן.`;
  }
}
// השלמה חד-פעמית: תורים עתידיים שנקבעו לפני מנגנון "השעות התפוסות" — מוסיפים אותם לסיכום החודשי
export async function syncBusy() {
  if (!cloud) return 0;
  const today = ymd(new Date());
  const future = data.appointments.filter((a) => a.status === 'booked' && a.date >= today && a.start && a.end);
  let added = 0;
  for (const ym of [...new Set(future.map((a) => a.date.slice(0, 7)))]) {
    const snap = await fb.getDoc(fb.doc(fb.db, 'busy', ym));
    const have = snap.data()?.slots || {};
    const missing = future.filter((a) => a.date.startsWith(ym) && !have[a.id]);
    if (!missing.length) continue;
    const batch = fb.writeBatch(fb.db);
    batch.set(fb.doc(fb.db, 'busy', ym), { slots: Object.fromEntries(missing.map((a) => [a.id, busyEntry(a)])), last: missing[0].id }, { merge: true });
    for (const a of missing) for (const lid of lockIds(a)) batch.set(fb.doc(fb.db, 'locks', lid), { a: a.id });
    await batch.commit().catch((e) => console.warn('syncBusy', ym, e.code));
    added += missing.length;
  }
  return added;
}

export async function adminLogout() { if (cloud) await fb.signOut(fb.auth); try { sessionStorage.removeItem('admin'); } catch {} }

// מחכה לבדיקת התחברות; במצב ענן גם טוען את פרטי הלקוחות
export function watchAdmin(cb) {
  if (!cloud) { let ok = false; try { ok = sessionStorage.getItem('admin') === '1'; } catch {} return cb(ok); }
  let unsub = null;
  fb.onAuthStateChanged(fb.auth, (u) => {
    const ok = !!u && u.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();
    unsub?.(); unsub = null;
    if (ok) fb.onSnapshot(fb.query(fb.collection(fb.db, 'waitlist'), fb.where('date', '>=', ymd(new Date()))), (s) => {
      data.waitlist = s.docs.map((d) => ({ id: d.id, ...d.data() })); emit();
    }, (e) => console.warn('waitlist', e.code));
    if (ok) unsub = fb.onSnapshot(fb.query(fb.collection(fb.db, 'customers'), fb.where('date', '>=', adminFrom())), (s) => {
      const det = new Map(s.docs.map((d) => [d.id, d.data()]));
      data.appointments = data.appointments.map((a) => ({ ...a, ...(det.get(a.id) || {}) }));
      data._details = det; emit();
    });
    cb(ok);
  });
}

// תמיד מחזיר את פרטי הלקוח שנטענו (גם אחרי עדכון תורים)
onChange((d) => { if (d?._details) d.appointments.forEach((a) => Object.assign(a, d._details.get(a.id) || {})); });

// ---------- סטטיסטיקות: סיכום לכל חודש ----------
// חודש שהסתיים נשמר פעם אחת כסיכום (stats/YYYY-MM), כך שפתיחת הסטטיסטיקות עולה ~13 קריאות בלבד.
const toItem = (a) => ({ d: a.date, s: a.start, v: a.serviceId, st: a.status, p: a.phone || '' });
export async function monthItems(ym) {
  const nowYm = ymd(new Date()).slice(0, 7);
  // חודשים שכולם בתוך חלון הטעינה של המנהל — מחשבים מהזיכרון, בלי קריאות נוספות
  if (!cloud || ym > adminFrom().slice(0, 7)) return data.appointments.filter((a) => a.date.startsWith(ym)).map(toItem);
  const ref = fb.doc(fb.db, 'stats', ym);
  const snap = await fb.getDoc(ref);
  if (snap.exists()) return snap.data().items;
  const end = `${ym}-32`;
  const [sl, cu] = await Promise.all([
    fb.getDocs(fb.query(fb.collection(fb.db, 'slots'), fb.where('date', '>=', `${ym}-01`), fb.where('date', '<', end))),
    fb.getDocs(fb.query(fb.collection(fb.db, 'customers'), fb.where('date', '>=', `${ym}-01`), fb.where('date', '<', end))),
  ]);
  const ph = new Map(cu.docs.map((d) => [d.id, d.data().phone]));
  const items = sl.docs.map((d) => toItem({ ...d.data(), phone: ph.get(d.id) }));
  if (ym < nowYm) await fb.setDoc(ref, { items, savedAt: Date.now() }).catch(() => {});
  return items;
}

// ---------- תורים ישנים לפי דרישה (מנהל) ----------
const withDetails = async (slotDocs, custDocs) => {
  const det = new Map(custDocs.map((d) => [d.id, d.data()]));
  // לקוחות ישנים שנשמרו בלי תאריך — שולפים אחד-אחד
  await Promise.all(slotDocs.filter((d) => !det.has(d.id)).map(async (d) => {
    const c = await fb.getDoc(fb.doc(fb.db, 'customers', d.id)).catch(() => null); if (c?.exists()) det.set(d.id, c.data());
  }));
  return slotDocs.map((d) => ({ ...d.data(), ...(det.get(d.id) || {}), id: d.id }));
};
const addExtra = (list) => { const ids = new Set(data.appointments.map((a) => a.id));
  for (const a of list) { extra.set(a.id, a); if (!ids.has(a.id)) data.appointments.push(a); } emit(); };
const loadedRanges = new Set();
// טוען תורים בטווח תאריכים שמחוץ לחלון הרגיל (למשל כשגוללים ביומן שנה אחורה)
export async function loadRange(from, to) {
  if (!cloud || from >= adminFrom() || loadedRanges.has(from + to)) return false;
  loadedRanges.add(from + to);
  const end = to < adminFrom() ? to : adminFrom();
  const [sl, cu] = await Promise.all([
    fb.getDocs(fb.query(fb.collection(fb.db, 'slots'), fb.where('date', '>=', from), fb.where('date', '<=', end))),
    fb.getDocs(fb.query(fb.collection(fb.db, 'customers'), fb.where('date', '>=', from), fb.where('date', '<=', end))),
  ]);
  addExtra(await withDetails(sl.docs, cu.docs));
  return true;
}
// חיפוש לקוח לפי טלפון (מדויק) או תחילת שם — מחזיר את כל התורים שלו מכל הזמנים
export async function searchCustomer(q) {
  q = q.trim(); if (q.length < 2) return [];
  const digits = q.replace(/\D/g, '');
  if (!cloud) return data.appointments.filter((a) => (digits.length >= 3 && (a.phone || '').includes(digits)) || (a.name || '').startsWith(q));
  const col = fb.collection(fb.db, 'customers');
  const snap = digits.length >= 9
    ? await fb.getDocs(fb.query(col, fb.where('phone', '==', digits.replace(/^972/, '0')), fb.limit(200)))
    : await fb.getDocs(fb.query(col, fb.orderBy('name'), fb.startAt(q), fb.endAt(q + ''), fb.limit(100)));
  const slots = (await Promise.all(snap.docs.map((d) => fb.getDoc(fb.doc(fb.db, 'slots', d.id))))).filter((d) => d.exists());
  const list = await withDetails(slots, snap.docs);
  addExtra(list);
  return list;
}

// ---------- ייצוא וגיבוי (מנהל) ----------
export async function allAppointments() {
  if (!cloud) return data.appointments;
  const [sl, cu] = await Promise.all([fb.getDocs(fb.collection(fb.db, 'slots')), fb.getDocs(fb.collection(fb.db, 'customers'))]);
  const det = new Map(cu.docs.map((d) => [d.id, d.data()]));
  return sl.docs.map((d) => ({ id: d.id, ...d.data(), ...(det.get(d.id) || {}) })).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
}

// ---------- תמונות ----------
// התמונה מוקטנת בדפדפן ונשמרת כמסמך ב-Firestore (חינמי, בלי שירות אחסון נוסף).
// במסמך העסק נשמרת רק הפניה: 'img:<id>'. קישור רגיל (https://...) עדיין נתמך.
const SIZES = { cover: 1600, logo: 600, gallery: 1400 };
function compress(file, maxDim) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      let q = 0.82, out = c.toDataURL('image/jpeg', q);
      while (out.length > 650_000 && q > 0.35) { q -= 0.1; out = c.toDataURL('image/jpeg', q); }
      out.length > 900_000 ? reject(new Error('התמונה גדולה מדי')) : resolve(out);
    };
    img.onerror = () => reject(new Error('לא הצלחנו לקרוא את הקובץ. בחרו תמונה (JPG/PNG).'));
    img.src = URL.createObjectURL(file);
  });
}

export async function uploadImage(file, kind) {
  const dataUrl = await compress(file, SIZES[kind] || 1400);
  if (!cloud) return dataUrl;
  const id = uid() + uid();
  await fb.setDoc(fb.doc(fb.db, 'images', id), { data: dataUrl, createdAt: Date.now() });
  imgCache.set(id, Promise.resolve(dataUrl));
  return 'img:' + id;
}

export async function deleteImage(ref) {
  if (cloud && typeof ref === 'string' && ref.startsWith('img:')) {
    imgCache.delete(ref.slice(4));
    await fb.deleteDoc(fb.doc(fb.db, 'images', ref.slice(4))).catch(() => {});
  }
}

const imgCache = new Map();
export function imageSrc(ref) {
  if (!ref) return Promise.resolve('');
  if (!ref.startsWith('img:')) return Promise.resolve(ref);
  const id = ref.slice(4);
  if (!imgCache.has(id)) imgCache.set(id, fb.getDoc(fb.doc(fb.db, 'images', id)).then((d) => d.data()?.data || '').catch(() => ''));
  return imgCache.get(id);
}

// ---------- קישורים לרשתות ----------
const handle = (v) => String(v || '').trim().replace(/^https?:\/\/(www\.)?[^/]+\//, '').replace(/^@/, '').replace(/[/?#].*$/, '');
export function socialLinks(b) {
  const digits = (v) => String(v || '').replace(/\D/g, '');
  // קישור מלא (https://...) תמיד מנצח — אחרת בונים קישור מהערך
  const link = (v) => /^https?:\/\//i.test(String(v || '').trim()) ? String(v).trim() : '';
  const wa = digits(b.whatsapp || b.phone).replace(/^0/, '972');
  return {
    whatsapp: link(b.whatsapp) || (wa ? `https://wa.me/${wa}` : ''),
    phone: digits(b.phone) ? `tel:${digits(b.phone)}` : '',
    instagram: link(b.instagram) || (b.instagram ? `https://instagram.com/${encodeURIComponent(handle(b.instagram))}` : ''),
    tiktok: link(b.tiktok) || (b.tiktok ? `https://www.tiktok.com/@${encodeURIComponent(handle(b.tiktok))}` : ''),
    google: link(b.google),
    waze: link(b.waze) || ((b.waze || b.address) ? `https://waze.com/ul?q=${encodeURIComponent(b.waze || b.address)}&navigate=yes` : ''),
  };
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
    const dur = Math.max(0, +service.duration || 0); // שירות יכול להיות גם 0 דקות
    for (let t = toMin(r.from); t < toMin(r.to) && t + dur <= toMin(r.to); t += data.business.slotStep) {
      if (t < minStart) continue;
      if (dur && busy.some(([b1, b2]) => overlaps(t, t + dur, b1, b2))) continue;
      slots.push(toTime(t));
    }
  }
  return slots;
}

// אם לא נבחר איש צוות — כל מי שנותן את השירות
export function staffFor(data, serviceId) {
  return data.staff.filter((p) => p.services.includes(serviceId));
}
