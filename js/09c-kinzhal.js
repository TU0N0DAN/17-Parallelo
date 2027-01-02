/* The Kinzhal of the MiG-31: its flight, and what guides it. Everything here is the game's own model, scaled to a map eighty kilometres long: speeds, heights, ranges and errors are chosen to play well and are not
   measurements of the real missile, whose guidance and accuracy have only been described by those who make it and those who were shot at with it.
   Three pieces, each on its own:
   PATHS: the shape of the flight. GUIDE: who tells the missile where it is and where its target is; each is a list of sensors, run one after the other on the same navigation state n. fly: motor, drag and steering, which
   know nothing of the sensors and only chase the point they are given (n.aim). A new kind of guidance is a new sensor and a line of GUIDE */
{
  const G = window.G, U = G.U, W = G.W, V3 = THREE.Vector3, R = U.rand, a = new V3(), b = new V3(), c = new V3(), GR = 9.8;
  const K = G.WPN.kinzhal, sound = y => 340.3 - .0041 * U.clamp(y, 0, 11000);
  const Z = G.KINZ = { LOW: 2500, DROP: .8, MIN: 4000, MAX: 60000, BURN: 13, PUSH: 124, DRAG: 3.1e-5, TURN: 380, HAND: 1250, GLIDE: .4 };      // m, m, m, seconds of motor, m/s² of its push, drag at sea level (1/m), the hardest it can turn (m/s²); flown by hand it turns harder and loses less speed
  Z.PATHS = {
    high: { name: TX('HIGH', 'ALTA'), top: (d, y) => Math.min(25000, Math.max(y + 1500, 5000 + d * .42)), dive: 1.25, weave: 0 },       // a tall arc and a steep fall: fast to the end, seen from far
    low: { name: TX('LOW', 'BASSA'), top: (d, y) => Math.min(11000, Math.max(y, 4500 + d * .12)), dive: 2.1, weave: 1 }                // flatter, in thicker air: slower, and it weaves on the way down
  };
  const say = (m, t, c) => { if (m.owner.player) G.say((m.tag || K.short) + ': ' + t, c, 2.6); };
  /* the sensors. n.e: how far the place it believes in is from the true coordinates; n.to: the coordinates; each returns what the status panel writes */
  Z.SENSORS = {
    /* the inertial platform is always on. Alone it drifts, slowly at first and then faster; nothing can jam it */
    ins: { name: 'INS', run(m, n, dt) { n.v += .11 * dt; if (!n.fix) n.e.addScaledVector(n.d, n.v * dt); return n.fix ? 'INS' : 'INS ±' + Math.round(n.e.length()) + ' m'; } },
    /* satellites take the drift away. Round the city, and at random elsewhere, the enemy jams them for a while; so does a storm, for as long as it is in it */
    sat: { name: 'SAT', run(m, n, dt) { const wet = G.meteo.gps(m.pos); if (wet && n.till) n.till = Math.max(n.till, m.t + 1.5); if (!n.till && (wet || m.t > n.at)) { if (wet) n.till = m.t + 1.5; else { n.till = m.t + R(8, 30); n.at = 1e9; } say(m, TX('satellites jammed, continuing on inertial', 'satelliti disturbati, continua con l’inerziale'), 'warn'); } n.fix = !(n.till && m.t < n.till); if (n.fix) { if (n.till) { n.till = 0; say(m, TX('satellites regained', 'satelliti ritrovati'), 'info'); } n.e.multiplyScalar(Math.exp(-.9 * dt)); n.v = Math.min(n.v, .6); } return n.fix ? 'SAT OK' : TX('SAT JAMMED', 'SAT DISTURBATO'); } },
    /* an eye in the nose, in the last seconds only: it compares what it sees with the target it was given and takes the nearest enemy structure round the point. It follows a ship that moves; a storm blinds it */
    eye: { name: TX('SEEKER', 'TESTATA'), run(m, n) {
      if (m.ph !== 3) return TX('SEEKER OFF', 'TESTATA SPENTA'); if (G.meteo.inside(a.copy(n.aim)) > .3 || G.meteo.inside(m.pos) > .3) { n.got = null; return TX('SEEKER BLIND', 'TESTATA CIECA'); }
      if (n.got && !n.got.alive) n.got = null; if (!n.got && m.pos.distanceTo(n.aim) < 16000) { let s = 420; W.near(n.aim.x, n.aim.z, 420, o => { if (!o.alive || o.of || o.side === m.side || o.kind === 'pier') return; const d = Math.hypot(o.x - n.to.x, o.z - n.to.z); if (d < s) { s = d; n.got = o; } }); }
      if (!n.got) return TX('SEEKER SEARCH', 'TESTATA CERCA'); n.eye.set(n.got.x, Math.max(n.got.y || 0, W.ground(n.got.x, n.got.z)), n.got.z); return TX('SEEKER ON TARGET', 'TESTATA SUL BERSAGLIO'); } }
  };
  Z.GUIDE = { ins: { name: 'INS', by: ['ins'] }, sat: { name: 'INS+SAT', by: ['ins', 'sat'] }, eye: { name: TX('INS+SAT+SEEKER', 'INS+SAT+TESTATA'), by: ['ins', 'sat', 'eye'] } };
  Z.PHASE = [TX('RELEASE', 'SGANCIO'), TX('BOOST', 'SPINTA'), TX('CRUISE', 'CROCIERA'), TX('TERMINAL', 'FINALE'), TX('FALLING', 'CADE')];
  /* the fuel lasts for as long as the longest shot, MAX metres flown, whichever way it goes; then it falls by itself */
  Z.fuel = m => Math.max(0, 1 - (m.run || 0) / Z.MAX);
  Z.set = Object.assign({ guide: 'eye', path: 'high' }, U.load('kinzhal', {})); if (!Z.GUIDE[Z.set.guide]) Z.set.guide = 'eye'; if (!Z.PATHS[Z.set.path]) Z.set.path = 'high';
  Z.pick = (k, v) => { Z.set[k] = v; U.save('kinzhal', Z.set); G.audio.click(); };

  /* ---------- where it can be sent from here (the green zone of the map, G.reach): further the higher and the faster the aircraft is, less to the sides, nothing below LOW ---------- */
  Z.reach = (p, th) => { th = Math.abs(th); return th > 1.3 || p.ground || p.pos.y < Z.LOW ? 0 : Math.min(Z.MAX, 8000 + p.pos.y * 2 + p.speed * 35) * Math.max(.3, .4 + .6 * Math.cos(th)); };
  Z.held = p => p && p.weapon && p.weapon.W.hyper ? p.weapon : null;
  /* can it go now: what the panel says before the launch */
  Z.ready = p => p.ground ? TX('ON THE GROUND', 'A TERRA') : p.pos.y < Z.LOW ? TX('CLIMB ABOVE ', 'SALI OLTRE ') + Z.LOW / 1000 + ' km' : !p.gps ? TX('NO COORDINATES', 'NESSUNA COORDINATA') : !G.inZone(p, p.gps.pos) ? TX('OUT OF RANGE', 'FUORI PORTATA') : '';
  /* what stands at the coordinates: an objective by its name, anything else as a point */
  Z.what = g => { if (!g) return ''; for (const o of W.objectives) if (!o.dead && Math.hypot(o.x - g.pos.x, o.z - g.pos.z) < 400) return o.name; return g.name || ''; };
  Z.time = d => 4 + d / 1400;      // rough time of flight before the launch, seconds

  /* ---------- the launch: let go, it falls clear for DROP seconds, then the motor lights (its sound, kinzhal.wav, starts here and roars at that same moment) ---------- */
  Z.launch = (m, target) => {
    const own = m.owner.player, g = Z.GUIDE[own ? Z.set.guide : 'eye'], p = Z.PATHS[own ? Z.set.path : 'high'], to = target.pos.clone(), near = W.cities.some(q => !q.dead && Math.hypot(to.x - q.x, to.z - q.z) < 5500);
    m.target = { pos: to.clone(), vel: new V3(), alive: true }; m.run = 0; m.gd = g; m.path = p; m.ph = 0; m.t = -Z.DROP; m.fall = 3; m.dv = m.owner.vel.clone(); m.d0 = Math.hypot(to.x - m.pos.x, to.z - m.pos.z); m.y0 = m.pos.y; m.top = p.top(m.d0, m.pos.y); m.vmax = 0; m.what = Z.what(target); m.up = new V3(0, 1, 0); m.cx = m.cy = 0; if (own) G.tvBomb = m;      // its eye has a picture from now on
    m.nk = { to, aim: to.clone(), e: new V3(), eye: new V3(), d: new V3(R(-1, 1), 0, R(-1, 1)).normalize(), v: .5, fix: false, got: null, at: Math.random() < (near ? .6 : .25) ? R(3, 16) : 1e9, till: 0 }; m.st = g.by.map(() => '');
  };
  /* ---------- by hand, with the picture of its eye on the whole screen (view 'tv'): the stick turns it any way, up, down, sideways, right over its back, with no limit of angle (unlike a television bomb).
     Until the stick is touched it goes on by itself; a finger on the ground gives it a new point and the guidance again (aim); so does leaving the picture (back) ---------- */
  Z.steer = (m, x, y, dt) => { if (Math.abs(x) < .08) x = 0; if (Math.abs(y) < .08) y = 0; m.cx = m.cy = 0; if (m.t < 0 || m.nosig || m.ph === 4) return; if (!m.free) { if ((x || y) && (m.hold = (m.hold || 0) + dt) < 1.2) return; m.free = true; } if (x || y) m.hand = true; m.cx = x; m.cy = y; };
  Z.back = m => { m.cx = m.cy = 0; m.free = false; m.hold = 0; if (!m.hand || m.ph === 4) return; m.hand = false; m.taken = true; m.ph = m.t < Z.BURN ? 1 : 2; m.top = m.path.top(Math.hypot(m.nk.to.x - m.pos.x, m.nk.to.z - m.pos.z), m.pos.y); };
  Z.aim = (m, to) => { if (m.ph === 4) return; const n = m.nk; n.to.copy(to); n.e.set(0, 0, 0); n.got = null; m.what = Z.what({ pos: to }); m.hand = m.taken = true; Z.back(m); };
  /* the sky goes back over its head by itself, unless the stick is pulling it round */
  const level = (m, k) => { m.up.addScaledVector(m.dir, -m.up.dot(m.dir)).normalize(); a.set(0, 1, 0).addScaledVector(m.dir, -m.dir.y); const l = a.length(); if (l < .08) return; a.divideScalar(l); const an = Math.atan2(c.crossVectors(m.up, a).dot(m.dir), m.up.dot(a)), s = k * l; m.up.applyAxisAngle(m.dir, U.clamp(an, -s, s)).normalize(); };
  /* ---------- one step of the flight. true when it has come to the ground or to its point ---------- */
  const push = (m, dt, drag) => { const v = m.speed, air = Math.exp(-Math.max(0, m.pos.y) / 7800); m.speed = Math.max(260, v + ((m.t < Z.BURN ? Z.PUSH : 0) - drag * air * v * v - GR * m.dir.y) * dt); m.vmax = Math.max(m.vmax, m.speed); m.mach = m.speed / sound(m.pos.y); m.pos.addScaledVector(m.dir, m.speed * dt); m.run += m.speed * dt; if (m.fall > .05) { m.pos.y -= m.fall * dt; m.fall *= Math.exp(-3 * dt); } };
  const byHand = (m, dt) => {
    const k = Math.min(.8, Z.HAND / Math.max(300, m.speed)) * dt; c.crossVectors(m.dir, m.up).normalize(); m.dir.applyAxisAngle(c, m.cy * k); m.up.applyAxisAngle(c, m.cy * k); m.dir.applyAxisAngle(m.up, -m.cx * k).normalize(); level(m, Math.abs(m.cy) > .3 ? 0 : 1.2 * dt); b.copy(m.pos); push(m, dt, Z.DRAG * Z.GLIDE); return touch(m);
  };
  /* between where it was (b) and where it is: has it met the ground, or something standing on it */
  const touch = m => {
    for (let i = 1; i < 5; i++) { a.lerpVectors(b, m.pos, i / 4); const g = W.ground(a.x, a.z); if (a.y <= g || a.y < g + 150 && W.hitAt(a.x, a.y, a.z, 1)) { m.pos.copy(a); if (a.y < g) m.pos.y = g; return true; } } return false;
  };
  /* out of fuel: nobody steers it any more. The air takes its speed away quickly, the nose goes down and it drops, to blow up where it comes down */
  const drop = (m, dt) => {
    m.ph = 4; m.cx = m.cy = 0; b.copy(m.pos); const air = Math.exp(-Math.max(0, m.pos.y) / 7800), v = m.speed; c.copy(m.dir).multiplyScalar(Math.max(60, v - Z.DRAG * 9 * air * v * v * dt)); c.y -= GR * 2 * dt; m.speed = c.length(); m.dir.copy(c).divideScalar(m.speed); level(m, .6 * dt); m.mach = m.speed / sound(m.pos.y); m.pos.addScaledVector(m.dir, m.speed * dt); return touch(m);
  };
  /* its path from the side, for the panel: m.tr holds [metres flown over the ground, height], so the line only ever goes forward, whichever way it turns. m.long is how long the whole drawing is: as far as its target, or, flown by hand,
     as far as its fuel can take it; it changes smoothly from one to the other. m.hi: the highest it has been */
  const trace = (m, dt) => {
    const p = m.pos, l = m.tr || (m.tr = []), e = l[l.length - 1]; if (!e) { m.gone = 0; m.long = m.d0; m.hi = p.y; } else m.gone += Math.hypot(p.x - m.ox, p.z - m.oz); m.ox = p.x; m.oz = p.z; m.hi = Math.max(m.hi, p.y); if (!e || m.gone - e[0] > 250 || Math.abs(p.y - e[1]) > 250) l.push([m.gone, p.y]);
    const to = m.nk.to, w = m.hand ? m.ph === 4 ? m.long : m.gone + Z.MAX - m.run : m.gone + Math.hypot(to.x - p.x, to.z - p.z); m.long = Math.max(1, m.gone, m.long + (w - m.long) * Math.min(1, 2.5 * dt));
  };
  Z.fly = (m, dt) => {
    trace(m, dt);
    if (m.t < 0) { m.pos.addScaledVector(m.dv, dt); m.fall += GR * dt; m.pos.y -= m.fall * dt; m.speed = m.dv.length(); return false; }
    const n = m.nk; for (let i = 0; i < m.gd.by.length; i++) m.st[i] = Z.SENSORS[m.gd.by[i]].run(m, n, dt); n.aim.copy(n.to).add(n.e); n.aim.y = Math.max(n.to.y, W.ground(n.aim.x, n.aim.z)); if (n.got) n.aim.lerp(n.eye, 1);
    m.target.pos.copy(n.aim); const dx = n.aim.x - m.pos.x, dz = n.aim.z - m.pos.z, d = Math.hypot(dx, dz), h = m.pos.y - n.aim.y, v = m.speed;
    m.nosig = m.owner.player && (G.meteo.inside(m.pos) > .3 || G.meteo.inside(m.owner.pos) > .3); m.togo = Math.hypot(d, h); if (m.ph === 4 || m.run >= Z.MAX && (m.hand || m.ph !== 3)) return drop(m, dt); if (m.hand) return byHand(m, dt); m.ph = m.ph === 3 || d < h * m.path.dive + v * 1.2 ? 3 : m.t < Z.BURN ? 1 : 2;
    /* where the nose should point: in the climb and on the way the height of the path ahead, at the end straight at the point, with a weave that dies out before the impact */
    if (m.ph === 3) { b.set(dx, -h, dz).normalize(); if (m.path.weave && m.togo > 4000) { c.set(-dz, 0, dx).normalize(); b.addScaledVector(c, Math.sin(m.t * 1.7) * .16 * Math.min(1, (m.togo - 4000) / 5000)).normalize(); } }
    else { const up = U.clamp((m.top - m.pos.y) / (v * 5), -.35, m.ph === 1 ? .95 : .35), f = Math.sqrt(1 - up * up) / (d || 1); b.set(dx * f, up, dz * f); }
    const an = Math.acos(U.clamp(b.dot(m.dir), -1, 1)), mx = (m.taken ? Z.HAND : Z.TURN) / Math.max(300, v) * dt * (m.ph === 3 ? 1 : .55); if (an > 1e-4) { c.crossVectors(m.dir, b); if (c.lengthSq() > 1e-10) m.dir.applyAxisAngle(c.normalize(), Math.min(an, mx)).normalize(); } level(m, 1.5 * dt); push(m, dt, Z.DRAG);
    const gy = W.ground(m.pos.x, m.pos.z); if (m.togo < 25 || m.pos.y <= gy || (m.pos.y < gy + 150 && W.hitAt(m.pos.x, m.pos.y, m.pos.z, 1))) { if (m.pos.y < gy) m.pos.y = gy; return true; }
    /* past its point without touching anything: down on the ground below */ if (m.ph === 3 && m.togo < 400 && a.copy(n.aim).sub(m.pos).dot(m.dir) < 0) { m.pos.copy(n.aim); return true; } return false;
  };
  /* what the panel keeps showing for a few seconds after the end: how far from the coordinates it came down */
  Z.end = m => { if (m.owner.player) Z.last = { t: performance.now(), tag: m.tag || K.short, miss: Math.hypot(m.pos.x - m.nk.to.x, m.pos.z - m.nk.to.z), got: !!m.nk.got, hand: !!m.hand, mach: m.speed / sound(m.pos.y), what: m.what }; };
  Z.up = p => { let l = null; for (const m of G.missiles) if (m.owner === p && m.W.hyper && !m.ghost) l = m; return l; };      // the last one still in the air
}
