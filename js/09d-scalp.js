/* The SCALP / Storm Shadow of the Ukrainian MiG-31: a cruise missile with wings and a small jet engine. It is sent to coordinates of the GPS map, like the JDAM and the Kinzhal, but it goes there low and slow, hugging the ground, and comes down
   on the target from above. Everything here is the game's own model, scaled to a map eighty kilometres long; the real one flies several times as far.
   Who tells it where it is: an inertial platform, which drifts; the satellites, which a storm or the enemy can take away; and the shape of the ground below, compared with a map it carries, which works over land and not over the sea. In the
   last kilometres an infrared eye looks for what it was sent against and takes the nearest enemy structure round the point, a ship that has moved too; a storm over the target blinds it */
{
  const G = window.G, U = G.U, W = G.W, V3 = THREE.Vector3, R = U.rand, a = new V3(), b = new V3(), c = new V3(), K = G.WPN.scalp;
  const S = G.SCALP = { MIN: 5000, LOW: 120, DROP: 1.2, CRUISE: 285, LAND: 48, SEA: 22, UP: 3600, OVER: 1500, TOP: 560, EYE: 6000, FIND: 450 };      // shortest shot; lowest launch above the ground; seconds it falls before the engine; m/s; height it keeps over land and over water; where it climbs, where it tips over, how high; where the eye opens, how far round the point it looks
  /* as far as it reaches from here: the same all round but for the turn it has to make */
  S.reach = (p, th) => p.ground || p.agl < S.LOW ? 0 : K.max * (.62 + .38 * Math.cos(th / 2));
  S.held = p => p && p.weapon && p.weapon.W.cruise ? p.weapon : null;
  S.launch = (m, to) => {
    const near = W.cities.some(q => !q.dead && Math.hypot(to.pos.x - q.x, to.pos.z - q.z) < 5500); m.t = -S.DROP; m.fall = 3; m.dv = m.owner.vel.clone(); m.run = 0; m.life = 900; m.ph = 0; m.target = { pos: to.pos.clone(), vel: new V3(), alive: true };
    m.nk = { to: to.pos.clone(), e: new V3(), aim: to.pos.clone(), d: new V3(R(-1, 1), 0, R(-1, 1)).normalize(), v: .5, at: Math.random() < (near ? .6 : .25) ? R(5, 40) : 1e9, till: 0, got: null };
  };
  /* how high the ground is ahead, as far as it will be in five seconds: what it has to clear */
  const ahead = m => { let h = -1e9; const l = Math.hypot(m.dir.x, m.dir.z) || 1, x = m.dir.x / l, z = m.dir.z / l; for (const t of [0, .5, 1, 1.7, 2.5, 3.5, 5]) { const d = t * m.speed, q = m.pos.x + x * d, r = m.pos.z + z * d; h = Math.max(h, W.ground(q, r) + (W.isWater(q, r) ? S.SEA : S.LAND) - t * 4); } return h; };
  const where = (m, n, dt) => {
    if (G.meteo.gps(m.pos)) n.till = Math.max(n.till, m.t + 1.5); else if (m.t > n.at) { n.till = m.t + R(15, 40); n.at = 1e9; }
    n.v += .09 * dt; n.e.addScaledVector(n.d, n.v * dt); const map = !W.isWater(m.pos.x, m.pos.z); if (!(m.t < n.till)) { n.e.multiplyScalar(Math.exp(-.9 * dt)); n.v = Math.min(n.v, .6); } else if (map) { n.e.multiplyScalar(Math.exp(-.3 * dt)); n.v = Math.min(n.v, 1); }
  };
  const eye = (m, n) => {
    if (n.got && !n.got.alive) n.got = null; if (G.meteo.inside(a.copy(n.aim)) > .3 || G.meteo.inside(m.pos) > .3) { n.got = null; return; }
    if (!n.got) { let s = S.FIND; W.near(n.to.x, n.to.z, S.FIND, o => { if (!o.alive || o.of || o.side === m.side || o.kind === 'pier') return; const d = Math.hypot(o.x - n.to.x, o.z - n.to.z) - (o.obj ? 60 : 0); if (d < s) { s = d; n.got = o; } }); }
    if (n.got) n.aim.copy(G.markOf(n.got).pos);
  };
  /* one step. true when it has hit */
  S.fly = (m, dt) => {
    if (m.t < 0) { m.pos.addScaledVector(m.dv, dt); m.fall += 9.8 * dt; m.pos.y -= m.fall * dt; m.speed = m.dv.length(); return m.pos.y < W.ground(m.pos.x, m.pos.z); }
    const n = m.nk; where(m, n, dt); n.aim.copy(n.to).add(n.e); n.aim.y = Math.max(n.to.y, W.ground(n.aim.x, n.aim.z)); let dx = n.aim.x - m.pos.x, dz = n.aim.z - m.pos.z, d = Math.hypot(dx, dz); if (d < S.EYE) { eye(m, n); dx = n.aim.x - m.pos.x; dz = n.aim.z - m.pos.z; d = Math.hypot(dx, dz); }
    m.target.pos.copy(n.aim); m.speed = U.damp(m.speed, m.ph === 3 ? 315 : S.CRUISE, .5, dt); if (m.fall > .05) { m.pos.y -= m.fall * dt; m.fall *= Math.exp(-2.5 * dt); }
    const l = Math.hypot(m.dir.x, m.dir.z) || 1, on = (dx * m.dir.x + dz * m.dir.z) / (d * l || 1); if (m.ph < 3) m.ph = d < S.OVER && on > .5 ? 3 : d < S.UP && on > .5 ? 2 : 1;
    const q = ahead(m), top = m.ph === 2 ? Math.max(q, n.aim.y + S.TOP) : q;
    if (m.ph === 3) b.copy(n.aim).sub(m.pos).normalize(); else { const up = U.clamp((top - m.pos.y) / (m.speed * 1.6), -.32, .62), f = Math.sqrt(1 - up * up) / (d || 1); b.set(dx * f, up, dz * f); if (d < S.OVER && on <= .5) { b.x = m.dir.x / l; b.z = m.dir.z / l; } }      // too close and not in front of it: first away, then round
    const an = Math.acos(U.clamp(b.dot(m.dir), -1, 1)), mx = (m.ph === 3 ? .95 : .38) * dt; if (an > 1e-4) { c.crossVectors(m.dir, b); if (c.lengthSq() < 1e-8) c.set(0, 1, 0); m.dir.applyAxisAngle(c.normalize(), Math.min(an, mx)).normalize(); }
    b.copy(m.pos); m.pos.addScaledVector(m.dir, m.speed * dt); m.run += m.speed * dt; if (m.ph < 3) { const g = W.ground(m.pos.x, m.pos.z) + 12; if (m.pos.y < g) m.pos.y = g; }
    for (let i = 1; i < 4; i++) { a.lerpVectors(b, m.pos, i / 3); const g = W.ground(a.x, a.z), s = a.y < g + 170 && W.hitAt(a.x, a.y, a.z, 1); if (a.y <= g || s) { m.pos.copy(a); if (a.y < g) m.pos.y = g; if (s && s.side !== m.side) W.hurt(s, K.dmg, m.owner); return true; } }      // the warhead goes in before it bursts: what it touches takes the worst of it
    if (m.ph === 3 && d < 250 && a.copy(n.aim).sub(m.pos).dot(m.dir) < 0) { m.pos.copy(n.aim); return true; } return false;
  };
}
