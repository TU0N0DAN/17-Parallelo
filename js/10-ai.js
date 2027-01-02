/* Computer pilots. Fighters hunt, shoot and dodge; bombers fly a level run over a target and go home. */
{
  const U = G.U, W = G.W, V3 = THREE.Vector3, R = U.rand, g0 = 9.81;
  const a = new V3(), b = new V3(), d3 = new V3(), aim = new V3(), Y = new V3(0, 1, 0);

  G.GK = .5;                                            // how strongly gravity turns the nose; arcade flying, not a trainer

  /* point the nose along a world direction by rolling the lift vector onto it and pulling */
  G.steer = (p, d, gain = 1) => {
    const c = p.ctrl, x = d.dot(p.r), y = d.dot(p.u), z = d.dot(p.f), ang = Math.acos(U.clamp(z, -1, 1)), bank = p.bank;
    if (ang < .085) { c.roll = U.clamp(x * 9 - bank * .5, -.8, .8); c.pitch = U.clamp(y * 8 * gain + Math.abs(Math.sin(bank)) * .08, -.6, 1); c.yaw = U.clamp(x * 7, -1, 1); return ang; }
    const phi = Math.atan2(x, y), soft = p.ai && !p.ai.low ? .58 + .42 * p.ai.skill : 1;
    if (ang < .3 && Math.abs(phi) > 2.3) { c.roll = U.clamp(-bank * 1.5, -1, 1); c.pitch = -.55; c.yaw = U.clamp(x * 4, -1, 1); return ang; }
    c.roll = U.clamp(phi * 1.9, -1, 1); const al = Math.cos(phi); c.pitch = al > 0 ? U.clamp(ang * 3.2 * gain, 0, soft) * al ** 1.4 : 0; c.yaw = 0; return ang;
  };
  /* wings-level flying: heading, altitude, gentle banks. Also the player's autopilot. */
  G.level2d = (p, hdg, alt, mb = .5) => {
    const c = p.ctrl, dh = U.wrap(hdg - p.heading), bank = p.bank, want = U.clamp(dh * 1.5, -mb, mb), pm = p.pitchMax(), G0 = g0 * G.GK / Math.max(60, p.speed);
    c.roll = U.clamp((want - bank) * 2.2, -1, 1); const th = U.clamp((alt - p.pos.y) / (p.speed * 4.5), -.24, .3), cb = Math.max(.35, Math.cos(bank));
    c.pitch = U.clamp(((th - p.climb) * 1.5 + (1 / cb - 1) * G0) / pm, -.8, 1); c.yaw = 0; return Math.abs(dh);
  };
  /* the gunship's way of flying: round and round a point on the ground, always with it on the left. From far away the same rule brings it in */
  G.orbit = (p, cx, cz, R0, alt, mb = .85) => { const x = p.pos.x - cx, z = p.pos.z - cz, k = Math.hypot(x, z) / R0; return G.level2d(p, Math.atan2(z, x) - .5 * (1 - U.smooth(1.3, 2.4, k)) - U.clamp((k - 1) * 1.3, -.7, 1.45), alt, mb); };
  /* highest ground on the way */
  G.ahead = (p, secs) => { let h = W.ground(p.pos.x, p.pos.z); for (let i = 1; i <= 7; i++) { const t = secs * i / 7; h = Math.max(h, W.ground(p.pos.x + p.vel.x * t, p.pos.z + p.vel.z * t)); } return h; };
  /* where to aim the gun so that shells and target meet */
  G.lead = (p, t, out) => {
    const v = p.T.gun ? p.T.gun.v : 900; let s = p.pos.distanceTo(t.pos) / v; for (let i = 0; i < 2; i++) { out.copy(t.vel).sub(p.vel).multiplyScalar(s).add(t.pos); s = out.distanceTo(p.pos) / v; } return out;
  };

  G.AI = class AI {
    constructor(p, o = {}) {
      p.ai = this; this.p = p; this.role = o.role || (p.T.big ? 'bomber' : 'fighter'); this.skill = o.skill === undefined ? .5 : o.skill; this.t = R(1); this.tt = 0; this.mcd = R(4, 9); this.gun = 0; this.rest = 0; this.ext = 0; this.jink = new V3(); this.jt = 0; this.obj = o.obj || null; this.alt = o.alt || 2600; this.home = o.home; this.phase = 'in'; this.off = R(-1, 1); this.prefer = o.prefer || null; this.away = !p.ground; this.hold = o.hold || 0; this.lane = o.lane || 0; this.up = 0; this.ward = o.ward || null;
      p.spreadK = 1 + (1 - this.skill) * 1.6; p.lockK = 1.7 - this.skill * .7;
    }
    update(dt) {
      const p = this.p; if (!p.alive) return; p.trigger = false; this.mcd -= dt; this.t += dt; this.jt -= dt;
      if (this.jt < 0) { this.jt = R(.6, 1.4); this.jink.set(R(-1, 1), R(-1, 1), R(-1, 1)); }
      if (!this.away) { this.leave(dt); return; }
      /* decoys */
      if (p.threat && p.threat < 1500 && p.flCd <= 0) {
        const m = G.missiles.find(q => q.target === p && !q.fooled), rad = m && m.W.kind === 'radar';      // against a radar missile one chance for each: the greener the pilot, the more often the chaff leaves too late
        if (rad && !m.cmT) m.cmT = Math.random() < .2 + this.skill * .35 ? R(300, 1300) : -1; if (rad ? p.threat < m.cmT && !G.chaffed(p) : Math.random() < dt * (.7 + this.skill * 2.2)) { p.cm(); if (rad) m.cmT = -1; }
      }
      if (this.role === 'bomber') p.T.broad ? this.gunship(dt) : this.bomb(dt); else this.fight(dt);
    }
    /* roll down the runway, rotate, climb away straight before joining the fight */
    leave(dt) {
      const p = this.p, c = p.ctrl, T = p.T, B = W.BASE[p.side], dir = Math.cos(B.out) > 0 ? 1 : -1; c.brake = 0; c.yaw = 0;
      if (p.ground) {
        if ((this.hold -= dt) > 0) { p.thr = 0; c.pitch = c.roll = 0; return; }
        p.thr = 1; p.ab = !!T.ab; c.roll = U.clamp((B.x + this.lane - p.pos.x) * dir * .02 - U.wrap(p.heading - B.out) * 2.5, -1, 1); c.pitch = p.speed > T.vStall * .95 ? .7 : 0; return;
      }
      this.up += dt; p.thr = 1; p.ab = !!T.ab && p.speed < T.vMil * .9; G.level2d(p, B.out, Math.max(B.y + 900, G.ahead(p, 8) + 350), .2); if (p.agl > (T.big ? 260 : 190) || this.up > 14) this.away = true;
    }
    /* the bomber this fighter escorts (G.guard in 11-game gives it), as long as it flies */
    get charge() { const w = this.ward; if (w && (!w.alive || w.gone || w.mayday || w.ground)) this.ward = null; return this.ward; }
    /* beside it and a little above, one on each side; whoever has fallen behind, or has run past it, turns hard to come back */
    escort(w, gh) {
      const p = this.p, T = p.T, s = this.post || 1, h = Math.atan2(w.vel.x, -w.vel.z), sh = Math.sin(h), ch = Math.cos(h); a.set(w.pos.x + ch * s * 380 - sh * 120, Math.max(w.pos.y + 110, gh + 350), w.pos.z + sh * s * 380 + ch * 120); b.copy(a).sub(p.pos); const d = b.length(), al = b.x * sh - b.z * ch, side = b.x * ch + b.z * sh;
      let want; if (d > 2200) { want = Math.max(T.vCorner, w.speed + (d - 2200) * .06); d3.copy(b).addScaledVector(w.vel, Math.min(25, d / Math.max(120, p.speed))).normalize(); d3.y = U.clamp(d3.y, -.35, .35); if (G.steer(p, d3.normalize()) > .6) want = T.vCorner; } else { want = Math.max(T.vStall * 1.7, w.speed + U.clamp(al * .06, -45, 130)); G.level2d(p, h + U.clamp(side * .0011, -.6, .6), a.y, .8); }
      p.ab = p.speed < want - 20; if (p.speed > want + 6) { p.thr = .3; p.ctrl.brake = p.speed > want + 35 ? 1 : 0; }
    }
    pick() {
      const p = this.p, w = this.charge, far = w ? w.pos.distanceTo(p.pos) : 0; let best = null, bs = 1e9;
      for (const e of G.planes) {
        if (!e.alive || e.mayday || e.side !== p.foe || e.ground) continue; let s = e.pos.distanceTo(p.pos); let n = 0; for (const f of G.planes) if (f !== p && f.alive && f.ai && f.ai.tgt === e) n++;
        if (w) { const dw = e.pos.distanceTo(w.pos); if (e.T.heli || (dw > 6500 && s > 2500) || (dw > 4000 && far > 5500) || ((e.player || e.human) && n >= G.level.gang && dw > 3500)) continue; s += (n ? 4000 : 0) + dw * .5; }      // an escort stays with its bomber: it only takes on who comes near it
        else
        if ((e.player || e.human) && n >= G.level.gang) s += 22000; s += n * 2600; if (e.T.big) s += this.prefer === 'bomber' ? -7000 : 1200; if (e.T.heli) s += 3500; if (e === this.tgt) s -= 1500; if (s < bs) { bs = s; best = e; }
      }
      this.tgt = best; p.target = best;
    }
    fight(dt) {
      const p = this.p, c = p.ctrl, T = p.T; c.brake = 0; this.tt -= dt; if (this.tt < 0 || (this.tgt && (!this.tgt.alive || this.tgt.mayday))) { this.tt = R(1.2, 2.4); this.pick(); }
      const t = this.tgt; p.thr = 1; p.ab = false;
      /* hard deck first */
      const gh = G.ahead(p, 5), marg = 190 + Math.max(0, -p.vel.y) * 2.7; this.low = p.pos.y < gh + marg; if (this.low) { d3.copy(p.f).setY(0).normalize().setY(p.pos.y < gh + 90 ? 1 : .55).normalize(); G.steer(p, d3, 1.5); p.ab = !T.big; return; }
      /* stay in the arena */
      if (W.out(p.pos.x, p.pos.z, 500) && W.leaving(p)) { const [ix, iz] = W.inward(p.pos.x, p.pos.z); d3.set(ix - p.pos.x, 0, iz - p.pos.z).normalize(); G.steer(p, d3); return; }
      /* break into an incoming missile */
      if (p.threat && p.threat < 1300 + this.skill * 700) { const m = G.missiles.find(q => q.target === p); if (m) { a.copy(m.pos).sub(p.pos).normalize(); d3.crossVectors(a, Y).multiplyScalar(this.off > 0 ? 1 : -1).addScaledVector(Y, -.25).addScaledVector(a, .25).normalize(); G.steer(p, d3, 1.4); p.ab = p.speed < T.vCorner; return; } }
      if (!t && this.charge) { this.escort(this.ward, gh); return; }
      if (!t) { const h = this.home; d3.set(h.x + Math.cos(this.t * .08 + this.off * 9) * 3200 - p.pos.x, 0, h.z + Math.sin(this.t * .08 + this.off * 9) * 3200 - p.pos.z); G.level2d(p, Math.atan2(d3.x, -d3.z), Math.max(1700, gh + 500), .8); p.thr = .75; return; }
      a.copy(t.pos).sub(p.pos); const d = a.length(); a.divideScalar(d); const behind = t.f.dot(a), off = Math.acos(U.clamp(a.dot(p.f), -1, 1)), close = p.vel.dot(a) - t.vel.dot(a);
      /* someone on my tail: turn hard, now and then reverse */
      if (this.def > 0) { this.def -= dt; d3.copy(p.r).multiplyScalar(this.off > 0 ? 1 : -1).addScaledVector(p.f, .3).addScaledVector(Y, Math.sin(this.t * 1.7) * .35).normalize(); G.steer(p, d3, 1.3); p.ab = p.speed < T.vCorner * 1.05; return; }
      if (Math.random() < dt * (.3 + this.skill)) for (const e of G.planes) if (e.alive && !e.mayday && e.side === p.foe && !e.T.big) { b.copy(e.pos).sub(p.pos); const l = b.length(); if (l < 1100 && b.dot(p.f) / l < -.75 && b.dot(e.f) / l < -.93) { this.def = R(2, 4.5); this.off = R(-1, 1); break; } }
      if (this.ext > 0) { this.ext -= dt; d3.copy(p.f).addScaledVector(Y, .12).addScaledVector(p.r, this.off * .3).normalize(); G.steer(p, d3); p.ab = true; return; }
      if (d < (t.T.big ? 330 : 150) || (t.T.big && d < 520 && behind < .2)) { this.ext = R(2, 4); this.off = R(-1, 1); return; }
      /* choose a missile for the range */
      const L = G.level, man = t.player || t.human, inbound = man ? G.missiles.filter(m => m.target === t).length : 0; let wi = p.wpn.findIndex(w => w.W.kind === 'radar' && w.n > 0 && d > 2300 && d < 8200 && (!man || L.radar)); if (wi < 0) wi = p.wpn.findIndex(w => w.W.kind === 'ir' && w.n > 0); if (wi >= 0 && wi !== p.wi) { p.wi = wi; p.resetSeek(); }
      if (wi >= 0 && this.mcd < 0 && p.seek.state === 3 && p.seek.target === t && inbound < L.maxIn && p.launch()) this.mcd = (man ? R(9, 17) / L.fire : R(8, 15));
      /* pursuit */
      G.lead(p, t, aim); const e = (1 - this.skill) * (man ? L.miss : 1) * 9; aim.addScaledVector(this.jink, e);
      if (d > 2400) aim.copy(t.pos).addScaledVector(t.vel, Math.min(9, d / Math.max(150, p.speed + close * .2) * .55)); else if (behind < .25 && !t.T.big && d < 1500) aim.copy(t.pos).addScaledVector(t.f, -260);
      aim.y = Math.max(aim.y, gh + 130); d3.copy(aim).sub(p.pos).normalize(); const an = G.steer(p, d3, d < 1200 ? 1.35 : 1);
      const vw = Math.max(T.vStall * 1.8, d < 1400 && behind > .6 ? t.speed + U.clamp((d - 420) * .14, -45, 120) : T.vMil * 1.15); p.ab = p.speed < vw - 25 && (d > 900 || p.speed < T.vCorner); if (p.speed > vw + 15 && d < 1400 && off < .6) { p.thr = .25; c.brake = p.speed > vw + 45 ? 1 : 0; }
      /* guns: short bursts */
      if (this.rest > 0) this.rest -= dt; else if (T.gun && p.ammo > 0 && an < .032 + (t.T.big ? .03 : 0) + 9 / d && d < (t.T.big ? 1000 : 820)) { p.trigger = true; this.gun += dt; if (this.gun > .45 + this.skill * .5) { this.gun = 0; this.rest = (man ? R(.8, 2.1) / L.fire : R(.7, 1.6)); } }
    }
    next() {                                                 // another target; a B-52 turns too wide to take one that is beside it or behind
      if (!G.pickObjective) return null; const p = this.p, vip = G.mode === 'battaglia' && p.type === G.vip(); if (vip || p.type !== 'b52') return G.pickObjective(p.foe, p.T.broad ? .75 : .5, vip);      // in the war there is one objective: it comes round for it
      for (let i = 0; i < 12; i++) { const o = G.pickObjective(p.foe); if (!o) return null; const dx = o.x - p.pos.x, dz = o.z - p.pos.z, d = Math.hypot(dx, dz); if (d > 5000 && Math.abs(U.wrap(Math.atan2(dx, -dz) - p.heading)) < Math.min(1.2, d / 40000)) return o; }
      return null;
    }
    /* the AC-130: circles its objective and shoots at whatever is still standing around it, with the howitzer and the Bofors */
    gunship(dt) {
      const p = this.p, c = p.ctrl; c.brake = 0; let o = this.obj; if ((!o || o.dead || this.dry > 6) && (this.nx = (this.nx || 0) - dt) < 0) { this.nx = 2; this.dry = 0; o = this.obj = this.next(); this.mk = null; }
      const alt = Math.max(this.alt, G.ahead(p, 14) + 700); if (!o) { p.thr = .7; G.orbit(p, p.pos.x + p.r.x * -2400, p.pos.z + p.r.z * -2400, 2400, alt, .5); return; }
      const d = Math.hypot(o.x - p.pos.x, o.z - p.pos.z); p.thr = d < 4500 ? .72 : 1; G.orbit(p, o.x, o.z, 2300, alt); if (d > 7500 && p.speed < 255) p.speed += 13 * dt;      // on the long way there it is let go faster than it could, or the war would wait for it
      if (d > 4600) return;
      if (!this.mk || !this.mk.alive || (this.mt -= dt) < 0) { this.mk = null; if ((this.cc = (this.cc || 0) - dt) < 0) { this.cc = .4; const l = []; W.near(o.x, o.z, 800, s => { if (s.alive && s.side === p.foe && !s.of && s.kind !== 'pier') l.push(s); }); const s = l.length && U.pick(l); if (s && G.inArc(p, G.markOf(s).pos)) { this.mk = s; this.mt = R(4, 8); } this.dry = l.length ? 0 : (this.dry || 0) + .4; } }
      this.g1 = (this.g1 || 0) - dt; this.g2 = (this.g2 || 0) - dt; if (!this.mk) return; const to = G.markOf(this.mk).pos, e = G.level.aiErr / 22;
      if (this.g1 < 0) { this.g1 = 2.4; G.fireShell(p, 'm102', to, e); } if (this.g2 < 0) { this.g2 = (this.nb = (this.nb || 0) + 1) % 5 ? .45 : 1.6; G.fireShell(p, 'l60', to, e); }
    }
    bomb(dt) {
      const p = this.p, T = p.T, c = p.ctrl; c.brake = 0; p.thr = 1; p.ab = !T.big && p.speed < T.vMil * .9;
      /* a B-2 whose side has an SR-71 lighting up a target goes there and lets its laser-guided bombs follow that light */
      if (T.laser && (this.lz = (this.lz || 0) - dt) < 0) { this.lz = .5; const w = p.wpn.find(q => q.W.laser), z = w && w.n > 0 && !(this.coast > 0) && G.spots(p.side, p)[0]; if (z && z.pos.distanceTo(p.pos) < 32000 && (z.pos.x - p.pos.x) * p.f.x + (z.pos.z - p.pos.z) * p.f.z > 0) { if (!this.obj || this.obj.z0 !== z) { this.obj = { z0: z, x: z.pos.x, y: z.pos.y, z: z.pos.z, get dead() { return !z.alive || !G.spots(p.side).includes(z); } }; this.phase = 'in'; } if (G.glint(p.side, p.pos, p.f, .6, p, w.W.max)) { this.lz = 7; w.n--; G.fireMissile(p, 'gbu27', z); if (G.player && G.player.glock === z) G.say(TX('B-2: LGB released on your laser', 'B-2: LGB sganciata sul tuo laser'), 'radio', 3); } } }
      const o = this.obj, low = this.alt < 700, need = G.ahead(p, T.big ? 16 : 8) + (low ? 110 : 420), alt = Math.max(low ? need : this.alt, need);
      if (this.coast > 0) { this.coast -= dt; p.wi = 0; p.bayAI = true; p.dropping = this.coast < 28.8 && p.wpn[0].n > 0; G.level2d(p, p.heading, alt, .2); if (this.coast <= 0 || (p.wpn[0].n <= 0 && this.coast < 12)) { this.coast = 0; if (G.mode === 'battaglia' && p.type === G.vip() && p.wpn[0].n > 0 && o && !o.dead) this.round = true; else this.phase = 'out'; } return; }      // the atomic bomb is on its way down: straight on, all the Mk 82s follow it out
      if (this.phase === 'in' && (!o || o.dead) && !p.dropping) { this.obj = this.next(); if (!this.obj) this.phase = 'out'; }
      if (this.phase === 'in' && o) {
        const dx = o.x - p.pos.x, dz = o.z - p.pos.z, d = Math.hypot(dx, dz), side = this.off * G.level.aiErr; if (this.round && d > 9000) this.round = false; if (this.round) { p.dropping = false; G.level2d(p, Math.atan2(-dx, dz), alt, .5); return; } G.level2d(p, Math.atan2(dx - dz / d * side, -(dz + dx / d * side)), alt, T.big ? .5 : .9);
        p.bayAI = !!T.bay && (d < 6500 || p.dropping);
        if (d < 11000 && (this.cc = (this.cc || 0) - dt) < 0) {
          this.cc = .25; const nk = p.type === 'b52' ? p.wpn.findIndex(q => q.k === 'nuke' && q.n > 0) : -1;
          if (nk >= 0) {                                   // a B-52 lets its one atomic bomb go first, then comes round for a run with everything else
            p.wi = nk; const h = G.ccip(p, 'nuke', this.hit = this.hit || { pos: new V3() }), run = Math.hypot(h.pos.x - p.pos.x, h.pos.z - p.pos.z), al = dx * p.f.x + dz * p.f.z;
            if (al - run < 60 && al - run > -700 && Math.abs(dx * p.f.z - dz * p.f.x) < 1500) { if (p.launch()) { this.coast = 30; const q = G.player; if (q && q.alive && q.pos.distanceTo(p.pos) < 14000) G.say(TX('A B-52 has released a NUKE: get clear!', 'Un B-52 ha sganciato una NUKE: allontanati!'), 'danger', 5); } } else if (al < -200) { if (G.mode === 'battaglia') this.round = true; else this.obj = null; } return;
          }
          const w = p.wpn[0]; p.wi = 0; if (w.n > 0 && w.W.kind === 'bomb') { const h = G.ccip(p, w.k, this.hit = this.hit || { pos: new V3() }), run = Math.hypot(h.pos.x - p.pos.x, h.pos.z - p.pos.z), stick = w.n / w.W.rate * p.speed, al = (dx * p.f.x + dz * p.f.z); if (!p.dropping && al - run < stick * .5 && al - run > -stick && d > 50 && Math.abs(U.wrap(Math.atan2(dx, -dz) - p.heading)) < .35) p.dropping = true; else if (al < -200) { if (G.mode === 'battaglia' && p.type === G.vip()) this.round = true; else this.phase = 'out'; p.dropping = false; } }
          if (w.n <= 0) { this.phase = 'out'; p.dropping = false; }
        }
      } else {                                              // bombs gone: turn west, over the mountains and out of the picture
        p.dropping = p.bayAI = false; if (this.wz === undefined) this.wz = p.pos.z + Math.sign(this.home.z - p.pos.z) * 5000; G.level2d(p, Math.atan2(-26000 - p.pos.x, p.pos.z - this.wz), alt, T.big ? .5 : .9); if (Math.abs(p.pos.x) > 18500 || W.out(0, p.pos.z, -2500)) p.gone = true;
      }
    }
  };
}
