// התקנה כאפליקציה: רישום service worker וכפתור "התקנת האפליקציה"
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
let deferred = null;
const btn = document.getElementById('installBtn');
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
if (btn && !standalone) {
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; btn.hidden = false; });
  if (ios) btn.hidden = false; // באייפון אין חלון התקנה — מציגים הסבר
  btn.onclick = async () => {
    if (deferred) { deferred.prompt(); await deferred.userChoice; deferred = null; btn.hidden = true; }
    else if (ios) alert('להתקנה באייפון: לחצו על כפתור השיתוף ⬆️ בתחתית Safari, ואז "הוספה למסך הבית".');
  };
  addEventListener('appinstalled', () => (btn.hidden = true));
}
