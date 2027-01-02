/* Everything on the ground that can be blown up: city blocks, bridges, plants,
   depots, both air bases, the carrier, flak and missile sites. */
{
  const U = G.U, W = G.W, GB = G.GB, V3 = THREE.Vector3, M4 = THREE.Matrix4, Q = THREE.Quaternion, E = THREE.Euler, Y = new V3(0, 1, 0);

  /* ---------- structures: oriented boxes in a coarse grid ---------- */
  const GC = 320, key = (x, z) => Math.floor(x / GC) * 8192 + Math.floor(z / GC);
  const grid = new Map(), anims = []; let stamp = 0;
  W.tankers = []; W.convoys = { us: [], vp: [] }; W.objectives = []; W.guns = []; W.smokes = []; W.beams = [];
  let oilM = null;
  const oilMat = () => oilM || (oilM = new THREE.ShaderMaterial({
    uniforms: G.baseU({}), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -16,
    vertexShader: `varying vec2 vP;varying float vS;varying vec3 vW;void main(){vP=position.xz;vS=position.y;vec4 w=modelMatrix*vec4(position.x,0.,position.z,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `${G.GLSL_LIT} ${G.GLSL_SENSE} ${G.GLSL_HAZE} uniform vec3 uZen;varying vec2 vP;varying float vS;varying vec3 vW;
    float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
    float no(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
    float fb(vec2 p){return no(p)*.55+no(p*2.3+7.)*.3+no(p*5.1+19.)*.15;}
    void main(){
      vec2 s=vec2(vS,vS*1.7),p=vP+(vec2(fb(vP*2.1+s),fb(vP*2.1+s+31.))-.5)*.5;
      float f=.86-length(p)+(fb(p*3.2+s)-.5)*.75;
      f*=1.-smoothstep(.82,1.,max(abs(vP.x),abs(vP.y)));
      if(f<=0.)discard;
      float thick=smoothstep(.14,.5,f+(fb(p*7.+s)-.5)*.35),a=smoothstep(0.,.07,f)*mix(.62,.94,thick);
      if(uHot>0.){gl_FragColor=vec4(vec3(seen(${G.senseV('oil')},vW)),a);return;}
      vec3 v=normalize(vW-cameraPosition),up=vec3(0.,1.,0.),r=reflect(v,up),l=lit(up,vW);
      vec3 film=.5+.5*cos(6.2832*(f*5.+fb(p*5.+s)*1.6)+vec3(0.,2.1,4.2));
      vec3 c=mix(mix(vec3(.13,.11,.1),film*.42,.4),vec3(.035,.022,.014),thick)*l;
      float fr=pow(1.-max(-v.y,0.),4.);
      c=mix(c,mix(uFogCol,uZen,clamp(r.y*1.4,0.,1.)),(.05+.35*fr)*(1.-.4*thick));
      c+=uSunCol*pow(max(dot(r,uSun),0.),40.)*.35;
      gl_FragColor=vec4(mix(c,fogC(vW),fogF(vW)),a);}`
  }));
  /* s: x,y(bottom),z, hx,hy(full height),hz, ang, hp, kind, side, parts */
  W.add = s => {
    s.ang = s.ang || 0; s.cs = Math.cos(s.ang); s.sn = Math.sin(s.ang); s.alive = true; s.max = s.hp; s.stamp = 0; G.structs.push(s);
    const r = Math.hypot(s.hx, s.hz), a = Math.abs(s.cs), b = Math.abs(s.sn), ex = Math.min(r, a * s.hx + b * s.hz), ez = Math.min(r, a * s.hz + b * s.hx);
    for (let i = Math.floor((s.x - ex) / GC); i <= Math.floor((s.x + ex) / GC); i++) for (let j = Math.floor((s.z - ez) / GC); j <= Math.floor((s.z + ez) / GC); j++) {
      const k = i * 8192 + j; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(s);
    }
    return s;
  };
  const dist3 = (s, x, y, z) => {
    const dx = x - s.x, dz = z - s.z, lx = Math.abs(dx * s.cs - dz * s.sn) - s.hx, lz = Math.abs(dx * s.sn + dz * s.cs) - s.hz, ly = y < s.y ? s.y - y : y - s.y - s.hy;
    return Math.hypot(Math.max(0, lx), Math.max(0, ly), Math.max(0, lz));
  };
  W.hitAt = (x, y, z, m = 0) => {
    const a = grid.get(key(x, z)); if (!a) return null;
    for (const s of a) if (s.alive && y < s.y + s.hy + m && y > s.y - m && dist3(s, x, y, z) <= m) return s;
    return null;
  };
  W.near = (x, z, r, f) => {
    stamp++;
    for (let i = Math.floor((x - r) / GC); i <= Math.floor((x + r) / GC); i++) for (let j = Math.floor((z - r) / GC); j <= Math.floor((z + r) / GC); j++) {
      const a = grid.get(i * 8192 + j); if (a) for (const s of a) if (s.stamp !== stamp) { s.stamp = stamp; f(s); }
    }
  };
  W.blast = (x, y, z, r, dmg, src) => W.near(x, z, r, s => {
    if (!s.alive || s.of) return; const d = dist3(s, x, y, z); if (d < r) W.hurt(s, dmg * (1 - (d / r) ** 1.4), src);
  });
  W.hurt = (s, d, src) => { if (!s.alive) return; if (s.of) { W.hurt(s.of, d, src); return; } if (shut(s, src)) return; if (G.net.on && G.net.struct(s, d, src)) return; if (s.obj && s.obj.kind === 'città' && src && !src.player && !src.human) d *= G.raze || 1; s.hp -= d; if (s.hp <= 0) W.kill(s, src); else hit(s); };
  /* the city and the American base cannot be touched until the war lets them (G.locked, 11-game); a guest does as the host says */
  const shut = (s, src) => { if (!s.obj || !G.locked || !G.locked(s.obj)) return false; if (src && src.player) G.warLocked(s.obj); return true; };
  const hit = s => { if (!s.obj || !G.warHit) return; if (s.obj.kind === 'città') G.warHit('città'); else if (s.obj.side === 'us' && (s.obj.kind === 'hangar' || s.obj.kind === 'radar') && G.mode === 'battaglia') G.warHit('base'); };
  /* quiet: true = already a heap, 'soft' = collapses without smoke */
  W.kill = (s, src, quiet) => {
    if (!s.alive || (G.net.client && G.net.wait()) || (quiet !== true && !G.net.client && shut(s, src))) return; s.alive = false; s.hp = 0; if (G.net.on) G.net.razed(s, src, quiet);
    if (s.parts) wreck(s, quiet);
    if (s.onKill) s.onKill(s, src, quiet);
    if (!quiet) {
      const h = s.y + s.hy * .4, big = Math.max(s.hx, s.hz);
      if (s.kind === 'tank' || s.kind === 'ammo' || s.kind === 'well') G.fx.boom(s.x, h, s.z, s.kind === 'ammo' ? 2.6 : 2.1, 'fuel');
      else if (s.kind !== 'span') { G.fx.dust(s.x, s.y + 12, s.z, big); }
      if (s.kind !== 'span' && s.kind !== 'pier') G.fx.fire(s.x, Math.max(W.ground(s.x, s.z), s.y) + 3, s.z, U.clamp(big / 16, .6, 2.2), s.kind === 'tank' ? 90 : 45);
    }
    if (s.obj) { s.obj.now -= s.max; hit(s); checkObj(s.obj, src); }
    if (G.onStructKilled) G.onStructKilled(s, src);
  };
  /* parts are instances {I,i,p,q,s} or plain meshes; the whole thing slumps about its base into a dark heap */
  const T = { m: new M4(), p: new V3(), q: new Q(), s: new V3(), e: new E() };
  function wreck(st, quiet) {
    const y0 = st.parts[0].p ? st.parts[0].p.y : 0, low = st.low || .17, r1 = U.rand(-.12, .12), r2 = U.rand(-.12, .12);
    for (const p of st.parts) {
      if (!p.I) { p.mesh.visible = false; continue; }
      p.I.color(p.i, 0x3b352f); p.I.sense(p.i, G.SENSE.parked); if (quiet !== true) p.I.burn(p.i, G.SENSE.wreck);      // hot at first, then cold like anything switched off
      if (p.live) { const a = p.I.mesh.geometry.attributes.aLive; a.setX(p.i, 0); a.needsUpdate = true; }
    }
    const pose = t => {
      const f = U.lerp(1, low, t);
      for (const p of st.parts) if (p.I) {
        T.q.setFromEuler(T.e.set(r1 * t, 0, r2 * t)).multiply(p.q);
        p.I.set(p.i, T.m.compose(T.p.set(p.p.x, y0 + (p.p.y - y0) * f, p.p.z), T.q, T.s.set(p.s.x, p.s.y * f, p.s.z)));
      }
    };
    if (quiet === true) pose(1); else { let t = 0; anims.push(dt => { t = Math.min(1, t + dt / 1.1); pose(t * t); return t < 1; }); }
  }
  function checkObj(o, src) {
    if (o.dead) return;
    const left = o.now / o.total;
    o.left = U.clamp((left - (1 - o.need)) / o.need, 0, 1);
    if (left <= 1 - o.need + 1e-6) { o.dead = true; o.left = 0; if (G.onObjective) G.onObjective(o, src); }
  }
  /* need: share of the total strength that must go before it counts */
  /* what the same places are called in Iraq */
  const NOMI = { [TX('Long Biên Bridge', 'Ponte Long Biên')]: TX('14 July Bridge', 'Ponte 14 Luglio'), [TX('Dragon’s Jaw', 'Fauci del Drago')]: TX('Kut Bridge', 'Ponte di Kut'), [TX('Duong Bridge', 'Ponte Duong')]: TX('Fallujah Bridge', 'Ponte di Falluja'), [TX('Viet Tri Bridge', 'Ponte Viet Tri')]: TX('Ramadi Bridge', 'Ponte di Ramadi'), [TX('Phu Ly Bridge', 'Ponte Phu Ly')]: TX('Habbaniyah Bridge', 'Ponte di Habbaniya'), [TX('Ninh Binh Bridge', 'Ponte Ninh Binh')]: TX('Hit Bridge', 'Ponte di Hit'), [TX('Ben Hai Bridge', 'Ponte Ben Hai')]: TX('Nasiriyah Bridge', 'Ponte di Nassiriya'), [TX('Dong Hoi Bridge', 'Ponte Dong Hoi')]: TX('Samawah Bridge', 'Ponte di Samawa'), [TX('Quang Khe Bridge', 'Ponte Quang Khe')]: TX('Safwan Bridge', 'Ponte di Safwan'), [TX('Song Ron Bridge', 'Ponte Song Ron')]: TX('Basra Bridge', 'Ponte di Bassora'), Raffineria: TX('Daura Refinery', 'Raffineria di Daura'), [TX('Gia Lâm Rail Yard', 'Scalo di Gia Lâm')]: TX('Baghdad Rail Yard', 'Scalo di Baghdad'), [TX('Trail Convoy', 'Colonna sul sentiero')]: TX('Iraqi Convoy', 'Colonna irachena') };
  /* and in Ukraine */
  const NEVE = { [TX('Long Biên Bridge', 'Ponte Long Biên')]: TX('Dnipro Bridge', 'Ponte sul Dnipro'), [TX('Dragon’s Jaw', 'Fauci del Drago')]: TX('Bila Tserkva Bridge', 'Ponte di Bila Tserkva'), [TX('Duong Bridge', 'Ponte Duong')]: TX('Vyshhorod Bridge', 'Ponte di Vyshhorod'), [TX('Viet Tri Bridge', 'Ponte Viet Tri')]: TX('Ukrainka Bridge', 'Ponte di Ukrainka'), [TX('Phu Ly Bridge', 'Ponte Phu Ly')]: TX('Irpin Bridge', 'Ponte di Irpin'), [TX('Ninh Binh Bridge', 'Ponte Ninh Binh')]: TX('Fastiv Bridge', 'Ponte di Fastiv'), [TX('Ben Hai Bridge', 'Ponte Ben Hai')]: TX('Sudzha Bridge', 'Ponte di Sudža'), [TX('Dong Hoi Bridge', 'Ponte Dong Hoi')]: TX('Shebekino Bridge', 'Ponte di Šebekino'), [TX('Quang Khe Bridge', 'Ponte Quang Khe')]: TX('Valuyki Bridge', 'Ponte di Valujki'), [TX('Song Ron Bridge', 'Ponte Song Ron')]: TX('Grayvoron Bridge', 'Ponte di Grajvoron'), [TX('Gia Lâm Rail Yard', 'Scalo di Gia Lâm')]: TX('Kyiv Rail Yard', 'Scalo di Kiev'), [TX('Trail Convoy', 'Colonna sul sentiero')]: TX('Ukrainian Convoy', 'Colonna ucraina'), [TX('American Convoy', 'Colonna americana')]: TX('Russian Convoy', 'Colonna russa'), [TX('Presidential Palace', 'Palazzo presidenziale')]: TX('Headquarters', 'Quartier generale'), [TX('Scud Launchers', 'Rampe Scud')]: TX('Rocket Launchers', 'Rampe di razzi'), 'Yankee Station': 'Kuznetsov', 'LHA Carrier': TX('Helicopter Carrier', 'Portaelicotteri') };
  W.placeName = k => (W.iraq ? NOMI : W.snow ? NEVE : {})[k] || k;
  W.objective = (key, side, kind, x, z, parts, need, value) => {
    if (kind !== 'città' && kind !== 'nave') for (const s of parts) { s.hp *= 3; s.max *= 3; }      // the targets on the ground take three times as much as any other building; not the cities
    const o = { key, name: W.placeName(key), side, kind, x, z, y: W.ground(x, z) + 20, parts, need, value, left: 1, dead: false, total: parts.reduce((a, s) => a + s.max, 0) }; o.now = o.total;
    for (const s of parts) s.obj = o; W.objectives.push(o); return o;
  };

  /* ---------- building it all ---------- */
  W.buildSites = mats => {
    const gen = W.gen; let rnd = U.rng(1968); const scene = W.sites = new THREE.Group(); W.scene.add(scene);   // the city draws from its own fixed dice
    const R = (a, b) => a + rnd() * (b - a), pick = a => a[rnd() * a.length | 0], gy = (x, z) => W.height(x, z);

    /* unit shapes, base at y=0 */
    const boxG = new GB(); boxG.box(0, .5, 0, 1, 1, 1, 0xffffff);
    const roofG = new GB(); { const a = [-.5, 0, -.5], b = [.5, 0, -.5], c = [.5, 0, .5], d = [-.5, 0, .5], e = [-.5, 1, 0], f = [.5, 1, 0], r = [0, .3, 0]; roofG.quad(a, b, f, e, 0xffffff, r); roofG.quad(d, c, f, e, 0xe8e0d8, r); roofG.tri(a, d, e, 0xd8d0c4, r); roofG.tri(b, c, f, 0xd8d0c4, r); }
    const cylG = new GB(); { const n = 10; for (let i = 0; i < n; i++) { const a = i / n * U.TAU, b = (i + 1) / n * U.TAU, p = [Math.cos(a) / 2, 0, Math.sin(a) / 2], q = [Math.cos(b) / 2, 0, Math.sin(b) / 2], P = [p[0], 1, p[2]], K = [q[0], 1, q[2]]; cylG.quad(p, q, K, P, 0xffffff, [0, .5, 0]); cylG.tri(P, K, [0, 1.06, 0], 0xd9dcd6, [0, 0, 0]); } }
    const stackG = new GB(); { const n = 8; for (let k = 0; k < 6; k++) for (let i = 0; i < n; i++) { const w = y => .5 - y * .2, P = (t, y) => [Math.cos(t) * w(y), y, Math.sin(t) * w(y)], a = i / n * U.TAU, b = (i + 1) / n * U.TAU; stackG.quad(P(a, k / 6), P(b, k / 6), P(b, (k + 1) / 6), P(a, (k + 1) / 6), k === 5 ? 0xc0453a : k === 4 ? 0xf0ece2 : 0xd0c8ba, [0, (k + .5) / 6, 0]); } }
    const hangG = new GB(); { const n = 6; for (let i = 0; i < n; i++) { const P = (k, z) => [-Math.cos(k / n * Math.PI) / 2, Math.sin(k / n * Math.PI), z]; hangG.quad(P(i, -.5), P(i + 1, -.5), P(i + 1, .5), P(i, .5), 0xffffff, [0, 0, 0]); hangG.tri(P(i, -.5), P(i + 1, -.5), [0, 0, -.5], 0xc9c9bf, [0, .2, 0]); hangG.tri(P(i, .5), P(i + 1, .5), [0, 0, .5], 0x3a3f3c, [0, .2, 0]); } }
    const CAP = W.snow ? 1900 : 1450, bg = boxG.geo(); bg.setAttribute('aLive', new THREE.InstancedBufferAttribute(new Float32Array(CAP).fill(1), 1));
    const I = W.inst = {
      bld: new G.Inst(bg, W.matWin = W.matWin || G.matWindows(), CAP, scene), box: new G.Inst(boxG.geo(), mats.inst, 2600, scene), roof: new G.Inst(roofG.geo(), mats.inst, 1150, scene),
      cyl: new G.Inst(cylG.geo(), mats.inst, 140, scene), stack: new G.Inst(stackG.geo(), mats.inst, 20, scene), hang: new G.Inst(hangG.geo(), mats.inst, 60, scene)
    };
    if (W.modern) {                                        // dome, oil derrick, beam pump, missile on its lorry
      const N = (n, f) => { const g = new GB(); f(g); return new G.Inst(g.geo(), mats.inst, n, scene); };
      I.dome = N(48, g => { const n = 12, m = 5, P = (a, b) => [Math.cos(a) * Math.cos(b) / 2, Math.sin(b), Math.sin(a) * Math.cos(b) / 2]; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i / n * U.TAU, b = (i + 1) / n * U.TAU, c = j / m * Math.PI / 2, d = (j + 1) / m * Math.PI / 2; g.quad(P(a, c), P(b, c), P(b, d), P(a, d), 0xffffff, [0, 0, 0]); } });
      I.der = N(20, g => { const c = 0x6b6f6c; for (const s of [-1, 1]) for (const t of [-1, 1]) g.beam([s * 5, 0, t * 5], [s * 1.1, 36, t * 1.1], .7, c); for (let k = 0; k < 5; k++) { const h = 3 + k * 7, w = 5 - h / 36 * 3.9, h2 = h + 7, w2 = 5 - h2 / 36 * 3.9; for (const s of [-1, 1]) { g.beam([-w, h, s * w], [w, h, s * w], .4, 0x858a86); g.beam([s * w, h, -w], [s * w, h, w], .4, 0x858a86); g.beam([-w, h, s * w], [w2, h2, s * w2], .35, 0x858a86); g.beam([s * w, h, w], [s * w2, h2, -w2], .35, 0x858a86); } } g.box(0, 1, 0, 14, 2, 14, 0x5a5650); g.box(0, 37, 0, 3.4, 2, 3.4, 0xb8463a); });
      I.pump = N(40, g => { g.box(0, .5, 1, 5, 1, 15, 0x6b6557); for (const s of [-1, 1]) g.beam([s * 1.6, 1, 1], [0, 9, 0], .7, 0x4f5a5c); g.beam([0, 10.4, -7], [0, 8.6, 7], 1.1, 0xc98a2c, .8); g.box(0, 9.6, -7.4, 1.1, 3.6, 1.6, 0x3b3f40); g.beam([0, 9.4, -7.8], [0, .5, -7.8], .22, 0x2b2d2e); g.box(0, 2.6, 7, 2.6, 4, 2.6, 0x3b4a50); g.beam([0, 8.6, 6.6], [0, 2.4, 6.6], .5, 0x8c3b2e); });
      /* cooling tower: wide at the foot, narrow at three quarters, open at the top */
      if (W.snow) I.cool = N(4, g => { const n = 18, m = 7, w = y => .5 * Math.sqrt(.3 + 1.15 * (y - .78) ** 2), P = (a, y) => [Math.cos(a) * w(y), y, Math.sin(a) * w(y)]; for (let i = 0; i < n; i++) { const a = i / n * U.TAU, b = (i + 1) / n * U.TAU; for (let j = 0; j < m; j++) g.quad(P(a, j / m), P(b, j / m), P(b, (j + 1) / m), P(a, (j + 1) / m), j ? 0xffffff : 0x6f7476, [0, (j + .5) / m, 0]); g.tri(P(a, .985), P(b, .985), [0, .97, 0], 0x3c4144, [0, 0, 0]); } });
      I.scud = N(8, g => { g.box(0, 1.6, 0, 3, 1.2, 13, 0x7a6f4c); for (const s of [-1, 1]) for (const z of [-4.6, -1.8, 1.8, 4.6]) g.box(s * 1.4, .9, z, .8, 1.8, 1.8, 0x1e1f1c); g.box(0, 3, -5.2, 2.9, 2, 2.4, 0x85794f); g.loft([[-6.6, 6.2, .1, .1], [-4.4, 6.2, .9, .9], [4.6, 6.2, .9, .9], [5.2, 6.2, .7, .7]], 8, 0x6e7a52); g.beam([0, 2.2, 5], [0, 5.6, 5], .8, 0x4c4a3a); g.beam([0, 2.2, -1], [0, 5.6, -1], .6, 0x4c4a3a); });
    }
    const put = (k, x, y, z, w, h, d, col, ang = 0, o = {}) => {
      const p = Object.assign({ I: I[k], p: new V3(x, y, z), q: new Q().setFromAxisAngle(Y, ang), s: new V3(w, h, d) }, o);
      p.i = p.I.add(T.m.compose(p.p, p.q, p.s), col); p.I.gnd(p.i, W.tint(x, z)); if (k === 'scud') p.I.sense(p.i, G.SENSE.parked); if (k === 'bld') p.live = 1; return p;
    };
    /* simple solid block; returns the structure */
    const block = (k, x, z, w, h, d, col, o = {}) => {
      const y = o.y === undefined ? Math.min(gy(x, z), gy(x + w / 2, z), gy(x - w / 2, z), gy(x, z + d / 2)) - 1 : o.y;
      const parts = [put(k, x, y, z, w, h, d, col, o.ang)].concat(o.extra ? o.extra(y) : []); if (o.kind === 'wagon') parts[0].I.sense(parts[0].i, G.SENSE.parked);
      return W.add({ x, y: y - 8, z, hx: w / 2, hy: h + 8, hz: d / 2, ang: o.ang, hp: o.hp || 60, kind: o.kind || 'bld', side: o.side || 'vp', parts });
    };

    /* flat overlays: roads, runways, aprons */
    const ov = new GB(), strip = (x0, z0, x1, z1, w, col, dy = .5, step = 60) => { col = [col, w / 64];
      const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(L / step)), nx = -(z1 - z0) / L * w / 2, nz = (x1 - x0) / L * w / 2; let p = null;
      for (let i = 0; i <= n; i++) {
        const t = i / n, x = U.lerp(x0, x1, t), z = U.lerp(z0, z1, t), a = [x + nx, gy(x + nx, z + nz) + dy, z + nz], b = [x - nx, gy(x - nx, z - nz) + dy, z - nz];
        if (p && a[1] > 1.5 && b[1] > 1.5 && p[0][1] > 1.5) ov.quad(p[0], p[1], b, a, col, [x, -999, z]); p = [a, b];
      }
    };

    /* ---- bridges ---- */
    const spanGeo = {}, mkSpan = (style, L) => {
      const k = style + Math.round(L); if (spanGeo[k]) return spanGeo[k];
      const g = new GB(), h = L / 2, st = 0x4d5a55, st2 = 0x5d6b64;
      g.box(0, 0, 0, L + .5, 2.2, 13, style === 'gir' ? 0xa9a496 : 0x77736a); g.box(0, 1.2, 0, L + .5, .3, 9, 0x4a4a48);
      for (const z of [-6.6, 6.6]) {
        if (style === 'truss') {                        // humped steel truss
          const P = [[-h, 1], [-h * .62, 10], [0, 14.5], [h * .62, 10], [h, 1]];
          for (let i = 0; i < 4; i++) g.beam([P[i][0], P[i][1], z], [P[i + 1][0], P[i + 1][1], z], 1.3, st);
          for (const p of [P[1], P[2], P[3], [-h * .31, 12.2], [h * .31, 12.2]]) g.beam([p[0], 1, z], [p[0], p[1], z], .9, st2);
          g.beam([-h * .62, 10, z], [-h * .31, 1, z], .8, st2); g.beam([h * .62, 10, z], [h * .31, 1, z], .8, st2); g.beam([-h * .31, 1, z], [0, 14.5, z], .8, st2); g.beam([h * .31, 1, z], [0, 14.5, z], .8, st2);
        } else if (style === 'arch') {                  // rounded jaw-like arch
          let p = null; for (let i = 0; i <= 8; i++) { const t = i / 8, q = [U.lerp(-h, h, t), 1 + Math.sin(t * Math.PI) * 19, z]; if (p) g.beam(p, q, 1.7, 0x6e5a48); if (i % 8) g.beam([q[0], 1, z], q, .8, 0x7d6853); p = q; }
        } else g.box(0, 2.2, z * .95, L, 1.6, .7, 0xc9c4b4);
      }
      if (style !== 'gir') for (const x of style === 'arch' ? [-h * .3, 0, h * .3] : [-h * .62, 0, h * .62]) g.beam([x, style === 'arch' ? 18 : x ? 10 : 14.5, -6.6], [x, style === 'arch' ? 18 : x ? 10 : 14.5, 6.6], .8, st2);
      return spanGeo[k] = g.geo();
    };
    const bridge = (name, side, ri, x, len, n, style, value) => {
      const pts = W.rivers[ri].p; let bi = 0, bd = 1e9; pts.forEach((p, i) => { const d = Math.abs(p[0] - x); if (d < bd) { bd = d; bi = i; } });
      const a = pts[Math.max(0, bi - 1)], b = pts[Math.min(pts.length - 1, bi + 1)], tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz), ux = -tz / l, uz = tx / l;
      const cx = pts[bi][0], cz = pts[bi][1], ang = Math.atan2(-uz, ux), L = len / n, dy = 27, parts = [], geo = mkSpan(style, L), col = [];
      for (let i = 0; i < n; i++) {
        const o = (i + .5) * L - len / 2, px = cx + ux * o, pz = cz + uz * o, m = new THREE.Mesh(geo, W.matFlat); m.sense = G.SENSE.building;
        m.position.set(px, dy, pz); m.rotation.y = ang; scene.add(m);
        const s = W.add({ x: px, y: dy - 3, z: pz, hx: L / 2, hy: style === 'gir' ? 7 : 19, hz: 8, ang, hp: 150, kind: 'span', side, mesh: m, idx: i });
        s.onKill = (q, src, quiet) => drop(s, col, quiet === true); parts.push(s); col.push(s);
        if (i) { const o2 = i * L - len / 2, qx = cx + ux * o2, qz = cz + uz * o2, g0 = Math.min(0, gy(qx, qz)) - 2; put('box', qx, g0, qz, 6, dy - 1 - g0, 17, 0x9c9484, ang); }
      }
      for (const e of [-1, 1]) {                        // ramps and abutments
        const x0 = cx + ux * e * len / 2, z0 = cz + uz * e * len / 2, x1 = x0 + ux * e * 190, z1 = z0 + uz * e * 190, g1 = gy(x1, z1), w = 6.5, vx = -uz * w, vz = ux * w;
        const p = [[x0 + vx, dy + 1, z0 + vz], [x0 - vx, dy + 1, z0 - vz], [x1 - vx, g1 + .6, z1 - vz], [x1 + vx, g1 + .6, z1 + vz]], b0 = p.map(v => [v[0], Math.min(gy(v[0], v[2]), 4) - 6, v[2]]), rf = [(x0 + x1) / 2, 0, (z0 + z1) / 2];
        ov.quad(p[0], p[1], p[2], p[3], 0x5a5853, rf); for (const k of [0, 1, 3]) ov.quad(p[k], p[(k + 1) % 4], b0[(k + 1) % 4], b0[k], 0x9c9484, rf);
        ends[name] = ends[name] || []; ends[name].push([x1, z1]);
      }
      const ob = W.objective(name, side, 'ponte', cx, cz, parts, 1 / n * .99, value); ob.y = dy + 6; ob.ang = ang; ob.len = len; ob.span = L; return ob;
    };
    const ends = W.bridgeEnds = {};
    /* a span lets go at one end, swings down and sinks; neighbours may follow */
    function drop(s, all, quiet) {
      const m = s.mesh, e = rndSign(), q0 = m.quaternion.clone(), y0 = m.position.y, ax = new V3(0, 0, 1); let t = 0, wet = false;
      if (quiet) { m.quaternion.multiply(T.q.setFromAxisAngle(ax, e * .75)); m.position.y = y0 - 34; return; }
      G.fx.dust(s.x, s.y + 4, s.z, 26);
      anims.push(dt => {
        t += dt; const f = Math.min(1.9, t * t * .75);
        m.quaternion.copy(q0).multiply(T.q.setFromAxisAngle(ax, e * Math.min(.75, f * .55))); m.position.y = y0 - f * 21;
        if (!wet && f > 1.15) { wet = true; G.fx.splash(s.x, s.z, 2.6); }
        if (f >= 1.9) { m.position.y = y0 - 34; return false; } return true;
      });
      for (const n of all) if (n.alive && Math.abs(n.idx - s.idx) === 1 && Math.random() < .3) { let w = U.rand(.5, 1.4); anims.push(dt => { w -= dt; if (w > 0) return true; W.kill(n, null); return false; }); }
    }
    const rndSign = () => Math.random() < .5 ? -1 : 1;
    /* a crossing with low banks somewhere between x0 and x1 */
    const wild = U.rng(gen.seed * 31 + 5), WR = (a, b) => a + wild() * (b - a), spot = (ri, x0, x1, len) => {
      const l = W.rivers[ri].p; let best = (x0 + x1) / 2, bs = 1e9;
      for (let t = 0; t < 60; t++) { const x = WR(x0, x1); let i = 1; while (i < l.length - 2 && l[i][0] < x) i++; const tx = l[i + 1][0] - l[i - 1][0], tz = l[i + 1][1] - l[i - 1][1], q = Math.hypot(tx, tz), e = len / 2 + 190, h1 = gy(l[i][0] - tz / q * e, l[i][1] + tx / q * e), h2 = gy(l[i][0] + tz / q * e, l[i][1] - tx / q * e), s = Math.abs(h1 - 16) + Math.abs(h2 - 16) + (h1 < 3 || h2 < 3 ? 400 : 0) + (W.pads(l[i][0], l[i][1], 420) ? 900 : 0) + Math.abs(tz / q) * 40; if (s < bs) { bs = s; best = l[i][0]; } if (bs < 14) break; } return best;
    };
    const pickW = a => a[wild() * a.length | 0], C = W.CITY, w1 = W.rivers[1].w + 220, w2 = W.rivers[2].w + 230;
    bridge(TX('Long Biên Bridge', 'Ponte Long Biên'), 'vp', 0, C.x, 760, 9, 'truss', 9);
    const jaw = bridge(TX('Dragon’s Jaw', 'Fauci del Drago'), 'vp', 2, spot(2, -2500, 6200, w2), w2, Math.round(w2 / 95), 'arch', 9);      // on its own river, half way from Vinh to the city
    bridge(pickW([TX('Duong Bridge', 'Ponte Duong'), TX('Viet Tri Bridge', 'Ponte Viet Tri'), TX('Phu Ly Bridge', 'Ponte Phu Ly'), TX('Ninh Binh Bridge', 'Ponte Ninh Binh')]), 'vp', 0, spot(0, C.x - 11200, C.x - 3700, 650), 650, 8, 'gir', 8);
    const south = pickW([TX('Ben Hai Bridge', 'Ponte Ben Hai'), TX('Dong Hoi Bridge', 'Ponte Dong Hoi'), TX('Quang Khe Bridge', 'Ponte Quang Khe'), TX('Song Ron Bridge', 'Ponte Song Ron')]); bridge(south, 'us', 1, spot(1, -7500, -1500, w1), w1, Math.round(w1 / 78), pickW(['truss', 'gir', 'truss']), 9);

    /* ---- the city ---- */
    const S = 156, dry = W.iraq, snow = W.snow, white = [0xeef3f6, 0xe4ebef, 0xf4f7f8, 0xdbe3e8], walls = snow ? [0xc9c4ba, 0xb9bcbf, 0xd6cfc0, 0xa9b0b5, 0xcdb9a0, 0xbfc7cc, 0xb8a48e, 0xdedad0, 0x9fa7ac] : dry ? [0xd8c096, 0xcdb384, 0xe2cfa8, 0xc4a878, 0xd0bb98, 0xbda27a, 0xdccbab, 0xc9b28c, 0xb59a70] : [0xd9c9a3, 0xcdbb98, 0xe3d9c2, 0xbfc3bd, 0xc9a27c, 0xd6b45f, 0xa9b3b5, 0xdcd2c8, 0xb58f78], tiles = snow ? white : [0xa9553b, 0x96482f, 0xb5674a, 0x7c5142];
    const keep = (x, z, m) => W.riverDist(x, z) > m && !W.pads(x, z, 60) && Object.values(ends).every(e => e.every(p => Math.hypot(p[0] - x, p[1] - z) > 95)) && !W.nearBridge(x, z);
    W.nearBridge = (x, z) => W.objectives.some(o => { if (o.kind !== 'ponte') return false; const dx = x - o.x, dz = z - o.z, c = Math.cos(o.ang), s = Math.sin(o.ang); return Math.abs(dx * c - dz * s) < o.len / 2 + 200 && Math.abs(dx * s + dz * c) < 60; });
    /* block after block of houses, higher in the middle. spot(i, j): where a block stands and how far out it is (1: the edge); tall: how high the middle is, 1 in the capital */
    const houses = (town, I0, J0, spot, cap, tall) => { let nB = 0; for (let j = -J0; j <= J0; j++) for (let i = -I0; i <= I0; i++) {
      const [bx, bz, d] = spot(i, j);
      if (d > .97) continue;
      if (rnd() < .05 + d * .3) continue;
      const core = d < .36, n = core ? 2 : 2 + (rnd() * 2.7 | 0);
      for (let k = 0; k < n; k++) {
        const x = bx + (n === 1 ? R(-22, 22) : (k % 2 ? 1 : -1) * (core ? R(38, 44) : R(32, 42))), z = bz + (n < 3 ? R(-32, 32) : (k > 1 ? 1 : -1) * R(32, 42));
        const big = core && rnd() < .6, w = big ? R(46, 74) : R(28, 50), dd = big ? R(46, 74) : R(28, 50), h = big ? R(56, 135) * tall : core ? R(28, 58) : R(15, 36);
        const col = pick(walls), tl = pick(tiles), fl = pick(snow ? white : dry ? [0xb8a27a, 0xa89570, 0xc4b088, 0x9c8a68] : [0x8b8478, 0x9a9184, 0x77716a, 0x8f5b44]), gable = rnd() < (snow ? .35 : .8) && !big && h < 30 && !dry, rc = gable ? tl : fl;
        if (!keep(x, z, 60) || gy(x, z) < 6 || nB >= cap) continue; nB++;
        town.push(block('bld', x, z, w, h, dd, col, { hp: 30 + w * dd * h * .00055, extra: y => [gable ? put('roof', x, y + h, z, w + 4, h * .38 + 2, dd + 4, rc) : put('box', x, y + h, z, w + 1.6, 1.8, dd + 1.6, rc)] }));
      }
    } }, town = []; houses(town, 15, 12, (i, j) => [C.x + i * S, C.z + j * S, Math.hypot(i * S / C.rx, j * S / C.rz)], 900, 1);
    for (let i = -8; i <= 8; i++) { const x = C.x + (i * 2 + .5) * S; if (Math.abs(i * 2 * S / C.rx) < .96) { const h = C.rz * Math.sqrt(1 - ((x - C.x) / C.rx) ** 2) * .97; strip(x, C.z - h, x, C.z + h, 15, 0x77736a, 1); } }
    for (let j = -6; j <= 6; j++) { const z = C.z + (j * 2 + .5) * S; if (Math.abs((z - C.z) / C.rz) < .96) { const h = C.rx * Math.sqrt(1 - ((z - C.z) / C.rz) ** 2) * .97; strip(C.x - h, z, C.x + h, z, 15, 0x77736a, 1); } }
    let holy = null;
    /* pagoda and flag tower: two things to recognise the centre by */
    if (dry) {
      const mosque = (x, z, k) => { const y = gy(x, z), ps = [put('box', x, y, z, 62 * k, 20 * k, 62 * k, 0xe4d6b4), put('cyl', x, y + 20 * k, z, 38 * k, 8 * k, 38 * k, 0xdccba4), put('dome', x, y + 28 * k, z, 40 * k, 24 * k, 40 * k, 0x2f8f9a)]; for (const e of [-1, 1]) for (const f of [-1, 1]) { ps.push(put('cyl', x + e * 36 * k, y, z + f * 36 * k, 7 * k, 62 * k, 7 * k, 0xe9dcbc)); ps.push(put('dome', x + e * 36 * k, y + 62 * k, z + f * 36 * k, 9 * k, 11 * k, 9 * k, 0x2f8f9a)); } town.push(W.add({ x, y: y - 5, z, hx: 38 * k, hy: 48 * k, hz: 38 * k, hp: 220, kind: 'bld', side: 'vp', parts: ps })); };
      mosque(C.x + 840, C.z + 940, 1.15); mosque(C.x - 760, C.z + 420, .8);
      /* the crossed swords over the parade ground */
      const x = C.x - 1120, z = C.z + 800, y = gy(x, z), ps = [put('box', x - 34, y, z, 9, 13, 9, 0x8d8a80), put('box', x + 34, y, z, 9, 13, 9, 0x8d8a80)]; for (const e of [-1, 1]) for (let i = 0; i < 7; i++) { const t = i / 7, u = (i + 1) / 7, X = q => x + e * (34 - 44 * q), H = q => y + 13 + 34 * Math.sin(q * 1.75), l = Math.hypot(X(u) - X(t), H(u) - H(t)); ps.push(put('box', X(t), H(t), z + e * 1.6, 2.4 - t * 1.3, l + .4, 1.4, 0xcfd3d2, 0, { q: new Q().setFromUnitVectors(Y, T.p.set(X(u) - X(t), H(u) - H(t), 0).normalize()) })); } town.push(W.add({ x, y: y - 5, z, hx: 38, hy: 52, hz: 5, hp: 220, kind: 'bld', side: 'vp', parts: ps }));
    } else if (snow) {
      /* white churches under gilded domes, and a tall obelisk on the hill */
      const church = (x, z, k, to = town) => { const y = gy(x, z), ps = [put('box', x, y, z, 52 * k, 24 * k, 44 * k, 0xeceae2), put('box', x, y + 24 * k, z, 40 * k, 8 * k, 34 * k, 0xf4f3ee)]; for (const [a, b, w, h] of [[0, 0, 16, 26], [-17, -13, 9, 14], [17, -13, 9, 14], [-17, 13, 9, 14], [17, 13, 9, 14]]) { ps.push(put('cyl', x + a * k, y + 28 * k, z + b * k, w * k, h * k, w * k, 0xf0eee6)); ps.push(put('dome', x + a * k, y + (28 + h) * k, z + b * k, w * 1.3 * k, w * k, w * 1.3 * k, 0xd9a92c)); ps.push(put('box', x + a * k, y + (27 + h + w) * k, z + b * k, .8 * k, 7 * k, .8 * k, 0xe0b43a)); } to.push(W.add({ x, y: y - 5, z, hx: 27 * k, hy: 60 * k, hz: 23 * k, hp: 220, kind: 'bld', side: 'vp', parts: ps })); };
      holy = church; church(C.x + 840, C.z + 940, 1.15); church(C.x - 760, C.z + 420, .85);
      { const x = C.x - 1120, z = C.z + 800, y = gy(x, z), ps = [put('box', x, y, z, 42, 10, 42, 0xc3c6c6), put('box', x, y + 10, z, 22, 8, 22, 0xd2d5d5), put('box', x, y + 18, z, 7, 74, 7, 0xdfe2e2), put('dome', x, y + 92, z, 10, 8, 10, 0xd9a92c)]; town.push(W.add({ x, y: y - 5, z, hx: 21, hy: 62, hz: 21, hp: 220, kind: 'bld', side: 'vp', parts: ps })); }
    } else {
    { const x = C.x + 840, z = C.z + 940, y = gy(x, z), ps = []; for (let k = 0; k < 5; k++) { const w = 34 - k * 5; ps.push(put('box', x, y + k * 13, z, w * .72, 13, w * .72, 0xd8b25a)); ps.push(put('roof', x, y + k * 13 + 9.5, z, w * 1.35, 6, w * 1.35, 0xa23b2c)); } town.push(W.add({ x, y: y - 5, z, hx: 14, hy: 72, hz: 14, hp: 140, kind: 'bld', side: 'vp', parts: ps })); }
    { const x = C.x - 1120, z = C.z + 800, y = gy(x, z); const ps = [put('box', x, y, z, 42, 12, 42, 0xb9a88a), put('box', x, y + 12, z, 28, 12, 28, 0xc6b698), put('box', x, y + 24, z, 10, 34, 10, 0xb9a88a), put('box', x, y + 58, z, .9, 26, .9, 0xe8e4d8), put('box', x + 9, y + 71, z, 17, 11, .6, 0xd32a22)]; town.push(W.add({ x, y: y - 5, z, hx: 21, hy: 62, hz: 21, hp: 220, kind: 'bld', side: 'vp', parts: ps })); }
    }
    W.city = W.objective(C.name, 'vp', 'città', C.x, C.z, town, .7, 0); W.city.y = 90; W.city.rx = C.rx; W.city.rz = C.rz;       // seven tenths of it in ruins and the city is lost
    /* ---- Odessa, only in Ukraine: lower houses along the shore, the opera house, and a harbour with its breakwater and lighthouse. It has to fall before the capital ---- */
    W.port = null; const Q0 = W.PORT; if (Q0) {
      rnd = U.rng(gen.seed * 17 + 3); const port = [], sh = z => W.coast(z), solid = (x, y, z, w, h, d, hp, ps) => port.push(W.add({ x, y: y - 4, z, hx: w / 2, hy: h + 4, hz: d / 2, hp, kind: 'bld', side: 'vp', parts: ps }));
      houses(port, 7, 10, (i, j) => { const z = Q0.z + j * S, x = sh(z) - Q0.off + i * S; return [x, z, x > sh(z) - 190 ? 9 : Math.hypot(i * S / Q0.rx, j * S / Q0.rz)]; }, 320, .55);
      for (const k of [-1260, -640, -20]) for (let j = -9; j < 9; j++) { const a = Q0.z + j * 156, b = a + 156; if (Math.hypot((k + Q0.off) / Q0.rx, (a + 78 - Q0.z) / Q0.rz) < .95 && k < -100 || k === -20 && Math.abs(j + .5) < 8) strip(sh(a) + (k === -20 ? -150 : k), a, sh(b) + (k === -20 ? -150 : k), b, k === -20 ? 20 : 15, 0x77736a, 1); }
      for (const j of [-3, -1, 1, 3]) { const z = Q0.z + (j * 2 + .5) * S, h = Q0.rx * Math.sqrt(1 - ((z - Q0.z) / Q0.rz) ** 2) * .97; strip(sh(z) - Q0.off - h, z, sh(z) - 150, z, 15, 0x77736a, 1); }
      { const z = Q0.z - 78, x = sh(z) - 330, y = gy(x, z); solid(x, y, z, 74, 44, 92, 220, [put('box', x, y, z, 60, 22, 92, 0xe6d3a0), put('cyl', x + 34, y, z, 46, 26, 46, 0xf0e4c0), put('box', x - 6, y + 22, z, 40, 14, 54, 0xdcc894), put('dome', x + 30, y + 26, z, 42, 15, 42, 0x8c6a4c), put('dome', x - 8, y + 36, z, 34, 12, 34, 0x7c9a8c)]); }
      holy(sh(Q0.z + 390) - 700, Q0.z + 390, .95, port);
      /* three piers with cranes, containers and a ship alongside */
      for (const k of [-1, 0, 1]) {
        const z = Q0.z + k * 430 + 30, x0 = sh(z) - 60, L = 430, y = 5; put('box', x0 + L / 2, -32, z, L, 32 + y, 62, 0xa7a9a6);
        for (let i = 0; i < 3; i++) { const x = x0 + 150 + i * 105, c = [0xc8642c, 0x3f6f9c, 0xd0a83a][(i + k + 3) % 3], ps = []; for (const e of [-1, 1]) for (const f of [-1, 1]) ps.push(put('box', x + e * 8, y, z + f * 12, 2.2, 38, 2.2, c)); ps.push(put('box', x, y + 36, z, 19, 4, 27, c), put('box', x, y + 40, z + 12, 4, 3.4, 92, c), put('box', x, y + 43, z - 8, 9, 7, 9, 0xe6e9ea), put('box', x, y + 40, z, 2.6, 22, 2.6, c)); solid(x, y, z, 20, 62, 28, 70, ps); }
        for (let i = 0; i < 8; i++) { const x = x0 + 30 + i * 46, h = 5 + (rnd() * 3 | 0) * 5; if (rnd() < .75) solid(x, y, z - 20, 30, h, 13, 30, [put('box', x, y, z - 20, 30, h, 13, pick([0x9c4a34, 0x3e5f7c, 0x4f7a58, 0xb08a3c, 0x8a8f92]))]); }
        if (k < 1) { const x = x0 + L * .6, w = z + 54, c = pick([0x7a2f2a, 0x2c4256, 0x33443a]), ps = [put('box', x, -4, w, 168, 12, 25, c), put('box', x + 92, -3, w, 20, 11, 15, c), put('box', x - 66, 8, w, 24, 22, 22, 0xeceeec), put('box', x - 66, 30, w, 8, 9, 8, 0xc8642c)]; for (let i = 0; i < 6; i++) ps.push(put('box', x - 38 + i * 20, 8, w, 18, 5 + (rnd() * 3 | 0) * 4, 21, pick([0x9c4a34, 0x3e5f7c, 0x4f7a58, 0xb08a3c, 0xd9dde0]))); solid(x, 0, w, 190, 30, 25, 160, ps); }
      }
      /* the breakwater and its lighthouse */
      for (let i = 0; i < 10; i++) { const z = Q0.z - 560 + i * 120, x = sh(Q0.z) + 640; put('box', x, -48, z, 22, 53, 124, i % 2 ? 0x94989a : 0xa0a4a5); }
      { const x = sh(Q0.z) + 640, z = Q0.z - 600; solid(x, 5, z, 16, 48, 16, 60, [put('box', x, -48, z, 40, 54, 40, 0x94989a), put('cyl', x, 6, z, 11, 34, 11, 0xf2f4f4), put('cyl', x, 40, z, 8, 6, 8, 0x3a3f42), put('dome', x, 46, z, 10, 5, 10, 0xb8322a)]); }
      W.port = W.objective(Q0.name, 'vp', 'città', Q0.x, Q0.z, port, .7, 0); W.port.y = 80; W.port.rx = Q0.rx * .8; W.port.rz = Q0.rz;
    }
    /* the cities in the order they have to fall, and the one that comes next */
    W.cities = W.port ? [W.port, W.city] : [W.city]; W.nextCity = () => W.port && !W.port.dead ? W.port : W.city;

    /* ---- northern industry ---- */
    rnd = wild;                                          // from here on the dice belong to this map
    { // power station
      const { x, z } = gen.plant, P = [];
      P.push(block('bld', x - 60, z, 150, 46, 80, 0xb8b2a4, { hp: 330, kind: 'plant' }), block('bld', x + 85, z - 20, 90, 30, 110, 0xa8a497, { hp: 220, kind: 'plant' }), block('box', x - 40, z + 110, 120, 16, 60, 0x8d8a80, { hp: 130, kind: 'plant' }));
      for (const k of [0, 1, 2]) { P.push(block('stack', x - 110 + k * 46, z - 78, 17, 104, 17, 0xffffff, { hp: 90, kind: 'plant' })); }
      W.objective(TX('Power Plant', 'Centrale elettrica'), 'vp', 'centrale', x, z, P, .7, 8).y = 90;
      W.smokes.push({ s: P[3], x: x - 110, y: gy(x, z) + 104, z: z - 78 }, { s: P[4], x: x - 64, y: gy(x, z) + 104, z: z - 78 });
      for (let i = 0; i < 6; i++) put('box', x + 160 + (i % 3) * 36, gy(x, z), z + 90 + (i / 3 | 0) * 40, 3, 26, 3, 0x5f6a66);
    }
    { // oil refinery
      const { x, z } = gen.refinery, P = [];
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const w = 46 + (i * j % 2) * 10; P.push(block('cyl', x - 190 + i * 100, z - 110 + j * 95, w, 22 + (i + j) % 2 * 7, w, (i + j) % 3 ? 0xe4e4dc : 0xc8ccc4, { hp: 70, kind: 'tank' })); }
      P.push(block('bld', x + 250, z - 60, 60, 24, 120, 0xb0a48e, { hp: 120, kind: 'plant' }), block('stack', x + 250, z + 90, 9, 70, 9, 0xffffff, { hp: 60, kind: 'plant' }), block('stack', x + 290, z + 60, 7, 54, 7, 0xffffff, { hp: 60, kind: 'plant' }));
      W.objective(TX('Refinery', 'Raffineria'), 'vp', 'deposito', x, z, P, .65, 8).y = 50; W.smokes.push({ s: P[13], x: x + 250, y: gy(x, z) + 70, z: z + 90, flame: 1 });
    }
    { // rail yard
      const { x, z } = W.YARD, P = [];
      for (let k = 0; k < 6; k++) strip(x - 640, z - 90 + k * 34, x + 640, z - 90 + k * 34, 5, 0x6d5f50, .9, 160);
      for (let k = 0; k < 6; k++) for (let i = 0; i < 9; i++) if (rnd() < .62) P.push(block('box', x - 480 + i * 105 + R(-20, 20), z - 90 + k * 34, 46, 11, 11, pick([0x6b4535, 0x53604f, 0x7a6a4c, 0x4c5560]), { hp: 34, kind: 'wagon' }));
      P.push(block('bld', x - 120, z + 190, 260, 26, 60, 0xb59c7c, { hp: 220, kind: 'plant' }), block('bld', x + 300, z + 180, 110, 20, 50, 0xa98f74, { hp: 130, kind: 'plant' }));
      W.objective(TX('Gia Lâm Rail Yard', 'Scalo di Gia Lâm'), 'vp', 'scalo', x, z, P, .6, 7).y = 40;
    }

    /* ---- air bases ---- */
    const base = key => {
      const b = W.BASE[key], side = b.side, gl = key === 'gl', us = side === 'us', y = b.y, X = b.x, Z = b.z, ex = us ? 1 : -1, hc = W.snow ? 0xdde5ea : us ? 0xa9b0a6 : 0x9aa38c;
      strip(X, Z - 1560, X, Z + 1560, 74, 0x4b4d4c, .8, 200); strip(X + ex * 230, Z - 1480, X + ex * 230, Z + 1480, 32, 0x5a5b57, .7, 200);
      for (const q of [-1450, -500, 500, 1450]) strip(X, Z + q, X + ex * 230, Z + q, 32, 0x5a5b57, .7, 200);
      strip(X + ex * 440, Z - 950, X + ex * 440, Z + 950, 330, 0x7b7a72, .6, 200);
      for (let k = -17; k <= 17; k++) strip(X, Z + k * 84 - 20, X, Z + k * 84 + 20, 2.6, 0xe9e7dc, .82, 200);
      for (const e of [-1, 1]) for (let k = 0; k < 8; k++) { const q = X - 28 + k * 8; strip(q, Z + e * 1540, q, Z + e * 1490, 4.4, 0xe9e7dc, .82, 200); }
      for (const e of [-1, 1]) strip(X + e * 35, Z - 1540, X + e * 35, Z + 1540, 1.6, 0xe9e7dc, .82, 400);
      /* helicopter pads: dark square, white H, yellow edge */
      b.pads.forEach(([px, pz], i) => { strip(px, pz - 18, px, pz + 18, 36, 0x55574f, .8, 40); for (const e of [-1, 1]) { strip(px + e * 16.4, pz - 17, px + e * 16.4, pz + 17, 1.2, 0xe0b43a, .82, 40); strip(px - 17, pz + e * 16.4, px + 17, pz + e * 16.4, 1.2, 0xe0b43a, .82, 40); strip(px + e * 4, pz - 7, px + e * 4, pz + 7, 2, 0xf0ede2, .82, 40); } strip(px - 4, pz, px + 4, pz, 2, 0xf0ede2, .82, 40); strip(px + ex * 18, pz, X + ex * 214, pz, 14, 0x5a5b57, .7, 60); });
      const H = [];
      for (let k = 0; k < 5; k++) H.push(block('hang', X + ex * 660, Z - 620 + k * 230, 96, 34, 118, hc, { hp: 200, kind: 'hangar', side, ang: ex > 0 ? Math.PI / 2 * 3 : Math.PI / 2 }));
      const nm = TX(b.name + ' Hangar', 'Hangar di ' + b.name), mid = gl ? null : W.objective(nm, side, 'hangar', X + ex * 660, Z - 160, H, .6, 8); if (mid) mid.y = 60;
      const tw = block('box', X + ex * 330, Z + 700, 16, 38, 16, 0xd8d6c8, { hp: 140, kind: 'tower', side, extra: q => [put('bld', X + ex * 330, q + 38, Z + 700, 26, 10, 26, 0x7f9aa0)] });
      const rd = block('cyl', X + ex * 560, Z + 800, 34, 26, 34, 0xf0eee4, { hp: 130, kind: 'tower', side }), op = block('bld', X + ex * 480, Z + 760, 60, 14, 34, 0xc4bfae, { hp: 120, kind: 'tower', side });
      if (us) W.objective(TX('Tower and radar', 'Torre e radar'), side, 'radar', X + ex * 460, Z + 740, [tw, rd, op], .75, 7).y = 60;
      for (let k = 0; k < 10; k++) block('bld', X + ex * (800 + (k % 2) * 90), Z - 700 + (k >> 1) * 150 + 30, 60, 9, 26, 0xb8b196, { hp: 40, side });
      /* parked aircraft */
      const park = (type, x, z, a) => { const m = new THREE.Mesh(G.model(type).parked(), G.matSkin(G.paintOf(G.TYPES[type], 0))); m.sense = G.SENSE.parked; G.glaze(m, type); m.position.set(x, y + G.TYPES[type].gear + W.skin(x, z), z); m.rotation.y = a; scene.add(m); const T0 = G.TYPES[type]; W.add({ x, y: y - 3, z, hx: T0.span / 2, hy: 12, hz: T0.len / 2, ang: a, hp: 45, kind: 'parked', side, parts: [{ mesh: m }] }); };
      for (let k = 0; k < (us ? 6 : gl ? 5 : 8); k++) park(snow ? (us ? ['r_su57', 'r_mig29k', 'r_su25'] : ['u_f16', 'u_mig29', 'u_su25'])[k % 3] : dry ? (us ? ['f16', 'f15', 'f18'][k % 3] : k % 3 === 1 ? 'mig29k' : k % 3 ? 'su57' : 'mig21') : us ? (k % 3 === 2 ? 'f105' : 'f4') : k % 3 === 1 ? 'mig17' : 'mig21', X + ex * 330, Z - 560 + k * (us ? 74 : 60), -ex * Math.PI / 2);
      for (const [i, t] of snow ? [[0, us ? 'r_mi24' : 'u_mi24'], [3, us ? 'r_mi4' : 'u_mi4']] : us ? W.iraq ? [[0, 'ah64'], [3, 'uh60']] : [[0, 'ah1'], [3, 'huey']] : [[0, 'mi24'], [3, 'mi4']]) park(t, b.pads[i][0], b.pads[i][1], us ? 0 : Math.PI);
      for (let k = 0; k < (gl ? 0 : 2); k++) park(us ? G.vip() : G.YEARS[W.year].tu, X + ex * 480, Z + 180 + k * 150, -ex * Math.PI / 2);
    };
    base('us'); base('vp'); base('gl');

    /* ---- southern depots and the fire base ---- */
    const stand = (type, x, y, z, a) => { const m = new THREE.Mesh(G.model(type).parked(), G.matSkin(G.paintOf(G.TYPES[type], 0))), T0 = G.TYPES[type]; m.sense = G.SENSE.parked; G.glaze(m, type); m.position.set(x, y + T0.gear + W.skin(x, z), z); m.rotation.y = a; scene.add(m); return W.add({ x, y: y - 3, z, hx: T0.span / 2, hy: 7, hz: T0.len / 2, ang: a, hp: 45, kind: 'parked', side: 'us', parts: [{ mesh: m }] }); };
    /* landing zones: beaten earth, eight pads, sandbags all round, tents and crates. pads[0] stays free for whoever flies from here */
    gen.lz.forEach((L, n) => {
      const { x, z } = L, y = L.y = gy(x, z), P = [], dirt = snow ? 0xa9a49a : dry ? 0xb4935f : 0x9b6a46; strip(x - 118, z, x + 118, z, 216, dirt, .45, 40); strip(x, z - 108, x, z - 330, 9, dirt, .5, 45);
      for (const [px, pz] of L.pads) { strip(px, pz - 14, px, pz + 14, 28, 0x5b5d52, .8, 28); for (const e of [-1, 1]) { strip(px + e * 13, pz - 13.5, px + e * 13, pz + 13.5, 1, 0xe0b43a, .82, 28); strip(px - 13.5, pz + e * 13, px + 13.5, pz + e * 13, 1, 0xe0b43a, .82, 28); strip(px + e * 3.4, pz - 6, px + e * 3.4, pz + 6, 1.7, 0xf0ede2, .82, 28); } strip(px - 3.4, pz, px + 3.4, pz, 1.7, 0xf0ede2, .82, 28); }
      for (let i = 0; i < 14; i++) { const a = i / 14 * U.TAU; P.push(block('box', x + Math.cos(a) * 158, z + Math.sin(a) * 142, 30, 8, 18, snow ? i % 2 ? 0xe2e8ec : 0xc9d1d6 : i % 2 ? 0x9a8a62 : dry ? 0xb09a6c : 0x7f8763, { hp: 48, kind: 'bunker', side: 'us', ang: -a })); }
      for (let i = 0; i < 4; i++) P.push(block('hang', x - 102 + (i % 2) * 16, z - 60 + (i >> 1) * 74 + (i % 2) * 34, 15, 8, 24, snow ? 0xdfe6ea : dry ? 0xb8a273 : 0x646e48, { hp: 40, kind: 'bunker', side: 'us', ang: Math.PI / 2 }));
      for (let i = 0; i < 5; i++) P.push(block('box', x + 98, z - 66 + i * 32, 18, 6, 12, i % 2 ? 0x7f8763 : 0x8a8f6c, { hp: 55, kind: 'ammo', side: 'us' }));
      P.push(block('box', x, z + 92, 8, 17, 8, 0x8a7a55, { hp: 60, kind: 'tower', side: 'us', extra: q => [put('box', x, q + 17, z + 92, 12, 4, 12, 0x6f7650)] }));
      stand(snow ? 'r_mi4' : W.iraq ? 'uh60' : 'huey', L.pads[3][0], y, L.pads[3][1], .2); if (n !== 1) stand(snow ? 'r_mi24' : W.iraq ? 'ah64' : 'ah1', L.pads[2][0], y, L.pads[2][1], -.15);
      W.objective(L.name, 'us', 'base', x, z, P, .6, 8).y = 45;
    });

    /* ---- Iraq: oil fields. Iraq and Ukraine: what else is worth a bomb ---- */
    if (W.modern) {
      gen.oil.forEach(({ x, z }, k) => {
        const P = [], solid = (kind, px, pz, r, h, hp, s) => { const y = gy(px, pz) - .5; const o = W.add({ x: px, y: y - 5, z: pz, hx: r, hy: h + 5, hz: r, hp, kind: 'well', side: 'vp', low: .3, parts: [put(kind, px, y, pz, s, s, s, 0xffffff, kind === 'pump' ? R(0, 6) : 0)] }); P.push(o); W.smokes.push({ s: o, x: px, y: y + 5, z: pz, burn: 1 }); return o; };
        for (let i = 0; i < 3; i++) solid('der', x - 230 + i * 215 + R(-30, 30), z - 170 + (i % 2) * 70, 6, 36, 80, 1); for (let i = 0; i < 6; i++) solid('pump', x - 300 + i * 112 + R(-22, 22), z + 60 + (i % 2) * 130 + R(-18, 18), 7, 16, 50, 1.6);
        for (let i = 0; i < 4; i++) P.push(block('cyl', x + 300 + (i % 2) * 62, z - 200 + (i >> 1) * 66, 48, 20, 48, i % 3 ? 0xe4e0d0 : 0xc9c4b0, { hp: 70, kind: 'tank' })); const st = block('stack', x + 390, z + 60, 6, 48, 6, 0xffffff, { hp: 60, kind: 'plant' }); P.push(st); W.smokes.push({ s: st, x: x + 390, y: gy(x + 390, z + 60) + 48, z: z + 60, flame: 1 });
        strip(x - 380, z + 8, x + 420, z + 8, 9, 0xa58a5c, .6, 45); W.objective([TX('Kirkuk Oil Wells', 'Pozzi di Kirkuk'), TX('Taji Oil Wells', 'Pozzi di Taji'), TX('Majnoon Oil Wells', 'Pozzi di Majnoon'), TX('Rumaila Oil Wells', 'Pozzi di Rumaila')][k], 'vp', 'pozzi', x, z, P, .6, 8).y = 55;
      });
      const [pal, che, scu, bun] = gen.more;
      { const { x, z } = pal, P = [block('bld', x, z, 150, 34, 60, 0xe0cfa6, { hp: 300, kind: 'plant', extra: y => [put('dome', x, y + 34, z, 56, 30, 56, snow ? 0x7f9c8c : 0x2f8f9a), put('cyl', x - 60, y + 34, z, 18, 6, 18, 0xdccba4), put('dome', x - 60, y + 40, z, 20, 12, 20, 0xc9a24a), put('cyl', x + 60, y + 34, z, 18, 6, 18, 0xdccba4), put('dome', x + 60, y + 40, z, 20, 12, 20, 0xc9a24a)] })]; for (const e of [-1, 1]) { P.push(block('bld', x + e * 105, z + 70, 40, 22, 90, 0xd6c296, { hp: 130, kind: 'plant' })); P.push(block('box', x + e * 150, z - 120, 14, 26, 14, 0xc4ae80, { hp: 60, kind: 'tower' })); } strip(x, z + 40, x, z + 300, 16, 0x9c8c6c, .7, 45); W.objective(TX('Presidential Palace', 'Palazzo presidenziale'), 'vp', 'palazzo', x, z, P, .7, 9).y = 70; }
      { const { x, z } = che, P = []; for (let i = 0; i < 6; i++) P.push(block('cyl', x - 180 + (i % 3) * 62, z - 70 + (i / 3 | 0) * 64, 34, 30, 34, 0xd9d6c8, { hp: 70, kind: 'tank' })); P.push(block('bld', x + 80, z - 50, 120, 26, 54, 0xc2b390, { hp: 190, kind: 'plant' }), block('bld', x + 90, z + 60, 80, 18, 44, 0xb5a47e, { hp: 130, kind: 'plant' })); const st = block('stack', x + 175, z, 10, 74, 10, 0xffffff, { hp: 70, kind: 'plant' }); P.push(st); W.smokes.push({ s: st, x: x + 175, y: gy(x + 175, z) + 74, z }); W.objective(TX('Chemical Plant', 'Impianto chimico'), 'vp', 'centrale', x, z, P, .65, 8).y = 55; }
      { const { x, z } = scu, P = []; for (let i = 0; i < 4; i++) { const px = x - 150 + i * 100, pz = z + (i % 2) * 90 - 45, y = gy(px, pz), a = R(-.4, .4); strip(px, pz - 20, px, pz + 20, 40, 0x8f8468, .6, 40); P.push(W.add({ x: px, y: y - 3, z: pz, hx: 4, hy: 14, hz: 11, ang: a, hp: 55, kind: 'truck', side: 'vp', low: .3, parts: [put('scud', px, y + .6, pz, 1.5, 1.5, 1.5, 0xffffff, a)] })); P.push(block('box', px + 34, pz + 30, 20, 6, 12, 0x8a7a55, { hp: 40, kind: 'ammo' })); } W.objective(TX('Scud Launchers', 'Rampe Scud'), 'vp', 'colonna', x, z, P, .65, 9).y = 30; }
      { const { x, z } = bun, P = [block('box', x, z, 90, 13, 60, 0xa79a80, { hp: 420, kind: 'bunker' })]; for (const e of [-1, 1]) { P.push(block('hang', x + e * 105, z + 20, 40, 17, 52, 0xb09f7c, { hp: 170, kind: 'bunker' })); P.push(block('box', x + e * 60, z - 90, 26, 9, 20, 0x9c8c66, { hp: 80, kind: 'bunker' })); } P.push(block('box', x + 20, z + 70, 3, 44, 3, 0x7c8488, { hp: 40, kind: 'tower' })); W.objective(TX('Command Bunker', 'Bunker di comando'), 'vp', 'base', x, z, P, .7, 9).y = 40; }
    }

    /* ---- Ukraine: the nuclear power plant. Three reactors under their domes, the turbine halls, two cooling towers ---- */
    if (gen.nuke) {
      const { x, z } = gen.nuke, P = [], y = gy(x, z) - 1, big = (s, h) => { s.onKill = (q, by, quiet) => { if (quiet !== true) G.fx.boom(s.x, s.y + h, s.z, 3, 'fuel'); }; return s; };
      for (let k = 0; k < 3; k++) {
        const X0 = x - 400 + k * 185, Z0 = z - 60;
        P.push(big(W.add({ x: X0, y: y - 8, z: Z0, hx: 37, hy: 82, hz: 37, hp: 330, kind: 'plant', side: 'vp', parts: [put('box', X0, y, Z0, 74, 26, 74, 0xc9ccc8), put('cyl', X0, y + 26, Z0, 50, 28, 50, 0xe2e4e0), put('dome', X0, y + 54, Z0, 50, 20, 50, 0xd4d7d3), put('cyl', X0 + 30, y + 26, Z0 - 30, 5, 52, 5, 0xc0453a)] }), 50));
        P.push(block('bld', X0, z + 62, 150, 34, 62, k % 2 ? 0xb4bcc2 : 0xa9b4bd, { hp: 190, kind: 'plant', y }));
      }
      for (const k of [-1, 1]) { const X0 = x + 330, Z0 = z + k * 125, s = W.add({ x: X0, y: y - 8, z: Z0, hx: 46, hy: 138, hz: 46, hp: 170, kind: 'plant', side: 'vp', low: .25, parts: [put('cool', X0, y, Z0, 92, 130, 92, 0xcfd3d2)] }); P.push(s); W.smokes.push({ s, x: X0, y: y + 130, z: Z0, steam: 1 }); }
      P.push(block('box', x + 190, z - 150, 110, 18, 44, 0xb9b3a4, { hp: 110, kind: 'plant' }), block('stack', x + 190, z - 60, 15, 120, 15, 0xffffff, { hp: 80, kind: 'plant' }));
      for (let i = 0; i < 12; i++) put('box', x - 430 + (i % 6) * 70, y, z + 190 + (i / 6 | 0) * 60, 3, 30, 3, 0x5f6a66);
      strip(x - 560, z + 130, x + 480, z + 130, 14, 0x6c6e6e, .7, 60); strip(x + 60, z + 130, x + 60, z + 430, 14, 0x6c6e6e, .7, 60);
      W.objective(TX('Nuclear Power Plant', 'Centrale nucleare'), 'vp', 'centrale', x, z, P, .7, 10).y = 90;
    }

    /* ---- carrier ---- */
    {
      const { x, z } = gen.fleet, g = new GB(), grey = 0x8f979b;
      g.loft([[-160, -6, 6, 26, 3], [-120, -5, 30, 28, 3], [-40, -5, 38, 28, 3], [120, -5, 38, 28, 3], [158, -4, 30, 26, 3]], 8, grey);
      g.box(0, 11, -2, 46, 3, 322, 0x5b6165); g.box(-22, 11, 26, 26, 2.8, 170, 0x5b6165); g.box(24, 11, 10, 14, 2.8, 120, 0x5b6165);
      for (let k = -9; k <= 9; k++) g.box(-6 - k * .9, 12.7, k * 15, 1.4, .3, 8, 0xe8e6da);
      g.box(25, 22, 24, 11, 20, 36, 0xa3abae); g.box(25, 34, 18, 9, 7, 20, 0xb2babd); g.box(25, 42, 20, 2, 22, 2, 0x7c8488); g.box(25, 48, 20, 14, 1.4, 5, 0x7c8488);
      g.box(-5, 12.6, -106, .9, .2, 112, 0x23282a); for (const w of W.WIRES) for (const e of [-21, 15]) g.box(e, 12.8, w, 1.3, .7, 2, 0xd9b43c);      // catapult track, the drums of the arresting wires
      const m = new THREE.Mesh(g.geo(), W.matFlat); m.sense = G.SENSE.ship; m.position.set(x, 0, z); scene.add(m); for (let k = 0; k < 6; k++) { const jt = snow ? 'r_mig29k' : dry ? 'f18' : k < 2 ? 'f4' : 'a4', q = new THREE.Mesh(G.model(jt, true).parked(), G.matSkin()); q.sense = G.SENSE.parked; G.glaze(q, jt, true); q.position.set(k < 2 ? 13 : 15.5, 12.5 + G.TYPES[jt].gear, -138 + k * 17); q.rotation.y = Math.PI / 2; m.add(q); }
      const s = W.add({ x, y: -10, z, hx: 32, hy: 21, hz: 160, hp: 950, kind: 'ship', side: 'us', mesh: m });
      s.onKill = (q, by, quiet) => { isl.alive = false; if (quiet !== true) G.burn(m, G.SENSE.wreck); if (quiet === true) { m.rotation.z = .32; m.rotation.x = .12; m.position.y = -26; return; } let t = 0; for (let k = 0; k < 5; k++) G.fx.boom(x + U.rand(-20, 20), 20, z + U.rand(-130, 130), 2.4, 'fuel'); anims.push(dt => { t += dt; m.rotation.z = Math.min(.32, t * .02); m.rotation.x = Math.min(.12, t * .006); m.position.y = -Math.min(26, t * .8); return t < 40; }); };
      W.objective('Yankee Station', 'us', 'nave', x, z, [s], 1, 12).y = 60; W.carrier = s; const isl = W.add({ x: x + 25, y: 10, z: z + 22, hx: 6, hy: 38, hz: 19, hp: 950, kind: 'ship', side: 'us', of: s });      // the island: a wall to run into, its damage is the ship's
      /* arresting wires: straight across the deck; the one the hook has taken is drawn out into a V, then springs back and quivers */
      const wg = new GB(); wg.box(0, 0, 0, 1, .17, .17, 0x101314); const wgeo = wg.geo(), ws = W.WIRES.map(w => ({ w, x: -3, z: 0, vx: 0, vz: 0, l: [-21, 15].map(e => { const q = new THREE.Mesh(wgeo, W.matFlat); q.sense = G.SENSE.ship; q.e = e; q.frustumCulled = false; m.add(q); return q; }) }));
      const lay = o => { for (const q of o.l) { const dx = o.x - q.e, dz = o.z; q.position.set(q.e + dx / 2, 12.72, o.w + dz / 2); q.scale.x = Math.hypot(dx, dz); q.rotation.y = -Math.atan2(dz, dx); } }, hv = new V3(); ws.forEach(lay); W.wire = null;
      anims.push(dt => { const c = W.wire; ws.forEach((o, i) => {
        if (c && c.i === i) { if (c.p.alive && c.p.arrest === 'filo') { c.p.tail(hv); o.x = hv.x - x; o.z = hv.z - z - o.w; if (o.z * c.p.f.z < 0) o.z = 0; o.vx = o.vz = 0; lay(o); } else W.wire = null; return; }
        if (Math.abs(o.x + 3) + Math.abs(o.z) + Math.abs(o.vx) + Math.abs(o.vz) < .02) return; o.vx += (-(o.x + 3) * 90 - o.vx * 3.4) * dt; o.vz += (-o.z * 90 - o.vz * 3.4) * dt; o.x += o.vx * dt; o.z += o.vz * dt; lay(o); }); return W.carrier === s; });
      /* ---- LHA Carrier: the helicopters' own ship, five spots down the port side, the island to starboard ---- */
      { const { x, z } = gen.lha, g = new GB(), D0 = 15; g.loft([[-126, -4, 6, 26, 3], [-96, -4.5, 27, 30, 3], [-30, -4.5, 33, 30, 3], [104, -4.5, 33, 30, 3], [125, -4, 30, 28, 3]], 8, 0x8a9296); g.box(0, 13.4, 0, 38, 3.2, 252, 0x565c60); g.box(0, 5, 125.2, 20, 12, 1, 0x2b3033);
        g.box(13.6, 23, 10, 8, 16, 66, 0xa3abae); g.box(13.6, 33.5, 0, 7, 5, 26, 0xb2babd); g.box(13.6, 36, 28, 5, 9, 9, 0x8d9598); for (const k of [-6, 20]) { g.box(13.6, 43, k, 1.4, 16, 1.4, 0x7c8488); g.box(13.6, 48, k, 9, 1.2, 3, 0x7c8488); }
        for (const e of [-15.5, 7.5]) g.box(e, D0 + .08, 0, .6, .2, 246, 0xe8e6da); for (const q of W.LSPOTS) { for (let i = 0; i < 12; i++) { const a = i / 12 * U.TAU, b = (i + 1) / 12 * U.TAU; g.beam([-5 + Math.cos(a) * 8.4, D0 + .1, q + Math.sin(a) * 8.4], [-5 + Math.cos(b) * 8.4, D0 + .1, q + Math.sin(b) * 8.4], .2, 0xe0b43a, .7); } g.box(-5, D0 + .1, q, 10, .2, .7, 0xe8e6da); }
        const m = new THREE.Mesh(g.geo(), W.matFlat); m.sense = G.SENSE.ship; m.position.set(x, 0, z); scene.add(m); for (const [t, i] of snow ? [['r_mi4', 0], ['r_mi4', 1], ['r_mi24', 4]] : W.iraq ? [['uh60', 0], ['uh60', 1], ['ah64', 4]] : [['huey', 0], ['huey', 1], ['ah1', 4]]) { const q = new THREE.Mesh(G.model(t).parked(), G.matSkin()); q.sense = G.SENSE.parked; G.glaze(q, t); q.position.set(-5, D0 + G.TYPES[t].gear, W.LSPOTS[i]); m.add(q); }
        const s = W.add({ x, y: -10, z, hx: 18, hy: 23, hz: 125, hp: 800, kind: 'ship', side: 'us', mesh: m }), isl2 = W.add({ x: x + 13.6, y: 10, z: z + 10, hx: 4, hy: 36, hz: 33, hp: 800, kind: 'ship', side: 'us', of: s });
        s.onKill = (q, by, quiet) => { isl2.alive = false; if (quiet !== true) G.burn(m, G.SENSE.wreck); if (quiet === true) { m.rotation.z = -.34; m.rotation.x = -.12; m.position.y = -27; return; } let t = 0; for (let k = 0; k < 4; k++) G.fx.boom(x + U.rand(-14, 14), 20, z + U.rand(-100, 100), 2.2, 'fuel'); anims.push(dt => { t += dt; m.rotation.z = -Math.min(.34, t * .02); m.rotation.x = -Math.min(.12, t * .006); m.position.y = -Math.min(27, t * .8); return t < 40; }); }; W.objective('LHA Carrier', 'us', 'nave', x, z, [s], 1, 10).y = 55; W.lha = s; }
      const bg2 = new GB(); bg2.box(0, .6, 0, 3, 2, 13, 0x6d5238, .9, 1.15); bg2.box(0, 2.6, 2, 2.4, 2, 4, 0x9d8a66); bg2.tri([0, 2, -4], [0, 12, -1], [0, 3, 4], 0xc99a5a);
      const boats = new G.Inst(bg2.geo(), mats.dbl, 70, scene, G.SENSE.boat);
      for (let i = 0; !snow && i < 110 && boats.mesh.count < 62; i++) { const bx = i < 39 ? R(-9000, 8000) : R(9500, 14500), bz = i < 39 ? 0 : W.MID + R(-30000, 30000); let zz = bz; if (i < 39) { const p = W.rivers[i % 3].p; zz = p.reduce((a, q) => Math.abs(q[0] - bx) < Math.abs(a[0] - bx) ? q : a)[1] + R(-60, 60); } if (W.height(bx, zz) > -6) continue; boats.add(T.m.compose(new V3(bx, 0, zz), new Q().setFromAxisAngle(Y, R(0, 6)), new V3(1.5, 1.5, 1.5))); }
    }

    /* ---- anti-aircraft: emplacement, turret that turns, barrels that rise ---- */
    const geo = f => { const g = new GB(); f(g); return g.geo(); }, sand = (g, n, r, w) => { for (let i = 0; i < n; i++) { const a = i / n * U.TAU; const c = Math.cos(a), q = Math.sin(a); g.beam([c * r - q * w / 2, .55, q * r + c * w / 2], [c * r + q * w / 2, .55, q * r - c * w / 2], 1.25, i % 2 ? 0xa8966a : 0x9a8a60, 1.7); g.beam([c * (r + .2) - q * w * .42, 1.45, q * (r + .2) + c * w * .42], [c * (r + .2) + q * w * .42, 1.45, q * (r + .2) - c * w * .42], .8, i % 2 ? 0x968558 : 0xb0a074, 1.2); } }, inst = (g, n = 64, row = G.SENSE.aaa) => new G.Inst(g, mats.hot, n, scene, row), dug = G.SENSE.building;
    const AA = {
      aaa: { hp: 60, h: 14, t: 1, v: 2.5, base: inst(geo(g => { sand(g, 13, 8.4, 3.7); g.box(0, .4, 0, 8, .5, 1, 0x4c523d); g.box(0, .4, 0, 1, .5, 8, 0x4c523d); }), 112, dug), tur: inst(geo(g => { g.box(0, .7, 0, 2.3, 1.7, 2.4, 0x6d7454); for (const s of [-1, 1]) g.box(s * 1.35, 1.7, -1.5, 1.7, 2.2, .22, 0x5d6448); g.box(1.3, 1, 1.2, .8, .7, .8, 0x3c4038); }), 112), bar: inst(geo(g => { g.box(0, 0, .5, 1.3, 1, 2.6, 0x59604a); for (const s of [-.42, .42]) { g.beam([s, 0, -.6], [s, 0, -6.6], .32, 0x3c4038); g.box(s, 0, -6.8, .5, .5, .8, 0x2d302b); } }), 112) },
      zsu: { hp: 55, h: 10, t: 1.75, v: 2.55, base: inst(geo(g => { g.box(0, 1.15, .2, 2.9, 1.2, 6, 0x66704d); g.box(0, .95, -3.1, 2.8, .8, .9, 0x5d6646); for (const s of [-1, 1]) g.box(s * 1.5, .62, 0, .62, 1.16, 6.5, 0x2c2e28); })), tur: inst(geo(g => { g.box(0, .55, .2, 2.7, 1.1, 3.2, 0x6f7955); g.beam([0, 1, 1.5], [0, 1.9, 1.5], .22, 0x4c523d); g.box(0, 2.1, 1.42, 1.7, 1.1, .22, 0x8a9078); g.box(-.8, 1.25, .2, .7, .3, .8, 0x4c523d); })), bar: inst(geo(g => { g.box(0, 0, -1, 1.5, .8, 1.6, 0x59624a); for (const s of [-.45, .45]) for (const y of [-.17, .17]) g.beam([s, y, -1.6], [s, y, -4.2], .17, 0x2d302b); })) },
      ir: { hp: 50, h: 10, t: 1.75, v: 3.1, base: null, tur: inst(geo(g => { g.box(0, .5, .2, 1.7, 1, 1.9, 0x6f7955); g.box(0, 1.35, .2, .7, .9, .8, 0x59624a); }), 64, G.SENSE.vehicle), bar: inst(geo(g => { g.box(0, 0, 0, 2.6, .25, .7, 0x59624a); for (const s of [-1.25, 1.25]) for (const y of [-.3, .34]) { g.beam([s, y, 1.5], [s, y, -1.7], .5, 0x737c5c); g.box(s, y, -1.8, .34, .34, .3, 0xe2e0d4); } }), 64, G.SENSE.vehicle) },
      sam: { hp: 60, h: 14, t: .5, v: 2.3, base: inst(geo(g => { sand(g, 17, 11.5, 3.9); g.box(0, .35, 0, 9, .5, 1.3, 0x4c523d); g.box(0, .35, 0, 1.3, .5, 9, 0x4c523d); }), 64, dug), tur: inst(geo(g => { g.box(0, .7, 0, 3.2, 1.1, 3.6, 0x6d7454); for (const s of [-1, 1]) g.box(s * 1.1, 1.7, .3, .35, 1.6, 1.8, 0x5d6448); })), bar: inst(geo(g => { g.beam([0, 0, 3.4], [0, 0, -4.6], .5, 0x59604a); g.box(0, 0, 3, 1.4, .8, 1.2, 0x4c523d); })), mis: inst(geo(g => { g.beam([0, .72, 4.8], [0, .72, 1], .92, 0x8a917a); g.beam([0, .72, 1], [0, .72, -5.2], .66, 0xdcdcd0); g.beam([0, .72, -5.2], [0, .72, -6.6], .4, 0xc0453a); g.box(0, .72, 4, 3, .1, 1.3, 0x7d8468); g.box(0, .72, 4, .1, 3, 1.3, 0x7d8468); g.box(0, .72, -1.4, 2.1, .1, .9, 0xb9bcae); }), 64, G.SENSE.parked) }
      ,
      /* the ground-based radar in the middle of a group of missile launchers: a cabin, a mast and a flat aerial that turns */
      gbr: { hp: 60, h: 14, t: .5, v: 3.6, base: inst(geo(g => { sand(g, 15, 10, 3.9); g.box(0, .9, 0, 4.4, 1.8, 5.4, 0x6d7454); }), 64, G.SENSE.radar), tur: inst(geo(g => { g.beam([0, 1.2, 0], [0, 3.6, 0], .8, 0x4c523d); g.box(0, 2.6, .6, 1.2, .8, .8, 0x59624a); }), 64, G.SENSE.radar), bar: inst(geo(g => { g.box(0, 0, 0, 7.4, 4.2, .35, 0xb9bfa6); for (const s of [-1, 0, 1]) g.box(s * 3.7, 0, -.1, .3, 4.5, .5, 0x4c523d); g.beam([0, 0, 0], [0, 0, -2.4], .24, 0x2d302b); g.box(0, 0, -2.5, .6, .6, .6, 0xc0453a); }), 64, G.SENSE.radar) }
    }; AA.ir.base = AA.zsu.base;
    const X1 = new V3(1, 0, 0), qy = new Q(), O1 = new V3(), O0 = new V3();
    /* turn the turret and lift the barrels to where the crew is pointing them */
    W.aimGun = g => {
      const k = g.k, P = g.s.parts, q = qy.setFromAxisAngle(Y, -g.yaw); P[1].q.copy(q); P[1].I.set(P[1].i, T.m.compose(P[1].p, P[1].q, P[1].s)); P[2].q.copy(q).multiply(T.q.setFromAxisAngle(X1, g.el)); P[2].I.set(P[2].i, T.m.compose(P[2].p, P[2].q, P[2].s)); if (P[3]) { P[3].q.copy(P[2].q); P[3].I.set(P[3].i, T.m.compose(P[3].p, P[3].q, g.reload > 0 ? O0 : P[3].s)); }
    };
    const gun = (kind, side, x, z, y = gy(x, z)) => {
      const A = AA[kind], k = kind === 'aaa' || kind === 'sam' || kind === 'gbr' ? 1.5 : 1.7, yaw = rnd() * 6, tint = side === 'us' ? 0xe9e6cf : 0xffffff, q0 = new Q().setFromAxisAngle(Y, -yaw), P = []; const bit = (I0, h) => { const p = { I: I0, p: new V3(x, y + h * k, z), q: q0.clone(), s: new V3(k, k, k) }; p.i = I0.add(T.m.compose(p.p, p.q, p.s), tint); P.push(p); };
      bit(A.base, 0); bit(A.tur, A.t); bit(A.bar, A.v); if (A.mis) bit(A.mis, A.v);
      const g = { kind, side, x, y: y + A.v * k, z, k, yaw, el: .5, dir: rnd() < .5 ? -1 : 1, look: rnd(), on: false, t: null, cd: rnd() * 5, burst: 0, reload: 0, name: kind === 'sam' || kind === 'ir' ? 'SAM' : kind === 'gbr' ? 'GBR' : 'AAA', hold: 0, radar: null }; if (kind === 'sam') g.fired = () => { g.reload = 15; };
      g.s = W.add({ x, y: y - 4, z, hx: A.h, hy: 17, hz: A.h, hp: A.hp, kind, side, low: .35, parts: P }); g.s.gun = g; W.guns.push(g); W.aimGun(g); return g;
    };
    /* nobody digs in under the other side's nose: not within W.FAR of its airfields, nor within 6 km of the landing zones */
    const behind = (side, x, z) => ['us', 'vp', 'gl'].some(k => W.BASE[k].side !== side && Math.hypot(x - W.BASE[k].x, z - W.BASE[k].z) < W.FAR) || side === 'vp' && gen.lz.some(l => Math.hypot(x - l.x, z - l.z) < 6000);
    /* dig a battery in on the nearest dry, fairly level spot */
    const dig = (kind, side, x, z) => { if (behind(side, x, z)) return null; for (let t = 0; t < 14; t++) { const qx = x + (t ? R(-240, 240) * (1 + t / 5) : 0), qz = z + (t ? R(-240, 240) * (1 + t / 5) : 0); if (gy(qx, qz) > 4 && W.riverDist(qx, qz) > 60 && !W.hitAt(qx, gy(qx, qz) + 5, qz, 22) && !W.nearBridge(qx, qz)) { return gun(kind, side, qx, qz); } } return null; };
    /* missile launchers come in groups (three each, never more than five) round one ground-based radar, which searches and locks for all of them */
    const sam = (side, x, z) => { const r = dig('gbr', side, x, z); if (!r) return; for (const k of [0, 1, 2]) { const g = dig('sam', side, r.x + Math.cos(k * 2.1) * 75, r.z + Math.sin(k * 2.1) * 75); if (g) g.radar = r; } };
    /* the defences stand round what there is to bomb, and look towards where the bombers come from (the other side's airfield): the missiles out in front, to shoot first, the guns closer in
       on both sides of the way in, the self-propelled guns and the heat seekers beside the target. guard: [kind, degrees off that way, distance in m] */
    const guard = (side, o, l) => { const e = W.BASE[side === 'us' ? 'vp' : 'us'], h = Math.atan2(e.x - o.x, o.z - e.z); for (const [k, an, d] of l) { const a = h + an * Math.PI / 180, x = o.x + Math.sin(a) * d, z = o.z - Math.cos(a) * d; k === 'sam' ? sam(side, x, z) : dig(k, side, x, z); } };
    /* the city: a ring of guns, two groups of missiles in front and one behind it, on the side of the railway yard */
    guard('vp', C, [['sam', -38, 4300], ['sam', 34, 4300], ['sam', 165, 3900], ['aaa', -65, 2700], ['aaa', -22, 2500], ['aaa', 22, 2500], ['aaa', 65, 2700], ['aaa', 180, 2500], ['zsu', -40, 1500], ['zsu', 40, 1500], ['ir', 0, 3100], ['ir', 120, 2500]]);
    /* Odessa: missiles on the landward sides, guns round it and by the shore */
    if (W.PORT) guard('vp', W.PORT, [['sam', 20, 2900], ['sam', 100, 2700], ['aaa', -25, 1950], ['aaa', 12, 1700], ['aaa', 50, 1500], ['aaa', 90, 1500], ['aaa', 135, 1900], ['zsu', 0, 1500], ['zsu', 70, 1300], ['ir', 32, 2100], ['ir', 120, 1700]]);
    /* the nuclear plant: the strongest ring of all, three groups of missiles and guns on every side */
    if (gen.nuke) guard('vp', gen.nuke, [['sam', -32, 1900], ['sam', 32, 1900], ['sam', 178, 1700], ['aaa', 0, 1050], ['aaa', -38, 950], ['aaa', 38, 950], ['aaa', -80, 1000], ['aaa', 80, 1000], ['aaa', -130, 950], ['aaa', 130, 950], ['aaa', 180, 1000], ['zsu', -18, 720], ['zsu', 18, 720], ['zsu', -105, 800], ['zsu', 105, 800], ['ir', -58, 1350], ['ir', 58, 1350], ['ir', 150, 1300]]);
    /* the two airfields the war is fought from: a gun at each corner, the rest towards the enemy */
    for (const side of ['us', 'vp']) { const b = W.BASE[side], ex = side === 'us' ? 1 : -1; for (const q of [[-520, -1250], [-520, 1150], [1010, 1350], [980, -1500]]) dig('aaa', side, b.x + ex * q[0], b.z + q[1]); dig('zsu', side, b.x - ex * 420, b.z - 300); dig('zsu', side, b.x + ex * 1000, b.z + 560); dig('ir', side, b.x - ex * 700, b.z + 620); guard(side, b, [['sam', 24, 3300], ['ir', -30, 2700]]); }
    /* bridges: a gun at each end, missiles by the Dragon's Jaw */
    for (const o of W.objectives.slice()) if (o.kind === 'ponte') { const e = ends[o.key][0], f = ends[o.key][1], n = k => [k[0] + (k[0] - o.x) * .4 + 130, k[1] + (k[1] - o.z) * .4]; dig('zsu', o.side, ...n(e)); if (o.key !== TX('Long Biên Bridge', 'Ponte Long Biên')) dig(o.side === 'us' ? 'aaa' : 'ir', o.side, ...n(f)); }
    guard('vp', jaw, [['sam', 30, 1900], ['aaa', -35, 1100]]);
    /* plants, depots, wells: two guns across the way in, one self-propelled beside them */
    for (const o of [gen.refinery, gen.plant]) guard('vp', o, [['aaa', -35, 620], ['aaa', 35, 620], ['zsu', 150, 480]]);
    for (const o of [gen.ammo, gen.fuel]) guard('us', o, [['aaa', -35, 620], ['aaa', 35, 620], ['ir', 150, 480]]);
    guard('us', gen.fort, [['sam', -20, 900], ['aaa', 30, 680], ['zsu', 170, 520]]);
    for (const o of gen.oil.concat(gen.more)) guard('vp', o, [['aaa', 25, 600], ['zsu', -45, 480]]);
    if (W.modern) { if (dry) { guard('vp', gen.oil[2], [['sam', -10, 1300]]); guard('vp', gen.oil[3], [['ir', 0, 700]]); } guard('vp', gen.more[2], [['ir', 0, 700]]); }
    /* a column halted on a dirt road: lorries, crates, a couple of guns to look after it */
    const trk = inst(geo(g => { g.box(0, .95, .2, 2.1, .35, 6.6, 0x33352d); for (const s of [-1, 1]) for (const w of [-2.3, 1.2, 2.5]) g.box(s * .95, .5, w, .4, 1, 1, 0x1e1f1c); g.box(0, 1.75, -2.3, 2.2, 1.5, 1.5, 0x5f6b45); g.box(0, 1.35, -3.4, 1.9, .8, .9, 0x5f6b45); g.box(0, 2.05, -2.98, 1.8, .6, .12, 0x20282a); g.box(0, 2.1, 1.35, 2.4, 2, 4.2, 0x7c7a58); g.box(0, 3.15, 1.35, 2, .25, 4.2, 0x8b8964); }), 40), apc = inst(geo(g => { g.box(0, 1.25, 0, 2.6, 1.5, 5, 0x5d6446); g.box(0, .95, -2.7, 2.4, .9, .8, 0x565d41); for (const s of [-1, 1]) g.box(s * 1.2, .62, 0, .5, 1.1, 5.2, 0x2c2e28); g.box(0, 2.2, -.4, .9, .5, .9, 0x4c523d); g.beam([0, 2.35, -.6], [0, 2.4, -2.1], .12, 0x2d302b); }), 16);
    const convoy = (side, o, name) => {
      const { x, z } = o, us = side === 'us', P = [], sl = R(-.12, .12); strip(x - 900, z - 900 * sl, x + 900, z + 900 * sl, 8, snow ? 0xa8a297 : 0x94795a, 1.4, 45);
      for (let i = 0; i < 11; i++) { const qx = x - 290 + i * 57 + R(-8, 8), qz = z + (qx - x) * sl + (i % 3 === 1 ? 13 : 0), y = gy(qx, qz) + .8, a = -Math.PI / 2 + R(-.12, .12), s = 1.5, I0 = us && i % 3 === 0 ? apc : trk, p = { I: I0, p: new V3(qx, y, qz), q: new Q().setFromAxisAngle(Y, a), s: new V3(s, s, s) }; p.i = I0.add(T.m.compose(p.p, p.q, p.s), us ? (i % 2 ? 0xd9dcc4 : 0xc7cbb2) : i % 2 ? 0xffffff : 0xe2dfc6); P.push(W.add({ x: qx, y: y - 3, z: qz, hx: 3, hy: 9, hz: 6.5, ang: a, hp: I0 === apc ? 40 : 26, kind: 'truck', side, low: .3, parts: [p] })); }
      for (let i = 0; i < 4; i++) P.push(block('box', x - 170 + i * 110, z - 62 + (i % 2) * 22, 20, 6, 12, us ? 0x7f8763 : 0x8a7a55, { hp: 30, kind: 'ammo', side })); W.objective(name, side, 'colonna', x, z, P, .7, 6).y = 30;
      dig('zsu', side, x - 210, z + 130); dig('aaa', side, x + 270, z - 170); if (G.levelKey === 'asso') dig('ir', side, x + 120, z + 190);
    };
    convoy('vp', gen.trail, TX('Trail Convoy', 'Colonna sul sentiero')); convoy('us', gen.column, TX('American Convoy', 'Colonna americana'));
    /* ---- the ships of both sides, at anchor off the coast: cargo ships, tankers, a container ship and a supertanker, five convoys each (W.convoys, in the order in which the naval missions go after them). The defenders' ones are also objectives of
       the war like the others. A gun in a tub of sandbags forward; hit hard enough they burn and go down, and the oil of the tankers goes on burning on the water for a while. Their places come from dice of their own ---- */
    {
      const q = U.rng(gen.seed * 211 + 5), r = (a, b) => a + q() * (b - a), SH = {}, deep = (x, z, m) => { for (let a = 0; a < 8; a++) for (const d of [m * .5, m]) if (W.height(x + Math.cos(a * .785) * d, z + Math.sin(a * .785) * d) > -4) return false; return W.height(x, z) < -6; };
      const put0 = [], sea = (z0, z1, m, apart = 0, own = 5000) => { let b = null, bs = 1e9; for (let i = 0; i < 260; i++) { const z = r(z0, z1), x = W.coast(z) + r(2100, 3400), P = W.PORT; if (x > 14700 || !deep(x, z, m) || Math.hypot(x - gen.fleet.x, z - gen.fleet.z) < 6000 || Math.hypot(x - gen.lha.x, z - gen.lha.z) < own || own < 5000 && Math.hypot(x - W.BASE.vp.x, z - W.BASE.vp.z) < W.FAR || put0.some(c => Math.hypot(x - c.x, z - c.z) < apart) || P && Math.hypot(x - P.x, z - P.z) < 3600) continue; const s = Math.abs(x - 12600) + q() * 900; if (s < bs) { bs = s; b = { x, z }; } if (i > 120 && b) break; } if (b) put0.push(b); return b; };
      const hull = (k, V) => SH[V + k] || (SH[V + k] = (() => {      // k: metres against a ship of 200 by 32; the big one is not only longer but has more on her
        const g = new GB(), big = k > 2, tank = V === 'tanker', box = V === 'boxes', H = box ? 0x1f4a6b : V === 'cargo' ? 0x26292c : big ? 0x23272b : 0x2c3a46, D = box ? 0x5d4a40 : V === 'cargo' ? 0x54604f : big ? 0x7a3a2c : 0x6e4a3c, W0 = 0xe6e4da, P = 0xa9a59a, L = 100 * k, B = 16 * k, y = 8 * k;
        g.loft([[-L, -3 * k, 3 * k, 22 * k, 3], [-L * .93, -3.6 * k, B * 1.1, 23 * k, 3], [-L * .8, -4 * k, B * 1.9, 24 * k, 4], [L * .84, -4 * k, B * 2, 24 * k, 4], [L * .96, -3 * k, B * 1.7, 22 * k, 3], [L, -2 * k, B * 1.3, 19 * k, 3]], 12, H);
        g.box(0, .7, 0, B * 2.03, 1.6, L * 1.66, 0x8a2c22);      // the red of her bottom at the water line
        g.box(0, y, -L * .03, B * 1.86, .9 * k, L * 1.68, D); g.box(0, y + 1.1 * k, -L * .86, B * 1.1, 2.6 * k, L * .16, D, .7, .6);
        for (const e of [-1, 1]) { g.box(e * B * .93, y + 1.1 * k, -L * .02, .25, 1.1, L * 1.66, P); if (tank) for (let i = 0; i < 7; i++) g.box(e * B * .48, y + .8 * k, L * (-.66 + i * .17), B * .5, .8 * k, L * .1, i % 2 ? 0x84503f : 0x8c5a48); }
        if (tank) {
        for (const e of [-1.5, -.5, .5, 1.5]) g.beam([e * 1.3 * k, y + 1.9 * k, -L * .76], [e * 1.3 * k, y + 1.9 * k, L * .5], .7 * k, e > 0 ? P : 0xc9c4b4); for (let i = 0; i < 12; i++) g.box(0, y + 1 * k, L * (-.72 + i * .108), 6.6 * k, 1.5 * k, .5, 0x5b5f60);      // the pipes down the middle and what they lie on
        for (const z of [-.18, -.12]) g.beam([-B * .88, y + 2.4 * k, L * z], [B * .88, y + 2.4 * k, L * z], .8 * k, P); for (const e of [-1, 1]) { g.beam([e * B * .5, y, -L * .05], [e * B * .5, y + 13 * k, -L * .05], .9 * k, 0xd9a53a); g.beam([e * B * .5, y + 12.5 * k, -L * .05], [e * B * .2, y + 15 * k, -L * .27], .6 * k, 0xd9a53a); }      // manifold and derricks
        } else if (box) {      // the containers: rows of stacks of uneven height, in the colours of many companies
          const C = [0xb23a2c, 0x2e5f8f, 0xd08a2c, 0x3c7a4c, 0xc9c6ba, 0x7a3550, 0x3a8a8f, 0x8a8f94]; let q1 = 7; const d = n => (q1 = (q1 * 73 + 29) % 1009) % n;
          for (let i = 1; i < 9; i++) for (let j = -2; j <= 2; j++) { const n = 2 + d(3); for (let h = 0; h < n; h++) g.box(j * B * .37, y + (1.9 + h * 3) * k, L * (-.72 + i * .14), B * .355, 2.85 * k, L * .125, C[d(8)], 1, 1); }
          for (let i = 1; i < 8; i++) g.box(0, y + 3 * k, L * (-.65 + i * .14), B * 1.86, 5 * k, .5 * k, 0x8d9296);      // the lashing bridges between the rows
        } else {      // a general cargo ship: hatches, two goal-post masts with their derricks, crates on deck
          for (let i = 0; i < 5; i++) { const z1 = L * (-.63 + i * .235); g.box(0, y + 1.3 * k, z1, B * 1.16, 2 * k, L * .16, 0x777c70); g.box(0, y + 2.5 * k, z1, B * 1.2, .5 * k, L * .17, i % 2 ? 0x8a8060 : 0x7d8a78); }
          for (const z1 of [-.512, -.277, -.042, .193]) { for (const e of [-1, 1]) { g.beam([e * B * .6, y, L * z1], [e * B * .6, y + 15 * k, L * z1], 1 * k, 0xd8c9a0); g.beam([e * B * .6, y + 3 * k, L * z1], [e * B * .25, y + 14 * k, L * (z1 - .15)], .6 * k, 0xd8c9a0); g.beam([e * B * .6, y + 3 * k, L * z1], [e * B * .25, y + 14 * k, L * (z1 + .15)], .6 * k, 0xd8c9a0); } g.box(0, y + 14.6 * k, L * z1, B * 1.28, .9 * k, 1 * k, 0xd8c9a0); }
          [[-.55, -.3, 0x8a6a3c], [.7, -.42, 0x4f5a3c], [-.72, .05, 0x9a7a48], [.74, .1, 0x8a6a3c], [-.7, .32, 0x4f5a3c], [.1, -.395, 0x9a7a48]].forEach(([u, v, c]) => g.box(u * B, y + 2 * k, L * v, 4 * k, 3 * k, 7 * k, c));
        }
        g.beam([0, y, -L * .8], [0, y + 15 * k, -L * .8], .7 * k, W0); g.box(0, y + 13 * k, -L * .8, 4 * k, .5, .8, W0);
        const z = L * .68; g.box(0, y + 7 * k, z, B * 1.5, 14 * k, 17 * k, W0); g.box(0, y + 16 * k, z - 1 * k, B * 1.2, 4.4 * k, 13 * k, 0xf1efe6); if (box) g.box(0, y + 17 * k, z - 1 * k, B * 1.5, 8 * k, 14 * k, W0); g.box(0, y + 19.6 * k, z - 3 * k, B * 2, 3.2 * k, 7 * k, W0); g.box(0, y + 19.8 * k, z - 6.6 * k, B * 1.9, 1.5 * k, .3, 0x1b2226); for (let i = 0; i < 4; i++) g.box(0, y + (3 + i * 3.2) * k, z - 8.6 * k, B * 1.3, 1 * k, .25, 0x2b3439);
        g.beam([0, y + 21 * k, z], [0, y + 30 * k, z], .6 * k, 0xc8c8c0); g.box(0, y + 27 * k, z, 6 * k, .5 * k, .7 * k, 0xc8c8c0); g.box(0, y + 12 * k, z + 15 * k, 8 * k, 24 * k, 8 * k, box ? 0xd8d4c4 : V === 'cargo' ? 0xa8402c : big ? 0xc23b2a : 0x2f5f8a, .8, .8); g.box(0, y + 22.5 * k, z + 15 * k, 7 * k, 3 * k, 7 * k, 0x1c1e20, .9, .9); g.box(0, y + 3 * k, z + 15 * k, B * 1.2, 6 * k, 12 * k, 0xd6d3c6);
        for (const e of [-1, 1]) g.box(e * B * .7, y + 9 * k, z + 13 * k, 2.6 * k, 2.2 * k, 7 * k, 0xe2762a, .8, .8); return g.geo();      // lifeboats
      })());
      /* the oil a sunken tanker leaves on the sea: a dark slick, thick by the wreck and thinning to a coloured film at the edge, which spreads down the wind for a minute and a half and stays there. Its shape
         comes from where she lay, so every phone draws the same; sunk before we came (quiet) it is already at its widest */
      const slick = (x, z, L, quiet) => {
        const a = U.hash(Math.round(x), Math.round(z)) * U.TAU, full = L * 3.4, m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2, 12, 12).rotateX(-Math.PI / 2).translate(0, U.hash(Math.round(x), Math.round(z)) * 40, 0), oilMat());
        const grow = t => { const r = full * (.22 + .78 * (1 - (1 - Math.min(1, t / 90)) ** 2)); m.scale.set(r, 1, r * .62); m.position.set(x + Math.cos(a) * r * .3, .6, z - Math.sin(a) * r * .3); };
        m.rotation.y = a; m.renderOrder = -1; grow(quiet === true ? 90 : 0); scene.add(m);
        if (quiet !== true) { let t = 0; anims.push(dt => { t += dt; grow(t); return t < 90; }); }
      };
      const ship = (side, V, x, z, ang, k, hp, guns) => {
        const m = new THREE.Mesh(hull(k, V), W.matFlat), L = 100 * k, B = 16 * k, y = 8 * k, c = Math.cos(ang), n = Math.sin(ang), at = (u, v) => [x + u * c + v * n, z - u * n + v * c]; m.sense = G.SENSE.ship; m.position.set(x, 0, z); m.rotation.y = ang; scene.add(m);
        const s = W.add({ x, y: -10, z, hx: B, hy: 12 + y, hz: L, ang, hp, kind: 'ship', side, mesh: m }), [tx, tz] = at(0, L * .75), top = W.add({ x: tx, y: y - 2, z: tz, hx: B * .8, hy: 24 * k, hz: 17 * k, ang, hp, kind: 'ship', side, of: s }), G4 = guns.map(v => gun('aaa', side, ...at(0, L * v), y + (V === 'cargo' ? 2.8 : 1.3) * k));
        s.lamps = [[-B, y + 20 * k, L * .65, 0xff5a48], [B, y + 20 * k, L * .65, 0x57ff9a], [0, y + 31 * k, L * .68, 0xffffff], [0, y + 15 * k, -L * .8, 0xffffff], [-B * .4, y + 8 * k, L * .58, 0xffe2a8], [B * .4, y + 8 * k, L * .58, 0xffe2a8]]; W.tankers.push(s);
        s.onKill = (o, by, quiet) => {
          top.alive = false; for (const g of G4) { if (g.s.alive) W.kill(g.s, null, true); for (const p of g.s.parts) { p.s.set(0, 0, 0); p.I.set(p.i, T.m.compose(p.p, p.q, p.s)); } }
          const e = x > 12000 ? 1 : -1, pose = t => { m.rotation.z = e * .24 * t; m.rotation.x = .1 * t; m.position.y = -(20 * k + 9) * t; }; if (V === 'tanker') slick(x, z, L, quiet); if (quiet === true) { pose(1); return; } G.burn(m, G.SENSE.wreck);
          for (let i = 0; i < 5; i++) { const [u, v] = at(U.rand(-B, B) * .6, L * (-.7 + i * .32)); G.fx.boom(u, y + 6, v, 2.6 * Math.sqrt(k), 'fuel'); G.fx.fire(u, 4, v, 2.4, 110); } const oil = (V === 'tanker' ? [-.55, .1] : []).map(v => { const [u, w] = at(U.rand(-12, 12), L * v), f = { s, x: u, y: 1, z: w, burn: 1 }; W.smokes.push(f); return f; });
          let t = 0, bang = 2.5; anims.push(dt => { t += dt; pose(Math.min(1, t / 55) ** 1.3); if (t < 26 && (bang -= dt) < 0) { bang = U.rand(3, 8); const [u, v] = at(U.rand(-B, B) * .7, L * U.rand(-.7, .6)); G.fx.boom(u, 9, v, U.rand(1, 1.9), 'fuel'); } if (t < 150) return true; for (const f of oil) { const i = W.smokes.indexOf(f); if (i >= 0) W.smokes.splice(i, 1); } return false; });
        }; return s;
      };
      /* one convoy: where each ship lies from the middle of it, and what she is */
      const fleet = (side, at, key, kind, h, l, up = 25) => { if (!at) return; const c = Math.cos(h), n = Math.sin(h), o = W.objective(key, side, kind, at.x, at.z, l.map(([V, u, v, k, hp, guns]) => ship(side, V, at.x + u * c + v * n, at.z - u * n + v * c, h + r(-.05, .05), k, hp, guns)), .99, 9), lead = () => o.parts.find(s => s.alive) || o.parts[0]; o.y = up; for (const e of ['x', 'z']) Object.defineProperty(o, e, { get: () => lead()[e] });      // the mark lies on the first ship still afloat
        W.convoys[side].push(o); };
      const three = (V, k, hp) => [[V, 0, 0, k, hp, [-.48]], [V, -250, 330, k, hp, [-.48]], [V, 230, -350, k, hp, [-.48]]], mixed = [['cargo', 0, 0, 1.25, 260, [-.395]], ['tanker', -250, 330, 1.4, 300, [-.48]], ['cargo', 230, -350, 1.25, 260, [-.395]]];
      const cargo3 = three('cargo', 1.25, 260).map(s => (s[5] = [-.395], s)), cont = [['boxes', 0, 0, 1.95, 600, [-.74]]], big1 = [['tanker', 0, 0, 2.3, 660, [-.56, .36]]], K = 2600;
      const a = sea(-10500, 3500, 620), b = sea(-23500, -12500, 420), lie = (z0, z1, m, own) => sea(z0, z1, m, K, own) || sea(z0 - 5000, z1 + 5000, m, K * .7, own) || sea(...(own ? [3000, 33500] : [-24000, 9000]), 420, 1300, own);      // there is always room for each of them, closer together if it must be
      const q1 = [lie(-6000, 8500, 620), lie(-21000, -7000, 420), lie(-22500, -3000, 620)], q2 = [lie(3000, 16000, 620, 3200), lie(7000, 21000, 620, 3200), lie(14000, 27000, 420, 3200), lie(18000, 31000, 420, 3200), lie(6000, 32500, 620, 3200)];
      const US = W.snow ? ['Russian ', ' russo', ' russa'] : ['US ', ' americano', ' americana'];
      fleet('vp', q1[0], TX('Cargo Convoy', 'Convoglio di navi da carico'), 'mercantile', r(-.35, .35), cargo3); fleet('vp', a, TX('Tanker Convoy', 'Convoglio di petroliere'), 'petroliera', r(-.35, .35), three('tanker', 1.4, 300)); fleet('vp', q1[1], TX('Container Ship', 'Portacontainer'), 'mercantile', r(-.5, .5), cont, 35); fleet('vp', b, TX('Supertanker', 'Superpetroliera'), 'petroliera', r(-.5, .5), big1, 35); fleet('vp', q1[2], TX('Supply Convoy', 'Convoglio di rifornimenti'), 'mercantile', r(-.35, .35), mixed);
      fleet('us', q2[0], TX(US[0] + 'Cargo Convoy', 'Convoglio di navi da carico' + US[1]), 'mercantile', r(-.35, .35), cargo3); fleet('us', q2[1], TX(US[0] + 'Tanker Convoy', 'Convoglio di petroliere' + US[1]), 'petroliera', r(-.35, .35), three('tanker', 1.4, 300)); fleet('us', q2[2], TX(US[0] + 'Container Ship', 'Portacontainer' + US[2]), 'mercantile', r(-.5, .5), cont, 35); fleet('us', q2[3], TX(US[0] + 'Supertanker', 'Superpetroliera' + US[2]), 'petroliera', r(-.5, .5), big1, 35); fleet('us', q2[4], TX(US[0] + 'Supply Convoy', 'Convoglio di rifornimenti' + US[1]), 'mercantile', r(-.35, .35), mixed);
    }

    /* ---- villages: a few tiled roofs around a well ---- */
    for (const v of gen.villages) for (let i = 0; i < v.n; i++) {
      const a = i * 2.4 + R(-.3, .3), r = 34 + Math.sqrt(i) * 46, x = v.x + Math.cos(a) * r, z = v.z + Math.sin(a) * r, w = R(18, 30), d = R(16, 24), h = R(9, 15); if (gy(x, z) < 4 || W.hitAt(x, gy(x, z) + 4, z, 14)) continue;
      block('bld', x, z, w, h, d, pick(walls), { hp: 34, side: 'no', ang: a, extra: y => [dry ? put('box', x, y + h, z, w + 1.4, 1.6, d + 1.4, 0xb8a27a, a) : put('roof', x, y + h, z, w + 5, h * .5 + 2, d + 5, pick(tiles), a)] });
    }

    /* ---- roads: the cheapest way over the ground, found on a coarse grid ---- */
    {
      const st = 560, n = 57, m = 127, o = -(n - 1) / 2 * st, oz = W.MID - (m - 1) / 2 * st, H = new Float32Array(n * m), put2 = (d, v) => { let i = heap.length; heap.push([d, v]); while (i) { const q = i - 1 >> 1; if (heap[q][0] <= d) break; heap[i] = heap[q]; i = q; } heap[i] = [d, v]; }, take = () => { const top = heap[0], e = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= e[0]) break; heap[i] = heap[c]; i = c; } heap[i] = e; } return top; }; let heap = [];
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) H[j * n + i] = gy(o + i * st, oz + j * st);
      const GL = W.BASE.gl, field = u => Math.abs(o + u % n * st - GL.x) < 1200 && Math.abs(oz + (u / n | 0) * st - GL.z) < 2100 ? 40 : 0;      // no road across the runway
      const node = (x, z) => U.clamp(Math.round((z - oz) / st), 0, m - 1) * n + U.clamp(Math.round((x - o) / st), 0, n - 1), P = v => [o + v % n * st, oz + (v / n | 0) * st];
      const route = (a, b, w, col) => {
        const s = node(...a), t = node(...b), D = new Float32Array(n * m).fill(1e9), from = new Int32Array(n * m).fill(-1); heap = []; D[s] = 0; put2(0, s);
        while (heap.length) { const [d, v] = take(); if (v === t) break; if (d > D[v]) continue; const vi = v % n, vj = v / n | 0; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const i = vi + di, j = vj + dj; if ((!di && !dj) || i < 0 || j < 0 || i >= n || j >= m) continue; const u = j * n + i, l = st * Math.hypot(di, dj), sl = Math.abs(H[u] - H[v]) / l, c = d + l * (1 + sl * 16 + (H[u] < 2 ? 14 : 0) + Math.max(0, H[u] - 220) / 160 + field(u)); if (c < D[u]) { D[u] = c; from[u] = v; put2(c, u); } } }
        const l = [b]; for (let v = from[t]; v >= 0 && v !== s; v = from[v]) l.unshift(P(v)); l.unshift(a); const c = U.spline(l, 4); for (let i = 0; i < c.length - 1; i++) strip(...c[i], ...c[i + 1], w, col, 1.4, 45);
      };
      const asph = snow ? 0x77797a : 0x5d5a52, dirt = snow ? 0xa8a297 : 0x94795a, so = (k, s) => ends[k].slice().sort((a, b) => s * (a[1] - b[1]))[0], U0 = W.BASE.us, V0 = W.BASE.vp;
      /* the road north: Nakhon Phanom, the southern bridge, the Dragon's Jaw, the city; and a branch to Vinh */
      route([C.x - 40, C.z + C.rz * .9], so(TX('Dragon’s Jaw', 'Fauci del Drago'), 1), 13, asph); route(so(TX('Dragon’s Jaw', 'Fauci del Drago'), -1), so(south, 1), 13, asph); route(so(south, -1), [U0.x + 60, U0.z - 1950], 13, asph); route(so(TX('Dragon’s Jaw', 'Fauci del Drago'), -1), [V0.x - 700, V0.z - 1900], 13, asph); route([gen.plant.x, gen.plant.z + 300], [C.x, C.z + C.rz * .9], 9, dirt); route([gen.refinery.x, gen.refinery.z + 300], [C.x + 1300, C.z + C.rz * .8], 9, dirt);
      if (W.PORT) { const q = W.PORT; route([W.coast(q.z) - q.off - q.rx * .9, q.z], so(TX('Dragon’s Jaw', 'Fauci del Drago'), q.z < jaw.z ? 1 : -1), 13, asph); route([gen.nuke.x + 60, gen.nuke.z + 430], so(TX('Dragon’s Jaw', 'Fauci del Drago'), gen.nuke.z < jaw.z ? 1 : -1), 9, asph); }
      for (const q of [gen.ammo, gen.fuel, gen.fort]) route([q.x, q.z + 330], [U0.x + 1100, U0.z + 300], 9, dirt);
      { const hubs = [[C.x, C.z + C.rz * .9], so(TX('Dragon’s Jaw', 'Fauci del Drago'), 1), so(TX('Dragon’s Jaw', 'Fauci del Drago'), -1), [V0.x - 700, V0.z - 1900], so(south, 1), so(south, -1), [U0.x + 60, U0.z - 1950]]; gen.villages.forEach((v, i) => { if (i % 2) route([v.x, v.z], hubs.reduce((a, q) => Math.hypot(q[0] - v.x, q[1] - v.z) < Math.hypot(a[0] - v.x, a[1] - v.z) ? q : a), 7, dirt); }); }
    }

    /* searchlights over the city, lit when night falls */
    {
      const cg = new THREE.CylinderGeometry(150, 5, 2900, 12, 1, true); cg.translate(0, 1450, 0); const cm = W.matBeam = W.matBeam || G.glowing(new THREE.ShaderMaterial({ uniforms: { uHot: G.env.uHot }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying float v;varying float f;void main(){v=position.y/2900.;vec4 w=modelViewMatrix*vec4(position,1.);f=abs(normalize(normalMatrix*normal).z);gl_Position=projectionMatrix*w;}', fragmentShader: `uniform float uHot;varying float v;varying float f;void main(){float a=pow(1.-v,1.4)*f*.62;if(uHot>0.){if(uHot<1.5)discard;gl_FragColor=vec4(vec3(${G.senseV('beam')}.y*a/.62),1.);return;}gl_FragColor=vec4(vec3(.62,.74,.95)*a,1.);}` }));      // never in HEAT and FLIR
      W.guns.filter(q => q.kind === 'aaa' && q.side === 'vp').slice(0, 6).forEach((q, i) => { const m = new THREE.Mesh(cg, cm); m.position.set(q.x + 26, q.y - 4, q.z); m.renderOrder = 6; scene.add(m); W.beams.push({ m, q, i }); });
    }

    const om = new THREE.Mesh(ov.geo(), mats.decal); om.matrixAutoUpdate = false; om.frustumCulled = false; om.renderOrder = 1; scene.add(om);
  };

  /* runway, threshold and pad lights, from dusk on */
  const LT = {}; for (const k of ['us', 'vp', 'gl']) { const b = W.BASE[k], l = LT[k] = [], d = Math.cos(b.out) > 0 ? 1 : -1; for (let i = -8; i <= 8; i++) for (const e of [-1, 1]) l.push([b.x + e * 40, b.y + 1.5, b.z + i * 192, 0xffe2a8]); for (let i = -4; i <= 4; i++) { l.push([b.x + i * 9, b.y + 1.5, b.z + d * 1572, 0x57ff9a]); l.push([b.x + i * 9, b.y + 1.5, b.z - d * 1572, 0xff5a48]); } for (const p of b.pads) for (const e of [-1, 1]) for (const f of [-1, 1]) l.push([p[0] + e * 17, b.y + 1.5, p[1] + f * 17, 0x7fb8ff]); }
  /* per-frame: collapses, chimney smoke, turrets */
  let sm = 0;
  W.tick = dt => {
    /* the white lines at the two ends of our runway: from far away they are thinner than a pixel, so they are drawn as lines that never get thinner than that */
    if (!G.nvOn) for (const k of ['us', 'vp', 'gl']) { const b = W.BASE[k]; if (b.side !== G.side || Math.hypot(G.camPos.x - b.x, G.camPos.z - b.z) > 9000) continue; for (const e of [-1, 1]) for (const q of [0, 1]) G.fx.tracer(b.x + 37, b.y + 1.6, b.z + e * (1552 + q * 7), 74, 0, 0, 0xffffff, 1.6); }
    if (G.env.uNight.value > .2) for (const k of ['us', 'vp', 'gl']) { const b = W.BASE[k], d = Math.hypot(G.camPos.x - b.x, G.camPos.z - b.z); if (d < 8500) { const s = 2 + d / 900; for (const q of LT[k]) G.fx.spot(q[0], q[1], q[2], s, q[3], .85, G.SENSE.nav); } }
    if (G.env.uNight.value > .2 && W.carrier && W.carrier.alive) { const c = W.carrier, d = Math.hypot(G.camPos.x - c.x, G.camPos.z - c.z); if (d < 7000) for (let i = -5; i <= 5; i++) for (const e of [-1, 1]) G.fx.spot(c.x - 5 + e * 14, 13.4, c.z + i * 30, 1 + d / 900, i === -5 ? 0xff5a48 : i === 5 ? 0x57ff9a : 0xffe2a8, .85, G.SENSE.nav); }
    if (G.env.uNight.value > .2) { const c = W.lha; if (c && c.alive && Math.hypot(G.camPos.x - c.x, G.camPos.z - c.z) < 7000) { const s = 1 + Math.hypot(G.camPos.x - c.x, G.camPos.z - c.z) / 900; for (const q of W.LSPOTS) for (const [i, j] of [[-9, 0], [9, 0], [0, -9], [0, 9]]) G.fx.spot(c.x - 5 + i, 15.6, c.z + q + j, s, 0x7fb8ff, .85, G.SENSE.nav); } for (const L of W.gen.lz) { const d = Math.hypot(G.camPos.x - L.x, G.camPos.z - L.z); if (d < 6000) for (const p of L.pads) for (const e of [-1, 1]) for (const f of [-1, 1]) G.fx.spot(p[0] + e * 13, L.y + 1.4, p[1] + f * 13, 1.4 + d / 900, 0x7fb8ff, .85, G.SENSE.nav); } }
    if (G.env.uNight.value > .2) for (const t of W.tankers) { const d = Math.hypot(G.camPos.x - t.x, G.camPos.z - t.z); if (t.alive && d < 8000) for (const [x, y, z, c] of t.lamps) G.fx.spot(t.x + x * t.cs + z * t.sn, y, t.z - x * t.sn + z * t.cs, 1.2 + d / 900, c, .85, G.SENSE.nav); }
    for (const g of W.guns) { if (g.reload > 0) g.reload -= dt; if (g.s.alive && Math.abs(g.x - G.camPos.x) < 6000 && Math.abs(g.z - G.camPos.z) < 6000) W.aimGun(g); }
    for (const b of W.beams) { const t = G.env.uTime.value * .16 + b.i * 2.1; b.m.visible = b.q.s.alive && G.env.uNight.value > .6; b.m.rotation.set(Math.sin(t * 1.3) * .5, 0, Math.cos(t) * .55); if (b.m.visible) { const p = b.m.position; G.fx.lamp(p.x, p.y + 6, p.z, G.SENSE.BY_SEARCHLIGHT[1], G.SENSE.BY_SEARCHLIGHT[0]); if (G.seeing) G.fx.spot(p.x, p.y + 4, p.z, 7, 0xffffff, 0, G.SENSE.lamp); } }
    for (let i = anims.length - 1; i >= 0; i--) if (!anims[i](dt)) anims.splice(i, 1);
    sm -= dt; if (sm < 0) { sm = .34; for (const s of W.smokes) if (s.s.alive === !s.burn && G.camPos.distanceToSquared(T.p.set(s.x, s.y, s.z)) < 9e7) { if (s.burn) { G.fx.glow(s.x, s.y + 6, s.z, 0, 24, 0, 12, 5, .9, 0xff8a30, .95, G.SENSE.fire); G.fx.puff(s.x, s.y + 14, s.z, U.rand(6, 11), U.rand(13, 18), U.rand(-2, 2), 10, 46, 9, 0x17140f, 0x3a352e, { drag: .06 }); } else if (s.steam) G.fx.puff(s.x, s.y, s.z, U.rand(3, 8), U.rand(8, 13), U.rand(-2, 2), 26, 62, 9, 0xe4eaee, 0xf3f6f8, { drag: .1 }); else if (s.flame) G.fx.glow(s.x, s.y + 5, s.z, 0, 9, 0, 9, 3, .8, 0xffa040, .9, G.SENSE.fire); else G.fx.puff(s.x, s.y, s.z, U.rand(3, 8), U.rand(7, 11), U.rand(-2, 2), 7, 27, 7.5, 0x8d8a86, 0xb9b8b4, { drag: .1 }); } }
  };
  W.resetSites = () => {
    if (W.sites) { W.scene.remove(W.sites); W.sites.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.geometry && !o.geometry.shared) o.geometry.dispose(); }); }
    W.carrier = W.lha = null; W.tankers = []; W.convoys = { us: [], vp: [] }; anims.length = 0; grid.clear(); W.objectives.length = W.guns.length = W.smokes.length = W.beams.length = G.structs.length = 0; };
}
