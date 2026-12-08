import { ADMIN_EMAIL } from './config.js?v=1796735867';
import { cloud, init, onChange, removeWaitlist, saveSettings, cancel, book, monthItems, allAppointments, syncBusy, loadRange, searchCustomer, freeSlots, toTime, adminLogin, adminSetup, uploadImage, deleteImage, imageSrc, socialLinks, adminLogout, watchAdmin, uid, ymd, parseYmd, toMin, DAY_NAMES } from './store.js?v=1796735867';

let data = null;
let isAdmin = false;
const app = document.getElementById('app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let tab = ['appts', 'services', 'staff', 'hours', 'stats', 'images', 'settings'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'appts';
let day = ymd(new Date());
let calView = (() => { try { return localStorage.getItem('calView') || 'day'; } catch { return 'day'; } })();
const setView = (v) => { calView = v; try { localStorage.setItem('calView', v); } catch {} };
const viewToggle = () => `<div class="seg"><button data-view="day" class="${calView === 'day' ? 'sel' : ''}">יום</button><button data-view="week" class="${calView === 'week' ? 'sel' : ''}">שבוע</button></div>`;
const priceOf = (a) => data.services.find((x) => x.id === a.serviceId)?.price || 0;

// תצוגת שבוע: ראשון עד שבת של השבוע שבו נמצא היום הנבחר
function weekView() {
  const d0 = parseYmd(day); d0.setDate(d0.getDate() - d0.getDay());
  const today = ymd(new Date());
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(d0); d.setDate(d0.getDate() + i); return d; });
  let total = 0, income = 0;
  const cols = days.map((d) => {
    const key = ymd(d);
    const list = data.appointments.filter((a) => a.date === key && a.status === 'booked').sort((a, b) => toMin(a.start) - toMin(b.start));
    const blocks = data.blocks.filter((b) => b.date === key);
    const closed = data.daysOff.includes(key) || !(data.hours[d.getDay()] || []).length;
    total += list.length; income += list.reduce((s, a) => s + priceOf(a), 0);
    return `<div class="wday ${key === today ? 'today' : ''} ${closed ? 'closed' : ''}">
      <button class="whead" data-goday="${key}"><b>יום ${DAY_NAMES[d.getDay()]}</b> <span>${d.getDate()}/${d.getMonth() + 1}</span>
        <span class="wcount">${(data.waitlist || []).filter((w) => w.date === key).length ? `⏳${(data.waitlist || []).filter((w) => w.date === key).length} · ` : ''}${closed ? 'סגור' : list.length ? `${list.length} תורים` : 'פנוי'}</span></button>
      ${list.map((a) => `<button class="wappt" data-goday="${key}"><b>${a.start}</b> ${esc(a.name || '')} <span class="muted">· ${esc(name(data.services, a.serviceId))}</span></button>`).join('')}
      ${blocks.map((b) => `<div class="wblock">${b.from}–${b.to} חסום${b.note ? ' · ' + esc(b.note) : ''}</div>`).join('')}
    </div>`;
  }).join('');
  const last = days[6];
  return `${backupNag()}${notifyBar()}<div class="card">${viewToggle()}
    <button class="btn ghost full" data-search style="margin-top:10px">🔍 חיפוש לקוח בכל ההיסטוריה</button>
    <div class="row" style="margin-top:10px"><button class="btn ghost sm" style="flex:0" data-shift="-7">→</button>
      <b style="text-align:center">${days[0].getDate()}/${days[0].getMonth() + 1} – ${last.getDate()}/${last.getMonth() + 1}</b>
      <button class="btn ghost sm" style="flex:0" data-shift="7">←</button></div>
    <p class="muted">${total} תורים השבוע · ₪${income} צפי הכנסה</p>
    <div class="week">${cols}</div></div>`;
}
const commit = async () => {
  render();
  try { await saveSettings(); } catch (e) { console.error(e); alert('השמירה נכשלה. בדקו את החיבור לאינטרנט.'); }
};

// ---------- כניסה עם קוד ----------
function login() {
  app.innerHTML = cloud
    ? `<div class="card"><h2>כניסה</h2><p class="muted">${esc(ADMIN_EMAIL)}</p>
        <form id="lf"><label>סיסמה</label><input name="pin" type="password" required minlength="6" autocomplete="current-password">
        <button class="btn full">כניסה</button></form>
        <button class="btn ghost full" id="setup">כניסה ראשונה / שכחתי סיסמה</button></div>`
    : `<div class="card"><h2>כניסה</h2><form id="lf"><label>קוד מנהל (ברירת מחדל: 1234)</label>
        <input name="pin" type="password" inputmode="numeric" required><button class="btn full">כניסה</button></form></div>`;
  const setup = document.getElementById('setup');
  if (setup) setup.onclick = async () => {
    const pw = document.querySelector('#lf [name=pin]').value;
    if (pw.length < 6) return alert('כתבו קודם בשדה הסיסמה סיסמה חדשה (לפחות 6 תווים), ואז לחצו שוב.');
    setup.disabled = true;
    try { alert(await adminSetup(pw)); } catch (err) { alert(err.message); }
    setup.disabled = false;
  };
  document.getElementById('lf').onsubmit = async (e) => {
    e.preventDefault();
    try { await adminLogin(new FormData(e.target).get('pin')); if (!cloud) { isAdmin = true; render(); } }
    catch (err) { alert(err.message || 'הכניסה נכשלה'); }
  };
}

const TABS = { appts: '🗓️ תורים', services: '✂️ שירותים', staff: '👥 צוות', hours: '⏰ שעות', stats: '📊 סטטיסטיקות', images: '🖼️ תמונות', settings: '⚙️ הגדרות' };

function render() {
  if (!isAdmin) return login();
  app.innerHTML = `<div class="tabs">${Object.entries(TABS).map(([k, v]) => `<button data-tab="${k}" class="${k === tab ? 'sel' : ''}">${v}</button>`).join('')}</div>` + views[tab]();
  app.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => { tab = b.dataset.tab; render(); }));
  binds[tab]();
}

const name = (list, id) => list.find((x) => x.id === id)?.name ?? '—';

// ---------- התראות על תורים חדשים ----------
// כשהאפליקציה פתוחה (או ברקע זמן קצר) — התראה עם צליל לכל תור חדש שנקבע.
const canNotify = 'Notification' in window;
const notifyBar = () => {
  if (!canNotify) return '';
  if (Notification.permission === 'granted') return '<p class="muted notif-on">🔔 התראות על תורים חדשים פעילות</p>';
  if (Notification.permission === 'denied') return '<p class="muted">🔕 התראות חסומות. אפשר להפעיל בהגדרות הדפדפן ← הגדרות אתר ← התראות.</p>';
  return '<button class="btn full" id="enableNotif">🔔 הפעלת התראות על תורים חדשים</button>';
};
function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.18].forEach((t, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = i ? 1046 : 784; o.connect(g); g.connect(ctx.destination);
      g.gain.setValueAtTime(0.0001, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.16);
      o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.17);
    });
  } catch {}
}
async function showNotif(title, body) {
  beep(); navigator.vibrate?.([200, 100, 200]);
  const banner = document.getElementById('newBanner');
  if (banner) { banner.textContent = `${title} — ${body}`; banner.hidden = false; clearTimeout(banner._t); banner._t = setTimeout(() => (banner.hidden = true), 8000); }
  if (!canNotify || Notification.permission !== 'granted') return;
  const opts = { body, icon: 'icons/admin-192.png', badge: 'icons/admin-192.png', tag: 'booking-' + Date.now(), lang: 'he', dir: 'rtl' };
  try { const reg = await navigator.serviceWorker?.getRegistration(); if (reg) return reg.showNotification(title, opts); } catch {}
  try { new Notification(title, opts); } catch {}
}
let known = null;            // מזהי תורים שכבר ראינו
const pending = new Set();
let knownWait = null, knownCancelled = null;
function checkWaitAndCancels() {
  const wl = data.waitlist || [], cx = data.appointments.filter((a) => a.status === 'cancelled');
  if (!knownWait) { knownWait = new Set(wl.map((w) => w.id)); knownCancelled = new Set(cx.map((a) => a.id)); return; }
  for (const w of wl) if (!knownWait.has(w.id)) { knownWait.add(w.id); const d = parseYmd(w.date);
    showNotif('⏳ נרשם לרשימת המתנה', `${w.name} · ${name(data.services, w.serviceId)} · יום ${DAY_NAMES[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`); }
  for (const a of cx) if (!knownCancelled.has(a.id)) { knownCancelled.add(a.id);
    const waiting = wl.filter((w) => w.date === a.date).length, d = parseYmd(a.date);
    showNotif('❌ תור בוטל', `${a.name || 'לקוח'} · יום ${DAY_NAMES[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1} ${a.start}${waiting ? ` · יש ${waiting} ברשימת ההמתנה!` : ''}`); }
}
function checkNewBookings() {
  const booked = data.appointments.filter((a) => a.status === 'booked');
  if (!known) { known = new Set(booked.map((a) => a.id)); return; }   // טעינה ראשונה — לא מתריעים על תורים ישנים
  for (const a of booked) if (!known.has(a.id)) { known.add(a.id); pending.add(a.id); }
  if (!pending.size) return;
  // מחכים רגע שפרטי הלקוח (שם) ייטענו
  clearTimeout(checkNewBookings._t);
  checkNewBookings._t = setTimeout(() => {
    for (const id of pending) {
      const a = data.appointments.find((x) => x.id === id); if (!a) continue;
      const d = parseYmd(a.date);
      showNotif('📅 תור חדש!', `${a.name || 'לקוח'} · ${name(data.services, a.serviceId)} · יום ${DAY_NAMES[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1} בשעה ${a.start}`);
    }
    pending.clear();
  }, 1500);
}

// ---------- יומן יומי בתצוגת ציר זמן ----------
const PPM = 1.5;                         // פיקסלים לדקה
const COLORS = ['#fde68a', '#99e2d0', '#fbcfe8', '#bfdbfe', '#ddd6fe', '#fed7aa', '#bbf7d0'];
const colorOf = (serviceId) => COLORS[Math.max(0, data.services.findIndex((s) => s.id === serviceId)) % COLORS.length];
let calStaff = null;
function dayTimeline(d, count, income) {
  const staffId = calStaff && data.staff.some((p) => p.id === calStaff) ? calStaff : data.staff[0]?.id;
  // רצועת ימים: ראשון עד שבת של השבוע הנבחר
  const s0 = new Date(d); s0.setDate(d.getDate() - d.getDay());
  const today = ymd(new Date());
  const strip = Array.from({ length: 7 }, (_, i) => { const x = new Date(s0); x.setDate(s0.getDate() + i); return x; }).map((x) => {
    const k = ymd(x);
    const has = data.appointments.some((a) => a.date === k && a.status === 'booked');
    return `<button class="sday ${k === day ? 'sel' : ''} ${k === today ? 'today' : ''}" data-goday="${k}">
      <small>${x.getDay() === 6 ? 'שבת' : 'אבגדהו'[x.getDay()] + "'"}</small><b>${x.getDate()}</b>${has ? '<i></i>' : ''}</button>`;
  }).join('');
  // טווח השעות ביומן
  const ranges = data.daysOff.includes(day) ? [] : (data.hours[d.getDay()] || []);
  const appts = data.appointments.filter((a) => a.date === day && a.status === 'booked' && (data.staff.length < 2 || a.staffId === staffId));
  const blocks = data.blocks.filter((b) => b.date === day && (b.staffId === 'all' || b.staffId === staffId));
  const mins = [...ranges.flatMap((r) => [toMin(r.from), toMin(r.to)]), ...appts.flatMap((a) => [toMin(a.start), toMin(a.end)])];
  const from = Math.floor(Math.min(9 * 60, ...mins) / 60) * 60, to = Math.ceil(Math.max(19 * 60, ...mins) / 60) * 60;
  const y = (m) => (m - from) * PPM;
  const hours = []; for (let m = from; m <= to; m += 60) hours.push(`<div class="hline" style="top:${y(m)}px"><span>${toTime(m)}</span></div>`);
  const open = ranges.map((r) => `<div class="open" style="top:${y(toMin(r.from))}px;height:${(toMin(r.to) - toMin(r.from)) * PPM}px"></div>`).join('');
  const blk = blocks.map((b) => `<button class="tblock" data-unblockask="${b.id}" style="top:${y(toMin(b.from))}px;height:${Math.max(18, (toMin(b.to) - toMin(b.from)) * PPM - 2)}px">🚫 ${b.from}–${b.to}${b.note ? ' · ' + esc(b.note) : ''}</button>`).join('');
  const ev = appts.map((a) => {
    const h = (toMin(a.end) - toMin(a.start)) * PPM - 3;
    return `<button class="tevent" data-appt="${a.id}" style="top:${y(toMin(a.start))}px;height:${Math.max(20, h)}px;background:${colorOf(a.serviceId)}">
      <b>${esc(a.name || 'לקוח')}</b> <span>${a.start} - ${a.end}</span> <span>${esc(name(data.services, a.serviceId))}</span>${a.notes ? ' 💬' : ''}</button>`;
  }).join('');
  const nowM = new Date().getHours() * 60 + new Date().getMinutes();
  const now = day === today && nowM >= from && nowM <= to ? `<div class="nowline" style="top:${y(nowM)}px"></div>` : '';
  return `<div class="cal">
    <div class="cal-head">${viewToggle()}
      <div class="strip"><button class="snav" data-shift="-7" aria-label="שבוע קודם">›</button>${strip}<button class="snav" data-shift="7" aria-label="שבוע הבא">‹</button></div>
      <div class="cal-sub">
        <label class="calpick" aria-label="בחירת תאריך">📅<input type="date" id="day" value="${day}"></label>
        ${data.staff.length > 1 ? `<select id="calStaff">${data.staff.map((p) => `<option value="${p.id}" ${p.id === staffId ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>` : `<b>${esc(data.staff[0]?.name || '')}</b>`}
        <span class="muted">${count} תורים · ₪${income}</span>
        <button class="icon-btn" data-search aria-label="חיפוש לקוח">🔍</button>
      </div></div>
    <div class="timeline ${ranges.length ? '' : 'closed'}" style="height:${(to - from) * PPM + 20}px">${hours.join('')}${open}${blk}${ev}${now}
      ${ranges.length ? '' : `<div class="closed-label">${data.daysOff.includes(day) ? 'יום חופש' : 'סגור ביום הזה'}</div>`}</div>
    ${waitCard(day)}
    ${day !== today ? '<button class="today-pill" data-goday="' + today + '">חזרה להיום</button>' : ''}
    <button class="fab" id="addAppt" aria-label="תור חדש">+</button>
  </div>`;
}

// חלון תחתון כללי
function sheet(html) {
  let el = document.getElementById('sheet');
  if (!el) { el = document.createElement('div'); el.id = 'sheet'; el.className = 'sheet'; document.body.append(el); el.onclick = (e) => { if (e.target === el) el.hidden = true; }; }
  el.innerHTML = `<div class="card">${html}<button class="btn ghost full" data-close>סגירה</button></div>`;
  el.hidden = false; el.querySelector('[data-close]').onclick = () => (el.hidden = true);
  return el;
}
function apptSheet(id) {
  const a = data.appointments.find((x) => x.id === id); if (!a) return;
  const d = parseYmd(a.date), phone = (a.phone || '').replace(/\D/g, '');
  const past = new Date(`${a.date}T${a.end}`) <= new Date(), gl = socialLinks(data.business).google;
  const el = sheet(`<h2>${esc(a.name || 'לקוח')}</h2>
    <div class="summary"><div><span>שירות</span><b>${esc(name(data.services, a.serviceId))}</b></div>
    <div><span>מועד</span><b>יום ${DAY_NAMES[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1} · ${a.start}–${a.end}</b></div>
    ${phone ? `<div><span>טלפון</span><b dir="ltr">${esc(a.phone)}</b></div>` : ''}${a.notes ? `<div><span>הערות</span><b>${esc(a.notes)}</b></div>` : ''}</div>
    ${phone ? `<div class="row" style="margin-top:12px"><a class="btn ghost sm" href="tel:${phone}">📞 חיוג</a>
      <a class="btn ghost sm" target="_blank" href="https://wa.me/972${phone.replace(/^0/, '')}?text=${encodeURIComponent(`היי ${a.name}, תזכורת לתור שלך ביום ${DAY_NAMES[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1} בשעה ${a.start}`)}">💬 תזכורת</a></div>` : ''}
    ${past && phone && gl ? `<a class="btn full" style="margin-top:12px" target="_blank" href="https://wa.me/972${phone.replace(/^0/, '')}?text=${encodeURIComponent(`היי ${a.name}, תודה שהגעת! 🙏\nאם נהנית, אשמח מאוד אם תשאיר לי ביקורת קצרה בגוגל — זה עוזר לי המון:\n${gl}`)}">⭐ בקשת ביקורת בגוגל</a>` : ''}
    ${past && !gl ? '<p class="muted" style="margin-top:10px">💡 הוסיפו קישור לביקורות בגוגל בהגדרות, ותוכלו לבקש מהלקוח ביקורת בלחיצה.</p>' : ''}
    ${past ? '' : '<button class="btn danger full" id="cxl">ביטול התור</button>'}`);
  if (!el.querySelector('#cxl')) return;
  el.querySelector('#cxl').onclick = () => {
    if (!confirm('לבטל את התור?')) return;
    el.hidden = true; cancel(a).then(render, (e) => { console.error(e); alert('הביטול נכשל'); });
  };
}
function newApptSheet() {
  const staffId = calStaff && data.staff.some((p) => p.id === calStaff) ? calStaff : data.staff[0]?.id;
  const el = sheet(`<h2>תור חדש</h2><form id="na">
    <label>שירות</label><select name="serviceId">${data.services.map((s) => `<option value="${s.id}">${esc(s.name)}${+s.duration ? ` · ${s.duration} דק׳` : ''}</option>`).join('')}</select>
    <div class="row"><div><label>תאריך</label><input type="date" name="date" value="${day}" required></div>
      <div><label>שעה</label><select name="time" required></select></div></div>
    <label>שם הלקוח</label><input name="name" required>
    <label>טלפון</label><input name="phone" type="tel" required pattern="0[0-9]{8,9}" placeholder="05XXXXXXXX">
    <label>הערות</label><input name="notes">
    <button class="btn full">קביעת התור</button></form>`);
  const f = el.querySelector('#na');
  const fill = () => {
    const free = freeSlots(data, f.serviceId.value, staffId, f.date.value);
    f.time.innerHTML = free.length ? free.map((t) => `<option>${t}</option>`).join('') : '<option value="">אין שעות פנויות</option>';
  };
  f.serviceId.onchange = fill; f.date.onchange = fill; fill();
  f.onsubmit = async (e) => {
    e.preventDefault(); if (!f.time.value) return;
    const s = data.services.find((x) => x.id === f.serviceId.value);
    const btn = f.querySelector('button'); btn.disabled = true;
    try {
      const r = await book({ serviceId: s.id, staffId, date: f.date.value, start: f.time.value, end: toTime(toMin(f.time.value) + s.duration),
        name: f.name.value.trim(), phone: f.phone.value.trim(), notes: f.notes.value.trim() }, { mine: false });
      known?.add(r.id); // תור שקבעתי בעצמי — בלי התראה
      el.hidden = true; day = f.date.value; render();
    } catch (err) { console.error(err); alert(err.code === 'taken' ? 'השעה הזו כבר תפוסה' : 'לא הצלחנו לקבוע את התור'); btn.disabled = false; }
  };
}

// ---------- סטטיסטיקות ----------
const HEB_MONTHS = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
let statMonth = ymd(new Date()).slice(0, 7);   // YYYY-MM
const shiftMonth = (ym, n) => { const [y, m] = ym.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
const monthLabel = (ym) => { const [y, m] = ym.split('-').map(Number); return `${HEB_MONTHS[m - 1]} ${y}`; };
const pct = (a, b) => (b ? Math.round(((a - b) / b) * 100) : null);
const fmt = (n) => n.toLocaleString('he-IL');

// עמודות אנכיות (סדרה אחת, צבע אחד) עם תווית ערך מעל וטולטיפ
function vbars(items, { valueFmt = fmt, highlight } = {}) {
  const max = Math.max(1, ...items.map((i) => i.v));
  return `<div class="vbars">${items.map((i) => `<div class="vb ${i.k === highlight ? 'hl' : ''}" data-tip="${esc(i.tip || `${i.label}: ${valueFmt(i.v)}`)}">
    <span class="vv">${i.v ? valueFmt(i.v) : ''}</span><div class="vbar" style="height:${(i.v / max) * 100}%"></div><span class="vl">${esc(i.label)}</span></div>`).join('')}</div>`;
}
// עמודות אופקיות עם שם וערך
function hbars(items, valueFmt = fmt) {
  const max = Math.max(1, ...items.map((i) => i.v));
  return `<div class="hbars">${items.map((i) => `<div class="hb" data-tip="${esc(i.tip || '')}"><span class="hl2">${esc(i.label)}</span>
    <div class="htrack"><div class="hbar" style="width:${(i.v / max) * 100}%"></div></div><b>${valueFmt(i.v)}</b></div>`).join('')}</div>`;
}
// טעינת סיכומי החודשים (חודש שהסתיים — מסמך סיכום אחד; החודשים האחרונים — מהזיכרון)
const statCache = new Map(); let statLoading = null;
async function loadStats(months) {
  const need = months.filter((m) => !statCache.has(m));
  const res = await Promise.all(need.map((m) => monthItems(m).catch((e) => { console.error(e); return []; })));
  need.forEach((m, i) => statCache.set(m, res[i].map((x) => ({ date: x.d, start: x.s, serviceId: x.v, status: x.st, phone: x.p }))));
}
function statsView() {
  const price = (a) => data.services.find((s) => s.id === a.serviceId)?.price || 0;
  const want = Array.from({ length: 13 }, (_, i) => shiftMonth(statMonth, i - 12));
  // חודשים אחרונים — תמיד מהזיכרון העדכני (בלי קריאות)
  const recentFrom = ymd(new Date(Date.now() - 69 * 864e5)).slice(0, 7);
  for (const m of want) if (m > recentFrom) statCache.set(m, data.appointments.filter((a) => a.date.startsWith(m)));
  if (want.some((m) => !statCache.has(m))) {
    if (!statLoading) statLoading = loadStats(want).finally(() => { statLoading = null; if (tab === 'stats') render(); });
    return '<div class="card"><p class="muted" style="text-align:center">טוען סטטיסטיקות...</p></div>';
  }
  const inMonth = (ym) => statCache.get(ym) || [];
  const booked = (ym) => inMonth(ym).filter((a) => a.status === 'booked');
  const cur = booked(statMonth), prev = booked(shiftMonth(statMonth, -1));
  const cancelled = inMonth(statMonth).filter((a) => a.status === 'cancelled').length;
  const income = cur.reduce((s, a) => s + price(a), 0), prevIncome = prev.reduce((s, a) => s + price(a), 0);
  const today = ymd(new Date());
  const done = cur.filter((a) => a.date < today || (a.date === today && a.end <= new Date().toTimeString().slice(0, 5))).length;
  // לקוחות חדשים: טלפון שלא הופיע בשום תור לפני החודש
  const firstSeen = new Map();
  for (const a of [...statCache.values()].flat().filter((x) => x.status === 'booked' && x.phone).sort((x, y) => x.date.localeCompare(y.date)))
    if (!firstSeen.has(a.phone)) firstSeen.set(a.phone, a.date);
  const uniq = new Set(cur.map((a) => a.phone).filter(Boolean));
  const fresh = [...uniq].filter((p) => (firstSeen.get(p) || '').startsWith(statMonth)).length;
  const delta = (a, b) => { const d = pct(a, b); return d === null ? '' : `<small class="${d >= 0 ? 'up' : 'down'}">${d >= 0 ? '▲' : '▼'} ${Math.abs(d)}% מהחודש הקודם</small>`; };
  // 12 חודשים אחרונים עד החודש הנבחר
  const months = Array.from({ length: 12 }, (_, i) => shiftMonth(statMonth, i - 11));
  const monthBars = months.map((m) => { const n = booked(m).length; return { k: m, v: n, label: HEB_MONTHS[+m.slice(5) - 1].slice(0, 3), tip: `${monthLabel(m)}: ${n} תורים · ₪${fmt(booked(m).reduce((s, a) => s + price(a), 0))}` }; });
  // לפי שירות
  const bySvc = data.services.map((s) => { const list = cur.filter((a) => a.serviceId === s.id); return { label: s.name, v: list.length, tip: `${s.name}: ${list.length} תורים · ₪${fmt(list.length * s.price)}` }; }).filter((x) => x.v).sort((a, b) => b.v - a.v);
  // לפי יום בשבוע
  const byDay = DAY_NAMES.map((n, i) => { const v = cur.filter((a) => parseYmd(a.date).getDay() === i).length; return { k: i, v, label: ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'][i], tip: `יום ${n}: ${v} תורים` }; });
  // לפי שעה
  const hrs = {}; cur.forEach((a) => { const h = a.start.slice(0, 2); hrs[h] = (hrs[h] || 0) + 1; });
  const hKeys = Object.keys(hrs).sort();
  const byHour = hKeys.length ? Array.from({ length: +hKeys.at(-1) - +hKeys[0] + 1 }, (_, i) => { const h = String(+hKeys[0] + i).padStart(2, '0'); return { k: h, v: hrs[h] || 0, label: h, tip: `${h}:00–${h}:59: ${hrs[h] || 0} תורים` }; }) : [];
  const busiest = byDay.reduce((m, x) => (x.v > m.v ? x : m), { v: 0 });

  return `<div class="card"><div class="row month-nav"><button class="btn ghost sm" style="flex:0" data-mshift="-1">→</button>
      <h2 style="margin:0;text-align:center">${monthLabel(statMonth)}</h2><button class="btn ghost sm" style="flex:0" data-mshift="1">←</button></div></div>
    <div class="tiles">
      <div class="tile big"><span>תספורות החודש</span><b>${fmt(cur.length)}</b>${delta(cur.length, prev.length)}<small class="muted">${done} כבר בוצעו · ${cur.length - done} עתידיים</small></div>
      <div class="tile"><span>הכנסה</span><b>₪${fmt(income)}</b>${delta(income, prevIncome)}</div>
      <div class="tile"><span>ממוצע לתור</span><b>₪${cur.length ? fmt(Math.round(income / cur.length)) : 0}</b></div>
      <div class="tile"><span>לקוחות</span><b>${fmt(uniq.size)}</b><small class="muted">${fresh} חדשים</small></div>
      <div class="tile"><span>ביטולים</span><b>${fmt(cancelled)}</b><small class="muted">${cur.length + cancelled ? Math.round((cancelled / (cur.length + cancelled)) * 100) : 0}% מהתורים</small></div>
    </div>
    <div class="card"><h2>תספורות לפי חודש</h2><p class="muted">12 החודשים האחרונים · לחצו על עמודה לפרטים</p>${vbars(monthBars, { highlight: statMonth })}</div>
    ${cur.length ? `<div class="card"><h2>לפי שירות</h2>${hbars(bySvc)}</div>
    <div class="card"><h2>לפי יום בשבוע</h2>${busiest.v ? `<p class="muted">היום העמוס ביותר: יום ${DAY_NAMES[busiest.k]}</p>` : ''}${vbars(byDay)}</div>
    ${byHour.length ? `<div class="card"><h2>לפי שעה</h2><p class="muted">באיזו שעה מתחילים הכי הרבה תורים</p>${vbars(byHour)}</div>` : ''}`
    : '<div class="card"><p class="muted" style="text-align:center">אין תורים בחודש הזה.</p></div>'}
    <details class="card"><summary>טבלת חודשים</summary><table class="stable"><thead><tr><th>חודש</th><th>תורים</th><th>הכנסה</th></tr></thead><tbody>
      ${months.slice().reverse().map((m) => `<tr><td>${monthLabel(m)}</td><td>${booked(m).length}</td><td>₪${fmt(booked(m).reduce((s, a) => s + price(a), 0))}</td></tr>`).join('')}</tbody></table></details>
    <div class="tip" id="tip" hidden></div>`;
}

// ---------- גיבוי וייצוא ----------
const lastBackup = () => { try { return +localStorage.getItem('lastBackup') || 0; } catch { return 0; } };
const lastBackupText = () => lastBackup() ? `גיבוי אחרון מהמכשיר הזה: ${new Date(lastBackup()).toLocaleDateString('he-IL')}` : 'עדיין לא נעשה גיבוי מהמכשיר הזה.';
const download = (content, name, type) => {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([content], { type })), download: name });
  document.body.append(a); a.click(); a.remove();
};
async function runExport(btn, kind) {
  const label = btn.textContent; btn.disabled = true; btn.textContent = 'מכין קובץ...';
  try {
    const all = await allAppointments();
    const stamp = ymd(new Date());
    if (kind === 'people') {
      // שורה אחת לכל לקוח (לפי טלפון)
      const today = ymd(new Date()), people = new Map();
      for (const a of all) {
        const k = (a.phone || '').replace(/\D/g, '') || a.name; if (!k) continue;
        if (!people.has(k)) people.set(k, { name: a.name || '', phone: a.phone || '', visits: 0, cancelled: 0, first: '', last: '', next: '', spent: 0 });
        const p = people.get(k); if (a.name) p.name = a.name;
        if (a.status === 'cancelled') { p.cancelled++; continue; }
        if (a.date <= today) { p.visits++; p.spent += data.services.find((x) => x.id === a.serviceId)?.price || 0;
          if (!p.first || a.date < p.first) p.first = a.date; if (a.date > p.last) p.last = a.date; }
        else if (!p.next || a.date < p.next) p.next = `${a.date} ${a.start}`;
      }
      const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const rows = [['שם', 'טלפון', 'ביקורים', 'ביקור ראשון', 'ביקור אחרון', 'התור הבא', 'ביטולים', 'סה״כ ₪'],
        ...[...people.values()].sort((a, b) => b.visits - a.visits || a.name.localeCompare(b.name, 'he'))
          .map((p) => [p.name, p.phone, p.visits, p.first, p.last, p.next, p.cancelled, p.spent])];
      download('\ufeff' + rows.map((r) => r.map(cell).join(',')).join('\r\n'), `customers-${stamp}.csv`, 'text/csv;charset=utf-8');
    } else if (kind === 'csv') {
      const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const rows = [['תאריך', 'יום', 'שעה', 'עד', 'שירות', 'מחיר', 'לקוח', 'טלפון', 'הערות', 'סטטוס'],
        ...all.map((a) => { const sv = data.services.find((x) => x.id === a.serviceId);
          return [a.date, DAY_NAMES[parseYmd(a.date).getDay()], a.start, a.end, sv?.name || '', sv?.price ?? '', a.name || '', a.phone || '', a.notes || '', a.status === 'cancelled' ? 'בוטל' : 'נקבע']; })];
      download('﻿' + rows.map((r) => r.map(cell).join(',')).join('\r\n'), `appointments-${stamp}.csv`, 'text/csv;charset=utf-8');
    } else {
      const settings = { business: data.business, services: data.services, staff: data.staff, hours: data.hours, daysOff: data.daysOff, blocks: data.blocks };
      download(JSON.stringify({ exportedAt: new Date().toISOString(), settings, appointments: all }, null, 2), `backup-${stamp}.json`, 'application/json');
    }
    try { localStorage.setItem('lastBackup', Date.now()); } catch {}
    document.getElementById('backupNag')?.remove();
  } catch (e) { console.error(e); alert('הייצוא נכשל. בדקו את החיבור לאינטרנט.'); }
  btn.disabled = false; btn.textContent = label;
}
// תזכורת חודשית לגיבוי
const backupNag = () => Date.now() - lastBackup() > 30 * 864e5
  ? `<div class="card nag" id="backupNag"><b>💾 הגיע הזמן לגיבוי החודשי</b><p class="muted">שומר עותק של כל התורים והלקוחות אצלך בטלפון.</p>
     <div class="row"><button class="btn sm" id="nagCsv">📊 אקסל</button><button class="btn ghost sm" id="nagJson">💾 גיבוי מלא</button><button class="btn ghost sm" id="nagLater">אחר כך</button></div></div>` : '';

// ---------- חיפוש לקוח בכל ההיסטוריה ----------
function searchSheet() {
  const el = sheet(`<h2>🔍 חיפוש לקוח</h2><p class="muted">לפי טלפון מלא, או תחילת השם. מציג תורים מכל הזמנים.</p>
    <form id="sq" class="row"><input name="q" placeholder="למשל: 0501234567 או דני" autocomplete="off" required><button class="btn" style="flex:0">חיפוש</button></form>
    <div id="sres"></div>`);
  const f = el.querySelector('#sq'), res = el.querySelector('#sres');
  f.q.focus();
  f.onsubmit = async (e) => {
    e.preventDefault(); res.innerHTML = '<p class="muted">מחפש...</p>';
    try {
      const list = (await searchCustomer(f.q.value)).sort((a, b) => (b.date + b.start).localeCompare(a.date + a.start));
      if (!list.length) { res.innerHTML = '<p class="muted">לא נמצאו תורים.</p>'; return; }
      const people = new Map(); list.forEach((a) => { const k = a.phone || a.name; if (!people.has(k)) people.set(k, []); people.get(k).push(a); });
      res.innerHTML = [...people.values()].map((arr) => {
        const done = arr.filter((a) => a.status === 'booked').length, p0 = arr[0];
        return `<div class="card" style="margin-top:10px"><b>${esc(p0.name || '')}</b> <span class="muted" dir="ltr">${esc(p0.phone || '')}</span>
          <p class="muted" style="margin:4px 0">${done} תורים${arr.length > done ? ` · ${arr.length - done} בוטלו` : ''}</p>
          ${arr.map((a) => { const d = parseYmd(a.date); return `<button class="sres-row" data-goto="${a.date}">
            <span>${d.getDate()}/${d.getMonth() + 1}/${String(d.getFullYear()).slice(2)} · ${a.start}</span><span>${esc(name(data.services, a.serviceId))}</span>
            ${a.status === 'cancelled' ? '<span class="badge cancel">בוטל</span>' : ''}</button>`; }).join('')}</div>`;
      }).join('');
      res.querySelectorAll('[data-goto]').forEach((b) => (b.onclick = () => { el.hidden = true; day = b.dataset.goto; setView('day'); tab = 'appts'; render(); }));
    } catch (err) { console.error(err); res.innerHTML = '<p class="muted">החיפוש נכשל. בדקו את החיבור לאינטרנט.</p>'; }
  };
}
// טעינת תאריכים ישנים (מעבר ל-70 יום) כשמנווטים אליהם ביומן
function ensureRange() {
  const d = parseYmd(day); let from = day, to = day;
  if (calView === 'week') { const s0 = new Date(d); s0.setDate(d.getDate() - d.getDay()); const e0 = new Date(s0); e0.setDate(s0.getDate() + 6); from = ymd(s0); to = ymd(e0); }
  loadRange(from, to).then((loaded) => loaded && tab === 'appts' && render(), (e) => console.error(e));
}

// ---------- רשימת המתנה (מנהל) ----------
function waitCard(key) {
  const list = (data.waitlist || []).filter((w) => w.date === key).sort((a, b) => a.createdAt - b.createdAt);
  if (!list.length) return '';
  const d = parseYmd(key);
  return `<div class="card wait-card"><h2>⏳ רשימת המתנה (${list.length})</h2>
    ${list.map((w) => { const ph = (w.phone || '').replace(/\D/g, '');
      const msg = `היי ${w.name}, התפנה מקום ל${name(data.services, w.serviceId)} ביום ${DAY_NAMES[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}. רוצה שאקבע לך?`;
      return `<div class="appt"><div><b>${esc(w.name)}</b> <span class="muted">· ${esc(name(data.services, w.serviceId))}</span>${w.notes ? `<br><span class="muted">${esc(w.notes)}</span>` : ''}</div>
        <div class="row" style="flex:0"><a class="btn ghost sm" target="_blank" href="https://wa.me/972${ph.replace(/^0/, '')}?text=${encodeURIComponent(msg)}">💬</a>
        <button class="btn ghost sm" data-wdel="${w.id}" aria-label="הסרה מהרשימה">✕</button></div></div>`; }).join('')}</div>`;
}

const views = {
  stats: () => statsView(),
  // ---------- יומן תורים ----------
  appts() {
    if (calView === 'week') return weekView();
    const d = parseYmd(day);
    const items = [
      ...data.appointments.filter((a) => a.date === day).map((a) => ({ ...a, kind: 'appt' })),
      ...data.blocks.filter((b) => b.date === day).map((b) => ({ ...b, start: b.from, end: b.to, kind: 'block' })),
    ].sort((a, b) => toMin(a.start) - toMin(b.start));
    const booked = items.filter((x) => x.kind === 'appt' && x.status === 'booked');
    const income = booked.reduce((s, a) => s + (data.services.find((x) => x.id === a.serviceId)?.price || 0), 0);
    return `${backupNag()}${notifyBar()}${dayTimeline(d, booked.length, income)}
    <div class="card"><h2>חסימת זמן / יום חופש</h2><form id="bf">
      <div class="row"><div><label>מ-</label><input name="from" type="time" value="12:00" required></div><div><label>עד</label><input name="to" type="time" value="13:00" required></div></div>
      <label>למי</label><select name="staffId"><option value="all">כולם</option>${data.staff.map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select>
      <label>הערה</label><input name="note" placeholder="הפסקה / סידורים">
      <button class="btn full">חסימת הזמן ביום הנבחר</button></form>
      <button class="btn ghost full" id="dayoff">${data.daysOff.includes(day) ? 'ביטול יום חופש' : 'סימון כל היום כיום חופש'}</button>
    </div>`;
  },

  // ---------- שירותים ----------
  services: () => `<div class="card"><h2>שירותים</h2>${data.services.map((s) => `<form class="card" data-id="${s.id}">
      <label>שם</label><input name="name" value="${esc(s.name)}" required>
      <div class="row"><div><label>משך (דק׳)</label><input name="duration" type="number" min="0" step="5" value="${s.duration}"></div>
      <div><label>מחיר ₪</label><input name="price" type="number" min="0" value="${s.price}"></div></div>
      <label>תיאור</label><input name="desc" value="${esc(s.desc)}">
      <div class="row" style="margin-top:10px"><button class="btn sm">שמירה</button><button type="button" class="btn danger sm" data-del="${s.id}">מחיקה</button></div>
    </form>`).join('')}<button class="btn full" id="add">+ שירות חדש</button></div>`,

  // ---------- צוות ----------
  staff: () => `<div class="card"><h2>אנשי צוות</h2>${data.staff.map((p) => `<form class="card" data-id="${p.id}">
      <label>שם</label><input name="name" value="${esc(p.name)}" required>
      <label>שירותים שנותן/ת</label>${data.services.map((s) => `<label style="display:flex;gap:8px;color:var(--text)">
        <input type="checkbox" name="svc" value="${s.id}" style="width:auto" ${p.services.includes(s.id) ? 'checked' : ''}>${esc(s.name)}</label>`).join('')}
      <div class="row" style="margin-top:10px"><button class="btn sm">שמירה</button><button type="button" class="btn danger sm" data-del="${p.id}">מחיקה</button></div>
    </form>`).join('')}<button class="btn full" id="add">+ איש צוות</button></div>`,

  // ---------- שעות פעילות ----------
  hours: () => `<div class="card"><h2>שעות פעילות</h2><p class="muted">אפשר כמה טווחים ביום (למשל הפסקת צהריים). יום בלי טווחים = סגור.</p>
    ${DAY_NAMES.map((n, i) => `<div class="card"><b>יום ${n}</b>
      ${(data.hours[i] || []).map((r, j) => `<div class="row" style="margin-top:8px">
        <input type="time" data-d="${i}" data-j="${j}" data-k="from" value="${r.from}">
        <input type="time" data-d="${i}" data-j="${j}" data-k="to" value="${r.to}">
        <button class="btn danger sm" style="flex:0" data-rm="${i}:${j}">✕</button></div>`).join('') || '<p class="muted">סגור</p>'}
      <button class="btn ghost sm" data-addr="${i}" style="margin-top:8px">+ טווח שעות</button></div>`).join('')}</div>`,

  // ---------- תמונות ----------
  images() {
    const b = data.business, gal = b.gallery || [];
    const one = (k, title, hint) => `<div class="card"><h2>${title}</h2><p class="muted">${hint}</p>
      <div class="imgbox box-${k}" data-ref="${esc(b[k] || '')}">${b[k] ? '' : '<span class="muted">אין תמונה</span>'}</div>
      <div class="row" style="margin-top:10px"><label class="btn sm" style="margin:0;color:#fff">📤 ${b[k] ? 'החלפה' : 'העלאה'}<input type="file" accept="image/*" data-up="${k}" hidden></label>
      ${b[k] ? `<button class="btn danger sm" data-rmimg="${k}">הסרה</button>` : ''}</div></div>`;
    return one('cover', 'תמונת נושא', 'התמונה הרחבה בראש העמוד.') + one('logo', 'תמונת פרופיל', 'הלוגו בריבוע העגול. כדאי תמונה מרובעת.') +
      `<div class="card"><h2>גלריה (${gal.length})</h2><p class="muted">התמונה הראשונה היא הגדולה. אפשר לבחור כמה תמונות ביחד.</p>
      <div class="gal-admin">${gal.map((r, i) => `<div class="gitem"><img data-ref="${esc(r)}" alt="">
        <div class="gbtns">${i ? `<button data-gfirst="${i}" title="להעביר לראשונה">⭐</button>` : ''}<button data-gdel="${i}" title="מחיקה">✕</button></div></div>`).join('')}</div>
      <label class="btn full" style="color:#fff">📤 הוספת תמונות<input type="file" accept="image/*" multiple data-up="gallery" hidden></label></div>
      <p class="muted" id="upStatus" style="text-align:center"></p>`;
  },

  // ---------- הגדרות ----------
  settings() {
    const b = data.business;
    const f = (k, l, t = 'text') => `<label>${l}</label><input name="${k}" type="${t}" value="${esc(b[k])}">`;
    return `<div class="card"><h2>פרטי העסק</h2><form id="sf">
      ${f('name', 'שם העסק')}${f('about', 'תיאור קצר')}${f('address', 'כתובת')}
      <h2 style="margin-top:18px">כפתורי קשר</h2>
      <p class="muted">כפתור מופיע בעמוד רק כשהשדה שלו מלא.</p>
      ${f('phone', '📞 טלפון — מספר (למשל 0501234567)', 'tel')}
      ${f('whatsapp', '💬 וואטסאפ — מספר או קישור (wa.me/...). ריק = לפי הטלפון')}
      ${f('instagram', '📷 אינסטגרם — קישור לפרופיל או שם משתמש')}
      ${f('tiktok', '🎵 טיקטוק — קישור לפרופיל או שם משתמש')}
      ${f('waze', '🚗 Waze — קישור (ב-Waze: שיתוף ← העתקת קישור) או כתובת. ריק = לפי הכתובת')}
      ${f('google', '⭐ ביקורות בגוגל — קישור לכתיבת ביקורת (מ-Google Business Profile ← "בקשת ביקורות")')}
      <div id="preview" class="muted" style="font-size:13px;margin-top:8px"></div>
      <h2 style="margin-top:18px">עיצוב</h2>
      ${f('color', 'צבע ראשי', 'color')}
      <h2 style="margin-top:18px">חוקי הזמנה</h2>
      ${f('slotStep', 'מרווח בין תורים (דק׳)', 'number')}${f('maxDaysAhead', 'כמה ימים קדימה אפשר להזמין', 'number')}
      ${f('minNoticeMinutes', 'זמן מינימלי לפני תור (דק׳)', 'number')}${f('cancelHoursBefore', 'ביטול עצמי עד X שעות לפני', 'number')}
      ${cloud ? '' : f('adminPin', 'קוד מנהל', 'password')}
      <button class="btn full">שמירה</button></form>
      <h2 style="margin-top:18px">גיבוי וייצוא</h2>
      <p class="muted">${lastBackupText()}</p>
      <button class="btn full" id="exportPeople">👥 ייצוא רשימת הלקוחות לאקסל</button>
      <button class="btn ghost full" id="exportCsv">📊 ייצוא כל התורים לאקסל</button>
      <button class="btn ghost full" id="export">💾 גיבוי מלא (קובץ)</button>
      <button class="btn ghost full" id="logout">יציאה</button></div>`;
  },
};

const binds = {
  stats() {
    app.querySelectorAll('[data-mshift]').forEach((b) => (b.onclick = () => { statMonth = shiftMonth(statMonth, +b.dataset.mshift); render(); }));
    const tip = document.getElementById('tip');
    app.querySelectorAll('[data-tip]').forEach((el) => {
      const show = () => { if (!el.dataset.tip) return; tip.textContent = el.dataset.tip; tip.hidden = false;
        const r = el.getBoundingClientRect(); tip.style.top = `${r.top + scrollY - 40}px`; tip.style.left = `${Math.min(Math.max(8, r.left + r.width / 2 - tip.offsetWidth / 2), innerWidth - tip.offsetWidth - 8)}px`; };
      el.onmouseenter = show; el.onclick = show; el.onmouseleave = () => (tip.hidden = true);
    });
  },
  images() {
    app.querySelectorAll('[data-ref]').forEach((el) => imageSrc(el.dataset.ref).then((src) => {
      if (!src) return;
      if (el.tagName === 'IMG') el.src = src; else el.innerHTML = `<img src="${src}" alt="">`;
    }));
    const status = (t) => { const el = document.getElementById('upStatus'); if (el) el.textContent = t; };
    app.querySelectorAll('[data-up]').forEach((inp) => (inp.onchange = async () => {
      const kind = inp.dataset.up, files = [...inp.files];
      if (!files.length) return;
      try {
        for (let i = 0; i < files.length; i++) {
          status(`מעלה תמונה ${i + 1} מתוך ${files.length}...`);
          const ref = await uploadImage(files[i], kind);
          if (kind === 'gallery') data.business.gallery = [...(data.business.gallery || []), ref];
          else { await deleteImage(data.business[kind]); data.business[kind] = ref; }
        }
        await commit(); status('✓ נשמר');
      } catch (e) { console.error(e); status(''); alert(e.message || 'ההעלאה נכשלה'); }
    }));
    app.querySelectorAll('[data-rmimg]').forEach((btn) => (btn.onclick = async () => {
      if (!confirm('להסיר את התמונה?')) return;
      const k = btn.dataset.rmimg; await deleteImage(data.business[k]); data.business[k] = ''; commit();
    }));
    app.querySelectorAll('[data-gdel]').forEach((btn) => (btn.onclick = async () => {
      if (!confirm('למחוק את התמונה מהגלריה?')) return;
      const g = [...data.business.gallery]; const [r] = g.splice(+btn.dataset.gdel, 1);
      data.business.gallery = g; await deleteImage(r); commit();
    }));
    app.querySelectorAll('[data-gfirst]').forEach((btn) => (btn.onclick = () => {
      const g = [...data.business.gallery]; const [r] = g.splice(+btn.dataset.gfirst, 1);
      data.business.gallery = [r, ...g]; commit();
    }));
  },
  appts() {
    ensureRange();
    app.querySelectorAll('[data-search]').forEach((b) => (b.onclick = searchSheet));
    const nc = document.getElementById('nagCsv'); if (nc) nc.onclick = (e) => runExport(e.target, 'csv');
    const nj = document.getElementById('nagJson'); if (nj) nj.onclick = (e) => runExport(e.target, 'json');
    const nl = document.getElementById('nagLater'); if (nl) nl.onclick = () => { try { localStorage.setItem('lastBackup', Date.now() - 23 * 864e5); } catch {} document.getElementById('backupNag')?.remove(); };
    const en = document.getElementById('enableNotif');
    if (en) en.onclick = async () => { await Notification.requestPermission(); render(); if (Notification.permission === 'granted') showNotif('🔔 התראות הופעלו', 'תקבלו התראה על כל תור חדש'); };
    app.querySelectorAll('[data-view]').forEach((b) => (b.onclick = () => { setView(b.dataset.view); render(); }));
    app.querySelectorAll('[data-goday]').forEach((b) => (b.onclick = () => { day = b.dataset.goday; setView('day'); render(); }));
    app.querySelectorAll('[data-shift]').forEach((b) => (b.onclick = () => {
      const d = parseYmd(day); d.setDate(d.getDate() + Number(b.dataset.shift)); day = ymd(d); render();
    }));
    if (calView === 'week') return;
    document.getElementById('day').onchange = (e) => { if (e.target.value) { day = e.target.value; render(); } };
    const cs = document.getElementById('calStaff'); if (cs) cs.onchange = () => { calStaff = cs.value; render(); };
    app.querySelectorAll('[data-appt]').forEach((b) => (b.onclick = () => apptSheet(b.dataset.appt)));
    app.querySelectorAll('[data-wdel]').forEach((b) => (b.onclick = () => { if (confirm('להסיר מרשימת ההמתנה?')) removeWaitlist(b.dataset.wdel).then(render, () => alert('ההסרה נכשלה')); }));
    app.querySelectorAll('[data-unblockask]').forEach((b) => (b.onclick = () => {
      if (confirm('להסיר את החסימה?')) { data.blocks = data.blocks.filter((x) => x.id !== b.dataset.unblockask); commit(); }
    }));
    document.getElementById('addAppt').onclick = newApptSheet;
    const tl = app.querySelector('.timeline .tevent, .timeline .nowline');
    if (tl && !render._scrolled) { render._scrolled = true; tl.scrollIntoView({ block: 'center' }); }
    app.querySelectorAll('[data-cancel]').forEach((b) => (b.onclick = () => {
      if (confirm('לבטל את התור?')) cancel(data.appointments.find((x) => x.id === b.dataset.cancel) || b.dataset.cancel).then(render, (e) => { console.error(e); alert('הביטול נכשל'); });
    }));
    app.querySelectorAll('[data-unblock]').forEach((b) => (b.onclick = () => { data.blocks = data.blocks.filter((x) => x.id !== b.dataset.unblock); commit(); }));
    document.getElementById('bf').onsubmit = (e) => {
      e.preventDefault(); const f = Object.fromEntries(new FormData(e.target));
      if (toMin(f.to) <= toMin(f.from)) return alert('שעת הסיום חייבת להיות אחרי ההתחלה');
      data.blocks.push({ id: uid(), date: day, ...f }); commit();
    };
    document.getElementById('dayoff').onclick = () => {
      data.daysOff = data.daysOff.includes(day) ? data.daysOff.filter((x) => x !== day) : [...data.daysOff, day]; commit();
    };
  },
  services() {
    app.querySelectorAll('form[data-id]').forEach((form) => (form.onsubmit = (e) => {
      e.preventDefault(); const f = Object.fromEntries(new FormData(form));
      Object.assign(data.services.find((s) => s.id === form.dataset.id), { name: f.name, desc: f.desc, duration: Math.max(0, +f.duration || 0), price: +f.price }); commit();
    }));
    app.querySelectorAll('[data-del]').forEach((b) => (b.onclick = () => {
      if (!confirm('למחוק את השירות?')) return;
      data.services = data.services.filter((s) => s.id !== b.dataset.del);
      data.staff.forEach((p) => (p.services = p.services.filter((x) => x !== b.dataset.del))); commit();
    }));
    document.getElementById('add').onclick = () => {
      const id = uid(); data.services.push({ id, name: 'שירות חדש', duration: 30, price: 100, desc: '' });
      data.staff.forEach((p) => p.services.push(id)); commit();
    };
  },
  staff() {
    app.querySelectorAll('form[data-id]').forEach((form) => (form.onsubmit = (e) => {
      e.preventDefault(); const fd = new FormData(form);
      Object.assign(data.staff.find((p) => p.id === form.dataset.id), { name: fd.get('name'), services: fd.getAll('svc') }); commit();
    }));
    app.querySelectorAll('[data-del]').forEach((b) => (b.onclick = () => {
      if (confirm('למחוק את איש הצוות?')) { data.staff = data.staff.filter((p) => p.id !== b.dataset.del); commit(); }
    }));
    document.getElementById('add').onclick = () => { data.staff.push({ id: uid(), name: 'עובד/ת חדש/ה', services: data.services.map((s) => s.id) }); commit(); };
  },
  hours() {
    app.querySelectorAll('input[data-d]').forEach((i) => (i.onchange = () => { data.hours[i.dataset.d][i.dataset.j][i.dataset.k] = i.value; saveSettings().catch(() => alert('השמירה נכשלה')); }));
    app.querySelectorAll('[data-rm]').forEach((b) => (b.onclick = () => { const [d, j] = b.dataset.rm.split(':'); data.hours[d].splice(j, 1); commit(); }));
    app.querySelectorAll('[data-addr]').forEach((b) => (b.onclick = () => { (data.hours[b.dataset.addr] ||= []).push({ from: '09:00', to: '17:00' }); commit(); }));
  },
  settings() {
    document.getElementById('sf').onsubmit = (e) => {
      e.preventDefault(); const f = Object.fromEntries(new FormData(e.target));
      for (const k of ['slotStep', 'maxDaysAhead', 'minNoticeMinutes', 'cancelHoursBefore']) f[k] = Math.max(0, +f[k]) || data.business[k];
      Object.assign(data.business, f); commit().then(() => alert('נשמר ✓'));
    };
    const pv = () => {
      const f = Object.fromEntries(new FormData(document.getElementById('sf')));
      const L = socialLinks({ ...data.business, ...f });
      const n = { whatsapp: 'וואטסאפ', phone: 'טלפון', instagram: 'אינסטגרם', tiktok: 'טיקטוק', waze: 'Waze', google: 'ביקורת בגוגל' };
      document.getElementById('preview').innerHTML = 'בדיקת קישורים: ' + (Object.keys(n).filter((k) => L[k]).map((k) => `<a href="${esc(L[k])}" target="_blank" rel="noopener">${n[k]}</a>`).join(' · ') || 'אין');
    };
    document.getElementById('sf').oninput = pv; pv();
    document.getElementById('export').onclick = (e) => runExport(e.target, 'json');
    document.getElementById('exportCsv').onclick = (e) => runExport(e.target, 'csv');
    document.getElementById('exportPeople').onclick = (e) => runExport(e.target, 'people');
    document.getElementById('logout').onclick = async () => { await adminLogout(); isAdmin = false; render(); };
  },
};

app.innerHTML = '<p class="muted" style="text-align:center">טוען...</p>';
init({ admin: true }).then((d) => {
  data = d;
  checkNewBookings(); // רושמים את התורים הקיימים, כדי להתריע רק על חדשים
  checkWaitAndCancels();
  watchAdmin((ok) => { isAdmin = ok; render(); if (ok) { checkNewBookings(); syncBusy().then((n) => n && console.info('synced', n)); } });
  // עדכון חי של היומן כשנכנס תור חדש
  onChange(() => { if (isAdmin) { checkNewBookings(); checkWaitAndCancels(); } if (isAdmin && tab === 'appts') render(); });
}).catch((e) => { console.error(e); app.innerHTML = '<p class="muted">שגיאה בטעינה. רעננו את הדף.</p>'; });
