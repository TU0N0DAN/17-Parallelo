// Prova veloce: node strumenti/prova.js [wide|tall] [caso.js] [foto.png]
// caso.js e' codice eseguito nella pagina, con: start(tipo, partenza, lato, modo), run(secondi, ogniPasso), place(p,x,y,z,rotta,velocita), solo(). Quello che restituisce viene stampato.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
(async () => {
  const [, , forma = 'wide', caso, foto] = process.argv, b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const c = await b.newContext({ viewport: forma === 'tall' ? { width: 440, height: 840 } : { width: 832, height: 362 }, deviceScaleFactor: +process.env.DPR || 1, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), pg = await c.newPage();
  pg.on('pageerror', e => { console.log('ERRORE', e.message); process.exitCode = 1; });
  await c.route('**/*', r => { const u = new URL(r.request().url()), f = path.join(R, u.pathname === '/' ? 'index.html' : u.pathname); return u.host === 'g.test' && fs.existsSync(f) ? r.fulfill({ path: f }) : r.abort(); });
  await pg.goto('https://g.test/'); await pg.waitForFunction(() => window.G && G.start && G.frame && document.getElementById('m-go'), { timeout: 60000 }); await pg.waitForTimeout(2500);
  if (caso) console.log(JSON.stringify(await pg.evaluate(async src => {
    G.stop = true; await new Promise(r => setTimeout(r, 300));
    window.start = (type, st = 'volo', side = 'us', mode = 'libero') => { document.body.classList.remove('menu'); document.body.classList.add('fly'); G.start({ side, type, mode, year: G.W.year, level: 'recluta', start: st }); G.state = 'play'; return G.player; };
    window.run = (s, f) => { for (let i = 0; i < s * 60; i++) { G.sim(1 / 60); if (f && f(i / 60) === false) return i / 60; } return null; };
    window.place = (p, x, y, z, h, v) => { p.place(x, y, z, h, v); p.ground = false; p.flown = true; p.safe = 0; p.gearK = 0; p.gearDn = false; };
    window.solo = () => { for (let i = G.planes.length - 1; i >= 0; i--) if (G.planes[i] !== G.player) G.planes.splice(i, 1); };
    const out = await new Function('return (async () => {' + src + '\n})()')(); G.frame(1 / 60); return out;
  }, fs.readFileSync(caso, 'utf8'))));
  if (foto) await pg.screenshot({ path: foto }); await b.close();
})();
