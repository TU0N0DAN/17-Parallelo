/* Online play. One phone keeps the server: its game runs the war (the computer's aircraft, the batteries, what is standing and
   what is not); the others fly their own aircraft and send it along. Everybody decides what he hits himself, and whoever owns the thing that
   was hit works out the damage. The phones talk to each other directly (lib/trystero.min.js, loaded only when it is needed); the
   list of servers is a room everyone who opens it is in */
{
  const N = G.net, U = G.U, W = G.W, fx = G.fx, ui = G.ui, V3 = THREE.Vector3, Q = THREE.Quaternion, R = U.rand, $ = id => document.getElementById(id), body = document.body, esc = ui.esc, FWD = new V3(0, 0, -1), a = new V3(), dq = new Q();
  const MAX = 4, RATE = 1 / 15, SITE = 'https://tu0n0dan.github.io/17-Parallelo/', APP = 'tu0n0dan.github.io/17-parallelo', now = () => performance.now() / 1000;
  /* the same version on both sides, or the two games would not mean the same things */
  const VER = (() => { let h = 2; for (const c of JSON.stringify([Object.keys(G.TYPES), Object.keys(G.WPN), G.YEARS])) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return 'a' + h.toString(36); })();
  /* on: a game with others is being played. host, client: which of the two we are. me: 0 the host, 1 to 3 the others */
  Object.assign(N, { on: false, host: false, client: false, joined: null, me: 0 });
  let link = null, seq = 0, base = 0, sendT = 0, off = 0, best = 1e9, pingT = 0, pings = 0, rx = 0, quiet = 0, hit = null, raw = false, ids = new Map(), q = [], hurtS = new Map(), peers = new Map(), crew = new Map(), srv = null, known = new Set();
  const clock = () => now() + off, r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100, r4 = v => Math.round(v * 1e4) / 1e4, num = (v, m = 1e6) => Number.isFinite(v) ? U.clamp(v, -m, m) : 0;
  let who = ''; const nick = () => who || (who = String(U.load('nick', '') || '').slice(0, 14) || 'Pilota ' + (10 + Math.random() * 90 | 0)), call = t => { who = t.slice(0, 14); U.save('nick', who); };

  /* ---------- names for things that both sides know ---------- */
  const nid = p => { if (!p.nid) { p.nid = base + p.id; ids.set(p.nid, p); if (ids.size > 400) for (const [k, v] of ids) { if (!v.alive) ids.delete(k); if (ids.size < 300) break; } } return p.nid; };
  const ref = o => !o ? 0 : o.T ? nid(o) : [o.side === 'us' ? 'us' : 'vp', String(o.name || 'Contraerea').slice(0, 30)], deref = r => !r ? null : Array.isArray(r) ? { side: r[0], name: r[1], alive: true, seek: {} } : ids.get(r) || null;
  const ours = o => o.T ? !o.mirror : N.host, sIdx = s => { if (s.i === undefined) G.structs.forEach((t, i) => { t.i = i; }); return s.i; };
  /* what has happened since the last parcel. The host keeps one list for each guest, without what came from that guest */
  const emit = (e, from) => { if (N.client) q.push(e); else for (const c of crew.values()) if (c.live && c.i !== from) c.q.push(e); }, to = (i, e) => { if (N.client) q.push(e); else for (const c of crew.values()) if (c.live && c.i === i) c.q.push(e); };

  /* ---------- called by the game ---------- */
  /* true: not ours to work out */
  N.hurt = (v, d, by, how) => {
    if (hit === v) return false; if (!by) return !!v.mirror; if (!ours(by)) return true; if (!v.mirror) return false;
    if (by.player) G.hitMark = Math.max(G.hitMark, .16); to(v.own, ['h', v.nid, r2(d), ref(by), how]); return true;
  };
  N.struct = (s, d, src) => { if (raw) return false; if (N.host) return !!src && !ours(src); if (src && ours(src)) { const k = ref(src), i = sIdx(s); if (!hurtS.has(k)) hurtS.set(k, new Map()); const m = hurtS.get(k); m.set(i, (m.get(i) || 0) + d); } return true; };
  N.razed = (s, src, soft) => { if (N.host) emit(['x', sIdx(s), src ? ref(src) : 0, soft ? 1 : 0]); };
  N.wait = () => N.client && !raw;             // a guest waits for the host to say what falls and who has won
  N.died = (v, by, how, crit) => { if (!v.mirror) { const h = v.lastHit; emit(['k', nid(v), ref(by || (h && v.age - h.t < 25 ? h.by : null)), how || '', crit ? 1 : 0]); } };
  N.flared = p => { if (!p.mirror) emit(['a', nid(p)]); };
  N.fired = m => { if (m.ghost || !ours(m.owner)) return; m.mid = base + ++seq; const t = m.target; emit(['f', m.mid, m.k, ref(m.owner), t && t.T ? nid(t) : 0, m.sam ? 1 : 0, r1(m.pos.x), r1(m.pos.y), r1(m.pos.z), r4(m.dir.x), r4(m.dir.y), r4(m.dir.z), r1(m.speed), r2(m.t)]); };
  N.ended = (m, how) => { if (m.mid && !m.ghost) emit(['z', m.mid, r1(m.pos.x), r1(m.pos.y), r1(m.pos.z), how || 'b']); };
  N.dropped = o => { if (o.owner && !o.owner.mirror) emit(['b', o.k, nid(o.owner), r1(o.pos.x), r1(o.pos.y), r1(o.pos.z), r1(o.vel.x), r1(o.vel.y), r1(o.vel.z), o.rocket ? [r4(o.dir.x), r4(o.dir.y), r4(o.dir.z), o.line ? 1 : 0] : 0]); };
  N.man = P => { if (P.remote) return; P.pid = base + ++seq; emit(manE(P)); }; const manE = P => ['p', P.pid, P.side, r1(P.pos.x), r1(P.pos.y), r1(P.pos.z), r1(P.vel.x), r1(P.vel.y), r1(P.vel.z), P.player ? 1 : 0, P.ph];
  N.boarded = (P, h) => { if (P.pid) emit(['r', P.pid, nid(h)]); }; N.released = P => { if (P.pid) emit(['l', P.pid]); };
  N.finished = win => { if (N.host) emit(['o', win]); }; N.renewed = () => { if (N.host) emit(['n']); };

  /* ---------- somebody else's aircraft: carried on along its path between one parcel and the next ---------- */
  const fly = function (dt) {
    const s = this.net, T = this.T; this.age += dt; this.safe = s.b & 256 ? 1 : 0; this.prev.copy(this.pos); const t = U.clamp(clock() - s.t, 0, .7), k = Math.exp(-7 * dt); s.e.multiplyScalar(k);
    this.pos.copy(s.p).addScaledVector(s.v, t).addScaledVector(s.a, t * t / 2).add(s.e); this.vel.copy(s.v).addScaledVector(s.a, t); this.speed = this.vel.length();
    const g = W.ground(this.pos.x, this.pos.z); if (this.ground) this.pos.y = Math.max(this.pos.y, g + T.gear * .9);
    this.q.slerp(dq.set(s.w.x * t / 2, s.w.y * t / 2, s.w.z * t / 2, 1).normalize().premultiply(s.q), 1 - Math.exp(-16 * dt)); this.basis(); if (this.speed > 4) this.dir.copy(this.vel).divideScalar(this.speed); else this.dir.copy(this.f); this.w.copy(s.w); this.gload = this.u.y + this.w.x * this.speed / 9.81; if (T.heli) this.att.h = this.heading;
    this.brk = U.damp(this.brk, s.b & 2048 ? 1 : 0, 5, dt); this.gearK = U.clamp(this.gearK + U.clamp(s.gk - this.gearK, -dt, dt), 0, 1); this.bay = U.clamp(this.bay + U.clamp(s.bay - this.bay, -dt, dt), 0, 1); if (this.mayday) this.mdT += dt;
    this.trigger = !!(s.b & 4); this.ammo = 999; this.dropping = false; this.dropMin = 0; if (!T.heli) this.sonic(dt); this.arms(dt); this.look(dt);
  };
  /* on, off: what is packed into one number */
  const pack = p => {
    const s = p.seek, sk = s && s.kind === 'radar' && s.state >= 2 && s.target && s.target.T ? nid(s.target) : 0, w = p.w;
    return [nid(p), p.type, (p.ab ? 1 : 0) | (p.ground ? 2 : 0) | (p.firing ? 4 : 0) | (p.mayday ? 8 : 0) | (p.radar ? 16 : 0) | (p.gearDn ? 32 : 0) | (p.eng ? 64 : 0) | (p.player || p.human ? 128 : 0) | (p.safe > 0 ? 256 : 0) | (p.flown ? 512 : 0) | (p.livery ? 1024 : 0) | (p.brk > .5 ? 2048 : 0),
      r1(p.pos.x), r1(p.pos.y), r1(p.pos.z), r4(p.q.x), r4(p.q.y), r4(p.q.z), r4(p.q.w), r1(p.vel.x), r1(p.vel.y), r1(p.vel.z), r2(w.x), r2(w.y), r2(w.z), r2(p.thr), r2(p.rpm), Math.round(p.hp), r2(p.gearK), r2(p.bay), Math.max(0, p.wi), p.wpn.map(o => o.n), sk, p.aimDir ? [r4(p.aimDir.x), r4(p.aimDir.y), r4(p.aimDir.z)] : 0, p.player ? nick() : p.nick || 0, p.ai ? p.ai.role || 0 : 0, p.fit || 0, (z => z ? [r1(z.pos.x), r1(z.pos.y), r1(z.pos.z)] : 0)(G.spotOf(p))];
  };
  const take = (l, t, own) => {
    const id = l[0], T = Object.prototype.hasOwnProperty.call(G.TYPES, l[1]) && G.TYPES[l[1]]; if (!T || typeof id !== 'number') return; let p = ids.get(id), fresh = false; if (p && (!p.mirror || !p.alive)) return; const b = l[2] | 0;
    if (!p) {
      p = new G.Plane(l[1], { navy: !!(b & 1024) && T.navy !== 2, fit: l[27] || undefined, name: T.name }); p.mirror = true; p.nid = id; ids.set(id, p); p.update = fly; p.human = !!(b & 128); p.own = own; p.ai = { role: p.human ? 'umano' : String(l[26] || ''), update() { /* flown elsewhere */ } }; if (typeof l[25] === 'string') p.nick = l[25].slice(0, 14);
      p.net = { t: 0, p: new V3(), v: new V3(), a: new V3(), w: new V3(), q: new Q(), e: new V3(), b, gk: 0, bay: 0 }; p.gearK = num(l[19]); p.bay = num(l[20]); fresh = true;
      if (p.human) { if (N.host && p.type === G.vip()) for (const e of G.planes) if (e.type === p.type && !e.mirror && e.ai && e.ai.role !== 'drone') e.gone = true; if (!known.has(p.nick)) { known.add(p.nick); G.say(p.nick + ' vola con ' + (p.side === 'us' ? 'USAF' : W.iraq ? 'l’Iraq' : 'VPAF'), 'radio', 3.5); } }
    }
    const s = p.net, dtS = t - s.t; if (dtS <= 0) return; const v0 = a.copy(s.v).clone(); s.v.set(num(l[10], 3e3), num(l[11], 3e3), num(l[12], 3e3)); if (fresh || dtS > 1) s.a.set(0, 0, 0); else s.a.copy(s.v).sub(v0).divideScalar(dtS).clampLength(0, 90); s.t = t; s.p.set(num(l[3]), num(l[4]), num(l[5])); s.q.set(num(l[6]), num(l[7]), num(l[8]), num(l[9])); if (s.q.lengthSq() < .5) s.q.set(0, 0, 0, 1); s.q.normalize(); s.w.set(num(l[13], 9), num(l[14], 9), num(l[15], 9)); s.b = b;
    const g = U.clamp(clock() - t, 0, .7); a.copy(s.p).addScaledVector(s.v, g).addScaledVector(s.a, g * g / 2); if (fresh) { p.pos.copy(a); p.prev.copy(a); p.q.copy(s.q); p.att = { h: 0, p: 0, r: 0, y: 0 }; p.basis(); p.vel.copy(s.v); p.speed = s.v.length(); p.sync(); } else { s.e.copy(p.pos).sub(a); if (s.e.lengthSq() > 9e4) s.e.set(0, 0, 0); }
    p.ab = !!(b & 1); p.ground = !!(b & 2); p.mayday = !!(b & 8); p.radar = !!(b & 16); p.gearDn = !!(b & 32); p.eng = !!(b & 64); p.flown = !!(b & 512); p.thr = num(l[16], 1); p.rpm = num(l[17], 1); p.hp = Math.max(1, num(l[18])); s.gk = num(l[19], 1); s.bay = num(l[20], 1);
    p.wi = Math.max(0, Math.min(p.wpn.length - 1, l[21] | 0)); if (Array.isArray(l[22])) p.wpn.forEach((w, i) => { w.n = U.clamp(l[22][i] | 0, 0, w.max); }); const st = l[23] ? ids.get(l[23]) || null : null; p.seek.kind = st ? 'radar' : null; p.seek.state = st ? 3 : 0; p.seek.target = st; p.lock = st;
    if (Array.isArray(l[28])) { const z = p.lzAt || (p.lzAt = { pos: new V3(), vel: new V3(), alive: true }); z.pos.set(num(l[28][0]), num(l[28][1]), num(l[28][2])); } else if (p.lzAt) { p.lzAt.alive = false; p.lzAt = null; }      // where its laser is pointing
    p.aimDir = Array.isArray(l[24]) ? (p.aimDir || new V3()).set(num(l[24][0], 1), num(l[24][1], 1), num(l[24][2], 1)) : null;
  };
  const vanish = p => { p.gone = true; ids.delete(p.nid); };

  /* ---------- somebody else's missiles ---------- */
  N.missile = (m, i, dt) => {
    m.t += dt; m.idle += dt; m.prev.copy(m.pos); m.e.multiplyScalar(Math.exp(-7 * dt)); m.at.addScaledVector(m.dir, m.speed * dt); m.pos.copy(m.at).add(m.e); if (m.idle > 3) { drop(m, i); return; }
    const g = m.target; if (g && g.alive && !m.fooled) { const d = g.pos.distanceTo(m.pos); g.threat = g.threat ? Math.min(g.threat, d) : d; }
    m.obj.position.copy(m.pos); m.obj.quaternion.setFromUnitVectors(FWD, m.dir); a.copy(m.pos).addScaledVector(m.dir, m.sam && !m.small ? -4.5 : -2); const on = !m.W.tv && m.t >= 0; if (on && m.t < (m.sam ? 5 : 2.6)) fx.spot(a.x, a.y, a.z, m.sam && !m.small ? 13 : 6.5, 0xffc27a, 1); m.trail.push(a.x, a.y, a.z, dt, on && m.t < (m.sam ? 7 : 4.5));
  };
  const drop = (m, i = G.missiles.indexOf(m)) => { G.scene.remove(m.obj); m.trail.end(); if (i >= 0) G.missiles.splice(i, 1); };

  /* ---------- what arrives. i: who says so ---------- */
  const EV = {
    h: (e, i) => { const v = ids.get(e[1]); if (!v) return; if (v.mirror) { if (N.host) to(v.own, e); return; } if (!v.alive) return; hit = v; try { v.hurt(num(e[2], 2e6), deref(e[3]), e[4]); } finally { hit = null; } },
    d: e => { if (!N.host) return; raw = true; try { for (const [i, d] of e[1]) { const s = G.structs[i]; if (s) W.hurt(s, Math.max(0, num(d)), deref(e[2])); } } finally { raw = false; } },
    x: e => { if (!N.client) return; const s = G.structs[e[1]]; if (!s) return; raw = true; try { W.kill(s, deref(e[2]), e[3] ? 'soft' : false); } finally { raw = false; } },
    k: (e, i) => { const v = ids.get(e[1]); if (v && v.mirror && v.alive && (N.client || v.own === i)) { v.safe = 0; v.die(deref(e[2]), e[3] || undefined, !!e[4]); emitOn(e, i); } },
    a: (e, i) => { const v = ids.get(e[1]); if (v && v.mirror && v.alive) { v.flares = 9; v.flCd = 0; v.flare(); emitOn(e, i); } },
    f: (e, i) => {
      const [, mid, k, own, tg, sam, x, y, z, dx, dy, dz, sp, t] = e, K = Object.prototype.hasOwnProperty.call(G.WPN, k) && G.WPN[k]; if (!K || G.missiles.length > 90) return; const o = deref(own), g = tg ? ids.get(tg) || null : null; if (!o) return;
      const m = { ghost: true, from: i, mid, k, W: K, owner: o, side: o.side, target: g, t: num(t), idle: 0, pos: new V3(num(x), num(y), num(z)), prev: new V3(), at: new V3(num(x), num(y), num(z)), e: new V3(), dir: new V3(num(dx, 1), num(dy, 1), num(dz, 1)), speed: num(sp, 3e3), lost: 0, fooled: false, sam: !!sam, small: k === 'strela' || k === 'chap' }, big = m.sam && !m.small; if (m.dir.lengthSq() < .5) m.dir.set(0, 1, 0);
      m.prev.copy(m.pos); m.obj = new THREE.Mesh(G.store(k), W.matGloss()); m.obj.scale.setScalar(big ? 1 : 1.35); G.scene.add(m.obj); m.trail = fx.trail({ w0: big ? 2.4 : 1.1, w1: big ? 11 : 5.5, life: m.sam ? 5 : 3.6, col: 0xf2efe8, a: .75, gap: .07 }); G.missiles.push(m);
      if (m.sam) { G.launches.push({ x: m.pos.x, z: m.pos.z, side: m.side, t: 0, m }); for (let n = 0; n < (m.small ? 4 : 9); n++) fx.puff(m.pos.x + R(-3, 3), m.pos.y - 3, m.pos.z + R(-3, 3), R(-16, 16), R(1, 7), R(-16, 16), 3, R(9, 16), R(1.2, 2.4), 0xcfc4ae, 0xe2dccd, { drag: 1.6 }); } if (m.pos.distanceTo(G.camPos) < 1500) G.audio.launch(true);
      if (g && g.player) G.say(sam ? 'Lancio di ' + K.short + (K.kind === 'radar' ? '! Rompi e scendi sotto 100 m' : '! Rompi e lancia i flare') : K.kind === 'radar' ? 'Missile radar in arrivo: scendi sotto 100 m' : 'Missile in arrivo!', 'danger'); emitOn(e, i);
    },
    z: (e, i) => { const m = G.missiles.find(o => o.ghost && o.mid === e[1]); if (m) { const x = num(e[2]), y = num(e[3]), z = num(e[4]); if (e[5] === 'g') fx.boom(x, y, z, .7, 'bomb'); else if (e[5] === 't') fx.boom(x, y, z, .4, 'flak'); else if (m.W.col) fx.tower(x, y, z, m.W.col, m.owner); else if (m.W.kind === 'agm') fx.boom(x, y, z, m.W.boom || .85, 'bomb'); else fx.boom(x, y, z, m.sam && !m.small ? 1.5 : .9, 'mis'); drop(m); } emitOn(e, i); },
    b: (e, i) => {
      const [, k, own, x, y, z, vx, vy, vz, r] = e, K = Object.prototype.hasOwnProperty.call(G.WPN, k) && G.WPN[k], p = ids.get(own); if (!K || !p || G.bombs.length > 600) return; const o = { k, W: K, owner: p, t: 0, pos: new V3(num(x), num(y), num(z)), vel: new V3(num(vx, 3e3), num(vy, 3e3), num(vz, 3e3)), ghost: true };
      if (r) { o.rocket = true; o.dir = new V3(num(r[0], 1), num(r[1], 1), num(r[2], 1)); o.line = !!r[3]; if (K.kind === 'shell') { o.shell = true; G.shellFlash(o); } else { o.trail = fx.trail({ w0: .4, w1: 2.8, life: 1.5, col: 0xe9e5da, a: .62, gap: .04 }); if (o.pos.distanceTo(G.camPos) < 1200) G.audio.rocket(true); } } G.bombs.push(o); emitOn(e, i);
    },
    p: (e, i) => { const P = G.addPilot(e[2] === 'us' ? 'us' : 'vp', new V3(num(e[3]), num(e[4]), num(e[5])), new V3(num(e[6], 900), num(e[7], 900) + (e[10] === 'seat' ? 30 : 0), num(e[8], 900))); if (P) { P.pid = e[1]; if (e[9]) P.taken = { p: { alive: true }, st: 'go' }; } emitOn(e, i); },
    r: (e, i) => { const l = G.pilots, n = l.findIndex(P => P.pid === e[1]); if (n >= 0) { const P = l[n], h = ids.get(e[2]); if (P.player) { P.saved = true; P.ph = 'bordo'; P.h = h || null; P.o.visible = false; G.onSaved(P, 'soccorso'); } else { if (P.mine) G.say('Il tuo pilota è stato recuperato', 'info'); G.dropPilot(n); } } emitOn(e, i); },
    l: (e, i) => { const P = G.pilots.find(o => o.pid === e[1]); if (P && P.remote) P.taken = null; emitOn(e, i); },
    o: e => { if (N.client) { raw = true; try { G.finish(e[1] === 'us' ? 'us' : 'vp'); } finally { raw = false; } } },
    n: () => { if (N.client) { raw = true; try { G.renew(); } finally { raw = false; } } },
    u: e => { G.say(String(e[1]).slice(0, 14) + ' è uscito dalla partita', 'info', 3); }
  }, emitOn = (e, i) => { if (N.host) emit(e, i); };
  const parcel = (m, i) => {
    if (!N.on || !Array.isArray(m.p) || !Array.isArray(m.e)) return; const t = num(m.t, 1e9); rx = now(); quiet = 0;
    /* first the aircraft nobody has seen yet, then what they did, then where everybody is */
    for (const l of m.p) if (Array.isArray(l) && !ids.has(l[0])) take(l, t, i); for (const e of m.e) if (Array.isArray(e) && EV[e[0]]) try { EV[e[0]](e, i); } catch (x) { console.warn('net', e[0], x); }
    const here = new Set(); for (const l of m.p) if (Array.isArray(l)) { here.add(l[0]); take(l, t, i); } for (const p of G.planes) if (p.mirror && p.alive && p.own === i && !here.has(p.nid)) vanish(p);
    if (Array.isArray(m.m)) for (const l of m.m) { const g = G.missiles.find(o => o.ghost && o.mid === l[0]); if (!g) continue; g.idle = 0; g.at.set(num(l[1]), num(l[2]), num(l[3])); g.dir.set(num(l[4], 1), num(l[5], 1), num(l[6], 1)); if (g.dir.lengthSq() < .5) g.dir.set(0, 1, 0); g.dir.normalize(); g.speed = num(l[7], 3e3); g.target = l[8] ? ids.get(l[8]) || null : null; g.at.addScaledVector(g.dir, g.speed * U.clamp(clock() - t, 0, .5)); g.e.copy(g.pos).sub(g.at); if (g.e.lengthSq() > 4e4) g.e.set(0, 0, 0); }
    if (N.client && Array.isArray(m.w)) { G.lost52 = m.w[0] | 0; if (typeof m.w[1] === 'number') G.time = m.w[1]; }
  };

  /* ---------- what leaves, fifteen times a second ---------- */
  const missiles = i => G.missiles.filter(m => m.mid && (!m.ghost || (N.host && m.from !== i))).map(m => [m.mid, r1(m.pos.x), r1(m.pos.y), r1(m.pos.z), r4(m.dir.x), r4(m.dir.y), r4(m.dir.z), r1(m.speed), m.target && m.target.T && !m.fooled ? nid(m.target) : 0]);
  const planes = i => G.planes.filter(p => p.alive && !p.gone && (N.client ? !p.mirror : p.own !== i)).map(pack);
  const send = (id, m) => link && link.send(m, id);
  N.tick = dt => {
    if (!N.on) return;
    if (N.client) {
      const s = now() - rx; if (s > 25) { N.leave(); ui.toMenu(); say('Collegamento perso', 'Il telefono che teneva la partita non risponde più.'); return; } if (s > 3 && (quiet -= dt) < 0) { quiet = 4; G.say('In attesa del server', 'warn', 3); }
      if ((pingT -= dt) < 0) { pingT = pings++ < 6 ? .7 : 5; send(srv, { k: 'ping', t: now() }); }
    } else for (const [id, c] of crew) if (now() - c.rx > (c.live ? 30 : 240)) lose(id);
    if ((sendT -= dt) > 0) return; sendT = RATE;
    if (N.client) {
      for (const [k, m] of hurtS) q.push(['d', [...m].map(([i, d]) => [i, r1(d)]), k]); hurtS.clear(); if (best > 1e8 || link.busy(srv) > 6) return; const e = q; q = []; send(srv, { k: 's', t: r4(clock()), p: planes(), e, m: missiles() });
    } else for (const [id, c] of crew) if (c.live && link.busy(id) <= 6) { const e = c.q; c.q = []; send(id, { k: 's', t: r4(clock()), p: planes(c.i), e, m: missiles(c.i), w: [G.lost52, r1(G.time)] }); }
  };

  /* ---------- the wire. Trystero introduces the phones to each other through public relays, then they talk directly ---------- */
  const wires = async () => {
    if (window.NETWIRE) return window.NETWIRE();
    const { joinRoom, getRelaySockets } = await import(new URL('lib/trystero.min.js', document.baseURI).href), room = joinRoom(Object.assign({ appId: APP, identity: 'none' }, window.NETCFG), 'cielo'), act = room.makeAction('g'), wait = new Map();
    return {
      start(join, left, got) { act.onMessage((d, c) => got(d, c.peerId)); room.onPeerLeave(({ peerId }) => { wait.delete(peerId); left(peerId); }); room.onPeerJoin(({ peerId }) => join(peerId), { replay: true }); },
      send(m, id) { const n = id || '*'; wait.set(n, (wait.get(n) || 0) + 1); const done = () => wait.set(n, Math.max(0, (wait.get(n) || 1) - 1)); act.send(m, id ? { target: id } : undefined).then(done, done); }, busy: id => wait.get(id) || 0,
      up: () => Object.values(getRelaySockets()).some(s => s && s.readyState === 1), close: () => room.leave()
    };
  };
  let opening = null, shutT = 0; const open = () => { clearTimeout(shutT); return link ? Promise.resolve(link) : opening || (opening = wires().then(l => { link = l; l.start(id => { peers.set(id, null); if (N.host) send(id, ad()); }, id => { peers.delete(id); gone(id); list(); }, (m, id) => { try { read(m, id); } catch (e) { console.warn('net', e); } }); return l; }).finally(() => { opening = null; })); };
  const close = () => { clearTimeout(shutT); shutT = setTimeout(() => { if (!link || N.on || N.joined || sheetOn) return; const l = link; link = null; peers.clear(); Promise.resolve(l.close()).catch(() => { /* already closed */ }); }, 1500); };

  /* ---------- the list, coming in, going out ---------- */
  const ad = () => ({ k: 'ad', v: VER, name: nick(), year: W.year, level: G.levelKey, n: 1 + crew.size, max: MAX }), shout = () => { if (N.host && link) for (const id of peers.keys()) if (!crew.has(id)) send(id, ad()); };
  setInterval(() => { if (N.host) shout(); else if (sheetOn) list(); }, 4000);
  const lose = id => { const c = crew.get(id); if (!c) return; crew.delete(id); for (const p of G.planes) if (p.mirror && p.own === c.i) vanish(p); known.delete(c.name); emit(['u', c.name]); G.say(c.name + ' è uscito dalla partita', 'info', 3); shout(); };
  const gone = id => { if (N.host) lose(id); else if (srv && id === srv) { const fly = N.on; N.leave(); if (fly) ui.toMenu(); else ui.paint(); say('Partita finita', 'Chi teneva il server è uscito.'); } };
  const sites = () => { let h = G.structs.length; for (const s of G.structs) h = (h * 31 + s.kind.length * 7 + s.kind.charCodeAt(0)) % 1e9; return h; };
  const read = (m, id) => {
    if (!m || typeof m !== 'object') return;
    if (m.k === 's') { if (N.host) { const c = crew.get(id); if (c && c.live) { c.rx = now(); parcel(m, c.i); } } else if (N.client && id === srv) parcel(m, 0); }
    else if (m.k === 'ad') { if (!N.host) { peers.set(id, { v: m.v, name: String(m.name || '').slice(0, 14), year: G.YEARS[m.year] ? +m.year : 0, level: G.LEVELS[m.level] ? m.level : 'recluta', n: num(m.n, 9) | 0, max: num(m.max, 9) | 0, t: now() }); list(); } }
    else if (m.k === 'end') { if (id === srv) gone(id); else { peers.set(id, null); list(); } }
    else if (m.k === 'bye') { if (N.host) lose(id); }
    else if (m.k === 'join' && N.host) {
      if (m.v !== VER) return send(id, { k: 'no', t: 'I due telefoni hanno versioni diverse del gioco: chiudetelo e riapritelo con la rete.' }); let i = 1; for (const used = new Set([...crew.values()].map(c => c.i)); used.has(i); i++); if (i >= MAX && !crew.has(id)) return send(id, { k: 'no', t: 'Il server è pieno.' });
      const was = crew.get(id); let name = String(m.name || 'Pilota').slice(0, 14); const names = [nick(), ...[...crew].filter(c => c[0] !== id).map(c => c[1].name)]; for (let n = 2; names.includes(name); n++) name = String(m.name || 'Pilota').slice(0, 12) + ' ' + n;
      if (was) for (const p of G.planes) if (p.mirror && p.own === was.i) vanish(p); if (was) i = was.i; crew.set(id, { i, name, q: [], live: false, rx: now() }); send(id, { k: 'ok', i, name, seed: W.gen.seed, year: W.year, level: G.levelKey }); shout();
    }
    else if (m.k === 'in' && N.host) { const c = crew.get(id); if (!c) return; if (m.s !== sites()) { send(id, { k: 'no', t: 'Le due mappe non coincidono: chiudete e riaprite il gioco con la rete.' }); lose(id); return; } c.rx = now(); c.q = []; c.live = true; G.structs.forEach((s, i) => { s.i = i; }); send(id, { k: 'world', dead: G.structs.filter(s => !s.alive).map(s => s.i), over: G.over || 0, overT: G.overT || 0, men: G.pilots.filter(P => P.pid && P.ph !== 'bordo').map(manE) }); }
    else if (m.k === 'ping' && N.host) send(id, { k: 'pong', t: m.t, h: now() });
    else if (id !== srv) return;
    else if (m.k === 'pong') { const rt = now() - m.t; rx = now(); if (rt < best + .004) { best = rt; off = m.h + rt / 2 - now(); } else best += .002; }
    else if (m.k === 'no') { const fly = N.on; N.leave(); if (fly) ui.toMenu(); else ui.paint(); say('Non puoi entrare', String(m.t).slice(0, 160)); }
    else if (m.k === 'ok') {
      if (!G.YEARS[m.year] || !G.LEVELS[m.level]) return; N.me = U.clamp(m.i | 0, 1, MAX - 1); const s = peers.get(id); N.joined = { name: s ? s.name : 'server', nick: String(m.name).slice(0, 14) }; if (N.joined.nick !== nick()) who = N.joined.nick; const c = ui.cfg; N.kept = Object.assign({}, c);
      sheetOn = false; ui.shut(); ui.theatre(+m.year); c.level = m.level; c.mode = 'battaglia'; G.newMap(num(m.seed) | 0); ui.paint();
    }
    else if (m.k === 'world' && N.on) { rx = now(); raw = true; try { for (const i of m.dead) { const s = G.structs[i]; if (s && s.alive) W.kill(s, null, true); } } finally { raw = false; } for (const e of m.men || []) EV.p(e, 0); if (m.over && !G.over) { EV.o(['o', m.over]); G.overT = num(m.overT, 20); } }
  };

  /* what the game does when it starts: before the first aircraft is on the runway, and once everything is there */
  N.begin = () => { if (N.host || N.joined) { N.on = true; N.client = !N.host; ids = new Map(); q = []; hurtS.clear(); known = new Set(); rx = now(); off = N.host ? 0 : off; best = 1e9; pings = pingT = sendT = 0; base = (1 + Math.random() * 4e8 | 0) * 1e6; } };
  N.begun = () => { if (N.host) { shout(); G.say('Server aperto: gli altri possono entrare mentre voli', 'good', 5); } else if (N.client) send(srv, { k: 'in', s: sites() }); };
  N.leave = () => {
    if (link) { if (N.host) { for (const id of peers.keys()) send(id, { k: 'end' }); } else if (srv) send(srv, { k: 'bye' }); } N.on = N.host = N.client = false; N.me = 0; off = 0; crew.clear(); srv = null; q = []; if (N.joined && N.kept) { const y = N.kept.year; Object.assign(ui.cfg, N.kept); ui.theatre(y); } N.joined = N.kept = null; body.classList.remove('net'); close();
  };
  addEventListener('pagehide', () => { if (N.on || N.joined) { N.leave(); } });
  N.html = () => { const l = [[nick() + ' (tu)', G.side]].concat(G.planes.filter(p => p.mirror && p.human).map(p => [p.nick || 'Pilota', p.side])); return `<p>${N.host ? 'Il server è sul tuo telefono: se esci, la partita finisce per tutti.' : 'Sei nel server di ' + esc(N.joined.name) + '.'} In rete la partita non si ferma: l’aereo continua a volare.</p><ul class="goals">${l.map(([n, s]) => `<li><span>${esc(n)}</span><b>${s === 'us' ? 'USAF' : W.iraq ? 'Iraq' : 'VPAF'}</b></li>`).join('')}</ul>`; };

  /* ---------- the button and its sheet ---------- */
  const here = /(^|\.)github\.io$|^localhost$|^127\.|^g\.test$/.test(location.hostname); let sheetOn = false, since = 0;
  const say = (t, x) => { sheetOn = false; ui.sheet(t, `<p>${esc(x)}</p>`, [['Va bene', () => { ui.shut(); }, 1]]); };
  const list = () => {
    const d = $('net-l'); if (!d || !sheetOn) return; const l = [...peers].filter(([, s]) => s && now() - s.t < 14), wait = now() - since, h = l.map(([id, s]) => { const old = s.v !== VER, full = s.n >= s.max; return `<button type="button" data-net="${esc(id)}" ${old || full ? 'disabled' : ''}><b>${esc(s.name)}</b><span>${s.year ? (G.YEARS[s.year].iraq ? 'Iraq ' : 'Vietnam ') + s.year + ', ' + G.LEVELS[s.level].name : ''}</span><i>${old ? 'versione diversa' : full ? 'pieno' : s.n + ' di ' + s.max}</i></button>`; }).join('') || `<p>${!link && wait < 15 ? 'Mi collego…' : wait < 12 ? 'Cerco i server aperti…' : link && link.up() ? 'Nessun server aperto. Creane uno e fai aprire questa pagina a un altro giocatore.' : 'Non riesco a collegarmi. Controlla la rete e riprova.'}</p>`;
    if (d.dataset.h !== h) { d.dataset.h = h; d.innerHTML = h; }
  };
  const keep = () => { const i = $('net-n'); if (i && i.value.trim()) call(i.value.trim()); };
  const enter = id => { keep(); const s = peers.get(id); if (!s) return; srv = id; send(id, { k: 'join', v: VER, name: nick() }); $('net-l').innerHTML = `<p>Entro nel server di ${esc(s.name)}…</p>`; $('net-l').dataset.h = ''; };
  const lobby = () => {
    if (N.joined) { ui.sheet('Server di ' + N.joined.name, '<p>Scegli schieramento, aereo e partenza, poi premi Decolla. Scenario, anno e livello sono quelli del server.</p>', [['Va bene', () => ui.shut(), 1], ['Esci dal server', () => { ui.shut(); N.leave(); G.newMap(); ui.paint(); }]]); return; }
    if (!here) { ui.sheet('Partite online', `<p>L’app Claude non lascia collegare due telefoni tra loro. Le partite online si giocano sul sito, con lo stesso gioco:</p><p><a href="${SITE}" target="_blank" rel="noopener">${SITE.slice(8)}</a></p>`, [['Chiudi', () => ui.shut(), 1]]); return; }
    sheetOn = true; since = now(); ui.sheet('Partite online', `<div class="opt"><label for="net-n">Il tuo nome</label><input id="net-n" type="text" maxlength="14" autocomplete="off" autocapitalize="words" spellcheck="false" value="${esc(nick())}"></div><div id="net-l"></div><p class="fine">Il server usa lo scenario, l’anno, il livello e l’aereo scelti nel menu, fino a ${MAX} giocatori. I telefoni si collegano direttamente: ognuno può vedere l’indirizzo IP degli altri.</p>`, [['Crea server', () => { keep(); if (!link) { list(); return; } sheetOn = false; ui.shut(); N.host = true; N.me = 0; ui.cfg.mode = 'battaglia'; ui.paint(); ui.go(); }, 1], ['Chiudi', () => { keep(); sheetOn = false; srv = null; ui.shut(); close(); }]]);
    $('sh-b').onclick = e => { const b = e.target.closest('[data-net]'); if (b && !b.disabled) { G.audio.click(); enter(b.dataset.net); } }; $('net-n').onchange = keep; list(); open().then(list, e => { console.warn('net', e); since = -99; list(); });
  };
  { const b = document.createElement('button'); b.type = 'button'; b.id = 'm-net'; b.textContent = 'Online'; $('m-help').before(b); b.onclick = () => { G.audio.unlock(); G.audio.click(); lobby(); }; }
  N.paint = () => { body.classList.toggle('net', !!N.joined); $('m-net').textContent = N.joined ? 'Server' : 'Online'; };
}
