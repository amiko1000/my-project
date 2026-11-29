// בדיקת כללי האבטחה מול אמולטור Firestore:
// npx firebase-tools emulators:exec --only firestore --project demo-x "node test/rules.test.mjs"
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { readFileSync } from 'fs';
import { doc, setDoc, getDoc, getDocs, collection, updateDoc, writeBatch, deleteField } from 'firebase/firestore';

const RULES = process.env.RULES_FILE || new URL('../firestore.rules', import.meta.url);
const env = await initializeTestEnvironment({ projectId: 'demo-x',
  firestore: { rules: readFileSync(RULES, 'utf8').replace('amiko1000@gmail.com', 'boss@test.com'), host: '127.0.0.1', port: 8080 } });
const anon = env.unauthenticatedContext().firestore();
const admin = env.authenticatedContext('a', { email: 'boss@test.com', email_verified: true }).firestore();
const hacker = env.authenticatedContext('h', { email: 'x@test.com', email_verified: true }).firestore();
let fails = 0;
const t = async (name, p) => { try { await p; console.log('✓', name); } catch (e) { fails++; console.log('✗', name, e.message); } };

// אותה לוגיקה כמו ב-js/store.js
const toMin = (t) => +t.slice(0, 2) * 60 + +t.slice(3);
const lockIds = (a) => { const r = []; for (let u = Math.floor(toMin(a.start) / 15) * 15; u < toMin(a.end); u += 15) r.push(`${a.date}_${a.staffId}_${String(u).padStart(4, '0')}`); return r; };
const KEY = (id) => (id + 'k'.repeat(40)).slice(0, 40);
function book(db, id, start, end, { cust = { name: 'ישראל', phone: '0501234567', notes: '' }, extra = {} } = {}) {
  const slot = { serviceId: 's1', staffId: 'p1', date: '2026-12-01', start, end, status: 'booked', createdAt: 1, ...extra };
  const b = writeBatch(db);
  b.set(doc(db, 'slots', id), slot);
  b.set(doc(db, 'customers', id), { ...cust, date: slot.date });
  b.set(doc(db, 'cancelKeys', KEY(id)), { slot: id });
  b.set(doc(db, 'busy', '2026-12'), { slots: { [id]: { d: slot.date, s: start, e: end, p: 'p1' } }, last: id }, { merge: true });
  for (const l of lockIds(slot)) b.set(doc(db, 'locks', l), { a: id });
  return b.commit();
}
function cancelB(db, id, start, end, key) {
  const a = { date: '2026-12-01', staffId: 'p1', start, end };
  const b = writeBatch(db);
  b.update(doc(db, 'slots', id), key ? { status: 'cancelled', cancelKey: key } : { status: 'cancelled' });
  b.set(doc(db, 'busy', '2026-12'), { slots: { [id]: deleteField() }, last: id }, { merge: true });
  for (const l of lockIds(a)) b.delete(doc(db, 'locks', l));
  return b.commit();
}

await t('customer books 10:00-10:30 (creates month summary)', assertSucceeds(book(anon, 'a1', '10:00', '10:30')));
await t('second customer books 11:00-11:45', assertSucceeds(book(anon, 'a2', '11:00', '11:45')));
await t('DOUBLE booking same time rejected', assertFails(book(anon, 'a3', '10:00', '10:30')));
await t('overlapping booking 10:15-10:45 rejected', assertFails(book(anon, 'a4', '10:15', '10:45')));
await t('adjacent booking 10:30-11:00 allowed', assertSucceeds(book(anon, 'a5', '10:30', '11:00')));
await t('0-minute service allowed at a busy time', assertSucceeds(book(anon, 'a6', '10:00', '10:00')));
await t('anyone reads month summary', assertSucceeds(getDoc(doc(anon, 'busy', '2026-12'))));
let busy; await env.withSecurityRulesDisabled(async (c) => { busy = (await getDoc(doc(c.firestore(), 'busy', '2026-12'))).data(); });
await t('summary has all 4 bookings', Object.keys(busy.slots).length === 4 ? Promise.resolve() : Promise.reject(new Error(JSON.stringify(busy))));
await t('fake busy entry (no real booking) rejected', assertFails(setDoc(doc(anon, 'busy', '2026-12'), { slots: { fake: { d: '2026-12-01', s: '15:00', e: '16:00', p: 'p1' } }, last: 'fake' }, { merge: true })));
await t('removing an active booking from summary rejected', assertFails(setDoc(doc(anon, 'busy', '2026-12'), { slots: { a1: deleteField() }, last: 'a1' }, { merge: true })));
await t('editing another booking time in summary rejected', assertFails(setDoc(doc(anon, 'busy', '2026-12'), { slots: { a1: { d: '2026-12-01', s: '12:00', e: '12:30', p: 'p1' } }, last: 'a1' }, { merge: true })));
await t('summary entry with wrong time rejected', assertFails((() => { const b = writeBatch(anon);
  b.set(doc(anon, 'slots', 'z1'), { serviceId: 's1', staffId: 'p1', date: '2026-12-01', start: '16:00', end: '16:30', status: 'booked', createdAt: 1 });
  b.set(doc(anon, 'customers', 'z1'), { name: 'x', phone: '0501234567', notes: '', date: '2026-12-01' });
  b.set(doc(anon, 'busy', '2026-12'), { slots: { z1: { d: '2026-12-01', s: '09:00', e: '09:30', p: 'p1' } }, last: 'z1' }, { merge: true });
  return b.commit(); })()));
await t('cannot delete an active booking\'s lock', assertFails((() => { const b = writeBatch(anon); b.delete(doc(anon, 'locks', '2026-12-01_p1_0660')); return b.commit(); })()));
await t('cancel without key rejected', assertFails(cancelB(anon, 'a1', '10:00', '10:30')));
await t('cancel with someone else\'s key rejected', assertFails(cancelB(anon, 'a1', '10:00', '10:30', KEY('a2'))));
await t('customer cancels own booking with key', assertSucceeds(cancelB(anon, 'a1', '10:00', '10:30', KEY('a1'))));
await t('the freed time can be booked again', assertSucceeds(book(anon, 'a7', '10:00', '10:30')));
await t('admin cancels any booking (no key)', assertSucceeds(cancelB(admin, 'a2', '11:00', '11:45')));
await t('public cannot read customer details', assertFails(getDocs(collection(anon, 'customers'))));
await t('other google user cannot read customers', assertFails(getDocs(collection(hacker, 'customers'))));
await t('admin reads customers', assertSucceeds(getDocs(collection(admin, 'customers'))));
await t('bad phone rejected', assertFails(book(anon, 'b1', '13:00', '13:30', { cust: { name: 'x', phone: '123', notes: '' } })));
await t('extra slot field rejected', assertFails(book(anon, 'b2', '14:00', '14:30', { extra: { hack: 1 } })));
await t('public cannot read stats', assertFails(getDoc(doc(anon, 'stats', '2026-11'))));
await t('admin writes stats summary', assertSucceeds(setDoc(doc(admin, 'stats', '2026-11'), { items: [] })));
await t('public cannot edit config', assertFails(setDoc(doc(anon, 'config', 'main'), { x: 1 })));
await t('admin edits config', assertSucceeds(setDoc(doc(admin, 'config', 'main'), { x: 1 })));
await t('public cannot upload images', assertFails(setDoc(doc(anon, 'images', 'x'), { data: 'data:image/jpeg;base64,AA' })));
await t('admin uploads images', assertSucceeds(setDoc(doc(admin, 'images', 'x'), { data: 'data:image/jpeg;base64,AA' })));
await t('customer joins waitlist', assertSucceeds(setDoc(doc(anon, 'waitlist', 'w1'), { date: '2026-12-01', serviceId: 's1', name: 'דני', phone: '0501234567', notes: 'אחרי 16', createdAt: 1 })));
await t('waitlist with bad phone rejected', assertFails(setDoc(doc(anon, 'waitlist', 'w2'), { date: '2026-12-01', serviceId: 's1', name: 'x', phone: '12', notes: '', createdAt: 1 })));
await t('waitlist extra field rejected', assertFails(setDoc(doc(anon, 'waitlist', 'w3'), { date: '2026-12-01', serviceId: 's1', name: 'x', phone: '0501234567', notes: '', createdAt: 1, hack: 1 })));
await t('public cannot read waitlist', assertFails(getDocs(collection(anon, 'waitlist'))));
await t('admin reads waitlist', assertSucceeds(getDocs(collection(admin, 'waitlist'))));
await t('cannot read cancel keys', assertFails(getDocs(collection(anon, 'cancelKeys'))));
await env.cleanup();
console.log(fails ? `${fails} FAILED` : 'ALL PASSED');
process.exitCode = fails ? 1 : 0;
