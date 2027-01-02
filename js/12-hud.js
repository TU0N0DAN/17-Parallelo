/* Head-up display on a 2D canvas: gun sight, seekers, radar scope, all-round radar warning, warnings, pitch ladder, bombsight. */
{
  const U = G.U, W = G.W, V3 = THREE.Vector3, D = U.D2R, H = G.hud = {}, v = new V3(), w = new V3();
  const FONT = '"B612 Mono", ui-monospace, Menlo, Consolas, monospace';
  /* the head-up display is of one colour: green on western aircraft, amber on the MiGs and all the others built in the East (hue), warnings and all, and nothing of it has a shadow or an outline. What stands on things in the world keeps the colour that tells whose they are, with a thin outline so that it can be read on the sky and on the ground:
     enemies red (FOE), ours blue (OWN), what is to be destroyed on the ground and their bases amber (TGT), the battle's star yellow (STAR), what is ours on the ground pale green (HOME), our men to be picked up violet (MEN). The other names say what a mark of the display is about: whoever is to have a colour of its own again gets it here.
     SCR: what is a screen of its own and not the head-up display (radar, ground radar, map of the coordinates) keeps its colours */
  const WEST = '#7cfc00', EAST = '#fcae1e', col = { ink: WEST, dim: WEST }; let LAWN = WEST, RED = WEST, LOCKC = WEST, CANARY = WEST, AMB = WEST, GRN = WEST;
  const GUNS = { ink: '#c9ffd9', dim: 'rgba(201,255,217,.7)', red: '#ff5b45', amb: '#ffbe3d', grn: '#7dffa0' };      // the gunship's Guns view, and the helicopters' gun camera, keep the colours it was born with, and the dark outline
  const hue = () => { const p = G.player, tv = !!p && G.viewNow === 'tv', gun = !!p && (!!p.T.broad || !!p.T.heli) && G.viewNow === 'mirino', c = tv ? '#fff' : gun ? GUNS.ink : p && !p.west ? EAST : WEST; document.body.classList.toggle('broad', !!p && (!!p.T.broad || !!p.T.heli)); if (c === LAWN) return; LAWN = RED = LOCKC = CANARY = AMB = GRN = col.ink = col.dim = c; if (gun) { RED = LOCKC = GUNS.red; AMB = CANARY = GUNS.amb; GRN = GUNS.grn; col.dim = GUNS.dim; } document.body.classList.toggle('gunv', gun); document.body.classList.toggle('tvw', tv); if (!tv) document.body.classList.toggle('east', c === EAST); };      // the television camera on the whole screen: all white
  const SCR = { red: '#ff5b45', amb: '#ffbe3d', grn: '#7dffa0' };
  /* the sights of the unguided bombs and of the nuclear bomb keep the colours they were first drawn with, not the single HUD one: amber mark, red when over the target, red bombing sight with green lines and pale triangles */
  const BOMB = '#ffbe3d', BHOT = '#ff5b45', BLINE = '#7dffa0', bink = () => G.player && !G.player.west ? '#fff0b8' : '#c9ffd9';
  const ARM = '#ff2a1a', FOE = '#ff0000', MID = '#ff8a00', OWN = '#2257f0', TGT = '#ffbe3d', STAR = '#ffd400', HOME = '#7dffa0', MEN = '#c25bff', edge = c => c === OWN ? 'rgba(226,236,255,.6)' : GL ? 'rgba(4,16,10,.5)' : 'rgba(8,14,18,.62)';
  const thrEl = document.getElementById('thr-r');
  /* GL: set while the drawing goes on the combiner glass of the cockpit (combiner) instead of the whole screen: w0 and h0 are then the glass, in the same pixels as the screen; f: pixels for a tangent of 1; n: 0 from the seat, 1 up close, when the names come up too */
  let OUT = false;      // in the cockpit, what goes on the whole screen and not only on the combiner (beyond)
  let GL = null; const pad = n => GL ? 0 : n, foc = cam => GL ? GL.f : h0 / 2 / Math.tan(cam.fov * D / 2);
  const I = G.stage, side = () => GL ? w0 / 2 - 3 : U.clamp(I.uw * .3, 158, 340);                    // how far the numbers stand from the centre line
  let C, X, w0 = 0, h0 = 0, dpr = 1, cx, cy, naut = false, S = 1, MS = 1, touch = false;      // MS: the size of the marks on what is held, the same on the glass and off it

  const still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  H.init = c => { C = c; X = c.getContext('2d'); };
  H.size = (W0, H0, d) => { w0 = W0; h0 = H0; dpr = Math.min(2, d); C.width = W0 * dpr; C.height = H0 * dpr; };
  H.makeMap = () => { /* the painted map went with the old round radar */ };
  /* the instruments in the top right corner: radar scope above, for those who have one, all-round warning set below */
  const box = H.box = full => { const k = I.k, W = 112 * k, h = full || !G.player || G.player.T.scope || G.player.T.gscope ? 86 * k : -8 * k, q = 30 * k; return { W, h, q, x: w0 - I.r - W, x1: w0 - I.r, y: I.t, all: h + 8 * k + 2 * q }; };

  const fs = sz => GL ? Math.max(8, Math.round(sz * S)) : Math.round(sz * S);
  /* on the glass a long line is broken in two or three, the last where it was asked for, and one word too long gets smaller */
  const fold = (s, x, y, c, sz) => { const l = []; X.font = '700 ' + fs(sz) + 'px ' + FONT; for (const q of s.split(' ')) if (l.length && X.measureText(l[l.length - 1] + ' ' + q).width < GL.m) l[l.length - 1] += ' ' + q; else l.push(q); l.forEach((q, i) => text(q, x, y - (l.length - 1 - i) * fs(sz) * 1.1, c, sz * Math.min(1, GL.m / X.measureText(q).width))); };
  const text = (s, x, y, c = col.ink, sz = 14, al = 'center') => { if (GL && al === 'center') { X.font = '700 ' + fs(sz) + 'px ' + FONT; if (X.measureText(s).width > GL.m && s.includes(' ')) return fold(s, x, y, c, sz); } X.font = '700 ' + fs(sz) + 'px ' + FONT; X.textAlign = al; if (c !== LAWN || c === '#fff' || c === GUNS.ink) { X.lineWidth = c === FOE || c === OWN ? 2 : 3.2; X.strokeStyle = edge(c); X.strokeText(s, x, y); } X.fillStyle = c; X.fillText(s, x, y); };
  /* what is written over the world stands where the thing is and stays there, whatever else is written on top of it or under it: nothing gives way and nothing is left out. What covers what is only the order it is drawn in (world, symbols): places and objectives first, then
     aircraft, and the head-up display over everything. a: how much of it is seen (haze) */
  const label = (s, x, y, c, sz = 13, a = 1) => { X.globalAlpha = a; text(s, x, y, c, sz); X.globalAlpha = 1; };
  /* the further away a thing, the fainter what is written on it: whole up close, low of it at the distance far and beyond */
  const haze = (d, far, low = .3) => U.lerp(1, low, U.clamp((d / far - .08) / .92, 0, 1)), ABROAD = 45000;
  /* the altitude moves a little to the left when the small second picture sits where it would be */
  const altX = () => { const b = G.pipBox, r = cx + side(); return G.pipKind && b.x < r + 4 && b.x + b.w > r - 92 * S && b.y + b.h > rowY() - 22 * S ? b.x - 8 * S : r; };
  const rowY = () => cy - (touch ? 46 : 14) * S;          // the numbers stand clear of the thumbs
  const bare = p => !!p.T.heli;                          // helicopters carry no radar
  /* how high up the picture a mark may stand: lower where buttons, levers and radar hang */
  const roof = x => GL ? 0 : I.t + (x < I.l + 218 * I.k || (!bare(G.player) && x > box().x - 90 * I.k) ? (G.player.T.nv && x < I.l + 138 * I.k ? 106 : 66) * I.k : (G.warShow > 0 ? 46 : 22) + (G.gyro.live ? 18 * I.k : 0));
  /* the data of flight (the scales, the heading, the pitch ladder and the rest) are up unless the gun is selected: then they make room for the funnel, and only g, speed, height and bank are left. An AC-130's gunner has a picture of his own */
  const full = p => !p.gunSel || p.ground || p.T.broad;
  /* with a heat seeker or a radar missile chosen nothing tells how the aircraft is tilted: no pitch ladder, on the glass or from outside, and no roll scale */
  const flat = p => { const k = p.weapon && p.weapon.W.kind; return !p.ground && (k === 'ir' || k === 'radar'); };
  /* on the glass everything stands as on the F-16 and hangs from the gun cross, as many units from it as on the picture it was measured on: WIDE of them go across the glass (GL.u: pixels for one of them, GL.bx and GL.by: the cross) */
  const WIDE = 1250, fwd = new V3(), nose = (p, cam) => proj(w.copy(p.pos).addScaledVector(p.f, 1400), cam, B);
  /* in the view from behind they stand as on the F/A-18, and hang from the nose, and there they stay: with the camera turned elsewhere they do not come along, they go out of the picture with the nose. e: a point of the picture they were measured on; z: the size of the figures; l: how far to the left they begin */
  const N = { x: 0, y: 0, e: 1, z: 9, l: 142 }, hang = (p, cam) => {
    nose(p, cam); const t = G.inp.back || G.inp.look ? 1 : U.smooth(.01, .2, Math.hypot(G.look.x, G.look.y)); N.e = Math.max(.46, I.k * .55); N.z = Math.max(9, 17 * N.e); N.l = 80 + Math.max(62, 3.7 * N.z / N.e); if (!(B.z > 0)) { N.x = N.y = -1e5; return; } N.x = U.lerp(U.clamp(B.x, w0 * .3, w0 * .7), B.x, t); N.y = U.lerp(U.clamp(B.y, I.t + 74 * I.k, h0 * .52), B.y, t);      // t: the camera has been turned. Otherwise, in a hard turn, they are kept clear of the edges
  };
  const path = (f, c = col.ink, lw = 1.6) => { X.beginPath(); f(); if (c === HOME || LAWN === GUNS.ink) { X.strokeStyle = edge(c); X.lineWidth = lw + 2; X.stroke(); } X.strokeStyle = c; X.lineWidth = lw; X.stroke(); };
  /* world point to screen; z>0 when in front */
  /* OUT: what is behind the panel and the floor is left out */
  const covered = (p, cam) => { v.copy(p).sub(cam.position); const d = v.length(); if (!(d > 0)) return true; v.applyQuaternion(iq.copy(G.player.q).invert()); const el = Math.asin(U.clamp(v.y / d, -1, 1)) / D, az = Math.abs(Math.atan2(v.x, -v.z)) / D; return el < (az < 65 ? -13 : az < 100 ? -26 : -40); }, iq = new THREE.Quaternion();
/* on the glass, the same point of the screen in the glass's own measures: so the mark stays on the thing wherever the head is, as on a real collimated sight */
  const proj = (p, cam, o) => {
    if (OUT && covered(p, cam)) { o.x = o.y = -1e5; o.z = -1; return o; } const W1 = GL ? GL.W : w0, H1 = GL ? GL.H : h0; v.copy(p); { const x = v.x - cam.position.x, z = v.z - cam.position.z; v.y -= G.env.uCurve.value * (x * x + z * z); } v.applyMatrix4(cam.matrixWorldInverse); const z = -v.z; v.applyMatrix4(cam.projectionMatrix); o.x = (v.x * .5 + .5) * W1; o.y = (-v.y * .5 + .5) * H1; o.z = z;
    if (GL) { if (!(z > 0)) { o.x = o.y = -1e5; o.z = -1; return o; } const [e, f, a, b, c, d] = GL.at, x = o.x - e, y = o.y - f, q = a * d - b * c; o.x = (d * x - c * y) / q * w0; o.y = (a * y - b * x) / q * h0; } return o;
  };
  const A = {}, B = {}, km = d => { const v = d / (naut ? 1852 : 1000); return v.toFixed(v < .995 ? 2 : 1) + (naut ? ' nm' : ' km'); };      // the game reckons in metres and nothing else; only here, on being written, a distance becomes nautical miles for the USAF and kilometres for the others
  const bracket = (x, y, r, c, lw = 1.8) => path(() => { for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { X.moveTo(x + i * r, y + j * r * .45); X.lineTo(x + i * r, y + j * r); X.lineTo(x + i * r * .45, y + j * r); } }, c, lw);
  const cross = (x, y, r, c) => path(() => { X.moveTo(x - r, y); X.lineTo(x + r, y); X.moveTo(x, y - r); X.lineTo(x, y + r); }, c, 1.8);
  /* aside: words standing on the side where something out of view is. There are no arrows anywhere in the game */
  /* the objective of the battle, for the Americans: a five-pointed star by its distance */
  const star = (x, y, r) => { X.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, q = i % 2 ? r * .4 : r; X.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q); } X.closePath(); X.lineWidth = 3.4; X.strokeStyle = edge(STAR); X.stroke(); X.fillStyle = STAR; X.fill(); };
  const aside = (p, cam, c, note) => { proj(p, cam, A); let dx = A.x - cx, dy = A.y - cy; if (A.z < 0) { dx = -dx; dy = -dy; if (Math.abs(dx) + Math.abs(dy) < 1) dy = 1; } const an = Math.atan2(dy, dx), rx = GL ? w0 * .34 : Math.min(w0 * .19, side() - 100 * S), ry = Math.min(h0 * .3, 240), x = cx + Math.cos(an) * rx, y = cy + Math.sin(an) * ry; if (note) { X.font = '700 ' + Math.round(13 * S) + 'px ' + FONT; const e = X.measureText(note).width / 2, u = U.clamp(x - Math.cos(an) * (18 * S + e), pad(46), w0 - pad(46)), q = y - Math.sin(an) * 20 * S + 5; label(note, u, q, c, 13); } };
  const corner = o => { if (GL) return false; const q = box(); return !bare(G.player) && (o.x > q.x - 12 && o.y < q.y + q.h + 6 || o.x > q.x1 - 2 * q.q - 8 && o.y < q.y + q.all + 6) || G.pipKind && o.x > G.pipBox.x - 8 && o.y < G.pipBox.y + G.pipBox.h + 6 && o.y > G.pipBox.y - 8; }, seen = o => o.z > 0 && o.x > pad(-8) && o.x < w0 + pad(8) && o.y > pad(-8) && o.y < h0 + pad(8) && !corner(o);

  /* what stands in the world, from the bottom up: places and objectives, then our own weapons, then the aircraft. view: in the cockpit and from the pass-by camera only names, distances and locks */
  const world = (p, cam, view) => {
    const by = view === 'passby', all = !by && view !== 'cabina'; ground(p, cam, by); places(p, cam); if (!by) { home(p, cam); if (p.gscope) held(p, cam); if (p.T.heli || view !== 'mirino' && view !== 'laser' && view !== 'tv') picked(p, cam); }
    if (all) { flak(p, cam); crews(p, cam); } if (all || by) strip(p, cam); if (!by) gliders(p, cam); others(p, cam);
  };
  /* and over it the head-up display: on the screen in the views from outside, on the glass in the cockpit, where the words of the world go past its edges and are drawn before it (beyond) */
  const symbols = (p, cam, dt, view) => {
    if (!GL) world(p, cam, view); if (view === 'passby') { tapes(p, cam); warnings(p, cam, dt); return; }      // from the pass-by camera nobody aims: flight data, distances and warnings, no sights
    if (GL) { flak(p, cam); crews(p, cam); strip(p, cam); } (GL ? glassData : view === 'insegui' ? airData : tapes)(p, cam); if (p.T.broad) gunsight(p, cam, view === 'mirino'); else if (p.T.heli && view === 'mirino') chin(p, cam); else if (view === 'laser') pod(p, cam); else if (view === 'tv') tvEye(p, cam); else if (view !== 'mirino') (p.T.heli ? eyes : sights)(p, cam); else aimText(p, h0);
    if (p.gscope) raid(p, cam, view); if (!GL && view !== 'mirino' && view !== 'tv') lockX(p, cam); warnings(p, cam, dt);
  };
  const ringOut = (p, cam) => { const s = p.seek; if (s.kind !== 'ir' || s.state !== 3 || !s.target || !p.weapon || RG.n < .25) return; proj(s.target.pos, cam, A); if (A.z > 0) { RG.r = ringR(half(s.target)); RG.k = 1; hotRing(A.x, A.y, s, foc(cam)); } };      // the ring of the heat seeker goes with its target past the edge of the glass too
  /* in the cockpit: the words of the world over the whole screen, the combiner over them, and on top the locks and the BORE circle, which are not shut inside the glass either */
  const beyond = (p, cam, dt) => {
    OUT = true; try { world(p, cam, 'cabina'); } finally { OUT = false; } combiner(cam, dt);
    if (p.bore && p.radar && !p.ground && G.gaze) boreRing(p, cam); OUT = true; try { marksOf(p, cam); ringOut(p, cam); lockX(p, cam); } finally { OUT = false; }
  };
  /* the head-up display proper. H.pane, set by the cockpit every frame, says where the combiner is. wd and ht: its size in metres; d: its distance; quad: its four corners on the screen; at: where its top left corner would be, its top and its left side, all as it is seen at the cross. The symbols are drawn straight on the screen's own canvas,
     turned and squeezed as the glass is seen: painted on the glass itself they had the grain of the 3D picture, coarser than the screen, and looked out of focus */
  H.pane = null; let aimIn = false; const glassS = (cam, g) => U.clamp(g.wd * foc(cam) / g.d / 350, .62, 1.1);
  const combiner = (cam, dt) => {
    const g = H.pane; if (!g || !g.at || G.FAIL.dark(G.player)) return; const p = G.player, was = [w0, h0, cx, cy, S], f = foc(cam), k = f / g.d, m = g.at, b = G.pipBox; X.save();
    if (G.pipKind) { X.beginPath(); X.rect(0, 0, w0, h0); X.rect(b.x, b.y, b.w, b.h); X.clip('evenodd'); }      // the small picture of the cameras stands in front of it
    X.beginPath(); g.quad.forEach(([x, y], i) => X[i ? 'lineTo' : 'moveTo'](x, y)); X.closePath(); X.clip();
    try {
      g.W = w0; g.H = h0; S = glassS(cam, g); w0 = g.wd * k; h0 = g.ht * k; GL = g; g.f = f; g.u = w0 / WIDE; g.m = 660 * g.u; cx = w0 / 2; cy = h0 / 2;
      X.transform(m[2] / w0, m[3] / w0, m[4] / h0, m[5] / h0, m[0], m[1]); X.lineJoin = X.lineCap = 'round'; symbols(p, cam, dt, 'cabina');
    } finally { GL = null; [w0, h0, cx, cy, S] = was; X.restore(); }
  };
  /* the red edges, when something hits and when the engine is hit (MAYDAY, they beat): two fields of colour over the HUD, painted once, of which only the strength changes. Painting them on the canvas at every picture was the heaviest thing the HUD did */
  const red = [{ r: .32, c: '200,20,10', o: .75, a: 0, k: '' }, { r: .42, c: '220,20,10', o: 1, a: 0, k: '' }];
  const reds = (p, live) => {
    const k = [p && G.hurtFx > .02 ? Math.min(1, G.hurtFx) : 0, live && p.mayday ? .2 + .4 * (still ? .5 : .5 + .5 * Math.sin(performance.now() / 210)) : 0];
    red.forEach((q, i) => {
      const a = Math.round(k[i] * 100) / 100, s = w0 + 'x' + h0; if (a === q.a && (!a || s === q.k)) return; if (!q.e) { q.e = document.createElement('div'); q.e.className = 'red'; C.after(q.e); }
      if (a && s !== q.k) { q.k = s; q.e.style.background = `radial-gradient(circle at 50% 50%,rgba(${q.c},0) ${Math.min(w0, h0) * q.r}px,rgba(${q.c},${q.o}) ${Math.hypot(w0, h0) * .56}px)`; } q.a = a; q.e.style.display = a ? 'block' : 'none'; q.e.style.opacity = a;
    });
  };
  H.draw = (cam, dt, isTouch) => {
    X.setTransform(dpr, 0, 0, dpr, 0, 0); X.clearRect(0, 0, w0, h0); const p = G.player; hue(); touch = isTouch; if (!p || G.state === 'menu') { reds(null, false); return; }
    S = MS = U.clamp(I.k * .9, .8, 1.3); naut = p.west; cx = w0 / 2; cy = h0 * G.midY; X.lineJoin = 'round'; X.lineCap = 'round'; cam.updateMatrixWorld();
    const view = G.viewNow, live = p.alive && (G.state === 'play'); const fogK = W.inCloud(cam.position); if (fogK > .02 && view !== 'mirino') { const nv = G.nvOn, l = G.SENSE.cloud[2] * G.env.uLight.value, c = nv === 'ir' ? { r: .16 * l, g: .06 + .8 * l, b: .18 * l } : nv === 'bn' ? { r: .16, g: .16, b: .16 } : nv ? { r: .02, g: .06, b: .3 } : G.env.uFogCol.value; X.fillStyle = `rgba(${c.r * 255 | 0},${c.g * 255 | 0},${c.b * 255 | 0},${fogK * .86})`; X.fillRect(0, 0, w0, h0); }
    if (p.alive && view !== 'mirino' && view !== 'tv' && view !== 'laser') G.meteo.overlay(X, w0, h0, view === 'cabina' ? .6 : 1);
    aimIn = false; if (live && view === 'cabina') { const s0 = S; if (H.pane) S = Math.max(S, glassS(cam, H.pane)); MS = S; beyond(p, cam, dt); S = s0; }
    if (live && view === 'mirino' && !p.T.broad && !p.T.heli) scope(p, cam);
    if (live) {
      if (view !== 'cabina') { if (!G.FAIL.dark(p)) symbols(p, cam, dt, view); } else if (p.T.heli && !aimIn && p.wi >= 0 && !(p.ground && !p.flown)) { proj(G.aimPt, cam, B); if (B.z > 0) reticle(B.x, B.y); } board(p);      // in the cockpit it is all on the glass (combiner); a helicopter's gun follows the eyes, and its cross is the sight on the helmet when they leave the glass
      if (G.pipKind === 'mirino') insight(p); else if (G.pipKind === 'tv') tvMarks(p); else if (G.pipKind === 'gun') gunMarks();
    }
    if (!p.alive && G.me && G.state === 'play') adrift(G.me, cam);
    if (G.zoomShow > 0 && view !== 'cabina') { X.globalAlpha = Math.min(1, G.zoomShow / .35); text('×' + G.zoom.toFixed(1), cx, cy - 36 * S, col.ink, 16); X.globalAlpha = 1; }
    bars(p); if (p.alive && !bare(p)) { sweep(p, dt); if (p.scope) radar(p); if (p.gscope) { mapSweep(p, dt); mapGlass(p); } around(p); }
    if (live && !G.mapUp) kinz(p);
    if (p.alive && G.gyro.live) gyroDot();
    reds(p, live);
    if (G.flash > .01) { X.fillStyle = 'rgba(255,250,236,' + Math.min(1, G.flash * 1.15) + ')'; X.fillRect(0, 0, w0, h0); }
  };

  /* ---------- aircraft around you: a mark and the distance, for whatever one of the radars can see ---------- */
  const SEE = { foe: 10000, own: 20000, vip: 20000 };      // how far off an aircraft's distance is written; an AC-130, which is an objective, from twice as far
  /* the words under the chosen aircraft (A, r: how big it looks): LOCK right under the square when the radar has it, then the distance */
  const lockY = r => A.y + Math.max(r, 12 * MS) + 14 * MS;
  const prize = (p, e) => G.mode === 'battaglia' && !G.over && p.side === 'vp' && e.type === G.vip() && !G.vipFree();      // the bomber that is the defenders' objective
  /* the distance and nothing else; a real player, friend or foe, his nickname too. Always under the aircraft, never over it. Nobody is marked out of view. The nearest are written over the others, the chosen one over them all, in bigger figures, one line lower when the radar's LOCK is written there.
     Under the distance of the enemy bomber that the defenders have to shoot down to win the battle, ATTACK */
  function others(p, cam) {
    const l = []; for (const e of G.planes) { if (!e.alive || e === p) continue; const d = e.pos.distanceTo(p.pos), foe = e.side !== p.side; if (foe ? d > (e.type === 'ac130' ? SEE.vip : SEE.foe) || p.T.heli && !G.senses(p, e) : d > SEE.own || !e.flown && d > 7000) continue; l.push([e, d, foe]); }
    l.sort((a, b) => (a[0] === p.target) - (b[0] === p.target) || b[1] - a[1]);
    for (const [e, d, foe] of l) {
      proj(e.pos, cam, A); if (!seen(A)) continue; const r = U.clamp(e.T.span * 460 / Math.max(A.z, 60), 7, 60), big = e === p.target, a = Math.max(big ? .6 : 0, haze(d, foe ? e.type === 'ac130' ? SEE.vip : SEE.foe : SEE.own)), held = big && p.scope && p.lock === e && !warm(p, e), ring = p.seek.kind === 'ir' && p.seek.state === 3 && p.seek.target === e ? ringR(half(e)) : 0;
      const y = held ? lockY(r) + 15 * S : big ? A.y + Math.max(r, ring, 13) + 17 * S : A.y + Math.max(r, ring) + 14 * S;
      label((e.human && e.nick ? e.nick + ' ' : '') + km(d), A.x, y, foe ? FOE : OWN, big ? 13 : foe ? 11 : 12, a); if (foe && prize(p, e)) label(TX('ATTACK', 'ATTACCA'), A.x, y + 15 * S, FOE, 12, a);
    }
  }
  /* the marks on what is held. Chosen on the radar with Select: a square; held by the radar (LOCK, BORE): a rhombus inside that square and LOCK under it, blinking until the lock is complete. Held by a heat seeker: a square with
     LOCK over it, blinking; once the missile is on its way to it the two diagonals of the square make an X, the square keeps blinking and the word goes */
  const half = e => Math.max(12 * MS, e.T ? U.clamp(e.T.span * 460 / Math.max(A.z, 60), 7, 60) : 0), rhomb = r => { X.moveTo(A.x, A.y - r); X.lineTo(A.x + r, A.y); X.lineTo(A.x, A.y + r); X.lineTo(A.x - r, A.y); X.closePath(); };
  const ringR = r => r * Math.SQRT2 + 3 * MS;      // the ring of a heat seeker that holds its target: just clear of the corners of the square
  /* the marks of a LOCK are red on every aircraft, whatever the colour of the rest; all white with the television camera on the whole screen */
  const lockC = () => G.viewNow === 'tv' ? LAWN : FOE;
  const lockW = (x, y) => { X.font = '400 ' + Math.round(14 * MS) + 'px "Helvetica Neue", -apple-system, "Segoe UI Light", sans-serif'; X.textAlign = 'center'; const e = X.measureText('LOCK').width / 2 + 3; X.clearRect(x - e, y - 12 * MS, 2 * e, 14 * MS); X.fillStyle = lockC(); X.fillText('LOCK', x, y); };      // the lines of the sight and the flight data make room for the word
  /* held by a heat seeker, on the rail or on its way: its marks stand in place of the radar's */
  const warm = (p, e) => p.seek.kind === 'ir' && p.seek.state === 3 && p.seek.target === e || G.missiles.some(m => m.owner === p && m.W.kind === 'ir' && m.target === e && !m.fooled && !m.out);
  function marksOf(p, cam) {
    const s = p.seek, mine = G.missiles.filter(m => m.owner === p && m.W.kind === 'ir' && m.target && m.target.alive && !m.fooled && !m.out), hot = s.kind === 'ir' && s.state === 3 && s.target && !p.ground ? s.target : null, on = performance.now() % 500 < 250;
    for (const t of new Set([hot, ...mine.map(m => m.target)])) {
      if (!t) continue; proj(t.pos, cam, A); if (!(A.z > 0)) continue; const r = half(t), shot = mine.some(m => m.target === t); if (!shot || on) path(() => X.rect(A.x - r, A.y - r, 2 * r, 2 * r), lockC(), 1.6); if (shot) path(() => { X.moveTo(A.x - r, A.y - r); X.lineTo(A.x + r, A.y + r); X.moveTo(A.x + r, A.y - r); X.lineTo(A.x - r, A.y + r); }, lockC(), 1.6);
      else if (on) lockW(A.x, A.y - ringR(r) - 5 * MS);      // over the square and its ring: the distance is written under it
    }
    if (p.ground || !p.scope) return; const L = p.lock && p.lock.alive ? p.lock : null, t = L || (G.tgtLock && p.target && p.target.alive && G.contacts.has(p.target) ? p.target : null); if (!t || warm(p, t)) return;
    proj(t.pos, cam, A); if (!(A.z > 0)) return; const r = half(t), c = L ? lockC() : LAWN; path(() => X.rect(A.x - r, A.y - r, 2 * r, 2 * r), c, 1.8); if (L && (p.lockT >= G.ACQ || performance.now() % 240 < 130)) { path(() => rhomb(r), c, 1.8); lockW(A.x, lockY(r)); }      // LOCK under the target, the distance under LOCK
  }
  const boreRing = (p, cam) => { proj(w.copy(cam.position).addScaledVector(G.gaze, 1000), cam, A); if (A.z > 0) { const r = Math.tan(G.BORE) * foc(cam); X.setLineDash([5 * S, 4 * S]); path(() => { X.moveTo(A.x + r, A.y); X.arc(A.x, A.y, r, 0, 7); }, p.lock ? GRN : col.dim, 1.5); X.setLineDash([]); } };      // where the radar is looking; in the cockpit it goes wherever the eyes go, off the combiner too
  /* batteries on the ground that are shooting at you */
  function flak(p, cam) {
    let n = 0; for (const g of W.guns) { if (!g.s.alive || g.side === p.side || g.t !== p || !G.groundFire) continue; const d = Math.hypot(g.x - p.pos.x, g.y - p.pos.y, g.z - p.pos.z); if (d > 6500 && g.kind !== 'sam' && g.kind !== 'gbr') continue; proj(w.set(g.x, g.y + 14, g.z), cam, A); if (!seen(A) || A.y < roof(A.x) + 4 || ++n > 7) continue; X.beginPath(); X.moveTo(A.x, A.y - 7 * S); X.lineTo(A.x + 6 * S, A.y + 4 * S); X.lineTo(A.x - 6 * S, A.y + 4 * S); X.closePath(); X.globalAlpha = haze(d, 6500, .35); X.lineWidth = 3; X.strokeStyle = edge(FOE); X.stroke(); X.fillStyle = FOE; X.fill(); X.globalAlpha = 1; if (d < 3200) label(km(d), A.x, A.y - 11 * S, FOE, 11); }
  }
  /* our own guided weapons on their way. LGM and LGB: a dot and nothing else; JDAM and MOAB their name, the television bombs TV 1, TV 2..., always under the thing itself */
  function gliders(p, cam) { let i = 0; for (const m of G.missiles) { if (m.owner !== p || !(m.nav || m.W.laser || m.W.cam || m.W.tv) || ++i > 8) continue; proj(m.pos, cam, A); if (!seen(A) || A.y < roof(A.x)) continue; if (m.W.laser || m.W.cam) { X.beginPath(); X.arc(A.x, A.y, 3 * S, 0, 7); X.fillStyle = m.W.cam ? FOE : GRN; X.fill(); } else label(m.tag || m.W.short, A.x, A.y + 17 * S, GRN, 13); } }
  /* the LOCK points of the laser: a square on the ground, LOCK blinking under it, the distance over it. There is one from the moment LASER is pressed, and one for each LGM fired without looking through the turret (G.camMark). Points in the same place share one square */
  const spots = p => {
    const l = [], add = pos => { if (!l.some(o => o.pos.distanceTo(pos) < 25)) l.push({ pos }); };
    if (p.lz && p.lz.alive) add(p.lz.pos); for (const m of G.missiles) if (m.owner === p && m.aim && m.aim.mark && !m.aim.sky && !m.out && !m.ghost) add(m.aim.pos); return l;
  };
  const onLock = (p, o) => spots(p).some(q => Math.hypot(q.pos.x - o.x, q.pos.z - o.z) < 300);      // a LOCK point there: its own distance is the only one written
  function lockX(p, cam) { const l = spots(p), on = performance.now() % 500 < 250; for (const t of l) { proj(t.pos, cam, A); if (!seen(A) || A.y < roof(A.x)) continue; const r = 9 * S; path(() => X.rect(A.x - r, A.y - r, 2 * r, 2 * r), FOE, 2.2); if (on) text('LOCK', A.x, A.y + r + 14 * S, FOE, 13); if (G.viewNow !== 'laser' || Math.hypot(A.x - cx, A.y - cy) > 30 * S) label(km(t.pos.distanceTo(p.pos)), A.x, A.y - r - 6 * S, FOE, 13); } }
  /* ---------- the map for the coordinates: the land around the aircraft, its nose at the top. The green area is what a bomb let go now would reach; it changes with height, speed and heading ---------- */
  const LW = 260, LH = 500, LM = 160; let land = null, LX = null, lrow = 0, lkey = '', GC = null, gx = null, gs = 0; const GV = { x: 0, y: 0, k: 1, h: 0, w: 0, H: 0 };
  const paintLand = () => { const key = W.gen.seed + ' ' + W.year; if (key !== lkey) { lkey = key; lrow = 0; if (!land) { land = document.createElement('canvas'); land.width = LW; land.height = LH; LX = land.getContext('2d'); } LX.fillStyle = '#22301f'; LX.fillRect(0, 0, LW, LH); } if (lrow >= LH) return; const im = LX.createImageData(LW, 25), D8 = im.data;
    for (let j = 0; j < 25; j++) for (let i = 0; i < LW; i++) { const x = (i - LW / 2) * LM, z = W.MID + (lrow + j - LH / 2) * LM, q = (j * LW + i) * 4, c = hue4(x, z, W.ground(x, z), W.ground(x - 90, z - 90), W.isWater(x, z), .012); D8[q] = c[0]; D8[q + 1] = c[1]; D8[q + 2] = c[2]; D8[q + 3] = 255; } LX.putImageData(im, 0, lrow); lrow += 25; };
  /* the land past the edge of the strip, for the GPS map: the same that is drawn out there, in coarser squares and a little at a time. the rows are painted from the middle outwards */
  const FW = 300, FH = 400, FM = 640; let wide = null, FX = null, frow = 0, fkey = '';
  const paintWide = () => { const key = W.gen.seed + ' ' + W.year; if (key !== fkey) { fkey = key; frow = 0; if (!wide) { wide = document.createElement('canvas'); wide.width = FW; wide.height = FH; FX = wide.getContext('2d'); } FX.fillStyle = W.snow ? '#a8b2ba' : W.iraq ? '#73613f' : '#3c5531'; FX.fillRect(0, 0, FW, FH); }
    for (let n = 0; n < 6 && frow < FH; n++, frow++) { const j = FH / 2 + (frow % 2 ? -(frow + 1) / 2 : frow / 2), im = FX.createImageData(FW, 1), D8 = im.data, z = W.MID + (j - FH / 2) * FM; for (let i = 0; i < FW; i++) { const x = (i - FW / 2) * FM, h = W.wild(x, z), c = hue4(x, z, Math.max(0, h), Math.max(0, W.wild(x - 360, z - 360)), h < 0, .004), q = i * 4; D8[q] = c[0]; D8[q + 1] = c[1]; D8[q + 2] = c[2]; D8[q + 3] = 255; } FX.putImageData(im, 0, j); } };
  /* the colour of the land on the maps: y its height, y1 the height a step to the north-west, for the light */
  const hue4 = (x, z, y, y1, sea, k) => { const c = W.snow ? sea ? x > W.coast(z) - 500 ? [52, 84, 106] : [132, 160, 178] : [176, 186, 194] : sea ? [34, 74, 104] : W.iraq ? [128, 108, 74] : [66, 92, 54], f = sea ? 1 : U.clamp(1 + (y - y1) * k, .55, 1.5) * (.82 + Math.min(.35, y / 2600)); return [c[0] * f, c[1] * f, c[2] * f]; };
  H.gmap = (cv, dt) => {
    if (GC !== cv) { GC = cv; gx = cv.getContext('2d'); } const p = G.player, k = I.k, wd = Math.max(200, w0 - I.l - I.r - 412 * k), ht = Math.max(150, h0 - I.t - I.b - 62 * k), X = gx, d = Math.min(2, dpr); if (GV.w !== wd || GV.H !== ht || GV.d !== d) { GV.w = wd; GV.H = ht; GV.d = d; cv.width = wd * d; cv.height = ht * d; cv.style.left = I.l + 222 * k + 'px'; cv.style.top = I.t + 'px'; cv.style.width = wd + 'px'; cv.style.height = ht + 'px'; }
    paintLand(); paintWide(); const far = Math.max(3500, G.reach(p, 0)); gs = gs && Math.abs(gs / far - 1) < .6 ? U.damp(gs, far, 2, dt) : far; const s = GV.k = ht * .74 / gs, h = GV.h = p.heading, ox = GV.x = wd / 2, oy = GV.y = ht * .9, sh = Math.sin(h), ch = Math.cos(h), at = (x, z) => { const dx = x - p.pos.x, dz = z - p.pos.z; return [ox + (dx * ch + dz * sh) * s, oy + (-dx * sh + dz * ch) * s]; };
    X.setTransform(d, 0, 0, d, 0, 0); X.fillStyle = '#16211a'; X.fillRect(0, 0, wd, ht); X.save(); X.translate(ox, oy); X.rotate(-h); X.scale(s * LM, s * LM); X.translate(-p.pos.x / LM, -p.pos.z / LM); X.imageSmoothingEnabled = true; X.save(); X.translate(0, W.MID / LM); X.scale(FM / LM, FM / LM); X.drawImage(wide, -FW / 2, -FH / 2); X.restore(); X.drawImage(land, -LW / 2, W.MID / LM - LH / 2); X.restore();
    /* the edge of the combat zone, where the count for being out of it starts (zone, 11-game) */
    X.beginPath(); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) X.lineTo(...at(i * (W.BX - 700), W.MID + j * (W.BZ - 700))); X.closePath(); X.setLineDash([9 * S, 6 * S]); for (const [c, q] of [['rgba(6,10,8,.7)', 4], ['#fff', 2]]) { X.lineWidth = q; X.strokeStyle = c; X.stroke(); } X.setLineDash([]);
    const px = Math.max(1.6, 30 * s); X.fillStyle = 'rgba(20,20,18,.75)'; for (const c of W.cities) for (const o of c.parts) if (o.alive && !o.of) { const [u, v] = at(o.x, o.z); if (u > 0 && v > 0 && u < wd && v < ht) X.fillRect(u - px / 2, v - px / 2, px, px); }
    X.beginPath(); for (let i = -40; i <= 40; i++) { const a = i / 40 * 1.9, r = G.reach(p, a) * s; X[i > -40 ? 'lineTo' : 'moveTo'](ox + Math.sin(a) * r, oy - Math.cos(a) * r); } for (let i = 40; i >= -40; i--) { const a = i / 40 * 1.9, r = Math.min(G.reach0(p), G.reach(p, a) * .8) * s; X.lineTo(ox + Math.sin(a) * r, oy - Math.cos(a) * r); } X.closePath(); X.fillStyle = 'rgba(90,255,130,.2)'; X.fill(); X.lineWidth = 2; X.strokeStyle = '#7dffa0'; X.stroke();
    const z = 12 * S, tx = (t, u, v, c = '#fff', al = 'center') => { X.font = '700 ' + Math.round(z) + 'px ' + FONT; X.textAlign = al; X.lineWidth = 3.2; X.strokeStyle = 'rgba(6,10,8,.85)'; X.strokeText(t, u, v); X.fillStyle = c; X.fillText(t, u, v); };
    /* objectives in yellow only from 5 km in (along the ground), the war's one (or in free flight the city) always; in green the places of ours to come down on and take off from */
    const mark = (x, z0, name, c, sq) => { const [u, v] = at(x, z0); if (u < 4 || v < 4 || u > wd - 4 || v > ht - 4) return; const r = (sq ? 4.5 : 6) * S; X.beginPath(); if (sq) X.rect(u - r, v - r, 2 * r, 2 * r); else { X.moveTo(u, v - r); X.lineTo(u + r, v); X.lineTo(u, v + r); X.lineTo(u - r, v); X.closePath(); } X.lineWidth = 3.4; X.strokeStyle = 'rgba(6,10,8,.85)'; X.stroke(); X.lineWidth = 1.8; X.strokeStyle = c; X.stroke(); if (v > z * 3.4 && v < ht - z * 3) tx(name, U.clamp(u, z * name.length * .32 + 4, wd - z * name.length * .32 - 4), v - 9 * S, c); };
    for (const o of W.objectives) if (!o.dead && o.side !== p.side && !G.locked(o) && (G.prime(o) || Math.hypot(o.x - p.pos.x, o.z - p.pos.z) < 5000)) mark(o.x, o.z, o.name, SCR.amb); else if (!o.dead && o.side === p.side && !G.locked(o) && Math.hypot(o.x - p.pos.x, o.z - p.pos.z) < 5000) mark(o.x, o.z, o.name, SCR.grn);
    for (const b of p.side === 'vp' ? [W.BASE.vp, W.BASE.gl] : [W.BASE.us]) mark(b.x, b.z, b.name, SCR.grn, true); if (p.T.navy && W.cat()) mark(W.carrier.x, W.carrier.z, W.placeName('Yankee Station'), SCR.grn, true);
    for (const q0 of G.zones(p)) { const [u, v] = at(q0.pos.x, q0.pos.z), r = 11 * S, c = SCR.grn; if (u < 0 || v < 0 || u > wd || v > ht) continue; for (const [q, e] of [['rgba(6,10,8,.85)', 5], [c, 2.2]]) { X.beginPath(); X.moveTo(u + r, v); X.arc(u, v, r, 0, 7); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { X.moveTo(u + i * r * .5, v + j * r * .5); X.lineTo(u + i * r * 1.6, v + j * r * 1.6); } X.lineWidth = e; X.strokeStyle = q; X.stroke(); } tx(q0.name, U.clamp(u, z * 3, wd - z * 3), v + r * 1.6 + z, c); }
    X.beginPath(); X.moveTo(ox, oy - 11 * S); X.lineTo(ox + 7 * S, oy + 7 * S); X.lineTo(ox, oy + 3 * S); X.lineTo(ox - 7 * S, oy + 7 * S); X.closePath(); X.lineWidth = 3; X.strokeStyle = 'rgba(6,10,8,.85)'; X.stroke(); X.fillStyle = col.ink; X.fill();
    GV.chips = []; if (p.weapon.W.hyper) {               // the Kinzhal: how it is guided and the shape of its path, to be chosen before the launch
      const Z = G.KINZ, hh = z * 2, y0 = z * 2.3, put = (key, l, x0, dir) => { for (const k of dir > 0 ? l : l.slice().reverse()) { const t = Z[key === 'guide' ? 'GUIDE' : 'PATHS'][k].name, on = Z.set[key] === k; X.font = '700 ' + Math.round(z) + 'px ' + FONT; const bw = X.measureText(t).width + z * 1.2, x = dir > 0 ? x0 : x0 - bw; X.fillStyle = on ? SCR.grn : 'rgba(6,12,9,.8)'; X.fillRect(x, y0, bw, hh); X.lineWidth = 1.5; X.strokeStyle = SCR.grn; X.strokeRect(x, y0, bw, hh); X.fillStyle = on ? '#08130c' : SCR.grn; X.textAlign = 'center'; X.fillText(t, x + bw / 2, y0 + hh * .68); GV.chips.push([x, y0, bw, hh, key, k]); x0 += dir * (bw + 5); } };
      put('guide', ['ins', 'sat', 'eye'], 6, 1); put('path', ['high', 'low'], wd - 6, -1); const w0y = Z.ready(p); if (p.pos.y < Z.LOW) tx(w0y, wd / 2, ht * .5, SCR.amb);
    }
    if (G.meteo.gps(p.pos)) { for (let i = 0; i < 260; i++) { X.fillStyle = `rgba(230,236,230,${.1 + Math.random() * .4})`; X.fillRect(Math.random() * wd, Math.random() * ht, 4 + Math.random() * 26, 1.6); } tx(TX('GPS DISTURBED: STORM', 'GPS DISTURBATO: TEMPESTA'), wd / 2, z * 5.6, SCR.amb); }
    X.fillStyle = 'rgba(6,12,9,.72)'; X.fillRect(0, 0, wd, z * 1.8); tx(p.weapon.W.short + TX(': tap a point in the green zone', ': tocca un punto nella zona verde'), wd / 2, z * 1.25, '#fff'); X.fillStyle = 'rgba(6,12,9,.72)'; X.fillRect(0, ht - z * 1.7, wd, z * 1.7);
    const g = p.gps && p.gps.pos, lat = g && [21, 33.3, 50.45][W.th] - (g.z - W.city.z) / 111000, lon = g && [105.9, 44.4, 30.52][W.th] + (g.x - W.city.x) / 93000; tx(Math.round(p.pos.y) + ' m  ' + Math.round(p.speed * 3.6) + ' km/h  ' + km(far), 6, ht - z * .5, col.ink, 'left'); tx(g ? p.gps.name + '  ' + lat.toFixed(3) + 'N ' + lon.toFixed(3) + 'E' : TX('no coordinates', 'nessuna coordinata'), wd * .6, ht - z * .5, g ? SCR.grn : SCR.amb, 'center');
    X.lineWidth = 2; X.strokeStyle = col.ink; X.strokeRect(1, 1, wd - 2, ht - 2);
  };
  /* ---------- the satellite map: the whole combat zone, north to the right so that the long strip fills a screen held sideways. Ours and the other side's bases, the city, the battle's objective and ours, the enemy's only while an aircraft of ours sees them, like the enemy aircraft (G.spotted), our aircraft and our AAA, SAM and GBR; the enemy AAA, SAM and GBR only while an SR-71 of ours is up in the stratosphere (G.recon). Storms as they are now: under them no objective and nothing that shoots can be seen; the city, the bases and the aircraft still are ---------- */
  let SC = null, sx = null;
  /* pick: the same map, to choose where the next aircraft starts (ui.pickStart, 13-ui), seen by the side it will fly for: no arrow of ours, the places to start from ringed and written in pick.hit */
  H.sat = (cv, pick) => {
    if (SC !== cv) { SC = cv; sx = cv.getContext('2d'); } const p = G.player, me = pick ? pick.side : p.side, ours = me === p.side, sel = new Map(pick ? pick.list() : []), k = I.k, X = sx, d = Math.min(2, dpr); if (cv.width !== Math.round(w0 * d) || cv.height !== Math.round(h0 * d)) { cv.width = Math.round(w0 * d); cv.height = Math.round(h0 * d); }
    paintLand(); const x0 = I.l + 70 * k, x1 = w0 - I.r - 8 * k, y0 = I.t + 4 * k, y1 = h0 - I.b - 38 * k, s = Math.min((x1 - x0) / (2 * W.BZ), (y1 - y0) / (2 * W.BX)), mx = (x0 + x1) / 2, my = (y0 + y1) / 2, L = mx - W.BZ * s, R = mx + W.BZ * s, T = my - W.BX * s, B = my + W.BX * s, at = (x, z) => [mx - (z - W.MID) * s, my + x * s];
    X.setTransform(d, 0, 0, d, 0, 0); X.fillStyle = '#0b120e'; X.fillRect(0, 0, w0, h0); X.save(); X.beginPath(); X.rect(L, T, R - L, B - T); X.clip(); X.setTransform(0, d * LM * s, -d * LM * s, 0, d * (mx + LH / 2 * LM * s), d * (my - LW / 2 * LM * s)); X.imageSmoothingEnabled = true; X.drawImage(land, 0, 0); X.restore();
    /* the storms, where they are now: their clouds hide the land and whatever stands on it (wet, below) */
    X.save(); X.beginPath(); X.rect(L, T, R - L, B - T); X.clip(); G.meteo.cells.forEach((m, i) => {
      const f = G.meteo.photo(i, 5), [u, v] = at(m.x, m.z); if (!f) { const r = m.R * 1.1 * s, g = X.createRadialGradient(u, v, 0, u, v, r), c = W.iraq ? '206,170,120' : '226,232,240'; g.addColorStop(0, `rgba(${c},.95)`); g.addColorStop(.65, `rgba(${c},.8)`); g.addColorStop(1, `rgba(${c},0)`); X.fillStyle = g; X.fillRect(u - r, v - r, 2 * r, 2 * r); return; }
      const q = f.half * 2 * s / f.n; for (const [img, al, o] of [[f.shade, .42, 5 * S], [f.cv, 1, 0]]) { X.save(); X.translate(u + o, v + o); X.transform(0, 1, -1, 0, 0, 0); X.scale(q, q); X.globalAlpha = al; X.drawImage(img, -f.n / 2, -f.n / 2); X.restore(); }
    }); X.restore(); const wet = o => G.meteo.over(o.x, o.z);
    X.lineJoin = 'round'; X.fillStyle = 'rgba(20,20,18,.75)'; for (const c of W.cities) for (const o of c.parts) if (o.alive && !o.of) { const [u, v] = at(o.x, o.z); X.fillRect(u - .7, v - .7, 1.4, 1.4); }
    X.lineWidth = 1.5; X.strokeStyle = 'rgba(255,255,255,.55)'; X.strokeRect(L, T, R - L, B - T);
    const z = Math.max(9, 11 * S), dark = 'rgba(6,10,8,.85)', used = [], tags = [], free = q => q[0] >= x0 && q[2] <= x1 && q[1] >= y0 && q[3] <= y1 && !used.some(o => q[0] < o[2] && q[2] > o[0] && q[1] < o[3] && q[3] > o[1]);
    const shape = (pts, c, fill) => { X.beginPath(); pts.forEach(([u, v], i) => X[i ? 'lineTo' : 'moveTo'](u, v)); X.closePath(); X.lineWidth = fill ? 2.4 : 3.6; X.strokeStyle = dark; X.stroke(); if (fill) { X.fillStyle = c; X.fill(); } else { X.lineWidth = 1.8; X.strokeStyle = c; X.stroke(); } };
    const hold = (u, v, r) => used.push([u - r, v - r, u + r, v + r]);
    /* a name takes the first free place round its mark: above, below, right, left; with none it is left out, the mark stays */
    const names = () => { X.font = '700 ' + Math.round(z) + 'px ' + FONT; X.textAlign = 'center'; for (const [t, u, v, c, r, must, al = 1] of tags) { const w = X.measureText(t).width / 2 + 2, h = z * .55, spots = [[u, v - r - h - 1], [u, v + r + h + 1], [u + r + w + 1, v], [u - r - w - 1, v], [u + w, v - r - h - 1], [u - w, v + r + h + 1], [u - w, v - r - h - 1], [u + w, v + r + h + 1], [u, v - r - 3 * h - 2], [u, v + r + 3 * h + 2]]; let q = spots.find(([a, b]) => free([a - w, b - h, a + w, b + h])); if (!q) { if (!must) continue; q = spots[0]; } used.push([q[0] - w, q[1] - h, q[0] + w, q[1] + h]); X.globalAlpha = al; X.lineWidth = 3.2; X.strokeStyle = dark; X.strokeText(t, q[0], q[1] + z * .35); X.fillStyle = c; X.fillText(t, q[0], q[1] + z * .35); X.globalAlpha = 1; } };
    const goal = G.tut.on ? G.tut.goal && !G.tut.goal.dead ? G.tut.goal : null : G.inSea() ? G.seaGoal(me) : G.mode === 'battaglia' && G.war.goal && !G.war.goal.dead ? G.war.goal : null;
    const spot = (o, name, c, shp, r, must, al = 1) => { const [u, v] = at(o.x, o.z); X.globalAlpha = al; if (shp === 'box') shape([[u - r, v - r], [u + r, v - r], [u + r, v + r], [u - r, v + r]], c); else shape([[u, v - r], [u + r, v], [u, v + r], [u - r, v]], c); hold(u, v, r); if (goal === o || o === W.BASE.us && me === 'vp' && G.mode === 'battaglia' && G.open('vp')) { const a = r + 6 * S, sr = 6 * S, q = u + a; shape(Array.from({ length: 10 }, (_, i) => { const t = i * Math.PI / 5, m = i % 2 ? sr * .42 : sr; return [q + Math.sin(t) * m, v - Math.cos(t) * m]; }), STAR, true); hold(q, v, sr); } X.globalAlpha = 1; tags.push([name, u, v, c, r, must, al]); };
    /* the battle's objective first, then the city, the bases and the rest: in this order the names find room */
    const aria = G.inAir();
    if (goal && goal.kind !== 'città' && !wet(goal)) spot(goal, goal.name, goal.side === me ? HOME : TGT, 'dia', 5 * S, true);
    for (const C of W.cities) if (!C.dead) spot(C, C.name, C.side === me ? HOME : TGT, 'dia', 7.5 * S, true);
    const bases = [W.BASE.us, W.BASE.vp, W.BASE.gl].map(b => [b, b.name, b.side]); if (W.carrier && W.carrier.alive) bases.push([W.carrier, W.placeName('Yankee Station'), 'us']); if (W.lha && W.lha.alive) bases.push([W.lha, W.placeName('LHA Carrier'), 'us']); for (const l of W.gen.lz) bases.push([l, l.name, 'us']);
    bases.sort((m, n) => sel.has(n[0]) - sel.has(m[0])); if (pick) pick.hit.length = 0; for (const [b, name, side] of bases) { const on = sel.has(b); spot(b, name, side === me ? HOME : TGT, 'box', (on ? 6.5 : 4.5) * S, on); if (!on) continue; tags[tags.length - 1][4] = 15 * S; const [u, v] = at(b.x, b.z); pick.hit.push([u, v, sel.get(b)]); X.beginPath(); X.arc(u, v, (12.5 + 2 * Math.sin(performance.now() / 260)) * S, 0, 7); for (const [c, q] of [[dark, 4.6], ['#fff', 2.4]]) { X.lineWidth = q; X.strokeStyle = c; X.stroke(); } }
    /* ours always, and the last ones that win the war; theirs only while an aircraft of ours sees them (G.spotted), as faint as they look to the nearest one that does */
    const seen4 = ours ? G.spotted(p) : new Map(); if (!aria) for (const o of W.objectives) if (!o.dead && !wet(o) && o.kind !== 'città' && o !== goal && o.kind !== 'nave' && o.kind !== 'base' && (o.kind !== 'hangar' && o.kind !== 'radar' || G.mode === 'battaglia' && !G.locked(o))) { const us = o.side === me, k = us || G.prime(o) ? 1 : seen4.has(o) ? haze(seen4.get(o).r, 1) : 0; if (k) spot(o, o.name, us ? HOME : TGT, 'dia', 4.5 * S, false, k); }
    /* what shoots from the ground: ours always, theirs only with G.recon. AAA a cross, SAM a triangle, their GBR radar a ring with a dot, drawn last: the launchers stand right round it */
    const flak = (kind, u, v, c) => { const r = 3.4 * S; if (kind === 'aaa' || kind === 'zsu') { X.beginPath(); X.moveTo(u - r, v - r); X.lineTo(u + r, v + r); X.moveTo(u + r, v - r); X.lineTo(u - r, v + r); X.lineWidth = 3.4; X.strokeStyle = dark; X.stroke(); X.lineWidth = 1.7; X.strokeStyle = c; X.stroke(); } else if (kind === 'gbr') { X.beginPath(); X.arc(u, v, r * 1.5, 0, 7); X.fillStyle = dark; X.fill(); X.lineWidth = 3.4; X.strokeStyle = dark; X.stroke(); X.lineWidth = 1.7; X.strokeStyle = c; X.stroke(); X.beginPath(); X.arc(u, v, r * .6, 0, 7); X.fillStyle = c; X.fill(); } else shape([[u, v - r * 1.2], [u + r * 1.1, v + r], [u - r * 1.1, v + r]], c, true); };
    for (const last of [false, true]) for (const g of W.guns) if ((g.kind === 'gbr') === last && g.s.alive && !wet(g) && (g.side === me || ours && G.recon)) flak(g.kind, ...at(g.x, g.z), g.side === me ? HOME : FOE);
    const arrow = (q, c, r) => { const [u0, v0] = at(q.pos.x, q.pos.z), u = U.clamp(u0, L, R), v = U.clamp(v0, T, B), a = q.heading + Math.PI / 2, sn = Math.sin(a), cs = Math.cos(a), P = (i, j) => [u + (i * cs - j * sn) * r, v + (i * sn + j * cs) * r]; shape([P(0, -1.5), P(1, 1), P(0, .45), P(-1, 1)], c, true); return [u, v]; };
    for (const q of G.planes) if (q !== p && q.side === me && q.alive && !q.gone) { const [u, v] = arrow(q, OWN, 5 * S); if (q.human && q.nick) tags.push([q.nick, u, v, '#fff', 6 * S, true]); }
    for (const [q, s] of seen4) if (q.T) { X.globalAlpha = haze(s.r, 1); arrow(q, FOE, 5 * S); X.globalAlpha = 1; }
    if (!pick) hold(...arrow(p, '#fff', 7 * S), 7 * S); names();
    X.textAlign = 'left'; X.font = '700 ' + Math.round(z) + 'px ' + FONT; const say = (t, u, v, c) => { X.lineWidth = 3.2; X.strokeStyle = dark; X.strokeText(t, u, v); X.fillStyle = c; X.fillText(t, u, v); };
    say('N \u2192', L + 6, T + z + 3, '#fff'); if (W.guns.length && !pick) [['aaa', 'AAA'], ['sam', 'SAM'], ['gbr', 'GBR']].forEach(([kd, t], i) => { const u = R - (12.6 - i * 4.2) * z, v = B - 6; flak(kd, u, v - z * .35, '#fff'); say(t, u + z * .7, v, '#fff'); });
  };
  /* where a finger on that map points */
  H.gchip = (u, v) => { for (const [x, y, w, h, key, k] of GV.chips || []) if (u > x - 3 && u < x + w + 3 && v > y - 4 && v < y + h + 6) { G.KINZ.pick(key, k); return true; } return false; };
  H.gpick = (u, v) => { const p = G.player, a = (u - GV.x) / GV.k, b = (v - GV.y) / GV.k, sh = Math.sin(GV.h), ch = Math.cos(GV.h); return [p.pos.x + a * ch - b * sh, p.pos.z + a * sh + b * ch]; };
  /* our own men on the ground or under a canopy: the distance and nothing else; from a helicopter, when they are out of view, it stands on the side they are */
  function crews(p, cam) {
    const l = G.pilots.filter(q => q.side === p.side && (q.ph === 'terra' || q.ph === 'chute')).map(q => ({ q, d: q.pos.distanceTo(p.pos) })).sort((a, b) => a.d - b.d); let n = 0;
    for (const { q, d } of l) { if (d > (p.T.heli ? 30000 : 4000)) break; proj(w.copy(q.pos).setY(q.pos.y + 5), cam, A); const on = seen(A) && A.y > roof(A.x); if (on) label(km(d), A.x, A.y + 4 * S, MEN, 13, haze(d, p.T.heli ? 30000 : 4000, .35)); else if (!n && p.T.heli && p.crew < p.T.seats) aside(w, cam, MEN, km(d)); if (++n >= (p.T.heli ? 4 : 2)) break; }
    if (G.pickup > 0) { ring(cx, GL ? h0 * .55 : cy + 74 * S, Math.min(1, G.pickup), TX('Pickup', 'Recupero'), GRN); }
  }
  const ring = (x, y, q, t, c = col.ink) => { X.beginPath(); X.arc(x, y, 17, -1.57, -1.57 + U.TAU * q); X.lineWidth = 5; X.strokeStyle = c; X.stroke(); text(t, x, y + 36 * S, c, 13); };
  /* the player on the end of a parachute */
  function adrift(P, cam) {
    if (P.ph === 'casa') return;                         // back at a base
    const y = h0 - I.b - 62 * S, h = Math.max(0, Math.round(P.pos.y - W.ground(P.pos.x, P.pos.z) - 1)); let t = '', c = col.ink;
    if (P.ph === 'seat') t = TX('Seat ejected', 'Seggiolino espulso'); else if (P.ph === 'fall') t = TX('Free fall, ', 'Caduta libera, ') + h + ' m'; else if (P.ph === 'chute') t = TX('Parachute, ', 'Paracadute, ') + h + ' m'; else if (P.ph === 'bordo') { t = TX('Aboard the helicopter', 'A bordo dell’elicottero'); c = GRN; } else if (P.ph === 'splat') { t = TX('Failed to eject', 'Lancio fallito'); c = FOE; }
    else { const H1 = G.planes.filter(q => q.alive && q.side === P.side && q.T.heli && q.ai && q.ai.P === P)[0]; if (H1) { const d = H1.pos.distanceTo(P.pos); t = TX('Helicopter inbound: ', 'Elicottero in arrivo: ') + km(d); c = GRN; proj(w.copy(H1.pos), cam, A); if (seen(A) && A.y > roof(A.x)) path(() => { X.moveTo(A.x - 6, A.y - 22); X.lineTo(A.x, A.y - 15); X.lineTo(A.x + 6, A.y - 22); }, GRN, 2); } else t = TX('Waiting for rescue', 'In attesa dei soccorsi'); }
    text(t, cx, y, c, 16);
  }
  /* ---------- objectives on the ground: name and distance, only within 5 nm. The battle's one (the star) shows star and distance from any distance, the name too within 5 nm; what a SR-71 sees from the stratosphere, the distance. Theirs in amber, ours in pale green ---------- */
  const NEAR = 5 * 1852, gauge = (x, y, q, c, a) => { X.globalAlpha = a; X.fillStyle = edge(c); X.fillRect(x - 15, y - 1, 30, 5); X.fillStyle = c; X.fillRect(x - 14, y, 28 * q, 3); X.globalAlpha = 1; };
  const DEFEND = TX('DEFEND', 'DIFENDI'), charge = p => G.inSea() && !G.over ? G.seaGoal(p.side === 'us' ? 'vp' : 'us') : G.mode !== 'battaglia' || G.over ? null : p.side === 'vp' ? G.war.goal && !G.war.goal.dead ? G.war.goal : null : G.open('vp') ? W.BASE.us : null, siege = (p, o) => o.kind === 'città' && p.side === 'vp' && G.mode === 'battaglia' && !G.over && !G.locked(o);      // what we have to save: the battle's objective, or the American (Russian) base once it can be destroyed; siege: the city too, once it can be
  function ground(p, cam, by) {
    const sea = G.inSea(), goal = G.tut.on ? G.tut.goal : sea ? G.seaGoal(p.side) : G.mode === 'battaglia' ? G.war.goal : null, save = charge(p), L = !by && p.gscope ? p.glock || p.gpick : null, gt = !by && (p.T.heli || p.T.broad) && p.gt && p.gt.alive ? p.gt : null, l = [], n = [0, 0];
    G.nearObj = null; for (const o of W.objectives) { if (o.dead || G.locked(o)) continue; const own = o.side === p.side, d = Math.hypot(o.x - p.pos.x, o.y - p.pos.y, o.z - p.pos.z), aim = !own && (sea || G.tut.on || p.side === 'us') && o === goal; if (!own && !(G.nearObj && G.nearObj.d < d)) G.nearObj = { o, d }; if (d > NEAR && !aim && !(!own && G.recon && o.seen)) continue; l.push({ o, d, own, aim }); }      // aim: the attackers' objective in this battle, marked with the star
    l.sort((a, b) => a.d - b.d); const show = l.filter(t => { proj(w.set(t.o.x, t.o.y + 25, t.o.z), cam, A); t.x = A.x; t.y = A.y; return A.z > 0 && A.x > 0 && A.x < w0 && A.y > roof(A.x) + 2 && A.y < h0 && !corner(A) && (++n[+t.own] <= (t.own ? 5 : 6) || t.aim); });
    for (const { o, d, own, aim, x: X0, y } of show.reverse()) {      // the nearest over the others
      const c = own ? HOME : TGT, a = aim ? haze(d, ABROAD, .4) : haze(d, !own && G.recon && d > NEAR ? ABROAD : NEAR, .3), x = U.clamp(X0, pad(40), w0 - pad(40)), lk = onLock(p, o), busy = L && L.o === o || gt && o.parts && o.parts.includes(gt), dn = (lk ? 21 : 0) * S; let g = y + dn + (aim ? 12 : 8) * S;      // lk, busy: its distance is already written by the LOCK, or by held and picked
      if (!lk && !busy) label(km(d), x, y + 4 * S, c, aim ? 16 : 13, a); if (aim) { X.globalAlpha = a; star(x, y - (lk ? 43 : 23) * S, 12 * S); X.globalAlpha = 1; } if (own && (o === save || siege(p, o))) label(DEFEND, x, y - 11 * S, c, 12, a);
      if (d < NEAR && !(busy && p.glock)) { X.font = '700 ' + Math.round(11 * S) + 'px ' + FONT; const e = X.measureText(o.name).width / 2 + 6; label(o.name, U.clamp(X0, pad(I.l + e), w0 - pad(I.r + e)), y + dn + 19 * S, c, 11, a); g = y + dn + 23 * S; } if (o.left < .98) gauge(X0, g, o.left, c, a);      // the bar is what is left of it
    }
  }
  /* ---------- the gun funnel, as on the F-16 (its name there is EEGS, Enhanced Envelope Gun Sight): with the gun selected, two thin lines in the green of the heat seeker's LOCK. Down the middle of them runs the stream of rounds, that is where those fired
     a moment ago would be by now, from the nearest (wide end) to the farthest (narrow end): so in level flight it is folded up on the cross, the harder the aircraft turns the longer it hangs, and it bends to the side when it rolls. At every distance the gap is as wide as the wings of the aircraft in front:
     when its wing tips touch both lines, distance and lead are right. track: where the aircraft was and where it pointed over the last moments, which is what the rounds remember of it ---------- */
  const track = [], W1 = [], W2 = [], FN = 26, rd = new V3(); let trackOf = null, wings = 11; for (let i = 0; i <= FN; i++) { W1.push({}); W2.push({}); }
  const remember = p => {
    const q = track[track.length - 1], t = G.time; if (q && q.t === t && trackOf === p) return; if (trackOf !== p || q && (t < q.t || t - q.t > .5 || q.x.distanceToSquared(p.pos) > 2.5e5)) { trackOf = p; track.length = 0; }
    const o = track.length && t - track[0].t > 1.7 ? track.shift() : { x: new V3(), f: new V3(), v: new V3() }; o.t = t; p.at([0, p.T.gun.off[1], p.T.gun.off[2]], o.x); o.f.copy(p.f); o.v.copy(p.vel); track.push(o);
  };
  /* where a round that has been flying for s seconds is now (the step it is fired in moves it already: hence the .015) */
  const round = (p, s, out) => {
    const t = G.time - s + .015; let i = track.length - 1; while (i > 0 && track[i].t > t) i--; const a = track[i], b = track[Math.min(i + 1, track.length - 1)], k = b.t > a.t ? U.clamp((t - a.t) / (b.t - a.t), 0, 1) : 0;
    v.lerpVectors(a.f, b.f, k).normalize().multiplyScalar(p.T.gun.v); out.lerpVectors(a.v, b.v, k).add(v).multiplyScalar(s); v.lerpVectors(a.x, b.x, k); if (t < a.t) v.addScaledVector(a.v, t - a.t); return out.add(v);
  };
  /* whose wings the gap is cut to: the target picked with Select, or the enemy closest to the nose; nobody there, a fighter's */
  const prey = p => { const T = p.target, near = 1500; if (T && T.alive && T.pos.distanceTo(p.pos) < near) return T; let b = null, c = .8; for (const e of G.planes) { if (!e.alive || e.side === p.side || e.ground) continue; const d = w.copy(e.pos).sub(p.pos).length(), k = w.dot(p.f) / d; if (d < near && k > c) { c = k; b = e; } } return b; };
  /* seen from outside, the lines go behind the aircraft and not over it: does the line of sight to that point cross its outline? */
  const qh = new THREE.Quaternion(), hid = (p, cam, o) => { const T = p.T; qh.copy(p.q).invert(); v.copy(cam.position).sub(p.pos).applyQuaternion(qh); const x = v.x, y = v.y, z = v.z; v.copy(o).sub(p.pos).applyQuaternion(qh); const t = y / (y - v.y), h = (z + (v.z - z) * t) / T.len; return t > 0 && t < 1 && Math.abs(h) < .5 && Math.abs(x + (v.x - x) * t) < (h < -.1 ? T.len * .07 : T.span * .5 * U.clamp(h * 3 + .3, .2, 1)); };
  function funnel(p, cam) {
    remember(p); const V = p.T.gun.v, e = prey(p); wings += ((e ? e.T.span : 11) - wings) * .12;
    const r0 = wings * 16, r1 = Math.min(Math.max(1060, wings * 32), V * 1.35); for (let i = 0; i <= FN; i++) { round(p, r0 * (r1 / r0) ** (i / FN) / V, rd); for (const [l, k] of [[W1, -.5], [W2, .5]]) { w.copy(rd).addScaledVector(p.r, wings * k); const o = l[i]; o.off = !GL && hid(p, cam, w); proj(w, cam, o); } }
    path(() => { for (const l of [W1, W2]) { let on = false; for (const o of l) { if (o.off) break; if (!(o.z > 0)) { on = false; continue; } X[on ? 'lineTo' : 'moveTo'](o.x, o.y); on = true; } } }, LAWN, GL ? 1.3 : 1.6);
  }
  /* the ring of the heat seeker: dashed, trembling at random, more once it is taking a target. RG: how far it has moved away from the nose, for how long it has been holding something, and (k) how far it has closed round the target, to a radius (r) just outside the square on it */
  const RG = { x: 0, y: 0, n: 0, t: 0, k: 0, r: 0 }, hotRing = (x, y, s, f) => {
    const big = Math.tan(G.IRC) * f, R0 = big + (RG.r - big) * RG.k, n = Math.round(U.clamp(R0 * .7, 16, 46)), arc = .07 * 46 / n, am = Math.min(s.state >= 2 ? 7 : s.state === 1 ? 4 : 0, R0 * .1);
    path(() => { for (let i = 0; i < n; i++) { const a = i / n * U.TAU, r = R0 + (am ? U.rand(-am, am) : 0); if (am && Math.random() < .2) continue; X.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); X.lineTo(x + Math.cos(a + arc) * (r + (am ? U.rand(-am, am) : 0)), y + Math.sin(a + arc) * r); } }, s.state === 3 && s.target ? lockC() : s.state === 2 ? CANARY : col.ink, s.state ? 1.8 : 1.3);
  };
  /* the heat seeker: its ring stands round the nose while it looks for a target; once it holds one it goes with it, wherever that flies (a fifth of a second to get there, and to come back). In the cockpit what it can take reaches further than the ring drawn on the glass (G.ircNow) */
  const heat = (p, cam, bx, by) => {
    const s = p.seek, f = foc(cam);
      const held = s.state === 3 && s.target, now = performance.now(), dt = (now - RG.t) / 1e3; let x = 0, y = 0; RG.t = now; if (dt > .5) RG.x = RG.y = RG.n = RG.k = 0; if (held) { proj(s.target.pos, cam, A); if (A.z > 0) { x = A.x - bx; y = A.y - by; RG.r = ringR(half(s.target)); } }
      RG.n = held ? RG.n + dt : 0; const q = RG.n > .25 ? 1 : 1 - Math.exp(-dt * 20); RG.x += (x - RG.x) * q; RG.y += (y - RG.y) * q; RG.k += ((held ? 1 : 0) - RG.k) * q; x = bx + RG.x; y = by + RG.y; if (!GL || RG.n < .25) hotRing(x, y, s, f);
  };
  /* ---------- gun, seeker, radar lock, bomb mark ---------- */
  function sights(p, cam) {
    const T = p.T, wp = p.weapon, k = wp && wp.W, s = p.seek, f = foc(cam); w.copy(p.pos).addScaledVector(p.f, 1400); proj(w, cam, B); const bx = B.x, by = B.y; if (B.z < 0) return;
    /* gun cross; on a bombing run the big sight takes its place (raid). The F-111 has that sight all the time instead of the cross, and with the weapons off nothing at all */
    const f111 = p.type === 'f111', run = p.gscope && G.assist(p); if (f111 && p.wi < 0 || past && past.p === p || run && run.bomb && run.al >= 0) { /* see raid */ } else if (k && k.kind === 'radar') {      // radar missiles: a large circle, a small one inside it, a dot. The dot blinks while the missile is taking the target, together with the rhombus on it, and stands still when it can go
      const c = G.hitMark > 0 || s.state === 3 ? RED : s.state === 2 ? AMB : col.ink; path(() => { for (const r of [44 * S, 17 * S]) { X.moveTo(bx + r, by); X.arc(bx, by, r, 0, 7); } }, c, 1.8); if (s.state !== 2 || performance.now() % 240 < 130) { X.beginPath(); X.arc(bx, by, 2.4 * S, 0, 7); X.fillStyle = c; X.fill(); }
    } else if (T.gun) { const hot = p.target && p.target.alive ? G.lead(p, p.target, w) && w.distanceTo(p.pos) : 1e9, near = hot < 1500 && p.wi >= 0; let on = false;
      if (near) { proj(w, cam, A); if (A.z > 0) { const d = Math.hypot(A.x - bx, A.y - by); on = d < 15 && hot < 1000 && p.gunSel; path(() => { X.moveTo(A.x + 7 * S, A.y); X.arc(A.x, A.y, 7 * S, 0, 7); }, on ? RED : AMB, 2); X.fillStyle = on ? RED : AMB; X.fillRect(A.x - 1.5, A.y - 1.5, 3, 3); if (d < 130 && d > 8) { X.setLineDash([3, 4]); path(() => { X.moveTo(bx, by); X.lineTo(A.x, A.y); }, AMB, 1); X.setLineDash([]); } } }
      const c = G.hitMark > 0 ? RED : on ? RED : col.ink; if (!f111 && (GL || p.wi >= 0)) plus(bx, by, c); if (on) text(TX('FIRE', 'FUOCO'), bx + 30 * S, by + 34 * S, RED, 14, 'left');
      if (G.hitMark > 0) path(() => { for (const [i, j] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { X.moveTo(bx + i * 5, by + j * 5); X.lineTo(bx + i * 11, by + j * 11); } }, col.ink, 2.2);
    } else if (GL || p.wi >= 0) plus(bx, by);
    if (p.gunSel && !p.ground) funnel(p, cam);
    if (p.bore && p.radar && !p.ground && G.gaze && !GL) boreRing(p, cam); if (!GL) marksOf(p, cam);      // in the cockpit: beyond
    if (!k || p.ground) return;
    if (k.kind === 'ir') heat(p, cam, bx, by);
    else if (k.cam) { /* the LGM: its LOCK points are in lockX */
    } else if (k.gps || k.laser) {                       // the coordinates that were given, or the spot of laser light
      const r = 13 * S, z = k.gps ? p.gps : s.target || (p.gt && p.gt.alive ? G.markOf(p.gt) : null), lit = k.gps || !!s.target, c = k.gps ? SCR.grn : s.state === 3 ? FOE : lit ? GRN : AMB; if (z && wp.n > 0 && !(k.laser && onLock(p, z.pos))) { proj(z.pos, cam, A); if (seen(A) && A.y > roof(A.x)) { cross(A.x, A.y, 6 * S, c); label((k.gps ? z.name + ' ' : '') + km(z.pos.distanceTo(p.pos)), A.x, A.y - r - 2 * S, c, 13); } }
    } else if (k.tv && wp.n > 0) {                       // the television bomb: a frame on what its camera holds
      const r = 13 * S, t = p.tvp ? p.tvp.pos : null; if (t) { proj(t, cam, A); if (A.z > 0) { const c = s.state === 3 ? RED : AMB; cross(A.x, A.y, (s.state === 3 ? 9 : 6) * S, c); label(km(t.distanceTo(p.pos)), A.x, A.y - r - 2 * S, c, 13); } }
    } else if (k.kind === 'rocket' && wp.n > 0) { proj(G.rktPt, cam, A); if (A.z > 0 && A.y < h0 - 6) { path(() => { X.moveTo(A.x + 12 * S, A.y); X.arc(A.x, A.y, 12 * S, 0, 7); }, AMB, 2); X.fillStyle = AMB; X.fillRect(A.x - 1.5, A.y - 1.5, 3, 3); }
    } else if (G.sight.ok) { if (T.bay && p.bay < .95) label(TX('Bay doors opening', 'Stiva in apertura'), bx, by + 40 * S, AMB, 13); proj(G.sight.pos, cam, A); if (A.z > 0 && A.y < h0 - 6) { path(() => { X.moveTo(A.x - 14, A.y); X.lineTo(A.x + 14, A.y); X.moveTo(A.x, A.y - 14); X.lineTo(A.x, A.y + 14); X.moveTo(A.x + 9, A.y); X.arc(A.x, A.y, 9, 0, 7); }, BOMB, 2); } }
  }
  /* ---------- the gunship's sight: a cross on the point the guns are laid on, the distance, how long before the piece is loaded again. In the other views only the frame on what they have found ---------- */
  const gd = { x: 0, y: 0 };
  function gunsight(p, cam, full) {
    const wp = p.weapon, g = p.gunSel, off = p.wi < 0, on = !!p.aimPt && !off, c = G.hitMark > 0 ? RED : on ? col.ink : AMB; let x = cx, y = cy;
    if (!full) { proj(w.copy(p.pos).addScaledVector(p.f, 1400), cam, B); if (B.z > 0 && (GL || !off)) plus(B.x, B.y); if (p.ground) return; }
    const wait = !g && !off && wp && wp.cd > 0 ? 1 - wp.cd * wp.W.rate : 1; if (!full) return;
    const a = 26 * S, e = Math.min(w0 * .2, side() - 74 * S), h = Math.min(h0 * .24, e); path(() => { X.moveTo(x - e, y); X.lineTo(x - a, y); X.moveTo(x + a, y); X.lineTo(x + e, y); X.moveTo(x, y - h); X.lineTo(x, y - a); X.moveTo(x, y + a); X.lineTo(x, y + h); for (let i = 1; i < 4; i++) { const d = a + (h - a) * i / 4; X.moveTo(x - 5 * S, y + d); X.lineTo(x + 5 * S, y + d); } }, c, 1.5); X.fillStyle = c; X.fillRect(x - 1.5, y - 1.5, 3, 3);
    path(() => { X.arc(x, y, a - 5 * S, -1.57, -1.57 + U.TAU * wait); }, wait < 1 ? AMB : c, 2.2);
    text(off ? TX('WPN OFF', 'ARMI OFF') : on ? km(p.aimPt.distanceTo(p.pos)) : TX('NO SHOT', 'FUORI TIRO'), x, y + h + 18 * S, on ? col.ink : RED, on ? 14 : 16); if (!on && !off && G.gunAt) { w.copy(G.gunAt).sub(p.pos); const d = Math.hypot(w.x, w.z), l = -(w.x * p.r.x + w.z * p.r.z) / d; text(d > 6000 ? TX('Move closer', 'Avvicinati') : l < .5 ? TX('Turn left', 'Vira a sinistra') : TX('Level out', 'Raddrizza'), x, y + h + 36 * S, AMB, 13); }
    /* the dial: the rectangle is as far as the guns can turn, the dot is where they are now */
    dial(p, x - e, y + h);
  }
  const dial = (p, X0, v) => {
    if (G.gunAt) { G.gunXY(p, w.copy(G.gunAt).sub(p.pos).normalize(), gd); const HX = 30 * S, HY = 25 * S, u = X0 - HX - 10 * S, gxx = U.clamp(gd.x, -1, 1), gy = U.clamp(gd.y, -1, 1), w1 = Math.max(Math.abs(gxx), Math.abs(gy)) > .9 ? AMB : col.ink; path(() => { X.rect(u - HX, v - HY, 2 * HX, 2 * HY); }, w1, 1.6); path(() => { X.moveTo(u - 5 * S, v); X.lineTo(u + 5 * S, v); X.moveTo(u, v - 5 * S); X.lineTo(u, v + 5 * S); }, col.dim, 1.2); X.beginPath(); X.arc(u + gxx * HX, v - gy * HY, 3.4 * S, 0, 7); X.fillStyle = w1; X.fill(); }
  };
  /* ---------- a helicopter's gun camera on the whole screen: the cross is where the rounds go, under it the distance, or NO SHOT when the mount cannot turn that far ---------- */
  function chin(p, cam) {
    const x = cx, y = cy, a = 32 * S, e = Math.min(w0 * .15, side() - 74 * S), h = Math.min(h0 * .2, e), on = p.gunFree !== false, d = G.aimPt.distanceTo(p.pos), c = G.hitMark > 0 ? RED : on ? col.ink : AMB; path(() => { X.moveTo(x - e, y); X.lineTo(x - a, y); X.moveTo(x + a, y); X.lineTo(x + e, y); X.moveTo(x, y - h); X.lineTo(x, y - a); X.moveTo(x, y + a); X.lineTo(x, y + h); }, c, 1.5); X.fillStyle = c; X.fillRect(x - 1.5, y - 1.5, 3, 3);
    if (G.hitMark > 0) path(() => { for (const [i, j] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { X.moveTo(x + i * 5, y + j * 5); X.lineTo(x + i * 10, y + j * 10); } }, c, 2.2); if (!on) text(TX('NO SHOT', 'FUORI TIRO'), x, y + h + 18 * S, RED, 16); else if (d < 8000) text(km(d), x, y + h + 18 * S, col.ink, 14); ordnance(p, cam); reach(p, x - e, y + h);
  }
  /* how far its gun can turn, beside the cross: the rectangle is the mount's field seen from the seat, in proportion (to the sides, up, down), the small cross is the nose held level, the dot is where the camera looks, on the rim when that is further than the gun goes */
  const reach = (p, X0, v) => {
    const L = p.T.gun.arc || [1.2, .3, .9], g = G.gunA; if (!g) return; const k = 36 * S / 1.9, HX = L[0] * k, HY = (L[1] + L[2]) / 2 * k, u = X0 - HX - 10 * S, top = v - HY, y0 = top + L[1] * k, c = p.gunFree === false ? AMB : col.ink;
    path(() => { X.rect(u - HX, top, 2 * HX, 2 * HY); }, c, 1.6); path(() => { X.moveTo(u - 4 * S, y0); X.lineTo(u + 4 * S, y0); X.moveTo(u, y0 - 4 * S); X.lineTo(u, y0 + 4 * S); }, col.dim, 1.2); X.beginPath(); X.arc(u + U.clamp(g[0], -L[0], L[0]) * k, y0 - U.clamp(g[1], -L[2], L[1]) * k, 3 * S, 0, 7); X.fillStyle = c; X.fill();
  };
  /* ---------- the laser turret on the whole screen: the cross, what it is laid on, and a dial with the aircraft seen from above: the dot is where the turret looks, the rim is its 75 degrees ---------- */
  function pod(p, cam) {
    const P = G.pod, q = P.dir, an = Math.acos(U.clamp(-q.dot(p.u), -1, 1)) / (75 * D), lim = an > .985, z = p.lz, t = z || (p.gt && p.gt.alive ? G.markOf(p.gt) : null), m = G.missiles.find(q => q.owner === p && q.W.laser), s = p.seek, go = z && !m && s.kind === 'agm' && p.weapon && p.weapon.W.laser && s.state === 3, c = '#fff', x = cx, y = cy, a = 22 * S, e = Math.min(w0 * .085, 86 * S), h = Math.min(h0 * .16, e);
    path(() => { X.moveTo(x - e, y); X.lineTo(x - a, y); X.moveTo(x + a, y); X.lineTo(x + e, y); X.moveTo(x, y - h); X.lineTo(x, y - a); X.moveTo(x, y + a); X.lineTo(x, y + h); }, c, 1.5); X.fillStyle = c; X.fillRect(x - 1.5, y - 1.5, 3, 3);
    const d = t ? t.pos : P.at, lf = G.missiles.find(q => q.owner === p && q.W.cam), lode = p.weapon && p.weapon.W.cam || lf && !m;
    if (lode) text(lf ? lf.target && !lf.target.sky ? TX('Impact in ', 'Impatto tra ') + Math.round(lf.pos.distanceTo(lf.target.pos) / lf.speed) + ' s' : TX('LGM IN FLIGHT', 'LGM IN VOLO') : z ? 'LASER ON' : lim ? TX('CAMERA LIMIT', 'LIMITE CAMERA') : '', x, y + h + 17 * S, c, 14); else
    text(m ? m.target ? TX('Impact in ', 'Impatto tra ') + Math.max(0, Math.round(m.pos.distanceTo(m.target.pos) / m.speed)) + ' s' : TX('BOMB NO LASER', 'BOMBA SENZA LASER') : go ? TX('RELEASE', 'SGANCIA') : z ? s.kind === 'agm' && s.state < 2 && p.weapon && p.weapon.W.laser ? s.why : 'LASER ON' : lim ? TX('CAMERA LIMIT', 'LIMITE CAMERA') : t ? TX('PRESS LASER', 'PREMI LASER') : '', x, y + h + 17 * S, c, go ? 18 : 14); if (d) text(km(d.distanceTo(p.pos)), x, y + h + 34 * S, c, 13);
    const R = 21 * S, u = x - e - R - 10 * S, v = y + h + 4 * S, l = Math.hypot(q.dot(p.r), q.dot(p.f)) || 1, w1 = c;
    path(() => { X.moveTo(u + R, v); X.arc(u, v, R, 0, 7); }, w1, 1.6); path(() => { X.moveTo(u, v - 6 * S); X.lineTo(u, v + 5 * S); X.moveTo(u - 6 * S, v + 3 * S); X.lineTo(u, v - 2 * S); X.lineTo(u + 6 * S, v + 3 * S); }, c, 1.4); X.beginPath(); X.arc(u + q.dot(p.r) / l * an * R, v - q.dot(p.f) / l * an * R, 3.4 * S, 0, 7); X.fillStyle = w1; X.fill();
  }
  /* ---------- the television bomb's eye on the whole screen: a frame on the point that was touched; once the bomb is on its way, what the bomb sees ---------- */
  const HZ = new THREE.Vector3();
  function tvEye(p, cam) {
    const P = G.pip && G.pip.k === 'tv' ? G.pip : null, s = p.seek, t = p.tvp, ok = !P && s.state === 3, a = 22 * S, e = Math.min(w0 * .085, 86 * S), h = Math.min(h0 * .16, e), x = cx, y = cy;
    if (P && (P.end || P.m.nosig)) { X.fillStyle = '#111'; X.fillRect(0, 0, w0, h0); X.fillStyle = 'rgba(255,255,255,.4)'; for (let i = 0; i < 420; i++) X.fillRect(Math.random() * w0, Math.random() * h0, 6 + Math.random() * 26, 2); return; }
    path(() => { X.moveTo(x - e, y); X.lineTo(x - a, y); X.moveTo(x + a, y); X.lineTo(x + e, y); X.moveTo(x, y - h); X.lineTo(x, y - a); X.moveTo(x, y + a); X.lineTo(x, y + h); }, col.ink, 1.5); const q = P ? P.m.target && P.m.target.pos : t && t.pos;
    if (P && P.m.W.hyper) {      // the Kinzhal: the horizon, and a small cross on the point it is meant for
      const f = P.m.dir, l = Math.hypot(f.x, f.z); if (l > .05) { const o = cam.position, g = s => { HZ.set(o.x + (f.x / l - s * f.z / l * .35) * 9000, o.y, o.z + (f.z / l + s * f.x / l * .35) * 9000); proj(HZ, cam, A); return A.z > 0 ? [A.x, A.y] : null; }, u = g(-1), v = g(1); if (u && v) path(() => { for (const [i, j] of [[0, .38], [.62, 1]]) { X.moveTo(u[0] + (v[0] - u[0]) * i, u[1] + (v[1] - u[1]) * i); X.lineTo(u[0] + (v[0] - u[0]) * j, u[1] + (v[1] - u[1]) * j); } }, col.ink, 1.3); }
      if (q) { proj(P.m.nk.to, cam, A); if (A.z > 0) { const d = 7 * S; path(() => { X.moveTo(A.x - d, A.y); X.lineTo(A.x + d, A.y); X.moveTo(A.x, A.y - d); X.lineTo(A.x, A.y + d); }, col.ink, 1.8); } }
    }
    if (q && !P) { proj(q, cam, A); if (A.z > 0) bracket(A.x, A.y, (ok ? 14 : 20) * S, ok ? RED : AMB, 2.2); }      // no frame once the bomb is on its way
    text(P ? (P.m.tag || 'TV') + ' ' + (q ? km(P.m.pos.distanceTo(q)) : '') : ok ? TX('RELEASE', 'SGANCIA') : !t ? 'TV' : s.state === 2 ? 'LOCK' : s.why, x, y + h + 17 * S, ok ? RED : t && !P ? AMB : col.ink, ok ? 18 : 14); if (t && !P) text(km(t.pos.distanceTo(p.pos)), x, y + h + 34 * S, col.ink, 13);
  }
  /* what a helicopter's or an AC-130's sight has found on the ground */
  const picked = (p, cam) => { if (!(p.T.heli && (!p.ground || p.flown) || p.T.broad && !p.ground) || !p.gt || !p.gt.alive) return; const k = p.weapon && p.weapon.W, s = p.seek, m = G.markOf(p.gt).pos; proj(m, cam, A); if (!seen(A)) return;
    /* a helicopter's guided missile that can go: a red square, LOCK blinking under it and the distance over it, as for the points of the laser */
    if (p.T.heli && k && k.kind === 'agm' && s.state === 3 && s.target && s.target.s === p.gt) { const r = 9 * S; path(() => X.rect(A.x - r, A.y - r, 2 * r, 2 * r), FOE, 2.2); if (performance.now() % 500 < 250) text('LOCK', A.x, A.y + r + 14 * S, FOE, 13); label(km(m.distanceTo(p.pos)), A.x, A.y - r - 6 * S, FOE, 16); return; }
    label(km(m.distanceTo(p.pos)), A.x, A.y, p.gt.gun ? FOE : TGT, p.T.broad && p.aimPt && p.wi >= 0 ? 16 : 13); };
  /* ---------- helicopter: the crosshair follows the eyes, the small ring is where the rockets fall ---------- */
  const reticle = (x, y) => { const c = G.hitMark > 0 ? RED : col.ink, q = 9 * S; path(() => { for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { X.moveTo(x + i * q, y + j * q); X.lineTo(x + i * (q + 10 * S), y + j * (q + 10 * S)); } }, c, 1.9); X.fillStyle = c; X.fillRect(x - 1.3, y - 1.3, 2.6, 2.6); if (G.hitMark > 0) path(() => { for (const [i, j] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { X.moveTo(x + i * 5, y + j * 5); X.lineTo(x + i * 10, y + j * 10); } }, col.ink, 2.2); };
  function eyes(p, cam) {
    if (p.ground && !p.flown) return; proj(G.aimPt, cam, B); const c = G.hitMark > 0 ? RED : col.ink;
    aimIn = !!GL && B.z > 0 && B.x > 0 && B.x < w0 && B.y > 0 && B.y < h0; if (B.z > 0 && p.wi >= 0) reticle(B.x, B.y); ordnance(p, cam);
  }
  function ordnance(p, cam) {
    const wp = p.weapon, k = wp && wp.W;
    if (k && k.kind === 'rocket' && wp.n > 0) { proj(G.rktPt, cam, A); if (A.z > 0 && A.y < h0 - 6) { path(() => { X.moveTo(A.x + 12 * S, A.y); X.arc(A.x, A.y, 12 * S, 0, 7); }, AMB, 2); X.fillStyle = AMB; X.fillRect(A.x - 1.5, A.y - 1.5, 3, 3); } }
    if (k && k.kind === 'ir' && !p.ground) { if (!GL) marksOf(p, cam); w.copy(p.pos).addScaledVector(p.f, 1400); proj(w, cam, B); if (B.z > 0) heat(p, cam, B.x, B.y); }      // Stinger and Igla: the same ring as on the aeroplanes
  }
  /* ---------- bombsight ---------- */
  function scope(p, cam) {
    const r = Math.min(w0 * .48, h0 * .4); proj(G.sight.pos, cam, B); X.fillStyle = 'rgba(6,9,10,.86)'; X.beginPath(); X.rect(0, 0, w0, h0); X.arc(cx, cy, r, 0, U.TAU, true); X.fill();
    path(() => { X.moveTo(cx + r, cy); X.arc(cx, cy, r, 0, 7); }, bink(), 2); path(() => { X.moveTo(cx - r, B.y); X.lineTo(B.x - 12, B.y); X.moveTo(B.x + 12, B.y); X.lineTo(cx + r, B.y); X.moveTo(B.x, cy - r); X.lineTo(B.x, B.y - 12); X.moveTo(B.x, B.y + 12); X.lineTo(B.x, cy + r); for (let i = -4; i <= 4; i++) if (i) { X.moveTo(B.x - 5, B.y + i * r / 5); X.lineTo(B.x + 5, B.y + i * r / 5); } }, bink(), 1.3); path(() => { X.moveTo(B.x + 24, B.y); X.arc(B.x, B.y, 24, 0, 7); }, BOMB, 1.6);
  }
  function aimText(p) { const r = Math.min(w0 * .48, h0 * .4), o = G.nearObj, d = o ? Math.hypot(o.o.x - G.sight.pos.x, o.o.z - G.sight.pos.z) : 1e9; text(p.weapon.W.short, cx, cy - r + 26 * S, ARM, 14); if (d < 420) text(TX('RELEASE', 'SGANCIA'), cx, cy + r - 34 * S, BHOT, 19); else if (o && o.d < NEAR) text(o.o.name + ' ' + km(d), cx, cy + r - 34 * S, AMB, 13); }

  /* cross-hairs on the small bombsight picture */
  function insight(p) {
    const b = G.pipBox, x = b.x + b.w / 2, y = b.y + b.h / 2, o = G.nearObj, d = o ? Math.hypot(o.o.x - G.sight.pos.x, o.o.z - G.sight.pos.z) : 1e9, hot = d < (p.weapon.W.kind === 'nuke' ? 1100 : 380), c = hot ? BHOT : BOMB;
    path(() => { X.moveTo(b.x + 4, y); X.lineTo(x - 9, y); X.moveTo(x + 9, y); X.lineTo(b.x + b.w - 4, y); X.moveTo(x, b.y + 4); X.lineTo(x, y - 9); X.moveTo(x, y + 9); X.lineTo(x, b.y + b.h - 4); X.moveTo(x + 14, y); X.arc(x, y, 14, 0, 7); }, c, 1.2);
    if (hot) text(TX('RELEASE', 'SGANCIA'), x, b.y + b.h - 6, BHOT, 12);
  }

  /* the Kinzhal's panel (09c-kinzhal), in the place where others have a camera, or right under the picture when there is one. Before the launch: what it is aimed at, how far, how long it will take and what is missing; in the air: phase, speed, height, distance and
     time to go, what its sensors say, and its path from the side with the missile on it; for a few seconds after the end, how close it came */
  function kinz(p) {
    const Z = G.KINZ, w = Z.held(p), m = Z.up(p), e = !m && Z.last && performance.now() - Z.last.t < 7000 ? Z.last : null; if (!w && !m && !e) return;
    const q = box(), k = I.k, wd = 138 * k, ht = (m ? 126 : 86) * k, x = q.x1 - 2 * q.q - 8 * k - wd, y = G.pipKind ? G.pipBox.y + G.pipBox.h + 8 * k : q.y + Math.max(q.h, 84 * k) + 8 * k, c = LAWN, T = (s, u, v, sz = 11, al = 'left', mx = wd - 12 * k) => { X.font = '700 ' + sz * k + 'px ' + FONT; X.textAlign = al; X.fillStyle = c; X.fillText(s, u, v, mx); }, l = x + 6 * k, r = x + wd - 6 * k;
    X.fillStyle = p.west ? 'rgba(4,20,11,.66)' : 'rgba(28,14,3,.66)'; X.fillRect(x, y, wd, ht); X.lineWidth = 1.4; X.strokeStyle = c; X.strokeRect(x, y, wd, ht); let v = y + 14 * k; const row = (s, t, sz = 11) => { if (t) { T(t, r, v, sz, 'right', wd * .5); T(s, l, v, sz, 'left', wd * .5 - 8 * k); } else T(s, l, v, sz); v += 14 * k; };
    if (m) {
      row(m.tag || 'KINZHAL', m.hand && m.ph !== 4 ? TX('BY HAND', 'A MANO') : Z.PHASE[m.ph], 12); row('M ' + (m.mach || 0).toFixed(1), (m.pos.y / 1000).toFixed(1) + ' km'); const d = m.togo === undefined ? m.d0 : m.togo; row(m.what || TX('TARGET', 'BERSAGLIO')); row(TX('TO GO', 'MANCANO'), km(d) + (m.ph === 4 || m.hand ? '' : '  ' + Math.ceil(d / Math.max(m.t < Z.BURN ? 900 : 500, m.speed)) + ' s')); row(TX('FUEL', 'CARBURANTE'), Math.ceil(Z.fuel(m) * 100) + '%'); row(m.st.slice(-2).join('  '), '', 9.5);
      const gx = l, gy = y + ht - 7 * k, gw = wd - 12 * k, gh = 28 * k, tr = m.tr || [], sx = s => gx + U.clamp(s / (m.long || 1), 0, 1) * gw, top = Math.max(m.top, m.hi || 0, 1), sy = h => gy - U.clamp(h / top, 0, 1) * gh, px = sx(m.gone || 0), py = sy(m.pos.y);
      X.lineWidth = 1; X.beginPath(); X.moveTo(gx, gy); X.lineTo(gx + gw, gy); if (!m.hand) for (const s of [-1, 1]) { X.moveTo(gx + gw, gy); X.lineTo(gx + gw + s * 3 * k, gy - 5 * k); } X.stroke(); X.lineWidth = 1.6; X.beginPath(); X.lineJoin = 'round'; tr.forEach(([a, b], i) => X[i ? 'lineTo' : 'moveTo'](sx(a), sy(b))); X.lineTo(px, py); X.stroke(); X.beginPath(); X.arc(px, py, 2.6 * k, 0, 7); X.fill(); return;
    }
    if (e) { row(e.tag, TX('IMPACT', 'IMPATTO'), 12); if (e.what) row(e.what); row(e.hand ? TX('FLOWN BY HAND', 'GUIDATO A MANO') : e.got ? TX('SEEKER HIT', 'TESTATA A SEGNO') : TX('ERROR ', 'ERRORE ') + Math.round(e.miss) + ' m'); row('M ' + e.mach.toFixed(1)); return; }
    const why = Z.ready(p), g = p.gps, d = g ? Math.hypot(g.pos.x - p.pos.x, g.pos.z - p.pos.z) : 0; row('KINZHAL ' + w.n, Z.PATHS[Z.set.path].name, 12); row(Z.GUIDE[Z.set.guide].name); if (g) { row(Z.what(g)); row(km(d), '~' + Math.round(Z.time(d)) + ' s'); } else row(TX('TARGET: GPS/INS key', 'BERSAGLIO: tasto GPS/INS')); if (w.n <= 0) row(TX('EMPTY', 'FINITO'), '', 12); else if (!why) row(TX('READY', 'PRONTO'), '', 12); else if (why && performance.now() % 1000 < 650) row(why, '', 12);
  }

  /* the gunship's guns, in the small picture */
  function gunMarks() {
    const b = G.pipBox, x = b.x + b.w / 2, y = b.y + b.h / 2, r = 6 * I.k, u = b.x + b.w - 9 * S, v = b.y + 9 * S, n = 7 * S; path(() => { X.moveTo(b.x + 5, y); X.lineTo(x - r, y); X.moveTo(x + r, y); X.lineTo(b.x + b.w - 5, y); X.moveTo(x, b.y + 5); X.lineTo(x, y - r); X.moveTo(x, y + r); X.lineTo(x, b.y + b.h - 5); }, '#fff', 1.2);
    path(() => { X.moveTo(u - n, v); X.lineTo(u, v); X.lineTo(u, v + n); X.moveTo(u, v); X.lineTo(u - n * 1.4, v + n * 1.4); }, '#fff', 1.8); text('GUN', x, b.y + b.h - 5, '#fff', 10);
  }

  /* the television picture: cross-hairs, and a frame that closes when the bomb has what it needs */
  function tvMarks(p) {
    const b = G.pipBox, x = b.x + b.w / 2, y = b.y + b.h / 2, fly = G.pip && G.pip.k === 'tv', s = p.seek, ok = fly || s.state === 3, r = (ok ? 9 : 15) * I.k, c = '#fff';
    if (fly && (G.pip.end || G.pip.m.nosig)) { X.fillStyle = '#111'; X.fillRect(b.x + 2, b.y + 2, b.w - 4, b.h - 4); X.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 150; i++) X.fillRect(b.x + 3 + Math.random() * (b.w - 12), b.y + 3 + Math.random() * (b.h - 6), 2 + Math.random() * 5, 1.4); return; }
    path(() => { X.moveTo(b.x + 5, y); X.lineTo(x - r - 4, y); X.moveTo(x + r + 4, y); X.lineTo(b.x + b.w - 5, y); X.moveTo(x, b.y + 5); X.lineTo(x, y - r - 4); X.moveTo(x, y + r + 4); X.lineTo(x, b.y + b.h - 5); }, c, 1.2); if (!fly && (p.tvp || p.lz || !G.tvHas(p) && p.gt)) bracket(x, y, r, c, 1.8);
    if (G.podOn(p) || G.tvOn(p)) { const u = b.x + b.w - 9 * S, v = b.y + 9 * S, n = 7 * S; path(() => { X.moveTo(u - n, v); X.lineTo(u, v); X.lineTo(u, v + n); X.moveTo(u, v); X.lineTo(u - n * 1.4, v + n * 1.4); }, c, 1.8); }      // it can be opened
    if (!fly && !G.tvHas(p) && (p.lz || G.podOn(p))) { text('LASER', x, b.y + b.h - 5, p.lz ? FOE : c, 10); return; }
    text(fly ? (G.pip.m.tag || 'TV') + ' ' + (G.pip.m.target ? km(G.pip.m.pos.distanceTo(G.pip.m.target.pos)) : '')   : ok ? TX('RELEASE', 'SGANCIA') : p.tvp ? 'TV ' + km(p.tvp.pos.distanceTo(p.pos)) : 'TV', x, b.y + b.h - 5, c, 10);
  }

  /* ---------- health and fuel, in every view: one line at the top, between the two EJECT handles. Without a touch screen, the autopilot and the weapons too ---------- */
  function board(p) {
    const hp = Math.ceil(U.clamp(p.hp / p.T.hp, 0, 1) * 100), fu = Math.ceil(p.fuel * 100), ok = G.viewNow === 'tv' ? col.ink : HOME, low = n => n <= 20 ? FOE : n <= 50 ? STAR : ok; text('HEALTH ' + hp + '%', cx - 9 * S, I.t + 14 * S, low(hp), 13, 'right'); text('FUEL ' + fu + '%', cx + 9 * S, I.t + 14 * S, low(fu), 13, 'left'); if (touch) return;
    if (G.auto) text(p.T.tfr ? TX('TERRAIN FOLLOW', 'VOLO RADENTE') : TX('AUTOPILOT', 'AUTOPILOTA'), cx, h0 - 22, AMB, 13);
    let yy = h0 - I.b - 22; const rows = []; if (p.T.gun) rows.push([p.T.gun.name, p.ammo, p.gunSel, 1]); p.wpn.forEach((q, i) => rows.push([q.W.name, q.n, i === p.wi && !p.cannon, 1])); rows.push([TX('Weapons off', 'Armi off'), '', p.wi < 0]); if (p.T.flares) rows.push(['CM', 'F' + p.flares + ' C' + p.chaffs, false]); for (const q of rows.reverse()) { text((q[2] ? '▸ ' : '') + q[0] + '  ' + q[1], w0 - I.r - 20, yy, q[3] ? ARM : q[2] ? col.ink : col.dim, 14, 'right'); yy -= 21 * S; }
  }
  /* what is wrong with the aircraft, in a word each */
  /* what is broken, each with its colour: orange damaged (MID), red almost gone or gone (FOE). Below 30% of health the engine gives less thrust: damaged; MAYDAY: gone. The rest is not damage and stays green */
  const ills = p => {
    const l = [], g = p.dmg, h = p.T.heli; const ef = G.FAIL.engine(p); if (ef > 1) l.push(['ENGINE', FOE]); else if (ef) l.push(['ENGINE', MID]); else if (!p.eng || p.rpm < (h ? .9 : .5)) l.push([p.eng ? TX('RUNNING ', 'IN MOTO ') + Math.round(p.rpm * 100) + '%' : 'ENGINE OFF', LAWN]); else { if (!h && p.hp < p.T.hp * .3) l.push(['ENGINE', MID]); if (p.brk > .3 && !touch) l.push([p.ground ? TX('BRAKES', 'FRENI') : TX('AIRBRAKE', 'AEROFRENI'), LAWN]); }      // on the phone the BRK key says it
    for (const [k, t] of h ? [['el', TX('PITCH', 'BECC.')], ['ai', TX('ROLL', 'ROLLIO')], ['ru', TX('TAIL', 'CODA')]] : [['el', 'ELEV.'], ['ai', TX('AILER.', 'ALETT.')], ['ru', TX('RUDDER', 'TIMONE')]]) if (g[k]) l.push([t, g[k] > .6 ? FOE : MID]);
    if (p.mayday) { if (g.fire) l.push([TX('FIRE', 'FUOCO'), FOE]); if (g.hyd) l.push([TX('HYD', 'IDRAUL.'), g.hyd > .6 ? FOE : MID]); if (g.elec) l.push([TX('ELEC', 'ELETTR.'), g.elec > 1 ? FOE : MID]); if (g.leak) l.push([TX('FUEL LEAK', 'PERDITA'), g.leak > .004 ? FOE : MID]); if (g.gear) l.push([TX('GEAR', 'CARRELLO'), g.gear === 1 && p.gearK < .4 ? FOE : MID]); } return l;
  }, up = q => +q ? (q > 0 ? '+' : '') + q : String(q).replace('-', ''), climb = p => up(p.T.heli ? p.vel.y.toFixed(1) : Math.round(p.vel.y)), climbC = (p, c = LAWN) => { const v = +climb(p); return v > 0 ? WEST : v < 0 ? FOE : c; };      // climb rate: green going up, red going down, the colour of the display at zero. GND is always red
  /* ---------- the figures at the edges of the screen, in the views that look elsewhere than ahead (round the aircraft, bombsight, gun, laser, television) ---------- */
  function tapes(p) {
    const x = side(), l = cx - x, alt = p.agl, y = rowY(), r = altX(), t = I.box(thrEl), tx = t.x + 2, bad = ills(p); text(String(Math.round(p.speed * 3.6)), tx, t.y - 22 * S, col.ink, 20, 'left'); text(p.T.heli || p.mach < .9 ? 'km/h' : 'km/h  M ' + p.mach.toFixed(2), tx, t.y - 6 * S, col.dim, 13, 'left');
    bad.forEach(([q, c], i) => text(q, l, y + (i ? 38 + (i - 1) * 16 : -24) * S, c, 13, 'left'));
    text(String(Math.round(Math.max(0, p.pos.y))), r, y, col.ink, 20, 'right'); text('m', r, y + 16 * S, col.dim, 13, 'right'); if (alt < G.GND) text('GND ' + Math.round(alt), r, y + 36 * S, FOE, 13, 'right'); if (p.T.heli && !p.ground) text(climb(p) + ' m/s', r, y + 55 * S, climbC(p, col.dim), 13, 'right'); else if (Math.abs(p.gload) > 2.4) text(p.gload.toFixed(1) + ' g', r, y + 55 * S, col.ink, 13, 'right');
  }
  /* ---------- the pieces of the two displays. u: pixels for one unit; z: the size of the figures ---------- */
  const lines = (x, y, u, l, lw) => path(() => { for (let i = 0; i < l.length; i += 4) { X.moveTo(x + l[i] * u, y + l[i + 1] * u); X.lineTo(x + l[i + 2] * u, y + l[i + 3] * u); } }, LAWN, lw);
  const write = (t, x, y, z, al = 'center', c = LAWN) => { X.font = '700 ' + z.toFixed(1) + 'px ' + FONT; X.textAlign = al; X.fillStyle = c; X.fillText(t, x, y + z * .36); };      // y: the middle of the figures
  /* the gun cross, which is where the nose points */
  const plus = (x, y, c = LAWN) => { const a = GL ? Math.max(2, 10 * GL.u) : 3 * S, b = GL ? Math.max(6, 36 * GL.u) : 9 * S; path(() => { for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { X.moveTo(x + i * a, y + j * a); X.lineTo(x + i * b, y + j * b); } }, c, GL ? 1.3 : 1.6); };
  /* the flight path marker: where the aircraft is really going */
  const marker = (p, cam, r, a, t, lw) => { if (p.speed < 15) return; proj(w.copy(cam.position).addScaledVector(p.vel, 1000 / p.speed), cam, A); if (!(A.z > 0)) return; path(() => { X.moveTo(A.x + r, A.y); X.arc(A.x, A.y, r, 0, U.TAU); X.moveTo(A.x - r, A.y); X.lineTo(A.x - a, A.y); X.moveTo(A.x + r, A.y); X.lineTo(A.x + a, A.y); X.moveTo(A.x, A.y - r); X.lineTo(A.x, A.y - t); }, LAWN, lw); };
  /* the pitch ladder: a rung every five degrees, each where that height over the horizon really is, whatever the aircraft and the eyes do; it stands on the way the aircraft is going. Below the horizon the rungs are dashed. m: a and b the ends of a rung from the middle, c its figures, h and i the ends of the horizon,
     foot how long is the tooth that points at the horizon and at which end; on(x, y): is there room for it there? */
  const L1 = {}, L2 = {}, hz = new V3(), hr = new V3(); let az = 0;
  function ladder(p, cam, u, z, lw, m) {
    if (p.speed < 15) az = p.heading; else if (Math.hypot(p.vel.x, p.vel.z) > p.speed * .08) az = Math.atan2(p.vel.x, -p.vel.z); const sa = Math.sin(az), ca = Math.cos(az), f = foc(cam); hr.set(ca, 0, sa);
    for (let q = -90; q <= 90; q += 5) {
      const c = Math.cos(q * D); hz.set(sa * c, Math.sin(q * D), -ca * c); proj(w.copy(cam.position).addScaledVector(hz, 1000), cam, L1); if (!(L1.z > 0) || !m.on(L1.x, L1.y)) continue; proj(w.addScaledVector(hr, 20), cam, L2); if (!(L2.z > 0)) continue;
      const g = q > 0 ? 1 : -1, i = q ? m.a : m.h, o = q ? m.b : m.i, n = String(Math.abs(q)); X.save(); X.translate(L1.x, L1.y); X.rotate(Math.atan2(L2.y - L1.y, L2.x - L1.x));
      for (const s of [-1, 1]) {
        if (m.hid && [i, o].some(k => hid(p, cam, w.copy(cam.position).addScaledVector(hz, 600).addScaledVector(hr, s * k * u / f * 600)))) continue;      // seen from outside it passes behind the aircraft
        if (q < 0) X.setLineDash([Math.max(2.5, 16 * u * m.k), Math.max(2, 10 * u * m.k)]); path(() => { X.moveTo(s * i * u, 0); X.lineTo(s * o * u, 0); }, LAWN, lw); X.setLineDash([]); const e = (m.out || !q ? o : i) * s * u, t = q ? m.foot * g : m.foot0; if (t) path(() => { X.moveTo(e, 0); X.lineTo(e, t * u); }, LAWN, lw); if (q) write(n, s * m.c * u, 0, z);
      }
      X.restore();
    }
  }
  /* ---------- on the glass of the cockpit, as on the F-16 ---------- */
  /* a scale that runs up and down behind its window: v in ticks, every fifth with its figure (name); s: the side its figures are on */
  const scale = (x, y, u, s, v, name, z, lw) => {
    const g = 20.7 * u, H = 165 * u, X0 = s < 0 ? x - 200 * u : x - 4 * u; X.save(); X.beginPath(); X.rect(X0, y - H, 204 * u, 2 * H); X.clip(); path(() => { for (let n = Math.max(0, Math.ceil(v - 8)); n <= v + 8; n++) { const q = y - (n - v) * g; X.moveTo(x, q); X.lineTo(x + s * (n % 5 ? 23 : 40) * u, q); } }, LAWN, lw);
    X.beginPath(); X.rect(X0, y - H, 204 * u, H - 29 * u); X.rect(X0, y + 29 * u, 204 * u, H - 29 * u); X.clip(); for (let n = Math.max(0, Math.ceil((v - 9) / 5) * 5); n <= v + 9; n += 5) write(name(n), x + s * 47 * u, y - (n - v) * g, z, s < 0 ? 'right' : 'left'); X.restore();
  };
  /* the window: a box with a point towards the scale (x2), and the figure in it */
  const tag = (x0, x1, x2, y, h, t, z, lw) => { path(() => { X.moveTo(x0, y - h); X.lineTo(x1, y - h); X.lineTo(x2, y); X.lineTo(x1, y + h); X.lineTo(x0, y + h); X.closePath(); }, LAWN, lw); write(t, (x0 + x1) / 2, y, z); };
  const LADDER = { a: 55, b: 153, c: 193, h: 54, i: 640, foot: 22, foot0: 0, k: 1 };
  const NOUP = [0, 0, 0];
  function glassData(p, cam) {      // up: on a windscreen cut short below (MiG-21 M) the boxes, the figures under them and the roll scale stand that much higher, so that they stay on the glass
    const [u1, u2, u3] = GL.up || NOUP; nose(p, cam); GL.bx = B.x; GL.by = B.y;
    const T = p.T, u = GL.u, x = GL.bx, y = GL.by, z = Math.max(6.4, 39 * u), lw = Math.max(1, 5.2 * u), all = full(p), alt = Math.max(0, p.pos.y), kmh = p.speed * 3.6, yt = y + (430 - u1) * u, at = (t, a, b, al, c) => write(t, x + a * u, y + b * u, z, al, c);
    if (all && !p.ground) { LADDER.on = (a, b) => Math.abs(a - x) < 420 * u && b > y - 262 * u && b < y + (590 - u2) * u; if (!flat(p)) ladder(p, cam, u, z, lw, LADDER); marker(p, cam, 23 * u, 56 * u, 40 * u, lw); }
    if (all) { scale(x - 373 * u, yt, u, -1, kmh / 10, n => String(n), z, lw); scale(x + 348 * u, yt, u, 1, alt / 100, n => (n / 10).toFixed(1).padStart(4, '0'), z, lw); }
    tag(x - 545 * u, x - 441 * u, x - 413 * u, yt, 27 * u, String(Math.round(kmh)), z, lw); tag(x + 568 * u, x + 421 * u, x + 393 * u, yt, 27 * u, String(Math.round(alt)).replace(/(\d)(?=\d{3}$)/, '$1,'), z, lw); at('C', -356, 407 - u1, 'left'); at(p.gload.toFixed(1), -343, 231 - u1); if (T.heli) at(climb(p), 393, 231 - u1, 'left', climbC(p));
    if (all) {
      if (!T.heli) at(p.mach.toFixed(2), -330, 690 - u2);
      const h = (U.wrap(p.heading) / D + 360) % 360, g = 13.85 * u, yh = y + (632 - u2) * u; path(() => { for (let a = Math.ceil((h - 10.6) / 5) * 5; a <= h + 10.6; a += 5) { const q = x + (a - h) * g; X.moveTo(q, yh + (a % 10 ? 12 : 0) * u); X.lineTo(q, yh + 25 * u); } }, LAWN, lw);
      X.save(); X.beginPath(); X.rect(x - 160 * u, yh + 20 * u, 108 * u, 56 * u); X.rect(x + 52 * u, yh + 20 * u, 108 * u, 56 * u); X.clip(); for (let a = Math.ceil((h - 13) / 10) * 10; a <= h + 13; a += 10) write(String((a / 10 + 36) % 36).padStart(2, '0'), x + (a - h) * g, yh + 48 * u, z); X.restore();
      path(() => X.rect(x - 48 * u, yh + 21 * u, 96 * u, 54 * u), LAWN, lw); at(String(Math.round(h) % 360).padStart(3, '0'), 0, 680 - u2);
    }
    if (p.agl < G.GND && (all || T.heli)) { at('R', 268, 662 - u2, 'center', FOE); path(() => X.rect(x + 297 * u, y + (635 - u2) * u, 180 * u, 54 * u), FOE, lw); at(String(Math.max(0, Math.round(p.agl))), 387, 662 - u2, 'center', FOE); }      // height over what is under the aircraft
    if (!flat(p)) { const yc = y + (480 - u3) * u, R = 322 * u, b = U.clamp(-p.bank, -45 * D, 45 * D), q = (a, r) => [x + Math.sin(a) * r, yc + Math.cos(a) * r]; path(() => { for (const a of [-45, -30, -20, -10, 0, 10, 20, 30, 45]) { X.moveTo(...q(a * D, R)); X.lineTo(...q(a * D, R + (a % 30 ? a % 45 ? 15 : 22 : 27) * u)); } }, LAWN, lw); path(() => { X.moveTo(...q(b, R + 30 * u)); X.lineTo(...q(b - .055, R + 62 * u)); X.lineTo(...q(b + .055, R + 62 * u)); X.closePath(); }, LAWN, lw); }
    ills(p).forEach(([t, c], i) => write(t, x - 545 * u, y + (-212 + i * 46) * u, z, 'left', c));
  }
  /* ---------- in the view from behind, as on the F/A-18 ---------- */
  const RUNGS = { a: 16, b: 46, c: 61, h: 17, i: 52, foot: 12, foot0: 19, out: true, hid: true, k: .5 };
  function airData(p, cam) {
    hang(p, cam); const T = p.T, { x, y, e, z, l: X0 } = N, lw = 1.3, all = full(p), at = (t, a, b, al, c) => write(t, x + a * e, y + b * e, z, al, c), fly = all && !p.ground;
    if (fly) { const y0 = I.t + 30 * S, y1 = h0 - I.b - 58 * I.k, lim = Math.tan(27 * D) * foc(cam); RUNGS.on = (a, b) => a > I.l + 80 * I.k && a < w0 - I.r - 120 * I.k && b > y0 && b < y1 && Math.hypot(a - B.x, b - B.y) < lim; nose(p, cam); if (B.z > 0 && !flat(p)) ladder(p, cam, e, z, lw, RUNGS); marker(p, cam, 6.5 * e, 19 * e, 14 * e, lw); }
    path(() => { X.rect(x - X0 * e, y + 61 * e, (X0 - 78) * e, 22 * e); X.rect(x + 72 * e, y + 61 * e, 66 * e, 22 * e); }, LAWN, lw); at(String(Math.round(p.speed * 3.6)), -(X0 + 78) / 2, 72); at(String(Math.round(Math.max(0, p.pos.y))), 105, 72);
    if ((all || T.heli) && !p.ground) at(climb(p), 136, 50, 'right', climbC(p));
    const g = ['G', p.gload.toFixed(1)], L = !fly ? p.ground ? [] : [g] : T.heli ? [g] : [['α', (Math.atan2(-p.vel.dot(p.u), p.vel.dot(p.f)) / D).toFixed(1)], ['M', p.mach.toFixed(2)], g]; let q = 104; for (const [n, t] of L) { at(n, 1 - X0, q, 'left'); at(t, -79, q, 'right'); q += 26; }
    q = 104; if (p.agl < G.GND) { at('GND ' + Math.max(0, Math.round(p.agl)), 138, q, 'right', FOE); q += 26; } for (const [t, c] of ills(p)) { write(t, x + 138 * e, y + q * e, z, 'right', c); q += 26; }
    if (!all) return; const h = (U.wrap(p.heading) / D + 360) % 360, s = 5.1 * e; X.save(); X.beginPath(); X.rect(x - 76 * e, y - 60 * e, 152 * e, 36 * e); X.clip();
    path(() => { for (let a = Math.ceil((h - 16) / 5) * 5; a <= h + 16; a += 5) { const v = x + (a - h) * s; X.moveTo(v, y - (a % 10 ? 30.5 : 34) * e); X.lineTo(v, y - 27 * e); } }, LAWN, lw); for (let a = Math.ceil((h - 20) / 10) * 10; a <= h + 20; a += 10) write(String((a + 360) % 360), x + (a - h) * s, y - 45 * e, z); X.restore();
    lines(x, y, e, [-4.5, -16, 0, -24, 0, -24, 4.5, -16], lw);
  }
  /* cities and bases of both sides: name and distance from anywhere, only while we look at them: theirs in amber, ours in pale green. Left out what home and ground are already writing */
  function places(p, cam) {
    const h = W.homeOf(p), save = charge(p); for (const b of [...W.cities, W.BASE.us, W.BASE.vp]) {
      if (b.dead) continue; const own = b.side === p.side, d = Math.hypot(b.x - p.pos.x, b.y - p.pos.y, b.z - p.pos.z); if (Math.hypot(b.x - h.x, b.z - h.z) < 500 || b.kind === 'città' && !G.locked(b) && (d < NEAR || !own && G.mode === 'battaglia' && G.war.goal === b)) continue;
      proj(w.set(b.x, b.y + 25, b.z), cam, A); if (!(A.z > 0 && A.x > pad(14) && A.x < w0 - pad(14) && A.y > roof(A.x) + 4 && A.y < h0 - pad(30)) || corner(A)) continue; const c = own ? HOME : TGT, a = haze(d, ABROAD, .36), x = U.clamp(A.x, pad(70), w0 - pad(70)), y = A.y, aim = !own && b === W.BASE.us && G.mode === 'battaglia' && G.open('vp');
      label(b.name + ' ' + km(d), x, y + 4 * S, c, aim ? 16 : 12, a); if (aim) { X.globalAlpha = a; star(x, y - 23 * S, 12 * S); X.globalAlpha = 1; } if (b === save || siege(p, b)) label(DEFEND, x, y - 11 * S, c, 12, a);      // aim: the base of who attacks, once the defenders may destroy it and win the war
    }
  }
  /* the way home, more insistent when there is a reason to go */
  function home(p, cam) {
    /* for the defenders, what they have to save: the battle's objective, and the city once the Americans may destroy it */
    const save = charge(p), c = p.side === 'vp' && save && save.kind !== 'città' ? save : null; if (c) { const d = Math.hypot(c.x - p.pos.x, c.y - p.pos.y, c.z - p.pos.z); if (d > NEAR) { proj(w.set(c.x, c.y + 40, c.z), cam, A); if (A.z > 0 && A.x > pad(40) && A.x < w0 - pad(40) && A.y > roof(A.x) + 4 && A.y < h0 - pad(30) && !corner(A)) { const a = haze(d, ABROAD, .36); X.globalAlpha = a; path(() => { X.rect(A.x - 5, A.y - 5, 10, 10); }, HOME, 1.8); X.globalAlpha = 1; label(c.name + ' ' + km(d), A.x, A.y - 11 * S, HOME, 12, a); label(DEFEND, A.x, A.y - 25 * S, HOME, 12, a); } } }
    const b = W.homeOf(p), d = Math.hypot(b.x - p.pos.x, b.z - p.pos.z), empty = p.wpn.length ? p.wpn.every(q => !q.n) : p.ammo <= 0, need = !p.ground && (p.mayday || p.hp < p.T.hp * .4 || empty || p.fuel < .2 || p.crew > 0); if (p.ground || (d < 900 && !need)) return; proj(w.set(b.x, b.y + 12, b.z), cam, A);
    if (A.z > 0 && A.x > pad(14) && A.x < w0 - pad(14) && A.y > roof(A.x) + 4 && A.y < h0 - pad(30)) { const a = Math.max(need ? .65 : 0, haze(d, ABROAD, .36)); X.globalAlpha = a; path(() => { X.moveTo(A.x - 9, A.y); X.lineTo(A.x + 9, A.y); X.moveTo(A.x, A.y - 6); X.lineTo(A.x, A.y + 6); }, HOME, 2.2); X.globalAlpha = 1; const x = U.clamp(A.x, pad(70), w0 - pad(70)), y = A.y; label(b.name + ' ' + km(d), x, y - 12 * S, HOME, 12, a); if (b === save) label(DEFEND, x, y - 26 * S, HOME, 12, a); }      // only while we look at it: no arrow
  }
  /* wheels down near home: the runway drawn on the glass, to come down on */
  const cn = [new V3(), new V3(), new V3(), new V3()], sc = [{}, {}, {}, {}];
  function strip(p, cam) {
    if (p.T.heli || p.ground || p.gearK < .5) return; const b = W.homeOf(p), d = Math.hypot(b.x - p.pos.x, b.z - p.pos.z); if (d > 9500) return;
    (b.ship ? [[-20, -160], [14, -160], [14, 156], [-20, 156]] : [[-37, -1560], [37, -1560], [37, 1560], [-37, 1560]]).forEach(([x, z], i) => proj(cn[i].set(b.x + x, b.y + .5, b.z + z), cam, sc[i])); X.lineWidth = 1.8; X.strokeStyle = GRN;
    X.beginPath(); for (let i = 0; i < 4; i++) { const m = sc[i], n = sc[(i + 1) % 4]; if (m.z > 4 && n.z > 4) { X.moveTo(m.x, m.y); X.lineTo(n.x, n.y); } } X.stroke();
  }
  /* how the war stands: the battles each side has won, and once what a side has at home may be destroyed (the American base, the city), how much of it still stands in place
     of that side's battles, which stay beside it, small. Each half in its side's colour. It comes up when a B-52, the city or the American base has just been hit, stays a few
     seconds after the last blow and goes away again; the half that changed blinks */
  function bars(p) {
    const team = s => s === G.side ? OWN : FOE, dn = G.gyro.live ? 18 * I.k : 0;      // our side blue, the other red, whichever we fly for; with the gyroscope on, its button stands above: everything goes down a little
    if (G.mode === 'aria' || G.inSea()) { const m = G.war, t = I.t + 34 * S + dn; text(G.sideName('us') + ' ' + m.us + '/' + m.n, cx - 7 * S, t, team('us'), 14, 'right'); text(G.sideName('vp') + ' ' + m.vp + '/' + m.n, cx + 7 * S, t, team('vp'), 14, 'left'); return; }
    if (G.mode !== 'battaglia') { if (G.mode === 'duello') text(TX('Wave ', 'Ondata ') + G.wave + TX('   Kills ', '   Abbattuti ') + G.stats.kills, cx, I.t + 34 * S, col.ink, 14); return; }
    const T = G.warShow; if (!(T > 0) || G.over) return; X.globalAlpha = Math.min(1, T / .45);
    const k = I.k, no = bare(p), l = I.l + (no && !p.T.rgear ? 64 : 196) * k, r = no ? w0 - I.r : box().x - 70 * k, y = I.t + 18 * S + dn, c0 = Math.min(cx - l, r - cx) - 6, m = c0 < 96 ? (l + r) / 2 : cx, bw = Math.min(c0 < 96 ? (r - l) / 2 - 6 : c0, 176 * S), WR = G.war, dark = performance.now() % 300 < 110;
    const half = (side, foe, left, what) => G.open(foe) ? [left, 0, what + ' ' + Math.ceil(left * 100) + '%', WR[side] + '/' + WR.n] : [WR[side] / WR.n, WR.n, G.sideName(side) + ' ' + WR[side] + '/' + WR.n];      // foe: who may destroy what this side has at home
    const us = half('us', 'vp', G.baseLeft(), 'Base'), vp = half('vp', 'us', W.nextCity().left, W.nextCity().name);
    /* each half: a thin line as long as it can get, and over it a block for every battle won, or one that shortens as the thing is destroyed */
    for (const [[f, n, t, won], d, hit, c] of [[us, -1, G.warC, team('us')], [vp, 1, G.warB, team('vp')]]) { const x = d < 0 ? m - 4 - bw : m + 4, N = Math.max(1, n), e = bw / N; X.fillStyle = c; X.fillRect(x, y + 8, bw, 1.2); if (!(hit > 0 && dark)) for (let i = 0; i < N; i++) { const u = U.clamp(f * N - i, 0, 1) * e - (i < N - 1 ? 1.6 : 0); if (u > 0) X.fillRect(d < 0 ? x + bw - i * e - u : x + i * e, y, u, 7); } text(t, d < 0 ? m - 6 : m + 6, y + 25 * S, c, 13, d < 0 ? 'right' : 'left'); if (won) text(won, m + d * (12 + X.measureText(t).width), y + 25 * S, c, 10, d < 0 ? 'right' : 'left'); }
    X.globalAlpha = 1;
  }
  /* ---------- the radar scope, as in the back of a Phantom: bearing across, range upwards, a line of light going from side to side. Every contact,
     friend or enemy, is the same short green dash, painted when the line goes over it and fading until the next pass. Tap it to switch it on or off ---------- */
  let sw = 0, beamAt = 0; const marks = new Map(), shots = new Map(), panel = (x, y, wd, ht, r) => { X.beginPath(); X.moveTo(x + r, y); X.arcTo(x + wd, y, x + wd, y + ht, r); X.arcTo(x + wd, y + ht, x, y + ht, r); X.arcTo(x, y + ht, x, y, r); X.arcTo(x, y, x + wd, y, r); X.closePath(); };
  const where = (p, e) => G.scopeAt(p, e);
  let whose = null; const sweep = (p, dt) => {
    if (whose !== p) { whose = p; marks.clear(); shots.clear(); } if (!p.scope || !p.rpow) { marks.clear(); shots.clear(); return; } const now = G.env.uTime.value, held = p.lock && p.rmode !== 'tws' && G.contacts.has(p.lock), was = beamAt;
    if (p.irst) { marks.clear(); shots.clear(); beamAt = 0; for (const e of G.contacts) { const [az, r] = where(p, e); marks.set(e, { az, r, t: now }); } return; }      // it stares, nothing sweeps
    /* the line leans with the aircraft and sweeps across itself: how far along its way a contact lies, -1 to 1 */
    const q = box(), pad = q.W * .12, H1 = (q.h - pad) / (q.W - pad), c = Math.cos(p.bank), s = -Math.sin(p.bank), along = (az, r) => (az * c + H1 * (1 - 2 * r) * s) / (Math.abs(c) + H1 * Math.abs(s));
    if (held) { const [az, r] = where(p, p.lock); beamAt += (along(az, r) - beamAt) * Math.min(1, dt * 9); marks.set(p.lock, { az, r, t: now }); } else if (p.rmode === 'tws') { beamAt = G.tw.at / G.radarOf(p).half; marks.clear(); } else if (p.bore) { beamAt = 0; sw = .5; marks.clear(); }      // BORE: the line stands still in the middle, no contacts
    else { const g = G.gated(p) ? G.gateAt(p) : null, lo = g && g.az0 > -1 ? Math.max(-1, Math.min(along(g.az0, 0), along(g.az0, 1))) : -1, hi = (g && g.az1 < 1 ? Math.min(1, Math.max(along(g.az1, 0), along(g.az1, 1))) : 1) - lo; sw = (sw + dt * .85 * 2 / Math.max(.6, hi)) % 2; beamAt = (sw < 1 ? sw : 2 - sw) * hi + lo; if (g) for (const [e, m] of marks) if (!G.gateOk(g, m.az, m.r)) marks.delete(e);      // from one ^ to the other and back
      for (const e of [...G.contacts, ...G.foil]) { const [az, r] = where(p, e), k = along(az, r); if ((was - k) * (beamAt - k) <= 0) marks.set(e, { az, r, t: now }); } }
    for (const [e, m] of marks) if (now - m.t > 2.6 || !e.alive) marks.delete(e);
    /* our own radar missiles, with a target or without, are painted by the same line, when it goes over them, until the motor goes out; while it stands still (LOCK, BORE) only those it is on */
    const N = G.radarOf(p); for (const m of G.missiles) { if (m.owner !== p || m.W.kind !== 'radar' || m.out || m.t < 0 || m.pos.distanceTo(p.pos) > N.rng) continue; const [az, r] = where(p, m); if (Math.abs(az) >= 1) continue; const k = along(az, r); if ((was - k) * (beamAt - k) <= 0 || (held || p.bore) && Math.abs(k - beamAt) < .15) shots.set(m, { az, r, t: now }); }
    for (const [m, q] of shots) if (now - q.t > 2.6 || m.out || !G.missiles.includes(m)) shots.delete(m);
  };
  const RL = .16;      // the allowed-error circle of the LOCK, against the height of the scope
  let vp = false; const PH = a => `rgba(${vp ? '252,174,30' : '124,252,0'},${a})`, loc = new V3(), qi = new THREE.Quaternion();
  /* drawn on the glass and, larger, on the instrument panel; z is the size of its lettering */
  /* what a storm sends back to the radar: not its picture from above (that is the satellite map's) but rain, sand and snow as a radar hears them (G.meteo.echo). Grains that come and go, brighter where it is thick, weaker the more
     of it lies in front, and behind it scattered false returns. Each grain is painted when the line goes over it and fades until the next pass, like the contacts; while the line stands still (LOCK, BORE) they are renewed at the same pace.
     eK: what is really there, a few directions worked out at each frame; eV, eW: what has been painted and when */
  const EW = 104, EH = 78, eK = new Float32Array(EW * EH), eV = new Float32Array(EW * EH), eW = new Float32Array(EW * EH).fill(-9); let eC = null, eX, eI, eT = -9, eCol = 0, eB = 0, eP = null, eOn = false;
  const echo = (p, N) => {
    const now = G.env.uTime.value, dt = now - eT; if (dt === 0) return eOn; eT = now; if (!eC) { eC = document.createElement('canvas'); eC.width = EW; eC.height = EH; eX = eC.getContext('2d'); eI = eX.createImageData(EW, EH); } const dr = N.rng / EH, D = eI.data, all = dt < 0 || dt > .5 || eP !== p; eP = p; if (all) { eW.fill(-9); eB = beamAt; }
    for (let n = all ? EW : 8; n--;) { const i = eCol = (eCol + 1) % EW, a = p.heading + ((i + .5) / EW * 2 - 1) * N.half, sn = Math.sin(a), cs = Math.cos(a); let T = 1, met = false;
      for (let j = 0; j < EH; j++) { const r = (j + .5) * dr, k = G.meteo.echo(p.pos.x + sn * r, p.pos.z - cs * r); eK[j * EW + i] = k > .04 ? k * (.3 + .7 * T) : met && T < .72 ? -.1 * (1 - T) : 0; if (k > .04) { met = true; T *= Math.exp(-k * dr / 3800); } } }      // under zero: nothing there, but behind the storm something false may be heard
    const c = Math.cos(p.bank), s = -Math.sin(p.bank), q = box(), pad = q.W * .12, H1 = (q.h - pad) / (q.W - pad), den = Math.abs(c) + H1 * Math.abs(s), still = p.bore || p.lock && p.rmode !== 'tws', was = eB, pace = dt / 1.2, A4 = vp ? [252, 174, 30] : [124, 252, 0]; eB = beamAt; eOn = false; let last = 0;
    for (let j = 0; j < EH; j++) { const h = H1 * (1 - 2 * (j + .5) / EH) * s; for (let i = 0; i < EW; i++) { const n = j * EW + i, f = ((EH - 1 - j) * EW + i) * 4; let hit = all; if (!hit) if (still) hit = Math.random() < pace; else { const u = (((i + .5) / EW * 2 - 1) * c + h) / den; hit = (was - u) * (beamAt - u) <= 0; }
      if (hit) { const k = eK[n], g = Math.sqrt(-Math.log(1 - Math.random() * .98)); last = last * .35 + g * .65; eV[n] = k > 0 ? U.smooth(.1, .95, k * (.35 + .8 * last)) : Math.random() < -k ? .25 + Math.random() * .45 : 0; eW[n] = now; }
      const age = now - eW[n], v = eV[n] * (age > 3.2 ? 0 : 1 - .24 * age); if (v > .03) { eOn = true; D[f] = A4[0]; D[f + 1] = A4[1]; D[f + 2] = A4[2]; D[f + 3] = 205 * v; } else D[f + 3] = 0; } }
    if (eOn) eX.putImageData(eI, 0, 0); return eOn;
  };
  const scopeOn = H.scopeOn = (X, p, x, y, wd, ht, z) => {
    vp = !p.west; const N = G.radarOf(p), on = p.rpow && !p.dmg.elec && p.rpm > .3, mode = p.airR ? 'rws' : p.rmode, ir = p.irst, tws = mode === 'tws', now = G.env.uTime.value, px = wd * .06, X0 = x + px, Y1 = y + ht - px, w = wd - 2 * px, h = ht - 2 * px, at = az => X0 + w * (az + 1) / 2, up = r => Y1 - h * r, ln = z * .1, tx = (s, u, v, al = 'left', c = PH(.85)) => { X.font = '700 ' + z + 'px ' + FONT; X.textAlign = al; X.fillStyle = c; X.fillText(s, u, v); };
    X.lineCap = 'butt'; X.fillStyle = on ? vp ? '#1c0e03' : '#04150b' : '#0a0f0d'; X.fillRect(x, y, wd, ht);
    if (!on) { tx('RADAR', x + wd / 2, y + ht * .48, 'center', PH(.6)); { const q = p.dmg.elec ? TX('NO POWER', 'GUASTO') : p.rpow ? TX('STANDBY', 'IN ATTESA') : TX('OFF', 'SPENTO'); tx(q, x + wd / 2, y + ht * .48 + z * 1.3, 'center', p.rpow && !p.dmg.elec ? SCR.amb : SCR.red); } return; }
    X.beginPath(); for (let i = 1; i < N.div; i++) { X.moveTo(X0, up(i / N.div)); X.lineTo(X0 + w, up(i / N.div)); } for (const a of [-60, -30, 0, 30, 60]) { const u = a * D / N.half; if (Math.abs(u) < 1) { X.moveTo(at(u), y + px); X.lineTo(at(u), Y1); } } X.lineWidth = Math.max(.6, ln * .6); X.strokeStyle = PH(.17); X.stroke();
    if (ir) { X.beginPath(); X.moveTo(X0, up(.5)); X.lineTo(X0 + w, up(.5)); X.lineWidth = Math.max(.8, ln * .9); X.strokeStyle = PH(.4); X.stroke(); }      // IRST: upwards is height over the horizon, and this is the horizon
    { const dy = U.clamp(p.climb, -.6, .6) * h * .55, tilt = -p.bank; X.save(); X.beginPath(); X.rect(x, y, wd, ht); X.clip(); X.translate(X0 + w / 2, y + ht / 2 + dy); X.rotate(2 * tilt); X.beginPath(); for (const i of [-1, 1]) { X.moveTo(i * w * .14, 0); X.lineTo(i * w * .4, 0); } X.lineWidth = Math.max(.7, ln * .7); X.strokeStyle = PH(.34); X.stroke(); X.restore(); }      // artificial horizon: turns twice as far as the aircraft rolls; the sweep and the contacts lean as far as it does
    if (!ir && G.inClutter(p) && !p.ground) { for (let i = 0; i < 70; i++) { X.fillStyle = PH(.12 + Math.random() * .4); X.fillRect(X0 + Math.random() * w, Y1 - h * Math.random() ** 2.2, z * .25, ln); } }      // nothing but the ground coming back
    { const n = Math.round(110 * G.meteo.inside(p.pos)); for (let i = 0; i < n; i++) { X.fillStyle = PH(.12 + Math.random() * .5); X.fillRect(X0 + Math.random() * w, Y1 - h * Math.random(), z * (.15 + Math.random() * .5), ln); } }      // a storm: static
    /* a storm ahead (echo): from above its clouds less */
    if (!ir && !p.ground && echo(p, N)) { X.save(); X.beginPath(); X.rect(X0, y + px, w, h); X.clip(); X.imageSmoothingEnabled = true; X.globalAlpha *= p.pos.y < G.meteo.high() ? 1 : .45; X.drawImage(eC, X0, Y1 - h, w, h); X.restore(); }
    if (!ir) { const c = Math.abs(Math.cos(p.bank)), s = Math.abs(Math.sin(p.bank)), half = (w * c + h * s) / 2, L = Math.hypot(w, h), g = beamAt * half; X.save(); X.beginPath(); { const g = G.gated(p) && !p.lock ? G.gateAt(p) : null; X.rect(g ? at(g.az0) - ln : X0, y + px, g ? at(g.az1) - at(g.az0) + 2 * ln : w, h); } X.clip(); X.translate(X0 + w / 2, y + ht / 2); X.rotate(-p.bank); const dir = tws ? G.tw.dir : p.lock || p.bore ? 0 : sw < 1 ? 1 : -1; if (tws) { X.setLineDash([z * .25, z * .25]); X.beginPath(); for (const i of [-1, 1]) { const u = U.clamp((G.tw.mid + i * G.tw.sec) / N.half, -1, 1) * half; X.moveTo(u, -L / 2); X.lineTo(u, L / 2); } X.lineWidth = Math.max(.7, ln * .7); X.strokeStyle = PH(.4); X.stroke(); X.setLineDash([]); } for (let i = 0; i < 7; i++) { const u = g - dir * i * w * .014; if (Math.abs(u) > half + ln) continue; X.fillStyle = PH(i ? .22 - i * .03 : .7); X.fillRect(u - ln * .5, -L / 2, i ? w * .014 : ln, L); } X.restore(); }
    const L = p.lock; if (ir) for (const [e, m] of marks) {      // a warm spot, bigger the stronger it comes in; one held has its brackets
      const u = at(m.az), v = up(m.r), r = z * U.clamp(.16 + .12 * (G.irTracks.get(e) || 1), .2, .5), g = X.createRadialGradient(u, v, 0, u, v, r * 1.7); g.addColorStop(0, '#fff'); g.addColorStop(.35, PH(.95)); g.addColorStop(1, PH(0)); X.fillStyle = g; X.beginPath(); X.arc(u, v, r * 1.7, 0, 7); X.fill();
      if (e === L || (e === p.target && G.tgtLock)) { const q = z * .62; X.beginPath(); for (const i of [-1, 1]) for (const k of e === L ? [-1, 1] : [1]) { X.moveTo(u + i * q, v + k * q * .4); X.lineTo(u + i * q, v + k * q); X.lineTo(u + i * q * .4, v + k * q); } X.lineWidth = Math.max(.9, ln); X.strokeStyle = PH(e === L && p.lockT < G.ACQ && performance.now() % 240 < 110 ? .15 : .95); X.stroke(); }
    }
    /* TWS: a file each. Box an enemy, circle one of ours, a stick the way it is going, its number; dashed while the scan keeps missing it. Brackets on the one chosen, full when it is in LOCK */
    if (tws) for (const [e, k] of G.tracks) {
      const [az, r] = where(p, e), u = at(az), v = up(r), q = z * .34, old = k.t > 2.4; if (k.n < 2) { X.fillStyle = PH(Math.max(.15, 1 - k.t / 2.6)); X.fillRect(u - q, v - ln, q * 2, ln * 2); continue; }
      const an = Math.atan2(k.vel.x, -k.vel.z) - p.heading, l = z * U.clamp(k.vel.length() / 300, .3, 1.6), c = PH(e === L && p.lockT < G.ACQ && performance.now() % 240 < 110 ? .2 : old ? .5 : .95); X.beginPath(); if (e.side === p.foe) X.rect(u - q, v - q, 2 * q, 2 * q); else X.arc(u, v, q, 0, 7); X.lineWidth = Math.max(.9, ln * .9); X.strokeStyle = X.fillStyle = c; if (old) X.setLineDash([z * .18, z * .14]); X.stroke(); X.setLineDash([]); if (e === L) X.fill();
      X.beginPath(); X.moveTo(u + Math.sin(an) * q, v - Math.cos(an) * q); X.lineTo(u + Math.sin(an) * (q + l), v - Math.cos(an) * (q + l)); X.stroke(); X.font = '700 ' + Math.round(z * .72) + 'px ' + FONT; X.textAlign = 'left'; X.fillText(k.no, u + q * 1.9, v + q * 1.6);
      if (e === L || (e === p.target && G.tgtLock)) { X.beginPath(); for (const i of [-1, 1]) { X.moveTo(u + i * q * 1.3, v - q * 1.7); X.lineTo(u + i * q * 1.7, v - q * 1.7); X.lineTo(u + i * q * 1.7, v + q * 1.7); X.lineTo(u + i * q * 1.3, v + q * 1.7); } X.stroke(); }
    }
    if (!ir) for (const [e, m] of marks) { const u = at(m.az), v = up(m.r), q = z * .32; X.fillStyle = PH(Math.max(.12, 1 - (now - m.t) / 2.6).toFixed(2)); X.save(); X.translate(u, v); X.rotate(-p.bank); X.fillRect(-q, -ln * 1.1, q * 2, ln * 2.2); if (e === L || (e === p.target && G.tgtLock)) { X.fillStyle = PH(e === L && p.lockT < G.ACQ && performance.now() % 240 < 110 ? .15 : .95); for (const i of [-1, 1]) X.fillRect(i * q * 1.7 - ln / 2, -z * .55, ln, z * 1.1); } X.restore(); }
    /* our own missiles: a small white diamond, fading until the line comes back */
    /* one that goes for a target by itself (found on its own, or no longer in LOCK): a dashed line from it to the target */
    for (const [o, m] of shots) { const e = o.target; if (!o.W.active || !e || !e.T || e === L) continue; const q = marks.get(e), [az, r] = q ? [q.az, q.r] : where(p, e); X.save(); X.beginPath(); X.rect(X0, y + px, w, h); X.clip(); X.beginPath(); X.moveTo(at(m.az), up(m.r)); X.lineTo(at(az), up(r)); X.setLineDash([z * .3, z * .22]); X.lineWidth = Math.max(.9, ln * .9); X.strokeStyle = `rgba(255,255,255,${Math.max(.35, 1 - (now - m.t) / 2.6).toFixed(2)})`; X.stroke(); X.restore(); }
    for (const m of shots.values()) { const r = z * .34; X.save(); X.translate(at(m.az), up(m.r)); X.rotate(-p.bank); X.beginPath(); X.moveTo(0, -r); X.lineTo(r * .75, 0); X.lineTo(0, r); X.lineTo(-r * .75, 0); X.closePath(); X.fillStyle = `rgba(255,255,255,${Math.max(.12, 1 - (now - m.t) / 2.6).toFixed(2)})`; X.fill(); X.restore(); }
    if (L && p.lockT >= G.ACQ) {                         // held: the allowed-error circle, the dot to steer into it, launch limits up the side, closing speed
      const cxs = X0 + w / 2, cys = y + ht / 2, wp = p.weapon, sp = wp && wp.W.kind === 'radar'; loc.copy(L.pos).sub(p.pos); const d = loc.length(), vc = -(loc.x * (L.vel.x - p.vel.x) + loc.y * (L.vel.y - p.vel.y) + loc.z * (L.vel.z - p.vel.z)) / d; loc.divideScalar(d).applyQuaternion(qi.copy(p.q).conjugate()); const o = Math.acos(U.clamp(-loc.z, -1, 1)), good = o <= G.ASE, m = h * (good ? RL * o / G.ASE : RL + (.47 - RL) * Math.min(1, (o - G.ASE) / (N.half - G.ASE))), l = Math.hypot(loc.x, loc.y) || 1, u = loc.x / l * m, v = -loc.y / l * m;      // the edge of the scope is the edge of the search cone
      X.beginPath(); X.arc(cxs, cys, h * RL, 0, 7); X.lineWidth = ln * .9; X.strokeStyle = PH(good ? .95 : performance.now() % 300 < 150 ? .2 : .75); X.stroke(); X.beginPath(); X.arc(cxs + u, cys + v, z * .18, 0, 7); X.fillStyle = PH(1); X.fill(); if (sp) for (const r of [wp.W.min / N.rng, .96]) { X.fillStyle = PH(.9); X.fillRect(X0 + w - z * .7, up(r) - ln / 2, z * .7, ln); }
      if (!ir) tx((vc < 0 ? '-' : '+') + Math.round(Math.abs(vc) * (p.west ? 1.944 : 3.6)), x + wd - px * .6, y + ht - px * .7, 'right');
    }
    /* what is known of the one chosen: TWS its distance and height, from the file; IRST the distance only once it has been worked out */
    { const e = L || (G.tgtLock ? p.target : null), k = tws && e && G.tracks.get(e); if (k && k.n > 1) tx(km(k.pos.distanceTo(p.pos)) + ' H' + (k.pos.y / 1000).toFixed(1), x + px * .6, y + ht - px * .7); if (ir && L) { const d = G.irDist(p, L); tx(d ? '~' + km(d) : TX('NO RANGE', 'DIST. --'), x + px * .6, y + ht - px * .7); } }
    /* the cursor (TDC): two bars, brighter over a contact; it dims when it is not used */
    { const c = G.tdc; if (c.live) { const u = at(c.az), v = up(c.r), q = z * .5, hit = c.under; X.fillStyle = PH(hit ? 1 : c.t < 15 ? .85 : .4); for (const i of [-1, 1]) X.fillRect(u + i * q - ln * .8, v - q, ln * 1.6, 2 * q); } }
    tx(ir ? TX('PASSIVE', 'PASSIVO') : String(N.far), x + px * .6, y + z); if (G.sparrow(p) || p.airR) tx(ir ? 'IRST' : tws ? 'TWS' : p.lock ? 'LOCK' : p.bore ? 'BORE' : 'RWS', x + wd - px * .6, y + z, 'right');
  };
  function radar(p) {
    const q = box(), r = 5; X.save(); panel(q.x, q.y, q.W, q.h, r); X.clip(); X.globalAlpha = .9; scopeOn(X, p, q.x, q.y, q.W, q.h, Math.round(10 * S)); X.restore(); panel(q.x, q.y, q.W, q.h, r); X.lineWidth = 1.5; X.strokeStyle = PH(p.rpow ? .7 : .38); if (p.irst) X.setLineDash([4 * S, 3 * S]); X.stroke(); X.setLineDash([]);
    if (G.gated(p) && p.rpow && !p.dmg.elec) {       // the four arrows of the offset, 30 degrees wide at the point: two ^ under the scope, the ends of the scan; two < at its right, how far down and up the contacts are shown
      const k = I.k, g = G.gateAt(p), px = q.W * .06, d = 1.2 * k, c = 5.6 * k, a = c * Math.tan(Math.PI / 12), y1 = q.y + q.h + d, x1 = q.x + q.W + d; X.save(); X.lineCap = X.lineJoin = 'round'; X.beginPath(); for (const e of [g.az0, g.az1]) { const u = q.x + px + (q.W - 2 * px) * (e + 1) / 2; X.moveTo(u - a, y1 + c); X.lineTo(u, y1); X.lineTo(u + a, y1 + c); } for (const e of [g.r0, g.r1]) { const v = q.y + q.h - px - (q.h - 2 * px) * e; X.moveTo(x1 + c, v - a); X.lineTo(x1, v); X.lineTo(x1 + c, v + a); } X.lineWidth = 1.2 * k; X.strokeStyle = PH(G.subNow(p) === 'ofs' ? 1 : .7); X.stroke(); X.restore();
    }
  }
  /* ---------- the all-round set: no aircraft on it, only a line towards every radar, theirs or ours, each time it sweeps over us (rwrStep in 11-game), longer the closer it is, dashed if it stands
     on the ground, blinking and steady in its place when it is aiming. No bases on it ---------- */
  /* SPO-10 Sirena, the MiG-21's warning receiver: no picture, four lamps round the shape of the aircraft. One front or rear lamp is that quarter, two together are 12, 3, 6 or
     9 o'clock. It gives no distance. Slow blink: a radar searching (yellow far off, orange close) or holding us (red, with the steady tone). Fast red: a radar missile on its way.
     Heat seekers it cannot hear */
  const SPO = [[0, 1], [1], [1, 3], [3], [2, 3], [2], [0, 2], [0]];
  const spoL = H.spo = p => {      // its four lamps: 0 off, 1 a radar far away, 2 near, 3 LOCK, 4 missile
    const L = [0, 0, 0, 0], lamp = (an, v) => { for (const i of SPO[(Math.round(an / (Math.PI / 4)) % 8 + 8) % 8]) L[i] = Math.max(L[i], v); }, to = o => Math.atan2(o.x - p.pos.x, p.pos.z - o.z) - p.heading;
    for (const q of G.rwr) lamp(q.lock ? to(q.at.pos || q.at) : q.an, q.lock ? 3 : q.s > .5 ? 2 : 1);
    for (const m of G.missiles) if (m.target === p && !m.fooled && m.W.kind === 'radar') lamp(to(m.pos), 4); return L;
  };
  const spoLit = H.spoLit = v => { const ms = performance.now(); return v > 0 && (v === 4 ? ms % 180 < 90 : ms % 640 < 420) ? v === 1 ? '#ffe14a' : v === 2 ? '#ff9a1e' : '#ff3b26' : null; };
  const spoOn = (X, p, x, y, r) => {
    const L = spoL(p);
    X.beginPath(); X.arc(x, y, r, 0, 7); X.fillStyle = 'rgba(26,13,3,.82)'; X.fill(); X.lineWidth = r * .05; X.strokeStyle = PH(.7); X.stroke();
    X.beginPath(); [[0, -.62], [.07, -.3], [.44, .2], [.09, .2], [.09, .36], [.24, .52], [-.24, .52], [-.09, .36], [-.09, .2], [-.44, .2], [-.07, -.3]].forEach(([u, v], i) => X[i ? 'lineTo' : 'moveTo'](x + u * r, y + v * r)); X.closePath(); X.fillStyle = PH(.55); X.fill();
    L.forEach((v, i) => { const u = x + (i % 2 ? .58 : -.58) * r, w = y + (i > 1 ? .5 : -.5) * r, c = spoLit(v), on = !!c; X.beginPath(); X.arc(u, w, r * .19, 0, 7); X.fillStyle = on ? c : 'rgba(255,160,55,.1)'; X.fill(); X.lineWidth = r * .05; X.strokeStyle = on ? '#fff2d0' : PH(.4); X.stroke(); });
  };
  const warnOn = H.warnOn = (X, p, x, y, r) => {
    vp = !p.west; if (p.dmg.elec > 1) { X.beginPath(); X.arc(x, y, r, 0, 7); X.fillStyle = '#070a09'; X.fill(); return; } if (p.type === 'mig21') return spoOn(X, p, x, y, r); const h = p.heading, spot = o => { const dx = o.x - p.pos.x, dz = o.z - p.pos.z, an = Math.atan2(dx, -dz) - h; return [Math.sin(an), -Math.cos(an)]; }, ms = performance.now(); X.beginPath(); X.arc(x, y, r, 0, 7); X.fillStyle = vp ? 'rgba(26,13,3,.82)' : 'rgba(4,20,11,.82)'; X.fill(); X.lineWidth = r * .05; X.strokeStyle = PH(.7); X.stroke(); X.beginPath(); for (const q of [.33, .66]) { X.moveTo(x + r * q, y); X.arc(x, y, r * q, 0, 7); } X.lineWidth = Math.max(.7, r * .025); X.strokeStyle = PH(.25); X.stroke();
    for (const q of G.rwr) { if (q.lock && ms % 260 < 100) continue; const [ix, iy] = q.lock ? spot(q.at.pos || q.at) : [Math.sin(q.an), -Math.cos(q.an)], l = r * (.4 + .54 * U.clamp(q.s, 0, 1)); X.beginPath(); X.moveTo(x + ix * r * .16, y + iy * r * .16); X.lineTo(x + ix * l, y + iy * l); X.lineWidth = r * (q.lock ? .12 : .07); X.strokeStyle = PH(q.lock ? 1 : .85); if (q.sam) X.setLineDash([r * .12, r * .08]); X.stroke(); X.setLineDash([]); }
    for (const l of G.launches) if (l.to === p) { const [ix, iy] = spot(l), d = Math.min(1, Math.hypot(l.x - p.pos.x, l.z - p.pos.z) / 7400) * r * .84; X.beginPath(); X.arc(x + ix * d, y + iy * d, r * .16, 0, 7); X.lineWidth = r * .075; X.strokeStyle = LAWN; X.stroke(); }      // where a missile meant for us has left the ground
    if ((ms / 120 | 0) % 2) for (const m of G.missiles) if (m.target === p) { const [ix, iy] = spot(m.pos), l = Math.min(1, m.pos.distanceTo(p.pos) / 7400) * r * .9; X.beginPath(); X.arc(x + ix * l, y + iy * l, r * .09, 0, 7); X.fillStyle = '#fff'; X.fill(); }
    X.fillStyle = PH(.95); X.beginPath(); X.moveTo(x, y - r * .17); X.lineTo(x + r * .11, y + r * .14); X.lineTo(x - r * .11, y + r * .14); X.fill();
  };
  /* ---------- the ground radar: a red picture of the land ahead, painted again and again by a line that swings from side to side. The nose is at the bottom, slopes that face us shine,
     water and whatever hides behind a hill stay dark ---------- */
  const MW = 168, MH = 129, NB = 64, NG = 40, FAN = Math.PI / 4; let mapC = null, MX = null, mapB = 0, mapDir = 1, mapFor = null, mapR = 0;
  const mapRay = (p, i, N) => {
    const a0 = (i / NB * 2 - 1) * FAN, a1 = ((i + 1.25) / NB * 2 - 1) * FAN, h = p.heading + (a0 + a1) / 2, sx = Math.sin(h), cz = -Math.cos(h), dr = N.rng * 1.32 / NG, s0 = Math.sin(a0), c0 = Math.cos(a0), s1 = Math.sin(a1), c1 = Math.cos(a1), px = MH * 1.32 / NG; let y0 = W.ground(p.pos.x, p.pos.z), top = -9;
    for (let j = 0; j < NG; j++) {
      const r = (j + .5) * dr, x = p.pos.x + sx * r, z = p.pos.z + cz * r, y = W.ground(x, z), el = (y - p.pos.y) / r, hid = el < top - .002, sea = W.isWater(x, z); top = Math.max(top, el);
      let v = U.clamp(hid ? .02 : sea ? .05 : .26 + (y - y0) / dr * 2.6 + Math.random() * .2 - j / NG * .08, .02, 1); const st = G.meteo.through(p.pos, w.set(x, y, z)); if (st > .05) v = U.lerp(v, Math.random(), st * .85); y0 = y; MX.fillStyle = `rgb(${18 + 225 * v | 0},${6 + 70 * v * v | 0},${6 + 52 * v * v | 0})`;
      const q0 = j * px, q1 = (j + 1.3) * px; MX.beginPath(); MX.moveTo(MW / 2 + s0 * q0, MH - c0 * q0); MX.lineTo(MW / 2 + s0 * q1, MH - c0 * q1); MX.lineTo(MW / 2 + s1 * q1, MH - c1 * q1); MX.lineTo(MW / 2 + s1 * q0, MH - c1 * q0); MX.fill();
    }
  };
  const mapSweep = (p, dt) => {
    if (!mapC) { mapC = document.createElement('canvas'); mapC.width = MW; mapC.height = MH; MX = mapC.getContext('2d'); } const N = G.radarOf(p); if (mapFor !== p || mapR !== N.rng || !p.radar) { mapFor = p; mapR = N.rng; MX.fillStyle = '#050101'; MX.fillRect(0, 0, MW, MH); }
    if (!p.radar || p.rpm < .3 || p.ground) return; const was = mapB; mapB += mapDir * Math.min(dt, .05) * NB / 1.3; const lo = Math.min(was, mapB), hi = Math.max(was, mapB); for (let i = Math.floor(lo) + 1; i <= hi; i++) if (i >= 0 && i < NB) mapRay(p, i, N); if (mapB > NB) { mapB = NB; mapDir = -1; } else if (mapB < 0) { mapB = 0; mapDir = 1; }
  };
  /* drawn on the glass and on the instrument panel; ht is the full range, z the size of the lettering */
  const mapOn = H.mapOn = (X, p, x, y, wd, ht, z) => {
    const N = G.radarOf(p), on = p.radar && p.rpm > .3 && !p.ground, x0 = x + wd / 2, y1 = y + ht, k = ht / N.rng, tx = (s, u, v, al, c = '#ff8b78') => { X.font = '700 ' + z + 'px ' + FONT; X.textAlign = al; X.lineWidth = z * .28; X.strokeStyle = 'rgba(10,0,0,.8)'; X.strokeText(s, u, v); X.fillStyle = c; X.fillText(s, u, v); }; X.fillStyle = '#050101'; X.fillRect(x, y, wd, ht);
    if (!on) { tx('RADAR', x0, y + ht * .48, 'center', '#a5493d'); tx(p.radar ? TX('STANDBY', 'IN ATTESA') : TX('OFF', 'SPENTO'), x0, y + ht * .48 + z * 1.3, 'center', p.radar ? SCR.amb : SCR.red); return; }
    if (mapC) X.drawImage(mapC, x0 - ht * MW / MH / 2, y, ht * MW / MH, ht); X.save(); X.beginPath(); X.rect(x, y, wd, ht); X.clip(); X.lineCap = 'butt';
    { const an = (mapB / NB * 2 - 1) * FAN, l = ht * 1.5; for (const [w, c] of [[z * .55, 'rgba(255,40,24,.35)'], [z * .16, 'rgba(255,120,96,.95)']]) { X.beginPath(); X.moveTo(x0, y1); X.lineTo(x0 + Math.sin(an) * l, y1 - Math.cos(an) * l); X.lineWidth = w; X.strokeStyle = c; X.stroke(); } }
    const h = p.heading, sh = Math.sin(h), ch = Math.cos(h), at = q => { const dx = q.x - p.pos.x, dz = q.z - p.pos.z; return [x0 + (dx * ch + dz * sh) * k, y1 - (dx * sh - dz * ch) * k]; };
    for (const c of G.mapped) { if (!c.alive) continue; const [u, v] = at(c.pos), r = z * (c.gun ? .14 : .26); X.fillStyle = c.gun ? '#ff9c80' : '#ffe2d2'; X.fillRect(u - r, v - r, r * 2, r * 2); }
    const L = p.glock || p.gpick; if (L && L.alive) { const [u, v] = at(L.pos), r = z * .5; X.lineWidth = Math.max(.8, z * .09); X.strokeStyle = p.glock ? '#ff5b45' : 'rgba(255,91,69,.6)'; X.beginPath(); X.moveTo(x, v); X.lineTo(x + wd, v); X.moveTo(u, y); X.lineTo(u, y1); X.stroke(); if (p.glock && (p.glockT >= G.ACQ || performance.now() % 240 < 130)) { X.lineWidth = Math.max(1.2, z * .14); X.strokeStyle = SCR.grn; X.strokeRect(u - r, v - r, r * 2, r * 2); } }
    { const c = G.tdc; if (c.live) { const u = x0 + c.az * N.rng * G.MAPW * k, v = y1 - c.r * ht, q = z * .5; X.fillStyle = `rgba(255,255,255,${c.under ? 1 : c.t < 15 ? .85 : .45})`; for (const i of [-1, 1]) X.fillRect(u + i * q - z * .07, v - q, z * .14, 2 * q); } }      // the cursor
    X.restore(); tx(String(N.far), x + z * .4, y + z * 1.05, 'left'); if (p.T.scope) tx('GND', x + wd - z * .4, y + z * 1.05, 'right');
  };
  function mapGlass(p) { const q = box(), r = 5; X.save(); panel(q.x, q.y, q.W, q.h, r); X.clip(); X.globalAlpha = .92; mapOn(X, p, q.x, q.y, q.W, q.h, Math.round(10 * S)); X.restore(); panel(q.x, q.y, q.W, q.h, r); X.lineWidth = 1.5; X.strokeStyle = `rgba(255,120,96,${p.radar ? .7 : .38})`; X.stroke(); }
  /* the place picked or held on the ground radar, seen through the glass */
  function held(p, cam) {
    const L = p.glock || p.gpick; if (!L || !L.alive) return; if (onLock(p, L.pos)) return; const on = !!p.glock, c = L.gun ? FOE : TGT, d = L.pos.distanceTo(p.pos); proj(L.pos, cam, A); if (!(A.z > 0 && A.x > pad(10) && A.x < w0 - pad(10) && A.y > roof(A.x) && A.y < h0 - pad(10) && !corner(A))) return;
    if (!on || p.glockT >= G.ACQ || performance.now() % 240 < 130) { label(km(d), A.x, A.y + 4 * S, c, L.gun ? on ? 13 : 11 : on ? 16 : 13); if (on) text('LOCK', A.x, A.y + 20 * S, lockC(), 13); }
  }
  /* radar-assisted release, drawn like the F-111's sight. Upright green line: it stands where the locked target is seen (LOCK), or at the edge of the ring if that is further out; steer until it runs through the middle. Level green line, only with the
     autopilot on: how far the target still is, in time; it sinks towards the middle, a sixth of the ring above it at the moment of release (measured on the pictures of the real run: 0,37 0,27 0,17 0,08). The two triangles, alike, ride on the outer ring and lean with the upright line:
     one is the point of release, the other the aircraft, 1,5 degrees for every second still to go; off course they stay close to each other, on course they open out. When they meet the bombs have to go; afterwards the aircraft's is past the other.
     Low down the target slips under the aircraft, and out of the lock, a moment after the release: the sight goes on by itself (past) until 7 seconds after it, so that the crossing can be seen, and the upright line no longer jumps aside for the few metres by which the target is passed */
  let past = null;
  function raid(p, cam, view) {
    const f111 = p.type === 'f111'; if (f111 && p.wi < 0) return;      // weapons off: no sight
    let q = G.assist(p); const now = G.time; if (q && q.al >= 0) past = q.bomb && q.t < .3 && Math.abs(q.off) < 150 ? { q, p, at: now } : null; else { const o = past, L = p.glock, wp = p.weapon; if (!o || o.p !== p || now < o.at || L && L !== o.L || p.ground || !wp || wp.W.kind !== 'bomb' || o.q.t - (now - o.at) < -7) { past = null; q = null; } else q = { ...o.q, t: o.q.t - (now - o.at), auto: !!G.auto, bomb: true }; }
    if (!q && !f111) return; if (past && p.glock) past.L = p.glock; let x = cx, y = cy; if (view !== 'mirino') { proj(w.copy(p.pos).addScaledVector(p.f, 1400), cam, B); if (B.z < 0) return; x = B.x; y = B.y; }
    const dumb = q && q.bomb || !!p.weapon && (p.weapon.W.kind === 'bomb' || p.weapon.W.kind === 'nuke'), r = GL ? Math.min(46 * S, w0 * .3) : 46 * S, c = dumb ? BHOT : RED, ink = dumb ? bink() : col.ink; if (f111 || q.bomb) {
      path(() => { for (const k of [1, .58]) { X.moveTo(x + r * k, y); X.arc(x, y, r * k, 0, 7); } for (const a of [0, 90, 180, 270]) { const u = Math.sin(a * D), v = Math.cos(a * D); X.moveTo(x + u * r * .84, y + v * r * .84); X.lineTo(x + u * r * 1.2, y + v * r * 1.2); X.moveTo(x + u * r * .5, y + v * r * .5); X.lineTo(x + u * r * .66, y + v * r * .66); } for (const a of [-60, -30, 60]) { const u = Math.sin(a * D), v = Math.cos(a * D); X.moveTo(x + u * r, y + v * r); X.lineTo(x + u * r * 1.14, y + v * r * 1.14); }
        for (const s of [-1, 1]) { const e = x + s * r * 1.24; X.moveTo(e, y - r * .78); X.lineTo(e, y + r * .66); for (let i = 0; i < 9; i++) { const v = y + r * (-.7 + i * .16); X.moveTo(e, v); X.lineTo(e + s * r * (i % 4 ? .09 : .17), v); } } }, c, 1.5);
      path(() => { X.arc(x, y, r * .95, Math.PI * .68, Math.PI); }, c, 3.4); X.fillStyle = c; X.fillRect(x - 1.5, y - 1.5, 3, 3);
    }
    if (!q) return;
    const bar = q.bar = q.bar !== undefined ? q.bar : U.clamp(Math.tan(U.clamp(q.bomb && q.al < q.run ? Math.atan2(q.off, q.run) : q.err, -1.2, 1.2)) * (GL ? GL.f : cam.projectionMatrix.elements[0] * w0 / 2) / r, -.93, .93), LINE = dumb ? BLINE : GRN;
    path(() => { X.moveTo(x + bar * r, y - r); X.lineTo(x + bar * r, y + r * .95); }, LINE, 2.2); if (!q.bomb) return;
    if (q.auto) { const v = y - r * Math.min(.93, .17 * Math.sqrt(Math.max(0, 1 + q.t / 9))); path(() => { X.moveTo(x - r * .93, v); X.lineTo(x + r * .93, v); }, LINE, 2.2); }
    const at = .375 + .96 * bar, near = 1 - .85 * bar * bar, tri = (an, c) => { const s = Math.sin(an), k = Math.cos(an), a = r * 1.02, b = r * 1.2, t = r * .11; X.beginPath(); X.moveTo(x + s * a, y + k * a); X.lineTo(x + s * b + k * t, y + k * b - s * t); X.lineTo(x + s * b - k * t, y + k * b + s * t); X.closePath(); X.fillStyle = c; X.fill(); };
    tri(at, ink); tri(at + U.clamp(q.t * 1.5, -14, 50) * near * D, ink); if (q.t < .1 && q.t > -.9 && Math.abs(q.off) < 70) text(TX('RELEASE', 'SGANCIA'), x, y + r * 1.24 + 20 * S, c, 19);
  }
  function around(p) { if (p.dmg.elec > 1) return; const q = box(), r = q.q, x = q.x1 - r, y = q.y + q.h + 8 * I.k + r; warnOn(X, p, x, y, r); }
  /* with the gyroscope on, a very small red square right after the gyroscope's own button (#b-gyro in the css: 88 from the middle, 36 wide, 28 high): the dot is the stick the phone is holding (right with a roll to the right, down when pulling), never out of it */
  function gyroDot() { const k = I.k, a = 17 * k, x = w0 / 2 + 130 * k, y = I.t + 14 * k - a / 2, m = a / 2 - 2.6 * k; X.strokeStyle = X.fillStyle = FOE; X.lineWidth = Math.max(1, 1.2 * k); X.strokeRect(x, y, a, a); X.beginPath(); X.arc(x + a / 2 + U.clamp(G.gyro.x, -1, 1) * m, y + a / 2 + U.clamp(G.gyro.y, -1, 1) * m, 1.9 * k, 0, 7); X.fill(); }
  /* ---------- things that want attention ---------- */
  /* about to hit the ground: the words on the glass and the alarm (07-audio) go by this */
  G.pullUp = p => !p.ground && !G.saving && !p.T.heli && p.vel.y < -12 && p.agl / -p.vel.y < 3.6 && p.gearK < .4 && p.tko <= 0;
  /* the same with the aircraft nearly on its back (more than 100 degrees of bank); a helicopter upside down, low and sinking */
  G.bankAngle = p => p.T.heli ? !p.ground && !G.saving && p.u.y < -.2 && p.agl < 110 && p.vel.y < 0 : G.pullUp(p) && Math.abs(p.bank) > 1.75;
  G.GND = 500;      // metres above the ground: from here down GND is shown, and the voice says it (07-audio)
  let wt = 0;
  function warnings(p, cam, dt) {
    wt += dt; const on = wt % .4 < .26; const wy = GL ? GL.by + (p.ground ? 400 : 340) * GL.u : h0 * .72, low = GL ? GL.by + 500 * GL.u : h0 * .77, lo2 = GL ? GL.by + 585 * GL.u : low + 26 * S;      // MISSILE and PULL UP stand low: under the aircraft from outside, at the foot of the glass in the cockpit, between the two scales
    if (p.threat) { const m = G.missiles.filter(q => q.target === p).sort((a, b) => a.pos.distanceTo(p.pos) - b.pos.distanceTo(p.pos))[0]; if (m) { if (on) text('MISSILE ' + km(p.threat), cx, low, FOE, GL ? 13 : 18); } }
    if (!p.ground && G.saving) text(TX('RECOVERY', 'RECUPERO'), cx, wy, AMB, 18); else if (!p.ground && p.T.heli) { if (p.top) { if (on) text('MAX ALTITUDE', cx, wy, FOE, 22); } else if (G.bankAngle(p)) { if (on) text('BANK ANGLE', cx, wy, FOE, 22); } else if (p.u.y < -.2) text(TX('Inverted: losing altitude', 'Capovolto: perdi quota'), cx, wy, AMB, 14); else if (!p.eng) text(p.fuel > 0 ? TX('Engine off: autorotation', 'Motore spento: autorotazione') : TX('Out of fuel: autorotation', 'Senza carburante: autorotazione'), cx, wy, RED, 14); else if (p.rpm > .9 && p.vel.y < -7 && p.agl < 45 && on) text(TX('EASY', 'PIANO'), cx, wy, RED, 18); } else if (!p.ground) { if (G.pullUp(p)) { if (on) text(G.bankAngle(p) ? 'BANK ANGLE' : 'PULL UP', cx, lo2, FOE, GL ? 16 : 22); } else if (!p.eng) text(p.fuel > 0 ? TX('Raise the throttle to restart', 'Alza la manetta per riaccendere') : TX('Out of fuel: glide to base or EJECT', 'Senza carburante: plana verso la base o EJECT'), cx, wy, AMB, 14); else if (p.top) { if (on) text('MAX ALTITUDE', cx, lo2, FOE, GL ? 16 : 22); } else if (p.stalling && on) text('STALL', cx, lo2, FOE, GL ? 16 : 22); }
    if (p.ground) { const y1 = wy, T = p.T; if (p.arrest) text(p.arrest === 'via' ? 'AIRBORNE' : p.arrest === 'filo' ? TX('Caught wire ' + p.cable, 'Cavo ' + p.cable + ' preso') : p.arrest === 'corsa' ? (!p.hookM ? TX('No hook: full throttle', 'Senza gancio: manetta al massimo') : p.pos.z < W.carrier.z + 30 ? TX('Missed the wires: full throttle', 'Cavi mancati: manetta al massimo') : '') : p.arrest === 'traino' ? (G.inp.thr < .8 ? TX('Taxiing you to the catapult', 'Ti portano alla catapulta') : TX('Lower the throttle to return to the catapult', 'Abbassa la manetta per tornare alla catapulta')) : !p.eng ? TX('Raise the throttle to start the engines', 'Alza la manetta per avviare i motori') : p.catT > 0 ? 'LAUNCH IN ' + Math.ceil(3 - p.catT) : T.ab ? TX('Light the afterburners to launch', 'Accendi i postbruciatori: parte la catapulta') : TX('Full throttle to launch', 'Manetta al massimo: parte la catapulta'), cx, y1, p.arrest === 'via' ? GRN : col.ink, p.arrest === 'via' ? 18 : 14); else if (T.heli) text(!p.eng ? TX('Half throttle to start the rotor', 'Manetta a metà per avviare il rotore') : p.rpm < .9 ? TX('Rotor spinning up: ', 'Il rotore prende giri: ') + Math.round(p.rpm * 100) + '%' : TX('Move the throttle toward UP to lift off', 'Manetta verso SALI per staccarti'), cx, y1, col.ink, 14); else if (!p.eng) text(TX('Raise the throttle to start the engines', 'Alza la manetta per avviare i motori'), cx, y1, col.ink, 14); else if (G.inp.thr < .85 && p.speed <= T.vStall * .93) text(TX('Full throttle to take off', 'Manetta al massimo per decollare'), cx, y1, col.ink, 14); }
  }
  /* ---------- out of the combat zone: the whole picture, HUD and keys included, is black and white (body.ooz in the css); only this warning is red, so it is not drawn on the HUD but stands over everything, the cockpit too ---------- */
  const zn = document.createElement('div'); zn.id = 'zone'; I.el.append(zn); let zk = '';
  H.zone = () => {
    const on = G.outT > 0 && G.state !== 'menu', k = on ? (performance.now() % 400 < 260 ? 'OUT OF COMBAT ZONE' : '\u00a0') + '|' + Math.max(0, Math.ceil(G.STRAY - G.outT)) : ''; if (k === zk) return; zk = k; document.body.classList.toggle('ooz', on); zn.textContent = ''; if (on) for (const [i, t] of k.split('|').entries()) { const e = document.createElement(i ? 'b' : 'span'); e.textContent = t; zn.append(e); }
  };
  /* ---------- blackout and redout (G.strain, 11-game: 0 to 1 black, 0 to -1 red). Nothing fades: the dark simply closes in from the edges over the whole screen, HUD and keys included
     (they go on working under it), down to a small oval, wider than it is high, in the middle ---------- */
  const veil = document.createElement('div'); veil.id = 'veil'; I.el.append(veil); let vk = 0;
  H.veil = () => {
    const s = G.state === 'menu' ? 0 : Math.round(G.strain * 300) / 300; if (s === vk) return; vk = s; const b = Math.abs(s); veil.style.display = b > 0 ? 'block' : 'none'; if (!b) return;
    const t = 1 - (1 - b) ** 1.6, R = Math.hypot(I.w, I.h) / 2, c = s > 0 ? '0,0,0' : '255,40,0', q = U.lerp(R * 1.6, I.h * .15, t); veil.style.background = `radial-gradient(ellipse ${(q * 1.35).toFixed(1)}px ${q.toFixed(1)}px at 50% 50%,rgba(${c},0) ${(U.lerp(R, I.h * .045, t) / q * 100).toFixed(1)}%,rgb(${c}) 100%)`;
  };
}
