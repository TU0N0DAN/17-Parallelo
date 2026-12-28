/* Everything that leaves an aircraft: bullets, missiles, flares, bombs, wreckage. Plus ground fire. */
{
  const U = G.U, W = G.W, fx = G.fx, V3 = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4, R = U.rand;
  const a = new V3(), b = new V3(), c = new V3(), q = new Q(), m4 = new M4(), one = new V3(1, 1, 1), FWD = new V3(0, 0, -1);
  /* the player can hurt anybody, his own side included; the others only the enemy */
  const fair = (own, p) => p.side !== own.side || (!!own.player && p !== own);
  G.launches = [];                                       // where missiles have left the ground, for the all-round set
  G.flares = []; G.wrecks = []; const SH = [];             // SH: anti-aircraft shells on their way up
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
  G.stepBullets = dt => {
    for (let i = 0; i < B.n; i++) {
      B.t[i] -= dt; B.age[i] += dt; if (B.t[i] <= 0) { kill(i--); continue; }
      const x0 = B.x[i], y0 = B.y[i], z0 = B.z[i], x1 = x0 + B.vx[i] * dt, y1 = y0 + B.vy[i] * dt, z1 = z0 + B.vz[i] * dt, own = B.own[i]; let gone = false;
      for (const p of G.planes) {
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
  G.fireMissile = (p, k, target, at) => {
    const K = G.WPN[k], m = { k, W: K, owner: p, side: p.side, target, t: 0, pos: new V3(), prev: new V3(), dir: new V3(), lost: 0, fooled: false, sam: !!at };
    m.sa = !at && !!p.player && K.kind === 'radar' && !K.active; const far = !at && !!p.player && K.kind === 'radar' && K.far; m.life = far ? far.life : K.life; m.drag = far ? far.drag : .075; if (!at && p.player && K.kind === 'ir') { m.life = 18; m.drag = .03; }
    if (at) { m.pos.copy(at); m.dir.copy(target.pos).sub(at).normalize(); m.dir.y = Math.max(m.dir.y, .55); m.dir.normalize(); m.speed = 90; m.v1 = K.spd; }
    else { const n = p.weapon.n, s = n & 1 ? -1 : 1; p.at([s * (p.T.heli ? 1.5 : p.T.span * .2), p.T.heli ? -.9 : -1.3, -1], m.pos); m.dir.copy(p.f); m.speed = p.speed; m.v1 = p.speed * .75 + K.spd; if (K.run) { m.run = 0; m.life = 1e9; } }      // K.run: it flies until the motor goes out, however long that takes
    if (!at && p.player && K.kind === 'ir' && target) m.locked = true;
    if (K.cam) { m.t = -.5; m.fall = 4; m.dv = p.vel.clone(); }      // the LGM drops clear for half a second before its motor lights
    if (K.active && p.player) { m.risk = target ? 0 : .2; m.free = !target; m.luck = Math.random(); }      // how likely it is to miss: see stepMissiles
    if (m.sa) { m.err = 0; m.ev = new V3(R(-1, 1), R(-1, 1), R(-1, 1)).normalize(); }
    if (k === 'aim7') { m.t = -1.5; m.fall = 4; m.dv = p.vel.clone(); }      // let go first, the motor lights a second and a half later
    m.prev.copy(m.pos); m.obj = new THREE.Mesh(G.store(k), W.matGloss()); m.obj.sense = K.tv ? G.SENSE.bomb : G.SENSE.missile; m.obj.scale.setScalar(at ? 1 : 1.35); G.scene.add(m.obj); if (at) G.launches.push({ x: at.x, z: at.z, side: p.side, t: 0, m, to: target });
    m.small = k === 'strela' || k === 'chap'; m.obj.scale.setScalar(at && !m.small ? 1 : 1.35); m.trail = fx.missileTrail(!!at, at && !m.small); if (at) for (let i = 0; i < (m.small ? 4 : 9); i++) fx.puff(at.x + R(-3, 3), at.y - 3, at.z + R(-3, 3), R(-16, 16), R(1, 7), R(-16, 16), 3, R(9, 16), R(1.2, 2.4), 0xcfc4ae, 0xe2dccd, { drag: 1.6 }); G.missiles.push(m);
    if (K.gps) { const c = W.city, near = !c.dead && Math.hypot(target.pos.x - c.x, target.pos.z - c.z) < 5500; m.target = { pos: target.pos.clone(), vel: new V3(), alive: true }; m.nav = { to: target.pos.clone(), e: new V3(), d: new V3(R(-1, 1), 0, R(-1, 1)).normalize(), at: Math.random() < (near ? .45 : .15) ? R(2, 14) : 1e9, till: 0 }; if (target.L) G.zoneTag(m, target); }      // around the city the enemy jams the satellites
    if (K.tv) { G.audio.release(); if (p.player && !K.gps && !K.laser) G.tvBomb = m; } else if (m.t < 0 && !K.cam) { if (p.player) G.audio.release(); } else if (p.player || (p.pos && p.pos.distanceTo(G.camPos) < 1500)) G.audio.missile(m, !p.player);
    if (p.player) { G.stats.missiles++; if (K.kind !== 'ir' && K.kind !== 'radar') G.say(K.call, 'radio'); if (K.cam) G.camMark(p, m); }
    if (target && target.player) G.say(at ? TX('SAM launch ', 'Lancio SAM ') + K.short + (K.kind === 'radar' ? TX('! Break and dive below 100 m', '! Rompi e scendi sotto 100 m') : TX('! Break and drop flares', '! Rompi e lancia i flare')) : K.kind === 'radar' ? TX('Radar missile inbound: dive below 100 m', 'Missile radar in arrivo: scendi sotto 100 m') : TX('Missile inbound!', 'Missile in arrivo!'), 'danger');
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
  const off = (i, how) => { const m = G.missiles[i]; if (G.net.on) G.net.ended(m, how); G.scene.remove(m.obj); m.trail.end(); G.missiles.splice(i, 1); };
  G.stepMissiles = dt => {
    for (const p of G.planes) p.threat = 0; for (let i = G.launches.length - 1; i >= 0; i--) { const l = G.launches[i]; if ((l.t += dt) > 8 && !G.missiles.includes(l.m)) G.launches.splice(i, 1); }
    for (let i = G.missiles.length - 1; i >= 0; i--) {
      const m = G.missiles[i], K = m.W; if (m.ghost) { G.net.missile(m, i, dt); continue; } const cold = m.t < 0; m.t += dt; m.prev.copy(m.pos); if (cold && m.t >= 0 && !K.cam && (m.owner.player || m.pos.distanceTo(G.camPos) < 1500)) G.audio.missile(m, !m.owner.player);
      if (m.t < 0) m.fall += 9.8 * dt; else if (K.laser && !m.target && m.t > .22) { /* in the dark: see below */ } else if (K.cam) { if (!m.out) m.speed = U.damp(m.speed, m.v1, 1.7, dt); } else if (K.tv) m.speed = U.clamp(m.speed - (m.dir.y * 9.8 + m.speed * m.speed * 6e-5) * dt, 130, 330); else if (m.t < (m.sam ? 5 : 2.4)) m.speed = U.damp(m.speed, m.v1, m.sam ? .8 : 1.7, dt); else m.speed -= m.speed * (m.sam ? .03 : m.drag) * dt;
      /* the motor: while it burns the speed never drops under six tenths of the most it reached; at the end of its range it goes out and the missile falls, following nothing (the LGM exactly like an unguided bomb) */
      if (m.run !== undefined && m.t >= 0) { if (!m.out) { if (m.t > 2.4) m.speed = Math.max(m.speed, m.v1 * .6); if ((m.run += m.speed * dt) > K.run) { m.out = m.t; m.target = null; } } else { const d = Math.exp(-.02 * dt); if (K.cam) { a.copy(m.dir).multiplyScalar(m.speed); a.x *= d; a.z *= d; } else a.copy(m.dir).multiplyScalar(m.speed * Math.exp(-.12 * dt)); a.y -= GR * dt; m.speed = a.length(); m.dir.copy(a).divideScalar(m.speed); if (m.t - m.out > 90) m.life = 0; } }
      let g = m.target; if (g && !g.alive && !K.tv) g = m.target = null;      // the television bomb goes on to the place it was shown
      /* GPS and inertial platform: where it believes the coordinates are. With the satellites jammed the error grows by itself, once they are back it goes away */
      if (m.nav) { const n = m.nav, me = m.owner.player; if (!n.till && m.t > n.at) { n.till = m.t + R(10, 45); n.at = 1e9; if (me) G.say((m.tag || K.short) + TX(': GPS jammed, continuing on inertial', ': GPS disturbato, continua con l’inerziale'), 'warn', 3); } if (n.till && m.t < n.till) { n.v = (n.v || .8) + .5 * dt; n.e.addScaledVector(n.d, n.v * dt); } else { if (n.till) { n.till = 0; n.v = 0; if (me) G.say((m.tag || K.short) + TX(': GPS regained', ': GPS ritrovato'), 'info', 2.4); } n.e.multiplyScalar(Math.exp(-.7 * dt)); } g.pos.copy(n.to).add(n.e); g.pos.y = Math.max(n.to.y, W.ground(g.pos.x, g.pos.z)); }
      if (K.cam) g = m.target = m.out ? null : G.camAim(m);             // the point settled when it was fired (G.camMark)
      /* semi-active laser: it follows the light, wherever it comes from, and nothing else. In the dark it falls like any other bomb (fall, below) */
      if (K.laser) { const z = G.glint(m.side, m.pos, m.dir, .9, null, 14000, m.target); if (z) { m.dark = 0; m.lit = true; g = m.target = z; } else if ((m.dark = (m.dark || 0) + dt) > .35) { if (m.lit !== false) { m.lit = false; if (m.owner.player && !m.told) G.say(m.js > .1 ? TX('LGB: laser disrupted by the storm', 'LGB: laser disturbato dalla tempesta') : TX('LGB: laser lost, falling unguided', 'LGB: laser interrotto, cade senza guida'), 'warn', 3); m.told = m.js > .1; } g = m.target = null; } }
      if (!g && K.laser && m.t > .22) { a.copy(m.dir).multiplyScalar(m.speed); const d = Math.exp(-.02 * dt); a.x *= d; a.z *= d; a.y -= GR * dt; m.speed = a.length(); m.dir.copy(a).divideScalar(m.speed); } else if (!g && K.tv && m.t > .22) { m.dir.y -= 9.8 / m.speed * dt; m.dir.normalize(); }
      /* a radar of its own (AIM-120, R-77): with nothing to follow it looks ahead by itself and goes for whatever aircraft it finds first. The player's does not tell friend from foe */
      if (K.active && !g && !m.out && !m.dud && m.t > .6 && (m.hunt = (m.hunt || 0) - dt) < 0) {
        m.hunt = .2; let s = 1e9; for (const p of G.planes) { if (!p.alive || p.ground || p.gone || p === m.owner || !fair(m.owner, p) || G.inClutter(p)) continue; a.copy(p.pos).sub(m.pos); const d = a.length(), an = Math.acos(U.clamp(a.dot(m.dir) / d, -1, 1)), k = d * (1 + an * 2); if (d < 9300 && an < K.cone && k < s && !G.meteo.jam(m.pos, p.pos, p.id) && W.los(m.pos, p.pos)) { s = k; g = p; } }
        if (g) { m.target = g; m.lost = 0; if (m.risk !== undefined) { m.free = true; m.risk = .2; m.luck = Math.random(); } if (g.player) G.say(TX('Radar missile inbound: dive below 100 m', 'Missile radar in arrivo: scendi sotto 100 m'), 'danger'); }
      }
      /* a storm in between shakes what follows a laser */
      if ((K.laser || K.cam) && (m.jt = (m.jt || 0) - dt) < 0) { m.jt = .2; const o = m.target || m.owner; m.js = G.meteo.through(m.pos, o.pos); }
      if (m.sa && !m.fooled && !m.out) {                             // rides the player's own beam: takes up whatever is held, and goes straight on while nothing is
        const o = m.owner, L = o.alive && o.lock && o.lockT >= G.ACQ ? o.lock : null; g = L && Math.acos(U.clamp(a.copy(L.pos).sub(m.pos).normalize().dot(m.dir), -1, 1)) < K.gimbal ? L : null;
        if (g) m.led = true; else if (m.led) { m.led = false; if (o.alive && m.target && m.target.alive) G.say(TX('AIM-7: guidance lost', 'AIM-7: guida persa'), 'warn'); } m.target = g;
      } else if (g && K.active) { m.lost = G.inClutter(g) ? m.lost + dt : 0; if (m.lost > .7) g = m.target = null; }      // sees for itself; only the ground can hide a target
      else if (g && K.kind === 'radar' && !m.sam && !m.fooled) { const o = m.owner; a.copy(g.pos).sub(o.pos).normalize(); m.lost = o.alive && a.dot(o.f) > Math.cos(K.gimbal) && !(g.f && G.inClutter(g)) ? 0 : m.lost + dt; if (m.lost > .7) { if (m.owner.player) G.say(TX('AIM-7: guidance lost', 'AIM-7: guida persa'), 'warn'); g = m.target = null; } }
      else if (g && m.sam && K.kind === 'radar' && g.f) { if (m.owner.site && (m.sl = (m.sl || 0) - dt) < 0) { m.sl = .25; const r = m.owner.site.radar; m.hid = r ? !r.s.alive || !G.groundSees(r, g.pos) : !G.groundSees(m.owner.site, g.pos); } m.lost = G.inClutter(g) || m.hid ? m.lost + dt : 0; if (m.lost > .7) g = m.target = null; }      // down in the clutter or behind a hill the site loses its picture
      /* the player's Sparrow is as good as his steering: with the dot outside the circle its aim drifts off, back inside it settles again */
      if (m.sa && g) m.err = U.damp(m.err, G.offNose(m.owner, g) > G.ASE ? 320 : 0, m.err && G.offNose(m.owner, g) <= G.ASE ? 2.5 : 1, dt);
      /* the player's AIM-120 and R-77 are certain to hit only if the LOCK is kept to the end with the dot always inside the circle (ASE). Dot outside: 20 in 100 miss, LOCK or no LOCK. LOCK left with the dot inside: 10 in 100.
         A target found by itself: 20 in 100 */
      if (g && m.risk !== undefined && !m.free) { const o = m.owner; if (o.alive && o.lock === g) { if (G.offNose(o, g) > G.ASE) m.risk = .2; } else { m.free = true; m.risk = Math.max(m.risk, .1); } }
      if (g && m.t > .22) {
        a.copy(g.pos).sub(m.pos); const d = a.length(); a.divideScalar(d); if (m.luck < m.risk && d < Math.max(400, m.speed * .7)) { m.dud = true; m.dir.y += .12; m.dir.normalize(); }
        if (m.dud) g = m.target = null;      // it has missed: straight on until the motor goes out
        else if (Math.acos(U.clamp(a.dot(m.dir), -1, 1)) > Math.max(K.gimbal, .5) && d > 60 && m.t > .6) g = m.target = null;
        else {
          const tg = Math.min(4, d / Math.max(220, m.speed - g.vel.dot(a))); b.copy(g.pos).addScaledVector(g.vel, tg * .96); if (K.kind === 'agm' && !K.tv && !g.sky && d > 380) b.y += (d - 380) * .24; else if (K.gps && d > 900) b.y = Math.min(b.y + (d - 900) * .32, Math.max(b.y, m.pos.y)); if (m.err) b.addScaledVector(m.ev, m.err); if (m.js > .05) { b.x += (U.noise(m.t * .6, 4.2) - .5) * 240 * m.js; b.z += (U.noise(m.t * .6, 9.7) - .5) * 240 * m.js; } b.sub(m.pos).normalize();
          const an = Math.acos(U.clamp(b.dot(m.dir), -1, 1)), mx = K.turn * dt * U.clamp(m.speed / 420, .35, 1.1) * (m.owner.player ? 1.12 : 1); if (an > 1e-4) { c.crossVectors(m.dir, b).normalize(); m.dir.applyAxisAngle(c, Math.min(an, mx)).normalize(); }
        }
      }
      if (m.t < 0) m.pos.addScaledVector(m.dv, dt); else m.pos.addScaledVector(m.dir, m.speed * dt); if (m.fall) { m.pos.y -= m.fall * dt; if (m.t >= 0) m.fall *= Math.exp(-3 * dt); }
      if (g && m.t >= 0) {                                // closest approach during this step
        const px = g.prev || g.pos; a.copy(m.prev).sub(px); b.copy(m.pos).sub(g.pos).sub(a); const s = U.clamp(-a.dot(b) / (b.lengthSq() + 1e-6), 0, 1), d = a.addScaledVector(b, s).length();
        if (d < K.fuze + (g.T ? g.T.len * .1 : 0) && s < 1 || d < 4) { m.pos.copy(g.pos).add(a); burst(m); if (m.fooled) { g.alive = false; g.t = 99; } off(i); continue; }
        if (g.T && !m.fooled) g.threat = g.threat ? Math.min(g.threat, d) : d;
      }
      const h = W.ground(m.pos.x, m.pos.z); if (K.kind === 'agm' && m.t > .3 && (m.pos.y < h || (m.pos.y < h + 150 && W.hitAt(m.pos.x, m.pos.y, m.pos.z, 1)))) { m.pos.y = Math.max(h, m.pos.y); burst(m); off(i); continue; }
      if (m.pos.y < h) { m.pos.y = h + 1; fx.boom(m.pos.x, m.pos.y, m.pos.z, .7, 'bomb'); W.blast(m.pos.x, m.pos.y, m.pos.z, 30, 40, m.owner); off(i, 'g'); continue; }
      if (m.t > m.life) { fx.boom(m.pos.x, m.pos.y, m.pos.z, .4, 'flak'); off(i, 't'); continue; }
      m.obj.position.copy(m.pos); m.obj.quaternion.setFromUnitVectors(FWD, m.dir); const L = m.sam && !m.small ? 4.5 : 2; a.copy(m.pos).addScaledVector(m.dir, -L); const burn = !K.tv && m.t >= 0 && !m.out && (K.cam || K.run || m.t < (m.sam ? 5 : 2.6)); if (burn) fx.spot(a.x, a.y, a.z, m.sam && !m.small ? 13 : 6.5, 0xffc27a, 1, G.SENSE.motor); if (m.sam || m.t < (K.kind === 'agm' ? 6 : 4)) m.trail.push(a.x, a.y, a.z, dt, !K.tv && m.t >= 0 && !m.out);
    }
  };

  /* ---------- flares ---------- */
  G.stepFlares = dt => {
    for (let i = G.flares.length - 1; i >= 0; i--) {
      const f = G.flares[i]; f.t += dt; if (f.t > f.life) { f.alive = false; G.flares.splice(i, 1); continue; }
      f.prev = f.prev || new V3(); f.prev.copy(f.pos); f.vel.multiplyScalar(Math.exp(-.9 * dt)); f.vel.y -= 16 * dt; f.pos.addScaledVector(f.vel, dt);
      fx.spot(f.pos.x, f.pos.y, f.pos.z, R(7, 12) * (1 - f.t / f.life * .5), 0xffe2b0, 1, G.SENSE.flare); fx.lamp(f.pos.x, f.pos.y, f.pos.z, G.SENSE.BY_FLARE[1], G.SENSE.BY_FLARE[0] * (1 - f.t / f.life * .5)); if (Math.random() < dt * 26) fx.puff(f.pos.x, f.pos.y, f.pos.z, f.vel.x * .3, 3, f.vel.z * .3, .8, R(3, 5), 1.5, 0xf0ede6, 0xc9c5bd, { drag: 2 });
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
    p.at([s * (p.type === 'huey' ? 2.02 : p.type === 'f5' ? 2.85 : 2.42), -.75, -1.6], o.pos); kick(p, d, o); o.trail = fx.trail({ w0: .5, w1: 3.4, life: 1.8, col: 0x151311, a: .8, gap: .04 }); G.bombs.push(o); if (G.net.on) G.net.dropped(o);
    fx.glow(o.pos.x, o.pos.y, o.pos.z, p.vel.x, p.vel.y, p.vel.z, 3, 7, .12, 0xffc070, 1, G.SENSE.flash); if (p.player || p.pos.distanceTo(G.camPos) < 1200) G.audio.rocket(!p.player); if (p.player) G.stats.missiles++;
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
      if (hit) { G.bombs.splice(i, 1); fx.boom(x, Math.max(y, h), z, o.W.boom, 'bomb'); W.blast(x, Math.max(y, h), z, o.W.r, o.W.dmg, o.owner); for (const p of G.planes) if (p.alive) { const d = p.pos.distanceTo(o.pos), r = o.W.r * 1.25; if (d < r) p.hurt(o.W.dmg * .75 * (1 - d / r), p === o.owner ? null : o.owner, 'schegge'); } }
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
    const h = Math.max(W.ground(x, z), hit ? y : 0), K = G.WPN.mk82; fx.boom(x, h, z, wet ? 1.3 : K.boom, wet ? 'air' : 'bomb'); W.blast(x, h, z, 42, K.dmg, null); if (!W.isWater(x, z)) fx.fire(x, h + 2, z, 1.1, 45);
    for (const p of G.planes) if (p.alive && p !== plane) { const d = Math.hypot(p.pos.x - x, p.pos.y - h, p.pos.z - z); if (d < 42) p.hurt(K.dmg * .6 * (1 - d / 42), null, 'schegge'); }
  };

  /* ---------- falling wrecks and crews under canopies ---------- */
  G.stepWrecks = dt => {
    for (let i = G.wrecks.length - 1; i >= 0; i--) {
      const w = G.wrecks[i]; if (w.idle) continue; w.t += dt; w.vel.y -= (w.cold && w.t < 7 ? 3.5 : w.crit && w.t < 7 ? 5 : 12.5) * dt; w.vel.multiplyScalar(Math.exp(-.07 * dt)); w.pos.addScaledVector(w.vel, dt); q.set(w.w.x * dt / 2, w.w.y * dt / 2, w.w.z * dt / 2, 1).normalize(); w.o.quaternion.multiply(q); w.o.position.copy(w.pos);
      const s = w.big ? 2.7 : 1.15; if (!w.cold) { w.smoke.push(w.pos.x, w.pos.y, w.pos.z, dt); a.set(0, 0, w.len * .22).applyQuaternion(w.o.quaternion).add(w.pos); fx.spot(a.x, a.y, a.z, R(4, 5.4) * s, 0xff7a24, R(.4, .62), G.SENSE.fire);   // the fire sits in the tail, the airframe stays readable
      if (Math.random() < dt * 60) { const k = R(-.25, .45) * w.len; a.set(R(-.12, .12) * w.len, 0, k).applyQuaternion(w.o.quaternion).add(w.pos); fx.puff(a.x, a.y, a.z, w.vel.x * .8, w.vel.y * .8, w.vel.z * .8, R(1.6, 2.8) * s, .6, R(.3, .55), 0xffd060, 0xe04a16, { glow: 1, drag: 1.2, row: G.SENSE.fire }); }
      if (Math.random() < dt * 16) fx.puff(w.pos.x, w.pos.y, w.pos.z, w.vel.x * .25, w.vel.y * .25, w.vel.z * .25, 2.2 * s, R(6, 9) * s, R(1.6, 2.8), 0x1f1c1a, 0x4b4744, { drag: 1.2 }); }
      if (w.pos.y < W.ground(w.pos.x, w.pos.z) + 1 || W.hitAt(w.pos.x, w.pos.y, w.pos.z, 2) || w.t > 60) { G.scene.remove(w.o); w.smoke.end(); G.wrecks.splice(i, 1); w.done = true; G.crash(w.pos.x, w.pos.z, w.plane, w.pos.y); }
    }
  };

  /* ---------- anti-aircraft: heavy guns with time-fused shells, radar-laid quads, heat-seeking launchers, big missile sites ---------- */
  G.AA = {
    aaa: { rng: 3700, vp: 'S-60', us: 'M55' }, zsu: { rng: 2500, vp: 'ZSU-23-4', us: 'M163' }, ir: { rng: 4300, vp: 'Strela', us: 'Chaparral' }, sam: { rng: 9200, scan: 15000, hold: 3, vp: 'S-75', us: 'HAWK' }, gbr: { vp: 'GBR', us: 'GBR' }      // the radar of a group of SAMs searches out to 15 km, locks from 9.2 km in; its launchers fire only after 3 seconds of lock
  };
  /* does a radar on the ground see that point? Hills in between hide it: looked at every 400 m or so */
  G.groundSees = (g, p) => { const dx = p.x - g.x, dy = p.y - g.y, dz = p.z - g.z, n = U.clamp(Math.ceil(Math.hypot(dx, dz) / 400), 6, 64); for (let i = 1; i < n; i++) { const t = i / n; if (g.y + dy * t < W.ground(g.x + dx * t, g.z + dz * t) - 4) return false; } return true; };
  /* the radar of a group (GBR) keeps the aircraft it has locked until it goes out of reach, too low or behind a hill; then it starts again with the nearest it can see */
  const samLook = (g, K) => {
    g.look = R(.2, .3); const far = p => (p.player || p.human) && p.T.scope && !p.radar ? 6000 : K.rng, dist = p => Math.hypot(p.pos.x - g.x, p.pos.y - g.y, p.pos.z - g.z), ok = p => { if (!p.alive || p.side === g.side || p.ground || (p.ai && p.ai.role === 'rescue') || p.agl <= 420 || G.inClutter(p)) return false; const d = dist(p); return d > 1700 && d < far(p); };
    if (!G.groundFire) { g.t = null; g.hold = 0; return; } if (g.t && G.planes.includes(g.t) && ok(g.t) && G.groundSees(g, g.t.pos)) return;
    g.hold = 0; g.t = G.planes.filter(ok).sort((m, n) => dist(m) - dist(n)).find(p => G.groundSees(g, p.pos)) || null;
  };
  const hotGun = g => { const b = g.s.parts[2]; b.I.burn(b.i, G.SENSE.barrel); };      // for the visions: the barrels stay hot for a while
  const shoot = (g, t, d, err) => {                        // a shell that bursts where the gunner thinks the target will be
    const v = 980, tof = d / v, s = 62 * err; a.copy(t.pos).addScaledVector(t.vel, tof).add(b.set(R(-s, s), R(-s, s) * .7, R(-s, s))).sub(c.set(g.x, g.y, g.z)); const l = a.length(), T = l / v; a.multiplyScalar(1 / T); SH.push({ x: g.x, y: g.y, z: g.z, vx: a.x, vy: a.y, vz: a.z, t: T, side: g.side, c: g.side === 'us' ? 0xffa04a : 0x9dff8a }); fx.glow(g.x + a.x * .008, g.y + a.y * .008, g.z + a.z * .008, 0, 0, 0, 6, 12, .09, 0xffc070, 1, G.SENSE.flash); hotGun(g); G.audio.aaa(g.x, g.y, g.z);
  };
  const stepShells = dt => {
    for (let i = SH.length - 1; i >= 0; i--) { const q = SH[i]; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.t -= dt; if (q.t > 0) continue; SH.splice(i, 1); fx.boom(q.x, q.y, q.z, 1, 'flak'); for (const p of G.planes) if (p.alive && p.side !== q.side) { const e = Math.hypot(p.pos.x - q.x, p.pos.y - q.y, p.pos.z - q.z) - p.T.len * .15; if (e < 52) p.hurt(10 * (1 - Math.max(0, e) / 60), { side: q.side, name: 'AAA' }, 'contraerea'); } }
  };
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
        if (W.los(b, t.pos)) { t[at] = t.age + R(11, 17) / L.sam; b.y += big ? 3 : 1; G.fireMissile(firer(g, K[g.side]), big ? (g.side === 'vp' ? 'sam' : 'hawk') : (g.side === 'vp' ? 'strela' : 'chap'), t, b); if (g.fired) g.fired(); } continue;
      }
      if (g.kind === 'aaa' && t.agl > 330) { g.burst++; g.cd = g.burst % 5 ? .24 : R(1.4, 2.8); if (d < K.rng) shoot(g, t, d, err); continue; }
      /* streams of tracer at anything low */
      if (d > 2600) continue; const zs = g.kind === 'zsu'; g.burst++; g.cd = g.burst % (zs ? 26 : 16) ? (zs ? .05 : .085) : R(1.1, 2.4); const tt = d / 860, s = (zs ? .0068 : .0095) * err; a.copy(t.pos).addScaledVector(t.vel, tt).sub(b).normalize(); a.x += R(-s, s); a.y += R(-s, s); a.z += R(-s, s); a.multiplyScalar(860); const o = zs ? ((g.burst & 1) * 2 - 1) * .7 : 0;
      G.bullet(g.x + Math.cos(g.yaw) * o, g.y, g.z + Math.sin(g.yaw) * o, a.x, a.y, a.z, 3.1, g, zs ? 3.6 : 4, g.side === 'us' ? 0xffa04a : 0x7dff8a); if (g.burst % 3 === 0) { fx.glow(g.x + a.x * .006, g.y + a.y * .006, g.z + a.z * .006, 0, 0, 0, 3, 6, .06, 0xffd080, 1, G.SENSE.flash); hotGun(g); } if (g.burst % 8 === 1) G.audio.aaa(g.x, g.y, g.z, zs);
    }
  };
  G.resetWeapons = () => { B.n = 0; for (const m of G.missiles) { G.scene.remove(m.obj); } for (const w of G.wrecks) { G.scene.remove(w.o); w.smoke.end(); } SH.length = 0; if (G.clearPilots) G.clearPilots(); G.launches.length = G.missiles.length = G.bombs.length = G.flares.length = G.wrecks.length = 0; G.bombCam = G.tvBomb = null; };
}
