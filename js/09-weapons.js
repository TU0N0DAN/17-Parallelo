/* Everything that leaves an aircraft: bullets, missiles, flares, bombs, wreckage. Plus ground fire. */
{
  const U = G.U, W = G.W, fx = G.fx, V3 = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4, R = U.rand;
  const a = new V3(), b = new V3(), c = new V3(), q = new Q(), m4 = new M4(), one = new V3(1, 1, 1), FWD = new V3(0, 0, -1);
  /* the player can hurt anybody, his own side included; the others only the enemy */
  const fair = (own, p) => p.side !== own.side || (!!own.player && p !== own);
  G.launches = [];                                       // where missiles have left the ground, for the all-round set
  G.flares = []; G.chaffs = []; G.wrecks = []; const SH = [];             // SH: anti-aircraft shells on their way up
  /* a thing on the ground, seen as something a missile can follow */
  G.markOf = s => s.mk || (s.mk = { s, pos: new V3(s.x, Math.max(s.y + s.hy * .7, W.ground(s.x, s.z) + 2), s.z), vel: new V3(), get alive() { return s.alive; } });

  /* ---------- bullets ---------- */
  const CAP = 600, B = { n: 0, own: new Array(CAP) }; const KEYS = ['x', 'y', 'z', 'vx', 'vy', 'vz', 't', 'age', 'dmg', 'col', 'ex']; for (const k of KEYS) B[k] = new Float64Array(CAP);
  G.bullet = (x, y, z, vx, vy, vz, life, own, dmg, col, ex = 0) => {
    if (B.n >= CAP) return; const i = B.n++; B.x[i] = x; B.y[i] = y; B.z[i] = z; B.vx[i] = vx; B.vy[i] = vy; B.vz[i] = vz; B.t[i] = life; B.age[i] = 0; B.own[i] = own; B.dmg[i] = dmg; B.col[i] = col; B.ex[i] = ex;
  };
  const kill = i => { const e = --B.n; if (i !== e) { for (const k of KEYS) B[k][i] = B[k][e]; B.own[i] = B.own[e]; } B.own[e] = null; };
  /* segment p->d against a box centred at (0,cy,cz) */
  const slab = (p, d, hx, hy, hz, cy, cz) => {
    let t0 = 0, t1 = 1; for (const [o, v, h] of [[p.x, d.x, hx], [p.y - cy, d.y, hy], [p.z - cz, d.z, hz]]) { if (Math.abs(v) < 1e-9) { if (Math.abs(o) > h) return false; continue; } let s = (-h - o) / v, e = (h - o) / v; if (s > e) { const k = s; s = e; e = k; } if (s > t0) t0 = s; if (e < t1) t1 = e; if (t0 > t1) return false; } return true;
  };
  const strikes = (p, x0, y0, z0, x1, y1, z1, m) => {
    const T = p.T; a.set(x0, y0, z0).sub(p.prev); b.set(x1, y1, z1).sub(p.pos); const rr = T.len * .62 + T.span * .3 + 3; c.copy(b).sub(a); const L = c.length();
    const t = U.clamp(-a.dot(c) / (L * L + 1e-6), 0, 1); if ((a.x + c.x * t) ** 2 + (a.y + c.y * t) ** 2 + (a.z + c.z * t) ** 2 > rr * rr) return false;
    q.copy(p.q).conjugate(); a.applyQuaternion(q); c.applyQuaternion(q); const f = T.len * .042 + .45 + m;
    return slab(a, c, f, f * 1.15, T.len * .48, .1, 0) || slab(a, c, T.span * .46, .35 + m, T.len * .15 + m, 0, T.len * .05);
  };
  /* an explosive shell (gun.ex: how far its splinters reach, m): a flash, a puff of smoke, and damage to whatever stands on the ground around it */
  let shN = 0; const shell = (x, y, z, r, own, wet) => {
    if (r) W.blast(x, y, z, r, 30, own); fx.glow(x, y + 1, z, 0, 0, 0, 5, 12, .1, 0xfff0c0, 1); fx.glow(x, y + 1.5, z, 0, 3, 0, 4, 8, .22, 0xff8a30, .9); if (++shN % 3 === 0) G.audio.boom(x, y, z, .12);
    if (wet) fx.puff(x, 1, z, 0, R(14, 24), 0, 1, 3, .7, 0xe6eef0, 0xc8d6da, { grav: 28 }); else { fx.puff(x, y + 1.5, z, R(-3, 3), R(4, 9), R(-3, 3), 1.6, R(5, 8), R(.8, 1.4), 0x5b5043, 0x8d8271, { drag: 1.3 }); if (r) fx.dirt(x, y, z); }
  };
  /* a missile in the way of the player's rounds goes off there and then. One that is flown elsewhere (ghost): whoever flies it is told */
  const strikeM = (x0, y0, z0, x1, y1, z1, own, rad) => {
    for (let i = G.missiles.length - 1; i >= 0; i--) {
      const m = G.missiles[i]; if (m.owner === own || m.shot) continue; a.set(x0, y0, z0); c.set(x1 - x0, y1 - y0, z1 - z0); const t = U.clamp(b.copy(m.pos).sub(a).dot(c) / (c.lengthSq() + 1e-6), 0, 1); if (a.addScaledVector(c, t).distanceToSquared(m.pos) > rad * rad) continue;
      G.stats.hits++; G.hitMark = .16; m.shot = true; if (m.ghost) { G.net.shotDown(m); return true; } G.burstM(m, i); return true;
    }
    return false;
  };
  G.shotDown = mid => { const m = G.missiles.find(o => o.mid === mid && !o.ghost); if (m) G.burstM(m); };      // somebody on another phone has hit it
  G.burstM = (m, i = G.missiles.indexOf(m)) => { if (i < 0) return; fx.boom(m.pos.x, m.pos.y, m.pos.z, .5, 'mis'); if (G.tvBomb === m) G.tvBomb = null; off(i, 't'); };
  G.stepBullets = dt => {
    for (let i = 0; i < B.n; i++) {
      B.t[i] -= dt; B.age[i] += dt; if (B.t[i] <= 0) { kill(i--); continue; }
      const x0 = B.x[i], y0 = B.y[i], z0 = B.z[i], x1 = x0 + B.vx[i] * dt, y1 = y0 + B.vy[i] * dt, z1 = z0 + B.vz[i] * dt, own = B.own[i]; let gone = !!own.player && G.missiles.length > 0 && strikeM(x0, y0, z0, x1, y1, z1, own, 4 + B.age[i] * 1.6);
      if (!gone) for (const p of G.planes) {
        if (!p.alive || !fair(own, p)) continue;
        if (strikes(p, x0, y0, z0, x1, y1, z1, own.player ? 1.4 + B.age[i] * 1.6 : .25)) { fx.sparks(p.pos.x + R(-2, 2), p.pos.y + R(-1, 1), p.pos.z + R(-2, 2), p.vel.x, p.vel.y, p.vel.z); if (own.player) { G.stats.hits++; G.hitMark = .16; } p.hurt(B.dmg[i], own, 'cannone'); if (B.ex[i]) shell(p.pos.x, p.pos.y, p.pos.z, 0, own); gone = true; break; }
      }
      if (!gone) {
        B.x[i] = x1; B.y[i] = y1; B.z[i] = z1; const h = W.ground(x1, z1);
        if (y1 < h) { if (B.ex[i]) shell(x1, h, z1, B.ex[i], own, W.isWater(x1, z1)); else if (Math.random() < .5) W.isWater(x1, z1) ? fx.puff(x1, 1, z1, 0, R(10, 18), 0, .6, 1.8, .5, 0xe6eef0, 0xc8d6da, { grav: 28 }) : fx.dirt(x1, h, z1); gone = true; }
        else if (y1 < h + 170) { const s = W.hitAt(x1, y1, z1, 1.5) || W.hitAt((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, 1.5); if (s && s !== own.s) { const k = (s.kind === 'span' ? .06 : s.kind === 'ship' ? .1 : .55) * (B.ex[i] ? 1.8 : 1); fx.sparks(x1, y1, z1, 0, 4, 0); if (s.side !== own.side || own.player) W.hurt(s, B.dmg[i] * k, own); if (B.ex[i]) shell(x1, y1, z1, B.ex[i], own); if (own.player) G.stats.hits++; gone = true; } }
      }
      if (gone) kill(i--);
    }
  };
  G.drawBullets = () => { for (let i = 0; i < B.n; i++) { const k = Math.min(.026, B.age[i]); fx.tracer(B.x[i], B.y[i], B.z[i], B.vx[i] * k, B.vy[i] * k, B.vz[i] * k, B.col[i], .55); } for (const q of SH) fx.tracer(q.x, q.y, q.z, q.vx * .03, q.vy * .03, q.vz * .03, q.c, .95); };

  /* ---------- missiles ---------- */
  const HUNT = 8 * U.D2R, GND = 50;
  G.fireMissile = (p, k, target, at) => {
    const K = G.WPN[k], m = { k, W: K, owner: p, side: p.side, target, t: 0, pos: new V3(), prev: new V3(), dir: new V3(), lost: 0, fooled: false, sam: !!at };
    m.sa = !at && !!p.player && K.kind === 'radar' && !K.active; const far = !at && !!p.player && K.kind === 'radar' && K.far; m.life = far ? far.life : K.life; m.drag = far ? far.drag : K.drag || .075; if (!at && p.player && K.kind === 'ir') { m.life = 18; m.drag = .03; }
    if (at) { m.pos.copy(at); m.dir.copy(target.pos).sub(at).normalize(); m.dir.y = Math.max(m.dir.y, .55); m.dir.normalize(); m.speed = 90; m.v1 = K.spd; }
    else { const n = p.weapon.n, s = n & 1 ? -1 : 1; p.at([s * (p.T.heli ? 1.5 : p.T.span * .2), p.T.heli ? -.9 : -1.3, -1], m.pos); m.dir.copy(p.f); m.speed = p.speed; m.v1 = p.speed * .75 + K.spd; if (K.run) { m.run = 0; m.life = 1e9; } }      // K.run: it flies until the motor goes out, however long that takes
    if (!at && p.player && K.kind === 'ir' && target) m.locked = true;
    if (K.cam) { m.t = -.5; m.fall = 4; m.dv = p.vel.clone(); }      // the LGM drops clear for half a second before its motor lights
    if (K.active && p.player) { m.risk = target ? p.irst ? .1 : 0 : .2; m.free = !target; m.held = !!target; m.luck = Math.random(); }      // how likely it is to miss: see stepMissiles
    if (m.sa) { m.err = 0; m.ev = new V3(R(-1, 1), R(-1, 1), R(-1, 1)).normalize(); }
    if (k === 'aim7') { m.t = -1.5; m.fall = 4; m.dv = p.vel.clone(); }      // let go first, the motor lights a second and a half later
    m.prev.copy(m.pos); m.obj = new THREE.Mesh(G.store(K.cruise ? 'scalpw' : k), W.matGloss()); m.obj.sense = K.tv ? G.SENSE.bomb : G.SENSE.missile; m.obj.scale.setScalar(at ? 1 : 1.35); G.scene.add(m.obj); if (at) G.launches.push({ x: at.x, z: at.z, side: p.side, t: 0, m, to: target });
    m.small = k === 'strela' || k === 'chap'; m.obj.scale.setScalar(at && !m.small ? 1 : 1.35); m.trail = fx.missileTrail(!!at, at && !m.small); if (at) for (let i = 0; i < (m.small ? 4 : 9); i++) fx.puff(at.x + R(-3, 3), at.y - 3, at.z + R(-3, 3), R(-16, 16), R(1, 7), R(-16, 16), 3, R(9, 16), R(1.2, 2.4), 0xcfc4ae, 0xe2dccd, { drag: 1.6 }); G.missiles.push(m);
    if (K.cruise) { G.SCALP.launch(m, target); if (target.L) G.zoneTag(m, target); } else if (K.hyper) { G.KINZ.launch(m, target); if (target.L) G.zoneTag(m, target); m.what = m.what || target.name; } else if (K.gps) { const near = W.cities.some(c => !c.dead && Math.hypot(target.pos.x - c.x, target.pos.z - c.z) < 5500); m.target = { pos: target.pos.clone(), vel: new V3(), alive: true }; m.nav = { to: target.pos.clone(), e: new V3(), d: new V3(R(-1, 1), 0, R(-1, 1)).normalize(), at: Math.random() < (near ? .45 : .15) ? R(2, 14) : 1e9, till: 0 }; if (target.L) G.zoneTag(m, target); }      // around the city the enemy jams the satellites
    if (K.tv) { G.audio.release(); if (p.player && !K.gps && !K.laser) { G.tvBomb = m; m.top = Math.min(0, Math.asin(U.clamp(p.f.y, -1, 1))); m.life = 120; if (!target) { const c = Math.cos(m.top) / (Math.hypot(p.f.x, p.f.z) || 1); m.way = new V3(p.f.x * c, Math.sin(m.top), p.f.z * c); } m.tag = 'TV ' + (p.tvN = (p.tvN || 0) + 1); m.locked = !!p.tvp; } } else if (m.t < 0 && !K.cam && !K.hyper) { if (p.player) G.audio.release(); } else if (p.player || (p.pos && p.pos.distanceTo(G.camPos) < 1500)) G.audio.missile(m, !p.player);
    if (p.player) { G.stats.missiles++; if (K.kind !== 'ir' && K.kind !== 'radar' && !K.cam) G.say(K.call, 'radio'); if (K.cam) G.camMark(p, m); }
    if (G.net.on) G.net.fired(m); return m;
  };
  /* the player's own Sparrows and Sidewinders: of those that hit, 65 in 100 bring a fighter down at once and the second always does; a bomber takes three, at most four */
  const shot = (m, p) => {
    if (p.safe > 0) return; const n = p.shot = (p.shot || 0) + 1, last = p.T.big ? 4 : 2, dead = n >= last || (n === last - 1 && Math.random() < .65), D = G.level.dmgOut, T = p.T;
    p.hurt((dead ? 1e6 : Math.min(T.hp * .28, p.hp * .6)) / D, m.owner, m.W.short);
  };
  const burst = (m, d) => {
    if (m.W.col) { const n = fx.tower(m.pos.x, m.pos.y, m.pos.z, m.W.col, m.owner); if (m.owner.player && m.W.gps && G.opt.pip) G.pip = { k: 'nuke', n, t: 0, ang: Math.atan2(G.camPos.x - n.x, G.camPos.z - n.z) + .5 }; return; }
    if (m.W.kind === 'agm') { fx.boom(m.pos.x, m.pos.y, m.pos.z, m.W.boom || .85, 'bomb'); W.blast(m.pos.x, m.pos.y, m.pos.z, m.W.r, m.W.dmg, m.owner); return; }
    fx.boom(m.pos.x, m.pos.y, m.pos.z, m.sam && !m.small ? 1.5 : .9, 'mis');
    const mine = m.owner.player && (m.k === 'aim7' || m.k === 'aim9' || m.W.sure) && m.target && m.target.T ? m.target : null; if (mine && mine.alive) shot(m, mine);
    for (const p of G.planes) if (p !== mine && p.alive && fair(m.owner, p)) { const e = p.pos.distanceTo(m.pos) - p.T.len * .12, r = m.W.fuze * 2.4; if (e < r) p.hurt(m.W.dmg * (1 - (Math.max(0, e) / r) ** 2), m.owner, m.W.short); }
  };
  /* the crew have gone but the aircraft flies on: the missiles that were after her do not know, and follow her down */
  const hulk = p => p.left && p.wreck && p.wreck.hulk && p.wreck.alive ? p.wreck : null; G.smash = w => { w.plane.wreck = null; G.shatter(w.plane, false, w); scrap(w); if (!w.plane.wreck) w.plane.wreck = w; };
  const off = (i, how) => { const m = G.missiles[i]; if (G.net.on) G.net.ended(m, how); G.scene.remove(m.obj); m.trail.end(); G.missiles.splice(i, 1); };
  /* ---------- the guided missiles of the attack helicopters (Hellfire, Vikhr, Ataka: by in G.WPN). Whoever fired has to keep the target in sight to the end, inside the cone hold round the nose and with nothing in between; five times a second it is
     checked. Once that is lost for longer than WAIT the missile flies on without guidance, and takes up the target again if the sight comes back in time. Returns what to follow, or null, and leaves in b the point to steer for ---------- */
  const way = new V3(), WAIT = .7, guided = (m, dt) => {
    const K = m.W, o = m.owner, g = m.mark = m.mark || m.target, say = (en, it) => { if (o.player && !m.told) { m.told = true; G.say(K.short + ': ' + TX(en, it), 'warn'); } }; if (!g) return null;
    if ((m.chk = (m.chk || 0) - dt) < 0) { m.chk = .2; a.copy(g.pos).sub(o.pos); const d = a.length(); m.see = o.alive && !o.left && a.dot(o.f) > d * Math.cos(K.hold) && W.los(o.pos, b.copy(g.pos).setY(g.pos.y + 5)); if (m.see && K.by !== 'cmd' && G.meteo.jam(o.pos, g.pos, 5)) { m.see = false; m.wet = true; }      // rain, snow and sand stop a laser, not a radio
      if (!m.see && K.by === 'sal') m.alt = G.glint(m.side, m.pos, m.dir, .6, null, K.max); else m.alt = null; }      // a Hellfire left alone takes any laser of its own side that it can see: a wingman's, an SR-71's
    if (m.see) m.lost = 0; else if (m.alt && m.alt.alive) { m.lost = 0; m.target = m.alt; } else m.lost += dt; if (m.lost > WAIT) { say(m.wet ? 'laser disrupted by the storm' : 'guidance lost', m.wet ? 'laser disturbato dalla tempesta' : 'guida persa'); m.target = null; return null; }
    const t = m.target = m.see ? g : m.target || g, d = t.pos.distanceTo(m.pos); b.copy(t.pos).addScaledVector(t.vel, Math.min(4, d / Math.max(220, m.speed)) * .96);
    if (K.by === 'sal') { if (d > 900) b.y += Math.min((d - 900) * .34, 420); return t; }
    /* on the line from the helicopter to the target: where the missile should be a little further on */
    if (!m.see || d < 260) return t; c.copy(b).sub(o.pos); const L = c.length(); c.divideScalar(L); const s = a.copy(m.pos).sub(o.pos).dot(c) + 160 + m.speed * .4; if (s < L) { b.copy(o.pos).addScaledVector(c, s); if (K.by === 'cmd') b.y += 9 * U.clamp((d - 500) / 500, 0, 1); b.y = Math.max(b.y, W.ground(b.x, b.z) + 4); } return t;
  };
  G.stepMissiles = dt => {
    for (const p of G.planes) p.threat = 0; for (let i = G.launches.length - 1; i >= 0; i--) { const l = G.launches[i]; if ((l.t += dt) > 8 && !G.missiles.includes(l.m)) G.launches.splice(i, 1); }
    for (let i = G.missiles.length - 1; i >= 0; i--) {
      const m = G.missiles[i], K = m.W; if (m.ghost) { G.net.missile(m, i, dt); continue; } const cold = m.t < 0; m.t += dt; m.prev.copy(m.pos); if (cold && m.t >= 0 && !K.cam && !K.hyper && (m.owner.player || m.pos.distanceTo(G.camPos) < 1500)) G.audio.missile(m, !m.owner.player);
      if (K.cruise) {                                     // the SCALP too (09d-scalp)
        if (G.SCALP.fly(m, dt)) { burst(m); off(i); continue; } if (m.t > m.life) { off(i, 't'); continue; } m.obj.position.copy(m.pos); m.obj.quaternion.setFromUnitVectors(FWD, m.dir); continue;
      }
      if (K.hyper) {                                      // the Kinzhal flies by rules of its own (09c-kinzhal)
        if (G.KINZ.fly(m, dt)) { G.KINZ.end(m); burst(m); off(i); continue; } if (m.t > m.life) { off(i, 't'); continue; } const on = m.t >= 0 && m.run < K.max; m.obj.position.copy(m.pos); m.obj.quaternion.setFromUnitVectors(FWD, m.dir);
        a.copy(m.pos).addScaledVector(m.dir, -6); if (on) fx.spot(a.x, a.y, a.z, 17, 0xffc27a, 1, G.SENSE.motor); else if (m.speed > 1300 && m.t > 0) { b.copy(m.pos).addScaledVector(m.dir, 5); fx.spot(b.x, b.y, b.z, 5, 0xff9a5a, .7, G.SENSE.motor); } if (on) m.trail.push(a.x, a.y, a.z, dt, on); continue;
      }
      if (m.t < 0) m.fall += 9.8 * dt; else if (K.laser && !m.target && m.t > .22) { /* in the dark: see below */ } else if (K.cam) { if (!m.out) m.speed = U.damp(m.speed, m.v1, 1.7, dt); } else if (K.tv) m.speed = U.clamp(m.speed - (m.dir.y * 9.8 + m.speed * m.speed * 6e-5) * dt, 130, 330); else if (m.t < (m.sam ? 5 : 2.4)) m.speed = U.damp(m.speed, m.v1, m.sam ? .8 : 1.7, dt); else m.speed -= m.speed * (m.sam ? .03 : m.drag) * dt;
      /* the motor: while it burns the speed never drops under six tenths of the most it reached; at the end of its range it goes out and the missile falls, following nothing (the LGM exactly like an unguided bomb) */
      if (m.run !== undefined && m.t >= 0) { if (!m.out) { if (m.t > 2.4) m.speed = Math.max(m.speed, m.v1 * .6); if ((m.run += m.speed * dt) > K.run) { m.out = m.t; m.target = null; } } else { const d = Math.exp(-.02 * dt); if (K.cam) { a.copy(m.dir).multiplyScalar(m.speed); a.x *= d; a.z *= d; } else a.copy(m.dir).multiplyScalar(m.speed * Math.exp(-.12 * dt)); a.y -= GR * dt; m.speed = a.length(); m.dir.copy(a).divideScalar(m.speed); if (m.t - m.out > 90) m.life = 0; } }
      if (m.tag && K.tv && !m.nav) m.nosig = G.meteo.inside(m.pos) > .3 || G.meteo.inside(m.owner.pos) > .3;      // no television picture through a storm
      if (m.way) { m.dir.lerp(m.way, 1 - Math.exp(-5 * dt)).normalize(); }
      let g = m.target; if (g && !g.alive && !K.tv) g = m.target = hulk(g);      // the television bomb goes on to the place it was shown
      /* GPS and inertial platform: where it believes the coordinates are. With the satellites jammed, by the enemy or by a storm, the error grows by itself, once they are back it goes away */
      if (K.by && m.t > .22 && !m.out) { g = guided(m, dt); if (g) way.copy(b); else { m.dir.y -= 4 / m.speed * dt; m.dir.normalize(); } }
      if (m.nav) { const n = m.nav, me = m.owner.player; const wet = G.meteo.gps(m.pos); if (wet && n.till) n.till = Math.max(n.till, m.t + 1.5); if (!n.till && (wet || m.t > n.at)) { if (wet) n.till = m.t + 1.5; else { n.till = m.t + R(10, 45); n.at = 1e9; } if (me) G.say((m.tag || K.short) + TX(': GPS jammed, continuing on inertial', ': GPS disturbato, continua con l’inerziale'), 'warn', 3); } if (n.till && m.t < n.till) { n.v = (n.v || .8) + .5 * dt; n.e.addScaledVector(n.d, n.v * dt); } else { if (n.till) { n.till = 0; n.v = 0; if (me) G.say((m.tag || K.short) + TX(': GPS regained', ': GPS ritrovato'), 'info', 2.4); } n.e.multiplyScalar(Math.exp(-.7 * dt)); } g.pos.copy(n.to).add(n.e); g.pos.y = Math.max(n.to.y, W.ground(g.pos.x, g.pos.z)); }
      if (K.cam) g = m.target = m.out ? null : G.camAim(m);             // the point settled when it was fired (G.camMark)
      /* semi-active laser: it follows the light, wherever it comes from, and nothing else. In the dark it falls like any other bomb (fall, below) */
      if (K.laser) { const z = G.glint(m.side, m.pos, m.dir, .9, null, 14000, m.target); if (z) { m.dark = 0; m.lit = true; g = m.target = z; } else if ((m.dark = (m.dark || 0) + dt) > .35) { if (m.lit !== false) { m.lit = false; if (m.owner.player && !m.told) G.say(m.js > .1 ? TX('LGB: laser disrupted by the storm', 'LGB: laser disturbato dalla tempesta') : TX('LGB: laser lost, falling unguided', 'LGB: laser interrotto, cade senza guida'), 'warn', 3); m.told = m.js > .1; } g = m.target = null; } }
      if (!g && K.laser && m.t > .22) { a.copy(m.dir).multiplyScalar(m.speed); const d = Math.exp(-.02 * dt); a.x *= d; a.z *= d; a.y -= GR * dt; m.speed = a.length(); m.dir.copy(a).divideScalar(m.speed); } else if (!g && K.tv && !m.way && m.t > .22) { m.dir.y -= 9.8 / m.speed * dt; m.dir.normalize(); }
      /* a radar of its own (AIM-120, R-77): with nothing to follow it looks ahead by itself, in a narrow cone (HUNT), and goes for the aircraft nearest to its axis. The player's does not tell friend from foe */
      if (K.active && !g && !m.out && !m.dud && !m.fooled && m.t > .6 && (m.hunt = (m.hunt || 0) - dt) < 0) {
        m.hunt = .2; let s = 1e9; for (const p of G.planes) { if (!p.alive || p.ground || p.gone || p === m.owner || !fair(m.owner, p) || G.inClutter(p)) continue; a.copy(p.pos).sub(m.pos); const d = a.length(), an = Math.acos(U.clamp(a.dot(m.dir) / d, -1, 1)); if (d < 9300 && an < HUNT && an < s && !G.meteo.radar(m.pos, p.pos, p.id) && W.los(m.pos, p.pos)) { s = an; g = p; } }      // of several, the one nearest to the middle of the cone
        if (g) { m.target = g; m.lost = 0; if (m.risk !== undefined) { m.free = true; m.risk = .2; m.luck = Math.random(); } }
      }
      /* a storm in between shakes what follows a laser */
      if ((K.laser || K.cam) && (m.jt = (m.jt || 0) - dt) < 0) { m.jt = .2; const o = m.target || m.owner; m.js = G.meteo.through(m.pos, o.pos); }
      if (m.sa && !m.fooled && !m.out && !(g && g.hulk)) {                             // rides the player's own beam: takes up whatever is held, and goes straight on while nothing is
        const o = m.owner, L = o.alive && o.lock && o.lockT >= G.ACQ ? o.lock : null; g = L && Math.acos(U.clamp(a.copy(L.pos).sub(m.pos).normalize().dot(m.dir), -1, 1)) < K.gimbal ? L : null;
        if (g) m.led = true; else if (m.led) { m.led = false; if (o.alive && m.target && m.target.alive) G.say(TX('AIM-7: guidance lost', 'AIM-7: guida persa'), 'warn'); } m.target = g;
      } else if (g && K.active) { m.lost = G.inClutter(g) ? m.lost + dt : 0; if (m.lost > .7) g = m.target = null; }      // sees for itself; only the ground can hide a target
      else if (g && K.kind === 'radar' && !m.sam && !m.fooled) { const o = m.owner; a.copy(g.pos).sub(o.pos).normalize(); m.lost = o.alive && a.dot(o.f) > Math.cos(K.gimbal) && !(g.f && G.inClutter(g)) ? 0 : m.lost + dt; if (m.lost > .7) { if (m.owner.player) G.say(TX('AIM-7: guidance lost', 'AIM-7: guida persa'), 'warn'); g = m.target = null; } }
      else if (g && m.sam && K.kind === 'radar' && (g.f || g.hulk)) { if (m.owner.site && (m.sl = (m.sl || 0) - dt) < 0) { m.sl = .25; const r = m.owner.site.radar; m.hid = r ? !r.s.alive || !G.groundSees(r, g.pos) : !G.groundSees(m.owner.site, g.pos); } m.lost = G.inClutter(g) || m.hid ? m.lost + dt : 0; if (m.lost > .7) g = m.target = null; }      // down in the clutter or behind a hill the site loses its picture
      /* the player's Sparrow is as good as his steering: with the dot outside the circle its aim drifts off, back inside it settles again */
      if (m.sa && g) m.err = U.damp(m.err, G.offNose(m.owner, g) > G.ASE ? 320 : 0, m.err && G.offNose(m.owner, g) <= G.ASE ? 2.5 : 1, dt);
      /* the player's AIM-120 and R-77 are certain to hit only if the LOCK is kept to the end with the dot always inside the circle (ASE). Dot outside: 20 in 100 miss, LOCK or no LOCK. LOCK left with the dot inside: 10 in 100.
         A target found by itself: 20 in 100 */
      if (g && m.risk !== undefined && !m.free) { const o = m.owner; if (o.alive && o.lock === g) { if (G.offNose(o, g) > G.ASE) m.risk = .2; } else if (o.alive && G.tracked(o, g)) { /* TWS: its file is enough, whoever is in LOCK */ } else { m.free = true; m.risk = Math.max(m.risk, .1); } }
      /* right down on the ground (GND metres) the heat of the earth hides the engine: three times out of four the head goes for the ground behind the aircraft. One try for each missile */
      if (g && K.kind === 'ir' && !m.fooled && !m.duped && (g.player || g.human) && g.alive && g.agl <= GND && !g.ground && m.t > .4) { m.duped = true; if (Math.random() < .75) { const d = g.pos.distanceTo(m.pos), k = U.clamp(d * .5, 70, 200) / Math.max(1, g.speed); a.copy(g.pos).addScaledVector(g.vel, -k); a.y = W.ground(a.x, a.z); g = m.target = { pos: a.clone(), vel: new V3(), alive: true, t: 0 }; m.fooled = true; } }
      if (g && m.t > .22) {
        a.copy(g.pos).sub(m.pos); const d = a.length(); a.divideScalar(d); if (m.luck < m.risk && d < Math.max(400, m.speed * .7)) { m.dud = true; m.dir.y += .12; m.dir.normalize(); }
        if (m.dud) g = m.target = null;      // it has missed: straight on until the motor goes out
        else if (Math.acos(U.clamp(a.dot(m.dir), -1, 1)) > Math.max(K.gimbal, .5) && d > 60 && m.t > .6) g = m.target = null;
        else {
          const tg = Math.min(4, d / Math.max(220, m.speed - g.vel.dot(a))); b.copy(g.pos).addScaledVector(g.vel, tg * .96); if (K.by) b.copy(way); else if (K.kind === 'agm' && !K.tv && !g.sky && d > 380) b.y += (d - 380) * .24; else if (K.gps && d > 900) b.y = Math.min(b.y + (d - 900) * .32, Math.max(b.y, m.pos.y)); if (m.err) b.addScaledVector(m.ev, m.err); if (m.js > .05) { b.x += (U.noise(m.t * .6, 4.2) - .5) * 240 * m.js; b.z += (U.noise(m.t * .6, 9.7) - .5) * 240 * m.js; } b.sub(m.pos).normalize();
          const an = Math.acos(U.clamp(b.dot(m.dir), -1, 1)), mx = K.turn * dt * U.clamp(m.speed / 420, .35, 1.1) * (m.owner.player ? 1.12 : 1); if (an > 1e-4) { c.crossVectors(m.dir, b).normalize(); m.dir.applyAxisAngle(c, Math.min(an, mx)).normalize(); }
        }
      }
      if (m.t < 0) m.pos.addScaledVector(m.dv, dt); else m.pos.addScaledVector(m.dir, m.speed * dt); if (m.fall) { m.pos.y -= m.fall * dt; if (m.t >= 0) m.fall *= Math.exp(-3 * dt); }
      if (g && m.t >= 0) {                                // closest approach during this step
        const px = g.prev || g.pos; a.copy(m.prev).sub(px); b.copy(m.pos).sub(g.pos).sub(a); const s = U.clamp(-a.dot(b) / (b.lengthSq() + 1e-6), 0, 1), d = a.addScaledVector(b, s).length();
        if (d < K.fuze + (g.T || g.hulk ? (g.T || g).len * .1 : 0) && s < 1 || d < 4) { m.pos.copy(g.pos).add(a); burst(m); if (g.hulk) G.smash(g); else if (!g.chaff && (m.fooled || (K.kind === 'ir' && !g.T))) { g.alive = false; g.t = 99; } off(i); continue; }
        if (g.T && !m.fooled) g.threat = g.threat ? Math.min(g.threat, d) : d;
      }
      const h = W.ground(m.pos.x, m.pos.z); if (K.kind === 'agm' && m.t > .3 && (m.pos.y < h || (m.pos.y < h + 150 && W.hitAt(m.pos.x, m.pos.y, m.pos.z, 1)))) { m.pos.y = Math.max(h, m.pos.y); burst(m); off(i); continue; }
      if (m.pos.y < h) { m.pos.y = h + 1; fx.boom(m.pos.x, m.pos.y, m.pos.z, .7, 'bomb'); W.blast(m.pos.x, m.pos.y, m.pos.z, 30, 40, m.owner); off(i, 'g'); continue; }
      if (m.t > m.life) { fx.boom(m.pos.x, m.pos.y, m.pos.z, .4, 'flak'); off(i, 't'); continue; }
      m.obj.position.copy(m.pos); m.obj.quaternion.setFromUnitVectors(FWD, m.dir); const L = m.sam && !m.small ? 4.5 : 2; a.copy(m.pos).addScaledVector(m.dir, -L); const burn = !K.tv && m.t >= 0 && !m.out && (K.cam || K.run || m.t < (m.sam ? 5 : 2.6)); if (burn) fx.spot(a.x, a.y, a.z, m.sam && !m.small ? 13 : 6.5, 0xffc27a, 1, G.SENSE.motor); if (m.sam || m.t < (K.kind === 'agm' ? 6 : 4)) m.trail.push(a.x, a.y, a.z, dt, !K.tv && m.t >= 0 && !m.out);
    }
  };

  /* ---------- flares: they burn for BURN seconds, and for as long a heat seeker can take one; DECOY: how likely each pair is to draw off a missile, or to break the LOCK of one still on the rail ---------- */
  G.BURN = 5; G.DECOY = .3;
  /* an all-aspect head (W.all) in the half in front of its target e sees less of the engine: flares fool it half as often again */
  G.decoy = (K, from, e) => G.DECOY * (K && K.all && (e.pos.x - from.x) * e.f.x + (e.pos.y - from.y) * e.f.y + (e.pos.z - from.z) * e.f.z < 0 ? 1.5 : 1);
  G.stepFlares = dt => {
    for (let i = G.flares.length - 1; i >= 0; i--) {
      const f = G.flares[i]; f.t += dt; if (f.t > f.life) { f.alive = false; G.flares.splice(i, 1); continue; }
      f.prev = f.prev || new V3(); f.prev.copy(f.pos); f.vel.multiplyScalar(Math.exp(-.9 * dt)); f.vel.y -= 16 * dt; f.pos.addScaledVector(f.vel, dt);
      fx.spot(f.pos.x, f.pos.y, f.pos.z, R(7, 12) * (1 - f.t / f.life * .5), 0xffe2b0, 1, G.SENSE.flare); fx.lamp(f.pos.x, f.pos.y, f.pos.z, G.SENSE.BY_FLARE[1], G.SENSE.BY_FLARE[0] * (1 - f.t / f.life * .5)); if (Math.random() < dt * 26) fx.puff(f.pos.x, f.pos.y, f.pos.z, f.vel.x * .3, 3, f.vel.z * .3, .8, R(3, 5), 1.5, 0xf0ede6, 0xc9c5bd, { drag: 2 });
    }
  };

  /* ---------- chaff: strips of foil that hang in the air. Each release leaves three false contacts on the radars for G.CHAFF seconds ---------- */
  G.CHAFF = 5; G.BREAK = .6; G.cloudUp = p => !!p.cloud && p.cloud.alive; G.chaffed = p => G.cloudUp(p) && p.cloud.works; let chN = 0;      // cloudUp: the last cloud is still in the air; chaffed: and it has broken the radars' LOCK, which happens BREAK of the times
  G.dropChaff = (p, works = Math.random() < G.BREAK) => {
    for (const s of [0, -1, 1]) { const o = { chaff: true, id: 9e5 + ++chN, own: p, side: p.side, pos: p.at([s * 3, 0, p.T.len * .5], new V3()), vel: p.vel.clone().multiplyScalar(s ? .5 : .3).addScaledVector(p.r, s * R(45, 80)).addScaledVector(p.u, R(-12, 18)), prev: new V3(), t: 0, alive: true }; o.prev.copy(o.pos); G.chaffs.push(o); if (!s) { o.works = works; p.cloud = o; } }
    if (works) {
    for (const m of G.missiles) if (!m.ghost && m.target === p && m.W.kind === 'radar') { m.target = p.cloud; m.fooled = true; }
      for (const g of W.guns) if (g.kind === 'gbr' && g.t === p) { g.t = null; g.hold = 0; }
    }
    for (let i = 0; i < 16; i++) fx.puff(p.cloud.pos.x + R(-3, 3), p.cloud.pos.y + R(-2, 2), p.cloud.pos.z + R(-3, 3), p.vel.x * .3 + R(-14, 14), p.vel.y * .3 + R(-9, 9), p.vel.z * .3 + R(-14, 14), .5, R(2, 4), R(1.4, 2.6), 0xf4f7fa, 0xaab4bc, { drag: 1.8 });
  };
  G.stepChaff = dt => {
    for (let i = G.chaffs.length - 1; i >= 0; i--) {
      const o = G.chaffs[i]; if ((o.t += dt) > G.CHAFF) { o.alive = false; G.chaffs.splice(i, 1); continue; }
      o.prev.copy(o.pos); o.vel.multiplyScalar(Math.exp(-.7 * dt)); o.pos.addScaledVector(o.vel, dt); o.pos.y -= 3 * dt;
      const r = 2 + o.t * 5; if (Math.random() < dt * 34) fx.glow(o.pos.x + R(-r, r), o.pos.y + R(-r, r) * .6, o.pos.z + R(-r, r), o.vel.x, o.vel.y - 3, o.vel.z, R(.5, 1.1), .2, .16, 0xffffff, .8 * (1 - o.t / G.CHAFF), G.SENSE.smoke);      // foil catching the light
    }
  };

  /* ---------- bombs ---------- */
  const GR = 19.6, meshes = {}; let chute;
  const fall = (o, dt) => {                                // shared by the real bombs and the aiming point
    if (o.shell) o.vel.y -= 9.8 * dt;
    else if (o.rocket) { if (o.t < 1.05) o.vel.addScaledVector(o.dir, 560 * dt); else o.vel.multiplyScalar(Math.exp(-.12 * dt)); if (!o.line) o.vel.y -= 6 * dt; }
    else if (o.k === 'nuke') { const t = U.smooth(.6, 2, o.t); o.vel.x *= Math.exp(-.5 * t * dt); o.vel.z *= Math.exp(-.5 * t * dt); o.vel.y = Math.max(o.vel.y - GR * dt, U.lerp(-400, -120, t)); }
    else { const d = o.W.drag || .02; o.vel.x *= Math.exp(-d * dt); o.vel.z *= Math.exp(-d * dt); o.vel.y -= GR * dt; }
    o.pos.addScaledVector(o.vel, dt); o.t += dt;
  };
  const sim = { pos: new V3(), vel: new V3() };
  /* where a bomb released now would land */
  /* from a helicopter a rocket runs dead straight along the axis of the machine: neither its own drift nor weight bends it */
  const kick = (p, dir, o) => { o.line = !!p.T.heli; if (o.line) o.vel.copy(dir).multiplyScalar(60 + Math.max(0, p.vel.dot(dir))); else o.vel.copy(p.vel).addScaledVector(dir, 60); };
  G.rktAim = (p, dir, out) => { sim.rocket = true; sim.k = 'rkt'; sim.W = G.WPN.rkt; sim.t = 0; sim.dir = dir; sim.pos.copy(p.pos); kick(p, dir, sim); let h = 0; for (let i = 0; i < 90; i++) { fall(sim, .05); h = W.ground(sim.pos.x, sim.pos.z); if (sim.pos.y <= h) break; } sim.rocket = false; out.copy(sim.pos); return out; };
  G.ccip = (p, k, out) => { sim.rocket = false; sim.k = k; sim.W = G.WPN[k]; sim.t = 0; sim.pos.copy(p.pos); sim.pos.y -= 3; sim.vel.copy(p.vel); let h = 0; for (let i = 0; i < 420; i++) { fall(sim, .1); h = W.ground(sim.pos.x, sim.pos.z); if (sim.pos.y <= h) break; } out.pos.set(sim.pos.x, h, sim.pos.z); out.t = sim.t; return out; };
  G.dropBomb = (p, k) => {
    const K = G.WPN[k], T = p.T, w = T.bay ? T.bay.w * .2 : 1.4, o = { k, W: K, owner: p, t: 0, pos: new V3(), vel: new V3() };
    p.at(T.bay ? [R(-w, w), T.bay.y - T.bay.h / 2 - .6, (T.bay.z0 + T.bay.z1) / 2 - T.cg + R(-.32, .32) * (T.bay.z1 - T.bay.z0)] : [R(-w, w), -T.len * .06 - 1, R(-T.len, T.len) * .08], o.pos); o.vel.copy(p.vel).addScaledVector(p.r, R(-1, 1) * (T.big ? 9 : 4)); o.vel.y -= 6; if (p.player) G.audio.dropped(o); G.bombs.push(o); if (G.net.on) G.net.dropped(o);
    if (p.player) { G.stats.bombs++; if (k === 'nuke') { G.audio.release(); G.say(TX('NUKE released: get clear!', 'NUKE sganciata: allontanati!'), 'danger'); G.bombCam = o; } else if (G.stats.bombs % 2) G.audio.release(); }
  };
  G.fireRocket = (p, w) => {
    const K = w.W, s = w.n & 1 ? 1 : -1, d = new V3().copy(p.f), o = { k: 'rkt', W: K, owner: p, t: 0, pos: new V3(), vel: new V3(), dir: d, rocket: true }, z = p.T.heli ? .002 : .007; d.x += R(-z, z); d.y += R(-z, z); d.z += R(-z, z); d.normalize();
    p.at([s * (p.T.rx ? p.T.rx : p.type === 'huey' ? 2.02 : p.type === 'f5' ? 2.85 : p.type === 'mig19' ? 2.3 : 2.42), -.75, -1.6], o.pos); kick(p, d, o); o.trail = fx.trail({ w0: .5, w1: 3.4, life: 1.8, col: 0x151311, a: .8, gap: .04 }); G.bombs.push(o); if (G.net.on) G.net.dropped(o);
    fx.glow(o.pos.x, o.pos.y, o.pos.z, p.vel.x, p.vel.y, p.vel.z, 3, 7, .12, 0xffc070, 1, G.SENSE.flash); if (p.player || p.pos.distanceTo(G.camPos) < 1200) G.audio.rocket(!p.player, o); if (p.player) G.stats.missiles++;
  };
  /* the gunship's shells: laid on a point of the ground, allowing for the way the aircraft is moving and for their own fall */
  G.fireShell = (p, k, to, miss = 1) => {
    const K = G.WPN[k], o = { k, W: K, owner: p, t: 0, pos: p.at(K.off, new V3()), vel: new V3(), rocket: true, shell: true }, big = K.boom > 1, s = (big ? 5 : 6) * miss; a.copy(to).sub(o.pos); a.x += R(-s, s); a.z += R(-s, s); let t = a.length() / K.v;
    for (let i = 0; i < 4; i++) { b.copy(a).divideScalar(t); b.y += 4.9 * t; t *= c.copy(b).sub(p.vel).length() / K.v; } o.vel.copy(a).divideScalar(t); o.vel.y += 4.9 * t; o.dir = o.vel.clone().normalize(); G.bombs.push(o); if (G.net.on) G.net.dropped(o); flashOf(o);
    if (p.player) { G.stats.rounds++; if (big) G.shake = Math.min(1, G.shake + .35); }
  };
  const flashOf = G.shellFlash = o => { const p = o.owner, q = o.pos, big = o.W.boom > 1, v = p.vel; fx.glow(q.x, q.y, q.z, v.x, v.y, v.z, big ? 7 : 3.5, big ? 15 : 7, .13, 0xffc070, 1, G.SENSE.flash); if (big) for (let i = 0; i < 4; i++) fx.puff(q.x, q.y, q.z, v.x * .8 + o.dir.x * R(8, 30), v.y + o.dir.y * R(8, 30), v.z * .8 + o.dir.z * R(8, 30), 1.6, R(5, 9), R(.8, 1.6), 0xbdb8ac, 0xd8d4c8, { drag: 1.8 }); if (big && p.player) G.audio.boom(q.x, q.y, q.z, .45); else G.audio.aaa(q.x, q.y, q.z); };
  const rocketStep = (o, i, dt) => {
    c.copy(o.pos); fall(o, dt); const x = o.pos.x, y = o.pos.y, z = o.pos.z; let hit = y <= W.ground(x, z) || !!W.hitAt(x, y, z, 1) || !!W.hitAt((x + c.x) / 2, (y + c.y) / 2, (z + c.z) / 2, 1), who = null;
    for (const p of G.planes) if (!hit && p.alive && fair(o.owner, p)) { a.copy(p.pos).sub(c); b.copy(o.pos).sub(c); const t = U.clamp(a.dot(b) / (b.lengthSq() + 1e-6), 0, 1); if (a.addScaledVector(b, -t).length() < p.T.len * .32 + 3) { hit = true; who = p; } }
    if (o.shell) fx.tracer(x, y, z, o.vel.x * .03, o.vel.y * .03, o.vel.z * .03, o.W.boom > 1 ? 0xffd9a0 : 0xffa04a, o.W.boom > 1 ? 1.3 : .8); else { o.trail.push(x, y, z, dt, o.t < 1.3); if (o.t < 1.05) fx.spot(x, y, z, 3.4, 0xffb060, 1, G.SENSE.motor); } if (!hit && o.t < o.W.life) return;
    if (o.trail) o.trail.end(); G.bombs.splice(i, 1); if (!hit) return; const h = Math.max(y, W.ground(x, z)); if (o.shell && o.W.col) { fx.sphere(x, h, z, o.W.col, o.owner); if (who) who.hurt(o.W.dmg, o.owner, 'cannone'); return; } fx.boom(x, h, z, o.W.boom, who ? 'mis' : 'bomb'); if (who) who.hurt(o.shell ? o.W.dmg : 55, o.owner, o.shell ? 'cannone' : 'razzi'); else W.blast(x, h, z, o.W.r, o.W.dmg, o.owner);
  };
  G.stepBombs = dt => {
    for (let i = G.bombs.length - 1; i >= 0; i--) {
      const o = G.bombs[i]; if (o.rocket) { rocketStep(o, i, dt); continue; } fall(o, dt); const x = o.pos.x, y = o.pos.y, z = o.pos.z, h = W.ground(x, z);
      if (o.k === 'nuke') { if (y < h + 360) { G.bombs.splice(i, 1); fx.nuke(x, y, z, o.owner); } continue; }
      let hit = y <= h; if (!hit && y < h + 175 && W.hitAt(x, y, z, 1.5)) hit = true;
      if (hit) { G.bombs.splice(i, 1); if (o.W.col) { fx.tower(x, Math.max(y, h), z, o.W.col, o.owner); continue; } fx.boom(x, Math.max(y, h), z, o.W.boom, 'bomb'); W.blast(x, Math.max(y, h), z, o.W.r, o.W.dmg, o.owner); for (const p of G.planes) if (p.alive) { const d = p.pos.distanceTo(o.pos), r = o.W.r * 1.25; if (d < r) p.hurt(o.W.dmg * .75 * (1 - d / r), p === o.owner ? null : o.owner, 'schegge'); } }
    }
  };
  G.drawBombs = () => {
    for (const k in meshes) meshes[k].count = 0; if (chute) chute.count = 0;
    for (const o of G.bombs) {
      if (o.shell) continue; let m = meshes[o.k]; if (!m) { m = meshes[o.k] = new THREE.InstancedMesh(G.store(o.k), W.matGloss(), o.k === 'nuke' ? 6 : 340); m.sense = o.rocket ? G.SENSE.missile : G.SENSE.bomb; m.frustumCulled = false; G.scene.add(m); }
      if (m.count >= m.instanceMatrix.count) continue; a.copy(o.vel).normalize(); q.setFromUnitVectors(FWD, a); m.setMatrixAt(m.count++, m4.compose(o.pos, q, one.setScalar(o.k === 'nuke' ? 1.8 : o.rocket ? 1.5 : 1.7))); m.instanceMatrix.needsUpdate = true;
      if (o.k === 'nuke' && o.t > .6) { if (!chute) { chute = new THREE.InstancedMesh(G.chute(), G.mat({ double: true, sense: 'chute' }), 6); chute.frustumCulled = false; G.scene.add(chute); } a.negate(); q.setFromUnitVectors(b.set(0, 1, 0), a); const s = 7 * U.smooth(.6, 1.6, o.t); c.copy(o.pos).addScaledVector(a, s * 2.2); chute.setMatrixAt(chute.count++, m4.compose(c, q, one.setScalar(s))); chute.instanceMatrix.needsUpdate = true; }
    }
  };

  /* an airframe hitting the ground goes off like one Mk 82: same blast, small radius */
  G.crash = (x, z, plane, y) => {
    const wet = W.isWater(x, z), hit = (plane && plane.struck) || W.hitAt(x, y, z, 2);
    if (wet && !hit) { const s = plane && plane.T.big ? 3.4 : 2.1; fx.plunge(x, z, s); G.audio.splash(x, 0, z, s); if (G.shakeAt) G.shakeAt(x, 0, z, s * .4); return; }      // the sea closes over it: no fire
    const h = Math.max(W.ground(x, z), hit ? y : 0), K = G.WPN.mk82; fx.boom(x, h, z, wet ? 1.3 : K.boom, wet ? 'air' : 'bomb'); W.blast(x, h, z, 42, K.dmg, null); if (!W.isWater(x, z)) fx.fire(x, h + 2, z, 1.1, BURN);
    for (const p of G.planes) if (p.alive && p !== plane) { const d = Math.hypot(p.pos.x - x, p.pos.y - h, p.pos.z - z); if (d < 42) p.hurt(K.dmg * .6 * (1 - d / 42), null, 'schegge'); }
  };

  /* ---------- wrecks. An aircraft that is shot down breaks up in a different way every time: chance cuts the fuselage in slices, tears wings, tail planes, fins, engines and rotors off at the root or snaps them halfway. Each piece
     falls on its own, can be flown into, and burns for BURN seconds from when it comes to rest. How many pieces at most, and how many of them on fire, depends on the graphics (MANY, LIT).
     Whole ones (left by their pilot, or with the engine dead) break when they hit the ground or when the fire reaches the tanks (fuse) ---------- */
  const BURN = 30, MANY = [4, 7, 12], LIT = [2, 4, 6], REST = [16, 30, 60], ST = 19, jig = {};      // by graphics: low, medium, high. ST: numbers for each corner (place 3, normal 3, colour 4, aPaint 4, aSkin 4, part it is lost with)
  const grit = (x, y, z) => { const s = Math.sin(Math.round(x * 50) * 12.9898 + Math.round(y * 50) * 78.233 + Math.round(z * 50) * 37.719) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };
  /* a heap of triangles that grows: whole stretches are copied at once, so that breaking up does not hold the picture */
  const heapOf = (m = 4096) => { let d = new Float32Array(m); const o = { n: 0, get d() { return d; }, add(s, i = 0, l = s.length - i) { if (o.n + l > d.length) { const e = new Float32Array(Math.max(d.length * 2, o.n + l)); e.set(d.subarray(0, o.n)); d = e; } if (l < 60 || !s.subarray) for (let k = 0; k < l; k++) d[o.n + k] = s[i + k]; else d.set(s.subarray(i, i + l), o.n); o.n += l; return o; }, all: () => d.subarray(0, o.n) }; return o; };
  /* cuts a heap of triangles in two: n.p < d goes to A, the rest to B. amp: how ragged the edge is, step: how finely. What is cut is closed with dark torn metal, pushed inwards */
  const rip = (v, n, d, A, B, amp, step) => {
    const seg = [], far = i => n[0] * v[i] + n[1] * v[i + 1] + n[2] * v[i + 2] - d, put = (o, t) => o.add(t), mix = (a, i, b, j, f) => { const o = new Array(ST); for (let k = 0; k < ST; k++) o[k] = a[i + k] + (b[j + k] - a[i + k]) * f; o[18] = a[i + 18]; return o; };
    const part = (t, deep) => {
      const D = t.map(c => n[0] * c[0] + n[1] * c[1] + n[2] * c[2] - d); if (D[0] >= amp && D[1] >= amp && D[2] >= amp) { for (const c of t) put(B, c); return; } if (D[0] < -amp && D[1] < -amp && D[2] < -amp) { for (const c of t) put(A, c); return; }
      if (deep) { let e = 0, m = 0; for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3], l = Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2); if (l > m) { m = l; e = k; } } if (m > step) { const a = t[e], b = t[(e + 1) % 3], c = t[(e + 2) % 3], h = mix(a, 0, b, 0, .5); part([a, h, c], deep - 1); part([h, b, c], deep - 1); return; } }
      if (amp) t.forEach((c, k) => { D[k] += amp * grit(c[0], c[1], c[2]); }); const P = [[], []], cut = []; for (let k = 0; k < 3; k++) { const q = (k + 1) % 3, s = D[k] >= 0 ? 1 : 0; P[s].push(t[k]); if (s !== (D[q] >= 0 ? 1 : 0)) { const c = mix(t[k], 0, t[q], 0, D[k] / (D[k] - D[q])); P[0].push(c); P[1].push(c); cut.push(c); } }
      P.forEach((l, s) => { for (let k = 2; k < l.length; k++) { const o = s ? B : A; put(o, l[0]); put(o, l[k - 1]); put(o, l[k]); } }); if (cut.length === 2) seg.push(cut);
    };
    let on = null, from = 0; for (let i = 0; i <= v.length; i += ST * 3) { const end = i === v.length, a = end ? 0 : far(i), b = end ? 0 : far(i + ST), c = end ? 0 : far(i + 2 * ST), o = end ? null : a >= amp && b >= amp && c >= amp ? B : a < -amp && b < -amp && c < -amp ? A : null; if (o !== on) { if (on) on.add(v, from, i - from); on = o; from = i; } if (!o && !end) part([0, 1, 2].map(k => Array.from(v.slice(i + k * ST, i + (k + 1) * ST))), step ? 7 : 0); }
    if (!amp || seg.length < 3) return; const c = [0, 0, 0]; let w = 0; for (const s of seg) for (const e of s) for (let k = 0; k < 3; k++) c[k] += e[k] / seg.length / 2; for (const s of seg) w = Math.max(w, Math.hypot(s[0][0] - c[0], s[0][1] - c[1], s[0][2] - c[2]));
    for (const [o, s] of [[A, -1], [B, 1]]) { const m = c.map((e, k) => e + n[k] * s * Math.min(.7, w * .3)); for (const [a, b] of seg) { const g = R(50, 150); for (const e of [a, b, m]) o.add([e[0], e[1], e[2], -n[0] * s, -n[1] * s, -n[2] * s, g, g * .95, g * .9, 20, 0, 0, 9, 9, 0, 0, 0, 0, 0]); } }
  };
  /* what an aircraft is made of: the fuselage (trunk, with all that stays on it), the members that can come off (wings, tail planes, fins, rotors, each with the one it stands on) and the engines, pods and tanks that can drop (loose) */
  const anatomy = p => {
    const M = G.model(p.type, p.livery), T = p.T, id = M.body.uuid; if (jig[id]) return jig[id]; const H = T.heli, all = [], box = c => { c.lo = [1e9, 1e9, 1e9]; c.hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < c.v.length; i += ST) for (let k = 0; k < 3; k++) { const e = c.v[i + k]; if (e < c.lo[k]) c.lo[k] = e; if (e > c.hi[k]) c.hi[k] = e; } c.c = c.lo.map((e, k) => (e + c.hi[k]) / 2); c.r = Math.hypot(...c.lo.map((e, k) => c.hi[k] - e)) / 2; return c; };
    const read = (g, x = 0, y = 0, z = 0, turn = 0, kind = '') => {
      const A = g.attributes, I = g.index, n = I ? I.count : A.position.count, cs = A.color.itemSize, cn = A.color.array instanceof Uint8Array ? 1 : 255, C = Math.cos(turn), S = Math.sin(turn), map = new Map(), up = [], at = [], root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, out = {};
      for (let i = 0; i < n; i++) { const e = I ? I.getX(i) : i, E = A.position.array, q = (Math.round(E[e * 3] * 500) * 65536 + Math.round(E[e * 3 + 1] * 500)) * 65536 + Math.round(E[e * 3 + 2] * 500); let j = map.get(q); if (j === undefined) { map.set(q, j = up.length); up.push(j); } at.push(j); if (i % 3 === 2) { const a = root(at[i - 2]); up[root(at[i - 1])] = a; up[root(j)] = a; } }
      for (let t = 0; t < n; t += 3) {
        const r = root(at[t]), c = out[r] || (out[r] = { v: [], k: {}, kind }), w = g.part ? g.part[t / 3] : ''; c.k[w] = (c.k[w] || 0) + 1;
        for (let k = 0; k < 3; k++) { const e = I ? I.getX(t + k) : t + k, P = A.position.array, N = A.normal.array, a = P[e * 3], b = P[e * 3 + 2], l = N[e * 3], m = N[e * 3 + 2]; c.v.push(a * C + b * S + x, P[e * 3 + 1] + y, b * C - a * S + z, l * C + m * S, N[e * 3 + 1], m * C - l * S); for (let j = 0; j < 4; j++) c.v.push(j < cs ? A.color.array[e * cs + j] * cn : 0); for (let j = 0; j < 4; j++) c.v.push(A.aPaint ? A.aPaint.array[e * 4 + j] : j > 1 ? 9 : 0); for (let j = 0; j < 4; j++) c.v.push(A.aSkin ? A.aSkin.array[e * 4 + j] : 0); c.v.push(A.aCtl ? (A.aCtl.array[e * 4 + 3] + .5) / 10 | 0 : 0); }
      }
      for (const k in out) { out[k].v = new Float32Array(out[k].v); all.push(box(out[k])); }
    };
    read(M.body); const own = all.length; if (M.wingR) { const a = p.wR ? p.wR.rotation.y : 0; read(M.wingR, ...M.pivot, a, 'wing'); read(M.wingL, -M.pivot[0], M.pivot[1], M.pivot[2], -a, 'wing'); } const blades = all.length; if (M.prop) for (const e of T.props) read(M.prop, ...e); for (let i = blades; i < all.length; i++) all[i].spin = true;
    const is = (c, k) => (c.k[k] || 0) > c.v.length / ST / 3 * .4, mid = all.filter(c => Math.abs(c.c[0]) < .15), trunk = mid.reduce((a, c) => c.hi[2] - c.lo[2] > a.hi[2] - a.lo[2] ? c : a), tip = Math.max(...all.map(c => c.kind || c.k.wing ? c.hi[0] : 0)), rest = [], limbs = [], body = [trunk], meet = (a, b, e) => [0, 1, 2].every(k => a.lo[k] < b.hi[k] + e && a.hi[k] > b.lo[k] - e);
    const limb = (k, s, c) => { let u = k !== 'fin' && limbs.find(o => o.k === k && o.s === s); if (!u) limbs.push(u = { k, s, v: new Float32Array(0), ex: [] }); u.v = heapOf(u.v.length + c.v.length).add(u.v).add(c.v).all(); box(u); };
    if (trunk.k.wing && trunk.hi[0] > tip * .6) { const x = tip * .38, a = heapOf(), b = heapOf(), c = heapOf(), d = heapOf(); rip(trunk.v, [1, 0, 0], x, a, b, 0, 0); rip(a.all(), [1, 0, 0], -x, c, d, 0, 0); trunk.v = d.all(); box(trunk); limb('wing', 1, { v: b.all() }); limb('wing', -1, { v: c.all() }); }      // body and wings in one: cut where the wings begin
    const hw = trunk.hi[0];
    all.forEach((c, i) => {
      if (c === trunk) return; const s = Math.sign(c.c[0]), out = Math.abs(c.c[0]) > .1, w = Math.max(c.hi[0], -c.lo[0]);
      if (out && (c.kind || is(c, 'wing') && w > tip * .3 && !(M.wingR && i < own))) limb('wing', s, c); else if (is(c, 'tail')) limb('tail', out ? s : 0, c); else if (is(c, 'fin') && c.c[1] > trunk.c[1] + .3) limb('fin', out ? s : 0, c); else rest.push(c);
    });
    const loose = [];
    for (const c of rest) { const s = Math.sign(c.c[0]), near = Math.min(Math.abs(c.lo[0]), Math.abs(c.hi[0])), u = limbs.find(o => o.k === 'wing' && o.s === s && near > hw * .6 && c.lo[0] * c.hi[0] > 0 && meet(c, o, .25)) || limbs.find(o => o.k !== 'wing' && c.r < o.r && c.lo[1] > o.lo[1] + .3 * (o.hi[1] - o.lo[1]) && meet(c, o, .05)); c.on = u || near > hw && limbs.filter(o => o.k === 'wing' && o.s === s)[0] || null; c.out = Math.abs(c.c[0]) > hw * .5 || !!(c.k.pod || c.k.tank || c.k.fin); }
    /* what touches goes together: an engine with its pylon and its propeller */
    for (const c of rest) { if (c.set) continue; const g = { v: null, on: c.on, out: false }, h = heapOf(), todo = [c]; c.set = g; while (todo.length) { const a = todo.pop(); g.out = g.out || a.out; h.add(a.v); for (const b of rest) if (!b.set && b.on === c.on && (c.on || a.out && b.out) && meet(a, b, a.spin || b.spin ? .6 : .08)) { b.set = g; todo.push(b); } } g.v = h.all(); box(g); if (g.out && g.r > .45 && g.v.length > ST * 90) loose.push(g); else if (g.on) g.on.ex.push(g); else body.push(g); }
    if (M.rotor) { all.length = 0; read(M.rotor, 0, H.main[0], H.main[1]); const r = heapOf(); for (const c of all) r.add(c.v); limb('rotor', 0, { v: r.all() }); all.length = 0; if (M.tailR) read(M.tailR, ...H.tail); else read(M.rotor2, 0, H.main[0] + H.coax, H.main[1]); const t = heapOf(); for (const c of all) t.add(c.v); limb('rotor', 1, { v: t.all() }); }
    /* a tail plane high on the fin goes with the fin; fins on the tips of the tail plane go with it */
    for (const u of limbs) {
      if (u.k === 'tail') u.up = limbs.find(f => f.k === 'fin' && f.s === 0 && u.c[1] > f.lo[1] + .35 * (f.hi[1] - f.lo[1])) || null; else if (u.k === 'fin' && u.s) u.up = limbs.find(f => f.k === 'tail' && f.s === u.s && Math.abs(u.c[0]) > f.hi[0] * f.s - .4 && f.s > 0 || f.k === 'tail' && f.s === u.s && f.s < 0 && -u.c[0] > -f.lo[0] - .4) || null; else if (u.k === 'rotor' && u.s && M.tailR) u.up = limbs.find(f => f.k === 'fin') || null;
      const j = u.k === 'fin' ? 1 : 0, a = j ? u.lo[1] : u.s < 0 ? -u.hi[0] : u.lo[0], b = j ? u.hi[1] : u.s < 0 ? -u.lo[0] : u.hi[0]; u.a = a; u.b = b; let z = 0, n = 0; for (let i = 0; i < u.v.length; i += ST) if ((j ? u.v[i + 1] : u.v[i] * (u.s || 1)) < a + (b - a) * .2) { z += u.v[i + 2]; n++; } u.z = n ? z / n : u.c[2]; u.up = u.up || null;
    }
    const o = { trunk, body, limbs, loose }; if (!T.swing) jig[id] = o; return o;
  };
  /* the slow part, done beforehand (14-main, ready) so that the first one of its kind to break up does not hold the picture */
  G.dissect = type => { const T = G.TYPES[type], livery = T.navy === 2; G.model(type, livery); if (!T.swing) ruin({ T, type, livery, dmg: {}, pos: G.camPos }); };      // broken up once for nothing: that also gets the program itself up to speed
  /* one way of breaking up, never the same twice: what gives way is drawn by lot, up to as many pieces as the graphics allow. The first one is the largest piece of fuselage, the one the camera follows */
  const ruin = (p, low) => {
    const Q = anatomy(p), T = p.T, D = p.dmg, far = p.pos.distanceToSquared(G.camPos) > 1.6e7, fine = far ? 0 : G.fine(), big = !!T.big, hard = R(.45, 1.5) * (low ? 1.15 : 1), L = Q.trunk.hi[2] - Q.trunk.lo[2], ev = [], odds = (k, f) => { if (Math.random() < k * hard) ev.push(f); }, cuts = [], most = far ? 3 : MANY[fine] + (big && fine === 2 ? 3 : 0), gone = D.wing > 0 ? 1 : D.wing < 0 ? 2 : 0;
    const slice = () => { for (let k = 0; k < 6; k++) { const z = Q.trunk.lo[2] + L * R(.14, .88); if (cuts.every(c => Math.abs(c.z - z) > L * .13)) { cuts.push({ z, tx: R(-.3, .3), ty: R(-.45, .45) }); return; } } };
    for (let i = 0; i < (big ? 4 : 3); i++) odds(.52, slice);
    for (const u of Q.limbs) { u.off = false; u.cut = []; const w = u.k === 'wing', snap = () => { const f = w ? R(.22, .85) : R(.3, .75); if (u.cut.every(c => Math.abs(c - f) > .2)) u.cut.push(f); }; odds(w ? .42 : u.k === 'rotor' ? .6 : .36, () => { u.off = true; }); odds(w ? .42 : u.k === 'rotor' && u.s ? 0 : .2, snap); if (w && (big || fine === 2)) odds(big ? .35 : .15, snap); }
    for (const g of Q.loose) { g.off = false; odds(.28, () => { g.off = true; }); }
    for (let i = ev.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [ev[i], ev[j]] = [ev[j], ev[i]]; } if (!ev.length) ev.push(slice); if (ev.length < 2) ev.push(Math.random() < .5 || !Q.limbs.length ? slice : () => { U.pick(Q.limbs).off = true; }); ev.slice(0, most - 1).forEach(f => f());
    cuts.sort((a, b) => a.z - b.z); const S = [...cuts, 0].map(() => ({ v: heapOf(65536), hull: 1 })), heap = [...S], amp = fine ? Math.min(.5, Q.trunk.hi[0] * .28) : .01, step = fine ? Math.max(.3, Q.trunk.hi[0] * .45) : 0, add = (o, v) => { o.v.add(v); }, fresh = () => { const o = { v: heapOf(16384) }; heap.push(o); return o; }, slab = z => S[cuts.filter(c => c.z < z).length];
    for (const g of Q.body) { let v = g.v; cuts.forEach((c, i) => { const n = Math.hypot(c.tx, c.ty, 1), a = S[i].v, b = heapOf(v.length + 2048); rip(v, [c.tx / n, c.ty / n, 1 / n], (c.z + c.ty * Q.trunk.c[1]) / n, a, b, amp, step); v = b.all(); }); add(S[cuts.length], v); }
    const at = u => { if (!u.own) { const up = u.up ? piece(u.up, 0) : slab(u.z); u.own = [u.off ? fresh() : up]; u.cut.sort((a, b) => a - b).forEach(() => u.own.push(fresh())); } return u.own; }, piece = (u, x) => at(u)[u.cut.filter(c => u.a + (u.b - u.a) * c < x).length]; for (const u of Q.limbs) u.own = null;
    for (const u of Q.limbs) {
      let v = u.v; const fin = u.k === 'fin', s = u.s || 1, am = fine ? Math.min(.35, (u.b - u.a) * .05) : .01, own = at(u), st = fine ? Math.max(.25, (u.b - u.a) * .07) : 0; u.cut.forEach((c, i) => { const t = R(-.35, .35), n = Math.hypot(1, t), a = own[i].v, b = heapOf(v.length + 2048), w = u.a + (u.b - u.a) * c; rip(v, fin ? [0, 1 / n, t / n] : [s / n, 0, t / n], (w + t * u.c[2]) / n, a, b, am, st); v = b.all(); }); add(own[u.cut.length], v);
      for (const g of u.ex) add(piece(u, fin ? g.c[1] : g.c[0] * s), g.v);
    }
    for (const g of Q.loose) add(g.off ? fresh() : g.on ? piece(g.on, g.on.k === 'fin' ? g.c[1] : g.c[0] * (g.on.s || 1)) : slab(g.c[2]), g.v);
    const out = []; for (const o of heap) {
      /* without what she had already lost in flight */
      let v = o.v.all(); if (gone || D.fin) { const l = heapOf(v.length); for (let i = 0; i < v.length; i += ST * 3) if (!(v[i + 18] && (v[i + 18] === gone || v[i + 18] === 3 && D.fin))) l.add(v, i, ST * 3); v = l.all(); } const n = v.length / ST; if (n < 12) continue;
      const c = [0, 0, 0], lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < v.length; i += ST) for (let k = 0; k < 3; k++) { const e = v[i + k]; if (e < lo[k]) lo[k] = e; if (e > hi[k]) hi[k] = e; } for (let k = 0; k < 3; k++) c[k] = (lo[k] + hi[k]) / 2;
      const F = k => new Float32Array(n * k), P = F(3), N = F(3), C = new Uint8Array(n * 4), A = F(4), K = new Uint8Array(n * 4); let r = 0; for (let i = 0; i < n; i++) { const j = i * ST; for (let k = 0; k < 3; k++) { P[i * 3 + k] = v[j + k] - c[k]; N[i * 3 + k] = v[j + 3 + k]; } for (let k = 0; k < 4; k++) { C[i * 4 + k] = v[j + 6 + k]; A[i * 4 + k] = v[j + 10 + k]; K[i * 4 + k] = Math.round(v[j + 14 + k]); } r = Math.max(r, P[i * 3] ** 2 + P[i * 3 + 1] ** 2 + P[i * 3 + 2] ** 2); } r = Math.sqrt(r); if (r < .3) continue;
      const e = new THREE.BufferGeometry(); for (const [k, a, z, q] of [['position', P, 3], ['normal', N, 3], ['color', C, 4, true], ['aPaint', A, 4], ['aSkin', K, 4]]) e.setAttribute(k, new THREE.BufferAttribute(a, z, !!q)); e.boundingSphere = new THREE.Sphere(new V3(), r); out.push({ e, c, r, hull: o.hull ? 1 : 0 });
    }
    return out.sort((a, b) => b.hull - a.hull || b.r - a.r);
  };
  /* low: it hit the ground. from: the whole wreck that breaks up, if there is one; otherwise the aircraft itself */
  G.shatter = (p, low, from) => {
    const T = p.T, at = from ? from.pos : p.pos, v = from ? from.vel : p.vel, o = from ? from.o.quaternion : p.q; if (low && W.isWater(at.x, at.z) && !W.hitAt(at.x, at.y, at.z, 2)) return; const wreckM = G.matSkin(p.paint, 'burnt');      // the same paint, scorched
    const l = ruin(p, low), fine = G.fine(), far = p.pos.distanceToSquared(G.camPos) > 1.6e7, burn = new Set([...l].sort((x, y) => y.r - x.r).slice(0, LIT[fine])); if (l[0]) burn.add(l[0]);
    l.forEach((k, i) => {
      const lit = burn.has(k), m = new THREE.Mesh(k.e, wreckM), s = T.big ? .35 : 1, tw = U.clamp(4 / k.r, .7, 2.2), w = { piece: i + 1, own: true, lit, o: m, pos: new V3(...k.c).applyQuaternion(o).add(at), vel: v.clone().multiplyScalar(low ? .22 : R(.74, .9)), w: new V3(R(-1.6, 1.6), R(-1.2, 1.2), R(-2.6, 2.6)).multiplyScalar(s * tw), t: 0, big: T.big && k.r > 5, plane: p, len: Math.max(lit ? 3 : 1, k.r * 1.6), r: Math.max(lit ? 1.5 : .6, k.r * .62), drag: k.hull ? .2 : R(.24, .5), rest: 0, low, done: low };
      a.set(...k.c).add(c.set(R(-1, 1), R(-1, 1), R(-1, 1)).multiplyScalar(T.len * .06)).applyQuaternion(o).normalize(); w.vel.addScaledVector(a, low ? R(6, 14) : R(7, 20)); if (low) { w.vel.y = R(7, 17); w.pos.y = Math.max(w.pos.y, W.ground(w.pos.x, w.pos.z) + w.r); } m.quaternion.copy(o); m.position.copy(w.pos); m.frustumCulled = true; m.holes = 1; G.burn(m, G.SENSE.wreck); G.scene.add(m);
      w.smoke = !lit || far && i ? { push() { /* too small, or too far, to be worth it */ }, end() { /* nothing to end */ } } : fx.trail({ w0: w.big ? 4 : 2, w1: w.big ? 20 : 11, life: 8, col: 0x1d1a18, a: .8, gap: .16 }); if (!i) p.wreck = w; G.wrecks.push(w);
    });
    const q = G.wrecks.filter(w => w.piece && w.done); for (let i = 0; i < q.length - REST[fine]; i++) scrap(q[i]);
  };
  /* half a wing (side: 1 right, -1 left) or the fin (0) torn off in flight: it falls away by itself */
  const bits = {}; G.scrapOf = (p, side) => {
    const M = G.model(p.type, p.livery), T = p.T, id = M.body.uuid + side; let k = bits[id];
    if (!k) {
      const L = M.wingR && side ? [side > 0 ? M.wingR : M.wingL, M.pivot[0] * side, M.pivot[1], M.pivot[2]] : [M.body, 0, 0, 0], A = L[0].attributes, want = side > 0 ? 1 : side ? 2 : 3, o = { position: [], normal: [], color: [], aPaint: [], aSkin: [] }, c = [0, 0, 0]; if (!A.aCtl) return;
      for (let i = 0; i < A.position.count; i++) if ((A.aCtl.array[i * 4 + 3] + .5) / 10 >> 0 === want) for (const n in o) for (let e = 0; e < A[n].itemSize; e++) o[n].push(A[n].array[i * A[n].itemSize + e] + (n === 'position' ? L[e + 1] : 0));
      const n = o.position.length / 3; if (!n) return; o.position.forEach((v, i) => { c[i % 3] += v / n; }); let r = 0; for (let i = 0; i < n; i++) { for (let e = 0; e < 3; e++) o.position[i * 3 + e] -= c[e]; r = Math.max(r, Math.hypot(...o.position.slice(i * 3, i * 3 + 3))); }
      const g = new THREE.BufferGeometry(); for (const n in o) g.setAttribute(n, new THREE.BufferAttribute(new A[n].array.constructor(o[n]), A[n].itemSize, A[n].normalized)); g.boundingSphere = new THREE.Sphere(new V3(), r); k = bits[id] = { g, c, r };
    }
    const m = new THREE.Mesh(k.g, G.matSkin(p.paint, 'door')), w = { piece: 4, o: m, pos: new V3(...k.c).applyQuaternion(p.q).add(p.pos), vel: p.vel.clone().multiplyScalar(.8).addScaledVector(p.r, side * 9).addScaledVector(p.u, R(3, 9)), w: new V3(R(-2, 2), R(-2, 2), (side || 1) * R(3, 6)), t: 0, big: false, plane: p, len: k.r, r: Math.max(1, k.r * .4), rest: 0, low: false, done: true };
    m.quaternion.copy(p.q); m.position.copy(w.pos); m.holes = .8; G.scene.add(m); w.smoke = fx.trail({ w0: .8, w1: 5, life: 5, col: 0x3a3633, a: .6, gap: .12 }); G.wrecks.push(w);
    for (let i = 0; i < 14; i++) fx.puff(w.pos.x, w.pos.y, w.pos.z, w.vel.x + R(-22, 22), w.vel.y + R(-16, 16), w.vel.z + R(-22, 22), .5, .3, R(.5, 1.6), 0x8b8f8c, 0x4a4d4c, { drag: .6, grav: 9 });
  };
  const scrap = w => { G.scene.remove(w.o); if (w.own) w.o.geometry.dispose(); w.smoke.end(); const i = G.wrecks.indexOf(w); if (i >= 0) G.wrecks.splice(i, 1); w.done = true; w.alive = false; };
  G.stepWrecks = dt => {
    for (let i = G.wrecks.length - 1; i >= 0; i--) {
      const w = G.wrecks[i]; if (!w || w.idle) continue; w.t += dt;
      if (w.rest > 0) { if ((w.rest -= dt) <= 0) { scrap(w); continue; } }
      else {
        w.vel.y -= (w.cold && w.t < 7 ? 3.5 : w.crit && w.t < 7 ? 5 : 12.5) * dt; w.vel.multiplyScalar(Math.exp(-(w.piece && !w.done ? w.drag || .22 : .07) * dt)); w.pos.addScaledVector(w.vel, dt); q.set(w.w.x * dt / 2, w.w.y * dt / 2, w.w.z * dt / 2, 1).normalize(); w.o.quaternion.multiply(q); w.o.position.copy(w.pos);
        const s = w.big ? 2.7 : 1.15, f = w.piece ? .45 : 1; if (!w.cold && w.lit !== false) { w.smoke.push(w.pos.x, w.pos.y, w.pos.z, dt); a.set(0, 0, w.piece ? 0 : w.len * .22).applyQuaternion(w.o.quaternion).add(w.pos); fx.spot(a.x, a.y, a.z, R(4, 5.4) * s * (w.piece ? .8 : 1), 0xff7a24, R(.4, .62), G.SENSE.fire);   // the fire sits in the tail, the airframe stays readable
          if (Math.random() < dt * 60 * f) { const k = R(-.25, .45) * w.len; a.set(R(-.12, .12) * w.len, 0, k).applyQuaternion(w.o.quaternion).add(w.pos); fx.puff(a.x, a.y, a.z, w.vel.x * .8, w.vel.y * .8, w.vel.z * .8, R(1.6, 2.8) * s, .6, R(.3, .55), 0xffd060, 0xe04a16, { glow: 1, drag: 1.2, row: G.SENSE.fire }); }
          if (Math.random() < dt * 16 * f) fx.puff(w.pos.x, w.pos.y, w.pos.z, w.vel.x * .25, w.vel.y * .25, w.vel.z * .25, 2.2 * s, R(6, 9) * s, R(1.6, 2.8), 0x1f1c1a, 0x4b4744, { drag: 1.2 }); }
        const h = W.ground(w.pos.x, w.pos.z), wall = W.hitAt(w.pos.x, w.pos.y, w.pos.z, 2);
        if (!w.piece) {
          if (w.fuse && w.t > w.fuse && w.pos.y > h + 40) { w.plane.wreck = null; fx.boom(w.pos.x, w.pos.y, w.pos.z, w.big ? 1.6 : 1, 'mis'); G.shatter(w.plane, false, w); scrap(w); if (!w.plane.wreck) w.plane.wreck = w; continue; }
          if (w.pos.y < h + 1 || wall || w.t > 60) { G.crash(w.pos.x, w.pos.z, w.plane, w.pos.y); G.shatter(w.plane, true, w); scrap(w); continue; }
        } else if (w.pos.y < h + w.r * .35 || wall || w.t > 90) {
          if (w.t > 90) { scrap(w); continue; } if (W.isWater(w.pos.x, w.pos.z) && !wall) { fx.plunge(w.pos.x, w.pos.z, w.big ? 1.6 : w.lit === false ? .5 : 1); if (w.lit !== false && w.pos.distanceTo(G.camPos) < 2500) G.audio.splash(w.pos.x, 0, w.pos.z, 1); scrap(w); continue; }
          if (!w.done) { w.done = true; if (!w.low) { if (w.piece === 1) G.crash(w.pos.x, w.pos.z, w.plane, w.pos.y); else if (w.lit === false) fx.dust(w.pos.x, Math.max(h, w.pos.y), w.pos.z, 5); else { fx.boom(w.pos.x, Math.max(h, w.pos.y), w.pos.z, w.big ? .6 : .35, 'bomb'); W.blast(w.pos.x, Math.max(h, w.pos.y), w.pos.z, 14, 60, null); } } }
          if (!wall) w.pos.y = Math.max(w.pos.y, h + w.r * .35); if (wall) { w.vel.x *= -.2; w.vel.z *= -.2; w.pos.y += .5; if (w.vel.y < 0) w.vel.y *= -.2; } else if (w.vel.y < -7 || (w.hop = (w.hop || 0) + 1) < 2) { w.vel.y = Math.abs(w.vel.y) * .22; w.vel.x *= .4; w.vel.z *= .4; w.w.multiplyScalar(.5); } else { w.vel.set(0, 0, 0); w.w.set(0, 0, 0); w.rest = BURN; w.o.position.copy(w.pos); if (w.lit !== false) fx.fire(w.pos.x, h + 1, w.pos.z, w.big ? .9 : .55, BURN); w.smoke.end(); w.smoke = { push() { /* it lies still */ }, end() { /* ended already */ } }; }
        }
      }
      if (w.piece) for (const p of G.planes) if (p.alive && !p.mirror && p !== w.plane && !(p.safe > 0) && !p.gone && Math.abs(p.pos.x - w.pos.x) < 60 && Math.abs(p.pos.z - w.pos.z) < 60 && near(p, w.pos, w.r)) { p.struck = true; p.die(null, 'scontro'); }
    }
    bump();
  };
  /* does something as big as r, at that point, touch the aircraft: fuselage and wings, as two boxes along its axes */
  const near = (p, at, r) => { const T = p.T; b.copy(at).sub(p.pos).applyQuaternion(q2.copy(p.q).conjugate()); const x = Math.abs(b.x), y = Math.abs(b.y), z = Math.abs(b.z), h = T.len * .07 + 1; return y < h + r && (x < T.len * .07 + 1 + r && z < T.len * .5 + r || x < (T.heli ? 3 : T.span * .5) + r && z < T.len * .14 + r); };
  const q2 = new THREE.Quaternion();
  /* two aircraft that touch: both are lost. Each phone answers for its own. The computer's, on the same side, keep out of each other's way */
  const bump = () => {
    const l = G.planes; for (let i = 0; i < l.length; i++) {
      const p = l[i]; if (!p.alive || p.ground || p.gone || p.safe > 0) continue; for (let j = i + 1; j < l.length; j++) {
        const e = l[j]; if (!e.alive || e.ground || e.gone || e.safe > 0 || Math.abs(p.pos.x - e.pos.x) > 70 || Math.abs(p.pos.y - e.pos.y) > 30 || Math.abs(p.pos.z - e.pos.z) > 70) continue; if (p.side === e.side && !(p.player || p.human) && !(e.player || e.human)) continue; if (p.ai && p.ai.role === 'rescue' && p.side === e.side || e.ai && e.ai.role === 'rescue' && p.side === e.side) continue;
        if (!near(p, e.pos, e.T.len * .16) && !near(e, p.pos, p.T.len * .16)) continue; if (!p.mirror) { p.safe = 0; p.die(null, 'scontro'); } if (!e.mirror) { e.safe = 0; e.die(null, 'scontro'); } if (!p.alive) break;
      }
    }
  };

  /* ---------- anti-aircraft: heavy guns with time-fused shells, radar-laid quads, heat-seeking launchers, big missile sites ---------- */
  G.AA = {
    aaa: { rng: 3700, vp: 'S-60', us: 'M55' }, zsu: { rng: 2500, vp: 'ZSU-23-4', us: 'M163' }, ir: { rng: 4300, vp: 'Strela', us: 'Stinger' }, sam: { rng: 9200, scan: 15000, hold: 3, vp: 'S-75', us: 'HAWK' }, gbr: { vp: 'GBR', us: 'GBR' }      // the radar of a group of SAMs searches out to 15 km, locks from 9.2 km in; its launchers fire only after 3 seconds of lock
  };
  /* does a radar on the ground see that point? Hills in between hide it: looked at every 400 m or so */
  G.groundSees = (g, p) => { const dx = p.x - g.x, dy = p.y - g.y, dz = p.z - g.z, n = U.clamp(Math.ceil(Math.hypot(dx, dz) / 400), 6, 64); for (let i = 1; i < n; i++) { const t = i / n; if (g.y + dy * t < W.ground(g.x + dx * t, g.z + dz * t) - 4) return false; } return true; };
  /* the radar of a group (GBR) keeps the aircraft it has locked until it goes out of reach, too low or behind a hill; then it starts again with the nearest it can see */
  const samLook = (g, K) => {
    g.look = R(.2, .3); const far = p => (p.player || p.human) && p.T.scope && !p.radar ? 6000 : K.rng, dist = p => Math.hypot(p.pos.x - g.x, p.pos.y - g.y, p.pos.z - g.z), ok = p => { if (!p.alive || p.side === g.side || p.ground || (p.ai && p.ai.role === 'rescue') || p.agl <= 420 || G.chaffed(p) || G.inClutter(p)) return false; const d = dist(p); return d > 1700 && d < far(p); };
    if (!G.groundFire) { g.t = null; g.hold = 0; return; } if (g.t && G.planes.includes(g.t) && ok(g.t) && G.groundSees(g, g.t.pos)) return;
    g.hold = 0; g.t = G.planes.filter(ok).sort((m, n) => dist(m) - dist(n)).find(p => G.groundSees(g, p.pos)) || null;
  };
  const hotGun = g => { const b = g.s.parts[2]; b.I.burn(b.i, G.SENSE.barrel); };      // for the visions: the barrels stay hot for a while
  const shoot = (g, t, d, err) => {                        // a shell that bursts where the gunner thinks the target will be
    const v = 980, tof = d / v, s = 62 * err; a.copy(t.pos).addScaledVector(t.vel, tof).add(b.set(R(-s, s), R(-s, s) * .7, R(-s, s))).sub(c.set(g.x, g.y, g.z)); const l = a.length(), T = l / v; a.multiplyScalar(1 / T); SH.push({ x: g.x, y: g.y, z: g.z, vx: a.x, vy: a.y, vz: a.z, t: T, side: g.side, c: g.side === 'us' && !W.snow ? 0xffa04a : 0x9dff8a }); fx.glow(g.x + a.x * .008, g.y + a.y * .008, g.z + a.z * .008, 0, 0, 0, 6, 12, .09, 0xffc070, 1, G.SENSE.flash); hotGun(g); G.audio.aaa(g.x, g.y, g.z);
  };
  const stepShells = dt => {
    for (let i = SH.length - 1; i >= 0; i--) { const q = SH[i]; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.t -= dt; if (q.t > 0) continue; SH.splice(i, 1); fx.boom(q.x, q.y, q.z, 1, 'flak'); for (const p of G.planes) if (p.alive && p.side !== q.side) { const e = Math.hypot(p.pos.x - q.x, p.pos.y - q.y, p.pos.z - q.z) - p.T.len * .15; if (e < 52) p.hurt(10 * (1 - Math.max(0, e) / 60), { side: q.side, name: 'AAA' }, 'contraerea'); } }
  };
  const stinger = g => (g.side === 'us') !== !!W.snow;      // whose heat seekers on the ground are Stingers: the Americans', and in Ukraine the Ukrainians'; the other side's are Strelas
  const firer = (g, n) => ({ site: g, side: g.side, name: 'SAM ' + n, alive: true, seek: {} });
  G.stepGuns = dt => {
    stepShells(dt); const L = G.level, on = G.groundFire;
    for (const g of W.guns) {
      if (!g.s.alive) continue; const K = G.AA[g.kind]; g.cd -= dt; g.look -= dt;
      if (g.kind === 'gbr') { if (g.look <= 0) samLook(g, G.AA.sam); if (g.t) g.hold += dt; }
      else if (g.kind === 'sam') { const r = g.radar && g.radar.s.alive ? g.radar : null; g.t = r ? r.t : null; g.hold = r && r.t ? r.hold : 0; }      // without its radar a launcher is dead weight
      else if (g.look <= 0) {                              // pick the nearest thing in reach
        g.look = R(.4, .6); let best = 1e9; g.t = null; if (on) for (const p of G.planes) if (p.alive && p.side !== g.side && !p.ground && !(p.ai && p.ai.role === 'rescue')) { const d = Math.hypot(p.pos.x - g.x, p.pos.y - g.y, p.pos.z - g.z); if (d < K.rng && d < best && (g.kind !== 'ir' || (d > 550 && p.agl > 45))) { best = d; g.t = p; } }
      }
      const t = g.t && g.t.alive ? g.t : null; if (t) { a.copy(t.pos).sub(b.set(g.x, g.y, g.z)); const yw = Math.atan2(a.x, -a.z), el = Math.atan2(a.y, Math.hypot(a.x, a.z)); g.yaw += U.clamp(U.wrap(yw - g.yaw), -dt * 1.5, dt * 1.5); g.el += U.clamp(U.clamp(el, .05, 1.45) - g.el, -dt, dt); g.on = Math.abs(U.wrap(yw - g.yaw)) < .16; } else { g.yaw = U.wrap(g.yaw + dt * (g.kind === 'gbr' ? 1.6 : g.kind === 'sam' && !(g.radar && g.radar.s.alive) ? 0 : .22) * g.dir); g.el += U.clamp(.5 - g.el, -dt * .3, dt * .3); g.on = false; }
      if (g.kind === 'gbr' || !t || !g.on || g.cd > 0 || (g.kind === 'sam' && g.hold < K.hold)) continue; const d = a.length(), err = t.player || t.human ? L.flak : 1.5; b.set(g.x, g.y, g.z);
      if (g.kind === 'sam' || g.kind === 'ir') { if (G.net.client) continue;      // a guest is told by the host
        const big = g.kind === 'sam', at = big ? 'samAt' : 'irAt'; g.cd = (big ? (g.side === 'us' ? R(26, 40) : R(17, 28)) : R(13, 22)) / L.sam; if (t.age < (t[at] || (big ? 11 : 6))) { g.cd = R(1, 3); continue; }
        if (big ? W.los(b, t.pos) : W.sight(b, t.pos, 30)) { t[at] = t.age + R(11, 17) / L.sam; b.y += big ? 3 : 1; G.fireMissile(firer(g, big ? K[g.side] : K[stinger(g) ? 'us' : 'vp']), big ? (g.side === 'vp' || W.snow ? 'sam' : 'hawk') : stinger(g) ? 'chap' : 'strela', t, b); if (g.fired) g.fired(); } continue;
      }
      if (g.kind === 'aaa' && t.agl > 330) { g.burst++; g.cd = g.burst % 5 ? .24 : R(1.4, 2.8); if (d < K.rng) shoot(g, t, d, err); continue; }
      /* streams of tracer at anything low */
      if (d > 2600) continue; const zs = g.kind === 'zsu'; g.burst++; g.cd = g.burst % (zs ? 26 : 16) ? (zs ? .05 : .085) : R(1.1, 2.4); const tt = d / 860, s = (zs ? .0068 : .0095) * err; a.copy(t.pos).addScaledVector(t.vel, tt).sub(b).normalize(); a.x += R(-s, s); a.y += R(-s, s); a.z += R(-s, s); a.multiplyScalar(860); const o = zs ? ((g.burst & 1) * 2 - 1) * .7 : 0;
      G.bullet(g.x + Math.cos(g.yaw) * o, g.y, g.z + Math.sin(g.yaw) * o, a.x, a.y, a.z, 3.1, g, zs ? 3.6 : 4, g.side === 'us' && !W.snow ? 0xffa04a : 0x7dff8a); if (g.burst % 3 === 0) { fx.glow(g.x + a.x * .006, g.y + a.y * .006, g.z + a.z * .006, 0, 0, 0, 3, 6, .06, 0xffd080, 1, G.SENSE.flash); hotGun(g); } if (g.burst % 8 === 1) G.audio.aaa(g.x, g.y, g.z, zs);
    }
  };
  G.resetWeapons = () => { B.n = 0; for (const m of G.missiles) { G.scene.remove(m.obj); } for (const w of G.wrecks) { G.scene.remove(w.o); if (w.own) w.o.geometry.dispose(); w.smoke.end(); } SH.length = 0; if (G.clearPilots) G.clearPilots(); G.launches.length = G.missiles.length = G.bombs.length = G.flares.length = G.chaffs.length = G.wrecks.length = 0; G.bombCam = G.tvBomb = null; };
}
