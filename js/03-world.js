/* The theatre. Every map is rolled from a seed: hills, rivers, lakes, coast, islands, villages,
   depots. Only Gia Lam, Vinh and Nakhon Phanom are always the same, in the same place. North is -z. */
{
  const U = G.U, V3 = THREE.Vector3, GB = G.GB, W = G.W = {};
  const M4 = THREE.Matrix4, Q = THREE.Quaternion, E = THREE.Euler;

  /* ---------- the three years of the war you can fly in ---------- */
  G.YEARS = {
    1967: { op: 'Rolling Thunder', light: 'giorno', tu: 'tu95', az: 135, el: 47, sun: [.74, .7, .58], sky: [.46, .53, .62], gnd: [.3, .29, .24], cloud: 0xeef4f4, hor: 0xc3dfe2, fogSun: 0xf7efcf, zen: 0x2a74bd, fog: 5.6e-5, night: 0, sea: 0x2f7f95, riv: 0x9d6946 },
    1968: { op: 'Niagara', light: 'tramonto', tu: 'tu95', az: -112, el: 13, sun: [1.02, .62, .34], sky: [.44, .37, .5], gnd: [.3, .22, .24], cloud: 0xe6a592, hor: 0xeaa27c, fogSun: 0xffd08a, zen: 0x3c4a86, fog: 6.2e-5, night: .25, sea: 0x7a6f8c, riv: 0xa85a3e },
    1972: { op: 'Linebacker II', light: 'notte', tu: 'tu22', az: 40, el: 42, sun: [.24, .3, .44], sky: [.17, .22, .36], gnd: [.09, .1, .17], cloud: 0x33476b, hor: 0x2b4568, fogSun: 0x5a7899, zen: 0x070d24, fog: 6.4e-5, night: 1, sea: 0x3d6f93, riv: 0x7a6a6c },
    /* the other theatre: Iraq, desert from end to end */
    1991: { iraq: 1, op: 'Desert Storm', light: 'notte', tu: 'tu22', az: 40, el: 42, sun: [.27, .31, .43], sky: [.19, .22, .34], gnd: [.12, .11, .15], cloud: 0x33435f, hor: 0x33425c, fogSun: 0x66799a, zen: 0x070c20, fog: 6.4e-5, night: 1, sea: 0x3d6f93, riv: 0x6f7a80 },
    1998: { iraq: 1, op: 'Desert Fox', light: 'tramonto', tu: 'tu22', az: -112, el: 13, sun: [1.02, .64, .36], sky: [.45, .38, .46], gnd: [.32, .24, .2], cloud: 0xe8ac8a, hor: 0xe9ad7c, fogSun: 0xffd591, zen: 0x45507f, fog: 6.4e-5, night: .25, sea: 0x71708c, riv: 0x8d7d66 },
    2003: { iraq: 1, op: 'Iraqi Freedom', light: 'giorno', tu: 'tu22', az: 145, el: 54, sun: [.76, .7, .57], sky: [.46, .5, .54], gnd: [.36, .31, .23], cloud: 0xf5efe2, hor: 0xe0d2b2, fogSun: 0xfbeec6, zen: 0x3f7fbd, fog: 6.2e-5, night: 0, sea: 0x2f8a92, riv: 0x5f7d72 },
    /* the third theatre: Ukraine in the middle of winter, snow from end to end, the lakes frozen over, ice along the rivers and the sea open */
    2022: { snow: 1, op: TX('Kyiv, winter 1', 'Kiev, inverno 1'), light: 'giorno', tu: 'u_su25', az: 150, el: 28, sun: [.66, .62, .55], sky: [.45, .5, .58], gnd: [.36, .39, .44], cloud: 0xe9eff4, hor: 0xd3dfe8, fogSun: 0xf6ecd8, zen: 0x5c8fc0, fog: 6.6e-5, night: 0, sea: 0x2b5266, riv: 0x2d4853 },
    2023: { snow: 1, op: TX('Kyiv, winter 2', 'Kiev, inverno 2'), light: 'tramonto', tu: 'u_su25', az: -112, el: 13, sun: [.92, .56, .36], sky: [.4, .38, .52], gnd: [.3, .28, .38], cloud: 0xe3aca2, hor: 0xe5ab94, fogSun: 0xffcf98, zen: 0x46548c, fog: 6.6e-5, night: .25, sea: 0x565f7c, riv: 0x4f566c },
    2024: { snow: 1, op: TX('Kyiv, winter 3', 'Kiev, inverno 3'), light: 'notte', tu: 'u_su25', az: 40, el: 42, sun: [.2, .25, .36], sky: [.15, .19, .3], gnd: [.1, .12, .19], cloud: 0x3a4d6c, hor: 0x32486a, fogSun: 0x64809f, zen: 0x080e24, fog: 6.8e-5, night: 1, sea: 0x34597a, riv: 0x35526a }
  };
  /* what the fixed places are called in the three theatres; the map underneath is the same */
  const THEATRE = [{ city: 'Gia Lâm', us: 'Nakhon Phanom', vp: 'Vinh', gl: TX('Gia Lâm Base', 'Base Gia Lâm'), foe: 'VPAF' }, { city: 'Baghdad', us: 'Al Jaber', vp: 'Tallil', gl: 'Al Rasheed', foe: 'IRAQ' }, { city: TX('Kyiv', 'Kiev'), us: 'Belgorod', vp: 'Uman', gl: 'Boryspil', port: 'Odessa', foe: 'UKRAINE' }];
  /* which theatre a year belongs to: 0 Vietnam, 1 Iraq, 2 Ukraine. W.iraq and W.snow say the same of the one being flown; W.modern: jets of today on both sides */
  G.theatreOf = y => G.YEARS[y].snow ? 2 : G.YEARS[y].iraq ? 1 : 0; W.th = 0; W.snow = W.modern = false;
  W.iraq = false; W.theatre = y => { const q = W.th = G.theatreOf(y), n = W.names = THEATRE[q]; W.iraq = q === 1; W.snow = q === 2; W.modern = q > 0; CITY.name = n.city; for (const k of BK) BASE[k].name = n[k]; return q; };

  /* ---------- layout: a long strip of country, 27 km across and 68 from end to end, with coarser land all round it ---------- */
  const CELL = 160, OUT = 20, GR = 1.13; W.MID = -2750;     // MID: the z of the middle of the strip
  const line = (inn, mid) => {
    const c = inn + OUT, n = 2 * c, IW = inn * CELL, A = new Float32Array(n + 1);
    for (let i = 0; i <= n; i++) { const k = i - c, a = Math.abs(k); A[i] = mid + Math.sign(k) * (a <= inn ? a * CELL : IW + CELL * GR * (GR ** (a - inn) - 1) / (GR - 1)); }
    const at = v => { v -= mid; const a = Math.abs(v); let i = a < IW ? Math.floor(v / CELL) : Math.log(1 + (a - IW) * (GR - 1) / (CELL * GR)) / Math.log(GR); if (a >= IW) i = v > 0 ? inn + Math.floor(i) : -inn + Math.ceil(-i) - 1; return U.clamp(i + c, 0, n - 1); };
    return { A, n, at };
  };
  const GX = line(84, 0), GZ = line(214, W.MID), AX = GX.A, AZ = GZ.A, NX = GX.n, NZ = GZ.n, idx = GX.at, idz = GZ.at;
  /* how far from an airfield the other side's guns and missiles have to stay, m */
  W.FAR = 10000;
  /* soft limits of the combat area, half width and half length */
  const BX = W.BX = 16500, BZ = W.BZ = 38500;
  W.out = (x, z, m = 0) => Math.abs(x) > BX - m || Math.abs(z - W.MID) > BZ - m;
  /* the way back in from beyond the edge, and whether somebody is still flying away from it */
  W.inward = (x, z) => [U.clamp(x, -BX + 6000, BX - 6000), U.clamp(z, W.MID - BZ + 6000, W.MID + BZ - 6000)];
  W.leaving = p => { const [x, z] = W.inward(p.pos.x, p.pos.z); return (x - p.pos.x) * p.vel.x + (z - p.pos.z) * p.vel.z < 0; };

  /* ---------- what never changes: Nakhon Phanom in the south-west, Vinh half way up on the coast, Gia Lam far to the north with its rail yard ---------- */
  const CITY = W.CITY = { x: 700, z: -30000, rx: 2350, rz: 1850, y: 11, name: 'Gia Lâm' };
  const BASE = W.BASE = {
    us: { x: -8000, z: 25000, y: 26, name: 'Nakhon Phanom', out: 0, side: 'us' },
    vp: { x: 6200, z: 1500, y: 14, name: 'Vinh', out: Math.PI, side: 'vp' },
    gl: { x: 3200, z: CITY.z + 5200, y: 12, name: TX('Gia Lâm Base', 'Base Gia Lâm'), out: Math.PI, side: 'vp' }       // south of the city: only the player starts here
  };                                                   // out: heading aircraft take off on
  const BK = ['us', 'vp', 'gl']; for (const k of BK) { const b = BASE[k], e = k === 'us' ? 1 : -1; b.pads = [-330, -210, 210, 330, -90, 90, -450, 450].map(z => [b.x + e * 115, b.z + z]); b.pad = b.pads[1]; }     // helicopter pads between runway and taxiway
  W.YARD = { x: CITY.x + 2600, z: CITY.z - 2500 };
  const FIXED = [[BASE.us.x, BASE.us.z, 1150, 2000, BASE.us.y, 900], [BASE.vp.x, BASE.vp.z, 1150, 1950, BASE.vp.y, 800], [BASE.gl.x, BASE.gl.z, 1150, 1950, BASE.gl.y, 800], [W.YARD.x, W.YARD.z, 700, 380, 13, 400]];

  /* ---------- everything else is rolled from a seed ---------- */
  let gen = null, PADS = [], KARST = [], RIV = [];
  /* Ukraine has a second, smaller city on the sea (W.PORT, null elsewhere). Its streets follow the shore: off is how far inland the middle of it lies */
  let PORT = W.PORT = null; const portD = (x, z) => { const P = PORT, q = (z - P.z) / P.rz; return q > 2.2 || q < -2.2 ? 9 : Math.hypot((x - coast(z) + P.off) / P.rx, q); };
  const cityD = W.cityD = (x, z) => { const d = Math.hypot((x - CITY.x) / CITY.rx, (z - CITY.z) / CITY.rz); return PORT ? Math.min(d, portD(x, z)) : d; };
  const inPad = W.pads = (x, z, m = 0) => PADS.some(p => Math.abs(x - p[0]) < p[2] + m && Math.abs(z - p[1]) < p[3] + m);
  const coast = W.coast = z => gen.cx + gen.ca * (U.noise(z / 5200 + gen.o[0], 3.7) - .5) + gen.cb * (U.noise(z / 1700 + gen.o[1], 9.1) - .5);
  /* how far the nearest bank is, up to four kilometres. The rivers run from west to east, so only the stretch around x is looked at */
  const seg = (a, b, x, z) => { const ex = b[0] - a[0], ez = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez || 1))), dx = x - a[0] - ex * t, dz = z - a[1] - ez * t; return dx * dx + dz * dz; };
  W.riverDist = (x, z) => {
    let out = 4000; W.riverW = 0; for (const r of RIV) {
      if (!r.box) { r.box = [1e9, -1e9]; for (const q of r.p) { r.box[0] = Math.min(r.box[0], q[1]); r.box[1] = Math.max(r.box[1], q[1]); } r.east = r.p.every((q, i) => !i || q[0] >= r.p[i - 1][0]); }
      const cap = out + r.w / 2; if (z < r.box[0] - cap || z > r.box[1] + cap) continue; const p = r.p, n = p.length; let d = cap * cap;
      if (r.east) { let lo = 0, hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (p[m][0] < x) lo = m; else hi = m; } for (let i = lo; i >= 0; i--) { const q = x - p[i + 1][0]; if (q > 0 && q * q > d) break; d = Math.min(d, seg(p[i], p[i + 1], x, z)); } for (let i = lo + 1; i < n - 1; i++) { const q = p[i][0] - x; if (q > 0 && q * q > d) break; d = Math.min(d, seg(p[i], p[i + 1], x, z)); } }
      else for (let i = 0; i < n - 1; i++) d = Math.min(d, seg(p[i], p[i + 1], x, z));
      d = Math.sqrt(d) - r.w / 2; if (d < out) { out = d; W.riverW = r.w; }
    } return out;
  };
  /* keeps the land gentle around the city and along both runways */
  const calm = (x, z) => { let k = U.smooth(1.1, 2.1, cityD(x, z)); for (const s of BK) { const b = BASE[s]; k = Math.min(k, U.smooth(.5, 1.2, Math.hypot((x - b.x) / 3400, (z - b.z) / 6000))); } return k; };
  /* open country, before pads and river beds */
  const land = (x, z, rd) => {
    const o = gen.o, c = calm(x, z), u = x * gen.co - z * gen.si, v = x * gen.si + z * gen.co;
    let h = 13 + 34 * U.fbm(x / 3800 + o[2], z / 3800 + o[3], 3);
    const m = U.smooth(gen.mT, gen.mT + .3, U.fbm(x / 9500 + o[4], z / 9500 + o[5], 2)) + gen.mB * U.smooth(-3000, -13000, x) + gen.mN * U.smooth(CITY.z - 5000, CITY.z - 12000, z) * U.smooth(9000, 2000, x);
    const ridge = 1 - Math.abs(U.fbm(u / gen.mF + o[6], v / (gen.mF * gen.mS) + o[7], 4) * 2 - 1);
    h += c * Math.min(1.25, m) * (ridge ** 3 * 1750 * gen.mA + 60);
    h += c * Math.max(0, U.fbm(x / 2900 + o[8], z / 2900 + o[9], 4) - .52) * 1500 * gen.hB;
    if (W.iraq) h += c * 30 * (1 - Math.abs(U.fbm(u / 2100 + o[1], v / 760 + o[0], 2) * 2 - 1)) ** 3;      // dunes
    if (rd < 3800) h = U.lerp(12 + 9 * U.noise(x / 500, z / 500), h, U.smooth(120, 3800, rd) ** .8);
    h = U.lerp(h, CITY.y, 1 - U.smooth(1, 1.5, cityD(x, z)));
    return U.lerp(h, -46, U.smooth(coast(z) - 350, coast(z) + 900, x));
  };
  const rawHeight = (x, z, rd) => {
    let h = land(x, z, rd);
    for (const l of gen.lakes) { const dx = x - l[0], dz = z - l[1], R = l[2] * 2.4; if (dx > R || dx < -R || dz > R || dz < -R) continue; const d = Math.sqrt(dx * dx + dz * dz); if (d < R) h = U.lerp(-13, U.lerp(13, h, U.smooth(l[2] * 1.2, l[2] * 2.4, d)), U.smooth(l[2] * .7, l[2] * 1.15, d)); }
    for (const k of KARST) { const dx = x - k[0], dz = z - k[1], R = k[2] * 1.7; if (dx > R || dx < -R || dz > R || dz < -R) continue; const d = Math.sqrt(dx * dx + dz * dz); if (d < R) { const f = U.lerp(k[3], k[4], U.smooth(k[2] * .35, k[2] * 1.7, d)); if (f > h) h = f; } }
    for (const p of PADS) {
      const dx = Math.max(0, Math.abs(x - p[0]) - p[2]), dz = Math.max(0, Math.abs(z - p[1]) - p[3]); if (dx > p[5] || dz > p[5]) continue; const d = Math.sqrt(dx * dx + dz * dz);
      if (d < p[5]) h = U.lerp(h, p[4], 1 - U.smooth(0, p[5], d));
    }
    /* a clear way in and out of both runways: along the centre line the land rises no steeper than five degrees */
    for (const e of BK) { const b = BASE[e], q = Math.abs(z - b.z) - 1800, w = Math.abs(x - b.x); if (q > 0 && q < 9000 && w < 1800) { const cap = b.y + 14 + q * .08; if (h > cap) h = U.lerp(h, cap, (1 - U.smooth(480, 1800, w)) * (1 - U.smooth(6200, 9000, q))); } }
    if (rd < 210) h = U.lerp(h, -15, 1 - U.smooth(-60, 190, rd));
    return h;
  };
  const roll = seed => {
    const r = U.rng(seed * 7919 + 13), R = (a, b) => a + r() * (b - a), an = R(0, Math.PI);
    gen = W.gen = { seed, r, o: Array.from({ length: 12 }, () => r() * 400), cx: R(8900, 10800), ca: R(1200, 3600), cb: R(400, 1300), mA: R(.5, 1.15), mF: R(5000, 7800), mS: R(.55, 1.5), mT: R(.36, .52), mB: R(.1, .7), mN: R(0, .6), hB: R(.55, 1.35), co: Math.cos(an), si: Math.sin(an), lakes: [], hue: r() * 900 | 0 }; if (W.modern) { gen.mA *= .34; gen.hB *= W.snow ? .45 : .3; gen.mB *= .3; gen.mN *= .3; }
    PADS = FIXED.slice(); KARST = []; RIV = W.rivers = []; PORT = W.PORT = null;
    /* the big river always crosses the city, then wanders off as it likes */
    const C = CITY, A = BASE.us, V = BASE.vp, Z0 = W.MID - BZ, Z1 = W.MID + BZ;
    const mid = [[-3400, -1650], [-1900, -1000], [-500, -520], [800, -200], [2600, -250], [3700, -450]].map(q => [C.x + q[0], C.z + q[1]]), west = [], east = []; let [x, z] = mid[0];
    while (x > -30000) { x -= R(2900, 4800); z = U.clamp(z + R(-2300, 1900), C.z - 9000, C.z + 1900); west.unshift([x, z]); }
    [x, z] = mid[5]; while (x < coast(z) + 5500) { x += R(1900, 2700); z = U.clamp(z + R(-1300, 1100), C.z - 4300, C.z + 1500); if (Math.abs(x - W.YARD.x) < 2400) z = Math.max(z, C.z - 1000); east.push([x, z]); }
    RIV.push({ p: U.spline([...west, ...mid, ...east], 7), w: 430, red: 1 });
    /* a second one runs between the two camps, a third half way between Vinh and the city */
    const p2 = []; z = R(10500, 15000); for (x = -30000; x < 16500; x += R(2800, 4300)) { const lo = Math.abs(x - V.x) < 3600 ? V.z + 6500 : x < -12500 ? 5000 : 8200, hi = Math.abs(x - A.x) < 4200 ? A.z - 7000 : A.z - 5500; z = U.clamp(z + R(-1700, 1700), lo, hi); p2.push([x, z]); }
    RIV.push({ p: U.spline(p2, 7), w: R(250, 360), red: 0 });
    const p3 = []; z = R(-16500, -12000); for (x = -30000; x < 16500; x += R(2800, 4300)) { z = U.clamp(z + R(-1700, 1700), -19500, V.z - 10000); p3.push([x, z]); }
    RIV.push({ p: U.spline(p3, 7), w: R(250, 330), red: 0 });
    /* Odessa: on the shore between Uman and Boryspil, as far as it can be from the mouth of the third river */
    if (W.snow) { let bs = -1e9, bz = -6000; for (let q = -16500; q <= -5000; q += 250) { let m = 2600; for (const dz of [-1500, -750, 0, 750, 1500]) for (const dx of [-1500, -750, 0]) m = Math.min(m, W.riverDist(coast(q + dz) + dx, q + dz)); m -= Math.abs(q + 10500) * .04; if (m > bs) { bs = m; bz = q; } } PORT = W.PORT = { x: coast(bz) - 750, z: bz, rx: 1050, rz: 1500, off: 750, y: CITY.y, name: W.names.port }; }
    /* sometimes a tributary comes down to the second */
    if (r() < .7) for (let t = 0; t < 30; t++) {
      const sx = R(-13000, 2500), sz = R(-2500, 5000), k = RIV[1].p.reduce((a, q) => Math.abs(q[0] - sx - 2600) < Math.abs(a[0] - sx - 2600) ? q : a), q = [[sx, sz]]; for (let i = 1; i < 5; i++) q.push([U.lerp(sx, k[0], i / 5) + R(-700, 700), U.lerp(sz, k[1], i / 5) + R(-400, 400)]); q.push(k);
      if (q.every(e => cityD(e[0], e[1]) > 1.7 && FIXED.every(f => Math.hypot(e[0] - f[0], e[1] - f[1]) > 3200))) { RIV.push({ p: U.spline(q, 6), w: R(150, 210), red: 0 }); break; }
    }
    /* flat ground for the plants and depots, wherever the land allows */
    const place = (x0, x1, z0, z1, hw, hd, soft, ok) => {
      let best = null, bs = 1e9; for (let t = 0; t < 160; t++) {
        const px = R(x0, x1), pz = R(z0, z1), m = Math.max(hw, hd); if (cityD(px, pz) < 1.55 || px > coast(pz) - hw - 800 || PADS.some(p => Math.abs(px - p[0]) < hw + p[2] + 900 && Math.abs(pz - p[1]) < hd + p[3] + 900)) continue;
        if (BK.some(s => Math.abs(px - BASE[s].x) < 1500 && Math.abs(pz - BASE[s].z) < 5200)) continue; const rd = W.riverDist(px, pz); if (rd < m + 380 || (ok && !ok(px, pz))) continue;
        const hs = [[0, 0], [-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => land(px + i * hw, pz + j * hd, W.riverDist(px + i * hw, pz + j * hd))), lo = Math.min(...hs), hi = Math.max(...hs), s = hi - lo + Math.max(0, hi - 120) * .6; if (s < bs) { bs = s; best = [px, pz, hw, hd, U.clamp((lo + hi) / 2, 10, 260), soft]; } if (bs < 25) break;
      }
      if (!best) { let q = [R(x0, x1), R(z0, z1)]; for (let t = 0; ok && t < 4000 && !ok(q[0], q[1]); t++) q = [R(x0, x1), R(z0, z1)]; best = [q[0], q[1], hw, hd, 14, soft]; } PADS.push(best); return { x: best[0], z: best[1] };
    };
    const nearCity = (x, z) => Math.hypot(x - CITY.x, z - CITY.z) < 8200;
    gen.plant = place(C.x - 8200, C.x + 4500, C.z - 7000, C.z + 4600, 420, 360, 420, nearCity); gen.refinery = place(C.x - 8200, C.x + 6800, C.z - 7000, C.z + 4600, 480, 420, 420, nearCity);
    const from = (o, x, z) => Math.hypot(x - o.x, z - o.z);
    gen.ammo = place(-12500, 3500, A.z - 10500, A.z + 3400, 420, 360, 480); gen.fuel = place(-12500, 3500, A.z - 10500, A.z + 3400, 420, 360, 480); gen.fort = place(-11500, -1500, 5500, 13500, 520, 420, 650, (x, z) => from(V, x, z) > W.FAR + 600);
    /* the two columns, each on its own side of the front: never within W.FAR of the other side's airfield. The northern one is within reach of the helicopters at LZ Charlie (the fort), the American one of the Hinds of Vinh */
    gen.trail = place(-12800, 4500, V.z - 7000, 9000, 330, 190, 420, (x, z) => { const d = from(gen.fort, x, z); return d > 6800 && d < 10500 && z < gen.fort.z - 2500 && from(A, x, z) > W.FAR + 2500 && from(V, x, z) > 3500; });
    gen.column = place(-8000, 8500, V.z + 8500, A.z - 4500, 330, 190, 420, (x, z) => { const d = from(V, x, z); return d > W.FAR + 600 && d < 15500 && from(A, x, z) > 4500 && from(gen.trail, x, z) > 6800 && x < coast(z) - 900; });
    gen.fleet = { x: 0, z: R(C.z - 1500, C.z + 4500) }; gen.fleet.x = Math.min(14800, coast(gen.fleet.z) + R(2600, 4200));      // in the gulf, off Gia Lam
    /* the desert's own targets: oil fields, launchers, plants, bunkers */
    gen.oil = []; gen.more = []; if (W.modern) { const wide = (x, z) => x < coast(z) - 1300 && from(gen.fort, x, z) > 6800; if (W.iraq) for (const [z0, z1] of [[C.z - 6500, C.z - 1500], [-24500, -17500], [-15500, -8000], [-6500, 5500]]) gen.oil.push(place(-12500, 7500, z0, z1, 460, 380, 420, wide)); for (const [z0, z1] of [[C.z - 7000, C.z + 5500], [-23500, -12000], [-13000, -1500], [V.z - 3500, V.z + 5200]]) gen.more.push(place(-12800, 5500, z0, z1, 380, 320, 420, wide)); }
    /* Ukraine: the nuclear power plant, alone in the plain, far enough from the landing zones for its guns to stand all round it; where the ground is low, a cooling pond beside it */
    gen.nuke = null; if (PORT) { const n = gen.nuke = place(-10500, 4500, -20500, -4000, 620, 460, 520, (x, z) => from(gen.fort, x, z) > 8000 && from(V, x, z) > 4800 && from(BASE.gl, x, z) > 5500 && from(PORT, x, z) > 5500 && from(gen.trail, x, z) > 3200 && gen.more.every(o => from(o, x, z) > 3000)), y = PADS[PADS.length - 1][4]; if (y < 60) for (const [dx, dz] of [[0, -1250], [0, 1250], [-1450, 0], [1450, 0]]) { const lx = n.x + dx, lz = n.z + dz; if (W.riverDist(lx, lz) > 700 && cityD(lx, lz) > 1.6 && PADS.slice(0, -1).every(p => Math.abs(lx - p[0]) > p[2] + 1100 || Math.abs(lz - p[1]) > p[3] + 1100)) { gen.lakes.push([lx, lz, 400]); break; } } }
    const free = (x, z, m) => cityD(x, z) > 1.5 && W.riverDist(x, z) > m && !inPad(x, z, m + 900) && x < coast(z) - m - 400 && calm(x, z) > .25;
    for (let i = 0, n = 1 + r() * 6 | 0; i < n; i++) for (let t = 0; t < 40; t++) { const lx = R(-13000, 7000), lz = R(Z0 + 4000, Z1 - 5000), lr = R(260, 760); if (free(lx, lz, lr * 1.3)) { gen.lakes.push([lx, lz, lr]); break; } }
    /* limestone towers: always some at sea, now and then a group among the paddies */
    for (const [a, b] of [[C.z - 5000, V.z - 5000], [V.z - 2000, A.z]]) { const cz = R(a, b), sp = R(1600, 3400), n = 8 + r() * 15 | 0; for (let i = 0; i < n; i++) { const kz = cz + (r() + r() - 1) * sp, kx = coast(kz) + 900 + r() * 4200; if (Math.hypot(kx - gen.fleet.x, kz - gen.fleet.z) > 1500 && Math.hypot(kx - V.x, kz - V.z) > 3000) KARST.push([kx, kz, R(170, 400), R(190, 570), -46]); } }
    for (let g = 0, n = r() * 5 | 0; g < n; g++) for (let t = 0; t < 40; t++) { const kx = R(-12500, 6500), kz = R(Z0 + 4000, Z1 - 5000); if (!free(kx, kz, 1500)) continue; for (let i = 0, q = 4 + r() * 8 | 0; i < q; i++) KARST.push([kx + (r() - .5) * 2600, kz + (r() - .5) * 2600, R(150, 300), R(120, 330), 8]); break; }
    if (W.modern) KARST.length = 0; if (W.iraq) gen.lakes.length = 0;
    /* the helicopters' own ship, off the southern coast and well away from the carrier; its place comes from separate dice */
    { const q = U.rng(seed * 131 + 7), z = 6500 + q() * 8000; gen.lha = { x: Math.min(14600, coast(z) + 2500 + q() * 900), z }; const l = gen.lha; KARST = KARST.filter(k => Math.hypot(k[0] - l.x, k[1] - l.z) > 1500); }
    /* three landing zones among the southern hills, for helicopters only */
    gen.lz = [['LZ Alpha', gen.ammo], ['LZ Bravo', gen.fuel], ['LZ Charlie', gen.fort]].map(([name, p]) => ({ name, x: p.x, z: p.z, y: 0, out: 0, side: 'us', pads: [[-42, 34], [42, 34], [-42, -40], [42, -40], [0, 34], [0, -40], [-42, -88], [42, -88]].map(d => [p.x + d[0], p.z + d[1]]) }));
    /* villages */
    gen.villages = []; for (let i = 0; i < 170 && gen.villages.length < (W.iraq ? 13 : 21); i++) { const vx = R(-13000, 8500), vz = R(Z0 + 4500, Z1 - 4500); if (free(vx, vz, 380) && gen.villages.every(v => Math.hypot(v.x - vx, v.z - vz) > 2200) && land(vx, vz, W.riverDist(vx, vz)) < 110) gen.villages.push({ x: vx, z: vz, n: 7 + r() * 13 | 0 }); }
  };

  const NW = NX + 1, HT = new Float32Array(NW * (NZ + 1)), RD = new Float32Array(HT.length);
  const sculpt = () => { for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const k = j * NW + i, rd = RD[k] = W.riverDist(AX[i], AZ[j]); HT[k] = rawHeight(AX[i], AZ[j], rd); } };

  /* exact height of the drawn surface */
  W.height = (x, z) => {
    const i = idx(x), j = idz(z), u = U.clamp((x - AX[i]) / (AX[i + 1] - AX[i]), 0, 1), v = U.clamp((z - AZ[j]) / (AZ[j + 1] - AZ[j]), 0, 1), o = j * NW + i;
    const a = HT[o], b = HT[o + 1], c = HT[o + NW], d = HT[o + NW + 1];
    if ((i + j) & 1) return u + v < 1 ? a + u * (b - a) + v * (c - a) : d + (1 - u) * (c - d) + (1 - v) * (b - d);
    return v > u ? a + v * (c - a) + u * (d - c) : a + u * (b - a) + v * (d - b);
  };
  /* the same for any point, past the grid too: the land rolled from the seed that outer draws there, with its lakes */
  W.wild = (x, z) => {
    const x0 = AX[0], x1 = AX[NX], z0 = AZ[0], z1 = AZ[NZ]; if (x >= x0 && x <= x1 && z >= z0 && z <= z1) return W.height(x, z); let h = land(x, z, 4000);
    if (!W.iraq) { const l = U.fbm(x / 6500 + gen.o[2], z / 6500 + gen.o[5], 2); if (l < .36) h = U.lerp(h, -20, U.smooth(.36, .28, l) * U.smooth(0, 5000, Math.max(x0 - x, x - x1, z0 - z, z - z1))); } return h;
  };
  /* the carrier's flight deck counts as ground while she floats. cat: where the catapult takes hold of an aircraft */
  W.WIRES = [96, 76, 56, 36]; const DECK = 12.6; W.deck = (x, z) => { const s = W.carrier; if (!s || !s.alive) return 0; const dx = x - s.x, dz = z - s.z; return dz > -163 && dz < 159 && ((dx > -23 && dx < 23) || (dx > -35 && dx < 31 && dz > -50 && dz < 70)) ? DECK : 0; };
  /* the second ship, a flat deck without catapult: helicopters only */
  const LDECK = 15; W.lhaDeck = (x, z) => { const s = W.lha; if (!s || !s.alive) return 0; const dx = x - s.x, dz = z - s.z; return dx > -19 && dx < 19 && dz > -126 && dz < 126 ? LDECK : 0; }; W.LSPOTS = [-88, -44, 0, 44, 88]; W.lhaPad = i => W.lha && W.lha.alive ? { x: W.lha.x - 5, y: LDECK, z: W.lha.z + W.LSPOTS[i] } : null;
  W.cat = () => W.carrier && W.carrier.alive ? { x: W.carrier.x - 5, y: DECK, z: W.carrier.z - 48 } : null;
  /* the paved surfaces lie a little above the land (strip in 05-sites): how much, here. The wheels stand on them, not in them */
  const slab = (dx, dz, w, l, h) => { const d = Math.max(Math.abs(dx) - w, Math.abs(dz) - l); return d <= 0 ? h : d < 2.5 ? h * (1 - d / 2.5) : 0; };
  W.skin = (x, z) => {
    for (const s of BK) {
      const b = BASE[s], e = s === 'us' ? 1 : -1, dx = (x - b.x) * e, dz = z - b.z; if (dx < -40 || dx > 610 || Math.abs(dz) > 1565) continue;
      let h = Math.max(slab(dx, dz, 37, 1560, .8), slab(dx - 230, dz, 16, 1480, .7), slab(dx - 440, dz, 165, 950, .6)); for (const q of [-1450, -500, 500, 1450]) h = Math.max(h, slab(dx - 115, dz - q, 115, 16, .7));
      if (dx > 90 && dx < 220) for (const p of b.pads) h = Math.max(h, slab(x - p[0], z - p[1], 18, 18, .8), slab(dx - 173, z - p[1], 41, 7, .7)); return h;
    }
    const L = gen && gen.lz && W.lzAt(x, z); if (!L) return 0; let h = slab(x - L.x, z - L.z, 118, 108, .45); if (L.pads) for (const p of L.pads) h = Math.max(h, slab(x - p[0], z - p[1], 14, 14, .8)); return h;
  };
  W.ground = (x, z) => Math.max(0, W.height(x, z) + W.skin(x, z), W.deck(x, z), W.lhaDeck(x, z));    // land, paving, water surface or deck
  W.isWater = (x, z) => W.height(x, z) < 0 && !W.deck(x, z) && !W.lhaDeck(x, z);
  /* where an aircraft belongs: the ship for those who fly from her, as long as she is afloat, otherwise the airfield */
  W.homeOf = p => { if (p.T.heli) return W.heliHome(p.side, p.pos); const s = W.carrier; return p.naval && s && s.alive ? { x: s.x, z: s.z, y: DECK, name: W.placeName('Yankee Station'), out: 0, ship: true } : W.nearBase(p.side, p.pos); };
  /* the airfield of that side closest to a point: the North has two */
  W.nearBase = (side, q) => side === 'vp' && Math.abs(q.z - BASE.gl.z) < Math.abs(q.z - BASE.vp.z) ? BASE.gl : BASE[side];

  /* a helicopter has more places to go: the airfields, and for the Americans the landing zones and the LHA Carrier too */
  W.heliHome = (side, q) => { let b = W.nearBase(side, q), d = Math.hypot(b.x - q.x, b.z - q.z); if (side === 'us') { const s = W.lha; for (const o of (gen ? gen.lz : []).concat(s && s.alive ? { x: s.x, z: s.z, y: LDECK, name: W.placeName('LHA Carrier'), out: 0, ship: true } : [])) { const e = Math.hypot(o.x - q.x, o.z - q.z); if (e < d) { d = e; b = o; } } } return b; };
  W.lzAt = (x, z) => gen && gen.lz.find(o => Math.abs(x - o.x) < 190 && Math.abs(z - o.z) < 170);
  W.baseAt = (x, z) => { if (W.deck(x, z) || W.lhaDeck(x, z) || W.lzAt(x, z)) return 'us'; for (const s of BK) { const b = BASE[s]; if (Math.abs(x - b.x) < 1100 && Math.abs(z - b.z) < 1950) return b.side; } return null; };
  /* taxiways and flight line */
  W.apron = (x, z) => { for (const s of BK) { const b = BASE[s], e = s === 'us' ? 1 : -1, q = (x - b.x) * e; if (Math.abs(z - b.z) < 1560 && ((q > 212 && q < 248) || (q > 60 && q < 175 && W.padAt(x, z)))) return b.side; if (Math.abs(z - b.z) < 950 && q > 270 && q < 610) return b.side; } return null; };
  W.padAt = (x, z) => { for (const s of BK) if (BASE[s].pads.some(p => Math.abs(x - p[0]) < 19 && Math.abs(z - p[1]) < 19)) return BASE[s].side; return null; };
  W.onRunway = (x, z) => { for (const s of BK) { const b = BASE[s]; if (Math.abs(x - b.x) < 48 && Math.abs(z - b.z) < 1560) return b.side; } return null; };

  /* ---------- build ---------- */
  W.build = scene => {
    const env = G.env; let shore = null;
    W.scene = scene;
    const flat = W.matFlat = G.mat({}), inst = G.mat({}), hot = inst, decal = G.mat({ offset: -3, sense: 'road', road: 1 }), dbl = G.mat({ double: true }), gl = G.mat({ gloss: 1 });
    const wr = G.mat({ gloss: 1, burnt: 1 }); decal.depthWrite = false; W.matGloss = () => gl; W.matWreck = () => wr; const dm = G.mat({ gloss: 1, double: true }); W.matDoor = () => dm; const rd = G.mat({ gloss: 1 }); rd.uniforms.uTint.value = .8; W.matRed = () => rd;      // enemies seen by the SR-71

    /* terrain in 8 by 18 chunks */
    const CH = 26, chunks = [], grn = {
      pad: [0x7fae4b, 0x93ba58, 0xaebf5f, 0x6b9c46, 0xc6bb68, 0x5f9150, 0x8fae7a], jun: [0x3d7238, 0x33652f, 0x4a8040, 0x2f5c31, 0x44763a],
      mou: [0x5a7a48, 0x6a8350, 0x7b8a62, 0x8b8d78, 0x9a968a], sand: [0xdccb93, 0xd2be86], city: [0xb4a88e, 0xa79c84, 0xbdb097, 0x9d957f], bed: [0x8c7350, 0x7d6748], base: [0x9aa56a, 0xa3ad72, 0x8f9a62]
    };
    const dry = {
      dune: [0xd9bd84, 0xd1b278, 0xe0c78f, 0xc9aa6e, 0xd6b67c, 0xceb07a, 0xdcc18c], jun: [0xc79f64, 0xbc935a, 0xcda86d, 0xb48a54, 0xc19a62], mou: [0x9c7852, 0x8f6d4a, 0xab8763, 0x7f6247, 0xb59473],
      sand: [0xe0d09c, 0xd6c48d], city: [0xc9b48c, 0xbfa97f, 0xd2bf98, 0xb8a379], bed: [0x9a8258, 0x8a744e], base: [0xc2a878, 0xcab183, 0xb89e6e], oasis: [0x98994f, 0x868d49, 0xb0a764]
    };
    /* Ukraine: snow over everything. Fields still show as squares, forests as darker ground, the city as trodden grey */
    const ice = {
      pad: [0xe6ecf0, 0xdde5eb, 0xeff3f5, 0xd6dfe6, 0xe9eef0, 0xdfe5e4, 0xe3e6e2], jun: [0xc3ced4, 0xb9c5cb, 0xcbd5da, 0xb2bfc5, 0xc7d0d2], mou: [0xc9d2d8, 0xaeb8bf, 0xd9e0e5, 0x99a3aa, 0xe6ebee],
      sand: [0xdce5ea, 0xd3dde3], city: [0xb4babf, 0xa9b0b6, 0xc3c9cd, 0x9ea5ab], bed: [0xa9bac4, 0x9fb1bc], base: [0xd2d9de, 0xc8d0d6, 0xdbe1e5]
    };
    /* Iraq: dunes and bare rock, with a thread of green along the rivers */
    const dryCol = (x, h, z, ny, r, rd, P) => h < 1.5 ? P(dry.bed, r) : h < 7 && rd > 260 ? P(dry.sand, r) : cityD(x, z) < 1.04 ? P(dry.city, r) : inPad(x, z, 60) ? P(dry.base, r) : h > 420 || ny < .8 ? P(dry.mou, r) : rd < 230 && h < 40 && U.noise(x / 700 + gen.o[10], z / 700) > .42 ? P(dry.oasis, r) : h > 75 || ny < .975 ? P(dry.jun, r) : P(dry.dune, U.clamp(U.noise(x / 1300 + gen.o[10], z / 420 + gen.o[11]) * .8 + r * .25, 0, .99));
    const triCol = (x, h, z, ny, i, j, t, rd) => { const pal = W.snow ? ice : grn;
      const r = U.hash(i * 2 + t + gen.hue, j), P = (a, k) => a[Math.min(a.length - 1, k * a.length | 0)];
      if (W.iraq) return dryCol(x, h, z, ny, r, rd, P);
      if (h < 1.5) return P(pal.bed, r);
      if (h < 7 && rd > 260) return P(pal.sand, r);
      if (rd < 95 && h < 14) return P(pal.sand, r * .99);
      if (cityD(x, z) < 1.04) return P(pal.city, r);
      if (inPad(x, z, 60)) return P(pal.base, r);
      if (h > 520 || ny < .74) return P(pal.mou, U.clamp((h - 250) / 1500 + r * .3, 0, .99));
      if (h > 62 || ny < .955) return P(pal.jun, r);
      /* paddies: square fields a few cells wide */
      const f = U.hash((i >> 1) + 900 + gen.hue, (j >> 1) + (U.hash((i >> 2) + gen.hue, j >> 2) > .5 ? 7 : 0));
      return U.noise(x / 1500 + gen.o[10], z / 1500 + gen.o[11]) > .68 ? P(pal.jun, r) : P(pal.pad, f);
    };
    /* every chunk twice: as it is, and at half the detail for when it is far away. The coarse one wears a skirt all round, so that
       no gap shows where it meets a fine neighbour */
    const sheet = (ci, cj, st) => {
      const M = CH / st, n = M * M * 6 + (st > 1 ? M * 24 : 0), pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), col = new Uint8Array(n * 4), g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(col, 4, true));
      const fill = paint => {
        let o = 0; const tri = (p, q, r, x, y, z, k3) => { for (const v of [p, q, r]) { pos[o * 3] = v[0]; pos[o * 3 + 1] = v[1]; pos[o * 3 + 2] = v[2]; nor[o * 4] = x * 127; nor[o * 4 + 1] = y * 127; nor[o * 4 + 2] = z * 127; if (k3) for (let m = 0; m < 3; m++) col[o * 4 + m] = k3[m] * 255; o++; } };
        for (let b = 0; b < M; b++) for (let a = 0; a < M; a++) {
          const i = ci * CH + a * st, j = cj * CH + b * st, k = j * NW + i, dn = NW * st;
          const A = [AX[i], HT[k], AZ[j]], B = [AX[i + st], HT[k + st], AZ[j]], C = [AX[i], HT[k + dn], AZ[j + st]], D = [AX[i + st], HT[k + dn + st], AZ[j + st]], rd = (RD[k] + RD[k + st] + RD[k + dn] + RD[k + dn + st]) / 4;
          const T = (i + j) / st & 1 ? [[A, C, B], [B, C, D]] : [[A, C, D], [A, D, B]]; let c0 = null;
          for (let t = 0; t < 2; t++) {
            const [p, q, r] = T[t], ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = r[0] - p[0], vy = r[1] - p[1], vz = r[2] - p[2];
            let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.sqrt(x * x + y * y + z * z); x /= l; y /= l; z /= l;
            const k3 = paint ? G.hex(triCol((p[0] + q[0] + r[0]) / 3, (p[1] + q[1] + r[1]) / 3, (p[2] + q[2] + r[2]) / 3, y, i, j, t, rd)) : null; c0 = c0 || k3; tri(p, q, r, x, y, z, k3);
          }
          if (st > 1) { const skirt = (P, Q) => { const h = 60 + Math.hypot(P[0] - Q[0], P[2] - Q[2]) * .3, p = [P[0], P[1] - h, P[2]], q = [Q[0], Q[1] - h, Q[2]]; tri(P, Q, q, 0, 1, 0, c0); tri(P, q, p, 0, 1, 0, c0); }; if (!b) skirt(A, B); if (b === M - 1) skirt(D, C); if (!a) skirt(C, A); if (a === M - 1) skirt(B, D); }
        }
        g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = g.attributes.color.needsUpdate = true;
        if (paint) g.computeBoundingSphere();
      };
      const m = new THREE.Mesh(g, flat); m.matrixAutoUpdate = false; scene.add(m); return { g, m, fill };
    };
    const mk = (ci, cj) => { const L = [sheet(ci, cj, 1), sheet(ci, cj, 2)]; chunks.push({ ci, cj, L, fill: paint => { for (const q of L) q.fill(paint); } }); };
    for (let j = 0; j < NZ / CH; j++) for (let i = 0; i < NX / CH; i++) mk(i, j);
    /* the colour of the ground at a point, as it was painted; nothing on the water or off the map */
    W.tint = (x, z) => { const i = U.clamp(idx(x), 0, NX - 1), j = U.clamp(idz(z), 0, NZ - 1); if (HT[j * NW + i] < 1.5) return null; const c = chunks[(j / CH | 0) * (NX / CH) + (i / CH | 0)], a = c && c.L[0].g.attributes.color.array, o = ((j % CH) * CH + i % CH) * 24; return a && [a[o] / 255, a[o + 1] / 255, a[o + 2] / 255]; };

    /* land and clouds that the haze hides anyway are left out; how far that is depends on how high the eye is */
    W.haze = cam => {
      const a = Math.max(cam.y, 1) / 5200, far = 2.1 / (G.env.uFog.value * (1 - Math.exp(-a)) / a), off = s => Math.hypot(s.center.x - cam.x, s.center.z - cam.z) - s.radius;
      const K = G.env.uCurve.value, sink = s => { if (s.y0 === undefined || s.y0 + s.y1 !== s.center.y) s.y0 = s.center.y; const x = s.center.x - cam.x, z = s.center.z - cam.z; s.y1 = -K * (x * x + z * z); s.center.y = s.y0 + s.y1; };      // on a round world far land lies lower: what decides if it is in the picture goes down with it
      for (const c of chunks) for (const q of c.L) sink(q.g.boundingSphere); for (const m of beyond) sink(m.geometry.boundingSphere); for (const { mesh: m } of W.clouds) if (m.boundingSphere) sink(m.boundingSphere);
      for (const c of chunks) { const d = off(c.L[0].g.boundingSphere), near = d < 9000; c.L[0].m.visible = near; c.L[1].m.visible = !near && d < far; }
      for (const m of beyond) m.visible = off(m.geometry.boundingSphere) < far;
      for (const { mesh: m } of W.clouds) m.visible = !m.boundingSphere || off(m.boundingSphere) < far;
    };

    /* past the drawn map the land goes on, rolled from the same seed: hills, mountains, lakes and sea, and nothing to shoot at. Coarser and
       coarser going out, further than the eye gets from anywhere inside the limit. Along the rim it takes the map's own points, so no seam shows */
    const beyond = [], REACH = 80000;
    const outer = () => {
      for (const m of beyond) { scene.remove(m); m.geometry.dispose(); } beyond.length = 0;
      const x0 = AX[0], x1 = AX[NX], z0 = AZ[0], z1 = AZ[NZ];
      const lines = (A, n) => {
        const l = [[A[0], 0]]; for (let i = 1; i <= n; i++) if (A[i] - l[l.length - 1][0] >= 700 || i === n) l.push([A[i], i]);
        for (let v = A[0], d = 800; A[0] - v < REACH; d *= 1.08) l.unshift([v -= d, -1]); for (let v = A[n], d = 800; v - A[n] < REACH; d *= 1.08) l.push([v += d, -1]); return l;
      };
      const LX = lines(AX, NX), LZ = lines(AZ, NZ), seen = new Map();
      const far = (x, z) => {
        if (x >= x0 && x <= x1 && z >= z0 && z <= z1) return W.height(x, z);
        const k = x + '_' + z; let h = seen.get(k); if (h !== undefined) return h; h = W.wild(x, z);
        seen.set(k, h); return h;
      };
      const blocks = new Map(), pt = (x, z) => [x, far(x, z), z];
      const tri = (l, p, q, r, i, j, t) => {
        if (p[1] < -8 && q[1] < -8 && r[1] < -8) return;      // under the sea: never seen
        let ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = r[0] - p[0], vy = r[1] - p[1], vz = r[2] - p[2];
        let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; if (y < 0) { const s = q; q = r; r = s; x = -x; y = -y; z = -z; }
        const n = Math.sqrt(x * x + y * y + z * z) || 1; x /= n; y /= n; z /= n;
        const k = G.hex(triCol((p[0] + q[0] + r[0]) / 3, (p[1] + q[1] + r[1]) / 3, (p[2] + q[2] + r[2]) / 3, y, i, j, t, 4000));
        for (const v of [p, q, r]) l.push(v[0], v[1], v[2], x, y, z, k[0], k[1], k[2]);
      };
      /* a cell against the rim: a, b its outer corners, c the map's points along the side they share */
      const fan = (l, a, b, c, i, j) => { const m = (c.length - 1) >> 1; for (let k = 0; k < c.length - 1; k++) tri(l, k < m ? a : b, c[k], c[k + 1], i, j, k & 1); tri(l, a, c[m], b, i, j, 1); };
      const span = (L, a, f) => { const c = []; for (let i = L[a][1]; i <= L[a + 1][1]; i++) c.push(f(i)); return c; };
      for (let b = 0; b < LZ.length - 1; b++) for (let a = 0; a < LX.length - 1; a++) {
        const xa = LX[a][0], xb = LX[a + 1][0], za = LZ[b][0], zb = LZ[b + 1][0], inX = xa >= x0 && xb <= x1, inZ = za >= z0 && zb <= z1;
        if (inX && inZ) continue;
        const key = (a >> 4) * 1000 + (b >> 4); let l = blocks.get(key); if (!l) blocks.set(key, l = []);
        if (inZ && xb === x0) fan(l, pt(xa, za), pt(xa, zb), span(LZ, b, j => [x0, HT[j * NW], AZ[j]]), a, b);
        else if (inZ && xa === x1) fan(l, pt(xb, za), pt(xb, zb), span(LZ, b, j => [x1, HT[j * NW + NX], AZ[j]]), a, b);
        else if (inX && zb === z0) fan(l, pt(xa, za), pt(xb, za), span(LX, a, i => [AX[i], HT[i], z0]), a, b);
        else if (inX && za === z1) fan(l, pt(xa, zb), pt(xb, zb), span(LX, a, i => [AX[i], HT[NZ * NW + i], z1]), a, b);
        else { const p = pt(xa, za), q = pt(xb, za), r = pt(xa, zb), s = pt(xb, zb); tri(l, p, r, q, a, b, 0); tri(l, q, r, s, a, b, 1); }
      }
      for (const l of blocks.values()) {
        const n = l.length / 9; if (!n) continue; const pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), col = new Uint8Array(n * 4), g = new THREE.BufferGeometry();
        for (let v = 0; v < n; v++) for (let k = 0; k < 3; k++) { pos[v * 3 + k] = l[v * 9 + k]; nor[v * 4 + k] = l[v * 9 + 3 + k] * 127; col[v * 4 + k] = l[v * 9 + 6 + k] * 255; }
        g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(col, 4, true)); g.computeBoundingSphere();
        const m = new THREE.Mesh(g, flat); m.matrixAutoUpdate = false; scene.add(m); beyond.push(m);
      }
    };

    /* burn (and dig) a circle of ground: nuclear craters */
    W.scorch = (x, z, r, depth) => {
      setTimeout(() => G.fx.stain(x, z, r * .65), 0);      // one black, hot patch, as wide as the explosion (after the crater is dug)
      const i0 = idx(x - r * 1.1), i1 = idx(x + r * 1.1) + 1, j0 = idz(z - r * 1.1), j1 = idz(z + r * 1.1) + 1;
      if (depth) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const d = Math.hypot(AX[i] - x, AZ[j] - z) / (r * .24); if (d < 1.35) { const k = j * NW + i; if (HT[k] > 0) HT[k] = Math.max(2, HT[k] - depth * (1 - Math.min(1, d) ** 2) + (d > .85 && d < 1.35 ? depth * .22 : 0)); }
      }
      for (const c of chunks) {
        if (c.ci * CH > i1 || c.ci * CH + CH < i0 || c.cj * CH > j1 || c.cj * CH + CH < j0) continue;
        c.dirty = true; if (depth) c.fill(false);
        for (const { g } of c.L) {
          const p = g.attributes.position.array, q = g.attributes.color;
          for (let v = 0; v < p.length / 3; v += 3) {
            const mx = (p[v * 3] + p[v * 3 + 3] + p[v * 3 + 6]) / 3, mz = (p[v * 3 + 2] + p[v * 3 + 5] + p[v * 3 + 8]) / 3, d = Math.hypot(mx - x, mz - z) / r;
            if (d > 1.05) continue;
            const k = U.lerp(.2, 1, U.smooth(.35, 1.05, d + (U.hash(v, c.ci * 9 + c.cj) - .5) * .25));
            for (let e = 0; e < 3; e++) { const o = (v + e) * 4; q.array[o] = Math.min(q.array[o] * k + 8 * (1 - k), 255); q.array[o + 1] *= k * .96; q.array[o + 2] *= k * .92; }
          }
          q.needsUpdate = true;
        }
      }
    };

    /* sea and rivers: one sheet at y=0 with moving facets */
    {
      const S = 72, ax = [...Array(S + 1)].map((_, i) => { const k = i / S * 2 - 1; return Math.sign(k) * (Math.abs(k) * 14000 + Math.max(0, Math.abs(k) - .6) ** 2 * 250000); });
      const FAR = [70000, 88000, 108000, 130000, 160000]; for (const v of FAR) { ax.unshift(-v); ax.push(v); } const az = [...FAR].reverse().map(v => W.MID - v); for (let z = W.MID - 48000; z <= W.MID + 48000; z += 800) az.push(z); az.push(...FAR.map(v => W.MID + v)); const SZ = az.length - 1;
      const g = new THREE.BufferGeometry(), p = [], riv = [], off = [], ix = [];
      const SX = ax.length - 1;
      for (let j = 0; j <= SZ; j++) for (let i = 0; i <= SX; i++) { p.push(ax[i], 0, az[j]); riv.push(0); off.push(0); }
      for (let j = 0; j < SZ; j++) for (let i = 0; i < SX; i++) { const a = j * (SX + 1) + i; ix.push(a, a + SX + 1, a + 1, a + 1, a + SX + 1, a + SX + 2); }
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('aRiv', new THREE.BufferAttribute(new Float32Array(riv), 1)); g.setAttribute('aOff', new THREE.BufferAttribute(new Float32Array(off), 1)); g.setIndex(ix);
      shore = () => { const a = g.attributes.aRiv, o = g.attributes.aOff; for (let j = 0, k = 0; j <= SZ; j++) for (let i = 0; i <= SX; i++, k++) { const x = ax[i], z = az[j], c = coast(z); o.array[k] = U.clamp((x - c) / 1000, -9, 9); a.array[k] = x > c + 1800 ? 0 : (1 - U.smooth(c - 1500, c + 1800, x)) * (1 - U.smooth(900, 2300, U.polyDist(RIV[0].p, x, z))); } a.needsUpdate = o.needsUpdate = true; if (W.snow) freeze(); };
      /* the ice, two textures made the first time it snows. uBank: how far the nearest bank is and how wide that river is, over the drawn map. uFloe, a tile that repeats:
         r white cracks, g snow blown over it, b the tone of the bare ice, a how far inside its floe a point is */
      const BW = 200, BH = 460; W.uBank = { value: null }; W.uFloe = { value: null };
      const freeze = () => {
        if (!W.uFloe.value) {
          const N = 512, D = new Uint8Array(N * N * 4), T = [...Array(4096)].map((_, i) => (v => v - Math.floor(v))(Math.sin(i * 127.1 + 3.3) * 43758.5453));
          const at = (x, y, n, k) => T[((((x % n) + n) % n) * 57 + (((y % n) + n) % n) * 131 + k * 977) & 4095];
          const no = (x, y, n, k) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); return U.lerp(U.lerp(at(i, j, n, k), at(i + 1, j, n, k), u), U.lerp(at(i, j + 1, n, k), at(i + 1, j + 1, n, k), u), v); };
          const fb = (u, v, n, k, o) => { let s = 0, a = .5, t = 0; for (let i = 0; i < o; i++) { s += a * no(u * n, v * n, n, k + i); t += a; n *= 2; a *= .55; } return s / t; };
          const cell = (u, v, n, k) => { const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const dx = i + p + at(i + p, j + q, n, k) - x, dy = j + q + at(i + p, j + q, n, k + 1) - y, e = dx * dx + dy * dy; if (e < a) { b = a; a = e; } else if (e < b) b = e; } return Math.sqrt(b) - Math.sqrt(a); };
          for (let j = 0, q = 0; j < N; j++) for (let i = 0; i < N; i++, q += 4) {
            const u = i / N, v = j / N, wx = fb(u, v, 6, 1, 4) - .5, wy = fb(u, v, 6, 9, 4) - .5, tone = fb(u, v, 5, 17, 5);
            const line = (e, w) => Math.max(0, 1 - e / w) ** 1.5, big = line(cell(u + wx * .1, v + wy * .1, 4, 21), .035), fine = line(cell(u + wx * .05, v + wy * .05, 13, 25), .07) * U.smooth(.42, .62, fb(u, v, 4, 31, 3));
            const ridge = line(Math.abs(fb(u, v, 3, 41, 5) - .5), .012) * .8;
            const drift = fb(u + wx * .06, v + wy * .06, 4, 51, 6) * .75 + fb(u * 1, v, 24, 61, 3) * .25;
            D[q] = 255 * Math.min(1, Math.max(big, fine * .75, ridge)); D[q + 1] = 255 * drift; D[q + 2] = 255 * tone; D[q + 3] = 255 * Math.min(1, cell(u + wx * .03, v + wy * .03, 11, 71) * 1.1);
          }
          const t = W.uFloe.value = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
        }
        let t = W.uBank.value; if (!t) { t = W.uBank.value = new THREE.DataTexture(new Uint8Array(BW * BH * 4), BW, BH, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; }
        for (let j = 0, q = 0; j < BH; j++) for (let i = 0; i < BW; i++, q += 4) { const d = W.riverDist(((i + .5) / BW * 2 - 1) * BX, W.MID + ((j + .5) / BH * 2 - 1) * BZ); t.image.data[q] = U.clamp(d + 220, 0, 510) / 2; t.image.data[q + 1] = Math.min(255, W.riverW / 2); } t.needsUpdate = true;
      };
      W.uSea = { value: new THREE.Color() }; W.uRiv = { value: new THREE.Color() };
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
        uniforms: Object.assign({}, env, { uSea: W.uSea, uRiv: W.uRiv, uIce: W.uIce = { value: 0 }, uPlain: W.uPlain = { value: 0 }, uBank: W.uBank, uFloe: W.uFloe }),
        vertexShader: `attribute float aRiv,aOff;varying float vR,vO;varying vec3 vW;void main(){vR=aRiv;vO=aOff;vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
        fragmentShader: `${G.GLSL_LIT} ${G.GLSL_SENSE} ${G.GLSL_HAZE} uniform vec3 uSea,uRiv,uZen;uniform float uTime,uIce,uPlain;uniform sampler2D uBank,uFloe;varying float vR,vO;varying vec3 vW;
        float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
        /* Ukraine: how much ice there is here. Lakes (all water inland that is no river) frozen from shore to shore; rivers with ice along the banks, now narrow, now almost closing, and floes
           drifting east in the dark water between; the sea open. floe: how far inside its plate a point is, for the pale rim */
        float frozen(vec2 p,out float rim){rim=0.;float sea=smoothstep(-1.1,-.15,vO);if(sea>.995)return 0.;
          vec2 b=vec2(p.x/33000.+.5,(p.y-(${W.MID.toFixed(1)}))/77000.+.5);vec4 k=texture2D(uBank,b);float dist=k.r*510.-220.,hf=max(k.g*255.,40.),river=(1.-smoothstep(35.,90.,dist))*step(abs(b.x-.5),.5)*step(abs(b.y-.5),.5);
          float wide=texture2D(uFloe,p/5200.).b,edge=texture2D(uFloe,p/610.).g,f=clamp(1.+dist/hf,0.,1.);
          float at=mix(.25,.95,smoothstep(.34,.66,wide))+(edge-.5)*.7+sea*.5,shelf=smoothstep(at-.02,at+.02,f);
          float fl=texture2D(uFloe,(p-vec2(uTime*.9,0.))/330.).a,th=mix(.1,.62,clamp((at-f)*1.9,0.,1.))+sea*.6,pl=smoothstep(th,th+.05,fl);
          rim=river*max(shelf*(1.-smoothstep(at+.02,at+.13,f)),(1.-shelf)*pl*(1.-smoothstep(th+.05,th+.16,fl)));
          return mix(1.-smoothstep(.5,.9,sea),max(shelf,pl),river);}
        void main(){
          vec3 v=vW-cameraPosition;float d=length(v);v/=d;
          /* the lower graphics: flat water, and ice all of one colour, along the banks and over the lakes; no ripples, cracks, drifts or floes */
          if(uPlain>.5&&uHot<=0.){vec3 up=vec3(0.,1.,0.);float ic=0.;if(uIce>.5){float sea=smoothstep(-1.1,-.15,vO);vec2 b=vec2(vW.x/33000.+.5,(vW.z-(${W.MID.toFixed(1)}))/77000.+.5);vec4 k=texture2D(uBank,b);float dist=k.r*510.-220.,river=(1.-smoothstep(35.,90.,dist))*step(abs(b.x-.5),.5)*step(abs(b.y-.5),.5);
              ic=mix(1.-smoothstep(.5,.9,sea),smoothstep(.56,.6,clamp(1.+dist/max(k.g*255.,40.),0.,1.)),river);}
            vec3 r=reflect(v,up);float fr=pow(1.-max(-v.y,0.),4.);vec3 c=mix(mix(uSea,uRiv,vR),vec3(.7,.8,.84),ic)*lit(up,vW);c=mix(c,mix(uFogCol,uZen,clamp(r.y*1.4,0.,1.)),(.18+.5*fr)*(1.-.4*vR)*(1.-.7*ic));
            gl_FragColor=vec4(mix(c,fogC(vW),fogF(vW)),1.);return;}
          float rim=0.,cov=uIce>.5?frozen(vW.xz,rim):0.;
          vec2 q=vW.xz/46.;vec2 i=floor(q),f=fract(q);if(f.x+f.y>1.)i+=57.;
          float a=h(i),b=h(i+9.);float t=uTime*(.7+a*.8);
          float fade=1.-smoothstep(1500.,9000.,d);
          vec3 n=normalize(vec3(sin(t+b*6.3)*.16*fade,1.,cos(t*1.1+a*6.3)*.16*fade));
          if(uHot>0.){vec3 s=${G.senseV('water')}*relS(n,.6+(a-.5)*.3*fade);if(cov>0.)s=mix(s,${G.senseV('ground')}*relS(vec3(0.,1.,0.),.72+.5*(texture2D(uFloe,vW.xz/700.).g-.5)+.2*rim),cov);gl_FragColor=vec4(vec3(seen(s,vW)),1.);return;}
          vec3 r=reflect(v,n);
          vec3 c=mix(uSea,uRiv,vR)*lit(n,vW);
          float fr=pow(1.-max(-v.y,0.),4.);
          c=mix(c,mix(uFogCol,uZen,clamp(r.y*1.4,0.,1.)),(.18+.5*fr)*(1.-.4*vR));
          c+=uSunCol*pow(max(dot(r,uSun),0.),90.)*1.3+(a-.5)*.022*fade;
          if(cov>0.){ /* bare ice, dark and blue where it is clear and milky where it is not, white cracks through it, and the snow the wind has left on it in drifts */
            vec4 A=texture2D(uFloe,vW.xz/940.),B=texture2D(uFloe,vW.zx/173.+.37),C=texture2D(uFloe,vW.xz/3900.+.71);vec3 up=vec3(0.,1.,0.),l=lit(up,vW);
            float snow=smoothstep(.47,.6,A.g*.55+C.g*.3+B.g*.15+.12*rim),milk=smoothstep(.3,.72,A.b*.6+B.b*.4);
            vec3 e=mix(vec3(.2,.34,.41),vec3(.52,.67,.73),milk);e=mix(e,vec3(.86,.93,.96),max(A.r*.85,B.r*.5*(1.-smoothstep(900.,4200.,d))));
            e*=l;vec3 w=reflect(v,up);e=mix(e,mix(uFogCol,uZen,clamp(w.y*1.4,0.,1.)),.08+.42*fr);
            vec3 sn=vec3(.9,.94,.99)*(.9+.22*(B.g-.5)+.16*(A.b-.5))*l;e=mix(e,sn,max(snow*.94,rim*.75));
            e+=uSunCol*pow(max(dot(w,uSun),0.),60.)*.7*(1.-snow);c=mix(c,e,cov);}
          gl_FragColor=vec4(mix(c,fogC(vW),fogF(vW)),1.);}`
      }));
      m.frustumCulled = false; m.renderOrder = .5; scene.add(m);      // after the land and what stands on it, or the sea behind the hills would be worked out for nothing
    }

    /* sky dome */
    {
      const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.ShaderMaterial({
        uniforms: env, side: THREE.BackSide, depthWrite: false,
        vertexShader: `varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*100.,1.);gl_Position=p.xyww;}`,
        fragmentShader: `uniform vec3 uSun,uSunCol,uFogCol,uFogSun,uZen,uOrb;uniform float uNight,uHot,uLight,uDip;uniform vec2 uSkyV;varying vec3 vD;
        float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
        ${G.GLSL_STORM}
        void main(){vec3 d=normalize(vD);float s=max(dot(d,uSun),0.);
          vec3 hz=mix(uFogCol,uFogSun,s*s*s*.75);
          float y=max(d.y+uDip,0.)/(1.+uDip);vec3 c=mix(hz,uZen,1.-pow(1.-min(1.,y*1.25),2.6));
          float so=dot(d,uOrb),mo=max(-so,0.);so=max(so,0.);
          c+=mix(vec3(1.,.5,.18),vec3(1.,.92,.68),smoothstep(0.,.35,uOrb.y))*(smoothstep(.99935,.9996,so)*1.2+pow(so,420.)*.35+pow(so,28.)*.12)*smoothstep(-.1,-.02,uOrb.y);
          float up=smoothstep(-.02,.06,-uOrb.y),md=smoothstep(.99958,.99972,mo)*up;
          c+=vec3(.55,.62,.75)*(pow(mo,500.)*.3+pow(mo,40.)*.05)*up*uNight;
          if(md>0.){float cr=h(floor(d*260.))*.5+h(floor(d*130.))*.5;c=mix(c,vec3(.93,.94,.9)*(.72+.34*cr),md*(.45+.55*uNight));}
          if(uNight>.45){vec3 q=floor(d*330.);float st=step(.9982,h(q))*smoothstep(.04,.3,d.y)*smoothstep(.45,.9,uNight);c+=st*vec3(.8,.87,1.)*(.35+.65*h(q+3.));}
          if(uStorm0.w>0.){float sa=stormA(cameraPosition,d,9e4);c=mix(c,uStormCol,sa);}
          if(uHot>0.){
            vec3 S=${G.senseV('sun')},M=${G.senseV('moon')},T=${G.senseV('star')},K=${G.senseV('cloud')};float ir=step(1.5,uHot),g=mix(uSkyV.x,uSkyV.y,ir),rise=smoothstep(-.1,-.02,uOrb.y);
            g=max(g,mix(S.x,S.y,ir)*rise*max(smoothstep(.99935,.9996,so),pow(so,420.)*.6));
            g=max(g,mix(M.x,M.y,ir)*up*max(md,pow(mo,500.)*.3*uNight));
            if(uNight>.45){vec3 q=floor(d*330.);g=max(g,mix(T.x,T.y,ir)*step(.9982,h(q))*smoothstep(.04,.3,d.y)*smoothstep(.45,.9,uNight));}
            if(uStorm0.w>0.)g=mix(g,mix(K.x,K.y+K.z*uLight,ir),stormA(cameraPosition,d,9e4));
            gl_FragColor=vec4(vec3(g),1.);return;}
          c+=(h(vec3(gl_FragCoord.xy,1.))-.5)/160.;
          gl_FragColor=vec4(c,1.);}`
      }));
      m.frustumCulled = false; m.renderOrder = .6; scene.add(m);      // as far as the picture goes: only where nothing else is
    }

    /* clouds */
    {
      const puff = d => { const ico = new THREE.IcosahedronGeometry(1, d), g = new GB(), p = ico.attributes.position; for (let i = 0; i < p.count; i += 3) { const v = k => { const f = .86 + .28 * U.hash(Math.round(p.getX(i + k) * 90), Math.round(p.getY(i + k) * 90 + p.getZ(i + k) * 50)); return [p.getX(i + k) * f, p.getY(i + k) * f, p.getZ(i + k) * f]; }; g.tri(v(0), v(1), v(2), 0xffffff, [0, 0, 0]); } return g.geo(); };
      W.cloudU = { value: new THREE.Color(1, 1, 1) };
      W.puffGeo = () => puff(1);
      const BAND = 8, cg = puff(1), cs = puff(0), cm = G.mat({ cloud: W.cloudU }), L = W.clouds = Array.from({ length: BAND }, () => { const I = new G.Inst(cg, cm, 190, scene, G.SENSE.cloud); I.mesh.frustumCulled = true; return I; }), m = new M4();      // eight strips from north to south: those behind, or lost in the haze, are not drawn
      /* the lower graphics: clouds of fewer faces (20 instead of 80), and plain water */
      for (const k of ['aGnd', 'aSense', 'aBurn']) cs.setAttribute(k, cg.attributes[k]);
      W.simple = () => { const k = G.gfx('plain'); if (k === W.uPlain.value) return; W.uPlain.value = k; for (const I of L) I.mesh.geometry = k ? cs : cg; };
      W.scatterClouds = () => {
        const rnd = gen.r, n0 = 40 + rnd() * 66 | 0, y0 = 1900 + rnd() * 1100; for (const I of L) I.mesh.count = 0; PUFF.length = 0;
        for (let c = 0; c < n0; c++) {
          const x = (rnd() - .5) * 42000, z = W.MID + (rnd() - .5) * 88000, y = y0 + rnd() * 1400, s = 240 + rnd() * 400, n = 4 + (rnd() * 4 | 0), a = rnd() * 3.1;
          for (let k = 0; k < n; k++) {
            const t = (k / (n - 1) - .5) * 2, r = s * (1 - .55 * Math.abs(t)) * (.75 + rnd() * .4), px = x + Math.cos(a) * t * s * 1.9 + (rnd() - .5) * s * .5, py = y + r * .22, pz = z + Math.sin(a) * t * s * 1.9 + (rnd() - .5) * s * .5;
            L[U.clamp(Math.floor(((z - W.MID) / 88000 + .5) * BAND), 0, BAND - 1)].add(m.compose(new V3(px, py, pz), new Q(), new V3(r, r * .46, r))); PUFF.push([px, py, pz, r]);
          }
        }
        for (const I of L) if (I.mesh.count) I.mesh.computeBoundingSphere(); else I.mesh.boundingSphere = new THREE.Sphere();
      };
    }

    W.buildTrees(scene);
    /* a new map from a seed: land, water, clouds, then everything that stands on it */
    let H0 = null;
    W.generate = (seed, year) => {
      W.theatre(year); W.uIce.value = W.snow ? 1 : 0; roll(seed); sculpt(); H0 = HT.slice(); W.setYear(year); shore(); W.scatterClouds(); W.clearBurns();
      for (const c of chunks) { c.dirty = false; c.fill(true); } outer(); W.resetSites(); W.buildSites({ flat, inst, hot, decal, dbl });
    };
    /* the same map again: mend craters, stand everything up */
    W.reset = year => {
      if (G.theatreOf(year) !== W.th) { W.generate(gen.seed, year); if (G.hud.makeMap) G.hud.makeMap(); return; }
      W.setYear(year); W.clearBurns(); HT.set(H0);
      for (const c of chunks) if (c.dirty) { c.dirty = false; c.fill(true); }
      W.resetSites(); W.buildSites({ flat, inst, hot, decal, dbl });
    };
  };

  /* ---------- trees follow the camera, always the same ones for a given place ---------- */
  W.buildTrees = scene => {
    const a = new GB();                                 // broadleaf
    a.loft([[0, 0, .14, .14, 2], [.4, 0, .1, .1, 2]], 3, 0x6a5236, { openFront: 1, openBack: 1 });
    a.loft([[.22, 0, .5, .5, 2], [.52, 0, 1, 1, 2], [.84, 0, .62, .62, 2], [1, 0, .02, .02, 2]], 5, 0xffffff, { openBack: 1 });
    const up = g => { const q = g.attributes.position, n = g.attributes.normal; for (const t of [q, n]) for (let i = 0; i < t.count; i++) { const y = t.getY(i), z = t.getZ(i); t.setY(i, z); t.setZ(i, -y); } return g; };
    const b = new GB();                                 // palm
    b.beam([0, 0, 0], [.08, .82, 0], .05, 0x8a7350);
    for (let i = 0; i < 6; i++) { const w = i / 6 * U.TAU, c = Math.cos(w), s = Math.sin(w); b.tri([.08, .84, 0], [.08 + c * .28 - s * .1, .9, s * .28 + c * .1], [.08 + c * .52, .66, s * .52], 0x9fd05c); b.tri([.08, .84, 0], [.08 + c * .52, .66, s * .52], [.08 + c * .28 + s * .1, .9, s * .28 - c * .1], 0x86b84c); }
    const c = new GB();                                 // fir with snow on every tier
    c.beam([0, 0, 0], [0, .2, 0], .07, 0x5a4636); for (const [y0, y1, R0] of [[.12, .5, .3], [.34, .74, .23], [.58, 1, .15]]) for (let i = 0; i < 6; i++) { const a0 = i / 6 * U.TAU, a1 = (i + 1) / 6 * U.TAU, P = (a, k) => [Math.cos(a) * R0 * k, y0 + (y1 - y0) * (1 - k), Math.sin(a) * R0 * k]; const t = .52, g = i % 2 ? 0x2f4f40 : 0x27453a, s = i % 2 ? 0xf3f7f9 : 0xe2eaef; c.tri(P(a0, 0), P(a1, t), P(a0, t), s, [0, y0, 0]); c.quad(P(a0, t), P(a1, t), P(a1, 1), P(a0, 1), g, [0, y0, 0]); }
    const mat = G.mat({ double: true }), C = new G.Inst(c.geo(), mat, 2600, scene, G.SENSE.tree);
    const A = new G.Inst(up(a.geo()), mat, 2600, scene, G.SENSE.tree), B = new G.Inst(b.geo(), mat, 700, scene, G.SENSE.tree);
    const T = 300, m = new M4(), q = new Q(), s = new V3(), p = new V3(), Y = new V3(0, 1, 0), cols = [0x3f7a38, 0x4c8a40, 0x35692f, 0x5c9447];
    let li = 1e9, lj = 1e9, R = 0;
    W.extras = () => [A.mesh, B.mesh, C.mesh, ...W.clouds.map(I => I.mesh)];      // what the small second picture does without (14-main)
    W.updateTrees = cam => {
      { const r = G.gfx('trees'); if (r !== R) { R = r; li = 1e9; } }
      const ci = Math.round(cam.x / T), cj = Math.round(cam.z / T), far = cam.y > 2600 || !R;
      if (far) { if (A.mesh.visible || C.mesh.visible) { A.mesh.visible = B.mesh.visible = C.mesh.visible = false; li = 1e9; } return; }
      if (ci === li && cj === lj) return;
      li = ci; lj = cj; A.mesh.visible = B.mesh.visible = !W.snow; C.mesh.visible = W.snow; A.mesh.count = B.mesh.count = C.mesh.count = 0;
      const n = Math.ceil(R / T);
      for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
        if (i * i + j * j > n * n) continue;
        for (let k = 0; k < 14; k++) {
          const gx = ci + i, gz = cj + j, h1 = U.hash(gx * 13 + k + gen.hue, gz * 7 - k * 5), h2 = U.hash(gx * 5 - k * 3, gz * 11 + k), x = (gx + h1 - .5) * T, z = (gz + h2 - .5) * T;
          const y = W.height(x, z); if (y < 3 || y > 900) continue;
          const jungle = !W.iraq && (y > 60 || W.snow && U.noise(x / 1500 + gen.o[10], z / 1500 + gen.o[11]) > .6); if (!jungle && k > 2) break; if (W.iraq && (y > 40 || RD[idz(z) * NW + idx(x)] > 330)) continue;      // in the desert, palms along the rivers and nothing else
         
          if (cityD(x, z) < 1.05 || inPad(x, z, 90) || W.burnt(x, z)) continue;
          if (W.snow) { const sc = 15 + h2 * 16; C.add(m.compose(p.set(x, y - .5, z), q.setFromAxisAngle(Y, h1 * 9), s.set(sc, sc, sc)), 0xffffff); continue; }
          const pal = !jungle && (W.iraq || h1 < .6), sc = (pal ? 19 : jungle ? 27 : 19) * (.75 + h2 * .6);
          m.compose(p.set(x, y - .5, z), q.setFromAxisAngle(Y, h1 * 9), s.set(pal ? sc : sc * 1.15, sc, pal ? sc : sc * 1.15));
          (pal ? B : A).add(m, pal ? 0xffffff : cols[(h2 * 97 | 0) % 4]);
        }
      }
    };
    const burns = []; W.burnt = (x, z) => burns.some(b => (x - b[0]) ** 2 + (z - b[1]) ** 2 < b[2] * b[2]);
    W.burn = (x, z, r) => { burns.push([x, z, r]); li = 1e9; };
    W.clearBurns = () => { burns.length = 0; li = 1e9; };
  };

  /* how deep inside a cloud a point is, 0 to 1 */
  const PUFF = []; W.inCloud = p => { let k = 0; if (p.y > 1500 && p.y < 4600) for (const c of PUFF) { const y = (p.y - c[1]) / (c[3] * .46), x = (p.x - c[0]) / c[3]; if (y > 1 || y < -1 || x > 1 || x < -1) continue; const z = (p.z - c[2]) / c[3], d = 1 - x * x - y * y - z * z; if (d > k) k = d; } return Math.min(1, k * 2.4); };

  /* flat shadow thrown on the ground plane under an aircraft: two shades and nothing else, black for the aircraft and, uE metres wider and drawn just below it, grey for the border */
  W.matShadow = () => shadowMat || (shadowMat = new THREE.ShaderMaterial({ transparent: true, depthFunc: THREE.LessDepth, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -12, uniforms: { uHot: G.env.uHot, uSun: G.env.uSun, uP: { value: new V3() }, uN: { value: new V3(0, 1, 0) }, uA: { value: 1 }, uE: { value: 0 }, uLost: { value: 0 } },
    vertexShader: 'attribute vec4 aCtl;uniform vec3 uSun,uP,uN;uniform float uE,uLost;void main(){int k=int(aCtl.w+.5)/10,g=int(uLost+.5);if(k==1&&g%2==1||k==2&&(g/2)%2==1||k==3&&g/4==1){gl_Position=vec4(2.,2.,2.,1.);return;}vec3 w=(modelMatrix*vec4(position,1.)).xyz;w-=uSun*dot(w-uP,uN)/max(dot(uSun,uN),.12);vec3 e=mat3(modelMatrix)*normal;e-=uN*dot(e,uN);float l=length(e);if(l>.05)w+=e/l*uE;gl_Position=projectionMatrix*viewMatrix*vec4(w+uN*(uE>0.?.35:.5),1.);}', fragmentShader: 'uniform float uA,uE,uHot;void main(){if(uHot>.5&&uHot<1.5)discard;gl_FragColor=uE>0.?vec4(.16,.17,.18,uA*.42):vec4(0.,0.,0.,uA*.78);}' }));
  let shadowMat = null;

  /* ---------- the sun, the moon and the hours. Time runs with G.time: the sun is up for a quarter of an hour, then the moon for a quarter of an hour. The year chosen says
     at what hour the war begins (day, sunset, night); colours go from one to the next with the height of the sun ---------- */
  const DAY = 1800, BEGIN = { giorno: .11, tramonto: .462, notte: .6 }, HOURS = [[1967, 1968, 1972], [2003, 1998, 1991], [2022, 2023, 2024]], TRI = ['sun', 'sky', 'gnd'], HEX = ['cloud', 'hor', 'fogSun', 'zen', 'sea', 'riv'];
  let looks = null; const lk = y => { const c = G.YEARS[y], o = { fog: c.fog, night: c.night }; for (const k of TRI) o[k] = c[k]; for (const k of HEX) o[k] = new THREE.Color(c[k]); return o; };
  const mixC = new THREE.Color();
  W.daylight = t => {
    if (!looks) looks = HOURS.map(l => l.map(lk));
    const e = G.env, [day, set, night] = looks[W.th], p = (BEGIN[G.YEARS[W.year].light] + t / DAY) % 1, az = (90 + 360 * p) * U.D2R, el = 55 * Math.sin(p * U.TAU), h = el * U.D2R;
    e.uOrb.value.set(Math.sin(az) * Math.cos(h), Math.sin(h), -Math.cos(az) * Math.cos(h));
    const [a, b, k] = el >= 13 ? [set, day, U.clamp((el - 13) / 17, 0, 1)] : el >= -1 ? [set, set, 0] : [night, set, U.clamp((el + 9) / 8, 0, 1)];
    /* the light comes from the sun, and once it has gone down from the moon; at the change it is at its weakest, so nothing jumps */
    const sun = el > -3, l = e.uSun.value.copy(e.uOrb.value); if (!sun) l.negate(); l.y = Math.max(l.y, .09); l.normalize();
    const f = .25 + .75 * U.smooth(0, .17, Math.abs(Math.sin((el + 3) * U.D2R)));
    for (const [n, q] of [['uSunCol', 'sun'], ['uSky', 'sky'], ['uGnd', 'gnd']]) { const x = a[q], y = b[q], g = q === 'sun' ? f : 1; e[n].value.setRGB(U.lerp(x[0], y[0], k) * g, U.lerp(x[1], y[1], k) * g, U.lerp(x[2], y[2], k) * g); }
    for (const [u, q] of [[W.cloudU, 'cloud'], [e.uFogCol, 'hor'], [e.uFogSun, 'fogSun'], [e.uZen, 'zen'], [W.uSea, 'sea'], [W.uRiv, 'riv']]) u.value.copy(mixC.copy(a[q]).lerp(b[q], k));
    e.uFog.value = U.lerp(a.fog, b.fog, k); e.uNight.value = U.lerp(a.night, b.night, k);
    { const d = 1 - .2 * U.smooth(.5, 1, e.uNight.value); if (d < 1) for (const u of [e.uSunCol, e.uSky, e.uGnd, W.cloudU, e.uFogCol, e.uFogSun, e.uZen, W.uSea, W.uRiv]) u.value.multiplyScalar(d); }      // the depth of the night
  };
  W.setYear = y => { W.year = y; W.daylight(0); };
}
