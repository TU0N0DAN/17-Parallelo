/* Crews who leave their aircraft: ejection seat, parachute, the wait on the ground beside a smoke
   signal, and the helicopters that come to fetch them. */
{
  const U = G.U, W = G.W, fx = G.fx, GB = G.GB, V3 = THREE.Vector3, Q = THREE.Quaternion, R = U.rand, X = new V3(1, 0, 0), Y = new V3(0, 1, 0);
  const a = new V3(), b = new V3(), q = new Q(), list = G.pilots = []; G.me = null;       // G.me: the player's own pilot, once out of the aircraft
  let geo = {}, mat; const M = () => mat || (mat = G.mat({ double: true }));
  /* a man about 1.8 m tall, origin at the hips; pose: hanging in the straps or standing */
  const man = (side, sit) => {
    const k = side + (sit ? 1 : 0); if (geo[k]) return geo[k]; const g = new GB(), suit = side === 'us' ? 0x66704a : 0x7a7350, vest = side === 'us' ? 0x3f4631 : 0x5a4a36, skin = 0xc99a76, hel = side === 'us' ? 0xf1efe6 : 0xe6e2d4;
    g.box(0, .32, 0, .44, .62, .27, suit, .92); g.box(0, .36, 0, .47, .4, .31, vest); g.box(0, .76, .01, .27, .3, .29, hel, .85, .85); g.box(0, .74, -.13, .2, .13, .06, 0x15191c); g.box(0, .64, -.12, .15, .1, .08, 0x2c3130);
    for (const s of [-1, 1]) { const hip = [s * .13, .02, 0], kn = sit ? [s * .15, .02, -.42] : [s * .14, -.42, -.03], ft = sit ? [s * .15, -.42, -.44] : [s * .14, -.84, .02], sh = [s * .27, .56, 0], el = sit ? [s * .32, .3, -.22] : [s * .36, .86, -.05], hd = sit ? [s * .1, .2, -.42] : [s * .3, 1.16, 0]; g.beam(hip, kn, .17, suit); g.beam(kn, ft, .14, suit); g.box(ft[0], ft[1] - .04, ft[2] - .06, .13, .11, .3, 0x1d1c1a); g.beam(sh, el, .12, suit); g.beam(el, hd, .1, suit); g.box(hd[0], hd[1], hd[2], .1, .11, .1, skin); }
    const o = g.geo(); o.shared = true; return geo[k] = o;
  };
  const seatG = () => { if (geo.seat) return geo.seat; const g = new GB(); g.box(0, -.12, .05, .5, .16, .5, 0x3a4032); g.box(0, .42, .32, .48, 1.05, .14, 0x2b2f28); g.box(0, 1, .3, .36, .2, .16, 0x23271f); for (const s of [-1, 1]) { g.beam([s * .2, -.6, .4], [s * .2, 1.05, .42], .07, 0x6b706a); for (let i = 0; i < 3; i++) g.box(s * .06 * (i + .5), 1.13, .2, .05, .05, .05, i % 2 ? 0x161616 : 0xf0c52b); } const o = g.geo(); o.shared = true; return geo.seat = o; };
  const add = (side, player, pos, vel, ph, early) => {
    const o = new THREE.Group(), P = { side, player, pos, vel, t: 0, ph, early, wait: 0, k: 0, o, sm: 0, saved: false, name: TX('Pilot', 'Pilota') };
    P.body = new THREE.Mesh(man(side, ph === 'seat'), M()); P.seat = new THREE.Mesh(seatG(), M()); P.seat.visible = ph === 'seat'; P.body.sense = G.SENSE.person; P.seat.sense = G.SENSE.bomb; P.chute = new THREE.Mesh(G.chute(), M()); P.chute.sense = G.SENSE.chute; P.chute.visible = false; o.add(P.body, P.seat, P.chute); G.scene.add(o); list.push(P); if (G.net.on) G.net.man(P); return P;
  };
  G.addPilot = (side, pos, vel) => { if (list.length > 40) return null; const on = G.net.on; G.net.on = false; const P = add(side, false, pos, vel, 'fall', true); G.net.on = on; P.remote = true; return P; }; G.dropPilot = i => drop(i);
  /* computer crews bail out by themselves */
  G.bail = p => { if (list.length > 18 || p.mirror) return; add(p.side, false, p.pos.clone().add(new V3(R(-5, 5), 5, R(-5, 5))), p.vel.clone().multiplyScalar(.35), 'fall', true); };

  /* ---------- the player pulls both handles ---------- */
  G.canEject = () => { const p = G.player; return !!p && G.state === 'play' && !p.T.heli && !G.me && p.alive; };      // once she is lost it is too late
  /* an aircraft that is lost or nearly: MAYDAY, or the damage that is written in red (HEALTH, ills in 12-hud). Only then leaving her costs nothing: out of one that still flies well it is a death like any other */
  G.critical = p => { const D = p.dmg; return !!(p.mayday || p.doom || p.hp <= p.T.hp * .2 || D.wing || D.fin || D.el > .6 || D.ai > .6 || D.ru > .6 || G.FAIL.engine(p) > 1); };
  G.eject = () => {
    if (!G.canEject()) return false; const p = G.player, whim = p.whim = !G.critical(p), o = p.q, up = new V3(0, 1, 0).applyQuaternion(o), at = a.set(...p.T.eye).applyQuaternion(o).add(p.pos).clone(), v = p.vel.clone();
    if (up.y < .15) up.lerp(Y, .75).normalize();          // the seat rights itself a little when fired upside down
    v.multiplyScalar(.92).addScaledVector(up, 24).addScaledVector(Y, 8); const P = G.me = add(p.side, true, at, v, 'seat'); P.up = up; P.q = o.clone(); P.o.quaternion.copy(P.q);
    for (let i = 0; i < 7; i++) fx.puff(at.x, at.y, at.z, p.vel.x * .6 + R(-9, 9), p.vel.y * .6 + R(0, 12), p.vel.z * .6 + R(-9, 9), 1, R(3, 6), R(.6, 1.2), 0xe9e6dd, 0xb9b5ac, { drag: 1.5 }); G.audio.eject(); if (navigator.vibrate) try { navigator.vibrate([60, 40, 120]); } catch (e) { /* not allowed here */ }
    p.safe = 0; p.die(null, 'eject'); G.stats.ejects++; G.mark('ejects'); if (whim) { P.paid = true; G.mark('deaths'); }
    G.deadT = 1e6; G.say(TX('Out! Seat ejected', 'Fuori! Seggiolino espulso'), 'danger', 2.4); G.ejects = 0; return true;
  };

  /* the player moves on to another aircraft: his man stays where he is, for a helicopter to find */
  G.releaseMe = () => { const P = G.me; if (!P) return; G.me = null; P.player = false; if (P.ph === 'splat') { const i = list.indexOf(P); if (i >= 0) drop(i); return; } P.mine = true; P.wait = 0; if (G.net.on) G.net.released(P); if (P.saved) { if (P.h && P.h.crew) P.h.crew--; const i = list.indexOf(P); if (i >= 0) drop(i); } };

  /* ---------- falling, hanging, waiting. The canopy opens by itself about five hundred metres above the ground, or at once if the man is lower ---------- */
  const OPEN = 500;
  const land = P => {
    P.ph = 'terra'; P.pos.y = W.ground(P.pos.x, P.pos.z) + .92; P.vel.set(0, 0, 0); P.t = 0; P.body.geometry = man(P.side, false); P.o.quaternion.identity(); P.o.rotation.y = R(0, 6); P.chute.visible = true; P.chute.position.set(3.4, -.5, 2.6); P.chute.scale.set(3.6, .5, 3.6); P.chute.rotation.set(.12, 0, .1); P.water = W.isWater(P.pos.x, P.pos.z);
    if (P.player) { G.say(P.water ? TX('In the water: wait for rescue', 'In acqua: attendi i soccorsi') : TX('On the ground: wait for the helicopter', 'A terra: attendi l’elicottero'), 'good', 4); G.sendRescue(P.side, P); }
  };
  /* whoever reaches the ground before the parachute has done its work is no pilot any more, only a stain laid on the land: nobody to rescue, and for the player a death like any other, not an ejection that went well.
     The phone he belongs to decides (others are told, event g in 13b-net) */
  const HARD = 24, stains = []; let gMat;
  const gore = (x, z, dx, dz) => {
    const g = new GB(), wet = W.isWater(x, z), y = (u, v) => wet ? .5 : W.ground(u, v) + .07, n = 30, rim = [], C = [x, y(x, z) + .03, z], UPW = [x, -1e5, z], RED = [0x5c0c09, 0x6f100c, 0x4a0907, 0x7d1510], put = (r, a) => { const k = 1 + .55 * Math.max(0, Math.cos(a - Math.atan2(dz, dx))), u = x + Math.cos(a) * r * k, v = z + Math.sin(a) * r * k; return [u, y(u, v), v]; };      // drawn out the way he was going
    for (let i = 0; i < n; i++) { const a = i / n * U.TAU; rim.push([put(.75 + R(0, .25), a), put(i % 3 ? R(1.2, 1.7) : R(2.1, 3.9), a + R(-.06, .06))]); }
    for (let i = 0; i < n; i++) { const [a0, a1] = rim[i], [b0, b1] = rim[(i + 1) % n], c = RED[i % 4]; g.tri(C, a0, b0, 0x3d0706, UPW); g.tri(a0, a1, b1, c, UPW); g.tri(a0, b1, b0, c, UPW); }
    for (let i = 0; i < 34; i++) { const a = R(0, U.TAU), r = R(2.2, 7) , s = R(.07, .34), c = put(r, a), q = [0, 1, 2, 3, 4].map(k => { const b = k / 5 * U.TAU + a, m = s * (k ? 1 : 1.9), u = c[0] + Math.cos(b) * m, v = c[2] + Math.sin(b) * m; return [u, y(u, v), v]; }); for (let k = 1; k < 4; k++) g.tri(q[0], q[k], q[k + 1], RED[i % 4], UPW); }
    if (!wet) { for (let i = 0; i < 16; i++) { const a = R(0, U.TAU), p = put(R(.1, i < 9 ? 1 : 3.4), a), s = R(.1, .3); g.box(p[0], p[1] + s * .2, p[2], s * 1.5, s * .7, s, [0x8c1c15, 0x6a0f0b, 0xa5332a, 0xd8cbb4, 0x54583d][i % 5], R(.5, .9), R(.5, .9)); } const h = put(R(1.6, 2.6), R(0, U.TAU)); g.box(h[0], h[1] + .13, h[2], .27, .28, .29, 0xe9e5d8, .8, .8); g.box(h[0], h[1] + .1, h[2] - .14, .2, .12, .05, 0x15191c); }
    const m = new THREE.Mesh(g.geo(), gMat || (gMat = G.mat({ double: true, offset: -2 }))); m.sense = G.SENSE.person; m.frustumCulled = false; m.renderOrder = 1.6; G.scene.add(m); stains.push(m); if (stains.length > 14) wipe(0);
    for (let i = 0; i < 16; i++) fx.puff(x + R(-.4, .4), C[1] + .3, z + R(-.4, .4), dx * .12 + R(-6, 6), R(2, 9), dz * .12 + R(-6, 6), R(.15, .4), R(.5, 1.5), R(.35, .8), 0x7d120d, 0x4a0907, { grav: 20, drag: .5 }); if (wet) fx.splash(x, z, .35);
  };
  const wipe = i => { const m = stains[i]; G.scene.remove(m); m.geometry.dispose(); stains.splice(i, 1); };
  const splat = G.splat = P => {
    gore(P.pos.x, P.pos.z, P.vel.x, P.vel.z); if (P.pos.distanceToSquared(G.camPos) < 1e6) G.audio.splat(); P.ph = 'splat'; P.pos.y = W.ground(P.pos.x, P.pos.z) + .3; P.vel.set(0, 0, 0); P.o.position.copy(P.pos); P.o.visible = false; if (!P.remote && P.pid && G.net.on) G.net.splat(P);
    if (P.player) { G.stats.ejects--; G.mark('ejects', -1); if (!P.paid) G.mark('deaths'); G.deadWhy = TX('Failed to eject', 'Lancio fallito'); G.shake = Math.max(G.shake, .6); if (navigator.vibrate) try { navigator.vibrate(90); } catch (e) { /* not allowed here */ } } else { const i = list.indexOf(P); if (i >= 0) drop(i); }
  };
  G.stepPilots = dt => {
    for (let i = list.length - 1; i >= 0; i--) {
      const P = list[i], agl = P.pos.y - W.ground(P.pos.x, P.pos.z); P.t += dt;
      if (P.ph === 'seat') {
        if (P.t < .45) { P.vel.addScaledVector(P.up, 95 * dt); fx.spot(P.pos.x, P.pos.y - .8, P.pos.z, R(3, 5), 0xffc070, 1, G.SENSE.motor); fx.puff(P.pos.x, P.pos.y - 1, P.pos.z, P.vel.x * .5, P.vel.y * .4 - 9, P.vel.z * .5, .5, 2.4, .7, 0xf0ede4, 0xc9c5bc, { drag: 2 }); }
        P.vel.y -= 9.8 * dt; P.vel.multiplyScalar(Math.exp(-.5 * dt)); P.o.quaternion.multiply(q.setFromAxisAngle(X, dt * 1.1)); if (P.t > 1.25) { P.ph = 'fall'; P.t = 0; P.seat.visible = false; fx.puff(P.pos.x, P.pos.y, P.pos.z, P.vel.x, P.vel.y - 8, P.vel.z, .4, 1.6, .5, 0x3a4032, 0x55594d); }
      } else if (P.ph === 'fall') {
        P.vel.y = Math.max(P.vel.y - 9.8 * dt, -82); const d = Math.exp(-.42 * dt); P.vel.x *= d; P.vel.z *= d; P.o.quaternion.multiply(q.setFromAxisAngle(X, dt * .8)); if (agl < OPEN && P.t > .35) { P.ph = 'chute'; P.t = 0; P.chute.visible = true; P.body.geometry = man(P.side, false); if (P.player) { G.audio.chute(); G.say(TX('Parachute open', 'Paracadute aperto'), 'good', 2.4); } }
      } else if (P.ph === 'chute') {
        const k = U.smooth(0, 1.1, P.t); P.vel.x = U.damp(P.vel.x, 3, 1.1, dt); P.vel.z = U.damp(P.vel.z, 1, 1.1, dt); P.vel.y = U.damp(P.vel.y, -11, 2.4, dt); P.chute.scale.setScalar(.6 + 3.6 * k); P.chute.position.set(0, 1 + 8 * k, 0); P.o.quaternion.setFromAxisAngle(a.set(Math.cos(P.t * .7), 0, Math.sin(P.t * .7)), Math.sin(P.t * 1.35) * .17);
      } else if (P.ph === 'terra') {
        P.wait += dt; P.sm -= dt; if (P.sm < 0 && P.pos.distanceToSquared(G.camPos) < 6e7) { P.sm = .16; const c = P.side === 'us' ? 0xf07a2a : 0x46c06a; const near = G.camPos.distanceToSquared(P.pos) < 6400; fx.puff(P.pos.x + 13, P.pos.y - .5, P.pos.z - 9, R(1.5, 3), R(3, 6), R(-1.4, 0), .5, near ? R(2, 3.4) : R(6, 10), near ? R(2, 3) : R(3.4, 5), c, c, { drag: .25 }); } P.body.rotation.z = Math.sin(P.t * 5) * .05;
        if (P.player && !P.h && P.taken && !(P.taken.p.alive && P.taken.P === P && P.taken.st === 'go')) G.sendRescue(P.side, P);      // the one that was coming was shot down: another
        if (P.wait > (P.player ? 1e9 : P.mine ? 600 : 400)) { drop(i); continue; } P.o.position.copy(P.pos); continue;
      } else if (P.ph === 'casa' || P.ph === 'splat') continue; else if (P.ph === 'bordo') { if (!P.h || !P.h.alive) { if (P.h && !P.h.alive) { P.h = null; P.ph = 'fall'; P.early = true; P.saved = false; P.o.visible = true; P.chute.visible = false; P.vel.set(0, 2, 0); P.t = 0; if (P.player) G.say(TX('Helicopter shot down!', 'Elicottero abbattuto!'), 'danger'); } continue; } P.pos.copy(P.h.pos); continue; }
      P.pos.addScaledVector(P.vel, dt); P.o.position.copy(P.pos); if (P.pos.y < W.ground(P.pos.x, P.pos.z) + .92) { if (!P.remote && (P.ph !== 'chute' || P.vel.y < -HARD)) splat(P); else land(P); }
    }
  };
  const drop = i => { G.scene.remove(list[i].o); list.splice(i, 1); }; G.clearPilots = () => { while (list.length) drop(0); while (stains.length) wipe(0); G.me = null; };
  const board = (P, h) => { P.ph = 'bordo'; P.h = h; P.o.visible = false; h.crew++; if (G.net.on) G.net.boarded(P, h); };
  /* the player himself, put down by the helicopter: he stands beside it, and it is time for another aircraft */
  const arrive = P => { const h = P.h, x = h ? h.pos.x + 7 : P.pos.x, z = h ? h.pos.z + 3 : P.pos.z; P.saved = true; P.ph = 'casa'; P.h = null; P.pos.set(x, W.ground(x, z) + .92, z); P.vel.set(0, 0, 0); P.o.visible = true; P.o.position.copy(P.pos); P.o.quaternion.identity(); P.chute.visible = P.seat.visible = false; P.body.geometry = man(P.side, false); if (G.onHome) G.onHome(P); }; G.arrive = arrive;
  const save = (P, why) => { if (G.net.on) G.net.saved(P); if (P.player) { arrive(P); return; } P.saved = true; const i = list.indexOf(P); if (i >= 0) drop(i); if (G.onSaved) G.onSaved(P, why); };

  /* ---------- the player flying the rescue ---------- */
  G.pickup = 0; G.stepRescue = dt => {
    const h = G.player; G.pickup = 0; if (!h || !h.alive || !h.T.heli) return; const slow = Math.hypot(h.vel.x, h.vel.z) < 8;
    for (const P of list) if (P.ph === 'terra' && P.side === h.side && h.crew < h.T.seats) { const d = Math.hypot(P.pos.x - h.pos.x, P.pos.z - h.pos.z); if (d < 34 && h.pos.y - P.pos.y < 16 && slow) { P.k += dt; G.pickup = Math.max(G.pickup, P.k / 2.4); if (P.k > 2.4) { board(P, h); G.stats.score += 200; G.say(TX('Pilot aboard: take him back to base', 'Pilota a bordo: riportalo alla base'), 'good', 4); G.audio.sel(); } } else P.k = Math.max(0, P.k - dt); }
    if (h.crew && slow && h.pos.y - W.ground(h.pos.x, h.pos.z) < 20 && W.baseAt(h.pos.x, h.pos.z) === h.side) { const l = list.filter(P => P.h === h); for (const P of l) save(P, 'tuo'); h.crew = 0; }
  };

  /* ---------- computer rescue helicopters ---------- */
  /* fly to a point at a height above the ground; the last metres are eased in */
  G.heliTo = (p, x, z, agl, dt, fast = 1) => {
    const c = p.ctrl, H = p.T.heli, dx = x - p.pos.x, dz = z - p.pos.z, d = Math.hypot(dx, dz), e = U.wrap(Math.atan2(dx, -dz) - p.att.h), sn = Math.sin(p.att.h), cs = Math.cos(p.att.h), fw = p.vel.x * sn - p.vel.z * cs; p.eng = true;
    /* the ground ahead: rise in time, and slow down where the slope is steeper than the machine can climb */
    let g = W.ground(p.pos.x, p.pos.z), cap = H.v * (p.rush || 1) * .95 * fast; const v = Math.max(14, fw), clr = Math.min(agl, 32); for (let i = 1; i <= 9; i++) { const l = Math.min(i * 1.2 * v, d + 20), x1 = p.pos.x + sn * l, z1 = p.pos.z - cs * l; let h = W.ground(x1, z1); if (i < 7 && l < d - 25) { const s = W.hitAt(x1, Math.min(p.pos.y, h + 90) - 3, z1, 9); if (s) h = s.y + s.hy + 6; } if (i < 6) g = Math.max(g, h); const nd = h + clr - p.pos.y; if (nd > 0) cap = Math.min(cap, H.up * .7 * l / nd); }
    const want = Math.min(cap, Math.max(0, (d - 3) * .3), Math.sqrt(6 * d)) * U.smooth(1.3, .25, Math.abs(e)), rl = p.agl < 45 ? .5 : 1;
    c.yaw = 0; c.roll = d > 8 ? U.clamp(e * 1.7, -rl, rl) : 0; c.pitch = U.clamp((fw - want) * .09, -1, 1); if (Math.abs(c.pitch) < .06 && want > 1) c.pitch = -.07; if (d < 26) { p.pos.x += dx * Math.min(1, dt * .9); p.pos.z += dz * Math.min(1, dt * .9); }
    c.coll = U.clamp((g + agl - p.pos.y) * .13, -1, 1); return d;
  };
  const Pilot = class {                                   // go out, land beside the man, bring him home
    constructor(p, P) { p.ai = this; this.p = p; p.rush = 1.5; this.role = 'rescue'; this.skill = .5; this.P = P; this.t = 0; this.st = 'go'; this.home = W.BASE[p.side].pad; }
    /* where he takes his passenger: the nearest place of ours, airfield, forward base, landing zone or carrier */
    near() { return haven(this.p.side, this.p.pos, W.cat()); }
    update(dt) {
      const p = this.p, P = this.P; if (this.st === 'casa' && !this.sure) { this.sure = true; if (p.crew && !this.alert) this.home = this.near(); } const [hx, hz] = this.home; p.trigger = false; this.t += dt; p.ctrl.brake = 0; if (p.threat && p.threat < 1200 && p.flCd <= 0) p.flare();
      if (p.ground && this.st !== 'fine') { p.eng = true; p.ctrl.coll = this.hold > 0 ? 0 : .6; if (this.hold > 0) { this.hold -= dt; if (this.hold <= 0 && this.st === 'go' && P.ph === 'terra') { board(P, p); if (P.player) G.onSaved(P, 'soccorso'); const n = list.find(o => o.ph === 'terra' && o.side === p.side && !o.taken && Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z) < 5000); if (n && p.crew < p.T.seats) { n.taken = this; this.P = n; } else this.st = 'casa'; } } return; }
      if (this.st === 'go') {
        if (P.ph !== 'terra' && P.ph !== 'chute' && P.ph !== 'fall') { this.st = 'casa'; return; } const wet = P.water, d = G.heliTo(p, P.pos.x + 5, P.pos.z + 5, 60, dt); if (d > 130 && p.agl < 26) { p.ctrl.pitch = p.ctrl.roll = 0; p.ctrl.coll = 1; } if (d < 130) { const low = d < 24 && P.ph === 'terra'; G.heliTo(p, P.pos.x + 5, P.pos.z + 5, low ? (wet ? 6 : 1) : 26, 0, .5); if (low) { p.ctrl.coll = U.clamp(p.ctrl.coll, -.5, 1); if (p.agl < 10) { this.wk = (this.wk || 0) + dt; if (this.wk > (wet ? 3 : 7)) { /* on a slope the wheels may never touch: after a while he is taken aboard from the hover, as from the water */ this.wk = 0; board(P, p); if (P.player) G.onSaved(P, 'soccorso'); this.st = 'casa'; } } } } this.hold = 2.6;
      } else if (this.st === 'casa') { const d = G.heliTo(p, hx, hz, 70, dt); if (this.alert && d < 1800 && p.pos.distanceTo(G.camPos) > 4000) { for (const o of list.filter(o => o.h === p)) save(o, 'soccorso'); p.gone = true; return; } if (d > 130 && p.agl < 26) { p.ctrl.pitch = p.ctrl.roll = 0; p.ctrl.coll = 1; } if (d < 110) { G.heliTo(p, hx, hz, d < 14 ? 1 : 30, 0, .5); if (d < 14) p.ctrl.coll = Math.max(p.ctrl.coll, -.5); } if (d < 40 && p.agl < 8) { this.st = 'fine'; this.t = 0; for (const o of list.filter(o => o.h === p)) save(o, 'soccorso'); } }
      else { p.ctrl.coll = p.ground ? 0 : -.4; p.ctrl.pitch = p.ctrl.roll = 0; if (this.t > 6 && !(G.me && G.me.h === p)) p.gone = true; }
    }
  };
  const haven = (side, at, c) => { const l = [W.BASE[side].pad, post0(side, at)]; if (side === 'us') { for (const o of W.gen.lz) l.push(o.pads[0]); const k = W.lhaPad(3); if (c) l.push([c.x + 8, c.z + 70]); if (k) l.push([k.x, k.z]); } else if (W.BASE.gl && W.BASE.gl.side === side && W.BASE.gl.pad) l.push(W.BASE.gl.pad); return l.reduce((a, b) => Math.hypot(a[0] - at.x, a[1] - at.z) <= Math.hypot(b[0] - at.x, b[1] - at.z) ? a : b); };
  /* the nearest place of ours a helicopter can start from: the airfield pad, or the forward base while it stands */
  const post0 = (side, at) => { const pad = W.BASE[side].pad, f = side === 'us' && W.objectives.find(o => o.kind === 'base' && !o.dead); if (!f) return pad; const q = [f.x - 330, f.z + 60]; return Math.hypot(q[0] - at.x, q[1] - at.z) < Math.hypot(pad[0] - at.x, pad[1] - at.z) - 1500 ? q : pad; };
  /* for the player nothing comes out of thin air: a rescue helicopter of ours already in flight turns round for him, or, if none is nearer than our nearest pad, one takes off from there (Vincenzo).
     For the others it takes off from the pad, or, when that is too far to be of any use, it was waiting in the air a few kilometres away and goes back there */
  const forMe = (side, P) => {
    const far = o => Math.hypot(o[0] - P.pos.x, o[1] - P.pos.z), pad = haven(side, P.pos), up = G.planes.filter(a => a.alive && !a.gone && !a.mirror && !a.player && !a.mayday && a.side === side && a.T.heli && !a.ground && a.ai && a.ai.role === 'rescue' && a.ai.st !== 'fine' && a.crew < a.T.seats).map(a => [far([a.pos.x, a.pos.z]), a]).sort((m, n) => m[0] - n[0])[0];
    if (up && up[0] < far(pad)) { const h = up[1], A = h.ai; if (A.st === 'go' && A.P && A.P !== P && A.P.taken === A) A.P.taken = null; A.P = P; A.st = 'go'; A.sure = A.alert = false; A.hold = 2.6; A.home = pad; P.taken = A; return h; }
    const T = G.TYPES[G.RESCUE[side]], h = new G.Plane(G.RESCUE[side], { safe: 2 }); h.place(pad[0], W.ground(pad[0], pad[1]) + T.gear, pad[1], Math.atan2(P.pos.x - pad[0], pad[1] - P.pos.z), 0); h.ground = true; h.rpm = .2; P.taken = new Pilot(h, P); P.taken.home = pad; P.taken.hold = 0; return h;
  };
  G.sendRescue = (side, P) => {
    if (P.player) return forMe(side, P);
    const type = G.RESCUE[side], B = W.BASE[side], T = G.TYPES[type], h = new G.Plane(type, { safe: 2 });
    const post = post0(side, P.pos), px = post[0] - P.pos.x, pz = post[1] - P.pos.z, pd = Math.hypot(px, pz), air = pd > 9000, near = !air && post !== B.pad; let home = post;
    if (air) { let D = 6000; const at = d => [P.pos.x + px / pd * d, P.pos.z + pz / pd * d], c = G.camPos; let [x, z] = at(D); if (Math.hypot(x - c.x, z - c.z) < 3500) [x, z] = at(D = 9000); h.place(x, W.ground(x, z) + 90, z, Math.atan2(-px, pz), 40); h.flown = true; h.gearDn = !T.rgear; h.gearK = T.rgear ? 0 : 1; home = [x, z]; }
    else if (near) { h.place(post[0], W.ground(post[0], post[1]) + 40, post[1], Math.atan2(P.pos.x - post[0], post[1] - P.pos.z), 0); h.flown = true; }
    else { h.place(B.pad[0], B.y + T.gear, B.pad[1], B.out, 0); h.ground = true; h.rpm = .2; } P.taken = new Pilot(h, P); P.taken.home = home; P.taken.alert = air; P.taken.hold = near || air ? 2.6 : 0; return h;
  };
  let wait = 6; G.directRescue = dt => {
    wait -= dt; if (wait > 0) return; wait = 4; const me = G.player;
    for (const s of ['us', 'vp']) { const mine = me && me.alive && me.T.heli && me.side === s ? me.pos : null; /* a player with a helicopter has first claim on everybody within reach */ if (G.planes.filter(p => p.alive && p.side === s && p.ai && p.ai.role === 'rescue').length > 1) continue; const B = W.BASE[s], l = list.filter(P => P.ph === 'terra' && P.side === s && !P.player && !P.h && !(P.taken && P.taken.p.alive && P.taken.st === 'go') && !(mine && Math.hypot(P.pos.x - mine.x, P.pos.z - mine.z) < 14000)).sort((m, n) => Math.hypot(m.pos.x - B.x, m.pos.z - B.z) - Math.hypot(n.pos.x - B.x, n.pos.z - B.z)); if (l[0]) G.sendRescue(s, l[0]); }
  };
  G.HeliPilot = Pilot;
}
