import { init, onChange, imageSrc, socialLinks, watchAdmin, adminLogout, saveSettings, uploadImage, deleteImage, book, cancel, myBookings, freeSlots, staffFor, ymd, parseYmd, toMin, toTime, DAY_NAMES } from './store.js?v=1795906143';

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
    whatsapp: '<path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-3.3-.8a10.6 10.6 0 0 1-4.1-3.7c-.3-.5-1-1.5-1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2c.1.2.1.4 0 .6l-.4.6c-.2.2-.3.4-.1.7.2.3.8 1.3 1.7 2 1.1 1 2 1.3 2.3 1.4.3.1.5.1.7-.1l.9-1.1c.2-.3.4-.2.7-.1l2 .9c.3.2.5.2.5.4.1.1.1.7-.1 1.3Z"/>',
    phone: '<path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2Z"/>',
    instagram: '<path d="M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5Zm0 2a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3H7Zm5 3.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9Zm0 2a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5ZM17.5 5.3a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4Z"/>',
    tiktok: '<path d="M16.6 2c.3 2.3 1.6 3.8 3.9 4v3.1c-1.4.1-2.6-.3-3.9-1.1v6.1c0 7.6-8.3 10-11.6 4.5-2.1-3.5-.8-9.7 6.1-9.9v3.3c-.5.1-1 .2-1.5.4-1.6.5-2.4 1.5-2.2 3.2.5 3.4 6.6 4.4 6.1-2.2V2h3.1Z"/>',
    waze: '<path d="M12 3c5 0 9 3.5 9 8 0 2.6-1.4 4.6-3.5 5.9a2 2 0 1 1-3.6 1.1h-3.8a2 2 0 1 1-3.7-1C4.7 16.4 3.4 15 3 13c1.2 0 1.8-.6 2-2 .4-4.4 3.6-8 7-8Zm-2.5 6a1 1 0 1 0 0 2 1 1 0 0 0 0-2Zm5 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2Zm-5.6 3.6a.6.6 0 0 0-.4 1c.9 1 2.1 1.5 3.5 1.5s2.6-.5 3.5-1.5a.6.6 0 1 0-.9-.8 3.5 3.5 0 0 1-5.2 0 .6.6 0 0 0-.5-.2Z"/>',
  };
  const icon = (k, href, label) => `<a href="${href}" target="_blank" rel="noopener" aria-label="${label}"><svg viewBox="0 0 24 24">${I[k]}</svg></a>`;
  const links = [];
  const L = socialLinks(b);
  const names = { whatsapp: 'וואטסאפ', phone: 'טלפון', instagram: 'אינסטגרם', tiktok: 'טיקטוק', waze: 'ניווט ב-Waze' };
  for (const k of Object.keys(names)) if (L[k]) links.push(icon(k, esc(L[k]), names[k]));
  document.getElementById('bizLinks').innerHTML = links.join('');

  // גלריה
  const g = (b.gallery || []).filter(Boolean);
  const gal = document.getElementById('gallery');
  gal.hidden = !g.length;
  gal.dataset.n = Math.min(g.length, 5);
  gal.innerHTML = g.slice(0, g.length > 5 ? 4 : 5).map((_, i) => `<img data-i="${i}" alt="">`).join('') +
    (g.length > 5 ? `<span class="more" data-i="4">🖼️ ${g.length - 4}</span>` : '');
  gal.querySelectorAll('img').forEach((el) => imageSrc(g[+el.dataset.i]).then((src) => { if (src) el.src = src; }));
  const more = gal.querySelector('.more');
  if (more) imageSrc(g[4]).then((src) => { if (src) more.style.cssText = `background-image:linear-gradient(rgba(0,0,0,.5),rgba(0,0,0,.5)),url("${src}");background-size:cover`; });
  const lb = document.getElementById('lb'), lbImg = document.getElementById('lbImg');
  let cur = 0;
  const show = (i) => { cur = (i + g.length) % g.length; lbImg.src = ''; lb.hidden = false; imageSrc(g[cur]).then((src) => (lbImg.src = src)); };
  gal.querySelectorAll('[data-i]').forEach((el) => (el.onclick = () => show(+el.dataset.i)));
  lb.onclick = (e) => { if (e.target === lbImg && g.length > 1) show(cur + 1); else lb.hidden = true; };
  document.getElementById('myAppts').onclick = () => go('mine');
  renderOwner();
  document.getElementById('share').onclick = async () => {
    const url = location.href.split('#')[0];
    try { if (navigator.share) return await navigator.share({ title: b.name, text: `קביעת תור ב-${b.name}`, url }); } catch { return; }
    try { await navigator.clipboard.writeText(url); alert('הקישור הועתק ✓'); } catch { prompt('העתיקו את הקישור:', url); }
  };
  const a11y = document.getElementById('a11yPanel');
  document.getElementById('a11y').onclick = () => (a11y.hidden = !a11y.hidden);
  const setA = (k) => { document.body.classList.toggle(k); try { localStorage.setItem('a11y', document.body.className); } catch {} };
  a11y.querySelectorAll('[data-a]').forEach((x) => (x.onclick = () => x.dataset.a === 'reset' ? (document.body.className = '', setA('x'), setA('x')) : setA(x.dataset.a)));
  try { document.body.className = localStorage.getItem('a11y') || ''; } catch {}
}

const stepsBar = () => { const STEPS = data.staff.length > 1 ? ['service', 'staff', 'time', 'details'] : ['service', 'time', 'details'];
  return `<div class="steps">${STEPS.map((s, i) => `<span class="${i <= STEPS.indexOf(state.step) ? 'on' : ''}"></span>`).join('')}</div>`; };
const backBtn = (to) => `<button class="back" data-back="${to}">→ חזרה</button>`;

function go(step) { state.step = step; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); }

function render() {
  const views = { service: vService, staff: vStaff, time: vTime, details: vDetails, done: vDone, mine: vMine };
  app.innerHTML = views[state.step]();
  app.querySelectorAll('[data-back]').forEach((b) => (b.onclick = () => go(b.dataset.back)));
  bind[state.step]?.();
}

// ---------- 1. שירות ----------
const vService = () => `${stepsBar()}<div class="card"><h2>בחרו שירות</h2><div class="list">
  ${data.services.map((s) => `<button class="opt" data-id="${s.id}">
    <span>${esc(s.name)}<small>${s.duration} דק׳${s.desc ? ' · ' + esc(s.desc) : ''}</small></span>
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

function vTime() {
  const days = [];
  const today = new Date();
  for (let i = 0; i < data.business.maxDaysAhead; i++) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
    days.push({ d, key: ymd(d), has: slotsFor(ymd(d)).length > 0 });
  }
  if (!state.date || !days.find((x) => x.key === state.date && x.has)) state.date = days.find((x) => x.has)?.key || null;
  const slots = state.date ? slotsFor(state.date) : [];
  return `${stepsBar()}<div class="card">${backBtn(staffFor(data, state.serviceId).length > 1 ? 'staff' : 'service')}<h2>מתי נוח לכם?</h2>
    <div class="days">${days.map(({ d, key, has }) => `<button class="day ${key === state.date ? 'sel' : ''}" data-date="${key}" ${has ? '' : 'disabled'}>
      <small>${DAY_NAMES[d.getDay()]}</small><b>${d.getDate()}</b><small>${d.getMonth() + 1}/${String(d.getFullYear()).slice(2)}</small></button>`).join('')}</div>
    ${slots.length ? `<div class="slots">${slots.map(([t, pid]) => `<button class="slot" data-time="${t}" data-staff="${pid}">${t}</button>`).join('')}</div>`
      : '<p class="muted">אין תורים פנויים בימים הקרובים.</p>'}
  </div>`;
}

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

const vDetails = () => `${stepsBar()}<div class="card">${backBtn('time')}<h2>כמעט סיימנו</h2>${summary()}
  <form id="f">
    <label>שם מלא</label><input name="name" required autocomplete="name">
    <label>טלפון נייד</label><input name="phone" type="tel" required pattern="0[0-9]{8,9}" placeholder="05XXXXXXXX" autocomplete="tel">
    <label>הערות (לא חובה)</label><textarea name="notes" rows="2"></textarea>
    <button class="btn full">אישור התור</button>
  </form></div>`;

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
      <button class="btn" id="again">קביעת תור נוסף</button>
    </div></div>`;
}

// ---------- התורים שלי ----------
function vMine() {
  const mine = new Map(myBookings().map((b) => [b.id, b.key]));
  const now = new Date();
  const list = data.appointments.filter((a) => mine.has(a.id) && a.status === 'booked' &&
    new Date(`${a.date}T${a.end}`) > now).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
  return `<div class="card">${backBtn('service')}<h2>התורים שלי</h2>
    <p class="muted">מוצגים התורים שנקבעו מהמכשיר הזה.</p>
    ${(list.length ? list.map((a) => {
      const s = data.services.find((x) => x.id === a.serviceId);
      const hoursLeft = (new Date(`${a.date}T${a.start}`) - now) / 36e5;
      const canCancel = hoursLeft >= data.business.cancelHoursBefore;
      return `<div class="appt"><div><b>${esc(s?.name)}</b><br><span class="muted">${a.date} · ${a.start}</span></div>
        ${canCancel ? `<button class="btn danger sm" data-cancel="${a.id}">ביטול</button>` : `<span class="muted">לביטול התקשרו</span>`}</div>`;
    }).join('') : '<p class="muted">אין תורים עתידיים.</p>')}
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
    app.querySelectorAll('.slot').forEach((b) => (b.onclick = () => {
      state.time = b.dataset.time; state.chosenStaff = b.dataset.staff;
      if (state.staffId === 'any') state.staffId = b.dataset.staff;
      go('details');
    }));
  },
  details() {
    document.getElementById('f').onsubmit = async (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.target));
      const btn = e.target.querySelector('button'); btn.disabled = true; btn.textContent = 'שומר...';
      // בדיקה שהשעה עדיין פנויה
      if (!freeSlots(data, state.serviceId, state.staffId, state.date).includes(state.time)) {
        alert('אופס, השעה הזו נתפסה הרגע. בחרו שעה אחרת.'); return go('time');
      }
      const s = data.services.find((x) => x.id === state.serviceId);
      try {
        state.lastAppt = await book({ serviceId: s.id, staffId: state.staffId, date: state.date, start: state.time,
          end: toTime(toMin(state.time) + s.duration), name: f.name.trim(), phone: f.phone.trim(), notes: f.notes.trim() });
        go('done');
      } catch (err) {
        console.error(err); alert('לא הצלחנו לשמור את התור. נסו שוב.'); btn.disabled = false; btn.textContent = 'אישור התור';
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
      const key = myBookings().find((x) => x.id === b.dataset.cancel)?.key;
      try { await cancel(b.dataset.cancel, key); } catch (err) { console.error(err); alert('הביטול נכשל, נסו שוב או התקשרו לעסק.'); }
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
  if (owner && gal.hidden) { gal.hidden = false; gal.dataset.n = 0; gal.innerHTML = '<span class="gal-empty">אין עדיין תמונות בגלריה</span>'; }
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
