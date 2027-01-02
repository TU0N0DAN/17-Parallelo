/* The battle: who flies, who respawns, score, victory. Also the player's stick, autopilot and cameras. */
{
  const U = G.U, W = G.W, fx = G.fx, V3 = THREE.Vector3, Q = THREE.Quaternion, R = U.rand, g0 = 9.81;
  const a = new V3(), b = new V3(), q1 = new Q(), q2 = new Q(), q3 = new Q(), Y = new V3(0, 1, 0), X = new V3(1, 0, 0);

  /* b52: how much of what the computer's side throws at a B-52 counts. Five losses decide a war, so whoever is playing must be the one who tips it */
  G.LEVELS = {
    recluta: { name: TX('Rookie', 'Recluta'), b52: { us: .56, vp: .45 }, pace: 1.8, loss: .65, dmgIn: .3, dmgOut: 1.4, skill: [.1, .4], gang: 1, maxIn: 1, fire: .55, miss: 2.4, radar: false, flak: 2.2, sam: .42, aiErr: 130 },
    veterano: { name: TX('Veteran', 'Veterano'), b52: { us: .48, vp: .45 }, pace: 1.5, loss: .85, dmgIn: .6, dmgOut: 1.15, skill: [.4, .7], gang: 2, maxIn: 1, fire: 1, miss: 1.2, radar: true, flak: 1.5, sam: .75, aiErr: 95 },
    asso: { name: TX('Ace', 'Asso'), b52: { us: .58, vp: .45 }, pace: 1.35, loss: 1, dmgIn: 1, dmgOut: 1, skill: [.7, 1], gang: 3, maxIn: 2, fire: 1.5, miss: .5, radar: true, flak: 1, sam: 1.1, aiErr: 60 }
  };
  G.level = G.LEVELS.recluta;
  G.SIDES = { us: 'USAF', vp: 'VPAF' };
  G.state = 'menu'; G.view = 'insegui'; G.inp = { x: 0, y: 0, fwd: 0, yaw: 0, fire: false, gun: false, drop: false, thr: .8, brk: false, look: false, back: false }; G.look = { x: 0, y: 0, held: false };
  G.zoom = 1; G.zoomShow = 0; G.lean = G.eyeZ = 1;                          // two fingers on the free part of the picture; it stays where they leave it
  G.setZoom = z => { z = U.clamp(z, .45, G.viewNow === 'mirino' ? 4 : G.viewNow === 'laser' ? 8 : G.viewNow === 'cabina' && G.lean > .5 ? G.cockpit.near : 6); if (Math.abs(z - 1) < .04) z = 1; if (Math.abs(z - G.zoom) > .004) { G.zoom = z; G.zoomShow = 1.2; } };
  /* volo: 'libero' = straight roll and pitch, any attitude, nothing levels itself; 'assistito' = banks and levels for you */
  G.opt = Object.assign({ volo: 'libero', vista: 'insegui', gyro: false, flip: false, invert: false, aim: true, sens: 1, pip: true, gfx: 'media', real: true }, U.load('opt', {}));
  /* how much the phone is asked to draw: 2 high, every detail; 1 medium; 0 low and retro. What it turns off: the mirrors' picture (C.rear, 12a-cockpit), glass and crew seen from outside (G.panes, crewM), the slices of the mist (08-plane), how far the trees go (W.updateTrees), how often the inset is drawn again (drawPip), the definition (G.resize) */
  G.fine = () => ({ alta: 2, media: 1 })[G.opt.gfx] || 0;
  /* and what changes little by little, one number for each of Retro, Low, Medium, High. mist: share of the slices of the vapour; sam: seconds the trail of a missile from the ground lasts; inset: how many times a second the small second picture is drawn;
     trees: how far they go, in metres; town: how early the small houses fade into the ground, as a multiple of the usual; plain: water, ice and clouds in their simple form */
  const GFX = { mist: [0, 0, .25, .6], sam: [30, 30, 45, 60], inset: [5, 10, 15, 30], trees: [0, 900, 1600, 2300], town: [2.4, 1.6, 1, 1], plain: [1, 1, 0, 0] }; G.gfx = k => GFX[k][Math.max(0, ['retro', 'bassa', 'media', 'alta'].indexOf(G.opt.gfx))];
  G.shake = 0; G.flash = 0; G.hurtFx = 0; G.hitMark = 0;
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- what can be seen. The search radar (T.scope) looks ahead in a cone, loses whatever flies close to the ground and is blind when
     it is itself down there. Within G.TAG an enemy can be made out by eye; further off it exists on the radar only.
     Helicopters have none of this: only what the crew can see ---------- */
  G.RADAR = { us: { rng: 46300, half: 55 * U.D2R, unit: 1852, u: 'nm', far: 25, div: 5 }, vp: { rng: 20000, half: 55 * U.D2R, unit: 1000, u: 'km', far: 20, div: 4 } };
  G.TAG = 18520; G.ACQ = 1.4; G.LOW = 150; G.contacts = new Set(); G.foil = []; G.gaze = null;
  G.STEALTH = 1500; G.low = p => p.ground || p.pos.y < G.LOW;      // metres above the sea, not above the ground below
  G.inClutter = p => p.ground || p.pos.y < (p.T && p.T.stealth ? G.STEALTH : G.LOW);      // no radar sees it: a stealth aircraft up to 1500 m, any other up to G.LOW. G.low: too low for its own radar to work
  /* IRMAX: 5 nm, as far as a heat seeker's motor carries it. ASE: how far off the nose a target may be for a Sparrow to be steered well, the circle on the scope */
  /* IRC: the ring of the heat seeker, the same in every view: small enough to stay clear of the aircraft seen from behind and to fit the glass in the cockpit. offRing: how far from its centre the player sees a target */
  G.IRC = 6 * U.D2R; G.ircNow = () => G.viewNow === 'cabina' ? 10 * U.D2R : G.IRC; const rg = new V3(), rh = new V3(); G.offRing = (p, e) => { const c = G.viewNow === 'insegui' || G.viewNow === 'cabina' ? G.camPos : p.pos; rg.copy(p.pos).addScaledVector(p.f, 1400).sub(c); rh.copy(e.pos).sub(c); return rg.angleTo(rh); };
  G.IRMAX = 9260; G.ASE = 20 * U.D2R; const nv = new V3(); G.offNose = (p, e) => Math.acos(U.clamp(nv.copy(e.pos).sub(p.pos).normalize().dot(p.f), -1, 1));
  G.sparrow = p => G.fullSet(p) || p.wpn.some(w => w.W.kind === 'radar');      // who can LOCK an aircraft with the radar: the sets of today always, even with no radar missile on the rails
  /* the modern MiGs and Sukhois see out to 35 km, the MiG-21 and the others 20 */
  G.RADAR.mig = Object.assign({}, G.RADAR.vp, { rng: 35000, far: 35, div: 5 }); const MOD = G.alias({ mig29k: 1, mig31: 1, su57: 1, s70: 1 });
  /* the player's set can be turned down: 15 or 5 nm, on the modern MiGs 20 or 10 km */
  const SET = {}; for (const n of [15, 5]) SET[n] = Object.assign({}, G.RADAR.us, { rng: n * 1852, far: n, div: n === 15 ? 3 : 5 }); const SETM = {}; for (const n of [20, 10]) SETM[n] = Object.assign({}, G.RADAR.mig, { rng: n * 1000, far: n, div: n === 20 ? 4 : 5 });
  G.ranges = p => MOD[p.type] ? [35, 20, 10] : p.west ? [25, 15, 5] : null; G.radarOf = p => (p.player && (MOD[p.type] ? SETM : p.west ? SET : 0)[p.rr]) || (MOD[p.type] ? G.RADAR.mig : G.RADAR[p.west ? 'us' : 'vp']);
  const beam = (p, e, wide = 0) => { if (!p.scope || !p.radar || p.rpm < .3 || p.ground || e.ground) return false; const K = G.radarOf(p); b.copy(e.pos).sub(p.pos); const d = b.length(); return d < K.rng && b.dot(p.f) > d * Math.cos(K.half + wide) && !G.inClutter(e) && !G.low(p) && !G.meteo.radar(p.pos, e.pos, e.id) && W.los(p.pos, e.pos); };
  /* for the satellite map: what our aircraft, the player's included, see now or saw within the last KEEP seconds, so that nothing flickers at the edge. Enemy aircraft: by radar, or by eye within EYE metres; targets on the ground: by eye within EYEG,
     or by an SR-71 up in the stratosphere. By eye nothing may stand in between. With each comes how far it is from the nearest of those who see it, as a share of the distance where it fades most (haze, 12-hud) */
  const KEEP = 2, SPOT = new Map(), EYE = 10000, EYEG = 5 * 1852, EYER = 45000, tp = new V3(); let spotT = -1, spotOf = null; G.spotted = p => {
    if (spotOf !== p || G.time < spotT) { SPOT.clear(); spotOf = p; spotT = -1; } if (spotT < 0 || G.time - spotT > .3) { spotT = G.time; const own = G.planes.filter(q => q.side === p.side && q.alive && !q.gone && !q.ground), put = (e, r) => { if (r < 1e9) SPOT.set(e, { t: G.time, r }); };
      for (const e of G.planes) if (e.side === p.foe && e.alive && !e.gone && !e.ground) { let r = 1e9; for (const q of own) { const d = q.pos.distanceTo(e.pos) / EYE; if (d < r && (q === p && G.contacts.has(e) || q !== p && beam(q, e) || d < 1 && W.los(q.pos, e.pos))) r = d; } put(e, r); }
      for (const o of W.objectives) if (o.side === p.foe && !o.dead) { let r = 1e9; tp.set(o.x, o.y + 25, o.z); for (const q of own) { const d = q.pos.distanceTo(tp), k = d < EYEG && W.los(q.pos, tp) ? d / EYEG : q.strato && o.seen ? d / EYER : 1e9; if (k < r) r = k; } put(o, r); } }
    for (const [e, s] of SPOT) if (G.time - s.t > KEEP || (e.T ? !e.alive || e.gone || e.ground || !G.planes.includes(e) : e.dead)) SPOT.delete(e); return SPOT;
  };
  const see = new V3(); G.senses = (p, e) => { const d = e.pos.distanceTo(p.pos); if (p.T.heli) return d < 4200 && a.copy(e.pos).sub(p.pos).dot(G.cam.getWorldDirection(see)) > d * .35 ? 1 : 0; return G.contacts.has(e) || e === p.lock ? 2 : d < G.TAG ? 1 : 0; };
  const BROKEN = TX('Lock Broken!', 'Lock Broken!');      // the only words for a radar LOCK that is lost, whatever broke it
  const unlock = p => { p.lock = null; p.lockT = p.lockOut = 0; p.resetSeek(); }, lockOn = (p, e) => { p.lock = p.target = e; p.lockT = p.lockOut = 0; G.tgtLock = true; p.resetSeek(); };
  let scanT = 0, boreT = 0, boreE = null;
  /* the all-round receiver. A radar that is searching sweeps over us once every PAINT seconds, each with its own timing: its line comes up with the blip, at the angle it had
     in that moment, and stays for SHOW seconds. One that is aiming stays on us, so its line stays too. Only a radar whose turn has come is looked at again */
  const PAINT = 3, SHOW = 2, RW = new Map(); let rwOf = null, rwN = 0; G.rwr = [];
  const rwrStep = (p, dt, tick) => {
    if (rwOf !== p) { rwOf = p; RW.clear(); } for (const q of RW.values()) q.t += dt;
    if (tick) {
      let blip = false; const deaf = p.T.heli || !p.alive || G.inClutter(p), n = ++rwN;
      const paint = (at, aim, sam, on, near) => {
        let q = RW.get(at); if (q) q.n = n; else { if (deaf || (!aim && !on())) return; RW.set(at, q = { at, sam, n, t: U.rand(0, PAINT), seen: false, lock: false }); }      // new: its sweep gets here when it gets here
        if (!aim) { if (q.lock) { q.lock = false; return; } if (q.t < PAINT) return; }
        if (deaf || !on()) { q.lock = false; if (q.t >= PAINT) RW.delete(at); return; }
        if (!(q.seen && q.t < SHOW)) blip = true; const o = at.pos || at; q.t = aim || q.t > PAINT + .3 ? 0 : q.t - PAINT; q.seen = true; q.lock = aim; q.s = near(); q.an = Math.atan2(o.x - p.pos.x, p.pos.z - o.z) - p.heading;
      };
      for (const e of G.planes) if (e !== p && e.alive && e.scope) paint(e, e.side === p.foe && e.radar && e.rmode !== 'tws' && e.seek.kind === 'radar' && e.seek.state >= 2 && e.seek.target === p, false, () => beam(e, p), () => 1 - e.pos.distanceTo(p.pos) / G.radarOf(e).rng);
      if (G.groundFire) for (const g of W.guns) if (g.s.alive && g.kind === 'gbr') { const m = G.AA.sam.scan, d = () => Math.hypot(g.x - p.pos.x, g.y - p.pos.y, g.z - p.pos.z); paint(g, g.side === p.foe && g.t === p, true, () => d() < m && G.groundSees(g, p.pos), () => 1 - d() / m); }
      for (const [k, q] of RW) if (q.n !== n) { q.lock = false; if (!q.seen || q.t >= SHOW) RW.delete(k); }
      if (blip) G.audio.scan();
    }
    G.rwr.length = 0; for (const q of RW.values()) if (q.seen && (q.lock || q.t < SHOW)) G.rwr.push(q);
  };
  const inBore = (p, e) => { const c = b.copy(e.pos).sub(G.gaze ? G.cam.position : p.pos).normalize().dot(G.gaze || p.f); return c > Math.cos(G.BORE) ? c : 0; };
  const radarStep = (p, dt) => {
    const tick = (scanT -= dt) < 0; if (tick) {
      scanT = .15; G.contacts.clear(); G.foil = p.bore ? [] : G.chaffs.filter(o => o.own !== p && beam(p, o) && G.inGate(p, o)); for (const e of G.planes) if (e !== p && e.alive && beam(p, e, e === p.lock ? .09 : 0) && (!p.bore || inBore(p, e) > 0 || e === p.lock) && (e === p.lock || G.inGate(p, e))) G.contacts.add(e);      // in BORE nothing is searched: only what is in the circle
    }
    G.sensors(p, dt, tick, beam); rwrStep(p, dt, tick);
    const L = p.lock; if (L) {
      if (!L.alive) unlock(p);
      else if (G.chaffed(L)) { unlock(p); G.audio.deny(); G.say(BROKEN, 'warn', 2); }      // a real player's
      else if (G.contacts.has(L)) { const t = p.lockT; p.lockOut = 0; p.lockT += dt; if (!G.tgtLock || !p.target || !p.target.alive) { p.target = L; G.tgtLock = true; } if (t < G.ACQ && p.lockT >= G.ACQ) { if (!G.audio.radarLock(p)) { if (L.side === p.foe) G.audio.locked(); else G.audio.sel(); } } }
      else if ((p.lockOut += dt) > .5) {       // off the scope, too low or hidden: back to searching, SCAN or BORE as it was set
        unlock(p); G.audio.deny(); G.say(BROKEN, 'warn', 2); }
    }
    /* BORE: whatever contact comes into the circle is taken by itself */
    if (!p.bore || !p.radar) { boreT = offT = 0; return; } let best = null, bs = 0;
    for (const e of G.contacts) { if (G.chaffed(e)) continue; const c = inBore(p, e), k = c + (e.side === p.foe ? .002 : 0); if (c && k > bs) { bs = k; best = e; } }
    if (best && !p.lock) { boreT = best === boreE ? boreT + dt : 0; boreE = best; if (boreT > .12) { boreT = 0; lockOn(p, best); G.audio.sel(); } } else boreT = 0;
    /* looked at, near enough, in plain sight, but where the antenna cannot turn: it cannot be taken, and a message says why (asked for by Vincenzo) */
    offSaid -= dt; if (!p.lock && !best && !p.ground && tick) offT = offRadar(p) ? offT + .15 : 0; if (offT > .4 && offSaid <= 0) { offT = 0; offSaid = 6; G.audio.deny(); G.say(OUTSIDE, 'warn', 2.6); }
  };
  let offT = 0, offSaid = 0; const OUTSIDE = TX('BORE: target outside the radar field of view', 'BORE: bersaglio fuori dal campo visivo del radar');
  const offRadar = p => G.planes.some(e => { if (e === p || !e.alive || e.ground || !(inBore(p, e) > 0)) return false; b.copy(e.pos).sub(p.pos); const d = b.length(), K = G.radarOf(p); return d < K.rng && b.dot(p.f) <= d * Math.cos(K.half) && !G.inClutter(e) && W.los(p.pos, e.pos); });
  /* ---------- the ground radar (T.gscope: SR-71, F-111 and B-2). It paints a strip of the land ahead, as deep as the range that is set and G.MAPW times as wide to each side;
     hills hide what lies behind them. SELECT picks one of the things it sees, LOCK holds it: then the sight shows how to steer and when to let go ---------- */
  G.MAPW = .62; G.mapped = new Set(); let gscanT = 0; const seenG = new Set(); let gAt = 0;
  const cellOf = (o, s) => o.gc || (o.gc = { o, s, gun: !!s, pos: new V3(o.x, s ? o.y + 4 : o.y, o.z), vel: new V3(), get alive() { return s ? s.alive : !o.dead; } });
  G.mapSees = (p, x, y, z, held) => {
    if (!p.gscope || !p.radar || !p.alive || p.ground || p.rpm < .3) return false; const R = G.radarOf(p).rng, h = p.heading, dx = x - p.pos.x, dz = z - p.pos.z, f = dx * Math.sin(h) - dz * Math.cos(h), s = Math.abs(dx * Math.cos(h) + dz * Math.sin(h));
    return f > 0 && f < R * (held ? 1.05 : 1) && s < Math.min(f * (held ? 3 : 1), R * G.MAPW * (held ? 1.2 : 1)) && !G.meteo.radar(p.pos, nv.set(x, y + 15, z), Math.abs(x + z) % 97) && W.los(p.pos, nv);
  };
  /* what is held is a place that can be hit: of a large target, the piece still standing nearest to its middle */
  const aimAt = c => { if (c.gun) return; let t = null, m = 1e12; for (const s of c.o.parts) if (s.alive && s.kind !== 'pier') { const d = (s.x - c.o.x) ** 2 + (s.z - c.o.z) ** 2; if (d < m) { m = d; t = s; } } if (t) c.pos.copy(G.markOf(t).pos); };
  const ungrab = p => { p.glock = null; p.glockT = p.glockOut = 0; };
  G.takeGround = (p, t) => { if (p.glock && p.glock !== t) ungrab(p); p.gpick = t; aimAt(t); G.audio.sel(); };      // the cursor on the ground radar (11a-radar)
  const mapStep = (p, dt) => {
    G.mapCursor(p, dt);
    if ((gscanT -= dt) < 0) {
      gscanT = .15; G.mapped.clear(); if (p.gscope && p.radar && !p.ground) { for (const o of W.objectives) if (!o.dead && o.side !== p.side && !G.locked(o) && G.mapSees(p, o.x, o.y, o.z)) G.mapped.add(cellOf(o, null)); for (const g of W.guns) if (g.s.alive && g.side !== p.side && G.mapSees(p, g.x, g.y, g.z)) G.mapped.add(cellOf(g, g.s)); }
      if (p.glock) aimAt(p.glock); if (p.gpick && p.gpick !== p.glock && !G.mapped.has(p.gpick)) p.gpick = null;
    }
    const L = p.glock; if (!L) return; if (!L.alive) { ungrab(p); p.gpick = null; return; }
    if (G.mapSees(p, L.pos.x, L.pos.y, L.pos.z, true)) { const t = p.glockT; p.glockOut = 0; p.glockT += dt; if (t < G.ACQ && p.glockT >= G.ACQ) { G.audio.locked(); if (p.T.recon) G.say(TX('Laser on target: friendly LGBs will follow it', 'Laser sul bersaglio: le LGB alleate lo seguono'), 'good', 2.6); } }
    else { const gone = a.copy(L.pos).sub(p.pos).dot(p.f) < 0; if ((p.glockOut += dt) > (gone ? .8 : 4)) { ungrab(p); p.gpick = null; if (!gone) { G.audio.deny(); G.say(BROKEN, 'warn', 2); } } }      // flown over: nothing to say. With the echo gone the inertial platform carries on for four seconds
  };
  const noMap = p => p.radar ? p.ground ? TX('The radar maps the ground only in flight', 'Il radar vede il terreno solo in volo') : TX('No ground target on radar', 'Nessun obiettivo sul radar') : TX('Radar off: tap its screen to turn it on', 'Radar spento: tocca il suo schermo per accenderlo'), refuse = t => { G.audio.deny(); G.say(t, 'info', 2); };
  const pickGround = p => {      // objectives first, then the batteries; nearest first
    const now = performance.now(), l = [...G.mapped].filter(c => c.alive).sort((m, n) => m.gun - n.gun || m.pos.distanceToSquared(p.pos) - n.pos.distanceToSquared(p.pos)); if (!l.length) return refuse(noMap(p));
    if (now - gAt > 7000) seenG.clear(); gAt = now; if (p.gpick) seenG.add(p.gpick); let t = l.find(c => !seenG.has(c)); if (!t) { seenG.clear(); t = l.find(c => c !== p.gpick) || l[0]; } seenG.add(t); if (p.glock && p.glock !== t) ungrab(p); p.gpick = t; aimAt(t); G.audio.sel();
  };
  const lockGround = p => {
    if (p.glock) { ungrab(p); G.audio.notch(); return; } let t = G.tdc.under && G.mapped.has(G.tdc.under) && G.tdc.under.alive ? G.tdc.under : p.gpick && p.gpick.alive && G.mapped.has(p.gpick) ? p.gpick : null;
    if (!t) { let s = 1e9; for (const c of G.mapped) { if (!c.alive) continue; const k = Math.abs(U.wrap(Math.atan2(c.pos.x - p.pos.x, p.pos.z - c.pos.z) - p.heading)) + (c.gun ? .15 : 0); if (k < s) { s = k; t = c; } } }
    if (!t) return refuse(noMap(p)); G.audio.click(); p.glock = p.gpick = t; p.glockT = p.glockOut = 0; aimAt(t);
  };
  /* where the target is, seen from the aircraft: the inertial platform (INS) carries the last fix forward with the aircraft's own velocity, drifting a little; every echo of the ground
     radar pulls it back to the truth. Through a storm the echoes are rough and count less, behind a hill there are none and the platform goes on alone. NV.r: target minus aircraft; NV.v: velocity as the platform feels it */
  const NV = G.ins = { L: null, r: new V3(), v: new V3(), b: new V3(), t: 0 }; const navStep = (p, dt) => {
    const L = p.glock; if (!L || p.glockT < G.ACQ) { NV.L = null; return; } if (NV.L !== L) { NV.L = L; NV.t = 0; NV.r.copy(L.pos).sub(p.pos); NV.b.set(R(-1, 1), 0, R(-1, 1)).multiplyScalar(.8); }
    NV.t += dt; NV.v.copy(p.vel).add(NV.b); NV.r.addScaledVector(NV.v, -dt); if (p.glockOut > 0) return; const s = G.meteo.through(p.pos, L.pos), e = s * .05 * NV.r.length(); a.copy(L.pos).sub(p.pos); if (e > 0) { a.x += (U.noise(NV.t * 2, 1.7) - .5) * e; a.z += (U.noise(NV.t * 2, 8.3) - .5) * e; } NV.r.lerp(a, 1 - Math.exp(-(4 - 3 * s) * dt));
  };
  G.gndLock = p => p.T.recon && p.glock && p.glock.alive && p.glockT >= G.ACQ ? p.glock : null;
  /* radar-assisted release: how far the aircraft's path passes from the target (angle, metres) and how long before the bombs have to go. A stick starts a little early, so that its middle falls on the target.
     Closed form, no simulation: time of fall T from height and climb (gravity 19.6, bombs are pushed down at 6 m/s), throw = v (1 - exp(-k T)) / k with k the drag of the bomb, t = (distance along the path - throw) / v */
  G.assist = p => {
    const L = p.glock, V = NV.v, r = NV.r; if (!L || NV.L !== L || p.glockT < G.ACQ || p.ground) return null; const v = Math.hypot(V.x, V.z); if (v < 30) return null; const fx = V.x / v, fz = V.z / v, dx = r.x, dz = r.z, al = dx * fx + dz * fz, off = dz * fx - dx * fz, w = p.weapon;
    const o = { err: Math.atan2(off, Math.max(al, 1)), off, al, d: Math.hypot(dx, dz), bomb: false, t: 0, run: 0, auto: !!G.auto }; if (w && w.n > 0 && w.W.kind === 'bomb') { const k = w.W.drag || .02, y = V.y - 6, T = (y + Math.sqrt(y * y + 39.2 * Math.max(0, -r.y))) / 19.6; o.bomb = true; o.run = v * (1 - Math.exp(-k * T)) / k; o.t = (al - o.run) / v - .15; } return o;
  };
  /* ---------- laser light on the ground. Two kinds of source: the turret of an F-117 or a B-2 (p.lz), and an SR-71 that holds something on its ground radar. p.lzAt: the same, for an aircraft flown on another phone */
  G.spotOf = p => { const z = !p.alive || p.gone ? null : p.mirror ? p.lzAt : p.lz || (p.glockOut < .8 ? G.gndLock(p) : null); return z && z.alive ? z : null; };
  G.spots = (side, but) => { const l = []; for (const p of G.planes) if (p.side === side && p !== but) { const z = G.spotOf(p); if (z) l.push(z); } return l; };
  /* the light a seeker at pos, looking along dir, can see: the one it is following already, or else the nearest to its axis */
  G.glint = (side, pos, dir, cone, but, max, own) => { let t = null, s = cone; for (const z of G.spots(side, but)) { a.copy(z.pos).sub(pos); const d = a.length(); if (d > max || G.meteo.jam(pos, z.pos, 3)) continue; const k = d < 60 ? 0 : Math.acos(U.clamp(a.dot(dir) / d, -1, 1)); if (k < cone && (k < s || z === own) && W.los(pos, b.copy(z.pos).setY(z.pos.y + 6))) { s = z === own ? -1 : k; t = z; } } return t; };
  /* ---------- coordinates for the bombs that steer by satellite. How far they can be sent: further from high up and at speed, straight ahead better than to the side; not right under the nose either */
  G.reach = (p, th) => { if (G.SCALP.held(p)) return G.SCALP.reach(p, th); if (G.KINZ.held(p)) return G.KINZ.reach(p, th); th = Math.abs(th); return th > 1.9 || p.ground ? 0 : Math.min(16000, (Math.max(0, p.agl) + p.speed * p.speed / 19.6 * .5) * 2.5) * Math.max(.22, .35 + .65 * Math.cos(th)); };
  G.reach0 = p => G.SCALP.held(p) ? G.SCALP.MIN : G.KINZ.held(p) ? G.KINZ.MIN : 250 + p.speed * Math.sqrt(Math.max(0, p.agl) / 4.9) * .3;
  G.inZone = (p, m) => { const dx = m.x - p.pos.x, dz = m.z - p.pos.z, d = Math.hypot(dx, dz), r = G.reach(p, U.wrap(Math.atan2(dx, -dz) - p.heading)); return d < r && d > Math.min(G.reach0(p), r * .8); };
  G.mapUp = false; G.openMap = on => { const p = G.player; on = !!on && !!p && p.alive && !!p.weapon && !!p.weapon.W.gps && p.weapon.n > 0; if (on && p.ground) { G.audio.deny(); G.say(TX('Coordinates: only in flight', 'Coordinate: solo in volo'), 'info', 2); on = false; } if (on) G.satUp = false; if (G.mapUp === on) return; G.mapUp = on; G.mapT = 0; };
  /* the satellite map of the whole theatre (H.sat, 12-hud): the game goes on under it */
  G.satUp = false; G.openSat = on => { const p = G.player; on = !!on && !!p && p.alive && G.state === 'play'; if (on) G.openMap(false); G.satUp = on; };
  /* the points given to the JDAMs have names: ZONE A, then B while a bomb is still on its way to A, and so on; with none in the air it starts again from A. The bombs take the letter of their zone: JDAM A, JDAM A2 */
  G.ZONE = 'ZONE'; G.zones = p => { const l = p.gps ? [p.gps] : []; for (const m of G.missiles) if (m.owner === p && m.zone && !l.includes(m.zone)) l.push(m.zone); return l; };
  G.zoneTag = (m, z) => { const n = z.n[m.k] = (z.n[m.k] || 0) + 1; m.zone = z; m.tag = m.W.short + ' ' + z.L + (n > 1 ? n : ''); };
  G.setGps = (x, z) => {      // from the map: the place touched, or the building next to it. It stays what it is: a point on the ground, it follows nothing
    const p = G.player; let y = W.ground(x, z), s = null, m = 170; if (!p) return false; for (const o of W.objectives) if (!o.dead && o.side !== p.side && o.kind !== 'città') { const d = Math.hypot(o.x - x, o.z - z) * .4; if (d < m) { m = d; s = o; } } if (s) { x = s.x; z = s.z; } else W.near(x, z, 60, q => { if (!q.alive || q.of || q.kind === 'pier') return; const d = Math.hypot(q.x - x, q.z - z); if (d < m) { m = d; s = q; } }); if (s && !s.parts) { x = s.x; z = s.z; } if (G.meteo.gps(p.pos)) { x += R(-150, 150); z += R(-150, 150); } y = W.ground(x, z);      // in a storm the satellites are disturbed: the point lands somewhere near
    const g = { pos: new V3(x, y, z), vel: new V3(), alive: true }; if (!G.inZone(p, g.pos)) { G.audio.deny(); G.say(TX('Out of range: pick a point in the green zone', 'Fuori portata: scegli un punto nella zona verde'), 'warn', 2.2); return false; }
    if (!p.gps || p.gps.pos.distanceTo(g.pos) > 1) { let i = -1; for (const m of G.missiles) if (m.owner === p && m.zone) i = Math.max(i, m.zone.i); g.i = i + 1; g.L = String.fromCharCode(65 + g.i % 26); g.n = {}; g.name = G.ZONE + ' ' + g.L; p.gps = g; }
    G.mapT = .9; G.audio.sel(); G.say(p.gps.name, 'good', 1.8); return true;
  };
  /* ---------- the laser turret of an F-117 and a B-2. It hangs under the belly and turns all the way round, so it can look behind; upwards it stops 75 degrees from
     straight down, measured on the aircraft and not on the horizon: any higher and it would see the wing. PD.at: the piece of ground it is laid on, which it keeps
     whatever the aircraft does; null when it is looking at the sky. In the big picture (view 'laser') a finger moves it, in the small one it looks ahead by itself ---------- */
  const PMAX = 75 * U.D2R, PC = Math.cos(PMAX), PS = Math.sin(PMAX), pe = new V3(), pd = new V3(), pv = new V3(), PD = G.pod = { dir: new V3(0, -.3, -1).normalize(), at: null, pt: new V3(), edge: false, live: false, off: 0, tug: 0, gt: 0, los: 0, back: null, told: false, ses: 0 };      // ses: which time it is that its picture has been opened
  G.podEye = (p, out) => p.at([0, -1.6, -p.T.len * .42], out); G.podFull = () => G.view === 'laser';
  /* a television bomb is the weapon in hand, even if the last one has just left: only then is there a television picture */
  const tvWp = G.tvWp = p => !!p && !!p.weapon && !!p.weapon.W.tv && !p.weapon.W.gps && !p.weapon.W.laser;
  const podOn = G.podOn = p => !!p && p.alive && !!p.laser && !p.ground && !tvWp(p) && (!!p.lz || !!(p.weapon && (p.weapon.W.laser || p.weapon.W.cam) && p.weapon.n > 0) || G.missiles.some(m => m.owner === p && (m.W.laser || m.W.cam)));
  const within = (p, d) => -d.dot(p.u) >= PC - 1e-6, keepIn = (p, d) => { if (within(p, d)) return false; b.copy(d).addScaledVector(p.u, -d.dot(p.u)); if (b.lengthSq() < 1e-8) b.copy(p.f); d.copy(b.normalize()).multiplyScalar(PS).addScaledVector(p.u, -PC).normalize(); return true; };
  const ray = (o, d, out) => { let l0 = 0; const far = o.y > 9000 ? 70000 : 22000; for (let l = 40; l < far; l0 = l, l += 30 + l * .012) if (o.y + d.y * l < W.ground(o.x + d.x * l, o.z + d.z * l)) { for (let i = 0; i < 9; i++) { const m = (l0 + l) / 2; if (o.y + d.y * m < W.ground(o.x + d.x * m, o.z + d.z * m)) l = m; else l0 = m; } out.copy(o).addScaledVector(d, l); return true; } return false; };
  /* is the way free: hills all along, buildings too, except those right beside the target */
  const shine = (o, t) => { const x = t.x - o.x, y = t.y + 6 - o.y, z = t.z - o.z, d = Math.hypot(x, y, z), n = Math.ceil(d / 45); for (let i = 1; i < n; i++) { const k = i / n, X = o.x + x * k, Y = o.y + y * k, Z = o.z + z * k, h = Y - W.ground(X, Z); if (h < -4 && d * (1 - k) > 30 || h < 160 && d * (1 - k) > 120 && W.hitAt(X, Y, Z, 0)) return false; } return true; };
  const podHome = (p, d) => { pv.copy(Math.abs(p.f.y) > .95 ? p.vel : p.f).setY(0).normalize(); const e = U.clamp(Math.atan2(p.agl, 7000), .3, .8); d.copy(pv).multiplyScalar(Math.cos(e)); d.y = -Math.sin(e); keepIn(p, d); };
  const podMax = p => p.T.recon ? 46300 : 15000;          // from the stratosphere the ground is a long way off
  const podWhy = (p, z) => { G.podEye(p, pe); pv.copy(z.pos).sub(pe); const d = pv.length(); return d > podMax(p) ? TX('target too far', 'bersaglio lontano') : !within(p, pv.divideScalar(d)) ? TX('target beyond 75 degrees', 'bersaglio oltre i 75 gradi') : !shine(pe, z.pos) ? TX('line of sight blocked', 'ostacolo in mezzo') : G.meteo.jam(pe, z.pos, 3) ? TX('storm in the way', 'tempesta in mezzo') : ''; };
  const podPick = (p, full, t) => {      // what lies under the cross, a little wider in the small picture
    const c0 = p.gt, lim = full ? .022 / Math.max(1, G.zoom) : .03; let best = null, bs = 1e9; W.near(t.x, t.z, U.clamp(pe.distanceTo(t) * .03, 40, 200), s => {
      if (!s.alive || s.of || s.side !== p.foe || s.kind === 'pier') return; pv.copy(G.markOf(s).pos).sub(pe); const d = pv.length(); if (d > podMax(p) || !within(p, pv.divideScalar(d))) return; const an = Math.acos(U.clamp(pv.dot(PD.dir), -1, 1)); if (an > Math.max(lim, 22 / d)) return;
      const k = an - (s === c0 ? lim * .2 : 0); if (k < bs) { bs = k; best = s; } }); p.gt = best;
  };
  /* where a LGM is going: the laser lock, or what an SR-71 holds on its ground radar; with neither, the place the turret is looking at. Fired without opening the camera, that place is settled in that moment and the camera never moves it afterwards:
     the turret is not held by the shot, it keeps its angle to the aircraft, and the next one goes where it looks by then. Fired from the camera's own picture (live), it goes after the cross moment by moment, as long as that picture stays up; closed, on to the last place it showed.
     A LASER lock made meanwhile takes it like the others. m.aim.src: what is held, followed while the light is on (the radar's to the end), then the last place.
     mark: a place taken without the camera, shown on the ground as LOCK. Never shown the ground (sky), it goes straight on */
  G.camMark = (p, m) => {
    const lz = p.lz && p.lz.alive ? p.lz : null, src = lz || G.gndLock(p) || null, full = G.podFull(); let at = null;
    if (!src) { G.podEye(p, pe); if (!full) podHome(p, PD.dir); if (p.gt && p.gt.alive) at = G.markOf(p.gt).pos.clone(); else if (full && PD.at) at = PD.at.clone(); else { const o = new V3(); if (ray(pe, PD.dir, o)) at = o; } }
    m.target = m.aim = { pos: src ? src.pos.clone() : at || new V3(), dir: PD.dir.clone(), vel: new V3(), alive: true, sky: !src && !at, src, lz: !!lz, name: 'LOCK', mark: !src && !full && !!at, live: !src && full ? PD.ses : 0 };
  };
  G.camAim = m => {
    const p = m.owner, z = m.aim; if (!z) { const L = p.alive && G.gndLock(p); if (L) m.gl = L; return p.alive && p.lz && p.lz.alive ? p.lz : m.gl && m.gl.alive ? m.gl : m.target; }
    if (z.live) {
      if (p.lz && p.lz.alive) { z.src = p.lz; z.lz = true; z.live = 0; z.sky = false; } else if (!p.alive || !G.podFull() || PD.ses !== z.live) z.live = 0;
      else { const at = p.gt && p.gt.alive ? G.markOf(p.gt).pos : PD.at; z.sky = !at; if (at) z.pos.copy(at); else z.dir.copy(PD.dir); }
    }
    const s = z.src; if (s) { if (s.alive && (!z.lz || p.alive && p.lz === s)) { z.pos.copy(s.pos); z.vel.copy(s.vel); } else { z.src = null; z.vel.set(0, 0, 0); } } if (z.sky) z.pos.copy(m.pos).addScaledVector(z.dir, 3000); return z;
  };
  const podStep = (p, dt) => {
    const on = podOn(p), lk = G.look; if (G.podFull()) { if (on) PD.off = 0; else if ((PD.off += dt) > 1.6 || p.ground) G.podView(false); }
    const full = G.podFull(); PD.live = !!p.laser && (on || full); PD.drift = false; if (!PD.live) { PD.at = null; PD.edge = false; if (p.laser) p.gt = null; return; } G.podEye(p, pe); const z = p.lz && p.lz.alive ? p.lz : null, d = PD.dir;
    const eye = G.auto && G.auto.ring && G.auto.eye; if (eye && full) { if ((lk.x || lk.y) && !z) G.auto.eye = false; else if (!z) PD.at = PD.pt.copy(G.auto.ring); }      // the autopilot circles this point: the turret comes back to it until a finger moves it
    if (z) {      // on the target, and it stays there
      if (full && (lk.x || lk.y)) { PD.tug += Math.abs(lk.x) + Math.abs(lk.y); lk.x = lk.y = 0; if (PD.tug > .3) { PD.tug = -4; G.say(TX('Laser on: press LASER to turn it off and move the camera', 'Laser acceso: premi LASER per spegnerlo e muovere la camera'), 'info', 2.4); } }
      if (PD.at) PD.at.lerp(z.pos, 1 - Math.exp(-12 * dt)); else PD.at = PD.pt.copy(z.pos); d.copy(PD.at).sub(pe).normalize(); PD.edge = false; return;
    }
    if (full) {
      PD.tug = 0; if (PD.at) d.copy(PD.at).sub(pe).normalize(); let moved = !PD.at; const drag = !!(lk.x || lk.y);
      if (lk.x || lk.y) { const k = G.PODFOV / 62, az = Math.atan2(d.x, -d.z) + lk.x * k, el = U.clamp(Math.asin(U.clamp(d.y, -1, 1)) + lk.y * k, -1.55, 1.3); lk.x = lk.y = 0; d.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)); moved = true; }
      PD.edge = keepIn(p, d); PD.drift = PD.edge && !drag; if (moved || PD.edge) PD.at = ray(pe, d, PD.pt) ? PD.pt : null;
    } else { podHome(p, d); PD.at = null; PD.edge = false; }      // the small picture always looks ahead at the same angle
    if ((PD.gt -= dt) < 0 || (p.gt && !p.gt.alive)) { PD.gt = .15; const t = full ? PD.at : ray(pe, d, a) ? a.clone() : null; if (t) podPick(p, full, t); else p.gt = null; }
  };
  /* the small picture touched: the turret takes the whole screen; touched again, or VIEW, and everything is as it was before */
  const eyeIn = v => { PD.back = { view: G.view, x: G.look.x, y: G.look.y, zoom: G.zoom, nv: G.nv }; G.view = v; G.look.x = G.look.y = 0; G.zoom = 1; camSnap = true; }, eyeOut = () => { const o = PD.back || { view: G.opt.vista, x: 0, y: 0, zoom: 1, nv: G.nv }; G.view = o.view; G.look.x = o.x; G.look.y = o.y; G.zoom = o.zoom; G.nv = o.nv; PD.back = null; camSnap = true; };
  G.podView = on => {
    const p = G.player; if (on === G.podFull()) return; if (on) {
      if (!podOn(p)) return; G.podEye(p, pe); if (p.lz && p.lz.alive) PD.at = PD.pt.copy(p.lz.pos); else { podHome(p, PD.dir); PD.at = ray(pe, PD.dir, PD.pt) ? PD.pt : null; }
      PD.off = PD.tug = 0; PD.ses++; eyeIn('laser'); if (!PD.told) { PD.told = true; G.say(TX('Drag to move the camera, tap the inset to exit', 'Trascina per muovere la camera, tocca il riquadro per uscire'), 'info', 3.2); }
    } else { eyeOut(); PD.at = null; if (p && !p.lz) podHome(p, PD.dir); }      // out of it: back to where it looks by itself
  };
  /* ---------- the television bomb. Its eye looks along the nose and picks nothing by itself: with its picture on the whole screen (view 'tv') a finger touches a point, and that point
     of the ground or of a building (p.tvp) is where the bomb will go. The point is lost when it leaves the eye's field or something hides it. Once dropped, the picture is the bomb's own.
     The picture never turns away from the nose, so a point can only be one that is in it. Until the release the stick flies the aircraft as always; from then on, with that picture up, the autopilot has the aircraft and the stick is the bomb's (tvSteer): to the sides and down, never up again (m.top). Let go, it keeps its angle and never sinks by itself. A point touched, before or after, is final (m.locked) ---------- */
  const TE = { off: 0, out: 0, told: false }; G.TVFOV = 16; G.tvFull = () => G.view === 'tv';
  /* hyp: the eye of the Kinzhal in flight, whatever weapon is chosen meanwhile (G.KINZ.steer) */
  const tvHas = G.tvHas = p => tvWp(p) && p.alive && !p.ground && p.weapon.n > 0, hyp = () => !!(G.tvBomb ? G.tvBomb.W.hyper : G.pip && G.pip.k === 'tv' && G.pip.m.W.hyper), tvFly = G.tvFly = () => hyp() || tvWp(G.player) && (!!G.tvBomb || !!(G.pip && G.pip.k === 'tv')); G.tvOn = p => tvHas(p) || !!p && p.alive && tvFly();
  G.tvView = on => { if (on === G.tvFull()) return; const p = G.player; if (!on) { if (hyp() && G.tvBomb) G.KINZ.back(G.tvBomb); eyeOut(); if (TE.auto && G.auto === TE.auto) G.auto = null; TE.auto = null; return; } if (!G.tvOn(p)) return; eyeIn('tv'); TE.off = 0; if (!TE.told && !tvFly()) { TE.told = true; G.say(TX('Tap where the bomb should go. Tap the inset to exit', 'Tocca il punto dove mandare la bomba. Tocca il riquadro per uscire'), 'info', 3.4); } };
  const sight = (o, d, hit) => {      // the ground, or the building standing in front of it, along d
    if (!ray(o, d, hit)) return false; const L = hit.distanceTo(o);
    for (let l = Math.max(40, L - 2500); l < L; l += 6) { const x = o.x + d.x * l, y = o.y + d.y * l, z = o.z + d.z * l; if (y - W.ground(x, z) < 200 && W.hitAt(x, y, z, 0)) { hit.set(x, y, z); break; } }
    return true;
  };
  /* is that place inside the picture? The same lens as the main camera's in this view */
  const inTv = (p, at) => { p.at([0, -1.6, -p.T.len * .42], pv); pv.subVectors(at, pv); const f = pv.dot(p.f), A = G.cam.aspect, t = Math.tan(G.TVFOV * U.D2R / 2) / Math.max(1, A / 1.9) * 1.03; return f > 0 && Math.abs(pv.dot(p.r)) < f * t * A && Math.abs(pv.dot(p.u)) < f * t; };
  G.tvTap = (o, d) => {      // o, d: the eye and the way the finger points
    const p = G.player, m = tvFly() ? G.tvBomb : null; if (m ? m.locked || m.nosig : !tvHas(p) || tvFly()) return; const no = t => { G.audio.deny(); G.say(t, 'warn', 1.8); }, hit = new V3(); if (!sight(o, d, hit)) return no(TX('Tap a point on the ground', 'Tocca un punto a terra'));
    if (m && m.W.hyper) { G.KINZ.aim(m, hit); G.audio.sel(); return; } if (hit.distanceTo(o) > 15000) return no(TX('Point too far', 'Punto troppo lontano')); if (!m && !inTv(p, hit)) return no(TX('TV: point outside the camera', 'TV: punto fuori dalla camera')); if (m) { m.target = { pos: hit, vel: new V3(), alive: true }; m.way = null; m.locked = true; G.audio.sel(); return; } p.tvp = { pos: hit, vel: new V3(), alive: true }; TE.out = 0; G.audio.sel();
  };
  /* m.top: the highest the bomb can look. At the release it is the angle it left with, or the horizon if it left nose up; every time the stick lowers it, that is the new one */
  const tvSteer = (m, x, y, dt) => {
    if (m.locked || m.nosig || m.t < .3) return; if (Math.abs(y) < .08) y = 0; if (Math.abs(x) < .08) x = 0; if (!m.hand) { if ((x || y) && m.t < 1.2) return; m.hand = true; }      // the stick was still flying the aircraft: first it comes back to the middle, or a second goes by
    if (!m.way) return;
    const az = Math.atan2(m.way.x, -m.way.z) + x * .5 * dt, el = U.clamp(Math.asin(U.clamp(m.way.y, -1, 1)) + y * .55 * dt, -1.5, m.top); m.top = el; m.way.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
  };
  const tvStep = (p, dt) => {
    if (tvWp(p) && p.weapon.n <= 0 && !tvFly()) p.nextFull();
    const has = tvHas(p); if (G.tvFull()) { if (!tvFly()) { if (TE.auto && G.auto === TE.auto) G.auto = null; TE.auto = null; } else if (!TE.auto && !G.auto) TE.auto = G.auto = { h: p.heading, alt: Math.max(p.pos.y, W.ground(p.pos.x, p.pos.z) + 300) }; G.look.x = G.look.y = 0; if (has || tvFly()) TE.off = 0; else if ((TE.off += dt) > .4) G.tvView(false); }
    const t = p.tvp; if (!t) return; if (!has) { p.tvp = null; return; } TE.out = inTv(p, t.pos) && W.los(p.pos, t.pos) ? 0 : TE.out + dt; if (TE.out > .6) { p.tvp = null; if (!tvFly()) { G.audio.deny(); G.say(TX('TV: point outside the camera', 'TV: punto fuori dalla camera'), 'warn', 2); } }
  };
  /* one button, two jobs: LASER with a LGB in hand or from the turret's picture, GPS/INS with a JDAM or a MOAB. With no building under the cross the light goes on the ground itself */
  const spot = (p, full) => { let at = full && PD.at ? PD.at.clone() : null; if (!full) { const o = new V3(); G.podEye(p, pe); if (ray(pe, PD.dir, o)) at = o; } return at ? { pos: at, vel: new V3(), alive: true } : null; };
  G.designate = () => { const p = G.player, full = G.podFull(), w = p && p.alive && G.state === 'play' && p.weapon; if (!p || !p.alive || G.state !== 'play' || (!full && !w) || (p.lz || full ? false : !w.W.gps && !w.W.laser && !w.W.cam)) return; if (!full && w.W.gps) G.openMap(!G.mapUp); else if (p.lz) { p.lz = null; G.audio.notch(); G.say(TX('Laser off', 'Laser spento'), 'info', 1.6); } else {
    const no = t => { G.audio.deny(); G.say(t, 'warn', 2.2); }; if (p.ground) return no(TX('Laser: only in flight', 'Laser: solo in volo')); const t = p.gt && p.gt.alive ? G.markOf(p.gt) : spot(p, full); if (!t) return no(TX('Laser: no ground point at center', 'Laser: nessun punto a terra al centro')); const y = podWhy(p, t); if (y) return no('Laser: ' + y);
    p.lz = t; PD.los = PD.tug = 0; G.audio.locked(); G.say(TX('Laser on: stays on target while the camera sees it', 'Laser acceso: resta sul bersaglio finché la camera lo vede'), 'good', 3); } };
  const laserStep = (p, dt) => {      // cut at once by the 75 degrees, or by whatever comes in between; a storm too. The turret then goes back to where it looks by itself
    if (G.mapUp && (!p.weapon || !p.weapon.W.gps || p.weapon.n <= 0 || p.ground || (G.mapT > 0 && (G.mapT -= dt) <= 0))) G.openMap(false);
    const z = p.lz; if (!z) return; if (!z.alive) { p.lz = null; return; } let y = ''; G.podEye(p, pe); if (p.ground || !within(p, pv.copy(z.pos).sub(pe).normalize())) y = TX('target beyond 75 degrees', 'bersaglio oltre i 75 gradi'); else if ((PD.los -= dt) <= 0) { PD.los = .1; y = podWhy(p, z); }
    if (y) { p.lz = null; PD.at = null; podHome(p, PD.dir); G.audio.deny(); G.say(TX('Laser lost: ', 'Laser interrotto: ') + y, 'warn', 2.6); }
  };
  const ready = () => { const p = G.player; return p && p.alive && (p.T.scope || p.T.gscope) && G.state === 'play' ? p : null; };
  G.BORE = 6 * U.D2R;
  /* MODE on an SR-71: from the ground radar to the air one and back */
  /* RANGE: 25, 15, 5 nm (35, 20, 10 km on the modern MiGs), OFF, and round again */
  const radarSaid = p => G.say(p.gscope ? p.radar ? TX('RADAR ON: ground targets ahead show up', 'RADAR ON: si vedono gli obiettivi a terra davanti') : TX('RADAR OFF: no ground targets', 'RADAR OFF: niente obiettivi a terra') : p.radar ? TX('RADAR ON: you see contacts, SAMs spot you sooner', 'RADAR ON: vedi i contatti, i SAM ti vedono prima') : TX('RADAR OFF: no contacts, SAMs spot you later', 'RADAR OFF: niente contatti, i SAM ti vedono più tardi'), p.radar ? 'good' : 'info', 2.4);      // only on and off are announced, not the range
  G.cycleRange = () => { const p = ready(); const l = p && G.ranges(p); if (!l) return; const was = p.radar, i = Math.max(0, l.indexOf(p.rr)); if (!p.radar) { p.rr = l[0]; p.radar = true; } else if (i === 2) { p.radar = false; unlock(p); ungrab(p); G.contacts.clear(); } else p.rr = l[i + 1]; scanT = gscanT = 0; G.audio.notch(); if (p.radar !== was) radarSaid(p); };
  const noPower = p => { if (!p.dmg.elec) return false; G.audio.deny(); G.say(TX('No power: radar dead', 'Manca corrente: radar spento'), 'warn', 2); return true; };
  G.toggleRadar = () => { const p = ready(); if (!p || noPower(p)) return; p.rpow = !p.rpow; unlock(p); ungrab(p); G.contacts.clear(); gscanT = 0; if (p.rmode !== 'irst' || p.gscope || !p.rpow) radarSaid(p); G.audio.notch(); };
  /* the modes: the Mode key goes round them (nextRMode), and after the last one it switches the set off: OFF, then the first again. The cursor, the offset (the four arrows, moveGate in 11a-radar) and the range: nextRSub goes round them, setRange and stepRange set the range. The old Range key did it one step at a time (cycleRange: still here, G.OLDKEYS) */
  const RSAID = { rws: TX('RWS: the radar searches ahead', 'RWS: il radar cerca davanti a te'), tws: TX('TWS: searches and keeps track of up to 10 aircraft', 'TWS: cerca e intanto segue fino a 10 aerei'), bore: TX('BORE: look at a contact and the radar takes it', 'BORE: guarda un contatto e il radar lo prende da solo'), irst: TX('IRST: infrared, the radar is silent', 'IRST: infrarosso, il radar tace') };
  G.setRMode = m => { const p = ready(); if (!p || noPower(p) || !G.rmodes(p).includes(m) || (m === G.rmodeOf(p) && p.rpow)) return; if (p.T.gscope) { if ((m === 'gnd') !== p.gscope) G.toggleBore(); p.rpow = true; return; } const t = p.lock; unlock(p); G.contacts.clear(); scanT = 0; p.rmode = m; p.rpow = true; if (t) p.target = t; G.audio.notch(); G.say(RSAID[m], 'info', 2.4); };
  G.nextRMode = () => { const p = ready(), l = p ? G.rmodes(p) : []; if (!p) return; const n = p.rpow ? l[l.indexOf(G.rmodeOf(p)) + 1] : l[0]; if (n) G.setRMode(n); else G.toggleRadar(); };
  G.nextRSub = () => { const p = ready(), l = p ? G.rsubs(p) : []; if (!l.length) return; G.rsub = l[(l.indexOf(G.subNow(p)) + 1) % l.length]; G.audio.notch(); };
  G.setRange = n => { const p = ready(), l = p && G.ranges(p); if (!l || !l.includes(n)) return; p.rr = n; p.rpow = true; scanT = gscanT = 0; G.audio.click(); };
  G.stepRange = d => { const p = ready(), l = p && G.ranges(p); if (!l) return; const i = Math.max(0, l.indexOf(p.rr)), n = l[U.clamp(i - d, 0, l.length - 1)]; if (n === l[i]) G.audio.deny(); else G.setRange(n); };      // d: 1 further, -1 nearer
  G.toggleBore = () => { const p = ready(); if (p && p.T.scope && p.T.gscope) { unlock(p); ungrab(p); p.gpick = null; G.contacts.clear(); G.mapped.clear(); p.airR = !p.airR; p.radar = true; scanT = gscanT = 0; G.audio.notch(); return; } if (!p || !G.sparrow(p)) return; p.bore = !p.bore; scanT = 0; if (p.bore && !p.radar) p.radar = true; G.audio.notch(); G.say(p.bore ? TX('BORE: look at a contact and the radar takes it', 'BORE: guarda un contatto e il radar lo prende da solo') : TX('RWS: the radar searches ahead', 'RWS: il radar cerca davanti a te'), 'info', 2.4); };
  /* LOCK: the contact picked with Select, otherwise the one nearest the nose; pressed again it lets go and the radar is back in SCAN */
  G.pressLock = () => {
    const p = ready(); if (p && p.gscope) return lockGround(p); if (!p || !p.airR && !G.sparrow(p)) return; const no = t => { G.audio.deny(); G.say(t, 'info', 2); }; if (p.lock) { const n = p.rmode === 'tws' && G.tgtLock && p.target !== p.lock && G.contacts.has(p.target) ? p.target : null; if (n) { G.audio.click(); lockOn(p, n); return; } unlock(p); p.bore = false; G.audio.notch(); return; } if (!p.rpow) return no(TX('Radar off: tap its screen to turn it on', 'Radar spento: tocca il suo schermo per accenderlo')); if (p.bore && ![...G.contacts].length && offRadar(p)) return no(OUTSIDE);      // TWS: with another track chosen LOCK goes over to it
    let t = G.tdc.under && G.contacts.has(G.tdc.under) ? G.tdc.under : G.tgtLock && G.contacts.has(p.target) && !G.chaffed(p.target) ? p.target : null; if (!t) { let s = 1e9; for (const e of G.contacts) { if (G.chaffed(e)) continue; a.copy(e.pos).sub(p.pos).normalize(); const k = Math.acos(U.clamp(a.dot(p.f), -1, 1)) + (e.side === p.foe ? 0 : .15); if (k < s) { s = k; t = e; } } }
    if (!t) return no(G.low(p) && !p.irst ? TX('Too low: the radar only sees ground clutter', 'Troppo basso: il radar vede solo il terreno') : p.irst ? TX('IRST: nothing warm enough in sight', 'IRST: nessuna fonte di calore in vista') : TX('No radar contact', 'Nessun contatto sul radar')); G.audio.click(); lockOn(p, t);
  };

  const HOME = { us: { x: -3400, z: 9000 }, vp: { x: 3200, z: -5500 } };
  const lerpSkill = () => R(G.level.skill[0], G.level.skill[1]);
  const theTu = () => G.YEARS[W.year].tu;
  G.resolveType = (t, y) => t === 'tu' ? (y ? G.YEARS[y].tu : theTu()) : t;

  /* ---------- spawning: everyone takes off, MiGs and Tupolevs from Vinh, the Americans from Nakhon Phanom ---------- */
  const gate = key => { const B = W.BASE[key], d = Math.cos(B.out) > 0 ? -1 : 1; return { B, d, z: B.z - d * 1430 }; };       // d: which way along z they roll
  const atGate = (p, g) => p.alive && p.ground && Math.abs(p.pos.x - g.B.x) < 70 && Math.abs(p.pos.z - g.z) < 620;
  const blocked = side => { const g = gate(side); return G.planes.some(p => !p.player && !p.human && atGate(p, g)); }, queue = side => G.player && G.player.side === side && atGate(G.player, gate(side)) ? 2 : 0;   // with the player waiting at the start, others line up ahead
  const lineUp = (type, side, slot, ai) => {
    const g = gate(side), T = G.TYPES[type], lane = T.big ? 0 : slot & 1 ? 13 : -13, p = new G.Plane(type, { safe: 2 }); p.place(g.B.x + lane, g.B.y + T.gear, g.z + g.d * slot * 92, g.B.out, 0); p.ground = true; p.gearK = 1; p.thr = 0;
    new G.AI(p, Object.assign({ skill: lerpSkill(), home: HOME[side], lane }, ai)); return p;
  };
  const spawn = (type, side, pos, hdg, speed, ai) => { const p = new G.Plane(type, { safe: 1 }); p.place(pos[0], pos[1], pos[2], hdg, speed); p.flown = true; new G.AI(p, Object.assign({ skill: lerpSkill(), home: HOME[side] }, ai)); return p; };
  const over = (x, z, h) => Math.max(h, W.ground(x, z) + 700);
  const mix = (...l) => { let r = Math.random(); for (const [t, k] of l) if ((r -= k) < 0) return t; return l[0][0]; };
  const aMig = () => W.snow ? mix(['u_mig29', .5], ['u_f16', .35], ['u_su25', .15]) : W.iraq ? mix(['mig29k', .5], ['su57', .23], ['mig21', .27]) : W.year === 1972 ? mix(['mig21', .65], ['mig19', .2], ['mig17', .15]) : Math.random() < .4 ? 'mig17' : 'mig21', aFox = () => W.snow ? mix(['r_mig29k', .4], ['r_su57', .4], ['r_mig31', .1], ['r_su25', .1]) : W.iraq ? mix(['f16', .35], ['f15', .25], ['f18', .2], ['f35', .1], ['f22', .1]) : Math.random() < .84 ? 'f4' : 'f105';      // whatever each side sends up in this theatre. Not the Su-S70: it carries nothing for another aircraft
  G.sent = () => [...(W.snow ? ['u_mig29', 'u_f16', 'u_su25', 'r_mig29k', 'r_su57', 'r_mig31', 'r_su25'] : W.iraq ? ['mig29k', 'su57', 'mig21', 'f16', 'f15', 'f18', 'f35', 'f22'] : W.year === 1972 ? ['mig21', 'mig19', 'mig17', 'f4', 'f105'] : ['mig21', 'mig17', 'f4', 'f105']), G.vip(), G.resolveType('tu'), G.RESCUE.us, G.RESCUE.vp].filter((t, i, l) => l.indexOf(t) === i);      // all those the computer may send up here, to get them ready
  const fighter = (side, slot = 0, hold = .3, near) => {
    const us = side === 'us', type = us ? aFox() : aMig(), ai = { role: 'fighter', prefer: Math.random() < (us ? .3 : .7) ? 'bomber' : null, hold };
    const p = near ? spawn(type, side, [near.x + R(-1100, 1100), over(near.x, near.z, near.y + R(-200, 500)), near.z + R(-600, 600)], near.h, 250, ai) : lineUp(type, side, slot, ai); if (type === 'f105') p.wi = 1; return p;
  };
  /* bombers aim at a block of the city, not always at the same square */
  const block = o => { if (o.kind !== 'città') return o; const a1 = R(0, 6.28), r1 = Math.sqrt(Math.random()) * .8; return { name: o.name, kind: o.kind, side: o.side, y: o.y, x: o.x + Math.cos(a1) * o.rx * r1, z: o.z + Math.sin(a1) * o.rz * r1, get dead() { return o.dead; } }; };
  /* in the war only the B-52 (the AC-130) and the people go for the battle's objective; the computer's other American bombers hunt the guns and missile sites, so that the objectives are not all used up by the second battle */
  const gunMark = g => ({ name: g.name, kind: 'gun', side: g.side, x: g.x, y: g.y, z: g.z, get dead() { return !g.s.alive; } });
  G.pickObjective = (side, city = .5, vip) => {
    if (G.mode === 'battaglia' && side === 'vp') { if (vip) { const g = WAR.goal; return g && !g.dead ? block(g) : null; } const l = W.guns.filter(q => q.side === 'vp' && q.s.alive); return l.length ? gunMark(U.pick(l)) : null; }
    if (inSea()) { const c = G.seaGoal(side === 'us' ? 'vp' : 'us'), s = c && c.parts.find(q => q.alive); return s ? { name: c.name, kind: 'ship', side, x: s.x, y: 12, z: s.z, get dead() { return !s.alive; } } : null; }
    const l = W.objectives.filter(o => o.side === side && !o.dead && !G.locked(o)); if (!l.length) return null; const base = l.filter(isBase); if (G.mode === 'battaglia' && base.length && Math.random() < .6) return U.pick(base); const c = l.find(o => o.kind === 'città'); return c && Math.random() < city ? block(c) : block(U.pick(l)); };
  const bomber = (side, near, slot = 0, big, hold = 0) => {
    const us = side === 'us', B = W.BASE[side], type = us ? big ? G.vip() : U.pick(W.snow ? ['r_su25', 'r_tu95'] : W.iraq ? ['f117', 'b2'] : ['f105', 'f111']) : theTu(), T = G.TYPES[type]; let o = G.pickObjective(us ? 'vp' : 'us', big ? .7 : .2, big); if (!o) return null; for (let i = 0; i < 6 && Math.hypot(o.x - B.x, o.z - B.z) < 9000; i++) o = G.pickObjective(us ? 'vp' : 'us', big ? .7 : .2, big);
    if (inSea()) { const d = Math.hypot(o.x - B.x, o.z - B.z) || 1, k = 20000 / d, x = U.clamp(o.x - (o.x - B.x) * k, 3000 - W.BX, W.BX - 3000), z = U.clamp(o.z - (o.z - B.z) * k, W.MID - W.BZ + 3000, W.MID + W.BZ - 3000); near = { x, z, y: 1900, h: Math.atan2(o.x - x, z - o.z) }; }      // against the ships: already in the air, on course for them, because a big one turns too wide to find them
    const ai = { role: 'bomber', alt: T.tfr ? 200 : T.big ? R(2300, 3100) : R(1300, 1900), obj: o, hold }, p = near ? spawn(type, side, [near.x, over(near.x, near.z, near.y + (near.up === undefined ? 400 : near.up)), near.z], near.h, T.vMil * .85, ai) : lineUp(type, side, slot, ai), w = p.wpn[0]; if (!big) w.n = Math.min(w.n, T.big ? 36 : type === 'f105' ? 18 : 12); return p;
  };
  /* one B-52 (over Iraq one AC-130) in the air at a time, whoever flies it. The computer's never takes off from the ground (the player's AC-130 can): it is already flying over the American base, heading for the objective */
  const over52 = () => { const B = W.BASE.us, g = WAR.goal || W.city; return { x: B.x, z: B.z, y: 2600, h: Math.atan2(g.x - B.x, B.z - g.z), up: 0, near: Math.hypot(g.x - B.x, g.z - B.z) < 9000 }; };
  const up52 = () => G.planes.some(p => p.type === G.vip() && p.alive && !p.gone), first52 = () => { if (up52()) return false; const at = over52(), p = bomber('us', at, 0, true); if (p && at.near) p.ai.round = true; if (p) G.guard(p); return !!p; };      // too close for a run: it goes out first and comes back
  /* the escort of the battle's bomber, whoever flies it: two fighters of its side (ward in 10-ai). With a bomber just launched (b) those missing are already flying beside it; afterwards, when one is lost, the nearest free one takes its place */
  const GUARD = 2, fast = (t, v) => G.TYPES[t].vAB > v.T.vMil * 1.2;
  G.guard = b => {
    const v = b || G.planes.find(p => p.type === G.vip() && p.side === 'us' && p.alive && !p.gone && !p.mayday && !p.ground && p.agl > 150); if (!v) return;
    const own = p => p.side === 'us' && p.alive && !p.gone && !p.mayday && !p.mirror && !p.player && p.ai && p.ai.role === 'fighter', l = G.planes.filter(p => own(p) && p.ai.charge === v), d = p => p.pos.distanceToSquared(v.pos), free = G.planes.filter(p => own(p) && !p.ai.ward && p.ai.away && fast(p.type, v) && (!b || d(p) < 8e7)).sort((p, q) => d(p) - d(q));
    while (l.length < GUARD) {
      let p = free.shift(); const s = l.some(q => q.ai.post === 1) ? -1 : 1; if (!p) { if (!b) return; let t = aFox(); for (let i = 0; i < 20 && !fast(t, v); i++) t = aFox(); const sh = Math.sin(v.heading), ch = Math.cos(v.heading), x = v.pos.x + ch * s * 380 - sh * 120, z = v.pos.z + sh * s * 380 + ch * 120; p = spawn(t, 'us', [x, over(x, z, v.pos.y + 110), z], v.heading, v.speed, { role: 'fighter' }); if (t === 'f105') p.wi = 1; }
      p.ai.ward = v; p.ai.post = s; p.ai.tgt = p.target = null; p.ai.tt = 0; l.push(p);
    }
    /* those of the battle before are left without a bomber: out of everybody's sight the ones too many go home */
    if (b) { const near = p => Math.min(...G.planes.filter(q => (q.player || q.human) && q.alive).map(q => q.pos.distanceTo(p.pos)), 1e9); const all = G.planes.filter(own); let n = all.length - 4; for (const p of all.filter(q => !l.includes(q) && q.ai.away && near(q) > 12000)) if (n-- > 0) p.gone = true; }
  };
  /* the server has moved to this phone (13b-net): one of the computer's aircraft gets a pilot here, and the war its judge */
  G.adopt = p => {
    const s = p.side, T = p.T, vip = p.type === G.vip(), foe = s === 'us' ? 'vp' : 'us', big = p.ai && p.ai.role === 'bomber', o = { skill: lerpSkill(), home: HOME[s], lane: U.clamp(p.pos.x - W.BASE[s].x, -13, 13) }; p.trigger = p.dropping = p.human = false; p.ammo = T.gun ? T.gun.n : 0; p.lock = null; p.resetSeek(); if (p.mayday && !p.mdRoll) p.mdRoll = 1;
    if (T.heli) { const w = q => q.ph === 'terra' && q.side === s && !q.h && !q.player, l = G.pilots.filter(w).sort((m, n) => m.pos.distanceToSquared(p.pos) - n.pos.distanceToSquared(p.pos))[0], h = new G.HeliPilot(p, l || { ph: '' }); if (l) l.taken = h; else h.st = 'casa'; p.att.p = p.att.r = p.att.y = 0; return; }
    new G.AI(p, big ? Object.assign(o, { role: 'bomber', alt: T.tfr ? 200 : T.big ? R(2300, 3100) : R(1300, 1900), obj: G.pickObjective(foe, vip ? .7 : .2, vip) }) : Object.assign(o, { role: 'fighter', prefer: Math.random() < .5 ? 'bomber' : null }));
  };
  G.takeWar = () => { G.sp = clocks(); if (G.over) { if (!(G.overT > 0)) G.overT = .05; } else if (inWar() && WAR.goal && WAR.goal.dead) judge(WAR.goal); };
  /* mid-air starting points, facing the other side */
  const AIR = { us: { x: -4300, y: 2600, z: 10800, h: .16 }, vp: { x: 3600, y: 2300, z: -300, h: -1.75 } };
  G.spawnPlayer = (type, start) => {
    G.releaseMe(); type = G.resolveType(type); if (type === G.vip()) for (const e of G.planes) if (e.type === type && e.ai && e.ai.role !== 'drone') e.gone = true;      // the player takes over from the one in the air
    const T = G.TYPES[type], side = T.side; if (G.side !== side) { G.side = side; G.raze = RAZE(side); if (!inWar() && !inRace()) for (const e of G.planes) if (!e.mirror && e.ai && e.ai.role !== 'rescue') e.gone = true; if (G.ui) G.ui.sided(side); } const vip = type === G.vip() && G.mode === 'battaglia'; if (vip && !(T.broad && start === 'pista')) start = 'volo'; const p = G.player = new G.Plane(type, { player: true, safe: 5, fit: G.cfg && G.cfg.fit, cam: G.cfg && G.cfg.cam, navy: start === 'nave' && !!T.navy && !!W.cat() }), q = vip ? over52() : T.broad ? { x: -4500, y: 2500, z: -8000, h: .23 } : AIR[side], seat = G.net.on ? G.net.me : 0;      // seat: in a game with others nobody starts on top of somebody else
    const home = start === 'gialam' && side === 'vp' ? 'gl' : side, B = W.BASE[home]; if (start === 'gialam') start = 'pista';
    if (T.heli) {                                         // from a pad, a landing zone, the LHA Carrier, or already on the way to the trail
      const L = side === 'us' && W.gen.lz.find(o => o.name.slice(3).toLowerCase() === start), k = start === 'lha' && side === 'us' && W.lhaPad(2);
      if (L || k) { const [x, z] = k ? [k.x, k.z] : L.pads[seat]; p.place(x, W.ground(x, z) + T.gear, z, 0, 0); p.ground = true; p.flown = false; p.eng = false; p.rpm = 0; p.safe = 1e9; G.inp.thr = 0; }
      else if (start !== 'volo') { const [x, z] = B.pads[[2, 3, 0, 1, 4, 5, 6, 7][seat]]; p.place(x, B.y + T.gear, z, B.out, 0); p.ground = true; p.flown = false; p.eng = false; p.rpm = 0; p.safe = 1e9; G.inp.thr = 0; }
      else { const t = side === 'us' ? W.gen.trail : W.gen.column, h = Math.atan2(t.x - B.x, B.z - t.z), d = Math.hypot(t.x - B.x, t.z - B.z), k = Math.max(.12, 1 - 2300 / d), x = U.lerp(B.x, t.x, k), z = U.lerp(B.z, t.z, k); p.place(x, W.ground(x, z) + 110, z, h, 42); p.flown = true; p.gearDn = !T.rgear; p.gearK = T.rgear ? 0 : 1; G.inp.thr = .5; }
    }
    else if (start === 'nave' && W.cat()) { const k = W.cat(); p.place(k.x, k.y + T.gear, k.z, 0, 0); p.ground = true; p.flown = false; p.naval = true; p.arrest = 'pronto'; p.gearK = 1; p.safe = 1e9; p.eng = false; p.rpm = 0; G.inp.thr = 0; }
    else if (start !== 'volo' && T.navy !== 2) { const g = gate(home); p.place(g.B.x, g.B.y + T.gear, g.z + g.d * seat * 92, g.B.out, 0); p.ground = true; p.flown = false; p.gearK = 1; p.safe = 1e9; p.eng = false; p.rpm = 0; G.inp.thr = 0; }
    else { const s = T.navy === 2 && W.cat(); if (s) { p.naval = true; p.place(s.x, 2300, s.z + 2500, -1.35, 240); } else p.place(q.x + seat * 160, over(q.x + seat * 160, q.z, T.big ? 2900 : T.tfr ? 900 : q.y), q.z, q.h, T.broad ? 125 : T.big ? 230 : 255); p.flown = true; p.gearDn = false; p.gearK = 0; G.inp.thr = .8; }
    if (T.big && !T.broad) p.wi = -1; p.call = 0; G.inp.brk = false; G.inp.flap = 0; G.lever(p, G.inp.thr); G.playerType = type; G.auto = null; G.nv = ''; G.gunAt = null; G.mapUp = false; G.satUp = false; gearT = 0; camSnap = true; G.view = G.opt.vista; G.zoom = 1; G.deadT = 0; G.pip = null; G.stick = null; G.bombCam = null; G.look.x = G.look.y = 0; PD.at = PD.back = null; PD.live = false; if (G.gyro) G.gyro.centre(); if (G.onSpawn) G.onSpawn(p); return p;
  };
  /* the throttle lever, 0 to 1. At zero the engine is cut; from 90% the afterburner lights. The air brakes, which on the ground are the brakes of the wheels, have a key of their own, Brake (G.toggleBrake), on or off */
  G.lever = (p, v) => {
    p.eng = v > .004 && p.fuel > 0 && !G.FAIL.allOut(p); if (p.T.heli) { p.ctrl.coll = !p.eng ? -1 : v < .42 ? (v - .42) / .42 : v > .58 ? (v - .58) / .42 : 0; p.ctrl.brake = 0; p.ab = false; p.thr = U.clamp(.55 + .45 * p.ctrl.coll, 0, 1); return; }
    p.ctrl.brake = G.inp.brk ? 1 : 0; p.flap = p.T.heli ? 0 : G.inp.flap || 0; p.thr = U.clamp((v - .01) / .89, 0, 1); p.ab = !!p.T.ab && !G.FAIL.noAb(p) && v >= .9 && p.rpm > .85; p.abk = .45 + .55 * U.clamp((v - .9) / .1, 0, 1); };

  const orders = secs => {
    const T = G.player.T, us = G.side === 'us', g = WAR.goal, V = G.vipName(), il = TX('the ', W.iraq ? 'l’' : 'il '), ship = G.seaGoal(G.side); if (ship) G.say(TX('Mission ' + (WAR[G.side] + 1) + ' of ' + WAR.n + ': sink the ', 'Missione ' + (WAR[G.side] + 1) + ' di ' + WAR.n + ': affonda ') + ship.name, 'radio', secs); if (!g) return; if (G.onBrief) G.onBrief();
    let t = G.vipFree() ? (us ? TX('Destroy ', 'Distruggi ') : TX('Defend ', 'Difendi ')) + g.name : us ? TX('Destroy ', 'Distruggi ') + g.name + TX(' without losing ', ' senza perdere ') + il + V : TX('Shoot down ', 'Abbatti ') + il + V + TX(' before it destroys ', ' prima che distrugga ') + g.name;
    if (T.heli) t += TX(' and recover downed pilots', ' e recupera i piloti abbattuti');
    G.say(TX('Battle ', 'Battaglia ') + WAR.battle + ': ' + t, 'radio', secs); if (G.open('vp')) G.say(us ? TX('Defend ' + W.BASE.us.name + ' Air Base', 'Difendi la base di ' + W.BASE.us.name) : TX('You can now destroy ' + W.BASE.us.name + ' Air Base', 'Ora puoi distruggere la base di ' + W.BASE.us.name), us ? 'warn' : 'good', secs);
  };
  G.orders = orders;
  const tally = () => ({ kills: 0, big: 0, objs: 0, blds: 0, hits: 0, missiles: 0, bombs: 0, deaths: 0, ejects: 0, score: 0, rounds: 0, saved: 0 }), clocks = () => ({ us: { f: 12, b: R(30, 40), k: 0, h: 6 }, vp: { f: 12, b: R(24, 40), k: 0 } });
  const RAZE = side => (side === 'us' ? { recluta: 1.95, veterano: 1.8, asso: 1.5 } : { recluta: 1.15, veterano: 1.45, asso: 1.7 })[G.levelKey];
  G.start = o => {
    G.warShow = 0;
    const T = G.TYPES[G.resolveType(o.type, o.year)]; if (o.mode === 'duello' && (T.big || T.heli)) o.mode = 'battaglia';
    G.tut.stop(); G.clear(); G.cfg = o; G.side = o.side; G.mode = o.mode; G.level = G.LEVELS[o.level]; G.levelKey = o.level; W.reset(o.year);
    G.force = { us: 100, vp: 100 }; G.time = 0; G.over = null; G.wave = 0; G.waveT = 2; G.stats = tally();
    G.sp = clocks(); G.raze = RAZE(o.side); G.groundFire = o.mode === 'battaglia' || o.mode === 'mare'; G.state = 'play'; if (G.net.begin) G.net.begin(); if (!G.tour) G.newTour(); G.tour.online = !!G.net.on; WAR.start(o);
    G.spawnPlayer(o.type, o.start);
    if (G.net.client) { /* a guest: the war is already there, on the host's phone, and its orders come with it (13b-net) */ }
    else if (o.mode === 'battaglia' || o.mode === 'aria' || o.mode === 'mare') {
      const foe = o.side === 'us' ? 'vp' : 'us', air = o.start === 'volo';
      const less = s => inWar() && s === 'us' ? 1 : 0;      // two more are on their way with the bomber (G.guard)
      for (let i = 0; i < 2 - less(o.side); i++) fighter(o.side, i + 1, 2.2 - i * 1.6, air && AIR[o.side]); for (let i = 0; i < 3 - less(foe); i++) fighter(foe, i, 3 - i * 1.3, air && AIR[foe]); if (air && !(inSea() && o.side === 'vp')) bomber('vp', AIR.vp); if (inWar()) { first52(); orders(6.5); } else if (inSea()) orders(6.5);
    } else if (o.lesson !== undefined) G.tut.begin(o.lesson);      // a mission of the tutorial (11b-tutorial): free flight with something to do
    else if (o.mode === 'libero') { drones(); G.say(TX('Free flight: unlimited ammo, nobody shoots', 'Volo libero: munizioni infinite, nessuno spara'), 'radio', 5); }
    else G.say(TX('Dogfight: ever larger waves', 'Duello: ondate sempre più numerose'), 'radio', 5);
    if (G.net.on) G.net.begun();
  };
  /* targets for practice, circling between the home field and the front */
  const drones = () => { const us = G.side === 'us', H = AIR[G.side], D = [[us ? theTu() : G.vip(), 2600], [(us ? ['mig21', 'mig29k', 'u_mig29'] : ['f4', 'f16', 'r_mig29k'])[W.th], 2100], [(us ? ['mig21', 'su57', 'u_f16'] : ['f4', 'f15', 'r_su57'])[W.th], 1700]]; D.forEach(([t, y], i) => { const x = H.x - 2600 + i * 2600, z = H.z - 3700 + i * 700, p = spawn(t, G.TYPES[t].side, [x, Math.max(y, W.ground(x, z) + 600), z], i * 2, G.TYPES[t].broad ? 120 : 210, { role: 'drone' }); p.ai.update = function () { G.level2d(this.p, this.p.heading + .32, Math.max(y, G.ahead(this.p, 9) + 400), .5); this.p.thr = .62; }; }); };
  G.clear = () => { for (const p of G.planes) p.dispose(); G.planes.length = 0; G.resetWeapons(); fx.reset(); G.player = null; G.pip = null; G.stick = null; G.flash = 0; G.shake = 0; };

  /* ---------- the war, battle by battle ----------
     A battle has one objective on the ground, drawn by lot among those still standing on the other side of the line (never the city). The Americans win it by destroying it, the others by
     shooting down one B-52 (over Iraq one AC-130). What is destroyed stays destroyed. With n battles won (3, 5 or 10) the Americans may destroy the city, the others the American air base
     (hangars, tower and radar): whoever does it has won the war. Until then those two cannot be touched */
  const WAR = G.war = { n: 3, us: 0, vp: 0, battle: 1, goal: null, done: false, why: '', next: null }, LENGTHS = [3, 5, 10, 25, 50, 100];      // Air Superiority ('aria') uses the same counters for the aircraft each side has shot down: no objective, no B-52, and the war is won at 25, 50 or 100
  const isBase = o => o.side === 'us' && (o.kind === 'hangar' || o.kind === 'radar'), baseParts = () => W.objectives.filter(isBase);
  const inWar = () => G.mode === 'battaglia', inAir = G.inAir = () => G.mode === 'aria', inSea = G.inSea = () => G.mode === 'mare', inRace = () => inAir() || inSea();
  /* Naval missions ('mare'): each side goes after the other's convoys (W.convoys), one after the other, and the first to have sunk n of them has won. The same counters as Air Superiority. The mission of a side is the first enemy convoy still afloat */
  G.seaGoal = side => inSea() ? W.convoys[side === 'us' ? 'vp' : 'us'].find(o => !o.dead) || null : null;
  const sunk = o => {
    const foe = o.side === 'us' ? 'vp' : 'us', l = W.convoys[o.side]; if (!inSea() || G.over || !l.includes(o)) return; WAR[foe] = l.filter(q => q.dead).length;
    if (WAR[foe] >= WAR.n) { if (!G.net.client) warWon(foe, G.sideName(foe) + TX(': ' + WAR.n + ' convoys sunk', ': ' + WAR.n + ' convogli affondati')); } else if (foe === G.side) { mark('battles'); if (G.player) orders(6); }
  };
  G.open = side => inWar() && WAR[side] >= WAR.n;      // that side may now end the war
  /* in Ukraine the capital waits for the other city: Odessa first, then Kyiv (W.nextCity, 05-sites) */
  G.locked = o => !!o && inWar() && (o.kind === 'città' ? !G.open('us') || o !== W.nextCity() || !!G.over && !WAR.done : isBase(o) && (!G.open('vp') || !!G.over && !WAR.done));
  /* the objective worth a yellow mark at any distance: the battle's one, and whichever of the two last ones can be destroyed. In free flight the city */
  G.prime = o => G.tut.on ? o === G.tut.goal : inWar() ? o === WAR.goal || (o.kind === 'città' || isBase(o)) && !G.locked(o) : inSea() ? o === G.seaGoal(G.side) : o.kind === 'città' && !inAir();
  G.baseLeft = () => { const l = baseParts(); return l.length ? l.reduce((s, o) => s + o.left, 0) / l.length : 0; };
  let warnedAt = -9; G.warLocked = o => { const t = performance.now() / 1000; if (G.over || t - warnedAt < 8) return; warnedAt = t; G.say((o.kind === 'città' ? o.name : TX(W.BASE.us.name + ' Air Base', 'La base di ' + W.BASE.us.name)) + TX(': can only be destroyed after ', ': si può distruggere solo dopo ') + (o.kind === 'città' && o !== W.nextCity() ? W.nextCity().name : WAR.n + TX(' battles won', ' battaglie vinte')), 'warn', 3); };
  /* the lot: indices in W.objectives, which come out the same on every phone. Not the column beside the American base: it would be gone before anybody could come */
  const lot = fresh => { if (WAR.us >= WAR.n) return { i: W.objectives.indexOf(W.nextCity()), rebuild: false }; const all = W.objectives.filter(o => o.side === 'vp' && o.kind !== 'città' && Math.hypot(o.x - W.BASE.us.x, o.z - W.BASE.us.z) > 10000), up = all.filter(o => !o.dead), pool = up.length && !fresh ? up : all, l = pool.length > 1 ? pool.filter(o => fresh || o !== WAR.goal) : pool; return { i: W.objectives.indexOf(U.pick(l)), rebuild: !fresh && !up.length }; };
  WAR.start = o => { WAR.n = LENGTHS.includes(o.war) ? o.war : 3; WAR.us = WAR.vp = 0; WAR.battle = 1; WAR.done = false; WAR.why = ''; WAR.next = null; WAR.last = null; WAR.goal = o.mode === 'battaglia' && !G.net.client ? W.objectives[lot().i] : null; };
  /* between phones */
  WAR.pack = rebuild => [WAR.n, WAR.us, WAR.vp, WAR.battle, W.objectives.indexOf(WAR.goal), WAR.done ? 1 : 0, WAR.why, rebuild ? 1 : 0];
  WAR.unpack = a => { if (!Array.isArray(a)) return; WAR.n = LENGTHS.includes(a[0]) ? a[0] : 3; WAR.us = a[1] | 0; WAR.vp = a[2] | 0; WAR.battle = a[3] | 0; WAR.goal = W.objectives[a[4]] || (inRace() ? null : WAR.goal); WAR.done = !!a[5]; WAR.why = String(a[6] || '').slice(0, 90); };
  /* everything stands again. back (an index in W.objectives): the war goes on and only that objective has been rebuilt, the rest stays as it was */
  const rebuild = back => {
    const o = W.objectives[back], down = []; if (o) G.structs.forEach((s, i) => { if (!s.alive && s.obj !== o) down.push(i); }); W.reset(W.year); if (G.markReset) G.markReset();
    if (down.length) { WAR.replay = true; try { for (const i of down) W.kill(G.structs[i], null, true); } finally { WAR.replay = false; } }
  };
  /* for a phone that comes back to a game with others (13b-net): only what is in down has fallen, the rest stands */
  G.standing = down => { W.reset(W.year); if (G.markReset) G.markReset(); WAR.replay = true; try { for (const i of down) if (G.structs[i]) W.kill(G.structs[i], null, true); } finally { WAR.replay = false; } };
  const battleWon = (side, why) => { WAR[side]++; WAR.why = why; finish(side); };
  const warWon = (side, why) => { WAR.done = true; WAR.why = why; finish(side); };
  const judge = o => {
    if (o === W.city) { if (G.open('us')) warWon('us', W.CITY.name + TX(' is destroyed', ' è distrutta')); }
    else if (o.kind === 'città') { if (G.open('us')) { WAR.why = o.name + TX(' is destroyed', ' è distrutta'); finish('us'); } }      // the city before the last: a battle won, but the count is already full
    else if (isBase(o)) { if (G.open('vp') && baseParts().every(q => q.dead)) warWon('vp', TX(W.BASE.us.name + ' Air Base is destroyed', 'La base di ' + W.BASE.us.name + ' è distrutta')); }
    else if (o === WAR.goal) battleWon('us', TX('Target destroyed: ', 'Obiettivo distrutto: ') + o.name);
  };

  /* ---------- the pilot: a point for each aircraft brought down, each ground target destroyed, each man brought home, five for a battle won and ten for the one that wins the war; one less for each death without ejecting.
     They are counted in G.tour and added when the player leaves the game (payTour), to one of two profiles: single player (solo) or online (net), each with its own level.
     Level 1 lasts 25 points, level 2 fifty, level 3 seventy-five and so on, up to 10. Every level is 1 G more before the sight goes. Free flight does not count ---------- */
  const BLANK = () => ({ air: 0, ground: 0, rescues: 0, deaths: 0, ejects: 0, friendly: 0, battles: 0, last: 0, online: false }), sums = t => t.air + t.ground + t.rescues - t.deaths - (t.friendly | 0) + t.battles * 5 + t.last * 10;
  G.pilot = Object.assign({ solo: 0, net: 0 }, U.load('pilot', null)); G.tour = null; const mine4 = () => G.tour && G.tour.online ? 'net' : 'solo';
  G.rank = (k = mine4()) => G.rankOf(G.pilot[k]); G.rankOf = have => { let l = 1; while (l < 10 && have >= 25 * l) have -= 25 * l++; return { l, have, need: l < 10 ? 25 * l : 0 }; };
  G.newTour = () => { G.tour = BLANK(); };
  const mark = G.mark = (k, n = 1) => { if (G.tour && G.mode !== 'libero') G.tour[k] += n; };
  G.tourPoints = () => G.tour ? sums(G.tour) : 0;
  G.payTour = (t = G.mode !== 'libero' && G.tour) => { const old = t && (G.tour = t) && G.rank(); G.tour = null; U.save('tour', null); if (!t) return null; const k = t.online ? 'net' : 'solo', sum = sums(t), from = G.pilot[k], c = G.pilot.sum = Object.assign({}, G.pilot.sum); for (const q of ['air', 'ground', 'rescues', 'deaths', 'ejects', 'battles', 'last']) c[q] = (c[q] | 0) + (t[q] | 0); c.missions = (c.missions | 0) + 1; G.pilot[k] = Math.max(0, G.pilot[k] + sum); U.save('pilot', G.pilot); return { t, k, sum, was: old.l, now: G.rank(k).l, from, to: G.pilot[k] }; };
  /* the app may be closed without a word: what has been earned so far is put aside, and added the next time it opens (13-ui) */
  G.keepTour = () => { if (G.tour && G.state !== 'menu' && G.mode !== 'libero') U.save('tour', G.tour); }; addEventListener('pagehide', G.keepTour); document.addEventListener('visibilitychange', () => { if (document.hidden) G.keepTour(); });
  /* blackout and redout: not the G itself but the time spent beyond what the pilot can take; the G makes it come on faster, up to a limit. Off with G.opt.real (arcade) */
  G.TOL = 5; G.strain = 0; const strain = dt => {
    const p = G.player; if (!G.opt.real || !p || !p.alive) { G.strain = 0; return; } const l = G.rank().l, g = p.gload, up = g - G.TOL - l, dn = -g - 1 - l, w = up > 0 ? up : dn > 0 ? dn : -1, s = up > 0 ? 1 : -1, v = Math.min(.3, .06 * (1 + w * .4));
    if (w >= 0 && G.strain * s >= 0) G.strain = s * Math.min(1, Math.abs(G.strain) + v * dt); else { const q = Math.max(0, Math.abs(G.strain) - (w >= 0 ? .35 + v : .35) * dt); G.strain = Math.sign(G.strain) * q; }
  };

  /* ---------- what happens when things die ---------- */
  /* a side wears
     down for a while: the weaker it is, the longer it takes to send up new aircraft */
  const drain = (side, v) => { if (inWar() || inRace()) G.force[side] = Math.max(15, G.force[side] - v); }, slack = side => 1 + (1 - G.force[side] / 100) * 1.3;
  /* 'F-4 [AIM-9] MiG-21': who brought down whom, and with what; in a game with others, the names of the people. The one line where the type of an enemy is named, once it is down */
  const HOW = { razzi: G.WPN.rkt.short, schegge: 'BLAST', atomica: 'NUKE', contraerea: 'FLAK', scontro: 'CRASH' }, called = p => p.player && G.net.on && G.net.nick ? G.net.nick() : p.nick || p.T.name;
  G.shotWith = (v, q) => { const h = v.lastHit; if (!h || !h.how) return q && q.T && q.T.gun ? q.T.gun.short || 'GUN' : 'GUN'; return h.how === 'cannone' ? q && q.T && q.T.gun && q.T.gun.short || 'GUN' : HOW[h.how] || (/^[a-z]/.test(h.how) ? 'GUN' : h.how); };
  const tally2 = (v, by) => { const h = v.lastHit, q = by || (h && v.age - h.t < 25 ? h.by : null); return q ? (q.T ? called(q) : /^SAM/.test(q.name) ? 'SAM' : 'AAA') + ' [' + G.shotWith(v, q) + '] ' + called(v) + (v.crit || v.mayday ? ' (MAYDAY)' : '') : null; };
  /* somebody's aircraft sent into MAYDAY counts as brought down there and then, for whoever did it; what becomes of it later adds nothing (v.downed) */
  const credit = (v, by) => {
    if (by.side === v.side) { mark('friendly'); if (v.alive || !(v.type === G.vip() && v.flown)) G.say(tally2(v, by) + TX(', friendly', ', alleato'), 'warn', 4); G.hitMark = .5; }
    else { G.stats.kills++; mark('air'); if (v.T.big) G.stats.big++; G.stats.score += v.T.big ? 500 : v.T.heli ? 100 : 250; G.say(tally2(v, by), 'good', 4); G.audio.radio(); G.hitMark = .5; }
  };
  G.onMayday = (v, by) => { if (v.downed || by === v) return; v.downed = by; if (G.net.on) G.net.mayday(v, by); if (by.player) credit(v, by); };
  G.onKill = (v, by, how) => {
    by = by || v.downed; const told = v.downed;
    const cost = v.T.big ? 9 : v.player ? 7 : v.T.heli ? 4 : v.wpn[0] && v.wpn[0].W.kind === 'bomb' ? 8 : 6; drain(v.side, cost);
    if (inAir() && !G.over && !G.net.client && v.flown) { const h = v.lastHit, q = by && by !== v ? by : h && v.age - h.t < 25 ? h.by : null; if (q && q.side && q.side !== v.side && ++WAR[q.side] >= WAR.n) warWon(q.side, G.sideName(q.side) + TX(': ' + WAR.n + ' aircraft shot down', ': ' + WAR.n + ' aerei abbattuti')); }
    const vip = v.type === G.vip() && !inRace(); if (vip && v.flown && inWar() && !G.over) { const h = v.lastHit, bad = q => q && (q.side !== v.side || q.player || q.human), foe = bad(by) || (h && bad(h.by) && v.age - h.t < 25); if (foe) { G.warHit('b52'); G.say(v.T.name + TX(' shot down', ' abbattuto'), G.side === 'us' ? 'danger' : 'good', 4); if (!G.net.client && !G.vipFree()) battleWon('vp', v.T.name + TX(' shot down', ' abbattuto')); } }
    if (by && by.player && by !== v && !told) credit(v, by);
    else if (v.player) { G.stats.deaths++; if (how !== 'eject') mark('deaths'); G.diedAt = performance.now(); camSnap = true; G.deadT = G.mode === 'duello' ? (v.wreck ? 40 : 3) : 1e6; G.deadPos = v.pos.clone(); G.fellAt = 0; G.deadWhy = how === 'eject' ? v.whim ? TX('You ejected from a sound aircraft: it counts as a death', 'Ti sei lanciato da un aereo sano: conta come una morte') : TX('You ejected', 'Ti sei lanciato') : how === 'schianto' ? (v.belly ? TX('Gear-up landing', 'A terra senza carrello') : TX('You crashed', 'Ti sei schiantato')) : how === 'tornado' ? TX('A tornado got you', 'Ti ha preso un tornado') : how === 'scontro' ? TX('Mid-air collision', 'Collisione in volo') : v.strayed ? TX('Lost outside the combat zone', 'Perso fuori dalla zona di combattimento') : how === 'esploso' ? TX('Your aircraft exploded', 'Il tuo aereo è esploso') : how === 'atomica' ? TX('You were caught in the shockwave', 'Sei stato travolto dall’onda d’urto') : by && by.type ? TX('Shot down by an enemy aircraft', 'Abbattuto da un aereo nemico') : by && (by.name === 'AAA' || by.kind) ? TX('Shot down by AAA', 'Abbattuto dall’AAA') : by && by.name ? TX('Shot down by a SAM', 'Abbattuto da un SAM') : TX('Aircraft lost', 'Aereo perduto'); if (how !== 'eject') G.say(G.canEject() ? G.deadWhy + ': EJECT!' : G.deadWhy, 'danger', 4); G.audio.silence(); }
    else if ((inWar() || inRace()) && !vip && !(told && told.player)) G.say(tally2(v, by) || (v.side === G.side ? TX('We lost a ', 'Perso un nostro ') + v.name : TX('Enemy aircraft shot down', 'Abbattuto un aereo nemico')), v.side === G.side ? 'warn' : 'info');
  };
  G.onObjective = (o, src) => {
    if (WAR.replay) return; drain(o.side, o.value * 2.2); const mine = src && src.player && o.side !== G.side; if (mine) mark('ground'); else if (src && src.player) mark('friendly');      // our own can be destroyed too, and it costs a point
    if (o.kind === 'città') { if (mine) G.stats.objs++; G.stats.score += mine ? 1500 : 0; G.say(o.name + TX(' is destroyed', ' è distrutta'), o.side === G.side ? 'danger' : 'good', 5); if (inWar() && !G.over && !G.net.client) judge(o); return; } if (mine) { G.stats.objs++; G.stats.score += 600; }
    G.say((o.side === G.side ? TX('We lost: ', 'Abbiamo perso: ') : TX('Target destroyed: ', 'Obiettivo distrutto: ')) + o.name, o.side === G.side ? 'danger' : 'good', 4); if (mine) G.audio.radio(); if (inWar() && !G.over && !G.net.client) judge(o); sunk(o);
  };
  const AAK = { gbr: 1, sam: 1, aaa: 1, zsu: 1, ir: 1 };
  G.onStructKilled = (s, src) => { if (s.kind === 'pier' || s.side === 'no') return; const mine = src && src.player && s.side !== G.side; if (src && src.player && (AAK[s.kind] || s.kind === 'parked' || s.kind === 'truck')) mark(mine ? 'ground' : 'friendly'); if (mine && s.gun) G.say(s.gun.name === 'SAM' ? TX('SAM destroyed', 'SAM distrutto') : s.gun.name === 'GBR' ? TX('GBR radar destroyed', 'Radar GBR distrutto') : TX('AAA destroyed', 'AAA distrutta'), 'good', 1.8); else if (mine && s.kind === 'truck') G.say(TX('Truck destroyed', 'Camion distrutto'), 'good', 1.4); drain(s.side, AAK[s.kind] ? .5 : s.kind === 'parked' ? .6 : .045); if (mine) { G.stats.blds++; G.stats.score += AAK[s.kind] || s.kind === 'parked' ? 60 : s.kind === 'truck' ? 40 : 12; } };
  /* a pilot brought home flies again: his side gets some of its strength back */
  G.onSaved = (P, how) => {
    const own = P.player || P.mine; if (G.mode === 'battaglia') G.force[P.side] = Math.min(100, G.force[P.side] + (own ? 6 : 4));
    if (how === 'tuo') { G.stats.saved++; mark('rescues'); G.stats.score += own ? 600 : 400; G.say(own ? TX('Your pilot is safe! +600 points', 'Il tuo pilota è salvo! +600 punti') : TX('Pilot rescued! +400 points', 'Pilota in salvo! +400 punti'), 'good', 4); G.audio.radio(); }
    else if (P.player) { G.stats.score += 150; G.say(TX('Aboard! The helicopter is taking you back to base', 'A bordo! L’elicottero ti riporta alla base'), 'good', 4); G.audio.win(); }
    else if (P.side === G.side) { if (P.mine) G.say(TX('Your pilot has been recovered', 'Il tuo pilota è stato recuperato'), 'info'); };
  };
  /* a B-52 or Gia Lam has been hit: the plate with the state of the war comes up for a few seconds */
  G.warShow = G.warB = G.warC = 0; G.warHit = what => { if (G.mode !== 'battaglia' || G.state !== 'play' || G.over) return; G.warShow = 4.5; if (what === 'base') G.warC = 1.6; else G.warB = 1.6; };      // which half of the plate blinks: the left one the American base, the right one the city, and the defenders' for a B-52
  G.onPlayerHit = d => { G.hurtFx = Math.min(1, G.hurtFx + .25 + d / 60); G.shake = Math.min(1.4, G.shake + d / 40); G.audio.hit(); if (navigator.vibrate) try { navigator.vibrate(25); } catch (e) { /* not allowed here */ } };
  /* the moment the wheels touch down at home the aircraft has everything again: fuel, ammunition, repairs, and for a B-52 one atomic bomb */
  G.onLand = (p, base) => {
    if (!p.player) return; p.gearDn = true; if (base !== p.side) { G.say(base ? TX('This is an enemy base: take off again', 'Questa è una base nemica: riparti') : TX('On the ground. Resupply is at your base', 'A terra. Il rifornimento è alla tua base'), 'info', 2.6); return; }
    const T = p.T, used = p.hp < T.hp * .995 || p.fuel < .97 || p.ammo < (T.gun ? T.gun.n : 0) || p.flares < T.flares || p.chaffs < T.flares || p.wpn.some(w => w.n < w.max); if (!used) { G.say(TX('Landed', 'Atterrato'), 'good', 2); return; }
    p.load(); p.resetSeek(); for (const [i, w] of p.wpn.entries()) if (p.wi < 0 && !T.big && i === 0 && w.n) p.wi = 0; const nk = p.wpn.find(w => w.k === 'nuke'); G.say(nk ? TX('Fully resupplied, with ', 'Rifornito di tutto, con ') + nk.n + ' NUKE' : TX('Resupplied: fuel, weapons and repairs', 'Rifornito: carburante, armi e riparazioni'), 'good', 4); G.audio.sel(); G.audio.servo(.7);
  };
  /* the undercarriage lever */
  /* the Flap key: 20%, 40%, off */
  G.nextFlap = () => { const p = G.player; if (!p || !p.alive || p.T.heli || G.state !== 'play') return; G.inp.flap = ((G.inp.flap || 0) + 1) % 3; G.audio.notch(); if (navigator.vibrate) try { navigator.vibrate(15); } catch (e) { /* not allowed here */ } };
  G.toggleBrake = () => { const p = G.player; if (!p || !p.alive || p.T.heli || G.state !== 'play') return; G.inp.brk = !G.inp.brk; G.audio.notch(); if (G.inp.brk) G.audio.airbrake(p); if (navigator.vibrate) try { navigator.vibrate(15); } catch (e) { /* not allowed here */ } };
  G.toggleGear = () => {
    const p = G.player; if (!p || !p.alive || G.state !== 'play' || (p.T.heli && !p.T.rgear)) return; if (p.ground) { G.audio.deny(); G.say(TX('Gear locked: you are on the ground', 'Carrello bloccato: sei a terra'), 'info', 1.8); return; }
    if (!p.gearDn && !p.T.heli && p.speed > p.T.vGear) { G.audio.deny(); G.say(TX('Too fast for the gear: slow below ', 'Troppo veloce per il carrello: scendi sotto ') + Math.round(p.T.vGear * 3.6) + ' km/h', 'warn', 2.4); return; }
    if (p.dmg.gear === 1) { G.audio.deny(); G.say(TX('Gear jammed', 'Carrello bloccato'), 'warn', 2); return; } if (p.gearDn && p.dmg.hyd > G.FAIL.HYD) { G.audio.deny(); G.say(TX('No pressure to raise the gear', 'Manca pressione per chiudere il carrello'), 'warn', 2.4); return; }      // without pressure it still falls down by its own weight, slowly
    p.gearDn = !p.gearDn; gearT = 0; G.audio.servo(1.7); if (navigator.vibrate) try { navigator.vibrate(20); } catch (e) { /* not allowed here */ }
  };
  G.shakeAt = (x, y, z, s) => { const d = Math.hypot(x - G.camPos.x, y - G.camPos.y, z - G.camPos.z); if (d < 700 * s) G.shake = Math.min(1.6, G.shake + s * .5 * (1 - d / (700 * s))); };
  G.onNuke = n => { const d = Math.hypot(n.x - G.camPos.x, n.y - G.camPos.y, n.z - G.camPos.z); const own = n.src === G.player; G.flash = Math.max(G.flash, U.clamp(1.25 - d / 26000, own ? .5 : 0, 1)); if (own) G.bombCam = null; if (G.opt.pip && n.src === G.player) G.pip = { k: 'nuke', n, t: 0, ang: Math.atan2(G.camPos.x - n.x, G.camPos.z - n.z) + .5 }; };
  G.nukeFront = (n, r) => { const A = n.air || 1;      // air: how far it reaches in the sky, against the atomic bomb
    for (const p of G.planes) { if (!p.alive || p.mirror || n.hit.has(p)) continue; const d = Math.hypot(p.pos.x - n.x, p.pos.y - n.y, p.pos.z - n.z); if (d > r) continue; n.hit.add(p); const own = n.src === p || (n.src && n.src.mirror) ? null : n.src;
      if (d < 1700 * A) { p.safe = 0; p.hp = 0; p.die(own, 'atomica'); } else if (d < 3500 * A) p.hurt(p.T.hp * .8 * (1 - (d / A - 1700) / 1800) / (p.player ? G.level.dmgIn : .55), own, 'atomica'); if (p.player && p.alive && (A === 1 || d < 8000 * A)) { const e = d / A; G.shake = U.clamp(2.2 - e / 5200, .3, 1.8); p.w.x += R(-.3, .3) * U.clamp(1.4 - e / 5000, 0, 1); p.w.z += R(-1, 1) * U.clamp(1.4 - e / 5000, 0, 1); if (d < 8000) G.say(TX('Shockwave!', 'Onda d’urto!'), 'danger', 2); } }
  };

  /* ---------- director ---------- */
  const count = (side, big) => { let n = 0; for (const p of G.planes) if (p.alive && p.side === side && p.ai && p.ai.role === (big ? 'bomber' : 'fighter') && (!big || p.ai.phase === 'in')) n++; return n; };
  const manned = s => s === G.side || G.planes.some(p => p.human && p.side === s);      // in the naval missions the convoys are left to the people: the computer sends bombers only for a side without any
  const direct = dt => {
    G.time += dt;
    for (let i = G.planes.length - 1; i >= 0; i--) { const p = G.planes[i]; if (!p.alive || p.gone) { if (p.gone && p.alive) p.dispose(); G.planes.splice(i, 1); } }
    if (G.over || G.net.client) return; if (G.tut.on) G.tut.step(dt); if (G.mode !== 'duello') G.directRescue(dt);
    if (inWar() || inRace()) {
      for (const s of ['us', 'vp']) {
        const S = G.sp[s], mine = s === G.side, n = (mine ? 2 : 2 + (G.levelKey === 'recluta' ? 0 : 1)) + (inAir() || inWar() && s === 'us' ? 1 : 0), k = slack(s); S.f -= dt / k; S.b -= dt / k;
        if (s === 'us' && inWar()) { if ((S.g = (S.g || 0) - dt) <= 0) { S.g = 1.5; G.guard(); } if (up52()) S.h = 6; else if ((S.h -= dt) <= 0) { S.h = 6; if (first52() && G.side === s) G.say(TX('A new ', 'Un nuovo ') + G.vipName() + TX(' is airborne over ', ' è in volo sopra ') + W.BASE.us.name, 'info', 3); } } G.force[s] = Math.min(100, G.force[s] + dt * .11);
        if (S.f <= 0) { S.f = 2; if (count(s, false) < n && !blocked(s)) { fighter(s, queue(s) + (Math.random() * 2 | 0)); S.f = R(6, 13); } }
        if (S.b <= 0) { S.b = 3; if (count(s, true) < (s === 'us' && !inSea() ? 3 : 1) && !blocked(s) && !(inSea() && manned(s))) { bomber(s, null, queue(s)); S.b = R(45, 70); } }
      }
    } else if (G.mode === 'duello' && G.player && G.player.alive && G.player.flown && G.player.agl > 200) {
      if (!G.planes.some(p => p.alive && p.side !== G.side)) { G.waveT -= dt; if (G.waveT <= 0) { G.wave++; G.waveT = 5; const n = Math.min(4, 1 + (G.wave / 2 | 0)), p = G.player, us = G.side === 'us'; if (G.wave > 1) { p.load(); G.stats.score += 150 * (G.wave - 1); G.say(TX('Wave cleared: rearmed and repaired', 'Ondata superata: riarmato e riparato'), 'good'); } for (let i = 0; i < n; i++) { const an = p.heading + R(-.5, .5), D = 5200 + i * 500, x = U.clamp(p.pos.x + Math.sin(an) * D, 3000 - W.BX, W.BX - 3000), z = U.clamp(p.pos.z - Math.cos(an) * D, W.MID - W.BZ + 3000, W.MID + W.BZ - 3000); const t = W.modern ? (us ? aMig() : aFox()) : us ? (i % 2 ? aMig() : 'mig21') : (i % 3 === 2 ? 'f105' : 'f4'), e = spawn(t, us ? 'vp' : 'us', [x, over(x, z, 1900) + R(0, 700), z], an + Math.PI, 260, { role: 'fighter' }); if (t === 'f105') e.wi = 1; } G.say(TX('Wave ', 'Ondata ') + G.wave + ': ' + n + (n > 1 ? TX(' enemies', ' nemici') : TX(' enemy', ' nemico')), 'radio'); } }
    } else if (G.mode === 'libero' && G.player && G.player.alive) { const p = G.player; for (const w of p.wpn) if (w.n <= 0) { w.t = (w.t || 0) + dt; if (w.t > 2.5) { w.n = w.max; w.t = 0; } } if (p.ammo <= 0 && p.T.gun) p.ammo = p.T.gun.n; if (p.flares <= 0) p.flares = p.T.flares; if (p.chaffs <= 0) p.chaffs = p.T.flares; if (!G.tut.on && !G.planes.some(e => e.alive && e.side !== G.side)) { G.waveT -= dt; if (G.waveT <= 0) { G.waveT = 8; drones(); } } }
  };
  /* a battle (or the war, WAR.done) is decided: say so, count to five and go on, while whoever is flying goes on flying. After an atomic bomb there is a moment to look at it first */
  const finish = G.finish = win => { if (G.over || (G.net.client && G.net.wait())) return; G.over = win; if (G.net.on) G.net.finished(win); G.overT = fx.nukes.some(n => n.t < 12) ? 10 : 5.4; G.overN = 0; if (win === G.side) { G.stats.score += WAR.done ? 1500 : 500; G.audio.win(); } else if (win !== 'fine') G.audio.lose(); if ((inWar() || inRace()) && win === G.side) mark(WAR.done ? 'last' : 'battles'); if (G.onEnd) G.onEnd(); };
  /* the next battle on the same ground: what is destroyed stays destroyed, whoever is in the air notices nothing, except the B-52, which is back over its base. After the war has been won, everything stands again */
  const renew = G.renew = () => {
    if (G.net.client && G.net.wait()) return;
    if (G.mode === 'duello') { if (G.onRenew) G.onRenew(); G.start(G.cfg); return; } const p = G.player, over = WAR.done, last = !over && WAR.goal ? { side: G.over, name: WAR.goal.name } : null; G.flash = Math.max(G.flash, over ? .8 : .35); fx.nukes.length = fx.towers.length = fx.balls.length = 0; G.env.uBlast.value.w = 0;
    let goal, again;
    if (G.net.client) { const n = WAR.next; WAR.next = null; if (!n) return; WAR.unpack(n); goal = n[4]; again = !!n[7]; }      // a guest is told
    else { if (over) { WAR.us = WAR.vp = 0; WAR.battle = 1; } else WAR.battle++; const l = inRace() ? { i: -1 } : lot(over); goal = l.i; again = l.rebuild; WAR.done = false; WAR.why = ''; WAR.goal = inRace() ? null : W.objectives[goal]; if (G.net.on) G.net.renewed(over || again, over); }
    WAR.last = last; if (over || again) rebuild(over ? -1 : goal); WAR.done = false; WAR.goal = W.objectives[goal] || null; G.over = null; G.force = { us: 100, vp: 100 }; G.sp = clocks(); if (over) { G.time = 0; G.stats = tally(); }
    G.nearObj = null; G.pip = null; G.bombCam = null; if (p) { p.gt = p.lz = p.gps = p.tvp = null; p.seek.target = null; p.resetSeek(); }
    for (const e of G.planes) { if (!e.alive || !e.ai) continue; e.gt = null; if (e.ai.role === 'bomber') { e.ai.obj = null; e.dropping = false; e.ai.round = false; if (e.type === G.vip() && !G.net.client) e.gone = true; } }      // a guest: the host says which ones are gone
    if (p && p.alive && p.type === G.vip() && p.flown) { const view = G.view, zoom = G.zoom, x = G.look.x, y = G.look.y, at = G.planes.indexOf(p); p.alive = false; p.gone = true; p.dispose(); if (at >= 0) G.planes.splice(at, 1); G.spawnPlayer(p.type, 'volo'); G.view = view; G.zoom = zoom; G.look.x = x; G.look.y = y; }
    if (!G.net.client && inWar()) first52(); if (G.onRenew) G.onRenew(); if (G.player) orders(6); G.audio.radio();
  };

  /* a little reward for flying under a bridge */
  const stunt = () => {
    const p = G.player; if (!p || !p.alive || p.pos.y > 60) return;
    for (const o of W.objectives) { if (o.kind !== 'ponte' || Math.abs(p.pos.x - o.x) > 500 || Math.abs(p.pos.z - o.z) > 500) continue; const c = Math.cos(o.ang), s = Math.sin(o.ang), side = q => (q.x - o.x) * s + (q.z - o.z) * c, along = (p.pos.x - o.x) * c - (p.pos.z - o.z) * s; if (side(p.prev) * side(p.pos) <= 0 && Math.abs(along) < o.len / 2 && p.pos.y < 25 && (o.t = o.t || 0) < G.env.uTime.value) { o.t = G.env.uTime.value + 6; G.stats.score += 300; G.say(TX('Under the bridge! +300 points', 'Sotto il ponte! +300 punti'), 'good', 3.5); G.audio.win(); } }
  };

  /* ---------- the undercarriage: a word when it is forgotten, up or down ---------- */
  let gearT = 0; const gears = dt => {
    const p = G.player; if (!p || !p.alive || p.ground || (p.T.heli && !p.T.rgear)) return; const T = p.T;
    if (p.gearDn) { gearT += dt; if (p.speed > (T.heli ? 30 : T.vGear * .85) && gearT > 14 && T.heli && p.agl > 160) { gearT = -22; G.say(TX('Gear still down: press GEAR to raise it', 'Carrello ancora fuori: premi GEAR per chiuderlo'), 'warn', 3); } return; }
    if (T.heli) { if (p.agl - T.gear < 4.5 && p.ctrl.coll < 0 && (gearT -= dt) < 0) { gearT = 5; G.audio.deny(); } return; }

  };

  /* ---------- the player's hands ---------- */
  /* round the point the camera was looking at when AUTO was pressed, at the distance (A.R, on the map) and the height of that moment: both are held with whatever bank it takes, up to 63 degrees.
     When that is not enough the aircraft slows down, and only if even so the circle is too tight for it, it flies the smallest one it can. The gunship always has the point on its left */
  const circle = (p, A, dt) => {
    const o = A.ring, x = p.pos.x - o.x, z = p.pos.z - o.z, d = Math.hypot(x, z) || 1, v = Math.max(45, p.speed), g = g0 * G.GK / v, MB = 1.1, T = p.T, need = v * v / (g0 * G.GK * Math.tan(MB * .93)), slow = Math.max(T.vStall * 1.3, 62);
    if (!A.s) A.s = T.broad || Math.sin(U.wrap(Math.atan2(-x, z) - p.heading)) <= 0 ? 1 : -1;      // 1: the point on the left, -1: on the right
    const R = Math.max(A.R, need * (v < slow * 1.08 ? 1 : .8)); if (need > A.R * .6 || v > (A.v || 1e9)) { A.v = Math.max(slow, Math.min(A.v || v, Math.sqrt(A.R * .5 * g0 * G.GK * Math.tan(MB * .93)))); if (v > A.v) { p.thr = 0; p.ab = false; if (v > A.v * 1.04) p.ctrl.brake = 1; } }
    const vr = (p.vel.x * x + p.vel.z * z) / d, e = (d + vr * Math.min(18, need / v * .6) - R) / Math.max(R, 400), near = Math.abs(e) < .12, H = Math.atan2(z, x) + (A.s < 0 ? Math.PI : 0) - A.s * U.clamp(e * 2.6, -.9, 1.45), dh = U.wrap(H - p.heading);
    A.i = near ? U.clamp((A.i || 0) + e * dt * .6, -.25, .25) : (A.i || 0) * Math.exp(-dt); const w = dh * .45 - A.s * (v / d * (1 - U.smooth(.25, 1, Math.abs(e))) * (1 + A.i * 2)), b = U.clamp(Math.atan(w / g), -MB, MB);
    G.level2d(p, p.heading + b / 1.5, Math.max(A.alt, G.ahead(p, T.big ? 10 : 6) + 110), MB);
  };
  const autoFly = (p, dt) => {
    const A = G.auto, T = p.T, q = p.gscope ? G.assist(p) : null, yw = G.tvFull() && tvFly() ? 0 : G.inp.yaw;
    /* the yaw slider banks the aircraft, 45 degrees at most, and the autopilot stays on and keeps the height. Let go and the wings come back level, slowly; then it carries on from the new heading (or goes back to its target, or to its circle) */
    if (yw || A.rb !== undefined) {
      if (A.rb === undefined) { A.rb = U.clamp(p.bank, -Math.PI / 4, Math.PI / 4); A.rt = 0; } const w = yw * Math.PI / 4, s = (yw ? T.big ? 18 : 40 : 12) * U.D2R * dt; A.rb += U.clamp((w - A.rb) * Math.min(1, 2.5 * dt), -s, s); A.h = p.heading;
      G.level2d(p, p.heading + A.rb / 1.5, q && q.bomb && A.raid ? Math.max(A.ry, G.ahead(p, 8) + 250) : T.tfr ? G.ahead(p, 6.5) + 95 : Math.max(A.alt, G.ahead(p, T.big ? 14 : 7) + 200), Math.PI / 4); const e = A.rb - p.bank; if (Math.abs(e) < .12) A.rt = U.clamp(A.rt + e * dt * (T.big ? .6 : 1.5), -.35, .35); p.ctrl.roll = U.clamp(e * 3.4 + A.rt, -1, 1);
      if (!yw && Math.abs(A.rb) < .01) A.rb = undefined; return;
    }
    /* the bombing run: with a target held on the ground radar and bombs in hand it steers to it by itself, level, at the height it has now; the last stretch is flown straight. Letting go is the player's business */
    if (q && q.bomb && q.al > 0) { if (!A.raid) { A.raid = true; A.ry = Math.max(p.pos.y, W.ground(p.pos.x, p.pos.z) + 300); G.say(TX('Autopilot: heading to target', 'Autopilota: rotta sul bersaglio'), 'good', 2.4); } if (q.d > q.run * .5 + 300) A.h = Math.atan2(NV.r.x, -NV.r.z); G.level2d(p, p.heading + U.clamp((q.d > q.run * .5 + 300 ? q.err : U.wrap(A.h - p.heading)) * 8, -1.5, 1.5), Math.max(A.ry, G.ahead(p, 8) + 250), 1.22); return; } A.raid = false;
    if (A.ring) { circle(p, A, dt); return; }
    if (T.tfr) { G.level2d(p, A.h, G.ahead(p, 6.5) + 95, .5); } else G.level2d(p, A.h, Math.max(A.alt, G.ahead(p, T.big ? 14 : 7) + 200), .45);
  };
  const assist = (p, x, y) => {
    const c = p.ctrl, pm = p.pitchMax(), G0 = g0 * G.GK / Math.max(45, p.speed), bank = p.bank, th = p.climb, ax = Math.abs(x), big = p.T.big, cb = Math.max(.1, Math.cos(bank));
    const top = !big && Math.abs(bank) > 1.9 && y > .3 && ax < .4; if (top) { c.pitch = y; c.roll = x * .5; p.hold = null; return; }   // carry on over the top of a loop
    if (y > 0 && big) y *= 1 - U.smooth(.22, .42, th); if (y < 0) y *= big ? 1 - U.smooth(-.2, -.4, th) : 1 - U.smooth(-.95, -1.25, th);
    let vert = G0 + y * pm; const lat = ax * .92 * pm; if (Math.abs(y) < .06) { const m = big ? .35 : .6; if (p.hold === null || p.hold === undefined) p.hold = U.clamp(th, -m, m); vert += U.clamp((p.hold - th) * 1.3, -.5 * pm, .5 * pm); } else p.hold = null;
    const want = Math.sign(x) * Math.min(big ? 1.2 : 1.5, Math.atan2(lat, Math.max(vert, lat * .06 + .002))), err = U.wrap(want - bank);
    c.roll = U.clamp(err * 3, -1, 1) * U.smooth(.08, .45, Math.cos(th));
    let pull = Math.hypot(lat, Math.max(0, vert)) - G0; if (big || ax > .05) pull = Math.min(pull, Math.max(0, vert) / cb - G0 + (big ? 0 : .12));   // no more than keeps the turn level
    c.pitch = vert < 0 && ax < .5 ? vert / pm / .6 : U.clamp(pull / pm, -1, 1) * Math.max(0, Math.cos(err)) + Math.min(0, y) * .3;
  };
  /* last-moment recovery for assisted flying: level the wings and pull when the ground is coming up */
  const saveMe = p => {
    if (p.ground || p.gearK > .3 || (W.baseAt(p.pos.x, p.pos.z) && p.speed < p.T.vStall * 1.9)) return false; const pm = Math.max(.05, p.pitchMax()), v = p.speed, th = p.climb, t = p.T.big ? 5 : 2.4, loss = th < 0 ? v / pm * (1 - Math.cos(th)) + v * Math.sin(-th) * (p.T.big ? 1.1 : .55) : 0, clear = p.pos.y - G.ahead(p, t);
    if (clear > loss * 1.12 + (th < 0 ? 28 : 6)) return false; const c = p.ctrl, b = p.bank; c.roll = U.clamp(-b * 2.6, -1, 1); c.pitch = Math.abs(b) < 1.2 ? 1 : 0; c.yaw = 0; p.hold = null; return true;
  };
  /* helicopters: the stick tilts the rotor; gun, rockets and laser follow the crew's eyes, that is the middle of the screen */
  const eye = new V3(), gp = new V3(), hit = new V3(), loc = new V3(), qi = new Q(); let gtT = 0; G.aimPt = new V3(); G.rktPt = new V3();
  const AIMS = { gbr: 1, truck: 1, zsu: 1, aaa: 1, ir: 1, sam: 1, tank: 1, ammo: 1, hangar: 1, parked: 1, plant: 1, tower: 1, bunker: 1, wagon: 1, span: 1, ship: 1, well: 1 };
  const heliHands = (p, i, gy, x, dt) => {
    /* the further the stick goes the more it tilts */
    const c = p.ctrl, T = p.T; c.pitch = U.clamp((-i.fwd + (gy ? gy.y : 0)) * G.opt.sens, -1, 1); c.roll = U.clamp((i.x + (gy ? gy.x : 0)) * G.opt.sens, -1, 1);
    const sight = G.turretOn(p); let o = G.cam.position, led = false; if (sight) { G.gunEye(p, eye); if (!G.gunAt) G.gunAt = new V3(); gunTo(G.turretDir(p, a)); o = gp.copy(eye); hit.copy(G.gunAt); eye.copy(hit).sub(o).normalize(); } else {      // with the gun camera on the whole screen gun and missiles look where it looks
    G.cam.getWorldDirection(eye); let t = 1500; for (let k = 1; k <= 26; k++) { const l = 14 * 1.23 ** k; if (o.y + eye.y * l < W.ground(o.x + eye.x * l, o.z + eye.z * l)) { t = l * .93; break; } if (l > 3200) break; } hit.copy(o).addScaledVector(eye, t); }
    /* what the crosshair is resting on */
    if ((gtT -= dt) < 0) { gtT = .22; let best = null, bs = .2; const far = Math.max(6800, p.weapon && p.weapon.W.by ? p.weapon.W.max * 1.1 : 0), rr = far / 2, cx = p.pos.x + eye.x * (rr - 800), cz = p.pos.z + eye.z * (rr - 800); W.near(cx, cz, rr, s => { if (!s.alive || s.side !== p.foe || !AIMS[s.kind]) return; const m = G.markOf(s).pos, dx = m.x - o.x, dy = m.y - o.y, dz = m.z - o.z, d = Math.hypot(dx, dy, dz), an = Math.acos(U.clamp((dx * eye.x + dy * eye.y + dz * eye.z) / d, -1, 1)); if (an > .2 || d > far) return; const k = an + d * 9e-6 - (s === p.gt ? .035 : 0) - (s.gun || s.kind === 'truck' ? .02 : 0); if (k < bs) { bs = k; best = s; } }); p.gt = best; }
    const snap = sight ? .9997 : .9962; let near = null; if (G.opt.aim) { if (p.gt && p.gt.alive) { const m = G.markOf(p.gt).pos; a.copy(m).sub(o); const d = a.length(); if (d < 2600 && a.dot(eye) > d * snap) near = m; } if (p.target && p.target.alive) { a.copy(p.target.pos).sub(o); const d = a.length(); if (d < 1700 && a.dot(eye) > d * (sight ? .999 : .9962)) { near = G.lead(p, p.target, b); led = true; } } } if (near) hit.copy(near);
    /* the mount can only swing so far */
    const A = T.gun.arc || [1.2, .3, .9]; loc.copy(hit).sub(p.pos).normalize().applyQuaternion(qi.copy(p.q).conjugate()); const a0 = Math.atan2(loc.x, -loc.z), e0 = Math.asin(U.clamp(loc.y, -1, 1)), az = U.clamp(a0, -A[0], A[0]), el = U.clamp(e0, -A[2], A[1]), dist = hit.distanceTo(p.pos); loc.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).applyQuaternion(p.q); (p.aimDir = p.aimDir || new V3()).copy(loc); G.aimPt.copy(p.pos).addScaledVector(loc, Math.min(dist, 2500));
    p.gunFree = az === a0 && el === e0; G.gunA = [a0, e0]; if (sight && p.gunFree) { G.aimPt.copy(hit); if (!led) { p.at(T.gun.off, a); b.copy(hit).sub(a); const t = b.length() / T.gun.v; p.aimDir.copy(b).divideScalar(t).sub(p.vel).normalize(); } }      // the rounds go to the cross: from the muzzle, and the helicopter's own speed is taken off
    const w = p.weapon; if (w && w.W.kind === 'rocket') G.rktAim(p, p.f, G.rktPt);      // always along the axis of the machine
  };
  /* spoken steps of the take-off */
  const calls = p => {
    if (!p.ground || p.T.heli || p.arrest) return; const T = p.T, v = p.speed; if (p.call === 0 && p.eng) { p.call = 1; } else if (p.call === 1 && p.rpm > .97) { p.call = 2; if (G.inp.thr < .7) G.say(T.ab ? TX('Engines ready: throttle all the way up', 'Motori pronti: manetta tutta avanti') : TX('Engines ready: full throttle', 'Motori pronti: manetta al massimo'), 'info', 3); }
  };
  /* past the edge of the theatre everything goes black and white (H.zone, 12-hud) and the clock starts: STRAY seconds, then the aircraft explodes. Only coming back inside the border stops it. outT: how long she has been out, 0 inside */
  G.STRAY = 30; G.outT = 0; const zone = (p, dt) => {
    if (!p || !p.alive || !W.out(p.pos.x, p.pos.z, 700)) { G.outT = 0; return; } if (!G.outT) G.audio.deny(); G.outT += dt;
    if (G.outT >= G.STRAY) { G.outT = 0; p.safe = 0; p.strayed = true; p.die(null, 'esploso'); }
  };
  const drive = dt => {
    const p = G.player, i = G.inp, c = p.ctrl, T = p.T; G.saving = false; G.lever(p, i.thr); c.yaw = i.yaw; calls(p); const gy = G.gyro && G.gyro.live ? G.gyro : null;
    const x = U.clamp((i.x + (gy ? gy.x : 0)) * G.opt.sens, -1, 1), y = U.clamp((i.y + (gy ? gy.y : 0)) * G.opt.sens, -1, 1), bomb = G.tvFull() && tvFly(), busy = !bomb && Math.abs(x) + Math.abs(y) > .12; if (bomb) {      // the television bomb on its way: the stick is hers
      c.yaw = 0; if (G.tvBomb) (G.tvBomb.W.hyper ? G.KINZ.steer : tvSteer)(G.tvBomb, U.clamp(x + i.yaw, -1, 1), y, dt); }
      /* the helicopter's autopilot is switched on with the stick still in hand: it lets go only at the next touch of stick or lever */
      if (G.auto && G.auto.heli) { const A = G.auto, m = Math.hypot(i.x, i.fwd); if (m < .1) A.arm = true; if ((A.arm && m > .16) || Math.abs(i.thr - A.thr) > .03 || p.ground) { G.auto = null; G.say('Auto OFF', 'info', 1.6); } }
      else if (G.auto && busy) { G.auto = null; G.say('Auto OFF', 'info', 1.6); }
      if (T.heli) { heliHands(p, i, gy, x, dt); if (G.auto) { c.pitch = G.auto.pitch; c.roll = G.auto.roll; } } else if (p.ground) { c.pitch = y; c.roll = x; } else if (bomb && !G.auto) { c.pitch = c.roll = 0; } else if (G.auto) autoFly(p, dt); else if (G.opt.volo === 'assistito') { assist(p, x, y); G.saving = saveMe(p); } else { c.pitch = y; c.roll = x; }
      /* a light hand on the stick when the lead mark is close to the nose */
      if (G.opt.aim && T.gun && !T.heli && !T.broad && !p.ground && !G.auto && p.target && p.target.alive) { G.lead(p, p.target, a); a.sub(p.pos); const d = a.length(); a.divideScalar(d); const z = a.dot(p.f); if (d < 1500 && z > .994) { const k = (1 - Math.abs(x) * .7) * .55; c.yaw = U.clamp(c.yaw + a.dot(p.r) * 26 * k, -1, 1); c.pitch = U.clamp(c.pitch + a.dot(p.u) * 15 * k, -1, 1); } }
    if (T.broad) gunner(p, dt); else if (!T.heli) { podStep(p, dt); if (!PD.live) p.gt = null; tvStep(p, dt); if (p.weapon && p.weapon.W.kind === 'rocket') G.rktAim(p, p.f, G.rktPt); } p.limp();
    const nm = p.wpn[p.wi] && p.wpn[p.wi].W.kind; p.gunKey = !!i.gun && !!T.gun && (!T.broad || !!p.aimPt); p.trigger = p.gunKey || (i.fire && p.gunSel && (!T.broad || !!p.aimPt)); p.dropping = i.drop && !p.cannon && (nm === 'bomb' || nm === 'rocket' || nm === 'shell');
    radarStep(p, dt); laserStep(p, dt); if (p.gscope) { mapStep(p, dt); navStep(p, dt); }
    /* nearest aircraft to the nose becomes the target unless one was picked */
    if (!p.target || !p.target.alive || !G.senses(p, p.target)) { p.target = null; G.tgtLock = false; } G.tgtT = (G.tgtT || 0) - dt; if (G.tgtT < 0 && (!p.target || !G.tgtLock)) { G.tgtT = .4; p.target = bestTarget(p); }
  };
  /* ---------- the gunship's guns: they point out of the left side. The camera GUN looks along them: with its picture on the whole screen (view 'mirino') it stays on the piece of ground it was left on, whatever the
     aircraft does, and a finger moves it; otherwise it looks at the middle of the guns' field, and that is where they fire ---------- */
  G.gunAt = null; G.inArc = (p, m) => { loc.copy(m).sub(p.pos).applyQuaternion(qi.copy(p.q).conjugate()); const l = loc.length(), e = Math.asin(U.clamp(loc.y / l, -1, 1)); return l < 6500 && Math.abs(Math.atan2(-loc.z, -loc.x)) < 1 && e < .35 && e > -1.4 && W.los(p.pos, m); };
  const land = (o, d, out) => { let t = 9000; for (let l = 60; l < 9000; l += 20 + l * .02) if (o.y + d.y * l < W.ground(o.x + d.x * l, o.z + d.z * l)) { t = l; break; } out.copy(o).addScaledVector(d, t); out.y = W.ground(out.x, out.z); return out; };
  /* a helicopter's: in front of the gun, or between the two at the doors, and it looks where the finger sends it, all round, as the eyes do in the other views (G.look, from the heading): nothing stops it, and the gun follows as far as its mount goes (arc, heliHands; gunFree: it gets there) */
  const ge = [0, 0, 0]; G.HGFOV = 40; G.turretDir = (p, d) => { const h = p.att.h + G.look.x, e = U.clamp(G.look.y - .1, -1.5, 1.5); return d.set(Math.sin(h) * Math.cos(e), Math.sin(e), -Math.cos(h) * Math.cos(e)); }; G.turretOn = p => G.view === 'mirino' && !!p.T.heli && !!p.T.gun && p.alive && !p.ground;
  /* a helicopter's gun camera trembles while its gun fires */
  G.gunShake = (c, p) => { if (calm || !p.firing) return; const s = .006; c.rotateX(R(-s, s)); c.rotateY(R(-s, s)); c.rotateZ(R(-s, s)); };
  G.gunEye = (p, out) => { const g = p.T.gun; if (!p.T.heli) return p.at([-3.4, -1.4, .5], out); ge[0] = g.two ? 0 : g.off[0]; ge[1] = g.off[1] - .35; ge[2] = g.off[2] - .9; return p.at(ge, out); };
  /* the guns' field, seen from the aircraft: a rectangle out of the left side, its middle GDN below the wing, 45 degrees to each side and 40 up and down. A direction outside is brought back to the edge */
  const GDN = 30 * U.D2R, GAZ = Math.PI / 4, GEL = 40 * U.D2R, gx = new V3(); G.gunXY = (p, d, out) => { gx.copy(d).applyQuaternion(qi.copy(p.q).conjugate()); out.x = Math.atan2(-gx.z, -gx.x) / GAZ; out.y = (Math.asin(U.clamp(gx.y, -1, 1)) + GDN) / GEL; return out; };
  const gq = { x: 0, y: 0 }, gunDir = (p, x, y, d) => { const az = x * GAZ, el = y * GEL - GDN; return d.set(-Math.cos(az) * Math.cos(el), Math.sin(el), -Math.sin(az) * Math.cos(el)).applyQuaternion(p.q); };
  G.gunBox = (p, d) => { G.gunXY(p, d, gq); if (Math.abs(gq.x) <= 1 && Math.abs(gq.y) <= 1) return false; gunDir(p, U.clamp(gq.x, -1, 1), U.clamp(gq.y, -1, 1), d); return true; };
  const gunTo = d => { land(eye, d, G.gunAt); if (d.y > -.02 || G.gunAt.distanceTo(eye) > 8500) G.gunAt.copy(eye).addScaledVector(d, 9000); };      // nothing but sky there: a point far away in that direction
  let want = null;      // the piece of ground the sight was left on: when the aircraft turns it out of the field the sight waits at the edge, and goes back to it as soon as it can
  G.gunView = on => { if (on === (G.view === 'mirino')) return; if (on) { const p = G.player; eyeIn('mirino'); G.gunAt = null; if (p.T.heli) { G.cam.getWorldDirection(a); G.look.x = U.wrap(Math.atan2(a.x, -a.z) - p.att.h); G.look.y = U.clamp(Math.asin(U.clamp(a.y, -1, 1)) + .1, -1.15, 1.2); } } else { eyeOut(); if (G.view === 'mirino') G.view = 'insegui'; G.gunAt = null; } };
  /* the sight itself: a finger moves it, and it stays on the piece of ground it was left on. At first it looks out of the middle of the field */
  const laying = p => {
    const lk = G.look; G.gunEye(p, eye); if (!G.gunAt) { G.gunAt = new V3(); gunTo(gunDir(p, 0, 0, a)); want = G.gunAt.clone(); }
    if (lk.x || lk.y) { const k = G.GUNFOV / 62; a.copy(G.gunAt).sub(eye).normalize(); let az = Math.atan2(a.x, -a.z) + lk.x * k, el = U.clamp(Math.asin(U.clamp(a.y, -1, 1)) + lk.y * k, -1.5, .6); lk.x = lk.y = 0; a.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)); G.gunBox(p, a); gunTo(a); want.copy(G.gunAt); }
    a.copy(want).sub(eye).normalize(); if (G.gunBox(p, a)) gunTo(a); else G.gunAt.copy(want);
  };
  const gunner = (p, dt) => {
    const sight = G.view === 'mirino' && !p.ground, ok = s => s.alive && s.side === p.foe && !s.of && s.kind !== 'pier'; G.gunEye(p, eye);
    if (sight) laying(p); else { if (!G.gunAt) G.gunAt = new V3(); gunTo(gunDir(p, 0, 0, a)); }
    if ((gtT -= dt) < 0 || (p.gt && !p.gt.alive)) {      // what lies under the cross
      gtT = .2; let best = null, bs = 1e9; const c0 = p.gt; W.near(G.gunAt.x, G.gunAt.z, 70, s => { if (!ok(s)) return; const m = G.markOf(s).pos, d = a.copy(m).sub(eye).normalize().angleTo(b.copy(G.gunAt).sub(eye).normalize()) - (s === c0 ? .004 : 0); if (d < .022 && d < bs) { bs = d; best = s; } }); p.gt = best;
    }
    const m = p.gt && p.gt.alive && G.opt.aim ? G.markOf(p.gt).pos : G.gunAt; p.aimPt = G.inArc(p, m) ? (p.aimV = p.aimV || new V3()).copy(m) : null;
    if (p.aimPt) { p.at(p.T.gun.off, a); b.copy(p.aimPt).sub(a); const t = b.length() / p.T.gun.v; (p.aimDir = p.aimDir || new V3()).copy(b).divideScalar(t).sub(p.vel).normalize(); }
  };
  const bestTarget = p => { let t = null, s = 1e9; for (const e of G.planes) if (e.alive && e.side === p.foe && G.senses(p, e)) { a.copy(e.pos).sub(p.pos); const d = a.length(), k = d * (1.6 - a.dot(p.f) / d) - (e === p.target ? 700 : 0); if (k < s) { s = k; t = e; } } return t; };
  /* Select: one radar contact after the other, nearest first; those already looked at wait their turn */
  const seenT = new Set(); let selAt = 0; G.cycleTarget = () => {
    const p = G.player; if (!p || !p.alive || p.T.heli) return; if (p.gscope) return pickGround(p); const l = G.planes.filter(e => e !== p && e.alive && (e.side === p.foe ? G.senses(p, e) : !e.ground && (G.contacts.has(e) || e.pos.distanceTo(p.pos) < G.TAG))).sort((m, n) => (m.side === p.side) - (n.side === p.side) || m.pos.distanceToSquared(p.pos) - n.pos.distanceToSquared(p.pos)), now = performance.now();
    if (!l.length) { G.audio.deny(); G.say(!p.scope ? TX('No aircraft in sight', 'Nessun aereo in vista') : p.rpow ? TX('No radar contact', 'Nessun contatto sul radar') : TX('Radar off: turn it on to select a target', 'Radar spento: accendilo per scegliere un bersaglio'), 'info', 2); return; } if (now - selAt > 7000) seenT.clear(); selAt = now; if (p.target) seenT.add(p.target); let t = l.find(e => !seenT.has(e)); if (!t) { seenT.clear(); t = l.find(e => e !== p.target) || l[0]; }
    seenT.add(t); p.target = t; G.tgtLock = true; p.resetSeek(); G.audio.sel();
  };
  G.toggleAuto = () => { const p = G.player; if (!p || !p.alive || p.ground || (p.doom && !p.T.heli)) return; if (p.dmg.elec || p.dmg.hyd > G.FAIL.HYD) { G.audio.deny(); G.say(TX('Autopilot not available', 'Autopilota non disponibile'), 'warn', 2); return; } if (G.auto) { G.auto = null; G.say('Auto OFF', 'info', 1.6); } else if (p.T.heli) { G.auto = { heli: true, up: new V3(0, 1, 0).applyQuaternion(p.q.clone().conjugate()), p: p.att.p, r: p.att.r, pitch: p.ctrl.pitch, roll: p.ctrl.roll, thr: G.inp.thr, arm: false }; G.say(TX('Autopilot: holding attitude and throttle', 'Autopilota: inclinazione e manetta mantenute'), 'good', 2.4); } else if (p.T.broad || G.podFull() && PD.at) { const m = p.T.broad ? G.gunAt && G.gunAt.distanceTo(p.pos) < 8500 ? G.gunAt : a.copy(p.pos).addScaledVector(p.r, -2300) : PD.at; G.auto = { h: p.heading, ring: m.clone(), R: Math.max(150, Math.hypot(m.x - p.pos.x, m.z - p.pos.z)), eye: !p.T.broad, alt: p.pos.y }; G.say(TX('Autopilot: orbiting the camera point', 'Autopilota: gira intorno al punto della camera'), 'good', 2.4); } else { G.auto = { h: p.heading, alt: Math.max(p.pos.y, W.ground(p.pos.x, p.pos.z) + 300) }; G.say(p.T.tfr ? TX('Terrain-following radar: automatic low flight', 'Radar di profilo: volo radente automatico') : 'Auto ON', 'good', 2.4); } G.audio.sel(); };
  G.fireSpecial = () => { const p = G.player; if (p && p.alive && G.state === 'play') p.launch(); };
  G.views = () => { const p = G.player, l = ['cabina', 'insegui']; if (p && p.wpn.some(w => w.W.kind === 'bomb' || w.W.kind === 'nuke' || w.W.kind === 'shell')) l.push('mirino'); else if (p && p.T.heli && p.T.gun) l.push('mirino'); l.push('passby'); return l; };
  G.recentre = () => { const p = G.player; G.look.x = G.look.y = 0; G.gunAt = null; G.setZoom(1); if (G.podFull() && p && p.alive && !p.lz) { podHome(p, PD.dir); PD.at = null; } };
  G.nextView = () => { if (G.podFull()) return G.podView(false); if (G.tvFull()) return G.tvView(false); if (G.view === 'mirino' && G.player && (G.player.T.broad || G.player.T.heli) && PD.back) return G.gunView(false); const l = G.views(); G.view = l[(l.indexOf(G.view) + 1) % l.length]; camSnap = true; G.recentre(); if (G.view !== 'mirino') { G.opt.vista = G.view; U.save('opt', G.opt); } };
  G.orbitView = () => { if (G.podFull()) G.podView(false); else if (G.tvFull()) G.tvView(false); G.view = G.view === 'esterna' ? G.opt.vista : 'esterna'; camSnap = true; };

  /* ---------- one step ---------- */
  const step = dt => {
    fx.begin(); const p = G.player; if (p && p.alive) drive(dt);
    for (const e of G.planes) { if (e.ai) e.ai.update(dt); e.update(dt); }
    G.stepBullets(dt); G.stepMissiles(dt); G.stepFlares(dt); G.stepChaff(dt); G.stepBombs(dt); G.stepWrecks(dt); G.stepPilots(dt); G.stepRescue(dt); G.stepGuns(dt); W.tick(dt); fx.step(dt); G.meteo.step(dt); direct(dt); gears(dt); stunt(); strain(dt); zone(p, dt);
    if (p && !p.alive && G.deadT > 0 && !G.me) {      // the view stays with the pieces for as long as the player likes: Continue, at the bottom of the screen, opens the choice of the next aircraft (13-ui)
      if (p.wreck) { G.deadPos.copy(p.wreck.pos); if (p.wreck.done && G.mode === 'duello' && G.deadT > 3) G.deadT = 3; } if (G.mode === 'duello' && (G.deadT -= dt) <= 0) finish('fine'); }
    if (G.over && G.overT > 0) { G.overT -= dt; const n = Math.ceil(G.overT - .4); if (G.overT <= 0) renew(); else if (n !== G.overN && n > 0) { G.overN = n; if (G.onCount) G.onCount(n); } }
    stickCam(dt);
  };
  G.sim = dt => { G.warShow -= dt; G.warB -= dt; G.warC -= dt; const n = Math.max(1, Math.ceil(dt / .0175)); for (let i = 0; i < n; i++) step(dt / n); G.shake *= Math.exp(-2.6 * dt); G.flash *= Math.exp(-(G.flash > .6 ? .9 : 1.5) * dt); G.hurtFx *= Math.exp(-2.2 * dt); G.hitMark -= dt; };

  /* small second camera: rides the atomic bomb, then watches a stick of bombs land */
  const stickCam = dt => {
    const p = G.player; if (!G.opt.pip) { G.pip = null; return; }
    if (G.pip) { G.pip.t += dt; if (G.pip.k === 'nuke' && G.pip.t > (G.pip.n.k ? 13 : 26)) G.pip = null; else if (G.pip.k === 'stick') { const mine = G.bombs.filter(o => o.owner === p && !o.rocket && o.k !== 'nuke'); if (mine.length) { const lo = mine.reduce((m, o) => o.pos.y < m.pos.y ? o : m); G.pip.c.lerp(a.set(lo.pos.x, W.ground(lo.pos.x, lo.pos.z), lo.pos.z), 1 - Math.exp(-1.6 * dt)); G.pip.end = 2.6; } else if ((G.pip.end -= dt) < 0) G.pip = null; } }
    if (G.pip && G.pip.k === 'tv' && !tvWp(p) && !hyp()) G.pip = null; if (G.tvBomb && !tvWp(p) && !hyp()) { if (!G.missiles.includes(G.tvBomb)) G.tvBomb = null; } else if (G.tvBomb) { if (G.missiles.includes(G.tvBomb)) { if (!G.pip || G.pip.k !== 'tv') G.pip = { k: 'tv', m: G.tvBomb, t: 0 }; else G.pip.m = G.tvBomb; } else { G.tvBomb = null; if (G.pip && G.pip.k === 'tv') G.pip.end = .9; } } if (G.pip && G.pip.k === 'tv' && G.pip.end && !G.tvBomb && (G.pip.end -= dt) <= 0) G.pip = null;
    if (G.bombCam && G.bombs.includes(G.bombCam)) { if (!G.pip || G.pip.k !== 'bomba') G.pip = { k: 'bomba', o: G.bombCam, t: 0 }; } else if (G.pip && G.pip.k === 'bomba') G.pip = null;
    if (!G.pip && p && G.bombs.length > 5) { const m = G.bombs.find(o => o.owner === p && !o.rocket && o.k !== 'nuke' && o.pos.y - W.ground(o.pos.x, o.pos.z) < 330); if (m && G.bombs.filter(o => o.owner === p && !o.rocket).length > 5) { const h = Math.atan2(m.vel.x, -m.vel.z); G.pip = { k: 'stick', t: 0, end: 2.6, c: new V3(m.pos.x + m.vel.x, W.ground(m.pos.x, m.pos.z), m.pos.z + m.vel.z), h, s: Math.random() < .5 ? -1 : 1 }; } }
  };
  G.pipCam = c => {
    const P = G.pip; if (!P) return false;
    if (P.k === 'tv') { const m = P.m; if (m.W.hyper) { c.fov = 58; c.position.copy(m.pos).addScaledVector(m.dir, 7); c.up.copy(m.up); c.lookAt(a.copy(c.position).addScaledVector(m.dir, 200)); c.up.set(0, 1, 0); return true; } c.fov = 26; c.position.copy(m.pos).addScaledVector(m.dir, 3); c.up.set(0, 1, 0); c.lookAt(a.copy(m.pos).addScaledVector(m.dir, 200)); return true; }
    if (P.k === 'bomba') { const o = P.o; a.copy(o.vel).normalize(); b.set(a.x, 0, a.z); if (b.lengthSq() < .01) b.set(0, 0, -1); b.normalize(); c.fov = 62; c.position.copy(o.pos).addScaledVector(b, -16).add(q1v.set(0, 11, 0)); c.up.set(0, 1, 0); c.lookAt(o.pos.x + b.x * 34, o.pos.y - 34, o.pos.z + b.z * 34); }
    else if (P.k === 'nuke') { const n = P.n, z = n.k ? n.k * 1.15 : 1, d = 6300 * z, an = P.ang + P.t * .008; c.fov = 50; c.position.set(n.x + Math.sin(an) * d, 0, n.z + Math.cos(an) * d); c.position.y = W.ground(c.position.x, c.position.z) + 520 * z; c.up.set(0, 1, 0); c.lookAt(n.x, n.g + (1150 + 500 * U.smooth(2, 16, P.t)) * z, n.z); }
    else { c.fov = 52; const h = P.h, s = P.s; c.position.set(P.c.x + Math.cos(h) * 620 * s + Math.sin(h) * 330, P.c.y + 250, P.c.z + Math.sin(h) * 620 * s - Math.cos(h) * 330); c.up.set(0, 1, 0); c.lookAt(P.c.x, P.c.y + 25, P.c.z); }
    c.position.y = Math.max(c.position.y, W.ground(c.position.x, c.position.z) + 12); return true;
  };
  const q1v = new V3();

  /* ---------- main camera ---------- */
  G.GUNFOV = 26; G.PODFOV = 24; let camSnap = true; const cq = new Q(), cp = new V3(), look = new V3(); G.sight = { pos: new V3(), t: 0, ok: false }; let orb = 0, lens = 60, zm = 1;
  /* PASS-BY: the camera stands still ahead of the aircraft, well off to one side, and turns to keep it in the middle while it comes, goes by and leaves. It never rides along and never moves ahead again by itself, so from there our own sound
     has its Doppler too (07-audio). A finger moves the camera round the aircraft, and there it stays. The place is where the turn being flown will take the aircraft in a few seconds. FB.cut: the camera has just been placed (07-audio) */
  const FB = G.passby = { c: new V3(), s: 1, cut: false }, fw = new V3(), fs = new V3();
  const fbFloor = p => Math.max(W.ground(FB.c.x, FB.c.z) + (p.ground ? 2.5 : 8), p.ground ? p.pos.y + .5 : -1e6);
  const fbPut = p => {
    const v = p.vel, sp = v.length(), size = Math.max(p.T.len, p.T.span || 0), slow = sp < 12, lead = U.clamp(sp * 3.5, size * 4, 2200); FB.s = -FB.s; FB.cut = true;
    let best = false; for (const k of [1, .6, .35]) for (const s of [FB.s, -FB.s]) {
      if (best) break; const d = Math.max(size * 4, lead * k); fw.copy(slow ? p.f : v); fs.set(-fw.z, 0, fw.x); if (fs.lengthSq() < fw.lengthSq() * .02) fs.copy(p.r); fs.normalize();
      FB.c.copy(p.pos).addScaledVector(fw.normalize(), d).addScaledVector(fs, s * (size * 5 + 60)); FB.c.y = Math.max(FB.c.y - size * .5, fbFloor(p)); if (G.groundSees(FB.c, p.pos)) { best = true; FB.s = s; }
    }
  };
  const fbStep = (p, lk, snap) => {
    if (snap) fbPut(p); else if (lk.x || lk.y) {      // the drag turns the camera round the aircraft, at the distance it is at
      fs.copy(FB.c).sub(p.pos); const d = fs.length(), az = Math.atan2(fs.x, fs.z) - lk.x, el = U.clamp(Math.asin(U.clamp(fs.y / (d || 1), -1, 1)) - lk.y, -1.3, 1.45); FB.c.set(p.pos.x + Math.sin(az) * Math.cos(el) * d, p.pos.y + Math.sin(el) * d, p.pos.z + Math.cos(az) * Math.cos(el) * d); FB.c.y = Math.max(FB.c.y, fbFloor(p));
    }
    lk.x = lk.y = 0;
  };
  const gz = new V3(); G.camera = (c, dt) => {
    G.gaze = null;
    const p = G.player, T = p.T, lk = G.look, idle = !lk.x && !lk.y, snap = camSnap; c.up.set(0, 1, 0); let fov = 62;
    /* zoom: in, the lens closes; out, it opens a little and then the camera backs away */
    zm = snap ? G.zoom : U.damp(zm, G.zoom, 16, Math.max(dt, .004)); const back = Math.max(1, .75 / zm);
    if (G.me && !p.alive) {                               // out of the aircraft: stay with the pilot, down to the ground and into the helicopter
      const P = G.me, inH = P.ph === 'bordo' && P.h, D = inH ? P.h.pos : P.pos, r = inH ? 26 : P.ph === 'chute' ? 25 : P.ph === 'terra' ? 15 : P.ph === 'splat' ? 13 : 10; if (camSnap || !G.meR) { G.meR = r; orb = Math.atan2(-P.vel.x, -P.vel.z) + .7; } G.meR = U.damp(G.meR, r, 1.6, dt); if (idle) orb += dt * .1; G.viewNow = 'pilota'; G.own = true;
      const o = orb - lk.x, e = U.clamp((P.ph === 'terra' ? .3 : P.ph === 'splat' ? .62 : .2) - lk.y, -1.1, 1.35); const mr = G.meR * back; cp.set(D.x + Math.sin(o) * Math.cos(e) * mr, D.y + 1.5 + Math.sin(e) * mr, D.z + Math.cos(o) * Math.cos(e) * mr); cp.y = Math.max(cp.y, W.ground(cp.x, cp.z) + 1.6); c.position.copy(cp); c.lookAt(D.x, D.y + (P.ph === 'chute' ? 3 : .4), D.z); camSnap = false; fov = 60;
    }
    else if (!p.alive) {                                       // ride down behind the burning wreck, then look at the crater
      const D = G.deadPos, fl = p.wreck && !p.wreck.done, r = (fl ? T.big ? 105 : 46 : T.big ? 130 : 78) * back; if (camSnap) orb = Math.atan2(-p.vel.x, -p.vel.z) + .5; if (idle) orb += dt * .13; G.viewNow = 'caduta'; G.own = true; const oa = orb - lk.x, oe = U.clamp(.42 - lk.y, -.2, 1.4), oc = Math.cos(oe) / Math.cos(.42);
      cp.set(D.x + Math.sin(oa) * r * oc, D.y + r * Math.sin(oe) * 1.06, D.z + Math.cos(oa) * r * oc); cp.y = Math.max(cp.y, W.ground(cp.x, cp.z) + 12); if (camSnap || fl) c.position.copy(cp); else c.position.lerp(cp, 1 - Math.exp(-2.6 * dt)); c.lookAt(D.x, D.y + (fl ? 0 : 5), D.z); camSnap = false; fov = 64;
    }
    else {
      const w = p.weapon, bomb = w && (w.W.kind === 'bomb' || w.W.kind === 'nuke'); if (bomb && !p.ground) { G.ccip(p, w.k, G.sight); G.sight.ok = true; } else G.sight.ok = false;
      let v = G.view; if (v === 'mirino' && (!(bomb || T.broad || T.heli && T.gun) || p.ground) || v === 'laser' && (!p.laser || p.ground) || v === 'tv' && !G.tvOn(p)) v = 'insegui'; G.own = v !== 'cabina' && v !== 'mirino' && v !== 'laser' && v !== 'tv'; G.viewNow = v;
      if (v === 'mirino' && T.heli) { G.gunEye(p, c.position); look.copy(c.position).addScaledVector(G.turretDir(p, a), 1000); c.up.set(0, 1, 0); c.lookAt(look); fov = G.HGFOV; }
      else if (v === 'mirino' && T.broad) { G.gunEye(p, c.position); if (G.gunAt) look.copy(G.gunAt); c.up.set(0, 1, 0); c.lookAt(look); fov = G.GUNFOV; }
      else if (v === 'laser') { G.podEye(p, c.position); if (PD.at) look.copy(PD.at); else look.copy(c.position).addScaledVector(PD.dir, 1000); c.lookAt(look); fov = G.PODFOV; }
      else if (v === 'tv') {
        if (G.pip && G.pip.k === 'tv') { G.pipCam(c); fov = c.fov; } else { p.at([0, -1.6, -T.len * .42], c.position); look.copy(c.position).addScaledVector(p.f, 1000); c.up.copy(p.u); c.lookAt(look); c.up.set(0, 1, 0); fov = G.TVFOV; }
      }
      else if (v === 'mirino') {
        p.at([0, -T.len * .08, -T.len * .2], c.position); const s = G.sight.pos; look.lerp(s, camSnap ? 1 : 1 - Math.exp(-9 * dt)); const d = c.position.distanceTo(look); a.copy(p.vel).setY(0).normalize(); c.up.copy(a); c.lookAt(look); fov = U.clamp(2 * Math.atan(900 / d) / U.D2R, 18, 64); c.up.set(0, 1, 0);
      } else if (v === 'passby') { fbStep(p, lk, snap); c.position.copy(FB.c); c.lookAt(p.pos); const near = Math.max(p.T.len, p.T.span || 0) * 4 + 20; fov = U.clamp(62 * Math.min(1, near / Math.max(1, c.position.distanceTo(p.pos))) ** .6, 7, 62); }      // far away the lens closes, but not all the way: it still grows as it comes
      else if (v === 'esterna') { if (idle) orb += dt * .4; const r = T.cam[0] * 1.25 * back, o = orb - G.look.x, e = U.clamp(.3 - G.look.y, -1.2, 1.4); cp.set(p.pos.x + Math.sin(o) * Math.cos(e) * r, p.pos.y + Math.sin(e) * r, p.pos.z + Math.cos(o) * Math.cos(e) * r); cp.y = Math.max(cp.y, W.ground(cp.x, cp.z) + 6); c.position.copy(cp); c.lookAt(p.pos); }
      else {
        /* free flight: the camera rolls with the aircraft all the way round; assisted: it banks less */
        const less = v === 'cabina' || G.opt.volo === 'libero' ? 0 : .5; q2.copy(p.q); if (T.heli && v !== 'cabina') q2.setFromAxisAngle(Y, -p.att.h).multiply(q1.setFromAxisAngle(X, U.clamp(p.att.p * .12, -.06, .06))); else if (less) q2.multiply(q1.setFromAxisAngle(a.set(0, 0, 1), p.bank * less * Math.max(0, Math.cos(p.climb)) ** 2)); const eyed = p.gscope && (p.glock || p.gpick) || p.target, watch = G.inp.look && eyed && eyed.alive;
        if (watch) { a.copy(eyed.pos).sub(p.pos).normalize(); m4.lookAt(o3, a, v === 'cabina' ? p.u : Y); q2.setFromRotationMatrix(m4); }
        const turnBy = q => { if (G.inp.back) q.multiply(q3.setFromAxisAngle(Y, Math.PI)); if (lk.x) q.multiply(q3.setFromAxisAngle(Y, -lk.x)); if (lk.y) q.multiply(q3.setFromAxisAngle(X, lk.y)); };
        G.gaze = gz; if (v === 'cabina') { cq.copy(q2); if (!watch) turnBy(cq); p.at(T.eye, c.position); c.quaternion.copy(cq); gz.set(0, 0, -1).applyQuaternion(cq); fov = 68 + (p.ab ? 3 : 0); G.lean = 1 - U.smooth(.35, .75, Math.acos(U.clamp(gz.dot(p.f), -1, 1))); const B = G.cockpit.base(p); G.eyeZ = 1 + ((zm < 1 ? U.lerp(1, B, U.clamp((zm - .6) / .4, 0, 1)) : B * Math.min(zm, G.cockpit.near)) - 1) * G.lean; }
        else {
          if (camSnap) cq.copy(q2); else cq.slerp(q2, 1 - Math.exp(-(watch ? 5 : T.big ? 3.4 : 5.6) * dt)); q1.copy(cq); turnBy(q1); gz.set(0, 0, -1).applyQuaternion(q1); const near = p.ground ? .8 : 1, sp = U.clamp((p.speed - 150) / 300, 0, 1);
          a.set(0, T.cam[1] * near, T.cam[0] * (near + sp * .1)).multiplyScalar(back).applyQuaternion(q1); cp.copy(p.pos).add(a); cp.y = Math.max(cp.y, W.ground(cp.x, cp.z) + 3.5); c.position.copy(cp); c.quaternion.copy(q1).multiply(q2.setFromAxisAngle(X, -.075 / Math.max(1, zm))); fov = 60 + sp * 9 + (p.ab ? 3 : 0);
        }
      }
      camSnap = false;
    }
    if (G.shake > .02 && !calm && G.viewNow !== 'laser' && G.viewNow !== 'tv') { const s = G.shake * .014 * (G.viewNow === 'passby' ? lens / 62 : 1); c.rotateX(R(-s, s)); c.rotateY(R(-s, s)); c.rotateZ(R(-s, s)); }
    if (dt && G.viewNow === 'mirino' && T.heli) G.gunShake(c, p);
    /* a wide, low page (the phone turned, the app's bar on top) shows the same width of world as a taller one, only less sky and ground:
       so nothing on the screen changes size when the app turns */
    lens = snap || G.viewNow === 'passby' || G.viewNow === 'mirino' || G.viewNow === 'laser' || G.viewNow === 'tv' ? fov : U.damp(lens, fov, 4, dt); c.fov = 2 * Math.atan(Math.tan(lens * U.D2R / 2) / Math.max(1, c.aspect / 1.9) / Math.max(.75, G.viewNow === 'cabina' ? zm > 1 ? U.lerp(zm, 1, G.lean) : Math.min(1, zm / .6) : zm)) / U.D2R;      // in the cockpit, looking ahead, it is not the lens that closes: the head goes up to the glass (eyeZ, 12a-cockpit)
  };
  const m4 = new THREE.Matrix4(), o3 = new V3();
}
