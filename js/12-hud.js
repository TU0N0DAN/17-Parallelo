/* Head-up display on a 2D canvas: gun sight, seekers, radar scope, all-round radar warning, warnings, pitch ladder, bombsight. */
{
  const U = G.U, W = G.W, V3 = THREE.Vector3, D = U.D2R, H = G.hud = {}, v = new V3(), w = new V3();
  const FONT = '"B612 Mono", ui-monospace, Menlo, Consolas, monospace';
  const TH = { us: { ink: '#c9ffd9', dim: 'rgba(201,255,217,.7)', faint: 'rgba(201,255,217,.38)' }, vp: { ink: '#fff0b8', dim: 'rgba(255,240,184,.75)', faint: 'rgba(255,240,184,.4)' } };
  const RED = '#ff5b45', BLUE = '#8fd0ff', AMB = '#ffbe3d', GRN = '#7dffa0', K = 'rgba(8,14,18,.62)';
  const thrEl = document.getElementById('thr-r');
  const I = G.stage, side = () => U.clamp(I.uw * .3, 158, 340);                    // how far the numbers stand from the centre line
  let C, X, w0 = 0, h0 = 0, dpr = 1, cx, cy, naut = false, S = 1, col, touch = false;

  const still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  H.init = c => { C = c; X = c.getContext('2d'); };
  H.size = (W0, H0, d) => { w0 = W0; h0 = H0; dpr = Math.min(2, d); C.width = W0 * dpr; C.height = H0 * dpr; };
  H.makeMap = () => { /* the painted map went with the old round radar */ };
  /* the instruments in the top right corner: radar scope above, for those who have one, all-round warning set below */
  const box = H.box = full => { const k = I.k, W = 112 * k, h = full || !G.player || G.player.T.scope || G.player.T.gscope ? 86 * k : -8 * k, q = 30 * k; return { W, h, q, x: w0 - I.r - W, x1: w0 - I.r, y: I.t, all: h + 8 * k + 2 * q }; };

  const text = (s, x, y, c = col.ink, sz = 14, al = 'center') => { X.font = '700 ' + Math.round(sz * S) + 'px ' + FONT; X.textAlign = al; X.lineWidth = 3.2; X.strokeStyle = K; X.strokeText(s, x, y); X.fillStyle = c; X.fillText(s, x, y); };
  /* labels keep out of each other's way: whatever comes first in a frame keeps its place, the rest give up theirs */
  let used = []; const take = (x, y, w, h) => { used.push([x, y, x + w, y + h]); }, free = (x, y, w, h) => !used.some(u => x < u[2] && x + w > u[0] && y < u[3] && y + h > u[1]);
  const label = (s, x, y, c, sz = 13, must = false) => { X.font = '700 ' + Math.round(sz * S) + 'px ' + FONT; const w = X.measureText(s).width + 8, h = sz * S * 1.1; if (!must && !free(x - w / 2, y - h, w, h + 2)) return false; take(x - w / 2, y - h, w, h + 2); text(s, x, y, c, sz); return true; };
  /* the altitude moves over beside the speed when the small second picture sits where it would be */
  const altX = () => { const b = G.pipBox, r = cx + side(); return G.pipKind && b.x < r + 4 && b.x + b.w > r - 92 * S && b.y + b.h > rowY() - 22 * S ? cx - side() - 14 * S : r; };
  const rowY = () => cy - (touch ? 46 : 14) * S;          // the numbers stand clear of the thumbs
  const bare = p => !!p.T.heli;                          // helicopters carry no radar
  /* how high up the picture a mark may stand: lower where buttons, levers and radar hang */
  const roof = x => I.t + (x < I.l + 196 * I.k || (!bare(G.player) && x > box().x - 68 * I.k) ? (G.player.T.nv && x < I.l + 138 * I.k ? 106 : 66) * I.k : G.warShow > 0 || G.player.mayday ? 42 : 10);
  const reserve = (p, cam) => {
    used = []; if (p.wi >= 0 || p.T.gun) { proj(p.T.heli && G.aimPt ? w.copy(G.aimPt) : w.copy(p.pos).addScaledVector(p.f, 1400), cam, B); if (B.z > 0) take(B.x - 22 * S, B.y - 22 * S, 44 * S, 44 * S); }      // nothing is written over the sight
    const x = side(), b = G.pipBox, k = I.k, q = box(), no = bare(p), ax = altX(); take(cx - x - 4, rowY() - 38 * S, 74 * S, 122 * S); take(ax - 92 * S, rowY() - 22 * S, 96 * S, 84 * S);
    if (!no) { take(q.x - 4, 0, w0, q.y + q.h + 4); take(q.x1 - 6 - 2 * q.q, 0, w0, q.y + q.all + 4); take(q.x - 66 * k, 0, 66 * k, I.t + 64 * k); }
    take(0, 0, I.l + (no ? 130 : 194) * k, I.t + 64 * k); take(0, 0, I.l + 66 * k, h0); if (p.T.broad && G.viewNow === 'mirino') take(cx - 80 * S, cy + 26 * S, 160 * S, Math.min(h0 * .24, w0 * .2, x - 74 * S) + 16 * S); if (p.T.nv) take(0, 0, I.l + 136 * k, I.t + 104 * k); if (G.warShow > 0) take(cx - 200 * S, 0, 400 * S, I.t + 40 * S); if (G.viewNow === 'laser' || G.viewNow === 'tv') take(cx - 90 * S, cy - 80 * S, 180 * S, 180 * S);
    if (G.pipKind) take(b.x, b.y, b.w, b.h); if (G.lines) take(cx - 160 * k, I.t + 38 * k, 320 * k, G.logH || 0); if (touch) { const bx = w0 - I.r, by = h0 - I.b; take(bx - 390 * k, by - 38 * k, 390 * k + I.r, 38 * k + I.b); take(bx - 158 * k, by - 78 * k, 158 * k + I.r, 78 * k); if (!no) take(bx - 68 * k, by - (p.T.scope || p.T.gscope ? 212 : 172) * k, 68 * k + I.r, 140 * k); take(I.l + 72 * k, by - 144 * k, 146 * k, 144 * k + I.b); take(I.l + 232 * k, by - 50 * k, 146 * k, 50 * k + I.b); }
  };
  const path = (f, c = col.ink, lw = 1.6) => { X.beginPath(); f(); if (c !== col.faint) { X.strokeStyle = K; X.lineWidth = lw + 2; X.stroke(); } X.strokeStyle = c; X.lineWidth = lw; X.stroke(); };
  /* world point to screen; z>0 when in front */
  const proj = (p, cam, o) => { v.copy(p).applyMatrix4(cam.matrixWorldInverse); const z = -v.z; v.applyMatrix4(cam.projectionMatrix); o.x = (v.x * .5 + .5) * w0; o.y = (-v.y * .5 + .5) * h0; o.z = z; return o; };
  const A = {}, B = {}, km = d => naut && d > 180 ? (d / 1852).toFixed(1).replace('.', ',') + ' nm' : d < 1000 ? Math.round(d / 10) * 10 + ' m' : (d / 1000).toFixed(1).replace('.', ',') + ' km';
  const bracket = (x, y, r, c, lw = 1.8) => path(() => { for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { X.moveTo(x + i * r, y + j * r * .45); X.lineTo(x + i * r, y + j * r); X.lineTo(x + i * r * .45, y + j * r); } }, c, lw);
  const dia = (x, y, r, c, fill) => { X.beginPath(); X.moveTo(x, y - r); X.lineTo(x + r, y); X.lineTo(x, y + r); X.lineTo(x - r, y); X.closePath(); X.lineWidth = 3.6; X.strokeStyle = K; X.stroke(); if (fill) { X.fillStyle = c; X.fill(); } else { X.lineWidth = 1.7; X.strokeStyle = c; X.stroke(); } };
  /* arrow towards something out of view */
  const pointer = (p, cam, c, note) => { proj(p, cam, A); let dx = A.x - cx, dy = A.y - cy; if (A.z < 0) { dx = -dx; dy = -dy; if (Math.abs(dx) + Math.abs(dy) < 1) dy = 1; } const an = Math.atan2(dy, dx), rx = Math.min(w0 * .19, side() - 100 * S), ry = Math.min(h0 * .3, 240), x = cx + Math.cos(an) * rx, y = cy + Math.sin(an) * ry; X.save(); X.translate(x, y); X.rotate(an); X.beginPath(); X.moveTo(11 * S, 0); X.lineTo(-6 * S, -8 * S); X.lineTo(-2 * S, 0); X.lineTo(-6 * S, 8 * S); X.closePath(); X.fillStyle = c; X.strokeStyle = K; X.lineWidth = 3; X.stroke(); X.fill(); X.restore(); if (note) { X.font = '700 ' + Math.round(13 * S) + 'px ' + FONT; label(note, U.clamp(x - Math.cos(an) * (18 * S + X.measureText(note).width / 2), 46, w0 - 46), y - Math.sin(an) * 20 * S + 5, c, 13); } };
  const corner = o => { const q = box(); return !bare(G.player) && (o.x > q.x - 12 && o.y < q.y + q.h + 6 || o.x > q.x1 - 2 * q.q - 8 && o.y < q.y + q.all + 6); }, seen = o => o.z > 0 && o.x > -8 && o.x < w0 + 8 && o.y > -8 && o.y < h0 + 8 && !corner(o);

  H.draw = (cam, dt, isTouch) => {
    X.setTransform(dpr, 0, 0, dpr, 0, 0); X.clearRect(0, 0, w0, h0); const p = G.player; touch = isTouch; if (!p || G.state === 'menu') return;
    S = U.clamp(I.k * .9, .8, 1.3); col = TH[p.side]; naut = p.side === 'us'; cx = w0 / 2; cy = h0 * G.midY; X.lineJoin = 'round'; X.lineCap = 'round'; cam.updateMatrixWorld();
    const view = G.viewNow, live = p.alive && (G.state === 'play'); const fogK = W.inCloud(cam.position); if (fogK > .02 && view !== 'mirino') { const c = G.env.uFogCol.value; X.fillStyle = `rgba(${c.r * 255 | 0},${c.g * 255 | 0},${c.b * 255 | 0},${fogK * .86})`; X.fillRect(0, 0, w0, h0); }
    if (p.alive && view !== 'mirino' && view !== 'tv' && view !== 'laser') G.meteo.overlay(X, w0, h0, view === 'cabina' ? .6 : 1);
    if (live && view === 'mirino' && !p.T.broad) scope(p, cam); if (live && view === 'cabina') ladder(p, cam);
    if (live) { reserve(p, cam); others(p, cam); if (p.T.broad) gunsight(p, cam, view === 'mirino'); else if (view === 'laser') pod(p, cam); else if (view === 'tv') tvEye(p, cam); else if (view !== 'mirino') (p.T.heli ? eyes : sights)(p, cam); else aimText(p, h0); if (p.T.gscope) { held(p, cam); raid(p, cam, view); } ground(p, cam); flak(p, cam); gliders(p, cam); crews(p, cam); home(p, cam); strip(p, cam); tapes(p); warnings(p, cam, dt); }
    if (!p.alive && G.me && G.state === 'play') adrift(G.me, cam);
    if (G.zoomShow > 0) { X.globalAlpha = Math.min(1, G.zoomShow / .35); text('×' + G.zoom.toFixed(1).replace('.', ','), cx, cy - 36 * S, col.ink, 16); X.globalAlpha = 1; }
    bars(p); if (p.alive && !bare(p)) { sweep(p, dt); if (p.T.scope) radar(p); if (p.T.gscope) { mapSweep(p, dt); mapGlass(p); } around(p); }
    if (G.hurtFx > .02) { const g = X.createRadialGradient(cx, h0 / 2, Math.min(w0, h0) * .32, cx, h0 / 2, Math.hypot(w0, h0) * .56); g.addColorStop(0, 'rgba(200,20,10,0)'); g.addColorStop(1, 'rgba(200,20,10,' + G.hurtFx * .75 + ')'); X.fillStyle = g; X.fillRect(0, 0, w0, h0); }
    if (live && p.mayday) {                                // engine hit: the edges of the picture beat red
      const k = still ? .5 : .5 + .5 * Math.sin(performance.now() / 210), g = X.createRadialGradient(cx, h0 / 2, Math.min(w0, h0) * .42, cx, h0 / 2, Math.hypot(w0, h0) * .56); g.addColorStop(0, 'rgba(220,20,10,0)'); g.addColorStop(1, 'rgba(220,20,10,' + (.2 + .4 * k).toFixed(2) + ')'); X.fillStyle = g; X.fillRect(0, 0, w0, h0);
      if (!(G.warShow > 0) && G.mode !== 'duello' && (still || k > .25)) text('MAYDAY', cx, I.t + 24 * S, RED, 24);
    }
    if (G.flash > .01) { X.fillStyle = 'rgba(255,250,236,' + Math.min(1, G.flash * 1.15) + ')'; X.fillRect(0, 0, w0, h0); }
  };

  /* ---------- aircraft around you: a mark and the distance, for whatever one of the radars can see ---------- */
  function others(p, cam) {
    let done = false, b52 = null; if (p.side === 'us') for (const e of G.planes) if (e.type === G.vip() && e.alive && e !== p && e.flown && (!b52 || e.pos.distanceToSquared(p.pos) < b52.pos.distanceToSquared(p.pos))) b52 = e;      // our own B-52s are marked however far they are: somebody has to look after them
    for (const e of p.target ? [p.target].concat(G.planes) : G.planes) {
      if (!e.alive || e === p || (e === p.target && done)) continue; if (e === p.target) done = true; const d = e.pos.distanceTo(p.pos), foe = e.side !== p.side; if (foe ? (p.T.heli ? !G.senses(p, e) : d > G.TAG) : !e.flown && d > 7000) continue; proj(e.pos, cam, A); if (!seen(A)) continue; const r = U.clamp(e.T.span * 460 / Math.max(A.z, 60), 7, 60);
      if (e === p.target) { const q = Math.max(r, 13); const c = foe ? RED : BLUE; bracket(A.x, A.y, q, c, 2.1); const lk = p.seek.state === 3 && p.seek.target === e ? Math.max(27 * S, 16 + r) - q : 0, up = A.y - q - lk - 8; if (!label(km(d), A.x, up, c, 13) && !label(km(d), A.x, A.y + q + lk + 27 * S, c, 13)) label(km(d), A.x, up, c, 13, true); }
      else if (foe) { path(() => { X.moveTo(A.x - 5, A.y - r - 9); X.lineTo(A.x, A.y - r - 3); X.lineTo(A.x + 5, A.y - r - 9); }, RED, 2); label(km(d), A.x, A.y - r - 14, RED, 13); }
      else { path(() => { X.moveTo(A.x - 5, A.y - r - 9); X.lineTo(A.x, A.y - r - 3); X.lineTo(A.x + 5, A.y - r - 9); }, BLUE, 1.6); if (e === b52 && d > 1500) label(e.T.name + ' ' + km(d), A.x, A.y - r - 13, BLUE, 12); else if (d > 1500 || e.nick) label((e.nick ? e.nick + ' ' : '') + km(d), A.x, A.y - r - 13, BLUE, 12); }
    }
    { const e = G.warAt; if (G.warB > -2.9 && G.warShow > 0 && e && e.alive && e !== p && p.side === 'us') { proj(e.pos, cam, A); if (!(A.z > 0 && A.x > 14 && A.x < w0 - 14 && A.y > 14 && A.y < h0 - 14)) pointer(e.pos, cam, BLUE, e.T.name + ' ' + km(e.pos.distanceTo(p.pos))); } }      // one of them is being hit, out of view
    if (p.target && p.target.alive && (p.target.side === p.side || p.target.pos.distanceTo(p.pos) < G.TAG)) { proj(p.target.pos, cam, A); if (!(A.z > 0 && A.x > 14 && A.x < w0 - 14 && A.y > I.t * .6 + 20 && A.y < h0 - 20 && !corner(A))) pointer(p.target.pos, cam, p.target.side === p.side ? BLUE : RED, km(p.target.pos.distanceTo(p.pos))); }
  }
  /* batteries on the ground that are shooting at you */
  function flak(p, cam) {
    let n = 0; for (const g of W.guns) { if (!g.s.alive || g.side === p.side || g.t !== p || !G.groundFire) continue; const d = Math.hypot(g.x - p.pos.x, g.y - p.pos.y, g.z - p.pos.z); if (d > 6500 && g.kind !== 'sam') continue; proj(w.set(g.x, g.y + 14, g.z), cam, A); if (!seen(A) || A.y < roof(A.x) + 4 || (G.viewNow === 'cabina' && A.y > cy + h0 * .24) || ++n > 7) continue; X.beginPath(); X.moveTo(A.x, A.y - 7 * S); X.lineTo(A.x + 6 * S, A.y + 4 * S); X.lineTo(A.x - 6 * S, A.y + 4 * S); X.closePath(); X.lineWidth = 3; X.strokeStyle = K; X.stroke(); X.fillStyle = RED; X.fill(); if (d < 3200) label(km(d), A.x, A.y - 11 * S, RED, 12); }
  }
  /* our own guided bombs on their way down: where each one is, and how it is finding its way */
  function gliders(p, cam) { let i = 0; for (const m of G.missiles) { if (m.owner !== p || !(m.nav || m.W.laser || m.W.cam) || ++i > 4) continue; proj(m.pos, cam, A); if (!seen(A) || A.y < roof(A.x)) continue; const bad = m.nav ? m.nav.till : !m.target, c = bad ? AMB : GRN; dia(A.x, A.y, 4 * S, c, true); label(m.nav ? bad ? 'INS ±' + Math.round(m.nav.e.length()) + ' m' : 'GPS' : m.W.cam ? p.lz ? 'LASER' : 'CAMERA' : bad ? 'SENZA LASER' : 'LASER', A.x, A.y + 18 * S, c, 12); } }
  /* ---------- the map for the coordinates: the land around the aircraft, its nose at the top. The green area is what a bomb let go now would reach; it changes with height, speed and heading ---------- */
  const LW = 260, LH = 500, LM = 160; let land = null, LX = null, lrow = 0, lkey = '', GC = null, gx = null, gs = 0; const GV = { x: 0, y: 0, k: 1, h: 0, w: 0, H: 0 };
  const paintLand = () => { const key = W.gen.seed + ' ' + W.year; if (key !== lkey) { lkey = key; lrow = 0; if (!land) { land = document.createElement('canvas'); land.width = LW; land.height = LH; LX = land.getContext('2d'); } LX.fillStyle = '#22301f'; LX.fillRect(0, 0, LW, LH); } if (lrow >= LH) return; const im = LX.createImageData(LW, 25), D8 = im.data, dry = W.iraq;
    for (let j = 0; j < 25; j++) for (let i = 0; i < LW; i++) { const x = (i - LW / 2) * LM, z = W.MID + (lrow + j - LH / 2) * LM, y = W.ground(x, z), sea = W.isWater(x, z), l = U.clamp(1 + (y - W.ground(x - 90, z - 90)) * .012, .55, 1.5), q = (j * LW + i) * 4, c = sea ? [34, 74, 104] : dry ? [128, 108, 74] : [66, 92, 54], f = sea ? 1 : l * (.82 + Math.min(.35, y / 2600)); D8[q] = c[0] * f; D8[q + 1] = c[1] * f; D8[q + 2] = c[2] * f; D8[q + 3] = 255; } LX.putImageData(im, 0, lrow); lrow += 25; };
  H.gmap = (cv, dt) => {
    if (GC !== cv) { GC = cv; gx = cv.getContext('2d'); } const p = G.player, k = I.k, wd = Math.max(200, w0 - I.l - I.r - 412 * k), ht = Math.max(150, h0 - I.t - I.b - 62 * k), X = gx, d = Math.min(2, dpr); if (GV.w !== wd || GV.H !== ht || GV.d !== d) { GV.w = wd; GV.H = ht; GV.d = d; cv.width = wd * d; cv.height = ht * d; cv.style.left = I.l + 222 * k + 'px'; cv.style.top = I.t + 'px'; cv.style.width = wd + 'px'; cv.style.height = ht + 'px'; }
    paintLand(); const far = Math.max(3500, G.reach(p, 0)); gs = gs && Math.abs(gs / far - 1) < .6 ? U.damp(gs, far, 2, dt) : far; const s = GV.k = ht * .74 / gs, h = GV.h = p.heading, ox = GV.x = wd / 2, oy = GV.y = ht * .9, sh = Math.sin(h), ch = Math.cos(h), at = (x, z) => { const dx = x - p.pos.x, dz = z - p.pos.z; return [ox + (dx * ch + dz * sh) * s, oy + (-dx * sh + dz * ch) * s]; };
    X.setTransform(d, 0, 0, d, 0, 0); X.fillStyle = '#16211a'; X.fillRect(0, 0, wd, ht); X.save(); X.translate(ox, oy); X.rotate(-h); X.scale(s * LM, s * LM); X.translate(-p.pos.x / LM, -p.pos.z / LM); X.imageSmoothingEnabled = true; X.drawImage(land, -LW / 2, W.MID / LM - LH / 2); X.restore();
    const px = Math.max(1.6, 30 * s); X.fillStyle = 'rgba(20,20,18,.75)'; for (const o of W.city.parts) if (o.alive && !o.of) { const [u, v] = at(o.x, o.z); if (u > 0 && v > 0 && u < wd && v < ht) X.fillRect(u - px / 2, v - px / 2, px, px); }
    X.beginPath(); for (let i = -40; i <= 40; i++) { const a = i / 40 * 1.9, r = G.reach(p, a) * s; X[i > -40 ? 'lineTo' : 'moveTo'](ox + Math.sin(a) * r, oy - Math.cos(a) * r); } for (let i = 40; i >= -40; i--) { const a = i / 40 * 1.9, r = Math.min(G.reach0(p), G.reach(p, a) * .8) * s; X.lineTo(ox + Math.sin(a) * r, oy - Math.cos(a) * r); } X.closePath(); X.fillStyle = 'rgba(90,255,130,.2)'; X.fill(); X.lineWidth = 2; X.strokeStyle = '#7dffa0'; X.stroke();
    const z = 12 * S, tx = (t, u, v, c = '#fff', al = 'center') => { X.font = '700 ' + Math.round(z) + 'px ' + FONT; X.textAlign = al; X.lineWidth = 3.2; X.strokeStyle = 'rgba(6,10,8,.85)'; X.strokeText(t, u, v); X.fillStyle = c; X.fillText(t, u, v); };
    for (const o of W.objectives) { if (o.dead || o.side === p.side) continue; const [u, v] = at(o.x, o.z); if (u < 4 || v < 4 || u > wd - 4 || v > ht - 4) continue; X.beginPath(); X.moveTo(u, v - 6 * S); X.lineTo(u + 6 * S, v); X.lineTo(u, v + 6 * S); X.lineTo(u - 6 * S, v); X.closePath(); X.lineWidth = 3.4; X.strokeStyle = 'rgba(6,10,8,.85)'; X.stroke(); X.lineWidth = 1.8; X.strokeStyle = AMB; X.stroke(); if (v > z * 3.4 && v < ht - z * 3) tx(o.name, U.clamp(u, z * o.name.length * .32 + 4, wd - z * o.name.length * .32 - 4), v - 9 * S, AMB); }
    if (p.gps) { const [u, v] = at(p.gps.pos.x, p.gps.pos.z), r = 11 * S, c = G.inZone(p, p.gps.pos) ? '#fff' : RED; for (const [q, e] of [['rgba(6,10,8,.85)', 5], [c, 2.2]]) { X.beginPath(); X.moveTo(u + r, v); X.arc(u, v, r, 0, 7); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { X.moveTo(u + i * r * .5, v + j * r * .5); X.lineTo(u + i * r * 1.6, v + j * r * 1.6); } X.lineWidth = e; X.strokeStyle = q; X.stroke(); } }
    X.beginPath(); X.moveTo(ox, oy - 11 * S); X.lineTo(ox + 7 * S, oy + 7 * S); X.lineTo(ox, oy + 3 * S); X.lineTo(ox - 7 * S, oy + 7 * S); X.closePath(); X.lineWidth = 3; X.strokeStyle = 'rgba(6,10,8,.85)'; X.stroke(); X.fillStyle = col.ink; X.fill();
    X.fillStyle = 'rgba(6,12,9,.72)'; X.fillRect(0, 0, wd, z * 1.8); tx(p.weapon.W.short + ': tocca un punto nella zona verde', wd / 2, z * 1.25, '#fff'); X.fillStyle = 'rgba(6,12,9,.72)'; X.fillRect(0, ht - z * 1.7, wd, z * 1.7);
    const g = p.gps && p.gps.pos, lat = g && (W.iraq ? 33.3 : 21) - (g.z - W.city.z) / 111000, lon = g && (W.iraq ? 44.4 : 105.9) + (g.x - W.city.x) / 93000; tx(Math.round(p.pos.y) + ' m  ' + Math.round(p.speed * 3.6) + ' km/h  ' + km(far), 6, ht - z * .5, col.ink, 'left'); tx(g ? lat.toFixed(3) + 'N ' + lon.toFixed(3) + 'E' : 'nessuna coordinata', wd * .6, ht - z * .5, g ? GRN : AMB, 'center');
    X.lineWidth = 2; X.strokeStyle = col.ink; X.strokeRect(1, 1, wd - 2, ht - 2);
  };
  /* where a finger on that map points */
  H.gpick = (u, v) => { const p = G.player, a = (u - GV.x) / GV.k, b = (v - GV.y) / GV.k, sh = Math.sin(GV.h), ch = Math.cos(GV.h); return [p.pos.x + a * ch - b * sh, p.pos.z + a * sh + b * ch]; };
  /* our own men on the ground or under a canopy */
  function crews(p, cam) {
    const l = G.pilots.filter(q => q.side === p.side && (q.ph === 'terra' || q.ph === 'chute')).map(q => ({ q, d: q.pos.distanceTo(p.pos) })).sort((a, b) => a.d - b.d); let n = 0;
    for (const { q, d } of l) { if (d > (p.T.heli ? 30000 : 4000)) break; proj(w.copy(q.pos).setY(q.pos.y + 5), cam, A); const on = seen(A) && A.y > roof(A.x); if (on) { path(() => { X.moveTo(A.x - 8 * S, A.y - 4 * S); X.quadraticCurveTo(A.x, A.y - 17 * S, A.x + 8 * S, A.y - 4 * S); X.lineTo(A.x, A.y + 5 * S); X.closePath(); }, GRN, 2); label(km(d), A.x, A.y - 15 * S, GRN, 13); } else if (!n && p.T.heli && p.crew < p.T.seats) pointer(w, cam, GRN, 'Pilota ' + km(d)); if (++n >= (p.T.heli ? 4 : 2)) break; }
    if (G.pickup > 0) { ring(cx, cy + 74 * S, Math.min(1, G.pickup), 'Recupero', GRN); }
  }
  const ring = (x, y, q, t, c = col.ink) => { X.beginPath(); X.arc(x, y, 17, -1.57, -1.57 + U.TAU * q); X.lineWidth = 8; X.strokeStyle = K; X.stroke(); X.lineWidth = 5; X.strokeStyle = c; X.stroke(); text(t, x, y + 36 * S, c, 13); };
  /* the player on the end of a parachute */
  function adrift(P, cam) {
    const y = h0 - I.b - 62 * S, h = Math.max(0, Math.round(P.pos.y - W.ground(P.pos.x, P.pos.z) - 1)); let t = '', c = col.ink;
    if (P.ph === 'seat') t = 'Seggiolino espulso'; else if (P.ph === 'fall') t = 'Caduta libera, ' + h + ' m'; else if (P.ph === 'chute') t = 'Paracadute, ' + h + ' m'; else if (P.ph === 'bordo') { t = 'A bordo dell’elicottero'; c = GRN; }
    else { const H1 = G.planes.filter(q => q.alive && q.side === P.side && q.T.heli && q.ai && q.ai.P === P)[0]; if (H1) { const d = H1.pos.distanceTo(P.pos); t = 'Elicottero in arrivo: ' + km(d); c = GRN; proj(w.copy(H1.pos), cam, A); if (seen(A) && A.y > roof(A.x)) { path(() => { X.moveTo(A.x - 6, A.y - 22); X.lineTo(A.x, A.y - 15); X.lineTo(A.x + 6, A.y - 22); }, GRN, 2); } else pointer(w, cam, GRN); } else t = 'In attesa dei soccorsi'; }
    text(t, cx, y, c, 16);
  }
  /* ---------- objectives on the ground ---------- */
  function ground(p, cam) {
    const l = []; for (const o of W.objectives) { if (o.dead || o.side === p.side) continue; v.set(o.x, o.y, o.z); const d = v.distanceTo(p.pos); proj(w.set(o.x, o.y + 25, o.z), cam, A); l.push({ o, d, x: A.x, y: A.y, z: A.z }); }
    l.sort((a, b) => a.d - b.d); const bomb = p.weapon && (p.weapon.W.kind === 'bomb' || p.weapon.W.kind === 'nuke' || p.weapon.W.kind === 'shell' || p.weapon.W.tv || p.weapon.W.cam); let shown = 0; const strike = p.T.heli || p.T.broad || p.wpn.some(q => q.W.kind === 'bomb' || q.W.tv);
    G.nearObj = l[0] || null;
    for (const t of l) {
      if (t.z < 0 || t.x < 0 || t.x > w0 || t.y < roof(t.x) + 2 || t.y > (G.viewNow === 'cabina' ? cy + h0 * .24 : h0) || (t.d > 15000 && t.o !== W.city && !(G.recon && t.o.seen))) continue; const tc = G.recon && t.o.seen ? RED : AMB; if ((G.viewNow !== 'laser' && G.viewNow !== 'tv') || Math.abs(t.x - cx) > 60 * S || t.y < cy - 40 * S || t.y > cy + 104 * S) dia(t.x, t.y, 6.5 * S, tc, false); if (t.o.left < .98) { X.fillStyle = tc; X.fillRect(t.x - 14, t.y + 10, 28 * t.o.left, 3); }
      if (t.o === W.city || ((strike || t.d < 4500) && shown < (bomb ? 4 : 2))) { const tx = U.clamp(t.x, 60, w0 - 60); X.font = '700 ' + Math.round(13 * S) + 'px ' + FONT; const w = X.measureText(t.o.name).width + 8; for (const y of [t.y - 11 * S, t.y + 37 * S]) if (free(tx - w / 2, y - 29 * S, w, 31 * S)) { shown++; take(tx - w / 2, y - 29 * S, w, 31 * S); text(t.o.name, tx, y - 15 * S, tc, 13); text(km(t.d), tx, y, tc, 13); break; } }      // over the mark or, where that is taken, under it
    }
    /* with bombs ready and nothing worth them in sight, an arrow: to whatever is close by, otherwise to the city */
    const go = !bomb || !l[0] ? null : !p.T.big && l[0].d < 9000 ? l[0] : l.find(t => t.o === W.city) || l[0]; if (go && !(go.z > 0 && go.x > 10 && go.x < w0 - 10 && go.y > roof(go.x) + 4 && go.y < h0 - 10) && G.viewNow !== 'mirino') pointer(w.set(go.o.x, go.o.y, go.o.z), cam, AMB, km(go.d));
  }
  /* ---------- gun, seeker, radar lock, bomb mark ---------- */
  function sights(p, cam) {
    const T = p.T, wp = p.weapon, k = wp && wp.W, s = p.seek, f = h0 / 2 / Math.tan(cam.fov * D / 2); w.copy(p.pos).addScaledVector(p.f, 1400); proj(w, cam, B); const bx = B.x, by = B.y; if (B.z < 0) return;
    /* gun cross; on a bombing run the big sight takes its place (raid). The F-111 has that sight all the time instead of the cross, and with the weapons off nothing at all */
    const f111 = p.type === 'f111', run = T.gscope && G.assist(p); if (f111 && p.wi < 0 || past && past.p === p || run && run.bomb && run.al >= 0) { /* see raid */ } else if (T.gun) { const hot = p.target && p.target.alive ? G.lead(p, p.target, w) && w.distanceTo(p.pos) : 1e9, near = hot < 1500; let on = false;
      if (near) { proj(w, cam, A); if (A.z > 0) { const d = Math.hypot(A.x - bx, A.y - by); on = d < 15 && hot < 1000 && p.gunSel; path(() => { X.moveTo(A.x + 7 * S, A.y); X.arc(A.x, A.y, 7 * S, 0, 7); }, on ? RED : AMB, 2); X.fillStyle = on ? RED : AMB; X.fillRect(A.x - 1.5, A.y - 1.5, 3, 3); if (d < 130 && d > 8) { X.setLineDash([3, 4]); path(() => { X.moveTo(bx, by); X.lineTo(A.x, A.y); }, 'rgba(255,190,61,.6)', 1); X.setLineDash([]); } } }
      const c = G.hitMark > 0 ? RED : on ? RED : col.ink; if (!f111) path(() => { X.moveTo(bx + 13 * S, by); X.arc(bx, by, 13 * S, 0, 7); for (const [i, j] of [[1, 0], [-1, 0], [0, 1]]) { X.moveTo(bx + i * 13 * S, by + j * 13 * S); X.lineTo(bx + i * 21 * S, by + j * 21 * S); } }, c, 1.7); X.fillStyle = c; if (!f111) X.fillRect(bx - 1.2, by - 1.2, 2.4, 2.4); if (on) text('FUOCO', bx + 30 * S, by + 34 * S, RED, 14, 'left');
      if (G.hitMark > 0) path(() => { for (const [i, j] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { X.moveTo(bx + i * 6, by + j * 6); X.lineTo(bx + i * 12, by + j * 12); } }, '#fff', 2.2);
    } else path(() => { X.moveTo(bx - 16, by); X.lineTo(bx - 6, by); X.moveTo(bx + 6, by); X.lineTo(bx + 16, by); X.moveTo(bx, by - 10); X.lineTo(bx, by - 4); }, col.ink, 1.8);
    if (p.bore && p.radar && !p.ground && G.gaze) { proj(w.copy(cam.position).addScaledVector(G.gaze, 1000), cam, A); if (A.z > 0) { const r = Math.tan(G.BORE) * f; X.setLineDash([5 * S, 4 * S]); path(() => { X.moveTo(A.x + r, A.y); X.arc(A.x, A.y, r, 0, 7); }, p.lock ? GRN : col.dim, 1.5); X.setLineDash([]); } }      // where the radar is looking
    if (!k || p.ground) return;
    if (k.kind === 'ir' && wp.n > 0) {                   // the heat seeker: a ring of static that calms into a tight circle
      const R0 = Math.min(Math.tan(k.cone) * f, w0 * .43);
      if (s.state === 3 && s.target) { proj(s.target.pos, cam, A); const r = Math.max(27 * S, 16 + s.target.T.span * 460 / Math.max(A.z, 60)) + Math.sin(performance.now() / 60) * 1.5; path(() => { X.moveTo(A.x + r, A.y); X.arc(A.x, A.y, r, 0, 7); }, s.target.side === p.side ? BLUE : RED, 2.4); }
      else { const n = 46, am = s.state === 2 ? 7 : s.state === 1 ? 4 : 0; path(() => { for (let i = 0; i < n; i++) { const a = i / n * U.TAU, r = R0 + (am ? U.rand(-am, am) : 0); if (am && Math.random() < .2) continue; X.moveTo(bx + Math.cos(a) * r, by + Math.sin(a) * r); X.lineTo(bx + Math.cos(a + .07) * (r + (am ? U.rand(-am, am) : 0)), by + Math.sin(a + .07) * r); } }, s.state ? AMB : col.faint, s.state ? 1.8 : 1.1); }
    } else if (k.kind === 'radar' && wp.n > 0) {
      const t = s.target; if (s.state >= 2 && t && t.pos.distanceTo(p.pos) < G.TAG) { proj(t.pos, cam, A); const q = s.state === 3 ? 1 : U.clamp(s.t / (k.lock * (p.lockK || 1)), 0, 1), r = U.lerp(74, 19, q) * S, c = s.state === 3 ? t.side === p.side ? BLUE : RED : AMB; if (A.z > 0) { path(() => { X.moveTo(A.x, A.y - r); X.lineTo(A.x + r, A.y); X.lineTo(A.x, A.y + r); X.lineTo(A.x - r, A.y); X.closePath(); }, c, 2.1); } }
    } else if (k.cam) {                                  // the LGM: the laser lock, or the spot the turret has been left on
      const gl = !p.lz && G.gndLock(p), t = p.lz ? p.lz.pos : gl ? null : G.pod.held ? G.pod.at : null, c = p.lz ? RED : AMB, r = 13 * S; if (t && wp.n > 0) { proj(t, cam, A); if (seen(A) && A.y > roof(A.x)) { bracket(A.x, A.y, r, c, 2.1); label(km(t.distanceTo(p.pos)), A.x, A.y - r - 7 * S, c, 13, true); } else pointer(t, cam, c, km(t.distanceTo(p.pos))); }
    } else if (k.gps || k.laser) {                       // the coordinates that were given, or the spot of laser light
      const r = 13 * S, z = k.gps ? p.gps : s.target || (p.gt && p.gt.alive ? G.markOf(p.gt) : null), lit = k.gps || !!s.target, c = s.state === 3 ? RED : lit ? GRN : AMB; if (z && wp.n > 0) { proj(z.pos, cam, A); if (seen(A) && A.y > roof(A.x)) { bracket(A.x, A.y, s.state === 3 ? r : r * 1.4, c, 2.1); if (lit) path(() => { X.moveTo(A.x - 5 * S, A.y); X.lineTo(A.x + 5 * S, A.y); X.moveTo(A.x, A.y - 5 * S); X.lineTo(A.x, A.y + 5 * S); }, c, 1.8); label((k.gps ? s.state === 3 ? '' : 'FUORI PORTATA ' : '') + km(z.pos.distanceTo(p.pos)), A.x, A.y - r * 1.4 - 7 * S, c, 13, true); } else if (lit) pointer(z.pos, cam, c, km(z.pos.distanceTo(p.pos))); }
    } else if (k.tv && wp.n > 0) {                       // the television bomb: a frame on what its camera holds
      const r = 13 * S, t = p.tvp ? p.tvp.pos : null; if (t) { proj(t, cam, A); if (A.z > 0) { const c = s.state === 3 ? RED : AMB; bracket(A.x, A.y, s.state === 3 ? r : r * 1.5, c, 2.1); if (s.state === 3) dia(A.x, A.y, r * .4, RED, false); label(km(t.distanceTo(p.pos)), A.x, A.y - r * 1.5 - 7 * S, c, 13, true); } }
    } else if (k.kind === 'rocket' && wp.n > 0) { proj(G.rktPt, cam, A); if (A.z > 0 && A.y < h0 - 6) { path(() => { X.moveTo(A.x + 12 * S, A.y); X.arc(A.x, A.y, 12 * S, 0, 7); }, AMB, 2); X.fillStyle = AMB; X.fillRect(A.x - 1.5, A.y - 1.5, 3, 3); }
    } else if (G.sight.ok) { if (T.bay && p.bay < .95) label('Stiva in apertura', bx, by + 40 * S, AMB, 13, true); proj(G.sight.pos, cam, A); if (A.z > 0 && A.y < h0 - 6) { path(() => { X.moveTo(A.x - 14, A.y); X.lineTo(A.x + 14, A.y); X.moveTo(A.x, A.y - 14); X.lineTo(A.x, A.y + 14); X.moveTo(A.x + 9, A.y); X.arc(A.x, A.y, 9, 0, 7); }, AMB, 2); } }
  }
  /* ---------- the gunship's sight: a cross on the point the guns are laid on, the distance, how long before the piece is loaded again. In the other views only the frame on what they have found ---------- */
  function gunsight(p, cam, full) {
    const wp = p.weapon, g = p.gunSel, off = p.wi < 0, on = !!p.aimPt && !off, t = p.gt && p.gt.alive ? G.markOf(p.gt).pos : null, c = G.hitMark > 0 ? RED : on ? col.ink : AMB; let x = cx, y = cy;
    if (!full) { proj(w.copy(p.pos).addScaledVector(p.f, 1400), cam, B); if (B.z > 0) path(() => { X.moveTo(B.x - 16, B.y); X.lineTo(B.x - 6, B.y); X.moveTo(B.x + 6, B.y); X.lineTo(B.x + 16, B.y); X.moveTo(B.x, B.y - 10); X.lineTo(B.x, B.y - 4); }, col.ink, 1.8); if (p.ground) return; }
    if (t) { proj(t, cam, A); if (seen(A)) { bracket(A.x, A.y, 14 * S, on ? RED : AMB, 2.1); if (!full) label(km(t.distanceTo(p.pos)), A.x, A.y - 22 * S, on ? RED : AMB, 13, true); } }
    const wait = !g && !off && wp && wp.cd > 0 ? 1 - wp.cd * wp.W.rate : 1; if (!full) return;
    const a = 26 * S, e = Math.min(w0 * .2, side() - 74 * S), h = Math.min(h0 * .24, e); path(() => { X.moveTo(x - e, y); X.lineTo(x - a, y); X.moveTo(x + a, y); X.lineTo(x + e, y); X.moveTo(x, y - h); X.lineTo(x, y - a); X.moveTo(x, y + a); X.lineTo(x, y + h); for (let i = 1; i < 4; i++) { const d = a + (h - a) * i / 4; X.moveTo(x - 5 * S, y + d); X.lineTo(x + 5 * S, y + d); } }, c, 1.5); X.fillStyle = c; X.fillRect(x - 1.5, y - 1.5, 3, 3);
    path(() => { X.arc(x, y, a - 5 * S, -1.57, -1.57 + U.TAU * wait); }, wait < 1 ? AMB : c, 2.2);
    text(off ? 'ARMI OFF' : on ? km(p.aimPt.distanceTo(p.pos)) : 'FUORI TIRO', x, y + h + 18 * S, on ? col.ink : RED, on ? 14 : 16); if (!on && !off && G.gunAt) { w.copy(G.gunAt).sub(p.pos); const d = Math.hypot(w.x, w.z), l = -(w.x * p.r.x + w.z * p.r.z) / d; text(d > 6000 ? 'Avvicinati' : l < .5 ? 'Vira a sinistra' : 'Raddrizza', x, y + h + 36 * S, AMB, 13); }
  }
  /* ---------- the laser turret on the whole screen: the cross, what it is laid on, and a dial with the aircraft seen from above: the dot is where the turret looks, the rim is its 75 degrees ---------- */
  function pod(p, cam) {
    const P = G.pod, q = P.dir, an = Math.acos(U.clamp(-q.dot(p.u), -1, 1)) / (75 * D), lim = an > .985, z = p.lz, t = z || (p.gt && p.gt.alive ? G.markOf(p.gt) : null), m = G.missiles.find(q => q.owner === p && q.W.laser), s = p.seek, go = z && !m && s.kind === 'agm' && p.weapon && p.weapon.W.laser && s.state === 3, c = z ? GRN : '#fff', x = cx, y = cy, a = 22 * S, e = Math.min(w0 * .085, 86 * S), h = Math.min(h0 * .16, e);
    path(() => { X.moveTo(x - e, y); X.lineTo(x - a, y); X.moveTo(x + a, y); X.lineTo(x + e, y); X.moveTo(x, y - h); X.lineTo(x, y - a); X.moveTo(x, y + a); X.lineTo(x, y + h); }, c, 1.5); X.fillStyle = c; X.fillRect(x - 1.5, y - 1.5, 3, 3);
    if (t) { proj(t.pos, cam, A); if (A.z > 0) bracket(A.x, A.y, 14 * S, z ? go ? RED : GRN : AMB, 2.1); } const d = t ? t.pos : P.at, lf = G.missiles.find(q => q.owner === p && q.W.cam), lode = p.weapon && p.weapon.W.cam || lf && !m;
    if (lode) text(lf ? lf.target && !lf.target.sky ? 'Impatto tra ' + Math.round(lf.pos.distanceTo(lf.target.pos) / lf.speed) + ' s' : 'LGM IN VOLO' : z ? 'LASER ON' : lim ? 'LIMITE CAMERA' : 'GUIDA CAMERA', x, y + h + 17 * S, !z && lim ? AMB : c, 14); else
    text(m ? m.target ? 'Impatto tra ' + Math.max(0, Math.round(m.pos.distanceTo(m.target.pos) / m.speed)) + ' s' : 'BOMBA SENZA LASER' : go ? 'SGANCIA' : z ? s.kind === 'agm' && s.state < 2 && p.weapon && p.weapon.W.laser ? s.why : 'LASER ON' : lim ? 'LIMITE CAMERA' : t ? 'PREMI LASER' : '', x, y + h + 17 * S, m && !m.target || !z && lim ? AMB : go ? RED : c, go ? 18 : 14); if (d) text(km(d.distanceTo(p.pos)), x, y + h + 34 * S, c, 13);
    const R = 21 * S, u = x - e - R - 10 * S, v = y + h + 4 * S, l = Math.hypot(q.dot(p.r), q.dot(p.f)) || 1, w1 = an > .88 ? AMB : c;
    path(() => { X.moveTo(u + R, v); X.arc(u, v, R, 0, 7); }, w1, 1.6); path(() => { X.moveTo(u, v - 6 * S); X.lineTo(u, v + 5 * S); X.moveTo(u - 6 * S, v + 3 * S); X.lineTo(u, v - 2 * S); X.lineTo(u + 6 * S, v + 3 * S); }, col.dim, 1.4); X.beginPath(); X.arc(u + q.dot(p.r) / l * an * R, v - q.dot(p.f) / l * an * R, 3.4 * S, 0, 7); X.fillStyle = w1; X.fill(); X.lineWidth = 1.5; X.strokeStyle = K; X.stroke();
  }
  /* ---------- the television bomb's eye on the whole screen: a frame on the point that was touched; once the bomb is on its way, what the bomb sees ---------- */
  function tvEye(p, cam) {
    const P = G.pip && G.pip.k === 'tv' ? G.pip : null, s = p.seek, t = p.tvp, ok = !P && s.state === 3, a = 22 * S, e = Math.min(w0 * .085, 86 * S), h = Math.min(h0 * .16, e), x = cx, y = cy;
    if (P && P.end) { X.fillStyle = '#111'; X.fillRect(0, 0, w0, h0); X.fillStyle = 'rgba(255,255,255,.4)'; for (let i = 0; i < 420; i++) X.fillRect(Math.random() * w0, Math.random() * h0, 6 + Math.random() * 26, 2); return; }
    path(() => { X.moveTo(x - e, y); X.lineTo(x - a, y); X.moveTo(x + a, y); X.lineTo(x + e, y); X.moveTo(x, y - h); X.lineTo(x, y - a); X.moveTo(x, y + a); X.lineTo(x, y + h); }, '#fff', 1.5); const q = P ? P.m.target && P.m.target.pos : t && t.pos;
    if (q) { proj(q, cam, A); if (A.z > 0) bracket(A.x, A.y, (P || ok ? 14 : 20) * S, P || ok ? RED : AMB, 2.2); }
    text(P ? 'TV ' + (q ? km(P.m.pos.distanceTo(q)) : '') : ok ? 'SGANCIA' : !t ? 'TOCCA UN PUNTO' : s.state === 2 ? 'LOCK' : s.why, x, y + h + 17 * S, ok ? RED : t && !P ? AMB : '#fff', ok ? 18 : 14); if (t && !P) text(km(t.pos.distanceTo(p.pos)), x, y + h + 34 * S, '#fff', 13);
  }
  /* ---------- helicopter: the crosshair follows the eyes, the small ring is where the rockets fall ---------- */
  function eyes(p, cam) {
    const wp = p.weapon, k = wp && wp.W, s = p.seek; if (p.ground && !p.flown) return; proj(G.aimPt, cam, B); const c = G.hitMark > 0 ? RED : col.ink;
    if (B.z > 0 && p.wi >= 0) { const x = B.x, y = B.y, q = 9 * S; path(() => { for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { X.moveTo(x + i * q, y + j * q); X.lineTo(x + i * (q + 10 * S), y + j * (q + 10 * S)); } }, c, 1.9); X.fillStyle = c; X.fillRect(x - 1.3, y - 1.3, 2.6, 2.6); if (G.hitMark > 0) path(() => { for (const [i, j] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { X.moveTo(x + i * 5, y + j * 5); X.lineTo(x + i * 10, y + j * 10); } }, '#fff', 2.2); }
    if (p.gt && p.gt.alive) { const m = G.markOf(p.gt).pos, d = m.distanceTo(p.pos); proj(m, cam, A); if (seen(A)) { const r = U.clamp(9000 / Math.max(A.z, 50), 9, 34), lk = k && k.kind === 'agm' && s.state === 3 && s.target && s.target.s === p.gt; if (lk) path(() => { const e = r + 7 * S; X.moveTo(A.x, A.y - e); X.lineTo(A.x + e, A.y); X.lineTo(A.x, A.y + e); X.lineTo(A.x - e, A.y); X.closePath(); }, RED, 2.3); else if (k && k.kind === 'agm' && s.state === 2 && performance.now() % 260 < 150) path(() => { const e = r + 13 * S; X.moveTo(A.x, A.y - e); X.lineTo(A.x + e, A.y); X.lineTo(A.x, A.y + e); X.lineTo(A.x - e, A.y); X.closePath(); }, AMB, 1.8); bracket(A.x, A.y, r, lk ? RED : AMB, 1.8); label(km(d), A.x, A.y - r - 9 * S, lk ? RED : AMB, 13); } }
    if (k && k.kind === 'rocket' && wp.n > 0) { proj(G.rktPt, cam, A); if (A.z > 0 && A.y < h0 - 6) { path(() => { X.moveTo(A.x + 12 * S, A.y); X.arc(A.x, A.y, 12 * S, 0, 7); }, AMB, 2); X.fillStyle = AMB; X.fillRect(A.x - 1.5, A.y - 1.5, 3, 3); } }
  }
  /* ---------- bombsight ---------- */
  function scope(p, cam) {
    const r = Math.min(w0 * .48, h0 * .4); proj(G.sight.pos, cam, B); X.fillStyle = 'rgba(6,9,10,.86)'; X.beginPath(); X.rect(0, 0, w0, h0); X.arc(cx, cy, r, 0, U.TAU, true); X.fill();
    path(() => { X.moveTo(cx + r, cy); X.arc(cx, cy, r, 0, 7); }, col.dim, 2); path(() => { X.moveTo(cx - r, B.y); X.lineTo(B.x - 12, B.y); X.moveTo(B.x + 12, B.y); X.lineTo(cx + r, B.y); X.moveTo(B.x, cy - r); X.lineTo(B.x, B.y - 12); X.moveTo(B.x, B.y + 12); X.lineTo(B.x, cy + r); for (let i = -4; i <= 4; i++) if (i) { X.moveTo(B.x - 5, B.y + i * r / 5); X.lineTo(B.x + 5, B.y + i * r / 5); } }, col.ink, 1.3); path(() => { X.moveTo(B.x + 24, B.y); X.arc(B.x, B.y, 24, 0, 7); }, AMB, 1.6);
  }
  function aimText(p) { const r = Math.min(w0 * .48, h0 * .4), o = G.nearObj, d = o ? Math.hypot(o.o.x - G.sight.pos.x, o.o.z - G.sight.pos.z) : 1e9; text(p.weapon.W.kind === 'nuke' ? 'ATOMICA' : p.weapon.W.short, cx, cy - r + 26 * S, col.ink, 14); if (d < 420) text('SGANCIA', cx, cy + r - 34 * S, RED, 19); else if (o) text(o.o.name + ' ' + km(d), cx, cy + r - 34 * S, AMB, 13); }

  /* cross-hairs on the small bombsight picture */
  function insight(p) {
    const b = G.pipBox, x = b.x + b.w / 2, y = b.y + b.h / 2, o = G.nearObj, d = o ? Math.hypot(o.o.x - G.sight.pos.x, o.o.z - G.sight.pos.z) : 1e9, hot = d < (p.weapon.W.kind === 'nuke' ? 1100 : 380), c = hot ? RED : AMB;
    path(() => { X.moveTo(b.x + 4, y); X.lineTo(x - 9, y); X.moveTo(x + 9, y); X.lineTo(b.x + b.w - 4, y); X.moveTo(x, b.y + 4); X.lineTo(x, y - 9); X.moveTo(x, y + 9); X.lineTo(x, b.y + b.h - 4); X.moveTo(x + 14, y); X.arc(x, y, 14, 0, 7); }, c, 1.2);
    if (hot) text('SGANCIA', x, b.y + b.h - 9, RED, 15);
  }

  /* the television picture: cross-hairs, and a frame that closes when the bomb has what it needs */
  function tvMarks(p) {
    const b = G.pipBox, x = b.x + b.w / 2, y = b.y + b.h / 2, fly = G.pip && G.pip.k === 'tv', s = p.seek, ok = fly || s.state === 3, r = ok ? 12 : 20, c = '#fff';
    if (fly && G.pip.end) { X.fillStyle = '#111'; X.fillRect(b.x + 2, b.y + 2, b.w - 4, b.h - 4); X.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 150; i++) X.fillRect(b.x + 3 + Math.random() * (b.w - 12), b.y + 3 + Math.random() * (b.h - 6), 2 + Math.random() * 5, 1.4); return; }
    path(() => { X.moveTo(b.x + 5, y); X.lineTo(x - r - 4, y); X.moveTo(x + r + 4, y); X.lineTo(b.x + b.w - 5, y); X.moveTo(x, b.y + 5); X.lineTo(x, y - r - 4); X.moveTo(x, y + r + 4); X.lineTo(x, b.y + b.h - 5); }, c, 1.2); if (fly || p.gt || p.tvp) bracket(x, y, r, ok ? RED : c, 1.8);
    if (G.podOn(p) || G.tvOn(p)) { const u = b.x + b.w - 9 * S, v = b.y + 9 * S, n = 7 * S; path(() => { X.moveTo(u - n, v); X.lineTo(u, v); X.lineTo(u, v + n); X.moveTo(u, v); X.lineTo(u - n * 1.4, v + n * 1.4); }, c, 1.8); }      // it can be opened
    if (!fly && (p.lz || G.podOn(p))) { const lf = G.missiles.find(q => q.owner === p && q.W.cam); if (lf || p.weapon && p.weapon.W.cam) { text(lf && lf.target && !lf.target.sky ? 'LGM, ' + Math.round(lf.pos.distanceTo(lf.target.pos) / lf.speed) + ' s' : lf ? 'LGM IN VOLO' : p.lz ? 'LASER ' + km(p.lz.pos.distanceTo(p.pos)) : 'CAMERA', x, b.y + b.h - 8, p.lz ? GRN : c, 13); return; } const m = G.missiles.find(q => q.owner === p && q.W.laser); text(m ? 'LASER, impatto tra ' + Math.max(0, Math.round(m.target ? m.pos.distanceTo(m.target.pos) / m.speed : 0)) + ' s' : ok ? 'SGANCIA' : p.lz ? 'LASER ' + km(p.lz.pos.distanceTo(p.pos)) : s.target ? 'LASER ALLEATO' : p.gt ? 'PREMI LASER' : 'CAMERA', x, b.y + b.h - 8, ok && !m ? RED : p.lz ? GRN : c, 13); return; }
    text(fly ? 'TV ' + (G.pip.m.target ? km(G.pip.m.pos.distanceTo(G.pip.m.target.pos)) : '')   : ok ? 'SGANCIA' : p.tvp ? 'TV ' + km(p.tvp.pos.distanceTo(p.pos)) : 'TV: SCEGLI UN PUNTO', x, b.y + b.h - 8, ok && !fly ? RED : c, 13);
  }

  /* ---------- numbers ---------- */
  function tapes(p) {
    const x = side(), l = cx - x, stall = p.stalling && !p.ground, alt = p.agl, y = rowY(); let r;
    const t = I.box(thrEl), tx = t.x + 2; text(String(Math.round(p.speed * 3.6)), tx, t.y - 22 * S, stall ? RED : col.ink, 20, 'left'); text(p.T.heli || p.mach < .9 ? 'km/h' : 'km/h  M ' + p.mach.toFixed(2).replace('.', ','), tx, t.y - 6 * S, p.mach >= 1 && !p.T.heli ? AMB : col.dim, 13, 'left');
    const hp = U.clamp(p.hp / p.T.hp, 0, 1), hc = hp < .3 ? RED : hp < .6 ? AMB : col.ink; const fc = p.fuel < .1 ? RED : p.fuel < .25 ? AMB : col.ink; text('HEALTH ' + Math.ceil(hp * 100) + '%', l, y + 38 * S, hc, 13, 'left'); text('FUEL ' + Math.ceil(p.fuel * 100) + '%', l, y + 56 * S, fc, 13, 'left');
    { const g = p.dmg, L = p.T.heli ? [['el', 'BECC.'], ['ai', 'ROLLIO'], ['ru', 'CODA']] : [['el', 'ELEV.'], ['ai', 'ALETT.'], ['ru', 'TIMONE']]; let x1 = l; for (const [k, t] of L) if (g[k]) { text(t, x1, y + 74 * S, g[k] > .6 ? RED : AMB, 12, 'left'); x1 += X.measureText(t).width + 9 * S; } }
    if (p.mayday && p.eng && !p.ground) text('MOTORE COLPITO', l, y - 24 * S, RED, 13, 'left'); else if (!p.eng || p.rpm < (p.T.heli ? .9 : .5)) text(p.eng ? 'IN MOTO ' + Math.round(p.rpm * 100) + '%' : 'MOTORE SPENTO', l, y - 24 * S, p.eng ? AMB : RED, 13, 'left'); else if (p.brk > .3) text(p.ground ? 'FRENI' : 'AEROFRENI', l, y - 24 * S, AMB, 13, 'left');
    if (p.gearK > .03 && !p.ground && (!p.T.heli || p.T.rgear) && (!touch || p.speed > p.T.vGear * .9)) text(p.gearK < .97 ? 'CARRELLO...' : 'CARRELLO GIÙ', l, y - 41 * S, AMB, 13, 'left');
    r = altX(); text(String(Math.round(Math.max(0, p.pos.y))), r, y, col.ink, 20, 'right'); text('m', r, y + 16 * S, col.dim, 13, 'right'); if (alt < 900) text('suolo ' + Math.round(alt), r, y + 36 * S, alt < (p.T.heli ? 12 : 150) && !p.ground ? AMB : col.dim, 13, 'right'); if (p.T.heli && !p.ground) text((p.vel.y > 0 ? '+' : '') + p.vel.y.toFixed(1).replace('.', ',') + ' m/s', r, y + 55 * S, col.dim, 13, 'right'); if (Math.abs(p.gload) > 2.4) text(p.gload.toFixed(1).replace('.', ',') + ' g', r, y + 55 * S, col.ink, 13, 'right');
    if (G.auto && !touch) text(p.T.tfr ? 'VOLO RADENTE' : 'AUTOPILOTA', cx, h0 - 22, AMB, 13);
    if (!touch) { let yy = h0 - I.b - 22; const rows = []; if (p.T.gun) rows.push([p.T.gun.name, p.ammo, p.gunSel]); p.wpn.forEach((q, i) => rows.push([q.W.name, q.n, i === p.wi && !p.cannon])); rows.push(['Armi off', '', p.wi < 0]); rows.push(['Flare', p.flares, false]); for (const q of rows.reverse()) { text((q[2] ? '▸ ' : '') + q[0] + '  ' + q[1], w0 - I.r - 20, yy, q[2] ? col.ink : col.dim, 14, 'right'); yy -= 21 * S; } }
  }
  /* horizon and pitch rungs on the glass; the picture goes right round with the aircraft */
  function ladder(p, cam) {
    if (G.inp.look || G.inp.back) return; proj(w.copy(p.pos).addScaledVector(p.f, 1400), cam, B); if (B.z < 0 || B.x < -80 || B.x > w0 + 80 || B.y < -80 || B.y > h0) return; const f = h0 / 2 / Math.tan(cam.fov * D / 2), th = p.climb / D, g = 46 * S, lim = Math.min(15, h0 * .3 / (f * D));
    X.save(); X.translate(B.x, B.y); X.rotate(-p.bank);
    for (let q = -90; q <= 90; q += 10) { const o = th - q; if (Math.abs(o) > lim) continue; const y = Math.tan(o * D) * f, l = q ? 30 * S : 92 * S, d = q ? Math.sign(q) * 7 * S : 0; if (q < 0) X.setLineDash([7, 5]); path(() => { X.moveTo(-g - l, y); X.lineTo(-g, y); X.lineTo(-g, y + d); X.moveTo(g + l, y); X.lineTo(g, y); X.lineTo(g, y + d); }, q ? col.dim : col.ink, q ? 1.3 : 1.7); X.setLineDash([]); if (q) text(String(Math.abs(q)), g + l + 15 * S, y + 5, col.dim, 12); }
    X.restore();
  }
  /* the way home, more insistent when there is a reason to go */
  function home(p, cam) {
    /* for the defenders, the city they have to save */
    if (p.side === 'vp' && !W.city.dead) { const c = W.city, d = Math.hypot(c.x - p.pos.x, c.z - p.pos.z); if (d > 2600) { proj(w.set(c.x, c.y + 40, c.z), cam, A); if (A.z > 0 && A.x > 40 && A.x < w0 - 40 && A.y > roof(A.x) + 4 && A.y < h0 - 30) { path(() => { X.rect(A.x - 5, A.y - 5, 10, 10); }, BLUE, 1.8); label(c.name + ' ' + km(d), A.x, A.y - 11 * S, BLUE, 12); } } }
    const b = W.homeOf(p), d = Math.hypot(b.x - p.pos.x, b.z - p.pos.z), empty = p.wpn.length ? p.wpn.every(q => !q.n) : p.ammo <= 0, need = !p.ground && (p.mayday || p.hp < p.T.hp * .4 || empty || p.fuel < .2 || p.crew > 0); if (p.ground || (d < 900 && !need)) return; proj(w.set(b.x, b.y + 12, b.z), cam, A);
    if (A.z > 0 && A.x > 60 && A.x < w0 - 60 && A.y > roof(A.x) + 4 && A.y < h0 - 30) { path(() => { X.moveTo(A.x - 9, A.y); X.lineTo(A.x + 9, A.y); X.moveTo(A.x, A.y - 6); X.lineTo(A.x, A.y + 6); }, BLUE, 2.2); if (d < 9000 || need) label(b.name + ' ' + km(d), A.x, A.y - 12 * S, BLUE, 12, need); }
    else if (need) pointer(w, cam, BLUE, (b.ship || b.pads && !b.name.indexOf('LZ') ? b.name + ' ' : 'Base ') + km(d));
  }
  /* wheels down near home: the runway drawn on the glass, to come down on */
  const cn = [new V3(), new V3(), new V3(), new V3()], sc = [{}, {}, {}, {}];
  function strip(p, cam) {
    if (p.T.heli || p.ground || p.gearK < .5) return; const b = W.homeOf(p), d = Math.hypot(b.x - p.pos.x, b.z - p.pos.z); if (d > 9500) return;
    (b.ship ? [[-20, -160], [14, -160], [14, 156], [-20, 156]] : [[-37, -1560], [37, -1560], [37, 1560], [-37, 1560]]).forEach(([x, z], i) => proj(cn[i].set(b.x + x, b.y + .5, b.z + z), cam, sc[i])); X.lineWidth = 1.8; X.strokeStyle = BLUE;
    X.beginPath(); for (let i = 0; i < 4; i++) { const m = sc[i], n = sc[(i + 1) % 4]; if (m.z > 4 && n.z > 4) { X.moveTo(m.x, m.y); X.lineTo(n.x, n.y); } } X.stroke();
  }
  /* how the war stands: the B-52s the Americans can still lose, the part of the city still standing. It comes up when a B-52
     or Gia Lam has just been hit, stays a few seconds after the last blow and goes away again; the half that changed blinks */
  function bars(p) {
    if (G.mode !== 'battaglia') { if (G.mode === 'duello') text('Ondata ' + G.wave + '   Abbattuti ' + G.stats.kills, cx, I.t + 20 * S, col.ink, 14); return; }
    const T = G.warShow; if (!(T > 0) || G.over) return; X.globalAlpha = Math.min(1, T / .45);
    const k = I.k, no = bare(p), l = I.l + (no && !p.T.rgear ? 64 : 196) * k, r = no ? w0 - I.r : box().x - 70 * k, y = I.t + 2, c0 = Math.min(cx - l, r - cx) - 6, m = c0 < 96 ? (l + r) / 2 : cx, bw = Math.min(c0 < 96 ? (r - l) / 2 - 6 : c0, 176 * S), left = Math.max(0, G.LOSS - G.lost52), city = W.city.left, dark = performance.now() % 300 < 110;
    for (let [f, d, c, t, hit] of [[left / G.LOSS, -1, '#5b9bff', G.vipName() + ' persi ' + G.lost52 + '/' + G.LOSS, G.warB], [city, 1, '#ff4e3f', W.CITY.name + ' ' + Math.ceil(city * 100) + '%', G.warC]]) { const x = d < 0 ? m - 4 - bw : m + 4; X.fillStyle = K; X.fillRect(x - 1, y, bw + 2, 9); X.fillStyle = hit > 0 && dark ? '#fff' : c; X.fillRect(d < 0 ? x + bw * (1 - f) : x, y + 1, bw * f, 7); if (d < 0) { X.fillStyle = 'rgba(8,14,18,.8)'; for (let i = 1; i < G.LOSS; i++) X.fillRect(x + bw * i / G.LOSS - .7, y + 1, 1.4, 7); } X.font = '700 ' + Math.round(13 * S) + 'px ' + FONT; if (d < 0 && X.measureText(t).width > bw + 8) t = G.vipName() + ' ' + G.lost52 + '/' + G.LOSS; text(t, d < 0 ? m - 6 : m + 6, y + 25 * S, c, 13, d < 0 ? 'right' : 'left'); }
    X.globalAlpha = 1;
  }
  /* ---------- the radar scope, as in the back of a Phantom: bearing across, range upwards, a line of light going from side to side. Every contact,
     friend or enemy, is the same short green dash, painted when the line goes over it and fading until the next pass. Tap it to switch it on or off ---------- */
  let sw = 0, beamAt = 0; const marks = new Map(), panel = (x, y, wd, ht, r) => { X.beginPath(); X.moveTo(x + r, y); X.arcTo(x + wd, y, x + wd, y + ht, r); X.arcTo(x + wd, y + ht, x, y + ht, r); X.arcTo(x, y + ht, x, y, r); X.arcTo(x, y, x + wd, y, r); X.closePath(); };
  const where = (p, e) => { const dx = e.pos.x - p.pos.x, dz = e.pos.z - p.pos.z, N = G.radarOf(p); return [U.clamp(U.wrap(Math.atan2(dx, -dz) - p.heading) / N.half, -1, 1), Math.min(1, e.pos.distanceTo(p.pos) / N.rng)]; };
  let whose = null; const sweep = (p, dt) => {
    if (whose !== p) { whose = p; marks.clear(); } if (!p.T.scope || !p.radar) { marks.clear(); return; } const now = G.env.uTime.value, held = p.lock && G.contacts.has(p.lock), was = beamAt;
    if (held) { const [az, r] = where(p, p.lock); beamAt += (az - beamAt) * Math.min(1, dt * 9); marks.set(p.lock, { az, r, t: now }); } else { sw = (sw + dt * .85) % 2; beamAt = sw < 1 ? sw * 2 - 1 : 3 - sw * 2; for (const e of G.contacts) { const [az, r] = where(p, e); if ((was - az) * (beamAt - az) <= 0) marks.set(e, { az, r, t: now }); } }
    for (const [e, m] of marks) if (now - m.t > 2.6 || !e.alive) marks.delete(e);
  };
  let vp = false; const PH = a => `rgba(${vp ? '255,160,55' : '140,255,165'},${a})`, loc = new V3(), qi = new THREE.Quaternion();
  /* drawn on the glass and, larger, on the instrument panel; z is the size of its lettering */
  const scopeOn = H.scopeOn = (X, p, x, y, wd, ht, z) => {
    vp = p.side === 'vp'; const N = G.radarOf(p), on = p.radar && p.rpm > .3, now = G.env.uTime.value, px = wd * .06, X0 = x + px, Y1 = y + ht - px, w = wd - 2 * px, h = ht - 2 * px, at = az => X0 + w * (az + 1) / 2, up = r => Y1 - h * r, ln = z * .1, tx = (s, u, v, al = 'left', c = PH(.85)) => { X.font = '700 ' + z + 'px ' + FONT; X.textAlign = al; X.fillStyle = c; X.fillText(s, u, v); };
    X.lineCap = 'butt'; X.fillStyle = on ? vp ? '#1c0e03' : '#04150b' : '#0a0f0d'; X.fillRect(x, y, wd, ht);
    if (!on) { tx('RADAR', x + wd / 2, y + ht * .48, 'center', PH(.6)); tx(p.radar ? 'IN ATTESA' : 'SPENTO', x + wd / 2, y + ht * .48 + z * 1.3, 'center', p.radar ? AMB : RED); return; }
    X.beginPath(); for (let i = 1; i < N.div; i++) { X.moveTo(X0, up(i / N.div)); X.lineTo(X0 + w, up(i / N.div)); } for (const a of [-30, 0, 30]) { X.moveTo(at(a * D / N.half), y + px); X.lineTo(at(a * D / N.half), Y1); } X.lineWidth = Math.max(.6, ln * .6); X.strokeStyle = PH(.17); X.stroke();
    { const dy = U.clamp(p.climb, -.6, .6) * h * .55, c = Math.cos(p.bank), s = Math.sin(p.bank); X.save(); X.beginPath(); X.rect(x, y, wd, ht); X.clip(); X.translate(X0 + w / 2, y + ht / 2 + dy); X.rotate(-Math.atan2(s, c)); X.beginPath(); for (const i of [-1, 1]) { X.moveTo(i * w * .14, 0); X.lineTo(i * w * .4, 0); } X.lineWidth = Math.max(.7, ln * .7); X.strokeStyle = PH(.34); X.stroke(); X.restore(); }      // artificial horizon
    if (G.inClutter(p) && !p.ground) { for (let i = 0; i < 70; i++) { X.fillStyle = PH(.12 + Math.random() * .4); X.fillRect(X0 + Math.random() * w, Y1 - h * Math.random() ** 2.2, z * .25, ln); } }      // nothing but the ground coming back
    { const n = Math.round(110 * G.meteo.inside(p.pos)); for (let i = 0; i < n; i++) { X.fillStyle = PH(.12 + Math.random() * .5); X.fillRect(X0 + Math.random() * w, Y1 - h * Math.random(), z * (.15 + Math.random() * .5), ln); } }      // a storm: static
    { const g = at(beamAt), dir = p.lock ? 0 : sw < 1 ? 1 : -1; for (let i = 0; i < 7; i++) { const u = g - dir * i * w * .014; if (u < X0 || u > X0 + w) continue; X.fillStyle = PH(i ? .22 - i * .03 : .7); X.fillRect(u - ln * .5, y + px, i ? w * .014 : ln, h); } }
    const L = p.lock; for (const [e, m] of marks) { const u = at(m.az), v = up(m.r), q = z * .56; X.fillStyle = PH(Math.max(.12, 1 - (now - m.t) / 2.6).toFixed(2)); X.fillRect(u - q, v - ln * 1.1, q * 2, ln * 2.2); if (e === L || (e === p.target && G.tgtLock)) { X.fillStyle = PH(e === L && p.lockT < G.ACQ && performance.now() % 240 < 110 ? .15 : .95); for (const i of [-1, 1]) X.fillRect(u + i * q * 1.7 - ln / 2, v - z * .55, ln, z * 1.1); } }
    if (L && p.lockT >= G.ACQ) {                         // held: the allowed-error circle, the dot to steer into it, launch limits up the side, closing speed
      const cxs = X0 + w / 2, cys = y + ht / 2, wp = p.weapon, sp = wp && wp.W.kind === 'radar'; loc.copy(L.pos).sub(p.pos); const d = loc.length(), vc = -(loc.x * (L.vel.x - p.vel.x) + loc.y * (L.vel.y - p.vel.y) + loc.z * (L.vel.z - p.vel.z)) / d; loc.divideScalar(d).applyQuaternion(qi.copy(p.q).conjugate()); const o = Math.acos(U.clamp(-loc.z, -1, 1)), good = o <= G.ASE, m = h * (good ? .3 * o / G.ASE : .3 + .17 * Math.min(1, (o - G.ASE) / (N.half - G.ASE))), l = Math.hypot(loc.x, loc.y) || 1, u = loc.x / l * m, v = -loc.y / l * m;      // the edge of the scope is the edge of the search cone
      X.beginPath(); X.arc(cxs, cys, h * .3, 0, 7); X.lineWidth = ln * .9; X.strokeStyle = PH(good ? .95 : performance.now() % 300 < 150 ? .2 : .75); X.stroke(); X.beginPath(); X.arc(cxs + u, cys + v, z * .22, 0, 7); X.fillStyle = PH(1); X.fill(); if (sp) for (const r of [wp.W.min / N.rng, .96]) { X.fillStyle = PH(.9); X.fillRect(X0 + w - z * .7, up(r) - ln / 2, z * .7, ln); }
      tx((vc < 0 ? '-' : '+') + Math.round(Math.abs(vc) * (p.side === 'us' ? 1.944 : 3.6)), x + wd - px * .6, y + ht - px * .7, 'right');
    }
    tx(String(N.far), x + px * .6, y + z); if (G.sparrow(p)) tx(p.lock ? 'LOCK' : p.bore ? 'BORE' : 'SCAN', x + wd - px * .6, y + z, 'right');
  };
  function radar(p) {
    const q = box(), r = 5; X.save(); panel(q.x, q.y, q.W, q.h, r); X.clip(); X.globalAlpha = .9; scopeOn(X, p, q.x, q.y, q.W, q.h, Math.round(10 * S)); X.restore(); panel(q.x, q.y, q.W, q.h, r); X.lineWidth = 1.5; X.strokeStyle = p.radar ? col.dim : col.faint; X.stroke();
  }
  /* ---------- the all-round set: no aircraft on it, only a line towards every enemy radar that is looking at us, longer the closer it is, dashed if it stands
     on the ground, blinking when it is aiming. The way home is marked too ---------- */
  const warnOn = H.warnOn = (X, p, x, y, r) => {
    vp = p.side === 'vp'; const h = p.heading, spot = o => { const dx = o.x - p.pos.x, dz = o.z - p.pos.z, an = Math.atan2(dx, -dz) - h; return [Math.sin(an), -Math.cos(an)]; }, ms = performance.now(); X.beginPath(); X.arc(x, y, r, 0, 7); X.fillStyle = vp ? 'rgba(26,13,3,.82)' : 'rgba(4,20,11,.82)'; X.fill(); X.lineWidth = r * .05; X.strokeStyle = PH(.7); X.stroke(); X.beginPath(); for (const q of [.33, .66]) { X.moveTo(x + r * q, y); X.arc(x, y, r * q, 0, 7); } X.lineWidth = Math.max(.7, r * .025); X.strokeStyle = PH(.25); X.stroke();
    for (const q of G.rwr) { if (q.lock && ms % 260 < 100) continue; const [ix, iy] = spot(q.at), l = r * (.4 + .54 * U.clamp(q.s, 0, 1)); X.beginPath(); X.moveTo(x + ix * r * .16, y + iy * r * .16); X.lineTo(x + ix * l, y + iy * l); X.lineWidth = r * (q.lock ? .12 : .07); X.strokeStyle = PH(q.lock ? 1 : .85); if (q.sam) X.setLineDash([r * .12, r * .08]); X.stroke(); X.setLineDash([]); }
    for (const l of G.launches) if (l.side !== p.side) { const [ix, iy] = spot(l), d = Math.min(1, Math.hypot(l.x - p.pos.x, l.z - p.pos.z) / 7400) * r * .84; X.beginPath(); X.arc(x + ix * d, y + iy * d, r * .16, 0, 7); X.lineWidth = r * .075; X.strokeStyle = vp ? '#ff8c1e' : '#4dff6e'; X.stroke(); }      // where a missile has left the ground
    if ((ms / 120 | 0) % 2) for (const m of G.missiles) if (m.target === p) { const [ix, iy] = spot(m.pos), l = Math.min(1, m.pos.distanceTo(p.pos) / 7400) * r * .9; X.beginPath(); X.arc(x + ix * l, y + iy * l, r * .09, 0, 7); X.fillStyle = '#fff'; X.fill(); }
    { const b = W.homeOf(p), [ix, iy] = spot(b), l = Math.min(1, Math.hypot(b.x - p.pos.x, b.z - p.pos.z) / 7400) * r * .88, u = x + ix * l, v = y + iy * l, a = r * .13; X.fillStyle = BLUE; X.fillRect(u - a, v - a * .28, a * 2, a * .56); X.fillRect(u - a * .28, v - a, a * .56, a * 2); }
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
    if (!on) { tx('RADAR', x0, y + ht * .48, 'center', '#a5493d'); tx(p.radar ? 'IN ATTESA' : 'SPENTO', x0, y + ht * .48 + z * 1.3, 'center', p.radar ? AMB : RED); return; }
    if (mapC) X.drawImage(mapC, x0 - ht * MW / MH / 2, y, ht * MW / MH, ht); X.save(); X.beginPath(); X.rect(x, y, wd, ht); X.clip(); X.lineCap = 'butt';
    { const an = (mapB / NB * 2 - 1) * FAN, l = ht * 1.5; for (const [w, c] of [[z * .55, 'rgba(255,40,24,.35)'], [z * .16, 'rgba(255,120,96,.95)']]) { X.beginPath(); X.moveTo(x0, y1); X.lineTo(x0 + Math.sin(an) * l, y1 - Math.cos(an) * l); X.lineWidth = w; X.strokeStyle = c; X.stroke(); } }
    const h = p.heading, sh = Math.sin(h), ch = Math.cos(h), at = q => { const dx = q.x - p.pos.x, dz = q.z - p.pos.z; return [x0 + (dx * ch + dz * sh) * k, y1 - (dx * sh - dz * ch) * k]; };
    for (const c of G.mapped) { if (!c.alive) continue; const [u, v] = at(c.pos), r = z * (c.gun ? .14 : .26); X.fillStyle = c.gun ? '#ff9c80' : '#ffe2d2'; X.fillRect(u - r, v - r, r * 2, r * 2); }
    const L = p.glock || p.gpick; if (L && L.alive) { const [u, v] = at(L.pos), r = z * .5; X.lineWidth = Math.max(.8, z * .09); X.strokeStyle = p.glock ? '#ff5b45' : 'rgba(255,91,69,.6)'; X.beginPath(); X.moveTo(x, v); X.lineTo(x + wd, v); X.moveTo(u, y); X.lineTo(u, y1); X.stroke(); if (p.glock && (p.glockT >= G.ACQ || performance.now() % 240 < 130)) { X.lineWidth = Math.max(1.2, z * .14); X.strokeStyle = GRN; X.strokeRect(u - r, v - r, r * 2, r * 2); } }
    X.restore(); tx(String(N.far), x + z * .4, y + z * 1.05, 'left');
  };
  function mapGlass(p) { const q = box(), r = 5; X.save(); panel(q.x, q.y, q.W, q.h, r); X.clip(); X.globalAlpha = .92; mapOn(X, p, q.x, q.y, q.W, q.h, Math.round(10 * S)); X.restore(); panel(q.x, q.y, q.W, q.h, r); X.lineWidth = 1.5; X.strokeStyle = p.radar ? 'rgba(255,120,96,.7)' : col.faint; X.stroke(); }
  /* the place picked or held on the ground radar, seen through the glass */
  function held(p, cam) {
    const L = p.glock || p.gpick; if (!L || !L.alive) return; const on = !!p.glock, c = on ? GRN : AMB, d = L.pos.distanceTo(p.pos); proj(L.pos, cam, A); if (!(A.z > 0 && A.x > 10 && A.x < w0 - 10 && A.y > roof(A.x) && A.y < h0 - 10 && !corner(A))) { if (on) pointer(L.pos, cam, c, km(d)); return; }
    if (!on || p.glockT >= G.ACQ || performance.now() % 240 < 130) bracket(A.x, A.y, 13 * S, c, 2.1); label(km(d), A.x + 17 * S, A.y + 29 * S, c, 13, true);
  }
  /* radar-assisted release, drawn like the F-111's sight. Upright green line: it stands where the locked target is seen (LOCK), or at the edge of the ring if that is further out; steer until it runs through the middle. Level green line, only with the
     autopilot on: how far the target still is, in time; it sinks towards the middle, a sixth of the ring above it at the moment of release (measured on the pictures of the real run: 0,37 0,27 0,17 0,08). The two triangles, alike, ride on the outer ring and lean with the upright line:
     one is the point of release, the other the aircraft, 1,5 degrees for every second still to go; off course they stay close to each other, on course they open out. When they meet the bombs have to go; afterwards the aircraft's is past the other.
     The sight is always red, the lines green.
     Low down the target slips under the aircraft, and out of the lock, a moment after the release: the sight goes on by itself (past) until 7 seconds after it, so that the crossing can be seen, and the upright line no longer jumps aside for the few metres by which the target is passed */
  let past = null;
  function raid(p, cam, view) {
    const f111 = p.type === 'f111'; if (f111 && p.wi < 0) return;      // weapons off: no sight
    let q = G.assist(p); const now = G.time; if (q && q.al >= 0) past = q.bomb && q.t < .3 && Math.abs(q.off) < 150 ? { q, p, at: now } : null; else { const o = past, L = p.glock, wp = p.weapon; if (!o || o.p !== p || now < o.at || L && L !== o.L || p.ground || !wp || wp.W.kind !== 'bomb' || o.q.t - (now - o.at) < -7) { past = null; q = null; } else q = { ...o.q, t: o.q.t - (now - o.at), auto: !!G.auto, bomb: true }; }
    if (!q && !f111) return; if (past && p.glock) past.L = p.glock; let x = cx, y = cy; if (view !== 'mirino') { proj(w.copy(p.pos).addScaledVector(p.f, 1400), cam, B); if (B.z < 0) return; x = B.x; y = B.y; }
    const r = 46 * S, c = '#ff5468'; if (f111 || q.bomb) {
      path(() => { for (const k of [1, .58]) { X.moveTo(x + r * k, y); X.arc(x, y, r * k, 0, 7); } for (const a of [0, 90, 180, 270]) { const u = Math.sin(a * D), v = Math.cos(a * D); X.moveTo(x + u * r * .84, y + v * r * .84); X.lineTo(x + u * r * 1.2, y + v * r * 1.2); X.moveTo(x + u * r * .5, y + v * r * .5); X.lineTo(x + u * r * .66, y + v * r * .66); } for (const a of [-60, -30, 60]) { const u = Math.sin(a * D), v = Math.cos(a * D); X.moveTo(x + u * r, y + v * r); X.lineTo(x + u * r * 1.14, y + v * r * 1.14); }
        for (const s of [-1, 1]) { const e = x + s * r * 1.24; X.moveTo(e, y - r * .78); X.lineTo(e, y + r * .66); for (let i = 0; i < 9; i++) { const v = y + r * (-.7 + i * .16); X.moveTo(e, v); X.lineTo(e + s * r * (i % 4 ? .09 : .17), v); } } }, c, 1.5);
      path(() => { X.arc(x, y, r * .95, Math.PI * .68, Math.PI); }, c, 3.4); X.fillStyle = c; X.fillRect(x - 1.5, y - 1.5, 3, 3);
    }
    if (!q) return;
    const bar = q.bar = q.bar !== undefined ? q.bar : U.clamp(Math.tan(U.clamp(q.bomb && q.al < q.run ? Math.atan2(q.off, q.run) : q.err, -1.2, 1.2)) * cam.projectionMatrix.elements[0] * w0 / 2 / r, -.93, .93), GL = '#3dff9a';
    path(() => { X.moveTo(x + bar * r, y - r); X.lineTo(x + bar * r, y + r * .95); }, GL, 2.2); if (!q.bomb) return;
    if (q.auto) { const v = y - r * Math.min(.93, .17 * Math.sqrt(Math.max(0, 1 + q.t / 9))); path(() => { X.moveTo(x - r * .93, v); X.lineTo(x + r * .93, v); }, GL, 2.2); }
    const at = .375 + .96 * bar, near = 1 - .85 * bar * bar, tri = (an, c) => { const s = Math.sin(an), k = Math.cos(an), a = r * 1.02, b = r * 1.2, t = r * .11; X.beginPath(); X.moveTo(x + s * a, y + k * a); X.lineTo(x + s * b + k * t, y + k * b - s * t); X.lineTo(x + s * b - k * t, y + k * b + s * t); X.closePath(); X.lineWidth = 2.6; X.strokeStyle = K; X.stroke(); X.fillStyle = c; X.fill(); };
    tri(at, '#eef4ea'); tri(at + U.clamp(q.t * 1.5, -14, 50) * near * D, '#eef4ea'); if (q.t < .1 && q.t > -.9 && Math.abs(q.off) < 70) text('SGANCIA', x, y + r * 1.24 + 20 * S, RED, 19);
  }
  function around(p) { const q = box(), r = q.q, x = q.x1 - r, y = q.y + q.h + 8 * I.k + r; warnOn(X, p, x, y, r); }
  /* ---------- things that want attention ---------- */
  let wt = 0;
  function warnings(p, cam, dt) {
    wt += dt; const on = wt % .4 < .26; let y = cy + 26 * S; const wy = cy + (touch ? 48 : 74) * S;
    if (p.threat) { const m = G.missiles.filter(q => q.target === p).sort((a, b) => a.pos.distanceTo(p.pos) - b.pos.distanceTo(p.pos))[0]; if (m) { if (on) text('MISSILE ' + km(p.threat), cx, y, RED, 18); y += 24 * S; } }
    if (!p.ground && G.saving) text('RECUPERO', cx, wy, AMB, 18); else if (!p.ground && p.T.heli) { if (p.u.y < -.2 && p.agl < 110 && p.vel.y < 0) { if (on) text('RADDRIZZA', cx, wy, RED, 22); } else if (p.u.y < -.2) text('Capovolto: perdi quota', cx, wy, AMB, 14); else if (!p.eng) text(p.fuel > 0 ? 'Motore spento: autorotazione' : 'Senza carburante: autorotazione', cx, wy, RED, 14); else if (p.rpm > .9 && p.vel.y < -7 && p.agl < 45 && on) text('PIANO', cx, wy, RED, 18); } else if (!p.ground) { const t = p.agl / Math.max(1, -p.vel.y); if (p.vel.y < -12 && t < 3.6 && p.gearK < .4 && p.tko <= 0) { if (on) text(Math.abs(p.bank) > 1.75 ? 'RADDRIZZA' : 'TIRA SU', cx, wy, RED, 22); } else if (G.gearCall) { if (on) text('GIÙ IL CARRELLO', cx, wy, AMB, 18); } else if (!p.eng) text(p.fuel > 0 ? 'Alza la manetta per riaccendere' : 'Senza carburante: plana verso la base o EJECT', cx, wy, AMB, 14); else if (p.stalling && on) text('STALLO', cx, wy, RED, 18); }
    if (G.pipKind === 'mirino') insight(p); else if (G.pipKind === 'tv') tvMarks(p);
    if (p.ground) { const y1 = wy, T = p.T, vr = T.vStall * .93; if (p.arrest) text(p.arrest === 'via' ? 'CATAPULTA' : p.arrest === 'filo' ? 'Cavo ' + p.cable + ' preso' : p.arrest === 'corsa' ? (!p.hookM ? 'Senza gancio: manetta al massimo' : p.pos.z < W.carrier.z + 30 ? 'Cavi mancati: manetta al massimo' : '') : p.arrest === 'traino' ? (G.inp.thr < .8 ? 'Ti portano alla catapulta' : 'Abbassa la manetta per tornare alla catapulta') : !p.eng ? 'Alza la manetta per avviare i motori' : p.rpm < .97 ? 'Avviamento: ' + Math.round(p.rpm * 100) + '%' : p.catT > 0 ? 'Catapulta tra ' + Math.ceil(3 - p.catT) : T.ab ? 'Accendi i postbruciatori: parte la catapulta' : 'Manetta al massimo: parte la catapulta', cx, y1, p.arrest === 'via' ? GRN : col.ink, p.arrest === 'via' ? 18 : 14); else if (T.heli) text(!p.eng ? 'Manetta a metà per avviare il rotore' : p.rpm < .9 ? 'Il rotore prende giri: ' + Math.round(p.rpm * 100) + '%' : 'Manetta verso SALI per staccarti', cx, y1, col.ink, 14); else if (!p.eng) text('Alza la manetta per avviare i motori', cx, y1, col.ink, 14); else if (p.rpm < .97) text('Avviamento: ' + Math.round(p.rpm * 100) + '%', cx, y1, AMB, 14); else if (p.speed > vr) text('PORTA SU IL MUSO', cx, y1, GRN, 18); else if (G.inp.thr < .85) text('Manetta al massimo per decollare', cx, y1, col.ink, 14); else { text('Rotazione a ' + Math.round(vr * 3.6) + ' km/h', cx, y1, col.ink, 14); X.fillStyle = K; X.fillRect(cx - 61, y1 + 9, 122, 8); X.fillStyle = col.ink; X.fillRect(cx - 60, y1 + 10, 120 * U.clamp(p.speed / vr, 0, 1), 6); } }
  }
}
