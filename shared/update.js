// Keeps the installed app up to date by itself. GitHub Pages stamps every file with the time of the last
// publish, so a newer stamp on the home page means there is a new version. No version numbers to look after.
const HOME = new URL('../', import.meta.url), KEY = 'games.published', inGame = document.body.classList.contains('game');
let touched = false, busy = false, last = 0;
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { touched = true; }, { capture: true, passive: true });
const get = (s, k) => { try { return s.getItem(k); } catch { return null; } }, set = (s, k, v) => { try { s.setItem(k, v); return true; } catch { return false; } };

// Ask the service worker to fetch a fresh copy of every game, so offline play is new as well.
function refreshSaved() {
  const sw = navigator.serviceWorker?.controller; if (!sw) return Promise.resolve(false);
  return new Promise(done => { const c = new MessageChannel(); c.port1.onmessage = e => done(e.data === true); setTimeout(done, 60000, false); sw.postMessage('refresh', [c.port2]); });
}
async function check() {
  if (busy || document.hidden || Date.now() - last < 5000) return; busy = true; last = Date.now();
  try {
    const r = await fetch(HOME, { method: 'HEAD', cache: 'no-store' }), stamp = r.ok && r.headers.get('last-modified'); if (!stamp) return;
    if (get(localStorage, KEY) !== stamp) { (await navigator.serviceWorker?.getRegistration())?.update().catch(() => {}); if (await refreshSaved()) set(localStorage, KEY, stamp); }
    // Is the page on screen older than what is published? Never reload a game somebody has started playing:
    // it gets the new version as soon as they go back to the picker or open a game.
    const old = Date.parse(stamp) - Date.parse(document.lastModified) > 2000;
    if (old && !(inGame && touched) && get(sessionStorage, KEY) !== stamp && set(sessionStorage, KEY, stamp)) location.reload();
  } catch { /* offline: try again next time */ } finally { busy = false; }
}
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register(new URL('sw.js', HOME)).then(() => navigator.serviceWorker.ready).then(() => setTimeout(check, 1500)).catch(() => {});
  document.addEventListener('visibilitychange', check); addEventListener('pageshow', e => { if (e.persisted) check(); }); addEventListener('online', check); setInterval(check, 30 * 60 * 1000);
}
