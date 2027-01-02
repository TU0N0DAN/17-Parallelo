// Prova del multiplayer con due o piu' telefoni finti: node strumenti/prova-rete.js caso.js [foto]
// caso.js riceve A (chi tiene il server) e B, C...: await A(codice) esegue il codice nella pagina di A e ne restituisce il risultato; aspetta(secondi).
// Il collegamento e' un canale interno al browser (NETWIRE), non internet. Il gioco avanza a tempo reale senza disegnare, piu' veloce.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
(async () => {
  const [, , caso, foto] = process.argv, src = fs.readFileSync(caso, 'utf8'), n = +(src.match(/telefoni: (\d)/) || [0, 2])[1], b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const c = await b.newContext({ viewport: { width: 832, height: 362 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), pg = [];
  await c.route('**/*', r => { const u = new URL(r.request().url()), f = path.join(R, u.pathname === '/' ? 'index.html' : u.pathname); return u.host === 'g.test' && fs.existsSync(f) ? r.fulfill({ path: f }) : r.abort(); });
  await c.addInitScript(() => {
    window.NETWIRE = () => { const id = 'p' + Math.random().toString(36).slice(2, 10), ch = new BroadcastChannel('rete'), seen = new Set(); let J, L, M; window.netBytes = 0;
      const meet = o => { if (!seen.has(o)) { seen.add(o); ch.postMessage({ hi: id, to: o }); J(o); } };
      return { start(j, l, m) { J = j; L = l; M = m; ch.onmessage = e => { const d = e.data; if (d.to && d.to !== id) return; if (d.hi) meet(d.hi); else if (d.by) { seen.delete(d.by); L(d.by); } else setTimeout(() => M(JSON.parse(d.m), d.from), window.netLag || 40); }; ch.postMessage({ hi: id }); }, send(m, to) { const s = JSON.stringify(m); window.netBytes += s.length; ch.postMessage({ from: id, to, m: s }); }, cast(m) { this.send(m); }, busy: () => 0, far: () => !!window.netFar, drop() { /* nothing kept */ }, up: () => true, close() { ch.postMessage({ by: id }); ch.close(); } }; };
  });
  for (let i = 0; i < n; i++) {
    const p = await c.newPage(); pg.push(p); p.on('pageerror', e => { console.log('ERRORE', 'ABCDEFGH'[i], e.stack); process.exitCode = 1; }); p.on('console', m => { if (/net/.test(m.text()) || m.type() === 'error') console.log('ABCDEFGH'[i], m.text()); });
    await p.goto('https://g.test/'); await p.waitForFunction(() => window.G && G.ready, { timeout: 90000 });
    await p.evaluate(() => { localStorage.setItem('p17-seen4', 'true'); G.U.save('seen4', true); G.stop = true; let l = performance.now(); const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),16)']))); w.onmessage = () => { const t = performance.now(), dt = Math.min(.1, (t - l) / 1000); l = t; if (G.state !== 'menu' && G.player) { G.env.uTime.value += dt; G.sim(dt); if (G.net.on) G.net.tick(dt); } }; window.senza = () => { for (const p of G.planes) if (!p.mirror && !p.player) p.gone = true; G.sp = { us: { f: 1e9, b: 1e9, h: 1e9 }, vp: { f: 1e9, b: 1e9 } }; G.groundFire = false; }; });
  }
  const run = pg.map(p => s => p.evaluate(x => new Function('return (async () => {' + (/return|;/.test(x) ? x : 'return ' + x) + '\n})()')(), s)), aspetta = s => new Promise(r => setTimeout(r, s * 1000));
  try { const out = await new Function(...'ABCDEFGH', 'aspetta', 'return (async () => {' + src + '\n})()')(...Array.from({ length: 8 }, (_, i) => run[i]), aspetta); console.log(JSON.stringify(out, null, 1)); } catch (e) { console.log('ERRORE caso', e.message); process.exitCode = 1; }
  if (foto) for (let i = 0; i < n; i++) { await pg[i].evaluate(() => G.frame(1 / 60)); await pg[i].screenshot({ path: foto + '-' + 'ABCDEFGH'[i] + '.png' }); } await b.close();
})();
