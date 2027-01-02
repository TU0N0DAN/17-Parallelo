/* The modes of the player's search set, one module for all of them. The antenna, the LOCK and the scope are where they always were (beam, radarStep, lockOn in 11-game; sweep, scopeOn in 12-hud): here is what each mode sees and remembers.
   rws   range while search: one wide scan, contacts painted and forgotten. Three settings: cursor (TDC), offset (two arrows that close the scan, gate), range
   tws   track while scan: a narrower, faster scan that keeps a file on every contact (TW) and goes on searching with one of them in LOCK
   bore  nothing is searched: what is looked at is taken (inBore in 11-game)
   irst  infrared: no transmitter at all. Plane.radar is false for as long as it is chosen (08-plane), so nothing that looks for a radar, in this game or online, can find one
   gnd   the ground radar of an SR-71, which has both */
{
  const U = G.U, W = G.W, V3 = THREE.Vector3, D = U.D2R, a = new V3(), c = new V3();
  /* keys of before, switched off, not gone: Range, Cycle and the tabs of the modes beside the scope. true brings one back, and everything it did still works */
  G.OLDKEYS = { tabs: false, range: false, cycle: false };
  const FULL = G.alias({ f16: 1, f15: 1, f18: 1, f22: 1, f35: 1, mig29k: 1, su57: 1, mig31: 1 });      // who has TWS and IRST; the sets of the sixties have RWS and BORE only
  G.fullSet = p => !!FULL[p.type];
  G.rmodes = p => !p.T.scope ? [] : p.T.gscope ? ['gnd', 'rws'] : !G.sparrow(p) ? ['rws'] : FULL[p.type] ? ['rws', 'tws', 'bore', 'irst'] : ['rws', 'bore'];
  G.rmodeOf = p => p.gscope ? 'gnd' : p.rmode;
  /* which setting is under the finger: the cursor (TDC), always there; the offset, RWS only: the two arrows outside the scope; the range, where the set has more than one and distance counts. The MiG-21 has none: neither the round key nor the green stick (Vincenzo, 2/1/2027) */
  G.rsubs = p => { if (!p.T.scope && !p.T.gscope || p.T.base === 'mig21') return []; const m = G.rmodeOf(p); return ['tdc', ...(m !== 'irst' && G.ranges(p) ? ['rng'] : []), ...(m === 'rws' ? ['ofs'] : [])]; }; G.rsub = 'tdc';
  G.subNow = p => { const l = G.rsubs(p); return l.includes(G.rsub) ? G.rsub : l[0] || ''; };

  /* ---------- where the antenna looks, and where a thing goes on the scope: across -1 to 1, upwards 0 to 1. With IRST upwards is not distance but height over the horizon, because distance is what it does not measure ---------- */
  const EL = G.IREL = 30 * D;
  G.scopeAt = (p, e) => {
    const z = p.rmode === 'tws' && TW.get(e), q = z || e, x = q.pos.x - p.pos.x, y = q.pos.y - p.pos.y, h = q.pos.z - p.pos.z, N = G.radarOf(p), az = U.clamp(U.wrap(Math.atan2(x, -h) - p.heading) / N.half, -1, 1);
    return [az, p.rmode === 'irst' ? U.clamp(.5 + Math.atan2(y, Math.hypot(x, h)) / EL / 2, 0, 1) : Math.min(1, Math.hypot(x, y, h) / N.rng)];
  };

  /* ---------- the offset of RWS: four arrows just outside the scope, two ^ under it, at its left and right ends, and two < at its right, at the bottom and at the top (drawn by radar in 12-hud). The antenna goes from one ^ to the other, and only what is between the two < is shown. In OFS the green stick moves them, one of each pair at a time: to the right the left ^ comes in, at most SHUT of the way across, and the right one only moves while the left one is at its end, to the left; up and down the same, < at the bottom and < at the top. So one number for each pair is enough (p.gate.x, y, -1 to 1): above 0 the first one is in, below 0 the second. What is held in LOCK stays, wherever it goes ---------- */
  G.gated = p => p.rmode === 'rws' && !p.gscope && !!p.gate; const SHUT = .75; G.gateAt = p => { const { x, y } = p.gate; return { az0: 2 * SHUT * Math.max(0, x) - 1, az1: 1 + 2 * SHUT * Math.min(0, x), r0: SHUT * Math.max(0, y), r1: 1 + SHUT * Math.min(0, y) }; };      // where the four arrows are, as on the scope
  G.gateOk = (g, az, r) => (g.az0 <= -1 || az >= g.az0) && (g.az1 >= 1 || az <= g.az1) && (g.r0 <= 0 || r >= g.r0) && (g.r1 >= 1 || r <= g.r1); G.inGate = (p, e) => !G.gated(p) || G.gateOk(G.gateAt(p), ...G.scopeAt(p, e));
  G.moveGate = (p, x, y) => { const g = p.gate; g.x = U.clamp(g.x + x, -1, 1); g.y = U.clamp(g.y + y, -1, 1); };

  /* ---------- TWS: the files. A contact is hit when the scan goes over it; the second hit makes a track, with its speed. Between hits the track moves on by itself (dead reckoning); missed for COAST seconds it is thrown away ---------- */
  const TW = G.tracks = new Map(), SEC = 30 * D, PASS = 1.1, COAST = 5, MAX = 10; let of = null, no = 0;
  const T = G.tw = { at: 0, dir: 1, mid: 0, sec: SEC };      // where the scan is, which way it goes, the middle of its sector, half its width: angles off the nose
  G.tracked = (p, e) => { const q = p.player && p.rmode === 'tws' && TW.get(e); return !!q && q.n > 1; };
  const files = (p, dt, beam) => {
    const lim = G.radarOf(p).half - SEC, L = p.lock || (G.tgtLock && TW.has(p.target) ? p.target : null), off = e => U.wrap(Math.atan2(e.pos.x - p.pos.x, p.pos.z - e.pos.z) - p.heading), was = T.at;
    T.mid += U.clamp((L ? U.clamp(off(TW.get(L) || L), -lim, lim) : 0) - T.mid, -.6 * dt, .6 * dt); T.at += T.dir * 2 * SEC / PASS * dt; if (Math.abs(T.at - T.mid) > SEC) { T.dir = Math.sign(T.mid - T.at); T.at = T.mid - T.dir * SEC; }
    for (const [e, q] of TW) { q.t += dt; q.pos.addScaledVector(q.vel, dt); if (!e.alive || e.gone || q.t > (q.n > 1 ? COAST : 2.6) || G.chaffed(e)) TW.delete(e); }
    if (!p.radar) { TW.clear(); return; }
    for (const e of G.planes) { if (e === p || !e.alive) continue; const k = off(e), z = (was - k) * (T.at - k) <= 0; if (!z || Math.abs(was - T.at) > .5 || G.chaffed(e) || !beam(p, e)) continue; let q = TW.get(e); if (!q) { if (TW.size >= MAX) continue; TW.set(e, q = { n: 0, no: 0, t: 9, pos: new V3(), vel: new V3() }); }
      if (q.t > .2) { q.n++; if (q.n === 2) q.no = no = no % 99 + 1; } q.t = 0; q.pos.copy(e.pos); if (q.n > 1) q.vel.copy(e.vel); }
  };

  /* ---------- IRST: a model of the sensor, for the game and not the data of a real one. How far it sees an aircraft: REACH for a hot engine seen from behind in clear thin air, times how hot it is, which side it shows, how much air and weather there is in between and what is behind it.
     It gives a direction. The distance comes only by working it out: while the line of sight turns (the target crosses, or we turn) the estimate gets better; flying straight at each other it never comes ---------- */
  const REACH = 60000, IR = G.irTracks = new Map(); let hold = null, arc = 0, wrong = 0; const was = new V3();
  G.irHeat = e => ((e.eng === false ? .12 : .42 + (e.thr || 0) * .33) + (e.ab ? .9 : 0) + Math.max(0, e.speed / 320 - 1) * .3 + (e.mayday ? .5 : 0)) * (e.T.big ? 1.5 : 1) * (e.T.heli ? .5 : 1) * (e.T.stealth ? .6 : 1);
  G.irRange = (p, e) => {
    a.copy(e.pos).sub(p.pos); const d = a.length() || 1, tail = e.f.dot(a) / d, side = U.lerp(e.ab ? .55 : .33, 1, U.smooth(-.6, .9, tail)), air = U.lerp(.5, 1, U.clamp((p.pos.y + e.pos.y) / 18000, 0, 1)), wet = U.clamp(1 - G.meteo.through(p.pos, e.pos) * 1.6, 0, 1), ground = a.y / d < -.03 ? .75 : 1;
    return REACH * G.irHeat(e) * side * air * wet * ground;
  };
  const sees = (p, e) => { if (e.ground || p.ground || p.rpm < .3) return 0; a.copy(e.pos).sub(p.pos); const d = a.length(); if (a.dot(p.f) < d * Math.cos(G.radarOf(p).half)) return 0; const r = G.irRange(p, e) * (e === p.lock ? 1.15 : 1); return d < r && W.los(p.pos, e.pos) ? r / d : 0; };
  /* the distance it has worked out of the aircraft it holds, or null while it does not know */
  G.irDist = (p, e) => e !== hold || arc < 1.5 * D ? null : e.pos.distanceTo(p.pos) * (1 + wrong * Math.exp(-arc / (5 * D)));
  const heat = (p, tick) => { if (!p.irst) { IR.clear(); return; } if (!tick) return; IR.clear(); for (const e of G.planes) if (e !== p && e.alive && !e.gone) { const s = sees(p, e); if (s > 1) IR.set(e, s); } };
  const range = (p, dt) => { const L = p.irst && p.lock; if (L !== hold) { hold = L || null; arc = 0; wrong = U.rand(.18, .4) * (Math.random() < .5 ? -1 : 1); if (L) was.copy(L.pos).sub(p.pos).normalize(); } if (!L) return; c.copy(L.pos).sub(p.pos).normalize(); arc += Math.min(.1, c.angleTo(was)) + Math.min(.4, Math.hypot(p.w.x, p.w.y)) * .12 * dt; was.copy(c); };

  /* ---------- the cursor of the scope (TDC): its own small stick moves it (G.tdc.x, .y, from 13-ui), and the contact under it is designated, the one that LOCK takes. In BORE there is nothing on the scope to point at: the stick turns the eyes, and the BORE circle with them. On the ground radar it picks a target on the map (mapCursor) ---------- */
  const C = G.tdc = { x: 0, y: 0, az: 0, r: .5, on: false, t: 99, under: null };
  const cursor = (p, dt) => {
    if (p.gscope) return; const live = (p.radar || p.irst) && !p.bore && !!G.subNow(p); C.live = live; if (live && C.on && G.subNow(p) === 'ofs') { G.moveGate(p, C.x * .85 * dt, -C.y * .85 * dt); return; } if (!live) { C.under = null; C.t = 99; if (C.on && p.bore && p.radar) { const L = G.look, v = G.viewNow; if (v === 'cabina' || v === 'insegui') { L.x = v === 'cabina' ? U.clamp(L.x + C.x * 1.1 * dt, -2.7, 2.7) : U.wrap(L.x + C.x * 1.1 * dt); L.y = U.clamp(L.y - C.y * .9 * dt, -1.2, 1.2); } } return; } C.t = C.on ? 0 : C.t + dt;
    if (C.on) { C.az = U.clamp(C.az + C.x * 1.25 * dt, -1, 1); C.r = U.clamp(C.r - C.y * .8 * dt, 0, 1); }
    let t = null, s = .13; for (const e of G.contacts) { const [u, v] = G.scopeAt(p, e), d = Math.hypot((u - C.az) * .62, v - C.r); if (d < s) { s = d; t = e; } }
    if (t && t !== C.under && C.on) { p.target = t; G.tgtLock = true; G.audio.sel(); } C.under = C.t < 15 ? t : null;
  };

  G.mapCursor = (p, dt) => {
    if (of !== p) { of = p; C.az = 0; C.r = .5; C.on = false; } C.live = p.radar && !p.ground; if (!C.live) { C.under = null; C.t = 99; return; } C.t = C.on ? 0 : C.t + dt;
    if (C.on) { C.az = U.clamp(C.az + C.x * 1.25 * dt, -1, 1); C.r = U.clamp(C.r - C.y * .8 * dt, 0, 1); }
    const R = G.radarOf(p).rng, h = p.heading, sh = Math.sin(h), ch = Math.cos(h); let t = null, s = .1; for (const e of G.mapped) { if (!e.alive) continue; const x = e.pos.x - p.pos.x, z = e.pos.z - p.pos.z, d = Math.hypot((x * ch + z * sh) / R - C.az * G.MAPW, (x * sh - z * ch) / R - C.r); if (d < s) { s = d; t = e; } }
    if (t && t !== C.under && C.on) G.takeGround(p, t); C.under = C.t < 15 ? t : null;
  };

  /* who is on the scope now, mode by mode; RWS and BORE are still worked out in radarStep. beam: does the antenna of the first reach the second */
  G.sensors = (p, dt, tick, beam) => {
    if (of !== p) { of = p; TW.clear(); IR.clear(); hold = null; C.az = 0; C.r = .5; C.on = false; T.at = T.mid = 0; no = 0; }
    if (p.rmode === 'tws') { files(p, dt, beam); G.contacts.clear(); for (const [e, q] of TW) if (q.n > 1) G.contacts.add(e); } else if (TW.size) TW.clear();
    heat(p, tick); if (p.irst && tick) { G.contacts.clear(); for (const e of IR.keys()) G.contacts.add(e); } range(p, dt); cursor(p, dt);
  };
}
