/* Smoke, fire, tracers, trails, shock rings, craters and the mushroom cloud.
   Smoke is solid low-poly blobs that dither away: no sorting, no blending, cheap on phones. */
{
  const U = G.U, W = G.W, V3 = THREE.Vector3, env = G.env, hex = G.hex, fx = G.fx = {};
  const R = U.rand, IBA = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); return a; };
  const dirty = (a, n) => { a.clearUpdateRanges(); a.addUpdateRange(0, Math.max(1, n) * a.itemSize); a.needsUpdate = true; };
  const quadGeo = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
  const BAYER = `float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);} float b4(vec2 a){return b2(.5*a)*.25+b2(a);}`;

  /* ---------- for the visions (G.SENSE): what gives light around itself this frame; flush keeps the eight that count most from here ---------- */
  const S = G.SENSE, sv = G.senseV, SM = S.smoke[0] / 100, lamps = []; fx.lamp = (x, y, z, r, k) => { if (k > 1) lamps.push({ x, y, z, r, k: k / 100 }); };
  const shine = () => { const c = G.camPos, A = env.uLamp.value, I = env.uLampI.value; if (env.uHot.value || G.seeing) { for (const l of lamps) l.w = l.k * l.r / (Math.hypot(l.x - c.x, l.y - c.y, l.z - c.z) + l.r); lamps.sort((a, b) => b.w - a.w); } for (let i = 0; i < 8; i++) { const l = lamps[i]; if (l) { A[i].set(l.x, l.y, l.z, l.r); I[i] = l.k; } else A[i].w = 0; } };
  /* smoke with fire in it: h 1 all fire, 0 cold smoke */
  const warm = (a, o, seed, vis, h, r) => { a.setXYZW(o, seed, vis, SM + (r[0] / 100 - SM) * h, r[1] / 100 * h * h); };
  /* value of a thing that is all of one kind, without haze: needs uHot and uLight */
  const flatS = G.senseFlat = k => { const c = sv(k); return `(uHot<1.5?${c}.x:min(1.,${c}.y+${c}.z*uLight))`; }, THIN = S.SMOKE_HIDES.toFixed(3);

  /* ---------- blobs ---------- */
  const puffMat = () => new THREE.ShaderMaterial({
    uniforms: env,
    vertexShader: `${G.GLSL_LIT} ${G.GLSL_SENSE} ${G.GLSL_HAZE} attribute vec4 aP,aC,aE; varying vec3 vC; varying float vA;
    void main(){float a=aE.x*6.28,b=aE.x*37.;float c=cos(a),s=sin(a),k=cos(b),q=sin(b);
      mat3 r=mat3(c,0.,-s,0.,1.,0.,s,0.,c)*mat3(1.,0.,0.,0.,k,q,0.,-q,k);
      vec3 n=r*normal,w=aP.xyz+r*position*(1.+.22*sin(aE.x*90.+position.x*7.+position.y*5.))*aP.w;
      vec3 o=aC.rgb*mix(lit(n,w),vec3(1.05),aE.y);
      vA=aC.a;if(uHot>0.){vC=vec3(seen(vec3(aE.zw,${sv('smoke')}.z*relS(n,.5)),w));if(uHot<1.5)vA*=mix(${THIN},1.,smoothstep(.05,.3,aE.z-${sv('smoke')}.x));}else vC=mix(o,fogC(w),fogF(w)*(1.-aE.y*.55));gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader: `${BAYER} varying vec3 vC;varying float vA;void main(){if(vA<.995&&b4(gl_FragCoord.xy)>=vA)discard;gl_FragColor=vec4(vC,1.);}`
  });
  const blobGeo = (cap, detail) => {
    const b = new THREE.IcosahedronGeometry(1, detail), g = new THREE.InstancedBufferGeometry(); let q = b.index ? b.toNonIndexed() : b;
    q = q.clone(); q.computeVertexNormals(); g.setAttribute('position', q.attributes.position); g.setAttribute('normal', q.attributes.normal);
    for (const [n, k] of [['aP', 4], ['aC', 4], ['aE', 4]]) g.setAttribute(n, IBA(cap, k)); g.instanceCount = 0; return g;
  };
  const PC = 1500, P = { n: 0 };
  for (const k of ['x', 'y', 'z', 'vx', 'vy', 'vz', 's0', 's1', 't', 'life', 'r0', 'g0', 'b0', 'r1', 'g1', 'b1', 'drag', 'rise', 'glow', 'seed', 'grav', 'hot']) P[k] = new Float32Array(PC);
  let pGeo;
  const NO = {}, PK = [];      // PK: which row of the table burns in each blob
  fx.puff = (x, y, z, vx, vy, vz, s0, s1, life, c0, c1, o = NO) => {
    let i = P.n; if (i >= PC) { i = Math.random() * PC | 0; } else P.n++;
    const a = hex(c0), b = hex(c1);
    P.x[i] = x; P.y[i] = y; P.z[i] = z; P.vx[i] = vx; P.vy[i] = vy; P.vz[i] = vz; P.s0[i] = s0; P.s1[i] = s1; P.t[i] = -(o.delay || 0); P.life[i] = life;
    P.r0[i] = a[0]; P.g0[i] = a[1]; P.b0[i] = a[2]; P.r1[i] = b[0]; P.g1[i] = b[1]; P.b1[i] = b[2]; P.drag[i] = o.drag === undefined ? 1.6 : o.drag; P.rise[i] = o.rise || 0; P.glow[i] = o.glow || 0; P.seed[i] = Math.random(); P.grav[i] = o.grav || 0; P.hot[i] = o.hot === undefined ? o.glow || 0 : o.hot; PK[i] = o.row || S.explosion;
  };

  /* ---------- additive glows ---------- */
  const GC = 700, L = { n: 0 }, LK = []; for (const k of ['x', 'y', 'z', 'vx', 'vy', 'vz', 's0', 's1', 't', 'life', 'r', 'g', 'b', 'a']) L[k] = new Float32Array(GC);
  let gGeo, keep = 0;
  fx.glow = (x, y, z, vx, vy, vz, s0, s1, life, c, a = 1, row = S.explosion) => {
    let i = L.n; if (i >= GC) i = Math.random() * GC | 0; else L.n++;
    const h = hex(c); LK[i] = row; L.x[i] = x; L.y[i] = y; L.z[i] = z; L.vx[i] = vx; L.vy[i] = vy; L.vz[i] = vz; L.s0[i] = s0; L.s1[i] = s1; L.t[i] = 0; L.life[i] = life; L.r[i] = h[0]; L.g[i] = h[1]; L.b[i] = h[2]; L.a[i] = a;
  };
  /* one-frame glows: engines, flares, missile motors. Queue again every frame. */
  const F = []; fx.spot = (x, y, z, s, c, a, row = S.explosion) => { F.push(x, y, z, s, c, a, row); };      // a 0: seen in the visions only

  /* ---------- tracers ---------- */
  const TC = 820; let tGeo, tn = 0;
  /* bolt: lightning, for the visions */
  fx.tracer = (x, y, z, dx, dy, dz, c, w, bolt) => { if (tn >= TC) return; const A = tGeo.attributes, h = hex(c); A.aA.setXYZ(tn, x, y, z); A.aB.setXYZ(tn, x - dx, y - dy, z - dz); A.aC.setXYZW(tn, h[0], h[1], h[2], bolt ? -w : w); tn++; };

  /* ---------- ribbons ---------- */
  const RV = 24000, trails = []; let rGeo, rn = 0, ri = 0;
  class Trail {
    constructor(o) { Object.assign(this, { w0: 1, w1: 4, life: 3, vapour: 0, col: 0xffffff, a: .6, gap: .09, n: 46 }, o); this.p = []; this.cd = 0; this.off = false; this.rgb = hex(this.col); trails.push(this); }
    push(x, y, z, dt, on = true) {
      this.cd -= dt; const p = this.p;
      if (this.cd <= 0) { this.cd = this.gap; p.push([x, y, z, 0, +on]); if (p.length > this.n) p.shift(); }
      else if (p.length) { const q = p[p.length - 1]; q[0] = x; q[1] = y; q[2] = z; }
    }
    end() { this.off = true; }
  }
  fx.trail = o => new Trail(o);
  /* missiles: from the ground a white trail as long as the whole flight, which goes on opening sideways like a cone and is gone 60 seconds after it was made (less with the lower graphics, G.gfx); from the air only the first 4 seconds of smoke (6 those aimed at the ground) */
  fx.missileTrail = (sam, big) => sam ? fx.trail({ w0: big ? 2.4 : 1.1, w1: big ? 170 : 80, life: G.gfx('sam'), n: 170, col: 0xf2efe8, a: .75, gap: .13, cone: true }) : fx.trail({ w0: 1.1, w1: 5.5, life: 10, n: 62, col: 0xf2efe8, a: .75, gap: .1 });

  /* ---------- ground rings and scorch marks ---------- */
  const NC = 90, SC = 420; let nGeo, sMesh, sInst, nn = 0, sN = 0; const N = [];
  fx.ring = (x, y, z, r0, r1, life, c, a, w = .16) => { if (N.length < NC) N.push({ x, y, z, r0, r1, life, t: 0, c: hex(c), a, w }); };
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v1 = new V3(), v2 = new V3(), UP = new V3(0, 1, 0);
  /* the one stain a big explosion leaves, as wide as its power: a single patch laid on the land, not many small ones */
  const BIG = [], BIGN = 16; let bMat, bScene;
  const unstain = i => { const b = BIG[i]; bScene.remove(b.m); b.m.geometry.dispose(); BIG.splice(i, 1); };
  fx.stain = (x, z, r) => {
    for (let i = BIG.length - 1; i >= 0; i--) if (Math.hypot(BIG[i].x - x, BIG[i].z - z) <= r - BIG[i].r * .5) unstain(i);      // covered by the new one
    const g = new G.GB(), NR = U.clamp(r / 25 | 0, 4, 20), NA = U.clamp(r / 8 | 0, 18, 56), P = [];
    for (let j = 0; j <= NR; j++) { P.push([]); for (let i = 0; i < NA; i++) { const a = i / NA * U.TAU, d = r * j / NR * (j === NR ? .85 + .15 * U.hash(i, 5) : 1), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; P[j].push([px, W.height(px, pz) + 1.8, pz]); } }
    for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const k = (i + 1) % NA; for (const t of [[P[j][i], P[j + 1][i], P[j + 1][k]], [P[j][i], P[j + 1][k], P[j][k]]]) if (t.every(v => v[1] > 2.3)) g.tri(t[0], t[1], t[2], 0x3a3026, [x, -1e5, z]); }      // nothing on the water
    if (!g.p.length) return;
    /* in the visions: S.hotspot in the middle, half of it at the border; it all cools down little by little, back to exactly what the land was (kind() in 02-gfx) */
    const q = g.geo(), at = q.attributes.position, n = at.count, sn = new Float32Array(n * 3), bn = new Float32Array(n * 3), now = env.uClock.value; for (let i = 0; i < n; i++) { sn.set([S.ground[0] / 100, S.ground[1] / 100, S.ground[2]], i * 3); bn.set([S.hotspot[0] / 100 * (1 - .5 * Math.min(1, Math.hypot(at.getX(i) - x, at.getZ(i) - z) / r)), -1, now], i * 3); }
    q.setAttribute('aSense', new THREE.BufferAttribute(sn, 3)); q.setAttribute('aBurn', new THREE.BufferAttribute(bn, 3));
    const m = new THREE.Mesh(q, bMat); m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 1.5; bScene.add(m);
    BIG.push({ x, z, r, m, t: env.uClock.value }); if (BIG.length > BIGN) unstain(0);
  };
  fx.scorch = (x, z, r) => {
    if (BIG.some(b => env.uClock.value - b.t < 12 && Math.hypot(b.x - x, b.z - z) < b.r)) return;      // what blows up inside it in the same moment is part of it
    const y = W.height(x, z); if (y < .5) return; const e = 14;
    v1.set(W.height(x - e, z) - W.height(x + e, z), 2 * e, W.height(x, z - e) - W.height(x, z + e)).normalize();
    q4.setFromUnitVectors(UP, v1); m4.compose(v2.set(x, y + .9, z), q4, v1.set(r, 1, r * R(.8, 1.2))); const i = sN++ % SC; sInst.mesh.count = Math.min(sN, SC); sInst.set(i, m4); sInst.burn(i, S.hotspot, true);
  };

  fx.init = scene => {
    const add = (g, m, o) => { const e = new THREE.Mesh(g, m); e.frustumCulled = false; e.matrixAutoUpdate = false; e.renderOrder = o; scene.add(e); return e; };
    pGeo = blobGeo(PC, 0); add(pGeo, puffMat(), 2);
    gGeo = quadGeo(); gGeo.setAttribute('aP', IBA(GC + 400, 4)); gGeo.setAttribute('aC', IBA(GC + 400, 4)); gGeo.setAttribute('aS', IBA(GC + 400, 2));
    const addMat = (vs, fs, o = {}) => G.glowing(new THREE.ShaderMaterial(Object.assign({ uniforms: env, vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }, o)));
    add(gGeo, addMat(`${G.GLSL_LIT} attribute vec4 aP,aC;attribute vec2 aS;varying vec4 vC;varying vec2 vU;void main(){vU=position.xy;vec4 v=viewMatrix*vec4(aP.xyz,1.);float d=length(v.xyz);v.xy+=position.xy*max(aP.w,d*.0011);v.z+=min(aP.w*.6,d*.3);float k=1.-fogF(aP.xyz)*.75;vC=uHot>0.?vec4(vec3((uHot<1.5?aS.x:aS.y)*k),1.):vec4(aC.rgb,aC.a*k);gl_Position=projectionMatrix*v;}`,
      `uniform float uHot;varying vec4 vC;varying vec2 vU;void main(){float d=length(vU);if(d>1.)discard;float a=1.-d;a=a*a*(1.+a*1.6);if(uHot>0.){float f=1.-d*d;gl_FragColor=vec4(vC.rgb*f*f,1.);return;}gl_FragColor=vec4((vC.rgb+a*a*.35)*a*vC.a,1.);}`), 6);
    tGeo = quadGeo(); tGeo.setAttribute('aA', IBA(TC, 3)); tGeo.setAttribute('aB', IBA(TC, 3)); tGeo.setAttribute('aC', IBA(TC, 4));
    fx.uPx = { value: 1 / 400 };
    add(tGeo, addMat(`uniform float uPx;uniform vec2 uAsp;attribute vec3 aA,aB;attribute vec4 aC;varying vec3 vC;varying float vY,vB;
      void main(){vB=step(aC.a,0.);vec4 a=projectionMatrix*viewMatrix*vec4(aA,1.),b=projectionMatrix*viewMatrix*vec4(aB,1.);a.w=max(a.w,.01);b.w=max(b.w,.01);
      vec2 d=(a.xy/a.w-b.xy/b.w)*uAsp;d=length(d)>1e-5?normalize(d):vec2(1.,0.);vec4 p=position.y>0.?a:b;
      p.xy+=vec2(-d.y,d.x)/uAsp*position.x*max(uPx*1.5,abs(aC.a)/p.w)*p.w;vC=aC.rgb;vY=position.y*.5+.5;gl_Position=p;}`,
      `uniform float uHot;varying vec3 vC;varying float vY,vB;void main(){if(uHot>0.){if(vB>.5){gl_FragColor=vec4(vec3(uHot<1.5?${sv('lightning')}.x:${sv('lightning')}.y),1.);return;}gl_FragColor=vec4(vec3((uHot<1.5?${sv('tracer')}.x:${sv('tracer')}.y)*min(1.,.25+vY)),1.);return;}gl_FragColor=vec4(mix(vC,vec3(1.),vY*vY*.5)*(.25+vY),1.);}`, { uniforms: Object.assign({ uPx: fx.uPx, uAsp: fx.uAsp = { value: new THREE.Vector2(1, 1) } }, env) }), 7);
    rGeo = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['aT', 3], ['aS', 1], ['aC', 4], ['aK', 1]]) { const a = new THREE.BufferAttribute(new Float32Array(RV * n), n); a.setUsage(THREE.DynamicDrawUsage); rGeo.setAttribute(k, a); }
    const rx = new THREE.BufferAttribute(new Uint16Array(RV * 3), 1); rx.setUsage(THREE.DynamicDrawUsage); rGeo.setIndex(rx);
    add(rGeo, new THREE.ShaderMaterial({
      uniforms: env, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `${G.GLSL_LIT} ${G.GLSL_SENSE} ${G.GLSL_HAZE} attribute vec3 aT;attribute float aS,aK;attribute vec4 aC;varying vec4 vC;varying float vE;void main(){vec3 c=cameraPosition-position,s=cross(aT,c);float l=length(s);s=l>1e-4?s/l:vec3(0.);vec3 w=position+s*aS;vC=vec4(mix(aC.rgb*(uSky+uSunCol*.6+.1),fogC(w),fogF(w)),aC.a*smoothstep(mix(16.,5.,aK),mix(95.,34.,aK),length(c)));if(uHot>0.)vC=vec4(vec3(seen(mix(${sv('smoke')},${sv('contrail')},aK),w)),vC.a*(uHot<1.5?mix(${THIN},1.,aK):1.));vE=sign(aS);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader: `varying vec4 vC;varying float vE;void main(){gl_FragColor=vec4(vC.rgb,vC.a*(1.-vE*vE*.85));}`
    }), 5);
    nGeo = quadGeo(); nGeo.setAttribute('aP', IBA(NC, 4)); nGeo.setAttribute('aC', IBA(NC, 4)); nGeo.setAttribute('aW', IBA(NC, 1));
    add(nGeo, new THREE.ShaderMaterial({
      uniforms: env, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -20,
      vertexShader: `uniform float uHot;${G.GLSL_SENSE} attribute vec4 aP,aC;attribute float aW;varying vec2 vU;varying vec4 vC;varying float vW;void main(){vU=position.xy;vC=aC;vW=aW;if(uHot>0.)vC=vec4(vec3(sense(${sv('smoke')},aP.xyz+vec3(position.x,0.,position.y)*aP.w)),aC.a*(uHot<1.5?${THIN}:1.));gl_Position=projectionMatrix*viewMatrix*vec4(aP.xyz+vec3(position.x,0.,position.y)*aP.w,1.);}`,
      fragmentShader: `varying vec2 vU;varying vec4 vC;varying float vW;void main(){float d=length(vU);float a=smoothstep(1.-vW,1.-vW*.12,d)*(1.-smoothstep(.985,1.,d));if(a<.01)discard;gl_FragColor=vec4(vC.rgb,a*vC.a);}`
    }), 4);
    const dg = new G.GB(); for (let i = 0; i < 9; i++) { const a = i / 9 * U.TAU, b = (i + 1) / 9 * U.TAU, r = k => .8 + .2 * U.hash(k, 5); dg.tri([0, 0, 0], [Math.cos(a) * r(i), 0, Math.sin(a) * r(i)], [Math.cos(b) * r((i + 1) % 9), 0, Math.sin(b) * r((i + 1) % 9)], 0x3a3026, [0, -9, 0]); }
    const sm = G.mat({ offset: -3, sense: 'ground' }); sm.depthWrite = false; sInst = new G.Inst(dg.geo(), sm, SC, scene, S.ground); sMesh = sInst.mesh; sMesh.renderOrder = 1;
    bScene = scene; bMat = G.mat({ offset: -3, sense: 'ground' }); bMat.depthWrite = false;
    initNuke(scene, add);
  };

  /* ---------- explosions ---------- */
  const booms = [];                                       // the light each one throws around, gone in a couple of seconds
  const cam = () => G.camPos;
  fx.boom = (x, y, z, s, kind) => {
    const d = Math.sqrt((x - cam().x) ** 2 + (y - cam().y) ** 2 + (z - cam().z) ** 2), k = d > 9000 ? .3 : d > 4500 ? .55 : 1, n = c => Math.max(1, Math.round(c * k));
    const ground = kind === 'bomb' || kind === 'fuel';
    if (ground && W.isWater(x, z)) { fx.splash(x, z, s * 1.2); if (kind === 'bomb') { G.audio && G.audio.boom(x, y, z, s * .8); return; } }
    if (kind === 'flak') {
      fx.glow(x, y, z, 0, 0, 0, 9, 16, .1, 0xffb060, 1); for (let i = 0; i < 2; i++) fx.puff(x + R(-3, 3), y + R(-3, 3), z + R(-3, 3), R(-3, 3), R(-1, 3), R(-3, 3), 3, R(8, 12), R(2.4, 3.6), 0x2b2a2a, 0x55534f, { drag: 1 }); return;
    }
    booms.push({ x, y: y + 6 * s, z, r: S.BY_EXPLOSION[1] * s, t: 0, life: 1.1 + .5 * s });
    fx.glow(x, y + 3 * s, z, 0, 0, 0, 34 * s, 74 * s, .16, 0xfff0c8, 1); fx.glow(x, y + 5 * s, z, 0, 6, 0, 26 * s, 40 * s, .55, 0xff8a30, .8);
    for (let i = 0; i < n(kind === 'fuel' ? 9 : 5); i++) fx.puff(x + R(-5, 5) * s, y + R(1, 7) * s, z + R(-5, 5) * s, R(-15, 15) * s, R(8, 26) * s, R(-15, 15) * s, 4 * s, R(11, 18) * s, R(.4, .75) * (kind === 'fuel' ? 1.7 : 1), 0xffe08a, 0xd0481a, { glow: 1, drag: 2.6 });
    if (kind === 'air' || kind === 'mis') {
      for (let i = 0; i < n(kind === 'air' ? 7 : 3); i++) fx.puff(x + R(-4, 4) * s, y + R(-4, 4) * s, z + R(-4, 4) * s, R(-13, 13), R(-6, 14), R(-13, 13), 4 * s, R(11, 17) * s, R(1.6, 3), 0x36322f, 0x5c5854, { drag: 1.8, delay: .1, hot: .9 });
    } else {
      for (let i = 0; i < n(kind === 'fuel' ? 8 : 4); i++) fx.puff(x + R(-8, 8) * s, y + R(3, 9) * s, z + R(-8, 8) * s, R(-5, 5), R(10, 21) * Math.sqrt(s), R(-5, 5), 6 * s, R(18, 28) * s, R(2.2, 3.8) * (kind === 'fuel' ? 1.7 : 1), kind === 'fuel' ? 0x26221f : 0x6b5a45, kind === 'fuel' ? 0x4a4643 : 0x958976, { drag: .8, delay: R(.06, .3), hot: .9 });
      for (let i = 0; i < n(5); i++) fx.puff(x, y + 2, z, R(-26, 26), R(26, 58) * Math.sqrt(s), R(-26, 26), 2.2 * s, .8, R(1, 1.7), 0x54452f, 0x3b3125, { grav: 32, drag: .3 });
      fx.ring(x, y + 1.6, z, 8, 105 * s, .42, 0xfff6e2, .5, .14); fx.scorch(x, z, R(13, 18) * s);
    }
    if (G.audio) G.audio.boom(x, y, z, kind === 'fuel' ? s * 1.3 : s);
    if (G.shakeAt) G.shakeAt(x, y, z, s);
  };
  fx.splash = (x, z, s) => { for (let i = 0; i < 6; i++) fx.puff(x + R(-4, 4) * s, 1, z + R(-4, 4) * s, R(-5, 5), R(18, 44) * Math.sqrt(s), R(-5, 5), 4 * s, R(6, 10) * s, R(1, 1.8), 0xe6eef0, 0xb9ccd2, { grav: 30, drag: .4 }); fx.ring(x, .8, z, 5, 60 * s, .8, 0xffffff, .5, .3); };
  /* an aircraft going into the sea: a tall white column, a crown of spray, foam and rings that stay a while */
  fx.plunge = (x, z, s) => {
    fx.splash(x, z, s * 1.4); for (let i = 0; i < 9; i++) fx.puff(x + R(-2, 2) * s, 1, z + R(-2, 2) * s, R(-3, 3), R(34, 62) * Math.sqrt(s), R(-3, 3), 3 * s, R(6, 11) * s, R(1.8, 3), 0xf2f7f8, 0xc3d4da, { grav: 26, drag: .35 });
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, v = R(14, 24) * Math.sqrt(s); fx.puff(x + Math.cos(a) * 3 * s, 1, z + Math.sin(a) * 3 * s, Math.cos(a) * v, R(14, 26) * Math.sqrt(s), Math.sin(a) * v, 1.6 * s, R(3, 5) * s, R(1.1, 1.8), 0xffffff, 0xcfdde2, { grav: 28, drag: .5 }); }
    for (let i = 0; i < 7; i++) fx.puff(x + R(-9, 9) * s, .8, z + R(-9, 9) * s, R(-3, 3), R(0, 1.5), R(-3, 3), 4 * s, R(9, 14) * s, R(3, 5), 0xf4f8f9, 0xdbe6ea, { drag: 1.4, delay: R(.2, .8) });
    fx.ring(x, .9, z, 4, 90 * s, 1.8, 0xffffff, .55, .22); fx.ring(x, .9, z, 2, 50 * s, 2.6, 0xe8f2f5, .4, .3);
  };
  fx.dust = (x, y, z, r) => { const n = U.clamp(r / 6 | 0, 3, 9); for (let i = 0; i < n; i++) fx.puff(x + R(-r, r) * .7, y + R(-6, 8), z + R(-r, r) * .7, R(-9, 9), R(3, 12), R(-9, 9), r * .22, r * R(.5, .85), R(2, 3.6), 0xa39580, 0xbfb5a4, { drag: 1.1 }); };
  fx.sparks = (x, y, z, vx, vy, vz, c = 0xffd080) => { fx.glow(x, y, z, vx, vy, vz, 2.2, 5, .12, c, 1, S.flash); if (Math.random() < .3) fx.puff(x, y, z, vx + R(-9, 9), vy + R(-4, 9), vz + R(-9, 9), .6, 2.4, .6, 0x55514c, 0x77736d); };
  fx.dirt = (x, y, z) => { fx.puff(x, y + 1, z, R(-3, 3), R(9, 17), R(-3, 3), 1, 3, .6, 0x8a7a5c, 0xa39576, { grav: 26 }); };

  /* burning wrecks */
  const fires = [];
  fx.fire = (x, y, z, s, dur) => { if (fires.length > 90) fires.shift(); fires.push({ x, y, z, s, t: dur * R(.8, 1.2), a: 0, b: 0 }); };
  const tickFires = dt => {
    const c = cam(); let live = 0;
    for (let i = fires.length - 1; i >= 0; i--) {
      const f = fires[i]; f.t -= dt; if (f.t <= 0) { fires.splice(i, 1); continue; }
      const d2 = (f.x - c.x) ** 2 + (f.y - c.y) ** 2 + (f.z - c.z) ** 2; if (d2 > 1.2e8 || live > 30) continue; live++;
      const far = d2 > 1.6e7; f.a -= dt; f.b -= dt;
      if (f.a <= 0) { f.a = far ? .3 : .14; fx.puff(f.x + R(-5, 5) * f.s, f.y, f.z + R(-5, 5) * f.s, R(-2, 2), R(8, 15), R(-2, 2), 4 * f.s, 1.5 * f.s, .7, 0xffc050, 0xd8441a, { glow: 1, drag: .5, row: S.fire, hot: Math.min(1, .3 + f.t / 25) }); if (env.uNight.value > .5 || Math.random() < .3) fx.glow(f.x, f.y + 5, f.z, 0, 3, 0, 24 * f.s, 30 * f.s, .35, 0xff7a28, .32, S.fire); }
      if (f.b <= 0) { f.b = far ? 1.1 : .55; fx.puff(f.x, f.y + 8, f.z, R(3, 9), R(10, 16), R(-2, 3), 5 * f.s, R(20, 30) * f.s, R(5, 8), 0x2c2826, 0x5e5a57, { drag: .12 }); }
    }
  };

  /* ---------- the bomb ---------- */
  const nukes = []; let kGeo, ball, shell, front;
  const KC = 330, kb = [], KR = 950;                     // KR: nothing is left standing inside this distance
  function initNuke(scene, add) {
    kGeo = blobGeo(KC * 2 + TN * TM + BN * BM, 1); add(kGeo, puffMat(), 2);
    const r = U.rng(45);
    for (let i = 0; i < KC; i++) { const ty = i < 150 ? 0 : i < 190 ? 1 : i < 260 ? 2 : 3; kb.push({ ty, a: r() * U.TAU, b: r() * U.TAU, c: r(), d: r(), e: r() }); }
    const basic = (o) => new THREE.ShaderMaterial(Object.assign({ transparent: true, depthWrite: false, uniforms: { uC: { value: new THREE.Color(1, 1, 1) }, uA: { value: 0 }, uHot: env.uHot, uLight: env.uLight } }, o));
    ball = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), basic({ vertexShader: `varying float vF;void main(){vec4 w=modelMatrix*vec4(position,1.);vF=abs(dot(normalize(w.xyz-cameraPosition),normalize(mat3(modelMatrix)*normal)));gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: `uniform vec3 uC;uniform float uA,uHot,uLight;varying float vF;void main(){if(uHot>0.){gl_FragColor=vec4(vec3(${flatS('explosion')}),uA);return;}gl_FragColor=vec4(mix(uC,vec3(1.),vF*.6),uA*(.55+.45*vF));}` })); ball.visible = false; ball.renderOrder = 5; scene.add(ball);
    shell = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 4), basic({ side: THREE.DoubleSide, vertexShader: `varying float vF;void main(){vec4 w=modelMatrix*vec4(position,1.);vF=abs(dot(normalize(w.xyz-cameraPosition),normalize(mat3(modelMatrix)*normal)));gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: `uniform vec3 uC;uniform float uA,uHot,uLight;varying float vF;void main(){float a=uA*pow(1.-vF,2.5);if(uHot>0.){gl_FragColor=vec4(vec3(${flatS('smoke')}),a*(uHot<1.5?${THIN}:1.));return;}gl_FragColor=vec4(uC,a);}` })); shell.visible = false; shell.renderOrder = 6; scene.add(shell);
  }
  const col = new THREE.Color(), cA = new THREE.Color(), cB = new THREE.Color();
  fx.nuke = (x, y, z, src) => {
    const g = W.ground(x, z), n = { x, y: Math.max(y, g + 180), z, g, t: 0, r: 0, src, hit: new Set(), list: [] };
    W.near(x, z, 2400, s => { if (s.alive) n.list.push([Math.hypot(s.x - x, s.z - z), s]); }); n.list.sort((a, b) => b[0] - a[0]);
    nukes.push(n); if (nukes.length > 2) nukes.shift(); if (G.onNuke) G.onNuke(n);
    if (G.audio) G.audio.nuke(x, y, z);
    return n;
  };
  /* the big conventional bombs: k is their size against the atomic one, .3 or .6. No mushroom, only a tall pile of smoke and debris that goes straight up. Whatever stands within
     k times the atomic bomb's reach goes down (a piece of an objective takes three hits, one or two of the biggest); aircraft get off more lightly (air) */
  const towers = [], TN = 90, TM = 8, tb = Array.from({ length: TN }, (_, i) => ({ sk: i < 22, a: U.hash(i, 3) * U.TAU, c: i < 22 ? U.hash(i, 7) : (i - 22) / (TN - 22), d: U.hash(i, 11), e: U.hash(i, 17) }));
  fx.tower = (x, y, z, k, src) => {
    const g = W.ground(x, z), n = { x, y: g + 60 * k, z, g, k, air: k * .5, t: 0, src, hit: new Set(), list: [] }, q = k * 10;
    W.near(x, z, (KR + 700) * k, s => { if (s.alive) n.list.push([Math.hypot(s.x - x, s.z - z), s]); }); n.list.sort((a, b) => b[0] - a[0]);
    towers.push(n); if (towers.length > TM) towers.shift(); fx.boom(x, g + 3, z, q, 'bomb'); if (G.audio) G.audio.boom(x, y, z, q);
    for (let i = 0; i < 26; i++) { const a = R(U.TAU), v = R(10, 60) * Math.sqrt(q); fx.puff(x + Math.cos(a) * 20 * k, g + 5, z + Math.sin(a) * 20 * k, Math.cos(a) * v * .5, R(60, 130) * Math.sqrt(q) * .6, Math.sin(a) * v * .5, R(5, 11) * k, R(16, 34) * k, R(3, 6), 0x4a3d2c, 0x6f6250, { grav: 26, drag: .22 }); }
    return n;
  };
  const stepTowers = (dt, o) => {
    const A = kGeo.attributes;
    for (let q = towers.length - 1; q >= 0; q--) {
      const n = towers[q], k = n.k, t0 = n.t, L = 38 + 45 * k; n.t += dt; const t = n.t; if (t > L) { towers.splice(q, 1); continue; }
      if (t0 < .3 && t >= .3 && !W.isWater(n.x, n.z)) { W.scorch(n.x, n.z, 1100 * k, 0); W.burn(n.x, n.z, 1000 * k); }
      const li = 2.6 * k * Math.exp(-t * 1.7); if (li > env.uBlast.value.w) { env.uBlast.value.set(n.x, n.y + 160 * k, n.z, li); env.uBlastCol.value.setRGB(1, .72, .4); }
      fx.lamp(n.x, n.y + 160 * k, n.z, 6000 * k, S.BY_EXPLOSION[0] * Math.exp(-t * 1.2));
      fx.spot(n.x, n.y + 200 * k, n.z, 1500 * k * Math.exp(-t * 1.6), 0xffb060, .9 * Math.exp(-t * 1.5));
      const r1 = 345 * t + 420 * k * (1 - Math.exp(-t * 2.5)); n.r = r1; if (r1 < 4600 * k) { fx.ring(n.x, n.g + 8, n.z, r1, r1, .001, 0xfff2dc, .5 * (1 - r1 / (4600 * k)), .08); if (G.nukeFront) G.nukeFront(n, r1); }
      while (n.list.length && n.list[n.list.length - 1][0] < r1) { const [d, s] = n.list.pop(); if (!s.alive) continue; if (d < KR * k) { if (s.obj && s.obj.kind !== 'città' && s.obj.kind !== 'nave') W.hurt(s, s.max * .34 * Math.max(1, k / .3), n.src); else W.kill(s, n.src, s.obj || s.kind === 'span' ? false : Math.random() > .3 ? 'soft' : false); } else W.hurt(s, 95 * (1 - (d - KR * k) / (700 * k)), n.src); }
      const H = k * (260 + 3100 * (1 - Math.exp(-t / 7))), fade = 1 - U.smooth(L * .62, L, t), wet = W.isWater(n.x, n.z);
      for (const b of tb) {
        const a = b.a + t * .03; let px, py, pz, s, heat;
        if (b.sk) { const r = k * (150 + 760 * (1 - Math.exp(-t / 4))) * (.5 + b.c * .5); px = Math.cos(a) * r; pz = Math.sin(a) * r; py = k * (30 + 90 * b.d); s = k * (90 + 130 * b.e) * U.smooth(0, 2.5, t) + 5; heat = Math.exp(-t / 1.2) * .6; }
        else { const f = b.c, w = k * (105 + 210 * (1 - f) ** 3 + 95 * f) * Math.sqrt(b.d); px = Math.cos(a * 1.7) * w + f * f * t * 5 * k; pz = Math.sin(a * 1.7) * w; py = H * f + k * 40; s = k * (150 + 130 * b.e) * U.smooth(-.4, 2.2, t); heat = Math.exp(-t / (1.6 + 3 * k)) * (1.1 - f * .5); }
        cA.setHex(wet ? b.d < .5 ? 0xc3d2d6 : 0xe2eaec : b.d < .35 ? 0x57493a : b.d < .7 ? 0x7b6c59 : 0x93867a); cB.setHex(b.e < .5 ? 0xff8a30 : 0xffc05a); const h = U.clamp(heat, 0, 1); col.copy(cA).lerp(cB, h);
        A.aP.setXYZW(o, n.x + px, (b.sk ? W.ground(n.x + px, n.z + pz) : n.g) + py, n.z + pz, s); A.aC.setXYZW(o, col.r, col.g, col.b, fade); warm(A.aE, o, b.e, h * .92, h, S.explosion); o++;
      }
    }
    return o;
  };
  /* the gunship's shells: k as above (.5 the 105, .25 the 40 mm), same reach, but the smoke is a ball that swells where the shell bursts and is gone in a few seconds, since they come two a second */
  const balls = [], BN = 34, BM = 28, bb = Array.from({ length: BN }, (_, i) => { const y = 1 - 2 * (i + .5) / BN, r = Math.sqrt(1 - y * y), a = i * 2.39996; return { x: Math.cos(a) * r, y, z: Math.sin(a) * r, c: .62 + .38 * U.hash(i, 5), d: U.hash(i, 11), e: U.hash(i, 17) }; });
  fx.sphere = (x, y, z, k, src) => {
    const g = W.ground(x, z), n = { x, y: Math.max(y, g + 60 * k), z, g, k, air: k * .5, t: 0, r: 0, src, hit: new Set(), list: [] }, up = y - g > KR * k;      // up: burst on an aircraft, too high to touch the ground
    if (!up) { W.near(x, z, (KR + 700) * k, s => { if (s.alive) n.list.push([Math.hypot(s.x - x, s.z - z), s]); }); n.list.sort((a, b) => b[0] - a[0]); }
    balls.push(n); if (balls.length > BM) balls.shift(); fx.boom(x, up ? y : g + 3, z, k * 6, up ? 'mis' : 'bomb'); if (G.audio) G.audio.boom(x, y, z, k * 8); return n;
  };
  const stepBalls = (dt, o) => {
    const A = kGeo.attributes;
    for (let q = balls.length - 1; q >= 0; q--) {
      const n = balls[q], k = n.k, t0 = n.t, L = 5 + 14 * k; n.t += dt; const t = n.t; if (t > L) { balls.splice(q, 1); continue; } const wet = W.isWater(n.x, n.z), low = n.y - n.g < KR * k;
      if (t0 < .2 && t >= .2 && low && !wet) { if (!W.burnt(n.x, n.z)) { W.scorch(n.x, n.z, 1100 * k, 0); W.burn(n.x, n.z, 1000 * k); } else fx.stain(n.x, n.z, 1100 * k * .65); }      // the crater once for each place; shells falling on the same one heat its stain again
      const li = 2.6 * k * Math.exp(-t * 2); if (li > env.uBlast.value.w) { env.uBlast.value.set(n.x, n.y + 160 * k, n.z, li); env.uBlastCol.value.setRGB(1, .72, .4); }
      fx.lamp(n.x, n.y + 160 * k, n.z, 6000 * k, S.BY_EXPLOSION[0] * Math.exp(-t * 1.5));
      fx.spot(n.x, n.y + 160 * k, n.z, 1300 * k * Math.exp(-t * 1.8), 0xffb060, .9 * Math.exp(-t * 1.8));
      const r1 = 345 * t + 420 * k * (1 - Math.exp(-t * 2.5)); n.r = r1; if (r1 < 1800 * k) { if (low) fx.ring(n.x, n.g + 8, n.z, r1, r1, .001, 0xfff2dc, .45 * (1 - r1 / (1800 * k)), .08); if (G.nukeFront) G.nukeFront(n, r1); }
      while (n.list.length && n.list[n.list.length - 1][0] < r1) { const [d, s] = n.list.pop(); if (!s.alive) continue; if (d < KR * k) { if (s.obj && s.obj.kind !== 'città' && s.obj.kind !== 'nave') W.hurt(s, s.max * .34 * Math.max(1, k / .3), n.src); else W.kill(s, n.src, s.obj || s.kind === 'span' ? false : Math.random() > .3 ? 'soft' : false); } else W.hurt(s, 95 * (1 - (d - KR * k) / (700 * k)), n.src); }
      const rr = k * (400 * (1 - Math.exp(-t * 3)) + 130 * (1 - Math.exp(-t / 4))), cy = n.y + k * (190 + 170 * (1 - Math.exp(-t / 5))), fade = 1 - U.smooth(L * .5, L, t), a = t * .05, ca = Math.cos(a), sa = Math.sin(a);
      for (const b of bb) {
        const h = U.clamp(Math.exp(-t / (.5 + 1.8 * k)) * (1.15 - b.d * .35), 0, 1); cA.setHex(wet ? b.d < .5 ? 0xc3d2d6 : 0xe2eaec : b.d < .35 ? 0x57493a : b.d < .7 ? 0x7b6c59 : 0x93867a); cB.setHex(b.e < .5 ? 0xff8a30 : 0xffc05a); col.copy(cA).lerp(cB, h);
        A.aP.setXYZW(o, n.x + (b.x * ca - b.z * sa) * rr * b.c, cy + b.y * rr * b.c, n.z + (b.x * sa + b.z * ca) * rr * b.c, rr * (.4 + .16 * b.e)); A.aC.setXYZW(o, col.r, col.g, col.b, fade); warm(A.aE, o, b.e, h * .92, h, S.explosion); o++;
      }
    }
    return o;
  };
  const stepNukes = dt => {
    let o = 0; const A = kGeo.attributes; env.uBlast.value.w = 0; ball.visible = shell.visible = false;
    for (let q = nukes.length - 1; q >= 0; q--) {
      const n = nukes[q], t0 = n.t; n.t += dt; const t = n.t; if (t > 110) { nukes.splice(q, 1); continue; }
      if (t0 < .5 && t >= .5) { W.scorch(n.x, n.z, 1250, W.isWater(n.x, n.z) ? 0 : 55); W.burn(n.x, n.z, 1200); }
      /* light */
      const li = 3.4 * Math.exp(-t * 1.1) + 1.5 * Math.exp(-t / 5) * (t > .12 ? 1 : 0) + .4 * Math.exp(-t / 16);
      if (li > env.uBlast.value.w) { env.uBlast.value.set(n.x, n.y + 300, n.z, li); env.uBlastCol.value.setRGB(1, U.lerp(.45, .95, Math.exp(-t / 2.2)), U.lerp(.16, .85, Math.exp(-t / 1.3))); }
      fx.lamp(n.x, n.y + 300, n.z, 9000, S.BY_EXPLOSION[0] * Math.min(1, li / 2));
      /* fireball */
      if (t < 5) {
        const r = 470 * (1 - Math.exp(-t * 3.4)) + 40 * t; ball.visible = true; ball.position.set(n.x, n.y + 90 * t, n.z); ball.scale.setScalar(r);
        ball.material.uniforms.uA.value = 1 - U.smooth(1.4, 5, t); ball.material.uniforms.uC.value.setRGB(1, U.lerp(.42, .97, Math.exp(-t * .9)), U.lerp(.1, .85, Math.exp(-t * 1.6)));
      }
      fx.spot(n.x, n.y + 90 * Math.min(t, 6), n.z, 2600 * Math.exp(-t / 4), 0xffc070, .9 * Math.exp(-t / 2.6));
      /* shock front */
      const r1 = 345 * t + 420 * (1 - Math.exp(-t * 2.5)); n.r = r1;
      if (t < 4.2) { shell.visible = true; shell.position.set(n.x, n.g, n.z); shell.scale.setScalar(Math.max(1, r1)); shell.material.uniforms.uA.value = .8 * U.smooth(.1, .5, t) * (1 - U.smooth(1.6, 4.2, t)); shell.material.uniforms.uC.value.setRGB(1, .97, .92); }
      if (t < 13) {
        fx.ring(n.x, n.g + 14, n.z, r1, r1, .001, 0xfff2dc, .55 * (1 - t / 13), .1);
        if (Math.random() < dt * 34) for (let k = 0; k < 2; k++) { const a = R(U.TAU), px = n.x + Math.cos(a) * r1 * .97, pz = n.z + Math.sin(a) * r1 * .97; if (!W.isWater(px, pz)) fx.puff(px, W.ground(px, pz) + 8, pz, Math.cos(a) * 60, 12, Math.sin(a) * 60, 16, 52, R(2.5, 4.5), 0xa8967a, 0xc4b8a4, { drag: 1.2 }); }
      }
      while (n.list.length && n.list[n.list.length - 1][0] < r1) {
        const [d, s] = n.list.pop(); if (!s.alive) continue;
        if (d < KR) W.kill(s, n.src, s.obj || s.kind === 'span' ? false : Math.random() > .16 ? 'soft' : false); else W.hurt(s, 95 * (1 - (d - KR) / 700), n.src);
      }
      if (G.nukeFront) G.nukeFront(n, r1);
      /* cloud */
      const H = 260 + 2950 * (1 - Math.exp(-t / 13)), RM = 130 + 880 * (1 - Math.exp(-t / 9)), rm = 170 + 430 * (1 - Math.exp(-t / 8)), sw = t * 1.15 * Math.exp(-t / 34), fade = 1 - U.smooth(74, 108, t);
      for (const b of kb) {
        let px, py, pz, s, heat, vis = 1; const ca = Math.cos(b.a + t * .012), sa = Math.sin(b.a + t * .012);
        if (b.ty === 0) { const f = b.b - sw, rr = RM + rm * Math.cos(f) * (.75 + b.c * .4); px = ca * rr; pz = sa * rr; py = H + rm * Math.sin(f) * .85; s = (110 + 260 * (1 - Math.exp(-t / 9))) * (.7 + b.d * .6); heat = Math.exp(-t / (5 + 7 * (Math.cos(f) < 0 ? 1 : 0) + 4 * (Math.sin(f) < -.3 ? 1 : 0))); vis = U.smooth(.5, 1.6, t); }
        else if (b.ty === 1) { const rr = RM * Math.sqrt(b.c); px = ca * rr; pz = sa * rr; py = H + rm * (.55 - .3 * b.c); s = (130 + 250 * (1 - Math.exp(-t / 9))) * (.8 + b.d * .4); heat = Math.exp(-t / 5); vis = U.smooth(.5, 1.6, t); }
        else if (b.ty === 2) { const f = (b.c + t * .02) % 1, w = 95 + 95 * (1 - Math.exp(-t / 8)) + 170 * (1 - f) ** 4 + 90 * f ** 4; px = Math.cos(b.a + t * .1) * w * (.5 + b.d * .6); pz = Math.sin(b.a + t * .1) * w * (.5 + b.d * .6); py = (H - rm * .3) * f; s = (80 + 75 * b.e) * U.smooth(1, 6, t) + 20; heat = Math.exp(-t / 7) * (.4 + f * .8); vis = U.smooth(1, 2.4, t); }
        else { const rr = (260 + 1500 * (1 - Math.exp(-t / 7))) * (.55 + b.c * .5); px = ca * rr; pz = sa * rr; py = 25 + 65 * b.d; s = (55 + 95 * b.e) * U.smooth(.6, 5, t) + 10; heat = Math.exp(-t / 2.4) * .7; vis = U.smooth(.6, 1.6, t) * (1 - U.smooth(30, 60, t)); }
        if (vis * fade <= .01) continue;
        const wx = n.x + px, wz = n.z + pz, gy = b.ty === 3 ? W.ground(wx, wz) : n.g;
        cA.setHex(b.ty === 3 ? 0xa6927a : b.d < .5 ? 0x8a7d72 : 0xa29488); cB.setHex(b.e < .5 ? 0xff9a3c : 0xffc86a); const h = U.clamp(heat * 1.25, 0, 1); col.copy(cA).lerp(cB, h);
        A.aP.setXYZW(o, wx, gy + py, wz, s); A.aC.setXYZW(o, col.r, col.g, col.b, vis * fade); warm(A.aE, o, b.e, h * .92, h, S.explosion); o++;
      }
    }
    o = stepBalls(dt, stepTowers(dt, o)); kGeo.instanceCount = o; if (o) for (const k of ['aP', 'aC', 'aE']) dirty(A[k], o);
  };
  fx.nukes = nukes; fx.towers = towers; fx.balls = balls;

  /* ---------- per frame ---------- */
  fx.step = dt => {
    tickFires(dt);
    for (let i = booms.length - 1; i >= 0; i--) { const b = booms[i]; b.t += dt; if (b.t > b.life) { booms.splice(i, 1); continue; } fx.lamp(b.x, b.y, b.z, b.r, S.BY_EXPLOSION[0] * (1 - b.t / b.life) ** 2); }
    for (let i = 0; i < P.n; i++) {
      P.t[i] += dt; if (P.t[i] >= P.life[i]) { const e = --P.n; if (e !== i) for (const k in P) if (k !== 'n') P[k][i] = P[k][e]; PK[i] = PK[e]; i--; continue; }
      if (P.t[i] < 0) continue; const k = Math.exp(-P.drag[i] * dt);
      P.vx[i] *= k; P.vz[i] *= k; P.vy[i] = P.vy[i] * k - P.grav[i] * dt; P.x[i] += P.vx[i] * dt; P.y[i] += P.vy[i] * dt; P.z[i] += P.vz[i] * dt;
    }
    for (let i = 0; i < L.n; i++) {
      L.t[i] += dt; if (L.t[i] >= L.life[i]) { const e = --L.n; if (e !== i) for (const k in L) if (k !== 'n') L[k][i] = L[k][e]; LK[i] = LK[e]; i--; continue; }
      L.x[i] += L.vx[i] * dt; L.y[i] += L.vy[i] * dt; L.z[i] += L.vz[i] * dt;
    }
    for (let i = N.length - 1; i >= 0; i--) { N[i].t += dt; if (N[i].t > N[i].life) N.splice(i, 1); }
    for (let i = trails.length - 1; i >= 0; i--) { const t = trails[i]; for (const p of t.p) p[3] += dt; while (t.p.length && t.p[0][3] > t.life) t.p.shift(); if (t.off && !t.p.length) trails.splice(i, 1); }
    stepNukes(dt);
  };
  fx.begin = () => { F.length = lamps.length = 0; tn = 0; };           // start of a simulation frame: forget one-frame sprites
  fx.flush = () => {                                     // copy live particles into the instance buffers
    shine(); const a = pGeo.attributes; let o = 0;
    for (let i = 0; i < P.n; i++) {
      const t = P.t[i] / P.life[i]; if (t < 0) continue; const e = 1 - (1 - t) ** 2.4;
      a.aP.setXYZW(o, P.x[i], P.y[i], P.z[i], P.s0[i] + (P.s1[i] - P.s0[i]) * e);
      a.aC.setXYZW(o, P.r0[i] + (P.r1[i] - P.r0[i]) * t, P.g0[i] + (P.g1[i] - P.g0[i]) * t, P.b0[i] + (P.b1[i] - P.b0[i]) * t, t < .62 ? 1 : 1 - (t - .62) / .38);
      warm(a.aE, o, P.seed[i], P.glow[i] * (1 - t * .3), P.hot[i] * (P.glow[i] ? 1 - t * t : (1 - t) ** 2), PK[i]); o++;
    }
    pGeo.instanceCount = o; for (const k of ['aP', 'aC', 'aE']) dirty(a[k], o);
    const g = gGeo.attributes; o = 0;
    for (let i = 0; i < L.n; i++) { const t = L.t[i] / L.life[i]; g.aP.setXYZW(o, L.x[i], L.y[i], L.z[i], L.s0[i] + (L.s1[i] - L.s0[i]) * t); g.aC.setXYZW(o, L.r[i], L.g[i], L.b[i], L.a[i] * (1 - t)); g.aS.setXY(o, LK[i][0] / 100 * (1 - t * t), LK[i][1] / 100 * (1 - t * t)); o++; }
    for (let i = 0; i < F.length && o < GC + 400; i += 7) { const h = hex(F[i + 4]); g.aP.setXYZW(o, F[i], F[i + 1], F[i + 2], F[i + 3]); g.aC.setXYZW(o, h[0], h[1], h[2], F[i + 5]); g.aS.setXY(o, F[i + 6][0] / 100, F[i + 6][1] / 100); o++; }
    gGeo.instanceCount = o; for (const k of ['aP', 'aC', 'aS']) dirty(g[k], o);
    tGeo.instanceCount = tn; for (const k of ['aA', 'aB', 'aC']) dirty(tGeo.attributes[k], tn);
    const r = nGeo.attributes; N.forEach((n, i) => { const t = Math.min(1, n.t / n.life), e = 1 - (1 - t) ** 2; r.aP.setXYZW(i, n.x, n.y, n.z, n.r0 + (n.r1 - n.r0) * e); r.aC.setXYZW(i, n.c[0], n.c[1], n.c[2], n.life < .01 ? n.a : n.a * (1 - t)); r.aW.setX(i, n.w); }); nGeo.instanceCount = N.length; r.aP.needsUpdate = r.aC.needsUpdate = r.aW.needsUpdate = true;
    /* ribbons */
    const b = rGeo.attributes, ix = rGeo.index.array; let v = 0, q = 0;
    for (const t of trails) {
      const p = t.p, m = p.length; if (m < 2 || v + m * 2 > RV) continue;
      for (let i = 0; i < m; i++) {
        const c = p[i], n = p[Math.min(m - 1, i + 1)], l = p[Math.max(0, i - 1)], f = c[3] / t.life, w = (t.w0 + (t.w1 - t.w0) * f) / 2, al = c[4] * t.a * (t.cone ? (1 - f) * (1 - .35 * Math.min(1, f * 4)) : 1 - f) * (i === m - 1 ? .35 : 1);      // cone: wider smoke is thinner too
        const tx = n[0] - l[0], ty = n[1] - l[1], tz = n[2] - l[2];
        for (const s of [1, -1]) { b.position.setXYZ(v, c[0], c[1], c[2]); b.aT.setXYZ(v, tx, ty, tz); b.aS.setX(v, s * w); b.aC.setXYZW(v, t.rgb[0], t.rgb[1], t.rgb[2], al); b.aK.setX(v, t.vapour); v++; }
        if (i) { const e = v - 4; ix[q++] = e; ix[q++] = e + 1; ix[q++] = e + 2; ix[q++] = e + 2; ix[q++] = e + 1; ix[q++] = e + 3; }
      }
    }
    rGeo.setDrawRange(0, q); dirty(rGeo.index, q); for (const k of ['position', 'aT', 'aS', 'aC', 'aK']) dirty(b[k], v);
  };
  fx.reset = () => { P.n = L.n = 0; booms.length = lamps.length = F.length = N.length = trails.length = fires.length = nukes.length = towers.length = balls.length = 0; tn = 0; sN = 0; if (sMesh) sMesh.count = 0; while (BIG.length) unstain(0); env.uBlast.value.w = 0; if (ball) ball.visible = shell.visible = false; };
}
