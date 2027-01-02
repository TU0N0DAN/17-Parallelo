/* Weather: blizzards in Ukraine, sandstorms with their whirlwinds in Iraq, typhoons with lightning and tornadoes in Vietnam. Where each one is comes from the map's seed
   and the clock of the war, so that every phone in a multiplayer game flies under the same sky. Only lightning is each phone's own. */
{
  const U = G.U, W = G.W, V3 = THREE.Vector3, env = G.env, fx = G.fx, M = G.meteo = { cells: [], twisters: [] };
  const R = U.rand, H = () => W.snow ? 3200 : W.iraq ? 2600 : 4200;                          // how high the storm reaches
  let dealt = '', tops = [], shots = [];                                                                   // tops: the clouds on top of each storm, where each one is and how big
  const deal = () => {
    const key = W.gen.seed + '_' + W.th; if (key === dealt) return; dealt = key; const r = U.rng(W.gen.seed * 37 + [5, 11, 23][W.th]);
    /* one over the south-east, one between Vinh and the city: away from the runways and from where a flight starts in the air; in Ukraine further inland, so that it does not sit over Odessa */
    M.cells = [[6500, 9500, 11000, 15000], W.snow ? [-10500, -1500, -14000, -9000] : [-6500, 6500, -14000, -9000]].map(([c, d, a, b]) => ({ x0: c + r() * (d - c), z0: a + r() * (b - a), ax: 2000 + r() * 1000, az: 1500 + r() * 1000, w: .005 + r() * .003, ph: r() * 6.28, R: (W.iraq ? 4800 : 6000) + r() * 1200, x: 0, z: 0 }));
    for (const q of M.twisters) if (q.mesh) { G.scene.remove(q.mesh); q.mesh.geometry.dispose(); q.mesh.material.dispose(); } M.twisters = []; if (!W.snow) for (const c of M.cells) for (let i = 0; i < 2; i++) M.twisters.push({ c, a: r() * 6.28, d: .25 + r() * .4, w: (i ? -1 : 1) * (.006 + r() * .006), x: 0, z: 0, seed: r() * 6.28, h: W.iraq ? 1500 + r() * 500 : 2400 + r() * 600, puff: 0, mesh: null });
    { const q = U.rng(W.gen.seed * 91 + 7), h = H(); tops = M.cells.map(c => { const l = [], put = (d, a, s, y) => { const w = q() * 6.28; l.push({ x: Math.cos(a) * d, y: h * y, z: Math.sin(a) * d, w, s, t: s * (.42 + q() * .16) }); };
      for (let k = 0; k < 46; k++) put(c.R * (.86 + q() * .16), k / 46 * 6.283 + q() * .1, 700 + q() * 600, .86 + q() * .16); for (let k = 0; k < 96; k++) put(c.R * .92 * Math.sqrt((k + .5) / 96), k * 2.39996, 900 + q() * 800, .93 + q() * .17); return l; }); } shoot();
  };
  /* ---------- the storm from above: one picture of each, for the satellite map only (M.photo; the radar hears it another way, M.echo). Clouds wound into a spiral, torn at the edge. Over each whirlwind, and only there, a smaller spiral of its own
     with an eye in the middle (EYE), which goes where the whirlwind goes. Painted a few rows at a time while the game goes on; world axes, x to the right and z down, so that it turns anticlockwise as it should north of the equator ---------- */
  const PN = 384, PW = 1.3, SPIN = -.014, WHIRL = .46, EYE = [.04, .075], smooth = U.smooth;      // points a side, half side in radii, radians a second; how far the spiral round a whirlwind reaches and where its eye ends, in radii of the storm
  const shoot = () => { shots = M.cells.map((c, i) => ({ c, d: new Float32Array(PN * PN), h: new Float32Array(PN * PN), row: 0, img: null, cv: null, shade: null, o: U.hash(W.gen.seed, i + 77) * 300 })); if (M.twisters.length) shots.push({ vort: true, d: new Float32Array(PN * PN), h: new Float32Array(PN * PN), row: 0, img: null, cv: null, o: U.hash(W.gen.seed, 99) * 300 }); };
  const paint = ms => {
    const q = shots.find(e => !e.cv); if (!q) return; const end = performance.now() + ms, wind = q.vort ? 1.7 : W.snow ? 1.35 : 1.9, N2 = PN / 2;
    while (performance.now() < end && q.row < PN * 2) {
      const j = q.row++; if (j < PN) for (let i = 0; i < PN; i++) {       // first pass: how thick the clouds are (d) and how high they stand (h)
        const x = (i + .5 - N2) / N2 * PW, y = (j + .5 - N2) / N2 * PW, r = Math.hypot(x, y); if (r > 1.28) continue;
        const l = Math.log(r + .06), a = Math.atan2(y, x) - wind * l, t = -wind * .3 * l, ct = Math.cos(t), st = Math.sin(t), u = x * ct - y * st, v = x * st + y * ct;
        const arm = U.fbm(Math.cos(a) * 2.4 + q.o, Math.sin(a) * 2.4 + l * 1.5 + q.o, 4), puff = U.fbm(u * 7 + arm * 2.2 + q.o, v * 7 - arm * 2.2 - q.o, 5), e = r + (arm - .5) * 1.15 * smooth(.3, 1, r) + (puff - .5) * .3;
        let d = (1 - smooth(.72, 1.1, e)) * (.62 + 1.5 * (arm - .46) * smooth(.12, .65, r) + .9 * (puff - .5) * smooth(.2, .7, r) + .34 * (1 - smooth(.05, .55, r)));
        if (W.snow) d -= .34 * smooth(.3, .95, Math.cos(a - 1)) * smooth(.12, .5, r);      // the dry slot of a winter storm
        if (q.vort) d = (1 - smooth(.5, 1, r / 1.25 + (puff - .5) * .5 + (arm - .5) * .7)) * (.72 + .9 * (arm - .46) * smooth(.15, .6, r) + .5 * (puff - .5) + .35 * Math.exp(-(((r - .26) / .12) ** 2)));
        d = U.clamp(d, 0, 1.1); q.d[j * PN + i] = d; q.h[j * PN + i] = d * .7 + puff * (.3 + .35 * smooth(.15, .7, r)) * Math.min(1, d * 3) + (d > 0 ? .07 * U.noise(u * 48, v * 48) : 0);
      } else {                                            // second pass: light and shade
        if (!q.img) { q.cv0 = document.createElement('canvas'); q.cv0.width = q.cv0.height = PN; q.img = q.cv0.getContext('2d').createImageData(PN, PN); }
        const k = j - PN, h = (i, n) => q.h[U.clamp(n, 0, PN - 1) * PN + U.clamp(i, 0, PN - 1)], D = q.img.data, [lo, hi] = W.iraq ? [[128, 92, 54], [233, 200, 148]] : W.snow ? [[116, 131, 152], [255, 255, 255]] : [[58, 64, 72], [174, 179, 185]];
        for (let i = 0; i < PN; i++) { const n = k * PN + i, d = q.d[n]; if (d <= .02) continue; const c = h(i, k), far = (h(i - 6, k) + h(i + 6, k) + h(i, k - 6) + h(i, k + 6)) / 4, near = (h(i - 2, k) + h(i + 2, k) + h(i, k - 2) + h(i, k + 2)) / 4, g = U.clamp(.34 + .5 * smooth(.1, .95, d) + 1.7 * (c - far) + 1.5 * (c - near) + .9 * (c - h(i - 3, k - 3)), 0, 1), f = n * 4; for (let m = 0; m < 3; m++) D[f + m] = lo[m] + (hi[m] - lo[m]) * g; D[f + 3] = 255 * (W.iraq ? smooth(.03, .6, d) * .97 : smooth(.05, .4, d)); }
      }
    }
    if (q.row < PN * 2) return; q.cv0.getContext('2d').putImageData(q.img, 0, 0); q.img = null; q.cv = q.cv0;
  };
  /* the picture as it is now, put together anew each time: the storm turned as far as it has come, the spirals of its whirlwinds where they are, then their eyes, through which the land shows. With its shadow and half its side
     in metres; null until it is ready (ms: how long it may be worked on now) */
  const sheetOf = () => { const s = document.createElement('canvas'); s.width = s.height = PN; return s; };
  M.photo = (i, ms = 0) => {
    if (ms) paint(ms); const q = shots[i]; if (!q || shots.some(e => !e.cv)) return null; const vort = shots.find(e => e.vort), t = G.time || 0, n2 = PN / 2, c = q.c; q.out = q.out || sheetOf(); q.shade = q.shade || sheetOf();
    const X = q.out.getContext('2d'), put = (img, x, y, a, s) => { X.setTransform(s * Math.cos(a), s * Math.sin(a), -s * Math.sin(a), s * Math.cos(a), x, y); X.drawImage(img, -n2, -n2); }, own = M.twisters.filter(w => w.c === c).map(w => [n2 + (w.x - c.x) / c.R / PW * n2, n2 + (w.z - c.z) / c.R / PW * n2, w]);
    X.setTransform(1, 0, 0, 1, 0, 0); X.globalCompositeOperation = 'source-over'; X.clearRect(0, 0, PN, PN); put(q.cv, n2, n2, SPIN * t, 1); for (const [x, y, w] of own) put(vort.cv, x, y, SPIN * 3 * t + w.seed, WHIRL / PW); X.setTransform(1, 0, 0, 1, 0, 0);
    X.globalCompositeOperation = 'destination-out'; for (const [x, y] of own) { const r = EYE[1] / PW * n2, g = X.createRadialGradient(x, y, EYE[0] / PW * n2 * .8, x, y, r); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); X.fillStyle = g; X.fillRect(x - r, y - r, 2 * r, 2 * r); }
    const Y = q.shade.getContext('2d'); Y.globalCompositeOperation = 'source-over'; Y.clearRect(0, 0, PN, PN); Y.drawImage(q.out, 0, 0); Y.globalCompositeOperation = 'source-in'; Y.fillStyle = '#060c12'; Y.fillRect(0, 0, PN, PN); return { cv: q.out, shade: q.shade, half: PW * c.R, n: PN };
  };
  /* what a radar hears of the storm over a place, 0 to 1: rain, snow or sand in the air, not the clouds of the picture. A ragged patch as wide as the storm, thin at the border, with thick knots inside that slowly change, and the strongest echo
     of all where a whirlwind carries earth and wreckage about */
  M.echo = (x, z) => {
    let k = 0; const t = (G.time || 0) * .012;
    M.cells.forEach((c, i) => { const dx = x - c.x, dz = z - c.z, r = Math.hypot(dx, dz) / c.R; if (r > 1.25) return; const o = i * 37 + W.gen.seed % 97, a = U.fbm(dx / 2100 + o, dz / 2100 + t, 3), b = U.fbm(dx / 950 - t * 1.6, dz / 950 + o, 3); k = Math.max(k, (1 - smooth(.62, 1.02, r + (a - .5) * 1.1)) * (.3 + .2 * (1 - Math.min(1, r)) + .75 * smooth(.42, .68, b))); });
    for (const w of M.twisters) { const r = Math.hypot(x - w.x, z - w.z); if (r < 900) k = Math.max(k, 1.1 * (1 - smooth(250, 900, r))); } return Math.min(1, k);
  };
  const place = () => {
    deal(); const t = G.time || 0, far = G.tut && G.tut.on ? 3e5 : 0;      // in the tutorial the weather is fine: the storms are far away
    for (const c of M.cells) { c.x = far + c.x0 + c.ax * Math.sin(c.w * t + c.ph); c.z = c.z0 + c.az * Math.cos(c.w * .7 * t + c.ph); }
    for (const q of M.twisters) { const a = q.a + q.w * t, d = q.c.R * q.d; q.x = q.c.x + Math.cos(a) * d + 250 * Math.sin(t * .11 + q.seed); q.z = q.c.z + Math.sin(a) * d + 250 * Math.cos(t * .09 + q.seed); }
  };
  /* how deep a point is in the clouds on top of a storm, 0 to 1: in there it is the same storm as underneath */
  const was = { x: 0, y: 0, z: 0, t: -1, k: 0 };
  M.aloft = p => {
    const h = H(), t = G.time || 0; if (p.y < h * .6 || p.y > h * 1.1 + 1100) return 0; if (was.t === t && was.x === p.x && was.y === p.y && was.z === p.z) return was.k;
    let e = 1; M.cells.forEach((c, i) => { const x = p.x - c.x, z = p.z - c.z; if (x * x + z * z < (c.R * 1.02 + 1500) ** 2) for (const q of tops[i]) { const a = (x - q.x) / q.s, b = (p.y - q.y) / q.t, d = (z - q.z) / q.s; e = Math.min(e, a * a + b * b + d * d); } });
    was.x = p.x; was.y = p.y; was.z = p.z; was.t = t; return was.k = 1 - U.smooth(.72, 1, Math.sqrt(e));
  };
  /* how deep in a storm a point is, 0 to 1 */
  M.inside = p => { let k = M.aloft(p); for (const c of M.cells) { const d = Math.hypot(p.x - c.x, p.z - c.z); k = Math.max(k, (1 - U.smooth(c.R * .6, c.R, d)) * (1 - U.smooth(H() * .55, H(), p.y))); } return k; };

  /* how much storm lies between two points, 0 to 1: only the stretch below its top counts, or being in the clouds up there. jam: radar and laser through it come and go, more often the deeper it is */
  const pt = { x: 0, y: 0, z: 0 };
  M.through = (a, b) => {
    const h = H(); let s = 0, e = 1, k = Math.max(M.aloft(a), M.aloft(b)); if (a.y >= h && b.y >= h) return k; if (a.y > h || b.y > h) { const c = (h - a.y) / (b.y - a.y); if (a.y > h) s = c; else e = c; }
    for (let i = 0; i < 8; i++) { const t = s + (e - s) * i / 7; pt.x = a.x + (b.x - a.x) * t; pt.y = a.y + (b.y - a.y) * t; pt.z = a.z + (b.z - a.z) * t; k = Math.max(k, M.inside(pt)); } return k;
  };
  /* the radar suffers more than the laser: from where the storm begins on, more often than not, nothing comes back (beam in 11-game, mapSees, the heads of the AIM-120 and R-77) */
  M.radar = (a, b, id = 0) => { const k = M.through(a, b); return k > .05 && U.noise(G.time * .9 + id * 7.3, id * 3.1 + .5) < Math.min(.64, k * .9); };
  M.high = () => H(); M.over = (x, z) => M.cells.some(c => Math.hypot(x - c.x, z - c.z) < c.R);      // over: seen from above (the satellite map), is that place under a storm
  /* satellites: no signal through a storm */
  M.gps = p => M.inside(p) > .3;
  M.jam = (a, b, id = 0) => { const k = M.through(a, b); return k > .05 && U.noise(G.time * .9 + id * 7.3, id * 3.1 + .5) < k * .6; };

  /* ---------- what it does: buffeting inside, and the whirlwind takes hold of whoever flies into it ---------- */
  const dq = new THREE.Quaternion(), turn = (p, pitch, yaw, roll) => { if (p.T.heli && !p.player) { p.att.p += pitch; p.att.h += yaw; p.att.r += roll; } else { p.q.multiply(dq.set(pitch / 2, -yaw / 2, -roll / 2, 1).normalize()); p.basis(); } };
  let bolts = [], next = 3, hurtT = 0, flash = 0;
  const fly = dt => {
    const p = G.player; if (!p || !p.alive || G.state !== 'play') return;
    const k = M.inside(p.pos), t = G.time;
    if (p.ground) return;
    if (k > 0) {
      const n = (a, f) => U.noise(t * f, a) - .5;
      turn(p, n(3.1, 2.3) * k * .25 * dt, n(7.7, 1.4) * k * .14 * dt, n(12.9, 1.9) * k * 1.1 * dt); p.pos.y += n(19.3, 1.6) * k * 24 * dt; G.shake = Math.max(G.shake, .22 * k);
    }
    hurtT -= dt;
    for (const q of M.twisters) {
      const dx = p.pos.x - q.x, dz = p.pos.z - q.z, d = Math.hypot(dx, dz) || 1, y = p.pos.y - W.ground(q.x, q.z); if (y > q.h * 1.05) continue;
      const s = 1 - d / (260 + 220 * U.clamp(y / q.h, 0, 1)); if (s <= 0) continue;
      p.pos.x += (-dz / d * 75 - dx / d * 20) * s * dt; p.pos.z += (dx / d * 75 - dz / d * 20) * s * dt; p.pos.y += 35 * s * dt; turn(p, 0, 1.3 * s * dt, 2.4 * s * dt); G.shake = Math.max(G.shake, .4 + s);
      if (hurtT <= 0) { hurtT = .4; p.hurt(4 + 10 * s, null, 'tornado'); }
    }
  };

  /* ---------- lightning, over Vietnam only ---------- */
  const strike = () => {
    const cam = G.camPos, c = M.cells.reduce((a, b) => Math.hypot(a.x - cam.x, a.z - cam.z) < Math.hypot(b.x - cam.x, b.z - cam.z) || Math.random() < .3 ? a : b), a = R(6.28), d = Math.sqrt(Math.random()) * c.R * .8;
    let x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d; const y1 = H() * .7, g = W.ground(x, z), l = [];
    let p = [x + R(-250, 250), y1, z + R(-250, 250)];
    for (let i = 1; i <= 10; i++) { const q = [x + (i < 10 ? R(-130, 130) : 0), y1 + (g - y1) * i / 10, z + (i < 10 ? R(-130, 130) : 0)]; l.push([p, q, 9]); if (i === 4 || i === 6) { let b = q; for (let j = 0; j < 3; j++) { const e = [b[0] + R(-200, 200), b[1] - R(80, 220), b[2] + R(-200, 200)]; l.push([b, e, 4]); b = e; } } p = q; }
    bolts.push({ l, t: .28 }); const far = Math.hypot(x - cam.x, z - cam.z); flash = Math.max(flash, U.clamp(1.3 - far / 14000, .25, 1)); if (far < 1800) G.flash = Math.max(G.flash, .2);
    if (G.audio) G.audio.boom(x, g + 200, z, 5);
  };

  M.step = dt => {
    place(); fly(dt); paint(2);
    if (!W.modern && (next -= dt) <= 0) { next = R(1, 5); strike(); }
    flash *= Math.exp(-9 * dt);
    for (let i = bolts.length - 1; i >= 0; i--) { const b = bolts[i]; if ((b.t -= dt) <= 0) { bolts.splice(i, 1); continue; } if (b.t > .2 || b.t < .14) for (const [p, q, w] of b.l) fx.tracer(q[0], q[1], q[2], q[0] - p[0], q[1] - p[1], q[2] - p[2], 0xd8e4ff, w, true); }
    for (const b of bolts) { const [, q] = b.l[4]; fx.lamp(q[0], q[1], q[2], G.SENSE.BY_LIGHTNING[1], G.SENSE.BY_LIGHTNING[0] * Math.min(1, b.t / .2)); }
    /* what the whirlwind tears off the ground */
    for (const q of M.twisters) {
      if (Math.hypot(q.x - G.camPos.x, q.z - G.camPos.z) > 11000 || (q.puff -= dt) > 0) continue; q.puff = .09;
      const wet = W.isWater(q.x, q.z); for (let i = 0; i < 2; i++) { const a = R(6.28), r = R(45, 190), x = q.x + Math.cos(a) * r, z = q.z + Math.sin(a) * r;      // low and not too big, or it hides the wreckage
      fx.puff(x, W.ground(x, z) + R(0, 14), z, -Math.sin(a) * R(50, 90), R(3, 22), Math.cos(a) * R(50, 90), R(5, 10), R(16, 34), R(1.2, 2.4), wet ? 0xc6d4da : W.iraq ? 0xb8945c : 0x57493a, wet ? 0xe4edf0 : W.iraq ? 0xd2b582 : 0x77736b, { drag: .7 }); }
      if (!wet) { const e = R(6.28), u = q.x + Math.cos(e) * R(20, 120), v = q.z + Math.sin(e) * R(20, 120), g = W.ground(u, v); for (let i = 0; i < 3; i++) fx.puff(u + R(-20, 20), g + 2, v + R(-20, 20), -Math.sin(e) * R(30, 70), R(25, 70), Math.cos(e) * R(30, 70), R(1.5, 3.5), R(3, 6), R(1, 2), W.iraq ? 0x8a6a3c : 0x3a2f24, W.iraq ? 0xa8854f : 0x4f4438, { grav: 22, drag: .3 }); }      // clods of earth
    }
  };

  /* ---------- the picture: the storm as a volume in the fog of every material, the funnels, and the dimmed light ---------- */
  const funnel = () => {
    const m = new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: G.baseU({ uPos: { value: new V3() }, uH: { value: 2000 }, uCol: { value: new THREE.Color() }, uSeed: { value: 0 } }),
      vertexShader: `${G.GLSL_LIT} ${G.GLSL_SENSE} ${G.GLSL_HAZE} uniform vec3 uPos;uniform float uTime,uH,uSeed;varying vec2 vU;varying float vF;varying vec3 vC;
      void main(){float h=position.y+.5,a=uv.x*6.2832;float r=mix(40.,uH*.2,pow(h,1.8))*(1.+.13*sin(h*19.-uTime*5.+a*2.));float s=a-uTime*3.1+h*7.;
        vec3 w=uPos+vec3(cos(s)*r+sin(h*3.2+uTime*.55+uSeed)*170.*h,h*uH,sin(s)*r+cos(h*2.3+uTime*.42+uSeed)*170.*h);
        vU=vec2(uv.x,h);vF=fogF(w)*.72;vC=uHot>0.?vec3(seen(${G.senseV('cloud')},w)):fogC(w);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader: `uniform float uHot;uniform vec3 uCol,uSunCol,uSky;varying vec2 vU;varying float vF;varying vec3 vC;
      float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}
      void main(){float band=.5+.5*sin(vU.x*18.85+vU.y*27.);float al=mix(.6,.97,band)*(1.-smoothstep(.82,1.,vU.y));
        if(al<b2(.5*gl_FragCoord.xy)*.25+b2(gl_FragCoord.xy)+.03)discard;
        if(uHot>0.){gl_FragColor=vec4(vC,1.);return;}
        vec3 c=uCol*(.82+.3*band)*(uSky+uSunCol*.6+.1);gl_FragColor=vec4(mix(c,vC,vF),1.);}`
    });
    const e = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 20, 24, true), m); e.frustumCulled = false; e.matrixAutoUpdate = false; G.scene.add(e); return e;
  };
  /* the roof: big clouds sitting on top of each storm and moving with it, of its own colour, a little brighter */
  const roofs = [], roofCol = { value: new THREE.Color() }, veil = { value: 0 }; let roofed = '';
  const roof = () => {
    if (!M.cells.length) return; if (!roofs.length) { const m = G.mat({ cloud: roofCol, veil }); for (let i = 0; i < 2; i++) { const I = new G.Inst(W.puffGeo(), m, 150, G.scene, G.SENSE.cloud); roofs.push(I); } }
    if (roofed === dealt) return; roofed = dealt; const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    tops.forEach((l, i) => { const I = roofs[i]; I.mesh.count = 0; for (const o of l) { q.setFromAxisAngle(UP, o.w); I.add(m4.compose(new V3(o.x, o.y, o.z), q, new V3(o.s, o.t, o.s))); } });
  };
  /* ---------- the wreckage a whirlwind carries: trunks torn up with their roots, planks, sheets of roofing, beams, drums, crates, boulders. Each piece goes round on its own way, thrown up and falling back, tumbling; some only scrape along
     the ground. Where everything is comes from the clock: nothing to keep, the same for everybody ---------- */
  const PC = 210, junk = []; let junkOf = null;
  const scrapKinds = () => {
    const mk = f => { const g = new G.GB(); f(g); return g.geo(); }, wood = 0x6b4d31, bark = 0x4a3a2a, leaf = W.iraq ? 0x6f7a3c : 0x3f5f2c;
    return [
      [mk(g => { g.beam([0, 0, 6.5], [0, 0, -5], .95, bark, .6); for (let i = 0; i < 5; i++) { const a = i * 1.257; g.beam([0, 0, 6.2], [Math.cos(a) * 1.7, Math.sin(a) * 1.7, 7.9], .34, 0x5b4128); } for (let i = 0; i < 6; i++) { const a = i * 1.05 + .4, z = -2.4 - (i % 3) * 1.3; g.beam([0, 0, z], [Math.cos(a) * 2.6, Math.sin(a) * 2.6, z - 1.9], .28, bark); g.box(Math.cos(a) * 2.7, Math.sin(a) * 2.7, z - 2.1, 2.1, 1.7, 1.9, leaf, .6, .7); } }), .16, 1.15],
      [mk(g => { g.box(0, -.06, 0, .55, .13, 5.4, wood); g.box(.1, .09, .9, .5, .12, 3.9, 0x86643f); }), .25, 1.1],
      [mk(g => { for (let i = 0; i < 7; i++) { const x = (i - 3) * .72, y = .035 * (i - 3) ** 2, e = .035 * (i - 2) ** 2; g.quad([x, y, -3], [x, y, 3], [x + .36, y + .2, 3], [x + .36, y + .2, -3], 0x9aa0a0); g.quad([x + .36, y + .2, -3], [x + .36, y + .2, 3], [x + .72, e, 3], [x + .72, e, -3], i % 3 ? 0x7f8585 : 0x8c5a3a); } }), .25, 1.35],
      [mk(g => { g.beam([-2.6, 0, 0], [2.6, .3, 0], .42, wood); g.beam([-2.6, 0, 0], [.2, 2.3, 0], .36, wood); g.beam([2.6, .3, 0], [.2, 2.3, 0], .36, 0x5d4229); g.beam([0, .15, 0], [.2, 2.3, 0], .28, wood); }), .09, 1.3],
      [mk(g => { g.beam([0, 0, -1], [0, 0, 1], 1.25, W.iraq ? 0x2f5f78 : 0x7c3a26); g.beam([0, 0, -.38], [0, 0, -.28], 1.36, 0x3d3a36); g.beam([0, 0, .3], [0, 0, .4], 1.36, 0x3d3a36); }), .08, 1],
      [mk(g => { g.box(0, -.8, 0, 1.7, 1.6, 1.7, 0x8f6f45); for (const s of [-1, 1]) g.beam([s * .88, -.8, -.8], [s * .88, .8, .8], .2, 0x5f4529); }), .08, .9],
      [mk(g => { g.box(0, -.7, 0, 1.9, 1.3, 1.5, W.iraq ? 0xa98a5c : 0x6e6a62, .7, .6); g.box(.3, -1, .2, 1.3, 1.1, 1.9, W.iraq ? 0x94764c : 0x5c5850, .8, .8); }), .09, 1]
    ];
  };
  const wreckage = cam => {
    if (junkOf !== dealt) { for (const k of junk) { G.scene.remove(k.I.mesh); k.I.mesh.geometry.dispose(); } junk.length = 0; junkOf = dealt; if (!M.twisters.length) return; const m = wreckage.m || (wreckage.m = G.mat({ double: true })); let at = 0;
      for (const [geo, share, size] of scrapKinds()) { const n = Math.round(PC * share); junk.push({ I: new G.Inst(geo, m, n * 2, G.scene, G.SENSE.building), n, at, size }); at += n; } }
    if (!junk.length) return; const near = M.twisters.map(q => ({ q, d: Math.hypot(q.x - cam.x, q.z - cam.z) })).filter(e => e.d < 9000).sort((a, b) => a.d - b.d).slice(0, 2), t = env.uTime.value, part = [.35, .65, 1][G.fine()];
    for (const k of junk) { let n = 0; for (const { q } of near) for (let i = 0; i < k.n * part; i++) {
      const id = k.at + i, a = U.hash(id, 1), b = U.hash(id, 2), c = U.hash(id, 3), low = c < .5, span = low ? 7 + 6 * b : 6 + 8 * b, s = (t / span + a * 9) % 1, up = low ? Math.max(0, Math.sin(s * 25 + a * 6)) * 5 : Math.sin(Math.PI * Math.min(1, s * 1.08)) ** 1.3 * (45 + 300 * b * b),
        r = (low ? 42 + 130 * a * a : 40 + 70 * a + up * .22) * (low ? 1 + .25 * Math.sin(t * .7 + id) : 1), an = a * 43 + (Math.floor(t / span + a * 9) * 2.4) + t * (low ? 62 : 88) / r, x = q.x + Math.cos(an) * r, z = q.z + Math.sin(an) * r; if (W.isWater(x, z) && b < .8) continue;
      jp.set(x, (up < 60 ? W.ground(x, z) : W.ground(q.x, q.z)) + up + k.size * 1.2, z); jq.setFromEuler(je.set(low ? Math.sin(t * 2 + id) * .5 : t * (1.3 + 2.4 * b) + id, -an + a * 3, low ? Math.sin(t * 3.1 + id) * .6 : t * (1 + 2 * c) + id * 2)); js.setScalar(k.size * (.8 + .9 * U.hash(id, 4)) * 2); if (n < k.I.cap) { k.I.mesh.setMatrixAt(n, jm.compose(jp, jq, js)); n++; }
    } k.I.mesh.count = n; k.I.mesh.visible = n > 0; k.I.mesh.instanceMatrix.needsUpdate = true; }
  };
  const jp = new V3(), jq = new THREE.Quaternion(), js = new V3(), je = new THREE.Euler(), jm = new THREE.Matrix4();
  const UP = new V3(0, 1, 0), saved = [new THREE.Color(), new THREE.Color()];
  /* before the world is drawn; on: false in the menu */
  M.show = (on, cam) => {
    const S = [env.uStorm0.value, env.uStorm1.value];
    if (!on) { env.uMurk.value = 0; for (const s of S) s.w = 0; for (const q of M.twisters) if (q.mesh) q.mesh.visible = false; for (const I of roofs) I.mesh.visible = false; for (const k of junk) k.I.mesh.visible = false; return; }
    place(); const col = env.uStormCol.value, f = env.uFogCol.value, lum = U.clamp((f.r * .3 + f.g * .59 + f.b * .11) * 1.25, .2, 1.05);
    col.setRGB(...(W.snow ? [.8, .84, .9] : W.iraq ? [.78, .6, .38] : [.31, .36, .42])).multiplyScalar(lum); col.r += flash * .5; col.g += flash * .55; col.b += flash * .7; const up = M.aloft(cam); env.uStormH.value = H() * (1 + 1.6 * up); roof();      // up: in the clouds on top, the storm closes in all round and their sides melt into it
    roofCol.value.copy(col).multiplyScalar(1.12); veil.value = up; M.cells.forEach((c, i) => { const e = roofs[i].mesh; e.visible = up < .97; e.matrix.setPosition(c.x, 0, c.z); e.matrixWorldNeedsUpdate = true; });
    const thick = W.modern ? .0011 : .0007;      // no vision sees through it
    M.cells.forEach((c, i) => S[i].set(c.x, c.z, c.R * (1 + .4 * up), thick)); env.uMurk.value = M.inside(cam) * .002;      // inside one the sky is never seen, whichever way the eyes turn: a kilometre off, six parts in seven of the picture are murk
    for (const q of M.twisters) {
      if (!q.mesh) q.mesh = funnel(); const u = q.mesh.material.uniforms; u.uPos.value.set(q.x, W.ground(q.x, q.z) - 4, q.z); u.uH.value = q.h; u.uSeed.value = q.seed; u.uCol.value.setRGB(...(W.iraq ? [.62, .46, .27] : [.2, .23, .26])); q.mesh.visible = Math.hypot(q.x - cam.x, q.z - cam.z) < 30000;
    }
    wreckage(cam);
    /* under it the sun goes out, and lightning lights everything up for an instant */
    const k = M.inside(cam), sun = env.uSunCol.value, sky = env.uSky.value; saved[0].copy(sun); saved[1].copy(sky); M.lit = true;
    sun.multiplyScalar(1 - (W.modern ? .35 : .65) * k); sky.multiplyScalar(1 - (W.modern ? .1 : .3) * k); sky.r += flash * .5; sky.g += flash * .55; sky.b += flash * .7;
  };
  M.hide = () => { if (!M.lit) return; M.lit = false; env.uSunCol.value.copy(saved[0]); env.uSky.value.copy(saved[1]); };

  /* driving rain, blown sand and driven snow across the screen. below: how far down the picture they may reach */
  M.overlay = (X, w, h, below) => {
    const k = M.inside(G.camPos); if (k < .08) return; const t = G.env.uTime.value, rain = !W.modern, n = Math.round(110 * k), H1 = h * below;
    if (W.snow) {                                       // flakes: the near ones big and fast, the far ones small and slow
      X.save(); X.fillStyle = 'rgba(248,251,255,' + (.75 * k).toFixed(2) + ')'; X.beginPath();
      for (let i = 0; i < n * 1.6; i++) { const v = .35 + U.hash(i, 3), s = 1 + v * 2.1, x = (U.hash(i, 1) + t * v * .95 + Math.sin(t * 1.7 + i) * .012) % 1 * w, y = (U.hash(i, 2) + t * v * .42) % 1 * H1; X.moveTo(x + s, y); X.ellipse(x, y, s * 1.7, s, .4, 0, 7); }
      X.fill(); X.restore(); return;
    }
    X.save(); X.beginPath();
    for (let i = 0; i < n; i++) {
      const a = U.hash(i, 1), b = U.hash(i, 2), v = .7 + .6 * U.hash(i, 3);
      if (rain) { const y = (b + t * v * 2.2) % 1 * H1, x = ((a - y / h * .25) % 1 + 1) % 1 * w; X.moveTo(x, y); X.lineTo(x - 7 * v, y + 26 * v); }
      else { const x = (a + t * v * 1.6) % 1 * w, y = b * H1 + Math.sin(t * 3 + i) * 6; X.moveTo(x, y); X.lineTo(x + 18 * v, y + 2); }
    }
    X.lineWidth = rain ? 1.2 : 2; X.strokeStyle = rain ? 'rgba(200,220,240,' + (.45 * k).toFixed(2) + ')' : 'rgba(225,190,130,' + (.55 * k).toFixed(2) + ')'; X.stroke(); X.restore();
  };
}
