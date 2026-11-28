// התקנה כאפליקציה: רישום service worker וכפתורי "התקנת האפליקציה"
// כל כפתור עם class="install-cta" (גם כאלה שנוצרים אחר כך) מציג את חלון ההתקנה.
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
let deferred = null;
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
const setCan = (v) => document.body.classList.toggle('can-install', v && !standalone);
setCan(ios);
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; setCan(true); });
addEventListener('appinstalled', () => setCan(false));
document.addEventListener('click', async (e) => {
  if (!e.target.closest('.install-cta, #installBtn')) return;
  if (deferred) { deferred.prompt(); const r = await deferred.userChoice; deferred = null; if (r.outcome === 'accepted') setCan(false); }
  else if (ios) alert('להתקנה באייפון: לחצו על כפתור השיתוף ⬆️ בתחתית Safari, ואז "הוספה למסך הבית".');
  else alert('להתקנה: בתפריט הדפדפן ⋮ בחרו "התקנת האפליקציה" או "הוספה למסך הבית".');
});
