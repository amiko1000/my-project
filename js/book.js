import { init, onChange, joinWaitlist, imageSrc, socialLinks, watchAdmin, adminLogout, saveSettings, uploadImage, deleteImage, book, cancel, myBookings, freeSlots, staffFor, ymd, parseYmd, toMin, toTime, DAY_NAMES } from './store.js?v=1796735867';

let data = null;
const app = document.getElementById('app');
const state = { step: 'service', serviceId: null, staffId: null, date: null, time: null };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- כותרת העסק ----------
function renderHeader() {
  const b = data.business;
  document.title = `${b.name} - קביעת תור`;
  document.documentElement.style.setProperty('--primary', b.color || '#f26522');
  document.getElementById('bizName').textContent = b.name;
  document.getElementById('bizAbout').textContent = b.about;
  document.getElementById('bizAddr').textContent = b.address ? `📍 ${b.address}` : '';
  const cover = document.getElementById('cover');
  cover.style.backgroundImage = '';
  imageSrc(b.cover).then((src) => { if (src) cover.style.backgroundImage = `url("${src}")`; });
  const logo = document.getElementById('logo');
  logo.innerHTML = `<span>${esc(b.name.trim().charAt(0))}</span>`;
  imageSrc(b.logo).then((src) => { if (src) logo.innerHTML = `<img src="${src}" alt="${esc(b.name)}">`; });

  const I = {
    whatsapp: '<path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>',
    phone: '<path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2Z"/>',
    instagram: '<path d="M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5Zm0 2a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3H7Zm5 3.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9Zm0 2a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5ZM17.5 5.3a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4Z"/>',
    tiktok: '<path d="M16.6 2c.3 2.3 1.6 3.8 3.9 4v3.1c-1.4.1-2.6-.3-3.9-1.1v6.1c0 7.6-8.3 10-11.6 4.5-2.1-3.5-.8-9.7 6.1-9.9v3.3c-.5.1-1 .2-1.5.4-1.6.5-2.4 1.5-2.2 3.2.5 3.4 6.6 4.4 6.1-2.2V2h3.1Z"/>',
    google: '<path d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z"/>',
    waze: '<path d="M13.218 0C9.915 0 6.835 1.49 4.723 4.148c-1.515 1.913-2.31 4.272-2.31 6.706v1.739c0 .894-.62 1.738-1.862 1.813-.298.025-.547.224-.547.522-.05.82.82 2.31 2.012 3.502.82.844 1.788 1.515 2.832 2.036a3 3 0 0 0 2.955 3.528 2.966 2.966 0 0 0 2.931-2.385h2.509c.323 1.689 2.086 2.856 3.974 2.21 1.64-.546 2.36-2.409 1.763-3.924a12.84 12.84 0 0 0 1.838-1.465 10.73 10.73 0 0 0 3.18-7.65c0-2.882-1.118-5.589-3.155-7.625A10.899 10.899 0 0 0 13.218 0zm0 1.217c2.558 0 4.967.994 6.78 2.807a9.525 9.525 0 0 1 2.807 6.78A9.526 9.526 0 0 1 20 17.585a9.647 9.647 0 0 1-6.78 2.807h-2.46a3.008 3.008 0 0 0-2.93-2.41 3.03 3.03 0 0 0-2.534 1.367v.024a8.945 8.945 0 0 1-2.41-1.788c-.844-.844-1.316-1.614-1.515-2.11a2.858 2.858 0 0 0 1.441-.846 2.959 2.959 0 0 0 .795-2.036v-1.789c0-2.11.696-4.197 2.012-5.861 1.863-2.385 4.62-3.726 7.6-3.726zm-2.41 5.986a1.192 1.192 0 0 0-1.191 1.192 1.192 1.192 0 0 0 1.192 1.193A1.192 1.192 0 0 0 12 8.395a1.192 1.192 0 0 0-1.192-1.192zm7.204 0a1.192 1.192 0 0 0-1.192 1.192 1.192 1.192 0 0 0 1.192 1.193 1.192 1.192 0 0 0 1.192-1.193 1.192 1.192 0 0 0-1.192-1.192zm-7.377 4.769a.596.596 0 0 0-.546.845 4.813 4.813 0 0 0 4.346 2.757 4.77 4.77 0 0 0 4.347-2.757.596.596 0 0 0-.547-.845h-.025a.561.561 0 0 0-.521.348 3.59 3.59 0 0 1-3.254 2.061 3.591 3.591 0 0 1-3.254-2.061.64.64 0 0 0-.546-.348z"/>',
  };
  const icon = (k, href, label) => `<a href="${href}" target="_blank" rel="noopener" aria-label="${label}"><svg viewBox="0 0 24 24">${I[k]}</svg></a>`;
  const links = [];
  const L = socialLinks(b);
  const names = { whatsapp: 'וואטסאפ', phone: 'טלפון', instagram: 'אינסטגרם', tiktok: 'טיקטוק', waze: 'ניווט ב-Waze' }; // ביקורות בגוגל — לא בשורת הכפתורים, אלא אחרי קביעת התור
  for (const k of Object.keys(names)) if (L[k]) links.push(icon(k, esc(L[k]), names[k]));
  document.getElementById('bizLinks').innerHTML = links.join('');

  // גלריה
  const g = (b.gallery || []).filter(Boolean);
  const gal = document.getElementById('gallery');
  gal.hidden = !g.length;
  // גלריה בסגנון "סטוריז": כרטיסים גבוהים בגלילה לצדדים, ועל כל אחד עיגול עם הלוגו והשם
  gal.innerHTML = g.map((_, i) => `<figure class="gcard" data-i="${i}"><img class="gphoto" alt="" loading="lazy">
    <span class="gav"><img class="glogo" alt=""></span></figure>`).join('');
  gal.querySelectorAll('.gcard').forEach((el) => imageSrc(g[+el.dataset.i]).then((src) => { if (src) el.querySelector('.gphoto').src = src; }));
  // חצים: "עוד תמונות" (גלילה שמאלה ב-RTL) ו"חזרה"; נעלמים בקצוות
  const step = () => (gal.querySelector('.gcard')?.offsetWidth || 160) + 14;
  const prevB = document.getElementById('galPrev'), nextB = document.getElementById('galNext');
  const arrows = () => { const max = gal.scrollWidth - gal.clientWidth, pos = Math.abs(gal.scrollLeft);
    nextB.hidden = !g.length || pos >= max - 24; prevB.hidden = !g.length || pos <= 24; };
  nextB.onclick = () => gal.scrollBy({ left: -step() * 2, behavior: 'smooth' });
  prevB.onclick = () => gal.scrollBy({ left: step() * 2, behavior: 'smooth' });
  gal.onscroll = arrows; setTimeout(arrows, 50);
  imageSrc(b.logo).then((src) => gal.querySelectorAll('.glogo').forEach((im) => (src ? (im.src = src) : im.parentElement.classList.add('noimg'))));
  const lb = document.getElementById('lb'), lbImg = document.getElementById('lbImg');
  let cur = 0;
  const show = (i) => { cur = (i + g.length) % g.length; lbImg.src = ''; lb.hidden = false; imageSrc(g[cur]).then((src) => (lbImg.src = src)); };
  gal.querySelectorAll('[data-i]').forEach((el) => (el.onclick = () => show(+el.dataset.i)));
  lb.onclick = (e) => { if (e.target === lbImg && g.length > 1) show(cur + 1); else lb.hidden = true; };
  document.getElementById('myAppts').onclick = () => go('mine');
  renderOwner();
  document.getElementById('share').onclick = async () => {
    // כתובת נקייה לשיתוף: בלי index.html ובלי תוספות בסוף
    const url = location.origin + location.pathname.replace(/index\.html$/, '');
    try { if (navigator.share) return await navigator.share({ title: b.name, text: `קביעת תור ב-${b.name}`, url }); } catch { return; }
    try { await navigator.clipboard.writeText(url); alert('הקישור הועתק ✓'); } catch { prompt('העתיקו את הקישור:', url); }
  };
  const a11y = document.getElementById('a11yPanel');
  document.getElementById('a11y').onclick = () => (a11y.hidden = !a11y.hidden);
  // נגישות: משנים רק את המחלקות של הנגישות, לא נוגעים במחלקות אחרות של העמוד
  const A11Y = ['big', 'contrast', 'links'];
  const saveA = () => { try { localStorage.setItem('a11y', A11Y.filter((k) => document.body.classList.contains(k)).join(' ')); } catch {} };
  a11y.querySelectorAll('[data-a]').forEach((x) => (x.onclick = () => {
    if (x.dataset.a === 'reset') A11Y.forEach((k) => document.body.classList.remove(k)); else document.body.classList.toggle(x.dataset.a);
    saveA();
  }));
  try { const saved = (localStorage.getItem('a11y') || '').split(' '); A11Y.forEach((k) => document.body.classList.toggle(k, saved.includes(k))); } catch {}
}

const stepsBar = () => { const STEPS = data.staff.length > 1 ? ['service', 'staff', 'time', 'details'] : ['service', 'time', 'details'];
  return `<div class="steps">${STEPS.map((s, i) => `<span class="${i <= STEPS.indexOf(state.step) ? 'on' : ''}"></span>`).join('')}</div>`; };
const backBtn = (to) => `<button class="back" data-back="${to}">→ חזרה</button>`;

function go(step) {
  state.step = step; render();
  // גוללים לשלב הנוכחי (ולא לראש העמוד), כדי שהלקוח יראה מיד את הבחירה הבאה
  const top = step === 'service' ? 0 : app.getBoundingClientRect().top + scrollY - 12;
  window.scrollTo({ top, behavior: 'smooth' });
}

function render() {
  const views = { service: vService, staff: vStaff, time: vTime, details: vDetails, done: vDone, mine: vMine, wait: vWait, waitdone: vWaitDone };
  app.innerHTML = views[state.step]();
  app.querySelectorAll('[data-back]').forEach((b) => (b.onclick = () => go(b.dataset.back)));
  bind[state.step]?.();
}

// ---------- 1. שירות ----------
const vService = () => `${stepsBar()}<div class="card"><h2>בחרו שירות</h2><div class="list">
  ${data.services.map((s) => `<button class="opt" data-id="${s.id}">
    <span>${esc(s.name)}<small>${[+s.duration ? `${s.duration} דק׳` : '', s.desc ? esc(s.desc) : ''].filter(Boolean).join(' · ')}</small></span>
    <span class="price">₪${s.price}</span></button>`).join('')}</div></div>`;

// ---------- 2. איש צוות ----------
const vStaff = () => `${stepsBar()}<div class="card">${backBtn('service')}<h2>אצל מי?</h2><div class="list">
  <button class="opt" data-id="any"><span>לא משנה לי<small>הזמן הפנוי הראשון</small></span></button>
  ${staffFor(data, state.serviceId).map((p) => `<button class="opt" data-id="${p.id}"><span>${esc(p.name)}</span></button>`).join('')}
  </div></div>`;

// ---------- 3. תאריך ושעה ----------
function slotsFor(date) {
  const people = state.staffId === 'any' ? staffFor(data, state.serviceId) : data.staff.filter((p) => p.id === state.staffId);
  const map = new Map(); // time -> staffId
  for (const p of people) for (const t of freeSlots(data, state.serviceId, p.id, date)) if (!map.has(t)) map.set(t, p.id);
  return [...map.entries()].sort();
}

// יום פתוח (יש שעות פעילות, לא יום חופש, ולא אחרי סגירה של היום)
function isOpenDay(key) {
  const ranges = data.daysOff.includes(key) ? [] : (data.hours[parseYmd(key).getDay()] || []);
  if (!ranges.length) return false;
  if (key !== ymd(new Date())) return true;
  const now = new Date().getHours() * 60 + new Date().getMinutes();
  return ranges.some((r) => toMin(r.to) > now + 30);
}
function vTime() {
  const days = [];
  const today = new Date();
  for (let i = 0; i < data.business.maxDaysAhead; i++) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
    const key = ymd(d), has = slotsFor(key).length > 0;
    days.push({ d, key, has, full: !has && isOpenDay(key) });   // full = פתוח אבל אין מקום → רשימת המתנה
  }
  const cur = days.find((x) => x.key === state.date);
  if (!cur || !(cur.has || cur.full)) state.date = days.find((x) => x.has)?.key || days.find((x) => x.full)?.key || null;
  const slots = state.date ? slotsFor(state.date) : [];
  const waitBtn = (txt) => `<button class="btn ghost full" id="toWait">⏳ ${txt}</button>`;
  return `${stepsBar()}<div class="card">${backBtn(staffFor(data, state.serviceId).length > 1 ? 'staff' : 'service')}<h2>מתי נוח לכם?</h2>
    <div class="days">${days.map(({ d, key, has, full }) => `<button class="day ${key === state.date ? 'sel' : ''} ${full ? 'is-full' : ''}" data-date="${key}" ${has || full ? '' : 'disabled'}>
      <small>${DAY_NAMES[d.getDay()]}</small><b>${d.getDate()}</b><small>${full ? 'מלא' : `${d.getMonth() + 1}/${String(d.getFullYear()).slice(2)}`}</small></button>`).join('')}</div>
    ${slots.length ? `<div class="slots">${slots.map(([t, pid]) => `<button class="slot" data-time="${t}" data-staff="${pid}">${t}</button>`).join('')}</div>
        <p class="muted wait-hint">לא מצאתם שעה שמתאימה לכם?</p>${waitBtn('הצטרפות לרשימת ההמתנה')}`
      : state.date ? `<div class="full-day"><b>היום הזה מלא 😕</b><span class="muted">הצטרפו לרשימת ההמתנה, ונעדכן אתכם אם יתפנה מקום</span>${waitBtn('הצטרפות לרשימת ההמתנה')}</div>`
      : '<p class="muted">אין תורים פנויים בימים הקרובים.</p>'}
  </div>`;
}

// ---------- רשימת המתנה ----------
function vWait() {
  const s = data.services.find((x) => x.id === state.serviceId), d = parseYmd(state.date), me = myDetails();
  return `<div class="card">${backBtn('time')}<h2>⏳ רשימת המתנה</h2>
    <div class="summary"><div><span>שירות</span><b>${esc(s?.name)}</b></div><div><span>יום</span><b>יום ${DAY_NAMES[d.getDay()]}, ${d.getDate()}/${d.getMonth() + 1}</b></div></div>
    <p class="muted">אם יתפנה מקום ביום הזה — ניצור איתכם קשר בוואטסאפ.</p>
    <form id="wf">
      <label>שם מלא</label><input name="name" required autocomplete="name" value="${esc(me.name || '')}">
      <label>טלפון נייד</label><input name="phone" type="tel" required inputmode="tel" placeholder="05XXXXXXXX" autocomplete="tel" value="${esc(me.phone || '')}">
      <label>שעות שמתאימות לי (לא חובה)</label><input name="notes" placeholder="למשל: אחרי 16:00">
      <button class="btn full">הרשמה לרשימת ההמתנה</button>
    </form></div>`;
}
const vWaitDone = () => `<div class="card ok"><div class="big">⏳</div><h2>נרשמתם לרשימת ההמתנה</h2>
  <p class="muted">אם יתפנה מקום — נעדכן אתכם בוואטסאפ.</p><button class="btn full" id="again2">חזרה לקביעת תור</button></div>`;

// ---------- 4. פרטים ----------
function summary() {
  const s = data.services.find((x) => x.id === state.serviceId);
  const p = data.staff.find((x) => x.id === state.staffId);
  const d = parseYmd(state.date);
  return `<div class="summary">
    <div><span>שירות</span><b>${esc(s.name)}</b></div>
    ${data.staff.length > 1 ? `<div><span>אצל</span><b>${esc(p?.name)}</b></div>` : ''}
    <div><span>תאריך</span><b>יום ${DAY_NAMES[d.getDay()]}, ${d.getDate()}/${d.getMonth() + 1}</b></div>
    <div><span>שעה</span><b>${state.time}</b></div>
    <div><span>מחיר</span><b>₪${s.price}</b></div></div>`;
}

// פרטי הלקוח נשמרים במכשיר שלו — בפעם הבאה הטופס כבר ממולא
const ME = 'my-details';
const myDetails = () => { try { return JSON.parse(localStorage.getItem(ME)) || {}; } catch { return {}; } };
const vDetails = () => { const me = myDetails(); return `${stepsBar()}<div class="card">${backBtn('time')}<h2>${me.name ? `היי ${esc(me.name.split(' ')[0])}, כמעט סיימנו 👋` : 'כמעט סיימנו'}</h2>${summary()}
  <form id="f">
    <label>שם מלא</label><input name="name" required autocomplete="name" value="${esc(me.name || '')}">
    <label>טלפון נייד</label><input name="phone" type="tel" required inputmode="tel" placeholder="05XXXXXXXX" autocomplete="tel" value="${esc(me.phone || '')}">
    <label>הערות (לא חובה)</label><textarea name="notes" rows="2"></textarea>
    <button class="btn full">אישור התור</button>
    ${me.name ? '<button type="button" class="link-btn" id="notMe">לא אני? ניקוי הפרטים</button>' : ''}
  </form></div>`; };

// ---------- סיום ----------
function vDone() {
  const a = state.lastAppt;
  const s = data.services.find((x) => x.id === a.serviceId);
  const start = `${a.date.replace(/-/g, '')}T${a.start.replace(':', '')}00`;
  const end = `${a.date.replace(/-/g, '')}T${a.end.replace(':', '')}00`;
  const gcal = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(s.name + ' - ' + data.business.name)}&dates=${start}/${end}&location=${encodeURIComponent(data.business.address)}`;
  const wa = `https://wa.me/${data.business.whatsapp}?text=${encodeURIComponent(`היי, קבעתי תור ל${s.name} ב-${a.date} בשעה ${a.start} (${a.name})`)}`;
  return `<div class="card ok"><div class="big">✅</div><h2>התור נקבע!</h2>${summary()}
    <div class="list" style="margin-top:14px">
      <a class="btn ghost" href="${gcal}" target="_blank">📅 הוספה ליומן Google</a>
      <button class="btn ghost" id="ics">📥 הוספה ליומן (קובץ)</button>
      ${data.business.whatsapp ? `<a class="btn ghost" href="${wa}" target="_blank">💬 שליחת אישור בוואטסאפ</a>` : ''}
      <div class="install-card"><b>📲 בפעם הבאה — בלחיצה אחת</b><span class="muted">התקינו את האפליקציה שלנו למסך הבית</span>
        <button class="btn install-cta">התקנת האפליקציה</button></div>
      ${socialLinks(data.business).google ? `<a class="btn review-btn" href="${esc(socialLinks(data.business).google)}" target="_blank" rel="noopener">⭐ ביקורת בגוגל</a>` : ''}
      <button class="btn" id="again">קביעת תור נוסף</button>
    </div></div>`;
}

// ---------- התורים שלי ----------
function vMine() {
  const now = new Date();
  // התורים ששמורים במכשיר, שעדיין מופיעים כתפוסים (כלומר לא בוטלו)
  const list = myBookings().map((b) => {
    const live = data.appointments.find((a) => a.id === b.id && a.status === 'booked');
    return live && { ...live, ...b, serviceId: b.serviceId || live.serviceId };
  }).filter((a) => a && new Date(`${a.date}T${a.end}`) > now).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
  // לקוח שכבר הגיע ב-30 הימים האחרונים — מבקשים ביקורת בגוגל
  const visited = myBookings().some((b) => {
    if (!b.date || !b.end) return false;
    const live = data.appointments.find((a) => a.id === b.id);
    if (live && live.status !== 'booked') return false;              // תור שבוטל לא נחשב
    const t = new Date(`${b.date}T${b.end}`);
    return t <= now && now - t < 30 * 864e5;
  });
  const gl = socialLinks(data.business).google;
  const review = visited && gl ? `<div class="review-card"><b>⭐ איך היה?</b>
    <span class="muted">נשמח מאוד אם תשאירו לנו ביקורת בגוגל — זה עוזר לנו המון</span>
    <a class="btn" href="${esc(gl)}" target="_blank" rel="noopener">כתיבת ביקורת בגוגל</a></div>` : '';
  return `<div class="card">${backBtn('service')}<h2>התורים שלי</h2>
    <p class="muted">מוצגים התורים שנקבעו מהמכשיר הזה.</p>
    ${(list.length ? list.map((a) => {
      const s = data.services.find((x) => x.id === a.serviceId);
      const dd = parseYmd(a.date);
      const hoursLeft = (new Date(`${a.date}T${a.start}`) - now) / 36e5;
      const canCancel = hoursLeft >= data.business.cancelHoursBefore;
      return `<div class="appt"><div><b>${esc(s?.name || 'תור')}</b><br><span class="muted">יום ${DAY_NAMES[dd.getDay()]} ${dd.getDate()}/${dd.getMonth() + 1} · ${a.start}</span></div>
        ${canCancel ? `<button class="btn danger sm" data-cancel="${a.id}">ביטול</button>` : `<span class="muted">לביטול התקשרו</span>`}</div>`;
    }).join('') : '<p class="muted">אין תורים עתידיים.</p>')}
    ${review}
  </div>`;
}

// ---------- אירועים ----------
const bind = {
  service() { app.querySelectorAll('.opt').forEach((b) => (b.onclick = () => {
    state.serviceId = b.dataset.id;
    const people = staffFor(data, state.serviceId);
    if (people.length === 1) { state.staffId = people[0].id; go('time'); } else go('staff');
  })); },
  staff() { app.querySelectorAll('.opt').forEach((b) => (b.onclick = () => { state.staffId = b.dataset.id; state.date = null; go('time'); })); },
  time() {
    app.querySelectorAll('.day').forEach((b) => (b.onclick = () => { state.date = b.dataset.date; render(); }));
    const tw = document.getElementById('toWait'); if (tw) tw.onclick = () => go('wait');
    app.querySelectorAll('.slot').forEach((b) => (b.onclick = () => {
      state.time = b.dataset.time; state.chosenStaff = b.dataset.staff;
      if (state.staffId === 'any') state.staffId = b.dataset.staff;
      go('details');
    }));
  },
  wait() {
    document.getElementById('wf').onsubmit = async (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.target));
      f.phone = f.phone.replace(/\D/g, '').replace(/^972/, '0');
      if (!/^0\d{8,9}$/.test(f.phone)) { alert('מספר הטלפון לא תקין. כתבו מספר ישראלי, למשל 0501234567'); return; }
      const btn = e.target.querySelector('button'); btn.disabled = true; btn.textContent = 'שומר...';
      try {
        await joinWaitlist({ date: state.date, serviceId: state.serviceId, name: f.name.trim(), phone: f.phone, notes: f.notes.trim() });
        try { localStorage.setItem(ME, JSON.stringify({ name: f.name.trim(), phone: f.phone })); } catch {}
        go('waitdone');
      } catch (err) { console.error(err); alert('לא הצלחנו לרשום אתכם. נסו שוב.'); btn.disabled = false; btn.textContent = 'הרשמה לרשימת ההמתנה'; }
    };
  },
  waitdone() { document.getElementById('again2').onclick = () => { Object.assign(state, { serviceId: null, staffId: null, date: null, time: null }); go('service'); }; },
  details() {
    const nm = document.getElementById('notMe');
    if (nm) nm.onclick = () => { try { localStorage.removeItem(ME); } catch {} render(); };
    document.getElementById('f').onsubmit = async (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.target));
      // טלפון: מקבלים גם עם מקפים/רווחים/972, ושומרים בפורמט 05XXXXXXXX
      f.phone = f.phone.replace(/\D/g, '').replace(/^972/, '0');
      if (!/^0\d{8,9}$/.test(f.phone)) { alert('מספר הטלפון לא תקין. כתבו מספר ישראלי, למשל 0501234567'); return; }
      const btn = e.target.querySelector('button'); btn.disabled = true; btn.textContent = 'שומר...';
      // בדיקה שהשעה עדיין פנויה
      if (!freeSlots(data, state.serviceId, state.staffId, state.date).includes(state.time)) {
        alert('אופס, השעה הזו נתפסה הרגע. בחרו שעה אחרת.'); return go('time');
      }
      const s = data.services.find((x) => x.id === state.serviceId);
      try {
        state.lastAppt = await book({ serviceId: s.id, staffId: state.staffId, date: state.date, start: state.time,
          end: toTime(toMin(state.time) + s.duration), name: f.name.trim(), phone: f.phone.trim(), notes: f.notes.trim() });
        try { localStorage.setItem(ME, JSON.stringify({ name: f.name.trim(), phone: f.phone })); } catch {}
        go('done');
      } catch (err) {
        console.error(err);
        if (err.code === 'taken') { alert('אופס, מישהו בדיוק תפס את השעה הזו. בחרו שעה אחרת.'); return go('time'); }
        alert('לא הצלחנו לשמור את התור. בדקו את החיבור לאינטרנט ונסו שוב.'); btn.disabled = false; btn.textContent = 'אישור התור';
      }
    };
  },
  done() {
    document.getElementById('again').onclick = () => { Object.assign(state, { serviceId: null, staffId: null, date: null, time: null }); go('service'); };
    document.getElementById('ics').onclick = () => {
      const a = state.lastAppt, s = data.services.find((x) => x.id === a.serviceId);
      const dt = (t) => `${a.date.replace(/-/g, '')}T${t.replace(':', '')}00`;
      const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT', `UID:${a.id}`, `DTSTART:${dt(a.start)}`, `DTEND:${dt(a.end)}`,
        `SUMMARY:${s.name} - ${data.business.name}`, `LOCATION:${data.business.address}`,
        'BEGIN:VALARM', 'TRIGGER:-PT2H', 'ACTION:DISPLAY', 'DESCRIPTION:תזכורת לתור', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
      const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })), download: 'appointment.ics' });
      link.click();
    };
  },
  mine() {
    app.querySelectorAll('[data-cancel]').forEach((b) => (b.onclick = async () => {
      if (!confirm('לבטל את התור?')) return;
      const mineB = myBookings().find((x) => x.id === b.dataset.cancel) || {};
      const live = data.appointments.find((x) => x.id === b.dataset.cancel) || {};
      try { await cancel({ ...live, ...mineB, id: b.dataset.cancel }, mineB.key); } catch (err) { console.error(err); alert('הביטול נכשל, נסו שוב או התקשרו לעסק.'); }
      render();
    }));
  },
};

app.innerHTML = '<p class="muted" style="text-align:center">טוען...</p>';
// ---------- מצב בעל העסק: עריכה ישירות מהעמוד ----------
let owner = false;
const toast = (t) => { const el = document.getElementById('toast'); el.textContent = t; el.hidden = !t; };
async function saveBiz(msg = '✓ נשמר') {
  try { await saveSettings(); toast(msg); setTimeout(() => toast(''), 1800); renderHeader(); }
  catch (e) { console.error(e); toast(''); alert('השמירה נכשלה'); }
}
async function upload(file, kind) {
  toast('מעלה תמונה...');
  try { return await uploadImage(file, kind); } catch (e) { toast(''); alert(e.message || 'ההעלאה נכשלה'); throw e; }
}
function renderOwner() {
  for (const id of ['toCal', 'paint', 'cam', 'editLinks', 'galEdit', 'ownerBar']) document.getElementById(id).hidden = !owner;
  document.body.classList.toggle('owner', owner);
  // במצב בעלים מציגים את הגלריה גם כשהיא ריקה, כדי שיהיה לאן להוסיף
  const gal = document.getElementById('gallery');
  if (owner && gal.hidden) { gal.hidden = false; gal.innerHTML = '<span class="gal-empty">אין עדיין תמונות בגלריה</span>'; }
  document.getElementById('galHead').hidden = gal.hidden;
  document.getElementById('ownerName').textContent = data.business.name;
}
function bindOwner() {
  document.getElementById('logoFile').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    const ref = await upload(f, 'logo'); await deleteImage(data.business.logo); data.business.logo = ref; saveBiz(); e.target.value = '';
  };
  document.getElementById('galFile').onchange = async (e) => {
    const files = [...e.target.files]; if (!files.length) return;
    for (const f of files) data.business.gallery = [...(data.business.gallery || []), await upload(f, 'gallery')];
    saveBiz(); e.target.value = '';
  };
  const sheet = document.getElementById('paintSheet');
  document.getElementById('paint').onclick = () => { document.getElementById('colorPick').value = data.business.color || '#f26522'; sheet.hidden = false; };
  document.getElementById('sheetClose').onclick = () => (sheet.hidden = true);
  sheet.onclick = (e) => { if (e.target === sheet) sheet.hidden = true; };
  document.getElementById('coverFile').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return; sheet.hidden = true;
    const ref = await upload(f, 'cover'); await deleteImage(data.business.cover); data.business.cover = ref; saveBiz(); e.target.value = '';
  };
  document.getElementById('coverRemove').onclick = async () => {
    sheet.hidden = true; await deleteImage(data.business.cover); data.business.cover = ''; saveBiz();
  };
  const cp = document.getElementById('colorPick');
  cp.oninput = () => document.documentElement.style.setProperty('--primary', cp.value);
  cp.onchange = () => { data.business.color = cp.value; saveBiz(); };
  document.getElementById('logoutBtn').onclick = async () => { await adminLogout(); owner = false; renderHeader(); };
}

init().then((d) => {
  data = d; renderHeader(); render();
  bindOwner();
  watchAdmin((ok) => { owner = ok; renderHeader(); });
  // רענון אוטומטי כשמשהו משתנה (למשל תור שנתפס), בלי לאבד טופס שממלאים
  onChange(() => { renderHeader(); if (['service', 'staff', 'time', 'mine'].includes(state.step)) render(); });
}).catch((e) => { console.error(e); app.innerHTML = '<p class="muted" style="text-align:center">שגיאה בטעינה. רעננו את הדף.</p>'; });
