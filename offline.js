/* keeps every file of the game in the phone, and says so once. At every opening (and every time the app comes back to the front) it looks for a
   new version: once that is all downloaded the game reloads by itself, but only from the menu, and says "Game updated at new version"; if there is nothing newer, "Game already at latest version" */
(() => {
  if (!('serviceWorker' in navigator)) return;
  const say = t => { const d = document.createElement('div'); d.textContent = t; d.setAttribute('role', 'status'); d.style.cssText = 'position:absolute;left:50%;top:12%;transform:translateX(-50%);background:#0c2b1a;color:#9dffc0;border:1px solid #9dffc0;padding:.5em 1em;border-radius:6px;font:700 14px "Saira Semi Condensed",sans-serif;z-index:99;pointer-events:none;white-space:nowrap'; document.getElementById('stage').appendChild(d); setTimeout(() => d.remove(), 6000); };
  const sw = navigator.serviceWorker;
  let had = !!sw.controller, fresh = false;       // had: not the very first visit; fresh: a new version has taken over and this page is still the old one
  const idle = () => { const G = window.G; return !G || (G.state === 'menu' && !(G.net && (G.net.on || G.net.joined))); };
  const apply = () => { if (!fresh) return; if (idle()) { fresh = false; location.reload(); } else setTimeout(apply, 2000); };
  sw.addEventListener('controllerchange', () => { if (had) { fresh = true; apply(); } had = true; });
  const version = w => new Promise(ok => { const c = new MessageChannel(); c.port1.onmessage = e => ok(e.data); w.postMessage('v', [c.port2]); setTimeout(() => ok(null), 4000); });
  addEventListener('load', async () => {
    try {
      const reg = await sw.register('sw.js', { updateViaCache: 'none' }); await sw.ready;
      const look = () => { if (!document.hidden) reg.update().catch(() => {}); };
      look(); document.addEventListener('visibilitychange', look);
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
      let told = null; try { told = localStorage.getItem('p17-offline'); localStorage.setItem('p17-offline', '1'); } catch (e) { /* storage closed */ }
      const v = await version(sw.controller || reg.active);
      let was = null; try { was = localStorage.getItem('p17-v'); if (v) localStorage.setItem('p17-v', v); } catch (e) { /* storage closed */ }
      if (!told) say(L(TX('Game saved: it now works offline too', 'Gioco salvato: ora funziona anche senza rete'), 'Gioco salvato: ora funziona anche senza rete'));
      else if (v && was !== v) say('Game updated at new version');
      else { await reg.update(); if (!reg.installing && !reg.waiting && !fresh) say(TX('Game already at latest version', 'Non riesco a salvare il gioco nel telefono: riapri con la rete')); }      // only once the site has answered that there is nothing newer
    } catch (e) { if (navigator.onLine && !sw.controller) say(L('Can’t save the game on the phone: reopen while online', 'Non riesco a salvare il gioco nel telefono: riapri con la rete')); }
  });
})();
