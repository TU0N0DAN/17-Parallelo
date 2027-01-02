/* Online play. One phone keeps the server: its game runs the war (the computer's aircraft, the batteries, what is standing and
   what is not). When it leaves the game the server moves to somebody else (hand, promote, follow), and also when it goes out of sight, because a phone stops a hidden page; a pause moves nothing; with nobody
   playing it is closed. The others fly their own aircraft and send it along. Everybody decides what he hits himself, and whoever owns the thing that
   was hit works out the damage. The list of servers, and the game until the phones have found each other, go through public
   MQTT brokers (plain websockets, which get through a VPN as well); the phones then talk directly if their networks let them (lib/trystero.min.js,
   loaded only when it is needed), and if not the game stays on the broker */
{
  const N = G.net, U = G.U, W = G.W, fx = G.fx, ui = G.ui, V3 = THREE.Vector3, Q = THREE.Quaternion, R = U.rand, $ = id => document.getElementById(id), body = document.body, esc = ui.esc, FWD = new V3(0, 0, -1), a = new V3(), dq = new Q();
  const MAX = 8, RATE = 1 / 15, SITE = 'https://tu0n0dan.github.io/17-Parallelo/', APP = 'tu0n0dan.github.io/17-parallelo', now = () => performance.now() / 1000;
  /* the same version on both sides, or the two games would not mean the same things */
  const VER = (() => { let h = 3; for (const c of JSON.stringify([Object.keys(G.TYPES), Object.keys(G.WPN), G.YEARS, 'battaglie', 11])) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return 'a' + h.toString(36); })();
  /* on: a game with others is being played. host, client: which of the two we are. me: 0 the host, 1 to 7 the others */
  Object.assign(N, { on: false, host: false, client: false, joined: null, me: 0, dormant: false });
  let link = null, seq = 0, base = 0, sendT = 0, off = 0, best = 1e9, pingT = 0, pings = 0, rx = 0, quiet = 0, beat = 0, ticks = 0, hit = null, raw = false, ids = new Map(), q = [], hurtS = new Map(), hurtS0 = new Map(), toldAt = new Map(), peers = new Map(), crew = new Map(), srv = null, known = new Set();
  let ep = 0, roster = [], rKey = '', waitW = false, inT = 0;      // ep: how many times the server has changed hands; roster: who else is in the game, [id, i, name, playing]; waitW: a guest waiting for the new host to let him in
  const clock = () => now() + off, r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100, r4 = v => Math.round(v * 1e4) / 1e4, num = (v, m = 1e6) => Number.isFinite(v) ? U.clamp(v, -m, m) : 0;
  let who = ''; const nick = () => who || (who = String(U.load('nick', '') || '').slice(0, 14) || TX('Pilot ', 'Pilota ') + (10 + Math.random() * 90 | 0)), call = t => { who = t.slice(0, 14); U.save('nick', who); };

  /* ---------- names for things that both sides know ---------- */
  const nid = p => { if (!p.nid) { p.nid = base + p.id; ids.set(p.nid, p); if (ids.size > 400) for (const [k, v] of ids) { if (!v.alive) ids.delete(k); if (ids.size < 300) break; } } return p.nid; };
  const ref = o => !o ? 0 : o.T ? nid(o) : [o.side === 'us' ? 'us' : 'vp', String(o.name || 'AAA').slice(0, 30)], deref = r => !r ? null : Array.isArray(r) ? { side: r[0], name: r[1], alive: true, seek: {} } : ids.get(r) || null;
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
  N.died = (v, by, how, crit) => { if (!v.mirror) { const h = v.lastHit; emit(['k', nid(v), ref(by || v.downed || (h && v.age - h.t < 25 ? h.by : null)), how || '', crit ? 1 : 0, h ? h.how || '' : '']); } };
  N.mayday = (v, by) => { if (!v.mirror) emit(['m', nid(v), ref(by), v.lastHit ? v.lastHit.how || '' : '']); }; N.nick = () => nick(); N.shotDown = m => { if (m.mid) emit(['y', m.mid]); };
  N.flared = p => { if (!p.mirror) emit(['a', nid(p)]); };
  N.chaffed = p => { if (!p.mirror) emit(['c', nid(p), p.cloud.works ? 1 : 0]); };
  N.fired = m => { if (m.ghost || !ours(m.owner)) return; m.mid = base + ++seq; const t = m.target; emit(['f', m.mid, m.k, ref(m.owner), t && t.T ? nid(t) : 0, m.sam ? 1 : 0, r1(m.pos.x), r1(m.pos.y), r1(m.pos.z), r4(m.dir.x), r4(m.dir.y), r4(m.dir.z), r1(m.speed), r2(m.t)]); };
  N.ended = (m, how) => { if (m.mid && !m.ghost) emit(['z', m.mid, r1(m.pos.x), r1(m.pos.y), r1(m.pos.z), how || 'b']); };
  N.dropped = o => { if (o.owner && !o.owner.mirror) emit(['b', o.k, nid(o.owner), r1(o.pos.x), r1(o.pos.y), r1(o.pos.z), r1(o.vel.x), r1(o.vel.y), r1(o.vel.z), o.rocket ? [r4(o.dir.x), r4(o.dir.y), r4(o.dir.z), o.line ? 1 : 0] : 0]); };
  N.man = P => { if (P.remote) return; P.pid = base + ++seq; emit(manE(P)); }; const manE = P => ['p', P.pid, P.side, r1(P.pos.x), r1(P.pos.y), r1(P.pos.z), r1(P.vel.x), r1(P.vel.y), r1(P.vel.z), P.player ? 1 : 0, P.ph];
  N.boarded = (P, h) => { if (P.pid) emit(['r', P.pid, nid(h)]); }; N.saved = P => { if (P.pid) emit(['s', P.pid]); }; N.released = P => { if (P.pid) emit(['l', P.pid]); }; N.splat = P => emit(['g', P.pid, r1(P.pos.x), r1(P.pos.z)]);
  N.finished = win => { if (N.host) emit(['o', win, G.war.pack()]); }; /* a war is over: the players are dealt again between the two sides, half and half */
  const deal = () => { const l = [0, ...[...crew.values()].filter(c => c.live).map(c => c.i)]; for (let i = l.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } const f = Math.random() < .5 ? 1 : 0; return l.length < 2 ? 0 : l.map((i, k) => [i, (k + f) % 2 ? 'vp' : 'us']); }, team = l => { const e = Array.isArray(l) && l.find(q => q[0] === N.me); if (e) setTimeout(() => { if (N.on) ui.team(e[1] === 'us' ? 'us' : 'vp'); }, 0); };
  N.renewed = (rebuild, over) => { if (!N.host) return; const l = over ? deal() : 0; emit(['n', G.war.pack(rebuild), l]); team(l); };

  /* ---------- somebody else's aircraft: carried on along its path between one parcel and the next ---------- */
  const fly = function (dt) {
    const s = this.net, T = this.T; this.age += dt; this.safe = s.b & 256 ? 1 : 0; this.prev.copy(this.pos); const t = U.clamp(clock() - s.t, 0, .7), k = Math.exp(-7 * dt); s.e.multiplyScalar(k);
    this.pos.copy(s.p).addScaledVector(s.v, t).addScaledVector(s.a, t * t / 2).add(s.e); this.vel.copy(s.v).addScaledVector(s.a, t); this.speed = this.vel.length();
    const g = W.ground(this.pos.x, this.pos.z); if (this.ground) this.pos.y = Math.max(this.pos.y, g + T.gear * .9);
    this.q.slerp(dq.set(s.w.x * t / 2, s.w.y * t / 2, s.w.z * t / 2, 1).normalize().premultiply(s.q), 1 - Math.exp(-16 * dt)); this.basis(); if (this.speed > 4) this.dir.copy(this.vel).divideScalar(this.speed); else this.dir.copy(this.f); this.w.copy(s.w); this.gload = this.u.y + this.w.x * this.speed / 9.81; if (T.heli) this.att.h = this.heading;
    this.brk = U.damp(this.brk, s.b & 2048 ? 1 : 0, 5, dt); this.flapK += U.clamp(Math.min(2, s.b >> 19 & 3) * .2 - this.flapK, -dt * .16, dt * .16); this.gearK = U.clamp(this.gearK + U.clamp(s.gk - this.gearK, -dt, dt), 0, 1); this.bay = U.clamp(this.bay + U.clamp(s.bay - this.bay, -dt, dt), 0, 1); if (this.mayday) this.mdT += dt;
    this.trigger = this.gunKey = !!(s.b & 4); this.ammo = 999; this.dropping = false; this.dropMin = 0; if (!T.heli) this.sonic(dt); this.arms(dt); this.look(dt);
  };
  /* on, off: what is packed into one number */
  const pack = p => {
    const s = p.seek, sk = s && s.kind === 'radar' && s.state >= 2 && !p.irst && p.rmode !== 'tws' && s.target && s.target.T ? nid(s.target) : 0, w = p.w;
    return [nid(p), p.type, (p.ab ? 1 : 0) | (p.ground ? 2 : 0) | (p.firing ? 4 : 0) | (p.mayday ? 8 : 0) | (p.radar ? 16 : 0) | (p.gearDn ? 32 : 0) | (p.eng ? 64 : 0) | (p.player || p.human ? 128 : 0) | (p.safe > 0 ? 256 : 0) | (p.flown ? 512 : 0) | (p.livery ? 1024 : 0) | (p.brk > .5 ? 2048 : 0) | (p.cam || 0) << 12 | (p.body.lost || 0) << 16 | (p.flap || 0) << 19 | (p.mdRoll ? 1 : 0) << 21 | (p.dmg.leak ? 1 : 0) << 22 | (p.dmg.out ? 1 : 0) << 23 | (p.dmg.out & 1) << 24 | (p.dmg.fire ? 1 : 0) << 25,
      r1(p.pos.x), r1(p.pos.y), r1(p.pos.z), r4(p.q.x), r4(p.q.y), r4(p.q.z), r4(p.q.w), r1(p.vel.x), r1(p.vel.y), r1(p.vel.z), r2(w.x), r2(w.y), r2(w.z), r2(p.thr), r2(p.rpm), Math.round(p.hp), r2(p.gearK), r2(p.bay), Math.max(0, p.wi), p.wpn.map(o => o.n), sk, p.aimDir ? [r4(p.aimDir.x), r4(p.aimDir.y), r4(p.aimDir.z)] : 0, p.player ? nick() : p.nick || 0, p.ai ? p.ai.role || 0 : 0, p.fit || 0, (z => z ? [r1(z.pos.x), r1(z.pos.y), r1(z.pos.z)] : 0)(G.spotOf(p)), p.mirror ? p.own | 0 : 0];
  };
  const take = (l, t, own) => {
    const id = l[0], T = Object.prototype.hasOwnProperty.call(G.TYPES, l[1]) && G.TYPES[l[1]]; if (!T || typeof id !== 'number') return; let p = ids.get(id), fresh = false; if (p && (!p.mirror || !p.alive)) return; const b = l[2] | 0;
    if (!p) {
      p = new G.Plane(l[1], { navy: !!(b & 1024) && T.navy !== 2, cam: b >> 12 & 15, fit: l[27] || undefined, name: T.name }); p.mirror = true; p.nid = id; ids.set(id, p); p.update = fly; p.human = !!(b & 128); p.own = own; p.ai = { role: p.human ? 'umano' : String(l[26] || ''), update() { /* flown elsewhere */ } }; if (typeof l[25] === 'string') p.nick = l[25].slice(0, 14);
      p.net = { t: 0, p: new V3(), v: new V3(), a: new V3(), w: new V3(), q: new Q(), e: new V3(), b, gk: 0, bay: 0 }; p.gearK = num(l[19]); p.bay = num(l[20]); fresh = true;
      if (p.human) { if (N.host && p.type === G.vip()) for (const e of G.planes) if (e.type === p.type && !e.mirror && e.ai && e.ai.role !== 'drone') e.gone = true; if (!known.has(p.nick)) { known.add(p.nick); G.say(p.nick + TX(' is flying for ', ' vola con ') + G.sideName(p.side), 'radio', 3.5); } }
    }
    p.src = l[29] | 0; const s = p.net, dtS = t - s.t; if (dtS <= 0) return; const v0 = a.copy(s.v).clone(); s.v.set(num(l[10], 3e3), num(l[11], 3e3), num(l[12], 3e3)); if (fresh || dtS > 1) s.a.set(0, 0, 0); else s.a.copy(s.v).sub(v0).divideScalar(dtS).clampLength(0, 90); s.t = t; s.p.set(num(l[3]), num(l[4]), num(l[5])); s.q.set(num(l[6]), num(l[7]), num(l[8]), num(l[9])); if (s.q.lengthSq() < .5) s.q.set(0, 0, 0, 1); s.q.normalize(); s.w.set(num(l[13], 9), num(l[14], 9), num(l[15], 9)); s.b = b;
    const g = U.clamp(clock() - t, 0, .7); a.copy(s.p).addScaledVector(s.v, g).addScaledVector(s.a, g * g / 2); if (fresh) { p.pos.copy(a); p.prev.copy(a); p.q.copy(s.q); p.att = { h: 0, p: 0, r: 0, y: 0 }; p.basis(); p.vel.copy(s.v); p.speed = s.v.length(); p.sync(); } else { s.e.copy(p.pos).sub(a); if (s.e.lengthSq() > 9e4) s.e.set(0, 0, 0); }
    p.ab = !!(b & 1); p.ground = !!(b & 2); p.mayday = !!(b & 8); if (!p.mayday) p.downed = null; { const l = b >> 16 & 7, D = p.dmg, w = l & 1 ? 1 : l & 2 ? -1 : 0; if (D.wing !== w || !D.fin !== !(l & 4)) { const a = w && !D.wing, f = l & 4 && !D.fin; if (!w && D.wing) p.load(); D.wing = w; p.dmg.wing = w; p.dmg.fin = l & 4 ? 1 : 0; if (a) { p.strip(); if (!fresh) G.scrapOf(p, w); } if (f && !fresh) G.scrapOf(p, 0); } } { const D = p.dmg, n = G.FAIL.engs(p.T).length; p.mdRoll = b >> 21 & 1; D.leak = b >> 22 & 1 ? .005 : 0; D.out = !(b >> 23 & 1) ? 0 : b >> 24 & 1 ? 1 : n > 1 ? 2 : 1; D.fire = b >> 25 & 1 ? .002 : 0; if (D.leak) p.fuel = Math.max(p.fuel, .5); } p.radar = !!(b & 16); p.gearDn = !!(b & 32); p.eng = !!(b & 64); p.flown = !!(b & 512); p.thr = num(l[16], 1); p.rpm = num(l[17], 1); p.hp = Math.max(1, num(l[18])); s.gk = num(l[19], 1); s.bay = num(l[20], 1);
    p.wi = Math.max(0, Math.min(p.wpn.length - 1, l[21] | 0)); if (Array.isArray(l[22])) p.wpn.forEach((w, i) => { w.n = U.clamp(l[22][i] | 0, 0, w.max); }); const st = l[23] ? ids.get(l[23]) || null : null; p.seek.kind = st ? 'radar' : null; p.seek.state = st ? 3 : 0; p.seek.target = st; p.lock = st;
    if (Array.isArray(l[28])) { const z = p.lzAt || (p.lzAt = { pos: new V3(), vel: new V3(), alive: true }); z.pos.set(num(l[28][0]), num(l[28][1]), num(l[28][2])); } else if (p.lzAt) { p.lzAt.alive = false; p.lzAt = null; }      // where its laser is pointing
    p.aimDir = Array.isArray(l[24]) ? (p.aimDir || new V3()).set(num(l[24][0], 1), num(l[24][1], 1), num(l[24][2], 1)) : null;
  };
  const vanish = p => { p.gone = true; ids.delete(p.nid); };

  /* ---------- somebody else's missiles ---------- */
  N.missile = (m, i, dt) => {
    m.t += dt; m.idle += dt; m.prev.copy(m.pos); m.e.multiplyScalar(Math.exp(-7 * dt)); m.at.addScaledVector(m.dir, m.speed * dt); if (m.t > 0) m.run = (m.run || 0) + m.speed * dt; m.pos.copy(m.at).add(m.e); if (m.idle > 3) { drop(m, i); return; }
    const g = m.target; if (g && g.alive && !m.fooled) { const d = g.pos.distanceTo(m.pos); g.threat = g.threat ? Math.min(g.threat, d) : d; }
    m.obj.position.copy(m.pos); m.obj.quaternion.setFromUnitVectors(FWD, m.dir); a.copy(m.pos).addScaledVector(m.dir, m.sam && !m.small ? -4.5 : -2); const on = !m.W.tv && !m.W.cruise && m.t >= 0, fly = m.W.hyper ? (m.run = (m.run || 0) + Math.max(0, m.t > 0 ? m.speed * dt : 0)) < m.W.max : m.W.run ? m.run < m.W.run : m.W.cam; if (on && (fly || (!m.W.run && !m.W.hyper && m.t < (m.sam ? 5 : 2.6)))) fx.spot(a.x, a.y, a.z, m.sam && !m.small ? 13 : 6.5, 0xffc27a, 1, G.SENSE.motor); if (m.sam || m.t < (m.W.hyper ? fly ? 1e9 : 0 : m.W.kind === 'agm' ? 6 : 4)) m.trail.push(a.x, a.y, a.z, dt, on);
  };
  const drop = (m, i = G.missiles.indexOf(m)) => { G.scene.remove(m.obj); m.trail.end(); if (i >= 0) G.missiles.splice(i, 1); };

  /* ---------- chat: its key under Pause, beside the map's. What ends with a full stop goes to everybody, the rest only to one's own side (everybody's phone gets it, the other side's does not show it).
     Each message goes away after CHAT ms, so that nothing stays on the picture; the line where one writes closes by itself after as long without a letter, and keeps what was written ---------- */
  const CHAT = 10000, box = document.createElement('div'), form = document.createElement('form'), key4 = document.createElement('button'), pen = document.createElement('input'); let shutC = 0;
  box.id = 'chat'; box.setAttribute('role', 'log'); form.id = 'chat-f'; form.hidden = true; form.autocomplete = 'off'; form.append(pen); Object.assign(pen, { id: 'chat-t', type: 'text', maxLength: 120, autocomplete: 'off', enterKeyHint: 'send', placeholder: TX('To your team. End with . for everyone', 'Alla squadra. Con . alla fine, a tutti') }); pen.setAttribute('aria-label', 'Chat');
  key4.type = 'button'; key4.id = 'b-chat'; key4.setAttribute('aria-label', 'Chat'); key4.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11h-9l-4 4v-4H4zM8 9h8M8 12h5"/></svg>'; $('b-sat').after(key4, box, form);
  const heard = (side, name, t, all) => { if (!t || !all && side !== G.side) return; const p = document.createElement('p'), b = document.createElement('b'); b.className = side === G.side ? 'own' : 'foe'; b.textContent = name; p.append(b, (all ? TX(' (all) ', ' (tutti) ') : ' ') + t); box.append(p); while (box.children.length > 4) box.firstChild.remove(); setTimeout(() => p.remove(), CHAT); };
  const later = () => { clearTimeout(shutC); shutC = setTimeout(() => N.chat(false), CHAT); };
  N.chat = on => { on = !!on && N.on; clearTimeout(shutC); if (form.hidden === !on) return; form.hidden = !on; key4.setAttribute('aria-pressed', on); if (on) { if (!ui.touch) ui.release(); pen.focus(); later(); } else { pen.blur(); scrollTo(0, 0); } };
  form.addEventListener('submit', e => { e.preventDefault(); const t = pen.value.trim().slice(0, 120); if (t && N.on) { const all = /[.。]$/.test(t); heard(G.side, nick(), t, all); emit(['t', G.side, nick(), t, all ? 1 : 0]); } pen.value = ''; N.chat(false); });
  pen.addEventListener('input', later); for (const k of ['keydown', 'keyup']) pen.addEventListener(k, e => { e.stopPropagation(); if (e.key === 'Escape') N.chat(false); }); key4.onclick = () => { G.audio.click(); N.chat(form.hidden); };

  /* ---------- what arrives. i: who says so ---------- */
  const EV = {
    h: (e, i) => { const v = ids.get(e[1]); if (!v) return; if (v.mirror) { if (N.host) to(v.own, e); return; } if (!v.alive) return; hit = v; try { v.hurt(num(e[2], 2e6), deref(e[3]), e[4]); } finally { hit = null; } },
    d: e => { if (!N.host) return; raw = true; try { for (const [i, d] of e[1]) { const s = G.structs[i]; if (s) W.hurt(s, Math.max(0, num(d)), deref(e[2])); } } finally { raw = false; } },
    x: e => { if (!N.client) return; const s = G.structs[e[1]]; if (!s) return; raw = true; try { W.kill(s, deref(e[2]), e[3] ? 'soft' : false); } finally { raw = false; } },
    k: (e, i) => { const v = ids.get(e[1]); if (v && v.mirror && v.alive && (N.client || v.own === i)) { v.safe = 0; if (e[5]) v.lastHit = { by: deref(e[2]), t: v.age, how: String(e[5]).slice(0, 16) }; v.die(deref(e[2]), e[3] || undefined, !!e[4]); emitOn(e, i); } },
    m: (e, i) => { const v = ids.get(e[1]), by = deref(e[2]); if (v && by && v.mirror && v.alive && (N.client || v.own === i)) { v.mayday = true; if (e[3]) v.lastHit = { by, t: v.age, how: String(e[3]).slice(0, 16) }; G.onMayday(v, by); emitOn(e, i); } },
    a: (e, i) => { const v = ids.get(e[1]); if (v && v.mirror && v.alive) { v.flares = 9; v.flCd = 0; v.flare(); emitOn(e, i); } },
    c: (e, i) => { const v = ids.get(e[1]); if (v && v.mirror && v.alive) { v.cloud = null; G.dropChaff(v, !!e[2]); emitOn(e, i); } },
    f: (e, i) => {
      const [, mid, k, own, tg, sam, x, y, z, dx, dy, dz, sp, t] = e, K = Object.prototype.hasOwnProperty.call(G.WPN, k) && G.WPN[k]; if (!K || G.missiles.length > 90) return; const o = deref(own), g = tg ? ids.get(tg) || null : null; if (!o) return;
      const m = { ghost: true, from: i, mid, k, W: K, owner: o, side: o.side, target: g, t: num(t), idle: 0, pos: new V3(num(x), num(y), num(z)), prev: new V3(), at: new V3(num(x), num(y), num(z)), e: new V3(), dir: new V3(num(dx, 1), num(dy, 1), num(dz, 1)), speed: num(sp, 3e3), lost: 0, fooled: false, sam: !!sam, small: k === 'strela' || k === 'chap' }, big = m.sam && !m.small; if (m.dir.lengthSq() < .5) m.dir.set(0, 1, 0);
      m.prev.copy(m.pos); m.obj = new THREE.Mesh(G.store(K.cruise ? 'scalpw' : k), W.matGloss()); m.obj.sense = K.tv ? G.SENSE.bomb : G.SENSE.missile; m.obj.scale.setScalar(big ? 1 : 1.35); G.scene.add(m.obj); m.trail = fx.missileTrail(m.sam, big); G.missiles.push(m);
      if (m.sam) { G.launches.push({ x: m.pos.x, z: m.pos.z, side: m.side, t: 0, m, to: g }); for (let n = 0; n < (m.small ? 4 : 9); n++) fx.puff(m.pos.x + R(-3, 3), m.pos.y - 3, m.pos.z + R(-3, 3), R(-16, 16), R(1, 7), R(-16, 16), 3, R(9, 16), R(1.2, 2.4), 0xcfc4ae, 0xe2dccd, { drag: 1.6 }); } if (m.pos.distanceTo(G.camPos) < 1500) G.audio.missile(m, true);
      emitOn(e, i);
    },
    z: (e, i) => { const m = G.missiles.find(o => o.ghost && o.mid === e[1]); if (m) { const x = num(e[2]), y = num(e[3]), z = num(e[4]); if (e[5] === 'g') fx.boom(x, y, z, .7, 'bomb'); else if (e[5] === 't') fx.boom(x, y, z, .4, 'flak'); else if (m.W.col) fx.tower(x, y, z, m.W.col, m.owner); else if (m.W.kind === 'agm') fx.boom(x, y, z, m.W.boom || .85, 'bomb'); else { fx.boom(x, y, z, m.sam && !m.small ? 1.5 : .9, 'mis'); const w = G.wrecks.find(o => o.hulk && o.alive && Math.hypot(o.pos.x - x, o.pos.y - y, o.pos.z - z) < 90); if (w) G.smash(w); } drop(m); } emitOn(e, i); },
    b: (e, i) => {
      const [, k, own, x, y, z, vx, vy, vz, r] = e, K = Object.prototype.hasOwnProperty.call(G.WPN, k) && G.WPN[k], p = ids.get(own); if (!K || !p || G.bombs.length > 600) return; const o = { k, W: K, owner: p, t: 0, pos: new V3(num(x), num(y), num(z)), vel: new V3(num(vx, 3e3), num(vy, 3e3), num(vz, 3e3)), ghost: true };
      if (r) { o.rocket = true; o.dir = new V3(num(r[0], 1), num(r[1], 1), num(r[2], 1)); o.line = !!r[3]; if (K.kind === 'shell') { o.shell = true; G.shellFlash(o); } else { o.trail = fx.trail({ w0: .5, w1: 3.4, life: 1.8, col: 0x151311, a: .8, gap: .04 }); if (o.pos.distanceTo(G.camPos) < 1200) G.audio.rocket(true, o); } } G.bombs.push(o); emitOn(e, i);
    },
    p: (e, i) => { const P = G.addPilot(e[2] === 'us' ? 'us' : 'vp', new V3(num(e[3]), num(e[4]), num(e[5])), new V3(num(e[6], 900), num(e[7], 900) + (e[10] === 'seat' ? 30 : 0), num(e[8], 900))); if (P) { P.pid = e[1]; if (e[9]) P.taken = { p: { alive: true }, st: 'go' }; } emitOn(e, i); },
    r: (e, i) => { const l = G.pilots, n = l.findIndex(P => P.pid === e[1]); if (n >= 0) { const P = l[n], h = ids.get(e[2]); if (P.player) { P.ph = 'bordo'; P.h = h || null; P.o.visible = false; G.onSaved(P, 'soccorso'); } else { if (P.mine) G.say(TX('Your pilot has been recovered', 'Il tuo pilota è stato recuperato'), 'info'); G.dropPilot(n); } } emitOn(e, i); },
    s: (e, i) => { const P = G.pilots.find(o => o.pid === e[1]); if (P && P.player && P.ph === 'bordo') G.arrive(P); emitOn(e, i); },
    g: (e, i) => { const P = G.pilots.find(o => o.pid === e[1]); if (P && P.remote) { P.pos.x = num(e[2]); P.pos.z = num(e[3]); G.splat(P); } emitOn(e, i); },
    y: (e, i) => { G.shotDown(e[1]); emitOn(e, i); },
    l: (e, i) => { const P = G.pilots.find(o => o.pid === e[1]); if (P && P.remote) P.taken = null; emitOn(e, i); },
    o: e => { if (N.client) { G.war.unpack(e[2]); raw = true; try { G.finish(e[1] === 'us' ? 'us' : 'vp'); } finally { raw = false; } } },
    n: e => { if (N.client) { G.war.next = e[1]; raw = true; try { G.renew(); } finally { raw = false; } team(e[2]); } },
    t: (e, i) => { heard(e[1] === 'us' ? 'us' : 'vp', String(e[2]).slice(0, 14), String(e[3]).slice(0, 120), !!e[4]); emitOn(e, i); },
    u: e => left(e[1]), j: e => came(e[1], e[2])
  }, emitOn = (e, i) => { if (N.host) emit(e, i); };
  /* somebody has come in or gone. Whoever has just come in is not announced a second time when his aircraft appears (known) */
  const came = (n, s) => { n = String(n).slice(0, 14); known.add(n); G.say(n + TX(' joined the game', ' è entrato nella partita') + (s === 'us' || s === 'vp' ? ' (' + G.sideName(s) + ')' : ''), 'info', 3.5); }, left = n => { n = String(n).slice(0, 14); known.delete(n); G.say(n + TX(' left the game', ' è uscito dalla partita'), 'info', 3.5); };
  const parcel = (m, i) => {
    if (!N.on || !Array.isArray(m.p) || !Array.isArray(m.e)) return; const t = num(m.t, 1e9); rx = now(); quiet = 0;
    /* first the aircraft nobody has seen yet, then what they did, then where everybody is */
    for (const l of m.p) if (Array.isArray(l) && l.length > 1 && !ids.has(l[0])) take(l, t, i); for (const e of m.e) if (Array.isArray(e) && EV[e[0]]) try { EV[e[0]](e, i); } catch (x) { console.warn('net', e[0], x); }
    const here = new Set(); for (const l of m.p) if (Array.isArray(l)) { here.add(l[0]); if (l.length > 1) take(l, t, i); } for (const p of G.planes) if (p.mirror && p.alive && p.own === i && !here.has(p.nid)) vanish(p);
    if (Array.isArray(m.m)) for (const l of m.m) { const g = G.missiles.find(o => o.ghost && o.mid === l[0]); if (!g) continue; g.idle = 0; g.at.set(num(l[1]), num(l[2]), num(l[3])); g.dir.set(num(l[4], 1), num(l[5], 1), num(l[6], 1)); if (g.dir.lengthSq() < .5) g.dir.set(0, 1, 0); g.dir.normalize(); g.speed = num(l[7], 3e3); g.target = l[8] ? ids.get(l[8]) || null : null; g.at.addScaledVector(g.dir, g.speed * U.clamp(clock() - t, 0, .5)); g.e.copy(g.pos).sub(g.at); if (g.e.lengthSq() > 4e4) g.e.set(0, 0, 0); }
    if (N.client && Array.isArray(m.w)) { G.war.unpack(m.w[0]); if (typeof m.w[1] === 'number') G.time = m.w[1]; }
  };

  /* ---------- what leaves, fifteen times a second ---------- */
  const missiles = i => G.missiles.filter(m => m.mid && (!m.ghost || (N.host && m.from !== i))).map(m => [m.mid, r1(m.pos.x), r1(m.pos.y), r1(m.pos.z), r4(m.dir.x), r4(m.dir.y), r4(m.dir.z), r1(m.speed), m.target && m.target.T && !m.fooled ? nid(m.target) : 0]);
  /* an aircraft more than FARK metres from everything this guest flies goes to him in full one time out of three, in between only its number: still there */
  const FARK = 15000, thin = (i, n) => { if (N.client || i === undefined) return null; const l = G.planes.filter(p => p.alive && !p.gone && p.mirror && p.own === i); return l.length ? p => p.id % 3 !== n % 3 && l.every(o => o.pos.distanceToSquared(p.pos) > FARK * FARK) : null; };
  const planes = (i, n) => { const far = n === undefined ? null : thin(i, n); return G.planes.filter(p => p.alive && !p.gone && (N.client ? !p.mirror : p.own !== i)).map(p => far && p.sentTo && p.sentTo.has(i) && far(p) ? [nid(p)] : ((p.sentTo || (p.sentTo = new Set())).add(i), pack(p))); };
  const send = (id, m) => link && link.send(m, id);
  const idle = () => document.hidden, idx = () => { let i = 1; for (const used = new Set([...crew.values()].map(c => c.i)); used.has(i); i++); return i; };
  const parcelTo = (id, c, all) => { const e = c.q; c.q = []; send(id, { k: 's', t: r4(clock()), p: planes(c.i, all ? undefined : c.sent = (c.sent | 0) + 1), e, m: missiles(c.i), w: [G.war.pack(), r1(G.time)] }); };
  /* everybody knows who else is there and who is playing: if the host is suddenly gone, they know whose turn it is */
  const list4 = () => [...crew].map(([id, c]) => [id, c.i, c.name, c.live && c.play ? 1 : 0]), tellCrew = () => { const l = list4(), k = JSON.stringify([ep, l]); if (k === rKey) return; rKey = k; for (const [id, c] of crew) if (c.live) send(id, { k: 'crew', ep, me: id, l }); };

  /* ---------- the server changes hands ---------- */
  const lend = p => { p.net = { t: clock(), p: p.pos.clone(), v: p.vel.clone(), a: new V3(), w: p.w.clone(), q: p.q.clone(), e: new V3(), b: pack(p)[2], gk: p.gearK, bay: p.bay }; p.mirror = true; p.own = p.src = 0; p.update = fly; p.lzAt = null; p.ai = { role: p.ai && p.ai.role || '', update() { /* flown elsewhere */ } }; };
  const mine = p => p.player || !!(p.ai && p.ai.P && p.ai.P.player);      // the helicopter that comes for the player is his own
  /* who takes it: whoever is playing and has been heard just now, the first who came in */
  const heir = () => [...crew].filter(([, c]) => c.live && c.play && now() - c.rx < 3).sort((m, n) => m[1].i - n[1].i)[0] || null;
  const hand = ([id, c], stay) => {
    for (const [o, d] of crew) if (d.live) parcelTo(o, d, true); send(id, { k: 'heir', ep: ep + 1, me: id, l: list4(), stay: stay ? 1 : 0, keep: G.planes.filter(p => p.alive && !p.mirror && mine(p)).map(nid), hp: G.structs.map((s, i) => [i, s.hp, s.alive]).filter(([i, h, on]) => on && h < hurtS0.get(i) - .1).map(([i, h]) => [i, r1(h)]) });
    link.cast({ k: 'off' }); if (stay) demote(id, c.i, c.name, ep + 1);
  };
  /* this phone was the host and is now a guest like the others */
  const demote = (id, i, name, n) => {
    ep = n; roster = list4(); N.host = false; N.client = true; N.me = i; srv = id; N.joined = { name, nick: nick() }; crew.clear(); q = []; hurtS.clear(); wants();
    for (const p of G.planes) if (p.alive && !p.gone) { if (p.mirror) p.own = 0; else if (!mine(p)) lend(p); } for (const m of G.missiles.slice()) if (m.ghost) m.from = 0; else if (m.owner !== G.player) drop(m);
  };
  /* this phone was a guest and is now the host. m: what the old one handed over; without it, he vanished */
  const promote = m => {
    const l = m && Array.isArray(m.l) ? m.l : roster, old = srv, was = N.me, stay = !!(m && m.stay), keep = new Set(stay && Array.isArray(m.keep) ? m.keep : []), e0 = q, h0 = hurtS, name = N.joined ? N.joined.name : TX('Pilot', 'Pilota'); ep = m ? num(m.ep) | 0 : ep + 1; N.host = true; N.client = false; N.me = 0; srv = null; crew.clear(); q = []; hurtS = new Map(); waitW = false; told = true; rKey = ''; G.structs.forEach((s, i) => { s.i = i; });
    const add = (id, i, nm, play) => { if (typeof id === 'string' && id !== N.id && i > 0 && i < MAX && crew.size < MAX - 1) crew.set(id, { i, name: String(nm).slice(0, 14), q: [], live: false, back: true, play: !!play, rx: now() }); }; for (const [id, i, nm, play] of l) if (id !== old) add(id, i | 0, nm, play); if (stay) add(old, was, name, 0);
    const here = new Set([...crew.values()].map(c => c.i)); for (const p of G.planes) { if (!p.mirror || !p.alive || p.gone) continue; const s = p.src | 0; if (s ? here.has(s) : stay && (p.human || keep.has(p.nid))) p.own = s || was; else if (s || p.human) vanish(p); else { delete p.update; p.mirror = false; G.adopt(p); } }
    for (const o of G.missiles.slice()) if (o.ghost) { if (o.owner.mirror && !o.owner.gone) o.from = o.owner.own; else drop(o); }
    if (m && Array.isArray(m.hp)) for (const [i, h] of m.hp) { const s = G.structs[i]; if (s && s.alive) s.hp = Math.min(s.hp, Math.max(1, num(h))); } for (const [k, d] of h0) for (const [i, v] of d) if (G.structs[i]) W.hurt(G.structs[i], v, deref(k)); for (const e of e0) if (e[0] === 'h') EV.h(e, 0);
    G.takeWar(); for (const id of crew.keys()) send(id, { k: 'host', ep, name: nick(), left: stay ? '' : name }); shout(); if (!stay) left(name); G.say(TX('The server is now on your phone: keep the game in the foreground', 'Ora il server è sul tuo telefono: tieni il gioco in primo piano'), 'good', 5);
  };
  /* somebody says he is the host now */
  const claim = (id, t = 0) => { if (now() > t) send(id, { k: 'host', ep, name: nick() }); };
  const follow = (m, id) => {
    const n = num(m.ep) | 0, name = String(m.name || '').slice(0, 14); if (!N.on && !N.joined) return; if (n < ep || (n === ep && id !== srv && !(N.host ? id < N.id : id < srv))) { if (N.host) claim(id); return; }
    if (N.host) demote(id, 1, name, n); else { ep = n; srv = id; if (N.joined) N.joined.name = name; } rx = now(); quiet = 0; if (N.on) { if (m.left && m.left !== nick()) left(m.left); wants(); enterAgain(); G.say(TX('Server moving to ', 'Il server passa a ') + name, 'info', 3.5); }
  };
  const wants = () => { waitW = true; inT = 4; best = 1e9; pings = pingT = 0; rx = now(); }, enterAgain = () => { inT = 4; send(srv, { k: 'in', s: sites(), again: 1, name: nick(), i: N.me, d: G.side }); };
  /* the game goes out of sight. Nobody left playing: the server is closed; it opens again when he plays on */
  N.rest = () => { if (!N.on) return; if (N.client) { send(srv, { k: 'rest' }); return; } const h = heir(); if (h) hand(h, true); else shelve(); };
  const shelve = () => { shutAll(); for (const p of G.planes) if (p.mirror) vanish(p); N.on = N.host = N.client = false; N.dormant = true; close(); }, shutAll = () => { if (!link) return; for (const id of crew.keys()) { send(id, { k: 'end' }); link.drop(id); } link.cast({ k: 'end' }); crew.clear(); };
  const reopen = () => { N.dormant = false; N.on = N.host = true; N.client = false; N.me = 0; srv = null; q = []; hurtS.clear(); rKey = ''; told = false; beat = rx = now(); const had = !!link; open().then(() => { if (had) ready(); }, e => console.warn('net', e)); };
  document.addEventListener('visibilitychange', () => { if (document.hidden && N.on) N.rest(); });
  N.tick = dt => {
    if (!N.on) return; if (now() - beat > 3) { rx = now(); for (const c of crew.values()) c.rx = rx; if (N.client) { best = 1e9; pings = pingT = 0; } } beat = now();      // back from another app
    if (N.host && idle()) { N.rest(); if (!N.on) return; }
    if (N.client) {
      const s = now() - rx; if (s > 12 && !idle() && (!link.heard || link.heard())) { const l = roster.filter(r => r[3] && r[0] !== srv).sort((m, n) => m[1] - n[1]), k = l.findIndex(r => r[0] === N.id); if (s > 12 + 5 * (k < 0 ? l.length : k)) { promote(null); return; } }
      if (waitW && (inT -= dt) < 0) enterAgain(); if (s > 45) { N.leave(); ui.toMenu(); say(TX('Connection lost', 'Collegamento perso'), TX('The phone hosting the game no longer responds.', 'Il telefono che teneva la partita non risponde più.')); return; } if (s > 3 && (quiet -= dt) < 0) { quiet = 4; G.say(TX('Waiting for the server', 'In attesa del server'), 'warn', 3); }
      if ((pingT -= dt) < 0) { pingT = pings++ < 6 ? .7 : 5; send(srv, { k: 'ping', t: now() }); }
    } else for (const [id, c] of crew) if (now() - c.rx > (c.live || c.back ? 30 : 240)) lose(id);
    if ((sendT -= dt) > 0) return; sendT = RATE; const rest = ++ticks % 3 === 0, hold = id => link.busy(id) > 6 || rest && link.far(id);      // through a broker 10 a second are enough
    if (N.client) {
      for (const [k, m] of hurtS) q.push(['d', [...m].map(([i, d]) => [i, r1(d)]), k]); hurtS.clear(); if (waitW || best > 1e8 || hold(srv)) return; const e = q; q = []; send(srv, { k: 's', t: r4(clock()), p: planes(), e, m: missiles(), o: idle() ? 0 : 1 });
    } else { for (const [id, c] of crew) if (c.live && !hold(id)) parcelTo(id, c); tellCrew(); }
  };

  /* ---------- the wire ---------- */
  const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt', 'wss://mqtt.eclipseprojects.io:443/mqtt']      /* the last one on the port of ordinary websites, for the networks that close the others */, ROOM = 'parallelo17/2/';
  /* one MQTT 3.1.1 broker, as little of it as we need: two topics heard, messages sent once, dialled again whenever it falls */
  const broker = (url, me, got, ready) => {
    const te = new TextEncoder(), td = new TextDecoder(), B = { ok: false, rtt: 9, up: 0, was: false }; let ws = null, dead = false, buf = new Uint8Array(0), wait = 1500, t0 = 0, seen = 0, redial = 0;
    const str = s => { const b = te.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
    const pkt = (h, head, data) => { const n = head.length + (data ? data.length : 0), l = [h]; let v = n; do { l.push(v % 128 | (v > 127 ? 128 : 0)); v = v / 128 | 0; } while (v); const o = new Uint8Array(l.length + n); o.set(l); o.set(head, l.length); if (data) o.set(data, l.length + head.length); return o; };
    const parse = () => {
      for (;;) {
        let n = 0, i = 1, m = 1; if (buf.length < 2) return; for (;; i++) { if (i >= buf.length) return; n += (buf[i] & 127) * m; m *= 128; if (!(buf[i] & 128)) { i++; break; } if (i > 4) { B.kick(); return; } } if (buf.length < i + n) return;
        const h = buf[0], d = buf.subarray(i, i + n); buf = buf.subarray(i + n);
        if (h >> 4 === 2) { if (d[1]) { ws.close(); return; } ws.send(pkt(0x82, [0, 1, ...str(ROOM + 'all'), 0, ...str(ROOM + me), 0])); } else if (h >> 4 === 9) { B.ok = B.was = true; B.up = now(); B.rtt = (now() - t0) / 3; wait = 1500; ready(); } else if (h >> 4 === 13) B.rtt += (now() - t0 - B.rtt) * .5;
        else if (h >> 4 === 3 && !(h & 1)) { const t = d[0] << 8 | d[1]; let x = null; try { x = JSON.parse(td.decode(d.subarray(2 + t))); } catch (e) { /* not ours */ } if (x && typeof x === 'object') got(x, B); }
      }
    };
    const dial = () => {
      if (dead) return; clearTimeout(redial); buf = new Uint8Array(0); t0 = seen = now(); const w = ws = new WebSocket(url, 'mqtt'); w.binaryType = 'arraybuffer'; w.onopen = () => { t0 = now(); w.send(pkt(0x10, [...str('MQTT'), 4, 2, 0, 30, ...str('p17' + Math.random().toString(36).slice(2, 14))])); };
      w.onmessage = e => { if (w !== ws) return; seen = now(); const d = new Uint8Array(e.data); if (buf.length) { const o = new Uint8Array(buf.length + d.length); o.set(buf); o.set(d, buf.length); buf = o; } else buf = d; parse(); };
      w.onclose = w.onerror = () => { if (w !== ws) return; ws = null; B.ok = false; if (!dead) { redial = setTimeout(dial, wait); wait = Math.min(wait * 1.7, 12000); } };
    };
    B.kick = () => { const w = ws; ws = null; B.ok = false; wait = 1500; if (w) w.close(); dial(); }; B.age = () => now() - seen; B.load = () => ws ? ws.bufferedAmount : 0; B.pub = (to, s) => { if (B.ok && ws && ws.readyState === 1) ws.send(pkt(0x30, str(ROOM + to), te.encode(s))); };
    const beat = setInterval(() => { if (ws && now() - seen > 9) B.kick(); else if (B.ok) { t0 = now(); ws.send(new Uint8Array([0xc0, 0])); } }, 4000); B.close = () => { dead = true; B.ok = false; clearInterval(beat); clearTimeout(redial); if (ws) ws.close(); }; dial(); return B;
  };
  /* everything to one phone is numbered, so that nothing is lost or doubled when it changes road: over the direct line if there is one, or over the quickest broker both are on */
  const wires = async () => {
    if (window.NETWIRE) return window.NETWIRE();
    const cfg = window.NETCFG || {}, me = 'u' + Array.from(crypto.getRandomValues(new Uint8Array(9)), b => (b % 36).toString(36)).join('') + (Date.now() % 1e6).toString(36), P = new Map(), tids = new Map(), wait = new Map(); let bs = [], room = null, act = null, socks = null, ends = false, left = null, got = null, last = now(), beatT = 0, fastT = 0, hid = 0;
    const peer = id => { let p = P.get(id); if (!p) { if (P.size > 300) for (const [k, o] of P) if (!o.on) P.delete(k); P.set(id, p = { id, o: 0, ring: [], i: 1, buf: new Map(), top: 0, gap: 0, nk: 0, seen: now(), on: false, br: new Map(), use: null, tid: null, dt: 0 }); } return p; };
    /* the direct line counts only while something comes in over it (a beat every second): when a phone changes network it goes quiet long before it is declared closed, and the broker takes over at once */
    const live = p => p.tid && now() - p.dt < 3; const direct = (tid, s) => { wait.set(tid, (wait.get(tid) || 0) + 1); const done = () => wait.set(tid, Math.max(0, (wait.get(tid) || 1) - 1)); act.send(s, { target: tid }).then(done, done); };
    const road = p => { let b = null; for (const [o, t] of p.br) if (o.ok && now() - t < 5 && (!b || o.rtt < b.rtt)) b = o; const u = p.use; if (b && u && u !== b && u.ok && now() - (p.br.get(u) || 0) < 5 && u.rtt < b.rtt * 1.5 + .02) b = u; return p.use = b; };
    const push = (p, s) => { if (live(p)) return direct(p.tid, s); const b = road(p); if (b) b.pub(p.id, s); else for (const o of bs) o.pub(p.id, s); }, low = p => p.buf.size ? Math.min(...p.buf.keys()) : p.top + 1;
    const drain = p => { let went = false; while (p.buf.has(p.i)) { const m = p.buf.get(p.i); p.buf.delete(p.i++); went = true; got(m, p.id); } p.gap = p.buf.size || p.top >= p.i ? went || !p.gap ? now() : p.gap : 0; };
    const jump = (p, n) => { if (n > p.i) { p.i = n; for (const k of p.buf.keys()) if (k < n) p.buf.delete(k); } drain(p); };
    const take = (x, b, tid) => {
      const id = x.f; if (typeof id !== 'string' || id === me || id.length > 24 || ends) return; const p = peer(id); p.seen = now(); if (b) p.br.set(b, now()); if (tid) { if (!p.tid || p.tid !== tid && !live(p)) p.tid = tid; if (p.tid === tid) p.dt = now(); tids.set(tid, id); }
      if (Number.isInteger(x.n)) { p.on = true; if (x.n >= p.i && p.buf.size < 400) { p.buf.set(x.n, x.m); p.top = Math.max(p.top, x.n); drain(p); } } else if (x.m && ['ad', 'who', 'end', 'off'].includes(x.m.k)) got(x.m, id);
      else if (Number.isInteger(x.l)) { if (x.l > p.top) { p.top = x.l; drain(p); } } else if (Number.isInteger(x.j)) jump(p, Math.min(x.j, p.top + 1));
      else if (Array.isArray(x.z)) { const old = p.ring.length ? p.ring[0][0] : p.o + 1; if (x.z[0] < old) push(p, JSON.stringify({ f: me, j: old })); for (const [n, s] of p.ring) if (n >= x.z[0] && n <= x.z[1]) push(p, s); }
    };
    const cast = m => { const s = JSON.stringify({ f: me, m }); for (const b of bs) b.pub('all', s); for (const p of P.values()) if (p.tid) direct(p.tid, s); };
    const turn = setInterval(() => {
      const t = now(), slept = t - last > 3; last = t; if (slept) for (const p of P.values()) p.seen = t; const beat = t > beatT; if (beat) beatT = t + 2; const fast = t > fastT; if (fast) fastT = t + 1;
      for (const p of P.values()) {
        if (p.gap && t - p.gap > 5) { p.gap = t; jump(p, low(p)); } else if (p.gap && t - p.gap > .2 && t - p.nk > .4) { p.nk = t; push(p, JSON.stringify({ f: me, z: [p.i, low(p) - 1] })); }
        if (p.on && beat) { const s = JSON.stringify({ f: me, l: p.o }); for (const b of bs) b.pub(p.id, s); } if (p.on && fast && p.tid && (live(p) || beat)) direct(p.tid, JSON.stringify({ f: me, l: p.o })); if (p.on && t - p.seen > 20) { p.on = false; left(p.id); }
      }
    }, 120);
    /* a phone that comes back from another app has dead sockets which do not know it yet */
    const awake = () => { if (document.hidden) hid = Date.now(); else if (hid && Date.now() - hid > 4000) for (const b of bs) b.kick(); }; document.addEventListener('visibilitychange', awake);
    const back = () => { for (const b of bs) b.kick(); }; addEventListener('online', back);      // from Wi-Fi to the mobile network and back
    return {
      start(join, l, g, ready) {
        left = l; got = (m, id) => { try { g(m, id); } catch (e) { console.warn('net', e); } }; bs = (cfg.brokers || BROKERS).map(u => broker(u, me, take, ready));
        if (cfg.direct !== false) import(new URL('lib/trystero.min.js', document.baseURI).href).then(({ joinRoom, getRelaySockets }) => {
          if (ends) return; socks = getRelaySockets; room = joinRoom(Object.assign({ appId: APP, identity: 'none' }, cfg.trystero), 'cielo2'); act = room.makeAction('g'); act.onMessage((d, c) => { let x = null; try { x = JSON.parse(d); } catch (e) { return; } if (x && typeof x === 'object') take(x, null, c.peerId); });
          room.onPeerLeave(({ peerId }) => { const p = P.get(tids.get(peerId)); tids.delete(peerId); wait.delete(peerId); if (p && p.tid === peerId) p.tid = null; }); room.onPeerJoin(({ peerId }) => { direct(peerId, JSON.stringify({ f: me, h: 1 })); ready(); }, { replay: true });
        }).catch(e => console.warn('net', e));
      },
      send(m, id) { const p = peer(id), s = JSON.stringify({ f: me, n: ++p.o, m }); if (!p.on) { p.on = true; p.seen = now(); } p.ring.push([p.o, s]); if (p.ring.length > 120) p.ring.shift(); push(p, s); }, cast,
      busy: id => { const p = peer(id); if (live(p)) return wait.get(p.tid) || 0; const b = road(p); return b && b.load() > 3e4 ? 99 : 0; }, far: id => !live(peer(id)), drop: id => { const p = P.get(id); if (p) p.on = false; },
      /* false: it is our own network that is down (or has only just come back), not the others who are silent */
      heard: () => !bs.some(b => b.was) || bs.some(b => b.ok && b.age() < 8 && now() - b.up > 6),
      up: () => bs.some(b => b.ok) || !!socks && Object.values(socks()).some(s => s && s.readyState === 1), again() { for (const b of bs) if (!b.ok) b.kick(); },
      close() { ends = true; clearInterval(turn); document.removeEventListener('visibilitychange', awake); removeEventListener('online', back); for (const b of bs) b.close(); if (room) return room.leave(); }
    };
  };
  /* a road has opened: whoever keeps a server says so, whoever is looking asks */
  let told = false; const open4 = () => { if (N.host && N.on && !told && link && link.up()) { told = true; G.say(TX('Server open. Keep the game in the foreground, or the others won’t see it', 'Server aperto. Tieni il gioco in primo piano, se no gli altri non lo vedono'), 'good', 6); } }, ready = () => { if (!link) return; if (N.host) { shout(); open4(); } else if (sheetOn) { link.cast({ k: 'who' }); list(); } };
  let opening = null, shutT = 0; const open = () => { clearTimeout(shutT); return link ? Promise.resolve(link) : opening || (opening = wires().then(l => { link = l; l.start(() => ready(), id => { peers.delete(id); gone(id); list(); }, (m, id) => { try { read(m, id); } catch (e) { console.warn('net', e); } }, ready); return l; }).finally(() => { opening = null; })); };
  const close = () => { clearTimeout(shutT); shutT = setTimeout(() => { if (!link || N.on || N.joined || sheetOn) return; const l = link; link = null; peers.clear(); Promise.resolve(l.close()).catch(() => { /* already closed */ }); }, 1500); };

  /* ---------- the list, coming in, going out ---------- */
  const ad = () => ({ k: 'ad', v: VER, name: nick(), year: W.year, level: G.levelKey, n: 1 + crew.size, max: MAX, ep }), shout = () => { if (N.host && link) link.cast(ad()); };
  let whoT = 0; setInterval(() => { if (N.dormant && !idle()) { if (G.state === 'menu') N.dormant = false; else reopen(); } if (N.host) { if (++whoT % 4 === 0) shout(); } else if (sheetOn) { if (link && now() < scan && ++whoT % 3 === 0) link.cast({ k: 'who' }); list(); } }, 1000);
  const lose = id => { const c = crew.get(id); if (!c) return; crew.delete(id); link.drop(id); for (const p of G.planes) if (p.mirror && p.own === c.i) vanish(p); if (c.live || c.back) { emit(['u', c.name]); left(c.name); } shout(); };
  /* closed: he said so himself. Otherwise his phone is silent: in flight somebody else takes the server (tick), in the menu there is a while for the new host to call */
  const gone = (id, closed) => { if (N.host) lose(id); else if (srv && id === srv) { if (!closed) { if (!N.on) setTimeout(() => { if (srv === id && !N.on && now() - rx > 9) gone(id, true); }, 12000); return; } const fly = N.on; N.leave(); if (fly) ui.toMenu(); else ui.paint(); say(TX('Game over', 'Partita finita'), TX('Nobody is playing any more: the server was closed.', 'Nessuno sta più giocando: il server è stato chiuso.')); } };
  const sites = () => { let h = G.structs.length; for (const s of G.structs) h = (h * 31 + s.kind.length * 7 + s.kind.charCodeAt(0)) % 1e9; return h; };
  const read = (m, id) => {
    if (!m || typeof m !== 'object') return;
    if (m.k === 's') { if (N.host) { const c = crew.get(id); if (c && c.live) { c.rx = now(); c.play = m.o !== 0; parcel(m, c.i); } else if (!c && !(now() < (toldAt.get(id) || 0))) { toldAt.set(id, now() + 1.5); if (m.w) claim(id); else send(id, { k: 'back' }); } } else if (N.client && id === srv) parcel(m, 0); }
    else if (m.k === 'ad') { if (!N.host) { peers.set(id, { v: m.v, name: String(m.name || '').slice(0, 14), year: G.YEARS[m.year] ? +m.year : 0, level: G.LEVELS[m.level] ? m.level : 'recluta', n: num(m.n, 9) | 0, max: num(m.max, 9) | 0, t: now() }); list(); if (N.client && N.on && id !== srv && now() - rx > 5 && num(m.ep) > ep && roster.some(r => r[0] === id)) follow(m, id); } }
    else if (m.k === 'who') { if (N.host) shout(); }
    else if (m.k === 'end') { peers.delete(id); if (id === srv) gone(id, true); else list(); }
    else if (m.k === 'off') { peers.delete(id); list(); }
    else if (m.k === 'host') follow(m, id);
    else if (m.k === 'rest') { const c = N.host && crew.get(id); if (c) c.play = false; }
    else if (m.k === 'bye') { if (N.host) lose(id); }
    else if (m.k === 'join' && N.host) {
      if (m.v !== VER) return send(id, { k: 'no', t: TX('The two phones have different game versions: close it and reopen it while online.', 'I due telefoni hanno versioni diverse del gioco: chiudetelo e riapritelo con la rete.') }); let i = idx(); if (i >= MAX && !crew.has(id)) return send(id, { k: 'no', t: TX('The server is full.', 'Il server è pieno.') });
      const was = crew.get(id); let name = String(m.name || TX('Pilot', 'Pilota')).slice(0, 14); const names = [nick(), ...[...crew].filter(c => c[0] !== id).map(c => c[1].name)]; for (let n = 2; names.includes(name); n++) name = String(m.name || TX('Pilot', 'Pilota')).slice(0, 12) + ' ' + n;
      if (was) for (const p of G.planes) if (p.mirror && p.own === was.i) vanish(p); if (was) i = was.i; crew.set(id, { i, name, q: [], live: false, rx: now() }); send(id, { k: 'ok', i, name, seed: W.gen.seed, year: W.year, level: G.levelKey, mode: G.mode }); shout();
    }
    else if (m.k === 'in' && N.host) { let c = crew.get(id); if (!c && m.again) { const i = idx(); if (i >= MAX) return send(id, { k: 'no', t: TX('The server is full.', 'Il server è pieno.') }); crew.set(id, c = { i, name: String(m.name || TX('Pilot', 'Pilota')).slice(0, 14), q: [], live: false, rx: now() }); shout(); } if (!c) return; if (m.s !== sites()) { send(id, { k: 'no', t: TX('The two maps don’t match: close and reopen the game while online.', 'Le due mappe non coincidono: chiudete e riaprite il gioco con la rete.') }); lose(id); return; } if (!c.live && !c.back) { emit(['j', c.name, m.d], c.i); came(c.name, m.d); } c.rx = now(); c.q = []; for (const p of G.planes) if (p.sentTo) p.sentTo.delete(c.i); c.live = c.play = true; G.structs.forEach((s, i) => { s.i = i; }); send(id, { k: 'world', again: m.again ? 1 : 0, i: c.i, war: G.war.pack(), dead: G.structs.filter(s => !s.alive).map(s => s.i), over: G.over || 0, overT: G.overT || 0, men: G.pilots.filter(P => P.pid && P.ph !== 'bordo').map(manE) }); }
    else if (m.k === 'ping' && N.host) send(id, { k: 'pong', t: m.t, h: clock() });
    else if (id !== srv) return;
    else if (m.k === 'crew') { if (Array.isArray(m.l)) { ep = num(m.ep) | 0; N.id = String(m.me); roster = m.l.filter(Array.isArray); } }
    else if (m.k === 'heir') { if (N.client && N.on) { N.id = String(m.me); promote(m); } }
    else if (m.k === 'back') { if (N.on && !waitW) { wants(); enterAgain(); } }
    else if (m.k === 'pong') { const rt = now() - m.t; rx = now(); if (rt < best + .004) { best = rt; off = m.h + rt / 2 - now(); } else best += .002; }
    else if (m.k === 'no') { const fly = N.on; N.leave(); if (fly) ui.toMenu(); else ui.paint(); say(TX('Can’t join', 'Non puoi entrare'), String(m.t).slice(0, 160)); }
    else if (m.k === 'ok') {
      if (!G.YEARS[m.year] || !G.LEVELS[m.level]) return; N.me = U.clamp(m.i | 0, 1, MAX - 1); const s = peers.get(id); N.joined = { name: s ? s.name : 'server', nick: String(m.name).slice(0, 14) }; if (N.joined.nick !== nick()) who = N.joined.nick; const c = ui.cfg; N.kept = Object.assign({}, c);
      sheetOn = false; ui.shut(); ui.theatre(+m.year); c.level = m.level; c.mode = ['aria', 'mare'].includes(m.mode) ? m.mode : 'battaglia'; G.newMap(num(m.seed) | 0); ui.paint();
    }
    else if (m.k === 'world' && N.on) {
      rx = now(); waitW = false; const dead = Array.isArray(m.dead) ? m.dead : [], battle = G.war.battle, men = Array.isArray(m.men) ? m.men : []; if (m.i > 0) N.me = m.i | 0;
      if (m.again) {      // already here a moment ago: only what is different
        const d = new Set(dead); if (G.structs.some((s, i) => !s.alive && !d.has(i))) { raw = true; try { G.standing(dead); } finally { raw = false; } } if (G.over && !m.over) { G.over = null; if (G.onRenew) G.onRenew(); }
        const pids = new Set(men.map(e => e[1])); for (let i = G.pilots.length - 1; i >= 0; i--) { const P = G.pilots[i]; if (P.remote && P.ph !== 'bordo' && !pids.has(P.pid)) G.dropPilot(i); }
      }
      raw = true; G.war.replay = G.inSea(); try { for (const i of dead) { const s = G.structs[i]; if (s && s.alive) W.kill(s, null, true); } } finally { raw = G.war.replay = false; } for (const e of men) if (!G.pilots.some(P => P.pid === e[1])) EV.p(e, 0); G.war.unpack(m.war); if (m.over && !G.over) { EV.o(['o', m.over, m.war]); G.overT = num(m.overT, 20); } if ((G.mode === 'battaglia' || G.inSea()) && G.orders && !(m.again && G.war.battle === battle)) G.orders(6);
    }
  };

  /* what the game does when it starts: before the first aircraft is on the runway, and once everything is there */
  N.begin = () => { N.dormant = waitW = false; if (N.host) { ep = 0; roster = []; } rKey = ''; hurtS0 = new Map(G.structs.map((s, i) => [i, s.hp])); if (N.host || N.joined) { N.on = true; N.client = !N.host; ids = new Map(); q = []; hurtS.clear(); known = new Set(); rx = now(); off = N.host ? 0 : off; best = 1e9; pings = pingT = sendT = 0; base = (1 + Math.random() * 4e8 | 0) * 1e6; } };
  N.begun = () => { if (N.host) { told = false; shout(); open4(); if (!told) G.say(TX('Opening the server…', 'Sto aprendo il server…'), 'info', 4); } else if (N.client) send(srv, { k: 'in', s: sites(), d: G.side }); };
  N.leave = () => {
    if (link) { if (N.host) { const h = N.on && heir(); if (h) hand(h, false); else shutAll(); } else if (srv) { send(srv, { k: 'bye' }); link.drop(srv); } } N.on = N.host = N.client = N.dormant = waitW = false; N.me = 0; off = 0; ep = 0; roster = []; crew.clear(); srv = null; q = []; if (N.joined && N.kept) { const y = N.kept.year; Object.assign(ui.cfg, N.kept); ui.theatre(y); } N.joined = N.kept = null; body.classList.remove('net'); close();
  };
  addEventListener('pagehide', () => { if (N.on || N.joined) { N.leave(); } });
  N.html = () => { if (N.dormant) return TX('<p>Nobody else is playing: the server is closed. It reopens when you resume.</p>', '<p>Nessun altro sta giocando: il server è chiuso. Si riapre quando riprendi.</p>'); const l = [[nick() + TX(' (you)', ' (tu)'), G.side]].concat(G.planes.filter(p => p.mirror && p.human).map(p => [p.nick || TX('Pilot', 'Pilota'), p.side])); return TX(`<p>${N.host ? 'The server is on your phone: if you leave the game, it moves to another player.' : 'You are on ' + esc(N.joined.name) + '’s server.'} Online the game doesn’t stop: the aircraft keeps flying.</p><ul class="goals">${l.map(([n, s]) => `<li><span>${esc(n)}</span><b>${G.sideName(s)}</b></li>`).join('')}</ul>`, `<p>${N.host ? 'Il server è sul tuo telefono: se esci dalla partita passa a un altro giocatore.' : 'Sei nel server di ' + esc(N.joined.name) + '.'} In rete la partita non si ferma: l’aereo continua a volare.</p><ul class="goals">${l.map(([n, s]) => `<li><span>${esc(n)}</span><b>${G.sideName(s)}</b></li>`).join('')}</ul>`); };

  /* ---------- the button and its sheet ---------- */
  const here = /(^|\.)github\.io$|^localhost$|^127\.|^g\.test$/.test(location.hostname); let sheetOn = false, scan = 0, joinT = 0, note = ''; const SCAN = 30;
  const say = (t, x) => { sheetOn = false; const r = ui.report || ''; ui.sheet(t, `<p>${esc(x)}</p>` + r, [[TX('OK', 'Va bene'), () => { ui.shut(); }, 1]]); };
  const list = () => {
    const d = $('net-l'); if (!d || !sheetOn) return; if (srv && !N.joined && now() > joinT) { srv = null; note = TX('The server isn’t responding. Tap Refresh and try again.', 'Il server non risponde. Tocca Aggiorna e riprova.'); } const t = Math.ceil(scan - now()), on = !!link && link.up(), g = $('sh-a').children[1]; if (g) g.textContent = t > 0 ? TX('Searching… ', 'Cerco… ') + t : TX('Refresh', 'Aggiorna');
    const l = srv ? [] : [...peers].filter(([, s]) => s && now() - s.t < 14), h = srv ? TX(`<p>Joining ${esc((peers.get(srv) || { name: '' }).name)}’s server…</p>`, `<p>Entro nel server di ${esc((peers.get(srv) || { name: '' }).name)}…</p>`) : (note ? `<p>${esc(note)}</p>` : '') + (l.map(([id, s]) => { const old = s.v !== VER, full = s.n >= s.max; return TX(`<button type="button" data-net="${esc(id)}" ${old || full ? 'disabled' : ''}><b>${esc(s.name)}</b><span>${s.year ? ['Vietnam ', 'Iraq ', TX('Ukraine ', 'Ucraina ')][G.theatreOf(s.year)] + s.year + ', ' + G.LEVELS[s.level].name : ''}</span><i>${old ? 'different version' : full ? 'full' : s.n + ' of ' + s.max}</i></button>`, `<button type="button" data-net="${esc(id)}" ${old || full ? 'disabled' : ''}><b>${esc(s.name)}</b><span>${s.year ? ['Vietnam ', 'Iraq ', TX('Ukraine ', 'Ucraina ')][G.theatreOf(s.year)] + s.year + ', ' + G.LEVELS[s.level].name : ''}</span><i>${old ? 'versione diversa' : full ? 'pieno' : s.n + ' di ' + s.max}</i></button>`); }).join('') || (note ? '' : TX(`<p>${t > 0 ? on ? 'Looking for open servers…' : 'Connecting…' : on ? 'No server found. Its creator must keep the game open in the foreground, with the same version. Tap Refresh to try again.' : 'Can’t connect. Check your network and tap Refresh.'}</p>`, `<p>${t > 0 ? on ? 'Cerco i server aperti…' : 'Mi collego…' : on ? 'Nessun server trovato. Chi lo ha creato deve tenere il gioco aperto in primo piano, con la stessa versione. Tocca Aggiorna per riprovare.' : 'Non riesco a collegarmi. Controlla la rete e tocca Aggiorna.'}</p>`)));
    if (d.dataset.h !== h) { d.dataset.h = h; d.innerHTML = h; }
  };
  const keep = () => { const i = $('net-n'); if (i && i.value.trim()) call(i.value.trim()); };
  const enter = id => { keep(); const s = peers.get(id); if (!s) return; srv = id; note = ''; joinT = now() + 15; send(id, { k: 'join', v: VER, name: nick() }); list(); };
  /* looks for thirty seconds, starting from an empty list */
  const search = () => { srv = null; note = ''; peers.clear(); scan = now() + SCAN; list(); open().then(l => { if (l.again) l.again(); l.cast({ k: 'who' }); list(); }, e => { console.warn('net', e); scan = 0; list(); }); };
  const lobby = () => {
    if (N.joined) { ui.sheet(N.joined.name + TX('’s server', 'Server di '), TX('<p>Choose side, aircraft and start, then press Take off. Theater, year and level are the server’s.</p>', '<p>Scegli schieramento, aereo e partenza, poi premi Decolla. Scenario, anno e livello sono quelli del server.</p>'), [[TX('OK', 'Va bene'), () => ui.shut(), 1], [TX('Leave server', 'Esci dal server'), () => { ui.shut(); N.leave(); G.newMap(); ui.paint(); }]]); return; }
    if (!here) { ui.sheet(TX('Online games', 'Partite online'), TX(`<p>The Claude app doesn’t let two phones connect to each other. Online games are played on the website, with the same game:</p><p><a href="${SITE}" target="_blank" rel="noopener">${SITE.slice(8)}</a></p>`, `<p>L’app Claude non lascia collegare due telefoni tra loro. Le partite online si giocano sul sito, con lo stesso gioco:</p><p><a href="${SITE}" target="_blank" rel="noopener">${SITE.slice(8)}</a></p>`), [[TX('Close', 'Chiudi'), () => ui.shut(), 1]]); return; }
    sheetOn = true; ui.sheet(TX('Online games', 'Partite online'), TX(`<div class="opt"><label for="net-n">Your name</label><input id="net-n" type="text" maxlength="14" autocomplete="off" autocapitalize="words" spellcheck="false" value="${esc(nick())}"></div><div id="net-l"></div><p class="fine">The server uses the theater, year, level and aircraft chosen in the menu, up to ${MAX} players. Phones connect directly (each can see the others’ IP address) or, if the networks don’t allow it, through a public server: use a nickname.</p>`, `<div class="opt"><label for="net-n">Il tuo nome</label><input id="net-n" type="text" maxlength="14" autocomplete="off" autocapitalize="words" spellcheck="false" value="${esc(nick())}"></div><div id="net-l"></div><p class="fine">Il server usa lo scenario, l’anno, il livello e l’aereo scelti nel menu, fino a ${MAX} giocatori. I telefoni si collegano direttamente (ognuno può vedere l’indirizzo IP degli altri) oppure, se le reti non lo permettono, attraverso un server pubblico: usa un soprannome.</p>`), [[TX('Create server', 'Crea server'), () => { keep(); if (!link) { list(); return; } sheetOn = false; ui.shut(); N.host = true; N.me = 0; if (!['aria', 'mare'].includes(ui.cfg.mode)) ui.cfg.mode = 'battaglia'; ui.paint(); ui.go(); }, 1], [TX('Refresh', 'Aggiorna'), search], [TX('Close', 'Chiudi'), () => { keep(); sheetOn = false; srv = null; ui.shut(); close(); }]]);
    $('sh-b').onclick = e => { const b = e.target.closest('[data-net]'); if (b && !b.disabled) { G.audio.click(); enter(b.dataset.net); } }; $('net-n').onchange = keep; search();
  };
  { const b = document.createElement('button'); b.type = 'button'; b.id = 'm-net'; b.textContent = 'Online'; $('m-help').before(b); b.onclick = () => { G.audio.unlock(); G.audio.click(); lobby(); }; }
  N.paint = () => { body.classList.toggle('net', !!N.joined); $('m-net').textContent = N.joined ? 'Server' : 'Online'; };
}
