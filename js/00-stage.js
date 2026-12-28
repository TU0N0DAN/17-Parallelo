'use strict';
/* lingua dei testi, scelta nelle opzioni (vale dal caricamento: cambiandola la pagina si ricarica). TX('english', 'italiano') */
const LANG = (() => { try { return JSON.parse(localStorage.getItem('p17-lang')) === 'it' ? 'it' : 'en'; } catch (e) { return 'en'; } })(), TX = (en, it) => LANG === 'it' ? it : en;
/* le scritte fisse di index.html (in inglese) nell'altra lingua */
if (LANG === 'it') addEventListener('DOMContentLoaded', () => {
  const IT = {"Fuelling the aircraft…": "Rifornisco gli aerei…", "Map": "Mappa", "Flip the screen": "Capovolgi lo schermo", "Full screen": "Schermo intero", "Share": "Condividi", "Set up the mission": "Prepara la missione", "Side": "Schieramento", "Previous aircraft": "Aereo precedente", "Next aircraft": "Aereo successivo", "Loadout": "Armamento", "Mission": "Missione", "Year": "Anno", "Controls and options": "Comandi e opzioni", "Yaw": "Imbardata", "YAW": "IMBARDATA", "Fire": "Fuoco", "Throttle": "Manetta", "BRAKE": "FRENI", "UP": "SALI", "HOLD": "FERMO", "DOWN": "SCENDI", "OFF": "SPENTO", "Pause": "Pausa", "Center": "Centra", "Left EJECT handle": "Leva EJECT sinistra", "Right EJECT handle": "Leva EJECT destra", "Radar on or off": "Radar, acceso o spento", "Enlarge the sight": "Ingrandisci il mirino", "Tap to fly again now": "Tocca per ripartire subito", "Game view": "Vista di gioco", "Take off": "Decolla"};
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); for (let n = walk.nextNode(); n; n = walk.nextNode()) { const t = n.nodeValue.trim(); if (Object.hasOwn(IT, t)) n.nodeValue = n.nodeValue.replace(t, IT[t]); }
  for (const e of document.querySelectorAll('[aria-label]')) { const t = e.getAttribute('aria-label'); if (Object.hasOwn(IT, t)) e.setAttribute('aria-label', IT[t]); }
  document.documentElement.lang = 'it';
});
/* The picture fills the page exactly as the viewer hands it over: never a strip less, never a strip hidden behind
   something. It is always wide: when the page is taller than it is wide, a phone gets the whole stage turned a quarter
   (it reads right with the phone held sideways, even where the screen itself never rotates); a tall window on a
   computer gets a wide band in the middle instead.

   The Claude app on an iPhone gives two very different pages: 440×840 while the app stands upright, 832×362 once the
   phone has turned it on its side, because then the app's bar lies across the top. It can go from one to the other in
   the middle of a flight. So the controls hang from the edges and the corners, and their size comes from the smaller of
   the two shapes: after a turn every button is as big as before and in the same corner.
   l, r, t, b say how far the controls keep from each side (notch, home bar, rounded corners, a bar of the app). */
window.STAGE = (() => {
  const el = document.getElementById('stage'), S = { el, w: 1, h: 1, x: 0, y: 0, rot: 0, k: 1, flip: false, touch: false, l: 0, r: 0, t: 0, b: 0, uw: 1, uh: 1, v: 0, log: [] };
  try { S.touch = matchMedia('(pointer: coarse)').matches; } catch (e) { /* very old browser */ }
  try { S.flip = !!(JSON.parse(localStorage.getItem('p17-opt')) || {}).flip; } catch (e) { /* storage closed */ }
  const UA = navigator.userAgent, GL = Math.max(screen.width, screen.height), GS = Math.min(screen.width, screen.height), notch = GL / GS > 2, phone = /iP(hone|od)/.test(UA), fit = (v, a, b) => Math.max(a, Math.min(b, v));
  S.ios = phone || /iPad/.test(UA) || (/Mac/.test(UA) && navigator.maxTouchPoints > 1); S.app = phone && !/Safari\//.test(UA);        // the app's own web view does not call itself Safari
  /* the size of the page, and the padding of the body, which is the browser's own idea of notch and home bar */
  const look = () => { const c = getComputedStyle(document.body), n = v => fit(parseFloat(v) || 0, 0, 160); return [Math.max(1, innerWidth), Math.max(1, innerHeight), n(c.paddingTop), n(c.paddingRight), n(c.paddingBottom), n(c.paddingLeft)]; }; let was = '';
  const t0 = performance.now(), note = m => { was = m.join(); const at = S.log[S.log.length - 1]; if (at && at.m.join() === was) return; S.log.push({ at: Math.round((performance.now() - t0) / 1000), m, full: !!document.fullscreenElement }); if (S.log.length > 40) S.log.splice(1, 1); };
  S.fit = () => {
    const m = look(), [W, H, T, R, B, L] = m, tall = H > W; if (was !== m.join()) note(m);
    let w = W, h = H, x = 0, y = 0, rot = 0, l, r, t, b, e = T;      // e: the very edge at the top of the picture, where the EJECT handles hang
    /* along the page's own sides: a finger's breadth, more where rounded corners and the home bar are */
    let mt = Math.max(T, tall ? 10 : 8), mb = tall ? Math.max(B * .8, notch ? 26 : 10) : Math.max(B * .6, notch ? 14 : 10), sd = tall ? 12 : phone && notch && W >= GL - 2 ? 44 : 12, ml = Math.max(L, sd), mr = Math.max(R, sd);
    /* a page that reaches under the app's bar: the picture goes there, the controls do not */
    if (S.app && (tall ? H >= GL - 2 : H >= GS - 2)) { mt = Math.max(mt, tall ? 116 : 78); e = mt; }
    if (tall && S.touch) { rot = S.flip ? -90 : 90; w = H; h = W; if (rot > 0) { x = W; l = mt; t = mr; r = mb; b = ml; e = R; } else { y = H; l = mb; t = ml; r = mt; b = mr; e = L; } }
    else { l = ml; r = mr; t = mt; b = mb; if (W / H < 1.3) { h = Math.round(W / 1.3); y = (H - h) >> 1; t = Math.max(8, T - y); b = Math.max(10, B - y); e = Math.max(0, e - y); } }
    const uw = w - l - r, uh = h - t - b, low = S.touch && GS < 560 ? Math.min(uh, GS - 100) : uh, k = fit(Math.min(low / 342, uw / 790), .66, 1.35), id = [w, h, rot, l, r, t, b, e].join(), same = id === S.id; Object.assign(S, { w, h, x, y, rot, l, r, t, b, e, uw, uh, k, id }); if (!same) S.v++;
    const s = el.style; s.width = w + 'px'; s.height = h + 'px'; s.transform = rot || x || y ? `translate(${x}px,${y}px) rotate(${rot}deg)` : 'none'; s.setProperty('--k', k.toFixed(3)); s.setProperty('--m', fit(Math.min(uh / 384, uw / 640), .62, 1.35).toFixed(3)); for (const [n, v] of [['--l', l], ['--r', r], ['--t', t], ['--b', b], ['--e', e]]) s.setProperty(n, v.toFixed(1) + 'px');
    if (window.scrollX || window.scrollY) scrollTo(0, 0); return !same;
  };
  /* the viewer may show or hide its bar, or turn the screen, without telling the page: ask now and then */
  S.changed = () => look().join() !== was;
  /* an iPhone lying on its side whose page has lost a strip to the bar of the app around it */
  S.slim = () => phone && S.touch && !S.rot && innerWidth > innerHeight && innerHeight < GS - 40;
  /* one line of measurements, shown at the foot of the options: enough to see what a viewer did to the page */
  S.report = () => { const f = e => TX(`${e.m[0]}×${e.m[1]} (${e.m.slice(2).map(Math.round).join('/')})${e.full ? ' full' : ''}`, `${e.m[0]}×${e.m[1]} (${e.m.slice(2).map(Math.round).join('/')})${e.full ? ' intero' : ''}`), v = window.visualViewport; return TX(`${S.app ? 'app' : S.ios ? 'Safari' : 'web'} ${GL}×${GS}, scene ${S.w}×${S.h}${S.rot ? ' rotated' : ''}, margins ${[S.t, S.r, S.b, S.l].map(Math.round).join('/')}, scale ${S.k.toFixed(2)}${v && (v.scale !== 1 || v.offsetTop > 1) ? ', zoom ' + v.scale.toFixed(2) + ' ' + Math.round(v.offsetTop) : ''}. Page: ${S.log.slice(-4).map(e => (e.at / 60 | 0) + ':' + String(e.at % 60).padStart(2, '0') + ' ' + f(e)).join(', ')}`, `${S.app ? 'app' : S.ios ? 'Safari' : 'web'} ${GL}×${GS}, scena ${S.w}×${S.h}${S.rot ? ' girata' : ''}, margini ${[S.t, S.r, S.b, S.l].map(Math.round).join('/')}, scala ${S.k.toFixed(2)}${v && (v.scale !== 1 || v.offsetTop > 1) ? ', zoom ' + v.scale.toFixed(2) + ' ' + Math.round(v.offsetTop) : ''}. Pagina: ${S.log.slice(-4).map(e => (e.at / 60 | 0) + ':' + String(e.at % 60).padStart(2, '0') + ' ' + f(e)).join(', ')}`); };
  /* where a finger is, in the stage's own coordinates */
  S.at = e => S.rot > 0 ? [e.clientY - S.y, S.x - e.clientX] : S.rot < 0 ? [S.y - e.clientY, e.clientX - S.x] : [e.clientX - S.x, e.clientY - S.y];
  /* an element's place on the stage; unlike getBoundingClientRect this ignores the quarter turn */
  S.box = n => { let x = 0, y = 0, e = n; while (e && e !== el) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return { x, y, w: n.offsetWidth, h: n.offsetHeight }; };
  S.fit(); addEventListener('resize', S.fit); return S;
})();
