/* keeps every file of the game in the phone, and says so once */
(() => {
  if (!('serviceWorker' in navigator)) return;
  const say = t => { const d = document.createElement('div'); d.textContent = t; d.setAttribute('role', 'status'); d.style.cssText = 'position:absolute;left:50%;top:12%;transform:translateX(-50%);background:#0c2b1a;color:#9dffc0;border:1px solid #9dffc0;padding:.5em 1em;border-radius:6px;font:700 14px "Saira Semi Condensed",sans-serif;z-index:99;pointer-events:none;white-space:nowrap'; document.getElementById('stage').appendChild(d); setTimeout(() => d.remove(), 6000); };
  addEventListener('load', async () => {
    try {
      await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready;
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
      let told = null; try { told = localStorage.getItem('p17-offline'); localStorage.setItem('p17-offline', '1'); } catch (e) { /* storage closed */ }
      if (!told) say('Gioco salvato: ora funziona anche senza rete');
    } catch (e) { if (navigator.onLine) say('Non riesco a salvare il gioco nel telefono: riapri con la rete'); }
  });
})();
