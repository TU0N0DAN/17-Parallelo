/* One aircraft: how it flies, what it carries, how it breaks. Used by the player and by every AI pilot. */
{
  const U = G.U, W = G.W, fx = G.fx, V3 = THREE.Vector3, Q = THREE.Quaternion, R = U.rand, g0 = 9.81;
  const a1 = new V3(), a2 = new V3(), a3 = new V3(), dq = new Q(), Y = new V3(0, 1, 0);
  const CM = .6, isBomb = W => W.kind === 'bomb' || (W.kind === 'agm' && !!(W.tv || W.laser || W.gps) && !W.hyper && !W.cruise);
  const CONE = .088;                                     // 5 degrees between the nose and the axis she rolls round (see fly)

  /* stores hung under the wings: positions in firing order, last one drawn goes first */
  const hold = (xs, ys, zs) => { const o = []; for (const y of ys) for (const z of zs) for (const x of xs) o.push([x, y, z]); return o; };
  const hung = (xy, zs) => { const o = []; for (const [x, y] of xy.slice().reverse()) for (const z of zs) o.push([x, y, z]); return o; };      // racks: the lowest go first
  const MOUNT = {
    f4: { aim9: [[2.35, -1.28, -.6], [-2.35, -1.28, -.6], [2.95, -1.28, -.6], [-2.95, -1.28, -.6]], aim7: [[.5, -1, 2.6], [-.5, -1, 2.6], [.5, -.98, -2.6], [-.5, -.98, -2.6]], mk82: hung([[0, -1.72], [.27, -1.34], [-.27, -1.34]], [1.15, -1.35]) },
    f5: { aim9: [[4.14, -.34, 1], [-4.14, -.34, 1], [1.85, -.8, .4], [-1.85, -.8, .4]], lau3: [[2.85, -.86, .6], [-2.85, -.86, .6]], mk82: [[2.09, -.84, .4], [-2.09, -.84, .4], [1.61, -.84, .4], [-1.61, -.84, .4], [1.85, -1.22, .4], [-1.85, -1.22, .4]] },
    a4: { aim9: [[1.95, -1.1, -.1], [-1.95, -1.1, -.1]], agm62: [[0, -1.2, .3], [1.95, -1.14, -.1], [-1.95, -1.14, -.1]], mk82: [[2.8, -.98, .5], [-2.8, -.98, .5], [3.2, -.98, .5], [-3.2, -.98, .5], [3, -1.28, .5], [-3, -1.28, .5]] },
    f105: { mk82: hung([[2.5, -1.3], [-2.5, -1.3], [2.77, -.92], [-2.77, -.92], [2.23, -.92], [-2.23, -.92], [0, -1.72], [.27, -1.34], [-.27, -1.34]], [1.5, -1.1]), aim9: [[4, -.7, .4], [-4, -.7, .4]] },
    f111: { mk82r: (() => { const o = []; for (const s of [-1, 1]) for (const c of [3.4, 5]) for (const z of [-1.3, 1.2]) for (const k of [[-.28, -.55], [.28, -.55], [0, -.9]]) o.push([s * c + k[0], k[1], z + .3]); return o; })(), aim9: [[2.7, -.35, 1.2], [-2.7, -.35, 1.2]] },
    /* inside the hold, bottom layer drawn last so it goes first */
    b52: { mk82: hold([-.62, 0, .62], [-.4, -.95, -1.5], [-3.25, 1.05]), nuke: [[0, -1.2, -1.1]] },
    tu95: { fab250: hold([-.56, 0, .56], [-.42, -.98], [-4, .2]), nuke: [[0, -.72, -1.9]] },
    tu22: { fab500: hold([-.37, .37], [-.72], [-3.5, .3]), nuke: [[0, -.6, -1.6]] },
    ah1: { tow: [[1.43, -.62, -.25], [-1.43, -.62, -.25], [1.61, -.62, -.25], [-1.61, -.62, -.25]] },
    mi24: { at2: [[3.2, -1.42, -.5], [-3.2, -1.42, -.5], [3.52, -1.42, -.5], [-3.52, -1.42, -.5]] },
    uh60: { agm114: [[2.66, -.28, -.6], [-2.66, -.28, -.6], [2.34, -.28, -.6], [-2.34, -.28, -.6], [2.66, .02, -.6], [-2.66, .02, -.6], [2.34, .02, -.6], [-2.34, .02, -.6]], hydra: [[1.72, -.1, -.6], [-1.72, -.1, -.6]], atas: [[1.84, -.06, -.5], [-1.84, -.06, -.5], [1.6, -.06, -.5], [-1.6, -.06, -.5]] },
    ah64: { agm114: [1.42, 2.15].flatMap(x => [-.92, -.62].flatMap(y => [.16, -.16].flatMap(d => [[x + d, y, -.25], [-x - d, y, -.25]]))), hydra: [[2.15, -.72, -.25], [-2.15, -.72, -.25]], atas: [[2.78, -.14, -.3], [-2.78, -.14, -.3], [2.78, -.28, -.3], [-2.78, -.28, -.3]] },
    ka52: { vikhr: [-.62, -.46].flatMap(y => [0, .17, -.17].flatMap(d => [[2.45 + d, y, .1], [-2.45 - d, y, .1]])), s8: [[1.75, -.6, .2], [-1.75, -.6, .2]], igla: [[3.2, -.5, 0], [-3.2, -.5, 0], [3, -.5, 0], [-3, -.5, 0]] },
    mi28: { ataka: [-.84, -.64].flatMap(y => [.09, -.09, .27, -.27].flatMap(d => [[2.45 + d, y, 0], [-2.45 - d, y, 0]])), s8: [[1.75, -.74, .1], [-1.75, -.74, .1]], igla: [-.72, -.54].flatMap(y => [.1, -.1].flatMap(d => [[1.75 + d, y, 0], [-1.75 - d, y, 0]])) },
    f16: { aim9x: [[4.82, -.12, 1], [-4.82, -.12, 1]], aim120: [[3.7, -.42, .7], [-3.7, -.42, .7], [2.9, -.5, .4], [-2.9, -.5, .4]], mk82: [[1.9, -.62, .4], [-1.9, -.62, .4], [2.25, -.5, .4], [-2.25, -.5, .4], [2.07, -.95, .4], [-2.07, -.95, .4]] },
    f15: { aim9x: [[2.95, -.2, 1], [-2.95, -.2, 1], [3.35, -.2, 1], [-3.35, -.2, 1]], aim120: [[1.72, -.72, -1.4], [-1.72, -.72, -1.4], [1.72, -.72, 2.6], [-1.72, -.72, 2.6]], gbu31: [[3.15, -.62, 1], [-3.15, -.62, 1], [.45, -.98, .4], [-.45, -.98, .4]] },
    f18: { aim9x: [[5.85, -.08, 1.2], [-5.85, -.08, 1.2]], aim120: [[1.32, -.72, .6], [-1.32, -.72, .6], [3.6, -.5, .6], [-3.6, -.5, .6]], mk82: [[2.3, -.55, .6], [-2.3, -.55, .6], [3.6, -.55, .6], [-3.6, -.55, .6], [2.58, -.86, .6], [-2.58, -.86, .6], [2.02, -.86, .6], [-2.02, -.86, .6]], gbu31: [[.32, -1.05, .4], [-.32, -1.05, .4]], gbu27: [[4.6, -.72, .5], [-4.6, -.72, .5]], agm62: [[2.4, -.82, .5], [-2.4, -.82, .5]] },
    mig29k: { r73: [[5, -.3, 1.7], [-5, -.3, 1.7], [4.2, -.32, 1.3], [-4.2, -.32, 1.3]], r77: [[3.4, -.38, .8], [-3.4, -.38, .8], [2.5, -.42, .4], [-2.5, -.42, .4]], fab500: [[2.5, -.6, .4], [-2.5, -.6, .4], [3.4, -.6, .9], [-3.4, -.6, .9]] },
    mig31: { r73: [[5.1, .05, .6], [-5.1, .05, .6], [4.3, .08, .2], [-4.3, .08, .2]], r77: [[.75, -.95, -3], [-.75, -.95, -3], [.75, -.95, 1.6], [-.75, -.95, 1.6]], kinzhal: [[0, -1.32, .2]], scalp: [[.46, -1.2, .1], [-.46, -1.2, .1]] },
    /* AGM-62 (KAB-500T) on the outer racks, the LGBs inboard, the JDAMs closest to the body */
    a10: { agm62: [[5.9, -.82, .2], [-5.9, -.82, .2], [4.5, -1, .2], [-4.5, -1, .2]], gbu27: [[3.75, -.98, .2], [-3.75, -.98, .2], [3.2, -.98, .2], [-3.2, -.98, .2]], gbu31: [[0, -1.3, .2]] },
    su25: { kab500: [[4.8, -.52, .3], [-4.8, -.52, .3], [4.1, -.42, .3], [-4.1, -.42, .3]], gbu27: [[3.5, -.5, .3], [-3.5, -.5, .3], [2.85, -.44, .3], [-2.85, -.44, .3]], gbu31: [[0, -.98, .3]] },
    b2: { mk82: hold([-.6, 0, .6], [-.3, -.85], [-.2, 2.6]), nuke: [[0, -.5, 1.3]] },
    mig19: { s5: [[2.3, -.58, .5], [-2.3, -.58, .5]] },
    mig21: { k13: [[1.75, -.62, .4], [-1.75, -.62, .4], [2.5, -.6, 1.5], [-2.5, -.6, 1.5]] }
  };
  const merged = {};
  const storeGeo = (type, k) => {
    type = G.TYPES[type].base; const id = type + k; if (merged[id]) return merged[id]; const pos = MOUNT[type] && MOUNT[type][k]; if (!pos) return null;
    const s = G.store(k).attributes, n = s.position.count, P = new Float32Array(n * 3 * pos.length), N = P.slice(), C = new Uint8Array(n * 4 * pos.length), mul = G.WPN[k].kind === 'bomb' ? 1.25 : 1.15;
    pos.forEach((o, i) => { for (let v = 0; v < n; v++) for (let e = 0; e < 3; e++) P[(i * n + v) * 3 + e] = s.position.array[v * 3 + e] * mul + o[e]; N.set(s.normal.array, i * n * 3); C.set(s.color.array, i * n * 4); });
    return merged[id] = { P: new THREE.BufferAttribute(P, 3), N: new THREE.BufferAttribute(N, 3), C: new THREE.BufferAttribute(C, 4, true), n, max: pos.length };
  };
  let flameG, flameM;
  const flame = () => {
    if (!flameG) {
      flameG = new THREE.ConeGeometry(.5, 1, 7, 1, true); flameG.rotateX(Math.PI / 2); flameG.translate(0, 0, .5);
      flameM = G.glowing(new THREE.ShaderMaterial({ uniforms: { uHot: G.env.uHot }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: 'varying float z;void main(){z=position.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float uHot;varying float z;void main(){float a=1.-z;if(uHot>0.){gl_FragColor=vec4(vec3((uHot<1.5?${G.senseV('burner')}.x:${G.senseV('burner')}.y)*min(1.,a*1.6)),1.);return;}gl_FragColor=vec4(mix(vec3(1.,.35,.1),vec3(1.,.85,.6),a*a)*a*1.1,1.);}` }));
    }
    return new THREE.Mesh(flameG, flameM);
  };

  /* ---- the mist that forms on an airframe at the speed of sound and under a heavy load. It is a volume of air, not a shape: the box round the wings is cut in slices, drawn from far to near, and every point of
     a slice looks up in a small map of that aircraft (seen from above: how high her back is there, how low her belly, how much mist belongs there) how far it is from the skin. So the mist starts right on the
     skin, whatever her shape, and thins out into the air with ragged edges that stream back ---- */
  const CUTS = 44, MC = 60, MR = 128; let mistG, mistM; const mistMaps = {}, mi = new THREE.Matrix4(), m1 = new V3(), m2 = new V3();
  /* the map: 64 columns from her middle to the wing tip, 128 lines from ahead of the wings to behind them. The first 60 columns hold back, belly, mist under load, mist at Mach 1; the last ones the fuselage: half
     width, half height, middle, mist round it. sw: how far the wings of an F-111 are swept, in fifths */
  const mistMap = (T, m, sw) => {
    const id = T.base + sw; if (mistMaps[id]) return mistMaps[id]; const L = T.len, S = U.smooth, tr = [];
    const add = (g, M) => { const P = g.attributes.position.array; g.part.forEach((k, i) => { if (k === 'fin' || k === 'prop') return; const q = [0, 3, 6].map(e => [P[i * 9 + e], P[i * 9 + e + 1], P[i * 9 + e + 2]]); tr.push([k, ...(M ? q.map(M) : q)]); }); };
    add(m.body); for (let i = 0; i < (m.hull || []).length - 15; i++) if (i % 15 < 14) for (const q of [[i, i + 1, i + 15], [i + 1, i + 16, i + 15]]) { const t = q.map(k => m.hull[k]); if (t.every(Boolean) && Math.abs(t[0][2] - t[2][2]) < .5) tr.push(['body', ...t.map(v => [v[0], v[1], v[2] - T.cg])]); } if (m.wingR) { const a = -sw / 5 * .96, c = Math.cos(a), s = Math.sin(a), o = m.pivot; add(m.wingR, ([x, y, z]) => [o[0] + x * c + z * s, o[1] + y, o[2] - x * s + z * c]); }
    let tip = 0, z0 = 1e9, z1 = -1e9; for (const t of tr) if (t[0] === 'wing') for (const q of t.slice(1)) { tip = Math.max(tip, q[0]); z0 = Math.min(z0, q[2]); z1 = Math.max(z1, q[2]); }
    const X = tip * 1.03; z0 -= .08 * L; z1 += .15 * L; const dx = X / (MC - 1), dz = (z1 - z0) / (MR - 1), N = MC * MR, top = new Float32Array(N).fill(-99), bot = new Float32Array(N).fill(99), kind = new Uint8Array(N);
    for (const [k, a, b, c] of tr) {                     // every triangle of her skin, seen from above
      const bx = b[0] - a[0], bz = b[2] - a[2], cx = c[0] - a[0], cz = c[2] - a[2], d = bx * cz - cx * bz, xs = [a[0], b[0], c[0]], zs = [a[2], b[2], c[2]]; if (Math.abs(d) < 1e-4) continue;
      const i0 = Math.max(0, Math.ceil(Math.min(...xs) / dx)), i1 = Math.min(MC - 1, Math.floor(Math.max(...xs) / dx)), j0 = Math.max(0, Math.ceil((Math.min(...zs) - z0) / dz)), j1 = Math.min(MR - 1, Math.floor((Math.max(...zs) - z0) / dz));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = i * dx - a[0], z = z0 + j * dz - a[2], u = (x * cz - cx * z) / d, v = (bx * z - x * bz) / d; if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue; const y = a[1] + u * (b[1] - a[1]) + v * (c[1] - a[1]), o = j * MC + i; if (y > top[o]) top[o] = y; if (y < bot[o]) bot[o] = y; kind[o] |= k === 'wing' ? 1 : k === 'tail' ? 2 : 4; }
    }
    /* where the wing begins and ends, column by column; inside the fuselage it goes on as it was going */
    const soft = (l, n) => { for (let k = 0; k < n; k++) l = l.map((v, i) => (l[Math.max(0, i - 1)] + v * 2 + l[Math.min(l.length - 1, i + 1)]) / 4); return l; };
    let le = Array(MC).fill(null), te = Array(MC).fill(null); for (let i = 0; i < MC; i++) for (let j = 0; j < MR; j++) if (kind[j * MC + i] & 1) { const z = z0 + j * dz; if (le[i] === null) le[i] = z; te[i] = z; }
    { const has = []; le.forEach((v, i) => v !== null && has.push(i)); const a = has[0], b = has[has.length - 1], c = Math.min(b, a + 4), run = U.clamp((le[c] - le[a]) / Math.max(1, c - a), 0, .8 * dx);
      for (let i = 0; i < MC; i++) if (le[i] === null) { if (i < a) { le[i] = le[a] - run * (a - i); te[i] = te[a]; } else if (i > b) { le[i] = le[b]; te[i] = te[b]; } else { const p = has.filter(h => h < i).pop(), n = has.find(h => h > i), t = (i - p) / (n - p); le[i] = U.lerp(le[p], le[n], t); te[i] = U.lerp(te[p], te[n], t); } } for (let i = Math.round(MC * .22); i >= 0; i--) te[i] = Math.max(te[i], te[i + 1]); le = soft(le, 2); te = soft(te, 2); }
    /* off her edges the heights go straight on, back from the wing and out from its tip */
    for (let i = 0; i < MC; i++) { let f = -1; for (let j = 0; j < MR; j++) { const o = j * MC + i; if (kind[o]) { if (f < 0) for (let q = 0; q < j; q++) { top[q * MC + i] = top[o]; bot[q * MC + i] = bot[o]; } f = j; } else if (f >= 0) { top[o] = top[o - MC]; bot[o] = bot[o - MC]; } } if (f < 0) for (let j = 0; j < MR; j++) { const o = j * MC + i; top[o] = i ? top[o - 1] : 0; bot[o] = i ? bot[o - 1] : 0; } }
    const row = []; for (let j = 0; j < MR; j++) { let r = 0, t = -99, b = 99; for (let i = 0; i < MC && kind[j * MC + i] & 4; i++) { r = (i + .5) * dx; t = Math.max(t, top[j * MC + i]); b = Math.min(b, bot[j * MC + i]); } row.push(r ? [r, (t - b) / 2, (t + b) / 2] : row[j - 1] || [.5, .5, 0]); } const F = [0, 1, 2].map(e => soft(row.map(r => r[e]), 5));
    let y0 = 99, y1 = -99, up = 99; for (let o = 0; o < N; o++) { y0 = Math.min(y0, bot[o]); y1 = Math.max(y1, top[o]); }
    const px = new Uint8Array(64 * MR * 4), yy = y1 - y0; for (let j = 0; j < MR; j++) for (let i = 0; i < 64; i++) {
      const n = Math.min(i, MC - 1), o = j * MC + n, z = z0 + j * dz, x = n * dx / tip, u = (z - le[n]) / (te[n] - le[n]), rim = 1 - S(.95, 1.03, x); let q;
      if (i < 61) { q = [(top[o] - y0) / yy, (bot[o] - y0) / yy, S(.03, .42, u) * (1 - S(0, .11 * L, z - te[n])) * (1 - .5 * S(.35, .95, x)) * rim, S(.2, 1, u) * (1 - S(0, .08 * L, z - te[n])) * (1 - .6 * S(.3, .9, x)) * rim]; if (q[2] > .02) up = Math.min(up, top[o]); }
      else q = [F[0][j] / X, F[1][j] / yy, (F[2][j] - y0) / yy, S(le[0] - .12 * L, te[0], z)];
      for (let e = 0; e < 4; e++) px[(j * 64 + i) * 4 + e] = Math.round(U.clamp(q[e], 0, 1) * 255);
    }
    const t = new THREE.DataTexture(px, 64, MR); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return mistMaps[id] = { t, X, z0, z1, y0, y1, up, h: .042 * L, k: U.clamp(L / 17, .75, 2.6), end: te[0] - .02 * L, fade: .16 * L,
      yc: F[2][Math.max(0, Math.min(MR - 1, Math.round((le[0] - z0) / dz)))], ca: le[0] - .3 * L, cb: te[0] + .1 * L, cr: Math.max(1.15 * tip, .42 * L) };      // the cone at Mach 1: from ca (its point) back to cb, cr wide there, round the height yc
  };
  G.mistReady = () => mist().material;
  const mist = () => {
    if (!mistG) {
      const P = [], I = []; for (let i = 0; i < CUTS; i++) { for (let k = 0; k < 6; k++) P.push(i, k >> 1, k & 1); for (let k = 1; k < 5; k++) I.push(i * 6, i * 6 + k, i * 6 + k + 1); }
      mistG = new THREE.BufferGeometry(); mistG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); mistG.setIndex(I); mistG.shared = true;
      /* noise in all three directions out of a flat picture: each point holds its own number and that of the layer above it */
      const h = new Uint8Array(4096).map(() => Math.random() * 256), n = new Uint8Array(16384); for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const o = (y * 64 + x) * 4; n[o] = h[y * 64 + x]; n[o + 1] = h[(y + 17 & 63) * 64 + (x + 37 & 63)]; }
      const nz = new THREE.DataTexture(n, 64, 64); nz.wrapS = nz.wrapT = THREE.RepeatWrapping; nz.minFilter = nz.magFilter = THREE.LinearFilter; nz.needsUpdate = true;
      const u = { uMap: { value: null }, uNz: { value: nz }, uYs: { value: new THREE.Vector2() }, uEnd: { value: new THREE.Vector2() }, uH: { value: 1 }, uCone: { value: new THREE.Vector4() } }; for (const k of ['uHot', 'uLight', 'uNight', 'uSunCol', 'uSky', 'uGnd']) u[k] = G.env[k]; for (const k of ['uLo', 'uHi', 'uDir', 'uCut', 'uEye', 'uAt', 'uS', 'uU']) u[k] = { value: new V3() }; for (const k of ['uAmt', 'uFlow']) u[k] = { value: new THREE.Vector4() };
      mistM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u,
        /* where a plane square to uDir cuts the box: one corner on each of the three ways round it, one on each edge between them */
        vertexShader: `uniform vec3 uLo,uHi,uDir,uCut; varying vec3 p; varying float vI; void main(){ vI=position.x*.618034;
          vec3 L=uHi-uLo,w=abs(uDir)*L+1e-5; float t=mix(uCut.y,uCut.x,(position.x+.5)/uCut.z);
          vec3 a=position.y<.5?vec3(1.,0.,0.):position.y<1.5?vec3(0.,1.,0.):vec3(0.,0.,1.),b=a.zxy,c=b.zxy; float A=dot(w,a),B=dot(w,b),C=dot(w,c);
          vec3 u=a*clamp(t/A,0.,1.)+b*clamp((t-A)/B,0.,1.)+c*clamp((t-A-B)/C,0.,1.); if(position.z>.5){float s=(t-B)/A;if(s>=0.&&s<=1.)u=b+a*s;}
          p=mix(uLo+u*L,uHi-u*L,step(uDir,vec3(0.))); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
        fragmentShader: `precision highp float; uniform sampler2D uMap,uNz; uniform vec3 uEye,uDir,uAt,uS,uU,uSunCol,uSky,uGnd; uniform vec2 uYs,uEnd; uniform vec4 uAmt,uFlow; uniform float uH,uHot,uLight,uNight; uniform vec4 uCone; varying vec3 p; varying float vI;
          float nz(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);vec2 r=texture2D(uNz,(i.xy+vec2(37.,17.)*i.z+f.xy+.5)/64.).rg;return mix(r.x,r.y,f.z);}
          float layer(float s){return smoothstep(0.,.14,s)*(1.-smoothstep(.3,1.,s));}
          void main(){
            float dice=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+uFlow.w+vI)-.5; vec3 ray=normalize(p-uEye); float st=min(uAmt.w/max(abs(dot(ray,uDir)),.05),uH*2.); vec3 q=p+ray*dice*st;
            float v=((q.z-uAt.x)/uAt.y*127.+.5)/128.; vec4 m=texture2D(uMap,vec2(min(abs(q.x)/uAt.z,1.)*.921875+.0078125,v)),b=texture2D(uMap,vec2(.9765625,v));
            float side=uAmt.x<0.?-1.:1.,g=abs(uAmt.x)*m.b,hg=uH*(.45+.75*m.b),s=uAmt.y*m.a,hs=uH*(.25+.95*m.a)*(1.+.7*uAmt.z); vec2 y=uYs.x+uYs.y*m.rg; float over=q.y-y.x,under=y.y-q.y;
            /* how far from the skin of the fuselage, which is taken for an oval */
            vec2 r=vec2(b.r*uAt.z,b.g*uYs.y)+.01,c=vec2(q.x,q.y-uYs.x-uYs.y*b.b); float l=max(length(c/r),1.),away=length(c)*(1.-1./l)+.02*uH;
            float wing=max(g*layer((side>0.?over:under)/hg),s*max(layer(over/hs),layer(under/hs))),body=max(uAmt.y*b.a*(1.-smoothstep(0.,1.,(q.z-uEnd.x)/uEnd.y))*layer(away/(uH*(.3+1.4*b.a)*(1.+.7*uAmt.z))),g*layer(away/hg)*smoothstep(-.1,.5,side*c.y/r.y));
            /* the vapour cone at Mach 1: a thick shell that opens from just ahead of the wings and ends sharply behind them */
            vec2 o=vec2(q.x,q.y-uCone.x); float t=(q.z-uCone.y)/(uCone.z-uCone.y),rc=uCone.w*pow(clamp(t,0.,1.),.75)+.01,h=length(o)/rc,
            cone=.84*uAmt.y*smoothstep(0.,.18,t)*(1.-smoothstep(.94,1.06,t))*smoothstep(.35,.85,h)*(1.-smoothstep(.95,1.12,h))*(.72+.28*smoothstep(.3,1.,t)),d=max(max(wing,body),cone); if(d<.02)discard;
            vec3 w=vec3(q.xy,q.z*.55)*uFlow.z; float n=.58*nz(w*1.15-vec3(0.,0.,uFlow.x))+.42*nz(w*3.1-vec3(0.,0.,uFlow.y)),a=smoothstep(.02,.8,d*1.55-n); a=1.-exp(-a*3.*st/uH);
            if(uHot>0.){gl_FragColor=vec4(vec3(${G.senseFlat('contrail')}),a);return;}
            vec3 N=normalize(mix(vec3(0.,over>0.?1.:-1.,0.),vec3(c/(r*r),0.)+1e-4,step(wing,body))); if(cone>max(wing,body))N=normalize(vec3(o/rc,-.45)); float k=.5+.5*dot(N,uS);
            vec3 G=mix(uGnd,vec3(dot(uGnd,vec3(.3,.6,.1))),.7); gl_FragColor=vec4(min((uSunCol*(.25+.75*k*k)+mix(G,uSky,dot(N,uU)*.4+.6))*(.7+.35*n)*(1.-.3*uNight),vec3(1.)),a);}` });
    }
    const e = new THREE.Mesh(mistG, mistM); e.frustumCulled = false; e.renderOrder = 7; e.amt = [0, 0, 0]; e.t = 0;
    e.onBeforeRender = (gl, sc, cam) => {
      const u = mistM.uniforms, M = e.map, [g, s, w] = e.amt, hi = (s > .02 ? 1.9 * (1 + .7 * w) : 1.25) * M.h; mi.copy(e.matrixWorld).invert(); const eye = u.uEye.value.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(mi), lo = u.uLo.value, top = u.uHi.value;
      lo.set(-M.X, s > .02 || g < 0 ? M.y0 - hi : M.up, M.z0); top.set(M.X, s > .02 || g > 0 ? M.y1 + hi : M.y1, M.z1);
      const cr = M.cr * (1 + .2 * w); u.uCone.value.set(M.yc, M.ca, M.cb, cr);
      if (s > .02) { const e2 = 1.15 * cr, yc = u.uCone.value.x; lo.set(Math.min(lo.x, -e2), Math.min(lo.y, yc - e2), Math.min(lo.z, M.ca)); top.set(Math.max(top.x, e2), Math.max(top.y, yc + e2), Math.max(top.z, M.cb + .1 * (M.cb - M.ca))); }
      /* the slices lie across the shortest way through the box as the eye sees it, so that they fall as close together as they can; from close by, across the way it looks */
      const R = m1.copy(top).sub(lo).length() / 2, d = m1.copy(top).add(lo).multiplyScalar(.5).sub(eye), D = d.length(), dir = u.uDir.value.set(0, 0, -1).transformDirection(cam.matrixWorld).transformDirection(mi); if (D > R) dir.lerp(d.multiplyScalar(1 / D), U.smooth(R, 1.6 * R, D)).normalize(); for (const k of ['x', 'y', 'z']) dir[k] *= (dir[k] / (top[k] - lo[k]) * R) ** 4; dir.normalize();
      m2.copy(top).add(lo).multiplyScalar(.5); const W = Math.abs(dir.x) * (top.x - lo.x) + Math.abs(dir.y) * (top.y - lo.y) + Math.abs(dir.z) * (top.z - lo.z), near = Math.max(0, eye.sub(m2).dot(dir) + W / 2 + cam.near), size = R / Math.max(D, R) / Math.tan(cam.fov * .00873); eye.add(m2);
      const n = near >= W ? 0 : Math.ceil(Math.min(CUTS, size > 1.6 ? 22 : 10 + 70 * size) * G.gfx('mist')); mistG.setDrawRange(0, n * 12); u.uCut.value.set(near, W, n || 1);
      u.uMap.value = M.t; u.uAt.value.set(M.z0, M.z1 - M.z0, M.X); u.uYs.value.set(M.y0, M.y1 - M.y0); u.uEnd.value.set(M.end, M.fade); u.uH.value = M.h; u.uAmt.value.set(g, s, w, (W - near) / (n || 1)); const f = 1 / M.k, z = e.t * 34 * .55; u.uFlow.value.set(z * 1.15 % 64, z * 1.25 * 3.1 % 64, f, Math.random());
      u.uS.value.copy(G.env.uSun.value).transformDirection(mi); u.uU.value.set(0, 1, 0).transformDirection(mi); mistM.uniformsNeedUpdate = true;
    };
    return e;
  };
  let discM; const discs = {};
  const disc = R => { discM = discM || new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uHot: G.env.uHot, uLight: G.env.uLight, k: { value: 1 } }, vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float uHot,uLight;varying vec2 v;void main(){float r=length(v);if(r>1.)discard;float a=.05+.09*smoothstep(.2,1.,r)+.12*step(.955,r);gl_FragColor=vec4(uHot>0.?vec3(${G.senseFlat('plane')}):vec3(.1,.11,.1),a);}` }); const g = discs[R] || (discs[R] = new THREE.CircleGeometry(R, 28).rotateX(-Math.PI / 2)); return new THREE.Mesh(g, discM); };

  let ids = 0; const T0 = p => p.T.bay, LID = 4.5;
  G.Plane = class Plane {
    constructor(type, o = {}) {
      const T = this.T = G.TYPES[type]; this.type = type; this.side = T.side; this.west = T.west; this.foe = T.side === 'us' ? 'vp' : 'us'; this.id = ++ids;
      this.pos = new V3(); this.prev = new V3(); this.vel = new V3(); this.q = new Q(); this.dir = new V3(0, 0, -1); this.w = new V3(); this.f = new V3(0, 0, -1); this.u = new V3(0, 1, 0); this.r = new V3(1, 0, 0);
      this.hv = 0; this.speed = T.vMil * .8; this.thr = .85; this.ab = false; this.abk = 1; this.eng = true; this.rpm = 1; this.brk = 0; this.flap = 0; this.flapK = 0; this.cmCd = 0; this.fall = 0; this.gload = 1; this.ctrl = { pitch: 0, roll: 0, yaw: 0, brake: 0, over: 0, ox: 0, oy: 0 };
      this.alive = true; this.ground = false; this.gearK = 0; this.safe = o.safe || 0; this.age = 0; this.trigger = this.gunKey = this.jett = false; this.firing = false; this.turretOn = false; this.gAcc = 0; this.tAcc = 0;
      this.seek = { kind: null, state: 0, target: null, t: 0, why: '' }; this.target = null; this.threat = 0; this.dropping = false; this.dAcc = 0; this.flCd = 0; this.lastHit = null; this.smokeCd = 0; this.sweep = 0; this.stalling = false; this.fuel = 1; this.bay = 0; this.nose = 0; this.nr = 0; this.off = 1; this.tko = 0; this.rmode = 'rws'; this.gate = { x: 0, y: 0 }; this.radar = !!(T.scope || T.gscope); this.glock = this.gpick = null; this.glockT = this.glockOut = 0; this.rr = 25; this.lock = null; this.lockT = 0; this.lockOut = 0; this.bore = false; this.gt = null; this.aimDir = null; this.crew = 0; this.gearDn = true; this.gust = 0; this.spin = Math.random() * 6; this.ctrl.coll = 0;
      this.name = o.name || T.name; this.player = !!o.player; this.cannon = false; this.naval = false; this.arrest = null; this.fit = o.fit; this.cam = G.camFor(T, o.cam); this.paint = G.paintOf(T, this.cam); this.load();
      /* model */
      this.livery = T.navy === 2 || !!o.navy; const M = G.model(type, this.livery), mat = W.matGloss(), skin = G.matSkin(this.paint), O = this.obj = new THREE.Group(); this.tint = 0; O.matrixAutoUpdate = true;
      const add = (g, m = mat) => { const e = new THREE.Mesh(g, m); O.add(e); return e; };
      this.body = add(M.body, skin); this.gearM = add(M.gear); this.gearM.visible = false; this.gearM.renderOrder = 2; if (T.heli) this.body.renderOrder = 2;      // after the paving, which would be painted over them
      this.wh = M.wheels.map(w => { const e = new THREE.Mesh(w.g, mat); e.position.set(...w.at); e.renderOrder = 2; this.gearM.add(e); return { e, at: w.at[1], r: w.r, y: 0, v: 0 }; }); this.back0 = Math.max(0, ...M.wheels.map(w => w.at[2])); this.turn = this.rv = this.hop = this.hopV = this.bob = this.vyAir = 0;
      /* the cockpit seen from outside: the crew, the clear glass and the canopy that opens (lid: 0 closed, 1 open; look). In first person none of it is drawn (cabin, 12a-cockpit) */
      const pm = G.paneMat(), pane = (g, to) => { const e = new THREE.Mesh(g, pm); e.renderOrder = 4; to.add(e); return e; }; this.lid = undefined; this.lids = (M.lids || []).map(q => { const e = new THREE.Group(); if (q.g) e.add(new THREE.Mesh(q.g, skin)); if (q.pane) pane(q.pane, e); e.L = q; G.lidPose(e, q, 0); O.add(e); return e; }); this.cabin = [...this.lids]; if (M.crew) { this.crewM = add(M.crew); this.crewM.sense = G.SENSE.person; this.cabin.push(this.crewM); } if (M.pane) this.cabin.push(pane(M.pane, O));
      if (M.wingR) { this.wR = add(M.wingR, skin); this.wL = add(M.wingL, skin); this.wR.position.set(...M.pivot); this.wL.position.set(-M.pivot[0], M.pivot[1], M.pivot[2]); }
      if (M.prop) this.props = T.props.map(p => { const e = add(M.prop); e.position.set(...p); return e; });
      if (M.rotor) { const H = T.heli; this.rotor = add(M.rotor); this.rotor.position.set(0, H.main[0], H.main[1]); if (M.rotor2) { this.rotor2 = add(M.rotor2); this.rotor2.position.set(0, H.main[0] + H.coax, H.main[1]); } if (M.tailR) { this.tailR = add(M.tailR); this.tailR.position.set(H.tail[0], H.tail[1], H.tail[2]); } this.disc = disc(H.main[2]); this.disc.position.copy(this.rotor.position); this.disc.renderOrder = 6; O.add(this.disc); }
      if (M.doorL) { const dm = W.matDoor(), ds = G.matSkin(this.paint, 'door'); this.doors = [1, -1].map(s => { const e = add(M.doorL, ds); e.position.set(-s * M.hinge[0], M.hinge[1], 0); if (s < 0) e.scale.x = -1; e.s = s; return e; }); this.holdM = add(M.hold, dm); this.holdM.visible = false; }
      this.hookK = 0; this.hookSet = false; if ((this.livery || this.player) && M.hook) { this.hookM = add(M.hook); this.hookM.position.set(0, T.hook[0], T.hook[1]); }
      const bk = G.airbrakes(type); this.bk = bk.map(b => { const e = add(b.g); e.position.set(...b.at); e.visible = false; e.ax = b.ax; e.max = b.max; return e; });
      this.fl = T.ab ? T.eng.map(p => { const e = flame(); e.position.set(...p); e.visible = false; e.renderOrder = 5; O.add(e); return e; }) : [];
      this.hung = this.wpn.map(w => { const s = storeGeo(type, w.k); if (!s) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', s.P); g.setAttribute('normal', s.N); g.setAttribute('color', s.C); g.boundingSphere = new THREE.Sphere(new V3(), 30); const e = add(g); e.sense = G.SENSE.bomb; e.per = s.n; e.cap = s.max; return e; });
      const sm = W.matShadow(); this.shade = new THREE.Mesh(M.body, sm); this.shade.frustumCulled = false; this.shade.renderOrder = 1; this.shade.visible = false; this.gp = new V3(); this.gn = new V3(0, 1, 0); O.add(this.shade); const rim = this.rim = new THREE.Mesh(M.body, sm); rim.frustumCulled = rim.visible = false; rim.renderOrder = 2; O.add(rim);
      const tone = e => () => { sm.uniforms.uP.value.copy(this.gp); sm.uniforms.uN.value.copy(this.gn); sm.uniforms.uA.value = this.ga; sm.uniforms.uE.value = e ? .45 + this.agl * .006 : 0; sm.uniforms.uLost.value = this.body.lost; sm.uniformsNeedUpdate = true; }; this.shade.onBeforeRender = tone(0); this.rim.onBeforeRender = tone(1);
      this.trails = [1, -1].map(s => ({ s, t: fx.trail({ w0: .25, w1: 1.1, life: T.big ? 1.6 : .9, vapour: 1, col: 0xffffff, a: .5, gap: .035 }) }));
      if (T.smoke) this.soot = T.eng.map(p => fx.trail({ w0: .7, w1: T.big ? 4.2 : 3, life: T.big ? 4 : 2.6, col: 0x35322f, a: T.big ? .4 : .34, gap: .1 })).filter((t, i) => i < (this.player ? 8 : 4) || t.end()).slice(0, T.big ? 8 : 2);
      if (this.player) O.traverse(e => { if (e !== this.shade && e !== this.rim) e.layers.set(1); });   // own aircraft sits on its own layer, so the pilot's eye can leave it out
      G.scene.add(O); G.planes.push(this);
    }
    load() {
      const T = this.T; this.hp = T.hp; this.dmg = Object.assign({ el: 0, ai: 0, ru: 0, sa: 0, sr: 0, wing: 0, fin: 0 }, G.FAIL && G.FAIL.marks()); this.mdRoll = 0; this.skid = 0; if (this.hung) for (const e of this.hung) if (e && e.whole) { e.geometry = e.whole; e.cap = e.cap0; e.whole = null; } this.mayday = false; this.mdT = 0; this.tvN = 0; this.downed = null; this.ammo = T.gun ? T.gun.n : 0; this.flares = T.flares; this.chaffs = Math.ceil(T.flares / 2); this.fuel = 1; this.wpn = G.wpnOf(T, this.fit, this.cam).map(([k, n]) => ({ k, n, max: n, W: G.WPN[k] })); this.laser = !!T.laser || this.wpn.some(w => w.W.laser); this.wi = this.wi || 0;   // wi -1: weapons safe
    }
    place(x, y, z, hdg, speed) {
      this.pos.set(x, y, z); this.q.setFromAxisAngle(Y, -hdg); this.basis(); this.dir.copy(this.f); this.speed = speed === undefined ? this.T.vMil * .85 : speed; this.vel.copy(this.dir).multiplyScalar(this.speed); this.prev.copy(this.pos); this.att = { h: hdg, p: 0, r: 0, y: 0 }; this.sync(); return this;
    }
    basis() { this.f.set(0, 0, -1).applyQuaternion(this.q); this.u.set(0, 1, 0).applyQuaternion(this.q); this.r.set(1, 0, 0).applyQuaternion(this.q); }
    get bank() { return Math.atan2(-this.r.y, this.u.y); }
    get climb() { return Math.asin(U.clamp(this.f.y, -1, 1)); }
    get heading() { return Math.atan2(this.f.x, -this.f.z); }
    get agl() { return this.pos.y - W.ground(this.pos.x, this.pos.z); }
    /* flaps: flap is where the key puts them (0, 1 or 2: nothing, 20%, 40%), flapK how far they have got. More lift: she turns tighter, rolls a little quicker and flies slower before she stalls; more drag: about 5% less speed at 20%, 10% at 40% */
    /* the weight of her bombs, from 0 (none) to 1: what is still on board against what she weighs herself. Heavy she turns, rolls and gathers speed less, and stalls sooner; each bomb that goes makes her a little lighter, all of them gone she is herself again */
    heft() { if (!this.T.tons) return 0; let n = 0; for (const w of this.wpn) if (w.n > 0) n += w.n * (G.BOMBKG[w.k] || 0); return n ? Math.min(1, Math.sqrt(n / (this.T.tons * 450))) : 0; }
    pitchMax() { const vr = this.speed / this.T.vCorner; return this.T.pitch * (1 + .6 * this.flapK) * (vr < 1 ? Math.max(.1, vr) ** 1.1 : 1 / vr ** .85) * (this.hp < this.T.hp * .3 ? .8 : 1) * (this.dmg.wing ? .62 : 1) * (1 - .25 * this.hv); }
    get weapon() { return this.wi < 0 || this.cannon ? undefined : this.wpn[this.wi]; }
    /* the player's one trigger fires what is selected: cannon true, or nothing else on board, means the gun */
    get gunSel() { return !!this.T.gun && this.wi >= 0 && (this.cannon || !this.wpn.length); }
    /* a point fixed to the airframe, in world space */
    at(o, out) { return out.set(o[0], o[1], o[2]).applyQuaternion(this.q).add(this.pos); }

    update(dt) {
      const T = this.T, c = this.ctrl; this.age += dt; if (this.safe > 0) this.safe -= dt;
      this.prev.copy(this.pos); this.basis(); if (this.player) this.burn(dt);
      const h = T.heli, up = h ? .17 : this.rpm < .3 ? .13 : .42, want = this.eng ? (h && this.doom ? .87 : 1) : 0; this.rpm = U.clamp(this.rpm + U.clamp(want - this.rpm, -dt * (h ? .12 : .4), dt * up), 0, 1); this.brk = U.clamp(this.brk + U.clamp(this.ctrl.brake - this.brk, -dt * 2.4, dt * 2.4), 0, 1); this.flapK += U.clamp(this.flap * .2 - this.flapK, -dt * .16, dt * .16); if (this.rpm < .85) this.ab = false; if (this.tko > 0) this.tko -= dt;
      if (T.bay) { const k = this.weapon && this.weapon.W.kind, open = this.jett || (this.player ? k === 'bomb' || k === 'nuke' || !!this.weapon && !!(this.weapon.W.tv || this.weapon.W.cam) : !!this.bayAI), b0 = this.bay; this.bay = U.clamp(this.bay + (open ? dt : -dt) / 1.6, 0, 1); if (this.player && b0 !== this.bay && (b0 === 0 || b0 === 1)) G.audio.servo(1.6); }
      if (this.mayday) { this.mdT += dt; this.hp -= T.hp * this.dmg.fire * dt; if (this.player) this.suffer(dt); if (this.hp <= 0) { if (this.ground) this.hp = T.hp * .001; else { this.die(this.downed, 'esploso'); return; } } }      // burning (dmg.fire, 08b-avarie): out of control 1% every three seconds, and at zero she blows up in the air
      if (this.player) this.peak(dt); if (this.ground) this.roll(dt); else if (h) { if (this.player) this.loose(dt); else this.hover(dt); } else this.fly(dt);
      if (!this.alive) return; if (this.hookM) this.hooks(dt); if (!h) this.sonic(dt);
      this.basis(); this.arms(dt); this.seeker(dt); this.look(dt);
    }

    /* about 14 minutes at cruise, 5 with the afterburner lit all the way */
    burn(dt) {
      const T = this.T, f0 = this.fuel; if (this.eng) this.fuel = Math.max(0, f0 - dt * .65 * (T.heli ? .0009 : (.0004 + .00085 * this.thr + (this.ab ? .0021 * this.abk : 0)) * (T.big ? .8 : 1)));
      for (const [k, t] of [[.25, TX('Fuel 25%', 'Carburante al 25%')], [.1, TX('Fuel 10%: return to base', 'Carburante al 10%: torna alla base')], [0, TX('Out of fuel: engine off', 'Carburante finito: motore spento')]]) if (f0 > k && this.fuel <= k) { G.say(t, k > .2 ? 'warn' : 'danger', 3.5); G.audio.deny(); }
      if (this.fuel <= 0) this.eng = this.ab = false;
    }

    /* the player close to the highest she can go (three seconds away at this rate of climb): the air no longer holds her. She stalls, the nose drops below the horizon by itself, whatever the stick says, and only then
       the controls come back. A helicopter sinks a little way */
    peak() {
      const T = this.T, y = this.pos.y, vy = this.vel.y; if (this.ground) this.top = false; else if (!this.top) { if (y + Math.max(0, vy) * 3 > T.ceil) { this.top = true; G.audio.deny(); if (G.auto && G.auto.alt > T.ceil - 600) G.auto.alt = T.ceil - 600; } }
      else if (T.heli ? y < T.ceil - 150 : this.climb < -.2 && this.dir.y < -.12) this.top = false;
    }

    /* the computer's helicopters: the lever is the collective, the stick tilts the rotor disc; let go and it settles into a hover */
    hover(dt) {
      const T = this.T, H = T.heli, c = this.ctrl, v = this.vel, A = this.att, lift = U.smooth(.5, .92, this.rpm), sn = Math.sin(A.h), cs = Math.cos(A.h), hold = this.player && G.auto && G.auto.heli ? G.auto : null; let fw = v.x * sn - v.z * cs, sd = v.x * cs + v.z * sn, vy = v.y;
      const k = U.smooth(10, 42, Math.abs(fw)), idle = !hold && Math.abs(c.pitch) + Math.abs(c.roll) < .06, E = r => 1 - Math.exp(-r * dt);
      A.p += ((hold ? hold.p : c.pitch * (c.pitch < 0 ? .42 : .34) + (idle ? U.clamp(fw * .005, -.09, .14) : 0)) * lift - A.p) * E(3); A.r += ((hold ? hold.r : c.roll * U.lerp(.2, .8, k)) * lift - A.r) * E(3.4);
      A.y += ((U.lerp(c.roll * H.yaw, Math.tan(A.r) * g0 * 2.4 / Math.max(22, Math.abs(fw)), k) * (this.doom ? 0 : 1) + c.yaw * H.yaw * this.whirl) * lift + (lift < .3 ? .8 : 0) - A.y) * E(3.6); A.h = U.wrap(A.h + A.y * dt);
      fw += (-Math.tan(A.p) * g0 * lift - Math.tan(.42) * g0 / (H.v * H.v * (this.rush || 1) ** 2) * fw * Math.abs(fw) - (idle ? U.clamp(fw * .3, -2.4, 2.4) : 0)) * dt; sd += (Math.tan(A.r) * g0 * .6 * (1 - k * .85) * lift - sd * (.55 + 1.7 * k)) * dt;
      const cush = Math.max(0, this.agl - T.gear), hang = this.player && T.rgear && this.gearK < .95 && cush < 3 && this.eng ? (3 - cush) * 1.6 : -99, ct = Math.max(hang, c.coll > 0 ? c.coll * H.up : Math.max(c.coll * H.dn, -1.5 - cush * .28)), spin = this.eng ? 1 : U.smooth(.12, .4, this.rpm); vy += (U.clamp((ct - vy) * 1.5, -7, 8) * lift + (1 - lift) * U.clamp((U.lerp(-34, -13, spin) - vy) * .8, -g0, 6)) * dt;
      if (this.top) vy += (-9 - vy) * E(1.5); const s2 = this.doom ? sn : Math.sin(A.h), c2 = this.doom ? cs : Math.cos(A.h); v.set(s2 * fw + c2 * sd, vy, -c2 * fw + s2 * sd); this.pos.addScaledVector(v, dt); this.speed = v.length(); this.gload = 1; this.stalling = !!this.top; this.fall = 0; if (this.pos.y > T.ceil) this.pos.y = U.lerp(this.pos.y, T.ceil, .03);      // spinning, she keeps going where she was going
      this.q.setFromAxisAngle(Y, -A.h).multiply(dq.setFromAxisAngle(a1.set(1, 0, 0), A.p * .55)).multiply(dq.setFromAxisAngle(a1.set(0, 0, 1), -A.r * .9)); this.basis(); if (this.speed > 4) this.dir.copy(v).divideScalar(this.speed); else this.dir.copy(this.f);
      if (this.player && this.rpm > .5) G.shake = Math.max(G.shake, .05 + .14 * U.smooth(5, 9, fw) * U.smooth(16, 11, fw));      // the shudder of translational lift
      const h = W.ground(this.pos.x, this.pos.z), agl = this.pos.y - h; this.legs(dt); if (this.settle(agl, h, Math.abs(A.p) < .3 && Math.abs(A.r) < .3)) return;
      if (agl < 170 && !this.rush) this.bump();
    }
    /* blades and nose against walls and trees of masonry */
    bump() { const T = this.T, H = T.heli; for (const o of [[0, 0, -T.len * .4], [T.span * .36, H.main[0], H.main[1]], [-T.span * .36, H.main[0], H.main[1]], [0, H.main[0], H.main[1] - H.main[2] * .8]]) { this.at(o, a1); const s = W.hitAt(a1.x, a1.y, a1.z, .3); if (s) { W.hurt(s, 40, this); this.die(null, 'schianto'); return; } } }
    /* the undercarriage on its way up or down */
    legs(dt) { const T = this.T; if (T.heli && !T.rgear) { this.gearK = 1; return; } if (this.dmg.gear === 1 && this.player) return; const k0 = this.gearK; this.gearK = U.clamp(k0 + (this.gearDn ? dt : -dt) * (this.player ? this.dmg.hyd > G.FAIL.HYD ? .16 : .5 : .9), 0, 1); if (this.player) { if (this.gearK !== k0 && (this.gearK === 0 || this.gearK === 1)) G.audio.notch(); if (this.gearK > .3 && !this.ground && !T.heli && this.speed > T.vGear * .92) G.shake = Math.max(G.shake, .28); } }
    /* a helicopter meeting the ground: gently and level it is a landing, anything else is the end of it */
    settle(agl, h, level) {
      const T = this.T, v = this.vel, vy = v.y, gs = Math.hypot(v.x, v.z); if (agl >= T.gear) return false;
      if (W.isWater(this.pos.x, this.pos.z) && vy > -7 && level) { this.pos.y = h + T.gear; v.y = Math.max(0, vy); return true; }
      if ((vy > -6.5 && gs < 12 && level) || (this.rush && gs < 24)) { this.ground = this.flown = true; this.gearDn = true; this.gearK = 1; this.pos.y = h + T.gear; v.set(0, 0, 0); if (this.player) G.audio.hit(); if (G.onLand) G.onLand(this, W.baseAt(this.pos.x, this.pos.z)); }
      else this.die(this.lastHit && this.age - this.lastHit.t < 6 ? this.lastHit.by : null, 'schianto'); return true;
    }

    /* the player's helicopter. The stick does not set an angle, it pushes: the further it goes the faster she rolls or pitches, while her own weight pulls her level again, harder the more she leans (as the sine of the lean).
       Where the two balance she holds that bank. At speed a stick kept all the way over just beats the weight: she leans more and more slowly up to the knife edge, goes over and comes round faster on the other side.
       In the hover only once she has slid into some speed, and nose down never, at most a steep dive (no helicopter flies an outside loop). Let go and she rights herself, from upside down too.
       One force only, along the mast. It grows when the disc is pulled up into the wind, so at speed a pull on the stick is a zoom climb or a tighter turn, with its G; nose down she gathers speed. The lever in the
       middle holds the height, as far as the rotor can carry (T.cyc.n): more at speed, much less in the hover. The tail fin turns the nose into the wind. Assisted: smaller angles, never over, and she stops by herself */
    loose(dt) { const OVER = 1.25;
      const T = this.T, H = T.heli, C = T.cyc, c = this.ctrl, v = this.vel, A = this.att, w = this.w, q = this.q, E = r => 1 - Math.exp(-r * dt), lift = U.smooth(.5, .92, this.rpm), sn = Math.sin(A.h), cs = Math.cos(A.h); let fw = v.x * sn - v.z * cs, sd = v.x * cs + v.z * sn, vy = v.y;
      const easy = G.opt.volo === 'assistito', hold = G.auto && G.auto.heli ? G.auto : null, idle = !hold && Math.abs(c.pitch) + Math.abs(c.roll) < .06, V = Math.hypot(fw, sd), k = U.smooth(8, 45, V);
      const up0 = this.u.y, way = U.smooth(15, 35, V), fast = this.way = this.way === undefined ? way : this.way + (way - this.way) * E(way > this.way ? 5 : .2), au = .12 + .88 * lift, SR = C.roll * .95, SP = C.pitch * 1.1;
      a1.set(0, 1, 0).applyQuaternion(dq.copy(q).conjugate()); let wx, wz; if (hold) { a3.crossVectors(hold.up, a1); const sl = a3.length(), an = Math.atan2(sl, a1.dot(hold.up)) * 5 / Math.max(sl, 1e-5); wx = a3.x * an; wz = a3.z * an; }
      else {
        /* how far the stick reaches, as the sine of the lean it can hold: above 1 she goes over */
        const over = easy ? .75 : OVER, lr = U.lerp(easy ? .6 : .9, over, fast), lp = c.pitch < 0 ? easy ? U.lerp(.55, .41, k) : U.lerp(.65, .82, k) : U.lerp(easy ? .45 : .8, easy ? .36 : over, fast);
        const past = U.smooth(.12, -.15, up0) * Math.min(1, Math.hypot(c.pitch, c.roll)), rs = 1 - .5 * past;      // past the edge with the stick still over, she falls through
        wx = SP * (a1.z * rs + c.pitch * U.lerp(lp, over, past)); wz = -SR * (a1.x * rs + c.roll * U.lerp(lr, over, past));
        /* at speed the tail keeps the nose near the way she goes: a pull is a wide arc, its G what the blades can give, not a somersault on the spot */
        { const al = Math.atan2(-v.dot(this.u), Math.max(1, v.dot(this.f))); if (al > .3) wx -= 6 * (al - .3) * U.smooth(20, 45, this.speed) * lift; }
        /* nobody on it: the nose comes up a little, as it does by itself on the real ones, she slows down and hangs there */
        if (idle) { const h = Math.max(0, up0); wz -= Math.sign(a1.x || w.z || 1) * SR * .6 * U.smooth(-.6, -.95, up0); wx += SP * U.clamp(fw * .035, -.14, easy ? .2 : .13) * h; wz += SR * U.clamp(sd * .035, -.16, .16) * h; }
      }
      w.x += (U.clamp(wx, -C.pitch * 1.4, C.pitch * 1.4) * au - w.x) * E(8); w.y = 0; w.z += (U.clamp(wz, -C.roll * 1.4, C.roll * 1.4) * au - w.z) * E(8);
      /* the disc leans a little before the machine does, and the wind blows it back */
      const u = this.u, f = this.f, r = this.r, fp = (c.pitch * .13 + .06 * U.clamp(fw / H.v, -1, 1)) * lift, fr = c.roll * .1 * lift; a1.copy(u).addScaledVector(f, -fp).addScaledVector(r, fr).normalize(); const df = a1.x * sn - a1.z * cs, ds = a1.x * cs + a1.z * sn, dy = a1.y;
      const KD = Math.tan(.42) * g0 / (H.v * H.v), up = -df * fw, pull = up > 0 ? up * (idle ? .12 : easy ? .35 : 1) : -U.lerp(.1, .3, k) * Math.max(0, Math.abs(df) - .07 - Math.sin(Math.atan(KD * fw * fw / g0))) * Math.abs(fw);
      const cush = Math.max(0, this.agl - T.gear), hang = T.rgear && this.gearK < .95 && cush < 3 && this.eng ? (3 - cush) * 1.6 : -99, ct = Math.max(hang, c.coll > 0 ? c.coll * H.up : Math.max(c.coll * H.dn * 1.6, -1.5 - cush * .28)), Z = U.lerp(.7, .9, k), nM = U.lerp(1.65, C.n, U.smooth(5, 45, V));
      const flat = U.smooth(-.15, .32, dy), P = U.clamp(g0 * U.lerp(.3, 1 / Math.max(dy, 1 / nM), flat) + Z * (ct * flat + pull - vy * dy), g0 * .12, g0 * nM) * lift, n = P / g0;
      /* a banked turn when fast, a slide to the side when slow; then the fin brings the nose round */
      const turn = this.doom ? 0 : P * ds / Math.max(18, fw) * 1.6 * k * U.clamp(fw / 8, 0, 1) * U.smooth(-.1, .3, dy); this.tn = (this.tn || 0) + (turn - (this.tn || 0)) * E(6); const fin = this.doom || V < .5 ? 0 : sd / V * 2.4 * U.smooth(3, 30, V) * U.smooth(-6, 0, fw);
      A.y += ((fin + (easy ? c.roll * H.yaw * (1 - k) : 0) + c.yaw * H.yaw * this.whirl) * lift * U.smooth(-.1, .4, up0) + (lift < .3 ? .8 : 0) - A.y) * E(5); const yw = A.y + this.tn;
      q.multiply(dq.set(w.x * dt / 2, 0, w.z * dt / 2, 1).normalize()).premultiply(dq.setFromAxisAngle(Y, -yw * dt)).normalize(); this.basis(); A.h = U.wrap(A.h + yw * dt);
      if (u.y > .12 && Math.abs(f.y) < .9) { const d = U.wrap(Math.atan2(f.x, -f.z) - A.h); A.h = U.wrap(A.h + (Math.abs(d) < .3 ? d : U.clamp(d, -3 * dt, 3 * dt))); }      // over the top of a loop the nose points back: the course, and the view behind her, stay as they were
      const s2 = Math.sin(A.h), c2 = Math.cos(A.h); { const t = this.tn * dt, x = v.x, z = v.z, ct1 = Math.cos(t), st = Math.sin(t); v.x = x * ct1 - z * st; v.z = x * st + z * ct1; } fw = v.x * s2 - v.z * c2; sd = v.x * c2 + v.z * s2;
      const spin = this.eng ? 1 : U.smooth(.12, .4, this.rpm), af = Math.abs(fw); fw += (P * df - KD * fw * af * (1 + 8 * Math.max(0, af / H.v - 1)) - Math.sign(fw) * .18 * Math.max(0, n * n - 1.3) * U.smooth(10, 30, af)) * dt; sd += (P * ds * (1 - k) - sd * (.1 + .016 * Math.abs(sd) + 1.3 * k)) * dt; vy += (P * dy - g0 - (1 - lift) * U.lerp(.29, .75, spin) * vy) * dt;
      { const S0 = Math.hypot(fw, sd, vy), sa = -(df * fw + ds * sd + dy * vy) / Math.max(1, S0), b = sa > .1 ? P * (sa - .1) * .75 * U.smooth(15, 40, S0) * dt / S0 : 0; fw += fw * b; sd += sd * b; vy += vy * b; }      // in a pull the wind drives the blades and much of it comes back as lift: she climbs on her speed and does not just throw it away
      if (this.top) vy += (-9 - vy) * E(1.5); v.set(s2 * fw + c2 * sd, vy, -c2 * fw + s2 * sd); this.pos.addScaledVector(v, dt); this.speed = v.length(); this.gload = n; this.stalling = !!this.top; this.fall = 0; if (this.pos.y > T.ceil) this.pos.y = U.lerp(this.pos.y, T.ceil, .03); if (this.speed > 4) this.dir.copy(v).divideScalar(this.speed); else this.dir.copy(f);
      A.p = U.clamp(Math.asin(U.clamp(f.y, -1, 1)) / .55, -.5, .5); A.r = U.clamp(this.bank / .9, -.9, .9); if (this.rpm > .5) G.shake = Math.max(G.shake, .05 + .14 * U.smooth(5, 9, fw) * U.smooth(16, 11, fw) + .12 * U.smooth(1, 1.12, af / H.v) + .1 * U.smooth(1.7, 2.8, n));      // translational lift, a blade that stalls past the top speed, G
      const h = W.ground(this.pos.x, this.pos.z), agl = this.pos.y - h; this.legs(dt); if (this.settle(agl, h, u.y > .955)) return;
      if (u.y < .8) { const r0 = H.main[2] * Math.sqrt(Math.max(0, 1 - u.y * u.y)); if (agl + H.main[0] * u.y - r0 < 0) { this.die(this.lastHit && this.age - this.lastHit.t < 6 ? this.lastHit.by : null, 'schianto'); return; } }      // a blade in the ground
      if (agl < 170) this.bump();
    }


    fly(dt) {
      const T = this.T, c = this.ctrl, w = this.w, v = this.speed, vr = v / T.vCorner, hv = this.hv = this.heft();
      /* just off the runway (off from 0 to 1): stick, thrust and flight path pass little by little from the wheels to the air, sooner if she is already well up */
      if (this.off < 1) this.off = Math.min(1, Math.max(this.off + dt / (T.big ? 8 : 6), (this.agl - T.gear) / 60)); const fr = U.smooth(0, 1, this.off), pm = this.pitchMax() * U.lerp(.3, 1, fr);
      const k = 1 - Math.exp(-T.resp * (1 - .35 * hv) * dt), tp = this.top ? 0 : U.clamp(c.pitch, -1, 1) * (c.pitch >= 0 ? 1 : .6) * pm, tr = U.clamp(c.roll, -1, 1) * T.roll * (1 + .25 * this.flapK) * U.lerp(.3, 1, fr) * U.clamp(.25 + vr * .85, 0, 1.12) * (1 - .3 * hv) * this.whirl, ty = U.clamp(c.yaw, -1, 1) * T.yaw * U.clamp(vr, .2, 1);
      /* the player's rudder: the nose drifts to one side of the way she is really going (slip, 10 degrees at most, as fast as T.yaw), while the way itself turns by a third of that. Let go and the nose comes back, keeping only the little that was turned */
      /* with the gun selected she rolls round the way she is going, a few degrees under the nose, and not round the nose: the nose draws a circle, and the rounds already in the air, and with them the gun funnel, curl away to the side as in the F-16's sight */
      let yr = ty, sl = 0; if (this.player) { const s0 = this.slip || 0, M = .175; sl = this.slip = s0 + (U.clamp(c.yaw, -1, 1) * M - s0) * (1 - Math.exp(-T.yaw * U.clamp(vr, .2, 1) / M * dt)); yr = ty / 3 + (dt > 0 ? (sl - s0) / dt : 0); if (this.gunSel && !this.doom) yr -= w.z * CONE; }
      w.x += (tp - w.x) * k; if (this.player) w.y = -yr; else w.y += (-ty - w.y) * k; w.z += (-tr - w.z) * k;
      this.q.multiply(dq.set(w.x * dt / 2, w.y * dt / 2, w.z * dt / 2, 1).normalize());
      this.basis(); const f = this.f, u = this.u;
      /* trimmed 1 g of lift against gravity: a banked aircraft turns by itself and lets its nose sink */
      const L = U.clamp((v / T.vStall / (1 + .12 * hv) / (this.dmg.wing ? 1.3 : 1) * (1 + .35 * this.flapK)) ** 2, 0, 1); a1.copy(u).multiplyScalar(L).sub(Y); a1.addScaledVector(f, -a1.dot(f)); a2.crossVectors(f, a1); const ga = a2.length();
      if (ga > 1e-5) this.q.premultiply(dq.setFromAxisAngle(a2.multiplyScalar(1 / ga), ga * g0 * G.GK / Math.max(v, 40) * dt));
      /* at the ceiling (peak): the nose falls towards the ground, from any attitude */
      if (this.top && this.climb > -.3) { a2.crossVectors(f, Y).negate(); const s = a2.length(); if (s > .05) a2.divideScalar(s); else a2.copy(this.r).negate(); this.q.premultiply(dq.setFromAxisAngle(a2, (T.big ? .28 : .5) * dt)); this.basis(); }
      this.stalling = L < .93 || !!this.top;
      /* speed */
      const alt = this.pos.y, hurt = this.hp < T.hp * .3 ? .82 : 1, th = (this.ab ? U.lerp(T.aMil, T.aAB, this.abk) : T.aMil * this.thr) * this.rpm * U.clamp(1.12 - alt / 17000, T.thin || .35, 1.05) * hurt * this.power * (1 - .15 * hv) * U.lerp(T.gk || (T.big ? .95 : .37), 1, fr), dens = U.clamp(1.05 - alt / 21000, .45, 1.05);
      /* thin air: past the speed of plain thrust the drag falls away with height, just enough for the top speed to be the real one */
      const kd = T.aMil / (T.vMil * T.vMil), lim = U.lerp(T.vLow, T.vTop, U.smooth(0, 10000, alt)), ease = this.player || T.ab ? U.lerp(1, T.aAB * U.clamp(1.12 - alt / 17000, T.thin || .35, 1.05) / (kd * dens * lim * lim * (T.recon ? 1.09 : 1)), T.ab ? U.smooth(T.vMil, T.vMil * 1.15, v) : U.smooth(T.vMil * .85, T.vMil * .97, v)) : 1;
      const drag = kd * ease * v * v * dens * (1 + .25 * hv + this.gearK * .5 + .58 * this.flapK + (this.dmg.wing ? .55 : 0) + (this.dmg.fin ? .12 : 0) + (this.dmg.drag || 0)) + T.ki * w.x * w.x + this.gearK * (v > 150 ? (v - 150) * .035 : 0) + this.brk * (1.5 + 10 * (v / 250) ** 2) + this.bay * .9 * (v / 230) ** 2;
      this.speed = Math.max(25, v + (th - drag - g0 * U.lerp(this.dir.y, f.y, fr) * .9) * dt); if (this.speed > lim) this.speed = Math.max(lim, this.speed - (8 + (this.speed - lim) * .5) * dt);
      if (this.player && this.gearK > .03 && this.speed > T.vGear) this.speed = Math.max(T.vGear, Math.min(this.speed, v - 14 * dt));      // wheels in the wind: no faster than this until they are up
      /* flight path follows the nose with a little slip */
      const y0 = this.dir.y; if (sl) a1.copy(f).multiplyScalar(Math.cos(sl)).addScaledVector(this.r, -Math.sin(sl)); else a1.copy(f); this.dir.lerp(a1, 1 - Math.exp(-3.4 * U.clamp(v / T.vStall - .4, .3, 1.5) * dt));
      if (fr < 1) this.dir.y = U.lerp(y0 + g0 * (this.carry(this.climb - Math.asin(U.clamp(y0, -1, 1))) - 1) / Math.max(v, 25) * dt, this.dir.y, fr);      // she rises only by what the wings carry beyond her weight, and sinks back if it is less
      this.dir.normalize();
      this.fall += ((1 - (this.top ? Math.min(L, .5) : L)) * 60 - this.fall) * (1 - Math.exp(-dt)); this.vel.copy(this.dir).multiplyScalar(this.speed); this.vel.y -= this.fall;
      this.pos.addScaledVector(this.vel, dt); this.gload = 1 * u.y + w.x * v / g0; if (this.player) { this.gHi = Math.max(this.gHi || 1, this.gload); this.gLo = Math.min(this.gLo === undefined ? 1 : this.gLo, this.gload); }
      { const top = T.ceil; if (this.pos.y > top) this.pos.y = U.lerp(this.pos.y, top, .02); }
      /* the player works the undercarriage himself; for the others it comes down low and slow, and goes up after take-off */
      const h = W.ground(this.pos.x, this.pos.z), agl = this.pos.y - h; if (!this.player) this.gearDn = this.tko > 0 ? agl <= T.gear + 9 : this.speed < T.vStall * 1.75 && agl < 170 && !!W.baseAt(this.pos.x, this.pos.z);
      this.legs(dt);
      const dk = !!W.deck(this.pos.x, this.pos.z); if (dk && agl < -1.5) { this.struck = true; this.die(null, 'schianto'); return; }      // below the edge of the flight deck: into the hull
      const wire = this.player && dk && agl < T.gear + 3 && this.vel.y < 6 && Math.abs(this.bank) < .7 && this.gearK > .4 && this.snag(dt);
      if (agl < T.gear || wire) {
        const b = dk && !T.navy ? null : W.baseAt(this.pos.x, this.pos.z), soft = wire || (dk && this.player ? this.vel.y > -28 && Math.abs(this.bank) < .7 && this.climb > -.42 : this.vel.y > -15 && Math.abs(this.bank) < .5 && this.climb > -.22);      // a deck landing is a controlled crash
        if (b && soft && !dk && this.off < 1 && this.gearK > .4) { this.ground = true; this.nose = Math.max(0, this.climb); this.pos.y = h + T.gear; return; }        // a light touch before the climb takes hold
        if (b && soft && this.gearK > .4) { this.ground = this.flown = true; if (this.player) { this.naval = dk; this.arrest = wire ? 'filo' : dk ? 'corsa' : null; } this.nose = Math.max(0, this.climb); if (!wire) this.pos.y = h + T.gear; this.fall = 0; if (this.player && this.dmg.gear > 1 && !dk) { this.skid = 2; G.shake = Math.min(1.6, G.shake + .8); G.say(TX('Gear collapsed', 'Carrello ceduto'), 'warn', 3); } if (this.player) G.audio.hit(); for (let i = 0; i < 3; i++) fx.puff(this.pos.x + R(-3, 3), h + 1, this.pos.z + R(-3, 3), 0, 3, 0, 1.5, 5, .9, 0xb8b3a8, 0xd0ccc2); if (G.onLand && !this.skid && (!dk || wire)) G.onLand(this, b); }
        else if (b && soft && !dk && this.player && this.dmg.gear === 1 && !T.heli) { if (agl < T.gear * .46) { this.ground = this.flown = true; this.skid = 1; this.nose = 0; this.fall = 0; this.pos.y = h + T.gear * .42; G.audio.hit(); G.shake = Math.min(1.6, G.shake + 1); G.say(TX('Belly landing', 'Atterraggio sul ventre'), 'warn', 3); } }      // wheels that will not come down: on her belly, gently, on a runway
        else if (agl < (this.gearK > .4 ? 1 : 1.6)) { if (b && soft) this.belly = true; this.die(this.lastHit && this.age - this.lastHit.t < 6 ? this.lastHit.by : null, 'schianto'); }
        return;
      }
      if (agl < 170) {                                    // walls, trusses, towers
        const e = T.span * .32;
        for (const o of [[0, 0, -T.len * .45], [e, 0, T.len * .1], [-e, 0, T.len * .1]]) { this.at(o, a1); const s = W.hitAt(a1.x, a1.y, a1.z, .5); if (s) { W.hurt(s, 90, this); this.struck = true; this.die(null, 'schianto'); return; } }
      }
    }

    /* the arresting hook comes down with the wheels, on the way back to the ship and not just after leaving her */
    hooks(dt) {
      if (this.ground) { if (this.arrest !== 'corsa' && this.arrest !== 'filo') this.hookSet = false; } else if (this.gearK < .1) this.hookSet = true; else if (!this.hookSet && this.player && !W.deck(this.pos.x, this.pos.z)) { const b = W.homeOf(this); if (this.tko <= 0 && Math.hypot(b.x - this.pos.x, b.z - this.pos.z) > 800) this.hookSet = true; }
      const down = this.player && this.hookSet && (this.ground || this.gearDn), k0 = this.hookK; this.hookK = U.clamp(k0 + (down ? dt : -dt) / .9, 0, 1); this.hookM.rotation.x = .03 + (this.T.hook[3] - .03) * this.hookK; if (k0 < 1 && this.hookK === 1 && !this.ground && W.carrier && W.carrier.alive && Math.hypot(W.carrier.x - this.pos.x, W.carrier.z - this.pos.z) < 9500) { G.say(TX('Hook down', 'Gancio giù'), 'info', 1.6); G.audio.notch(); }
    }
    tail(out) { const H = this.T.hook, a = H[3] * this.hookK; return this.at([0, H[0] - Math.sin(a) * H[2], H[1] + Math.cos(a) * H[2]], out); }
    /* did the tip of the hook pass over a wire in this step? From either end of the ship, at any speed: the pull is as hard as it takes to stop her on the deck */
    snag(dt) {
      const c = W.carrier; if (!this.player || !this.hookM || this.hookK < .5 || !c || !c.alive || Math.abs(this.f.x) > .75) return false; const way = this.f.z < 0 ? 1 : -1; this.tail(a3); const z1 = a3.z - c.z, z0 = z1 + way * (1 + this.speed * dt * 1.6), x = a3.x - c.x; if (x < -24 || x > 19) return false;
      const i = W.WIRES.findIndex(w => (z0 - w) * (z1 - w) <= 0); if (i < 0) return false; const room = way > 0 ? this.pos.z - c.z + 45 : 145 - (this.pos.z - c.z), d = U.clamp(room, 35, 85); this.aDec = Math.max(20, this.speed * this.speed / 2 / d); W.wire = { i, p: this }; this.arrest = 'filo'; this.back = .7; this.cable = i + 1; G.audio.wire(); G.shake = Math.min(1.6, G.shake + .8); if (navigator.vibrate) try { navigator.vibrate(90); } catch (e) { /* not allowed here */ } return true;
    }

    /* near the speed of sound the air shakes the airframe and turns to vapour round it; past it comes the bang */
    get mach() { return this.speed / (340.3 - .0041 * U.clamp(this.pos.y, 0, 11000)); }
    sonic(dt) {
      const M = this.mach, T = this.T; if (this.ss === undefined) this.ss = M > 1; this.crack = Math.max(0, (this.crack || 0) - dt / 1.1);
      if (!this.ss && M > 1) {
        this.ss = true; this.crack = 1;
        if (this.player) { if (G.viewNow !== 'passby') { G.shake = Math.min(1.6, G.shake + .9); G.audio.sonicOwn(); if (navigator.vibrate) try { navigator.vibrate(70); } catch (e) { /* not allowed here */ } } }      // the others' bang comes with their cone (07-audio)
      } else if (this.ss && M < .96) this.ss = false;
      if (this.player && M > .92 && M < 1) G.shake = Math.max(G.shake, .4 * U.smooth(.92, .99, M));
      /* the mist: round the fuselage and the wings close to Mach 1, thicker for a moment as she goes through; over the wings when they carry several times her weight. High up the air is too dry for it */
      const s = Math.max(U.smooth(.95, .985, M) * (1 - U.smooth(1.015, 1.07, M)), this.crack), n = this.gload, q = T.big ? [1.8, 3.4] : [4.5, 10], want = Math.sign(n) * U.smooth(q[0], q[1], n > 0 ? n : -1.8 * n) * (1 - U.smooth(7000, 13000, this.pos.y));
      this.wet = U.damp(this.wet || 0, want, Math.abs(want) > Math.abs(this.wet || 0) ? 7 : 3, dt); this.haze(s, this.wet, this.crack);
    }
    haze(s, g, swell) {
      const on = (s > .03 || Math.abs(g) > .03) && this.pos.distanceToSquared(G.camPos) < 4e6 || this.player && this.age < .4;      // a moment at the start, empty, so that the first hard turn does not wait for the graphics card to get it ready
      if (on && !this.vapM && G.fine()) { this.vapM = mist(); this.vapM.layers.mask = this.body.layers.mask; this.obj.add(this.vapM); }
      if (this.vapM) { const e = this.vapM; e.visible = on && G.fine() > 0; if (on) { e.map = mistMap(this.T, G.model(this.type, this.livery), Math.round((this.sweep || 0) * 5)); e.amt[0] = g; e.amt[1] = s; e.amt[2] = swell; e.t = this.age % 1000; } }
    }

    /* how much of her weight the wings carry, for the angle between the nose and the way she goes */
    carry(al) { const vs = this.speed / this.T.vStall / (1 + .12 * this.hv) * (1 + .35 * this.flapK); return U.clamp(vs * vs * (.34 + .66 * al / (this.T.nose || .2)), 0, 1.25); }

    /* on the wheels: engine against brakes and friction (little on the paving, a lot on grass and sand), nose-wheel steering, then the nose comes up, the wings
       take the weight a little at a time, and the wheels leave the ground only when they carry all of it */
    roll(dt) {
      const T = this.T, c = this.ctrl, h = W.ground(this.pos.x, this.pos.z), v = this.speed; this.hv = this.heft(); this.fall = 0; this.stalling = false; this.gload = this.gHi = this.gLo = 1; if (this.skid) { this.scrape(dt); return; } this.gearK = 1; this.gearDn = true; this.tn = this.way = 0; this.w.set(0, 0, 0);
      if (T.heli) { this.pos.y = h + T.gear; this.vel.set(0, 0, 0); this.speed = 0; const A = this.att; A.p = A.r = A.y = 0; this.q.setFromAxisAngle(Y, -A.h); this.basis(); if (c.coll > .03 && this.rpm > .9) { this.ground = false; this.flown = true; this.vel.y = 1.2; this.pos.y += .06; if (this.safe > 100) this.safe = 5; } return; }
      if (this.player && T.navy && (this.arrest || W.deck(this.pos.x, this.pos.z))) { this.deck(dt); return; }
      const nm = T.nose || .2, vs = v / T.vStall, auth = U.smooth(.6, .95, vs), want = c.pitch > .05 ? Math.min(1, c.pitch) * (T.rot || .14) * auth * U.clamp((nm - this.nose) / (nm * .3), .12, 1) : -.11;
      this.nr += (want - this.nr) * (1 - Math.exp(-3 * dt)); this.nose = U.clamp(this.nose + this.nr * dt, 0, nm); if ((!this.nose && this.nr < 0) || this.nose === nm) this.nr = 0; const L = this.carry(this.nose), paved = !!(W.skin(this.pos.x, this.pos.z) || W.deck(this.pos.x, this.pos.z));
      const th = (this.ab ? U.lerp(T.aMil, T.aAB, this.abk) : T.aMil * this.thr) * this.rpm * this.power * (1 - .15 * this.hv) * (T.gk || (T.big ? .95 : .37)), dr = (paved ? .08 : 1.6) * (1 - Math.min(1, L)) + 4.5e-5 * v * v + (this.thr < .06 && v > 0 ? paved ? 1 : 2.6 : 0) + this.brk * 5.5 * (1 - Math.min(1, L) * .8);
      this.speed = Math.max(0, v + (th - dr) * dt); if (this.speed < .25 && th < dr) this.speed = 0; this.lift = L;
      const steer = U.clamp(c.roll + c.yaw, -1, 1) * U.clamp(v / 10, 0, 1) * U.lerp(.6, .045, U.clamp(v / 75, 0, 1)), hd = this.heading + steer * dt; this.q.setFromAxisAngle(Y, -hd).multiply(dq.setFromAxisAngle(a1.set(1, 0, 0), this.nose)); this.basis();
      this.dir.set(Math.sin(hd), 0, -Math.cos(hd)); this.vel.copy(this.dir).multiplyScalar(this.speed); this.pos.addScaledVector(this.vel, dt); this.pos.y = W.ground(this.pos.x, this.pos.z) + T.gear; this.lean = U.damp(this.lean || 0, steer * v * .012, 4, dt);
      if (this.player) { G.shake = Math.max(G.shake, U.clamp(v / 85, 0, 1) * (paved ? .3 : .5) * (1 - Math.min(1, L) * .7)); }
      if (L >= 1) { this.ground = false; this.flown = true; if (this.player && this.tko <= 0) G.audio.notch(); this.tko = 16; this.off = 0; this.w.x = this.nr; if (this.safe > 100) this.safe = 5; this.pos.y += .01; return; }
      if (!W.baseAt(this.pos.x, this.pos.z) && this.speed > 25) this.die(null, 'schianto');
      if (this.speed > 18) { this.at([0, 0, -T.len * .45], a1); const s = W.hitAt(a1.x, a1.y, a1.z, .5); if (s) { this.struck = true; this.die(null, 'schianto'); } }
    }

    /* on the runway without wheels (skid 1), or with a leg that has given way (2: one wing down): she slides, throwing sparks, hardly steered, and stops by herself. Only then do they repair her, if it is home */
    scrape(dt) {
      const T = this.T, c = this.ctrl, v = this.speed, leg = this.skid > 1, s = this.dmg.sa || (this.id & 1 ? 1 : -1); this.w.set(0, 0, 0); this.nose = Math.max(0, this.nose - .3 * dt); this.speed = Math.max(0, v - (leg ? 4.2 : 5.4) * dt); if (this.speed < .4) this.speed = 0;
      const hd = this.heading + (U.clamp(c.roll + c.yaw, -1, 1) * .05 + (leg ? s * .05 : 0)) * U.clamp(v / 12, 0, 1) * dt; this.tip = U.damp(this.tip || 0, leg ? -s * .15 : 0, 2.5, dt); this.q.setFromAxisAngle(Y, -hd).multiply(dq.setFromAxisAngle(a1.set(0, 0, 1), this.tip)).multiply(dq.setFromAxisAngle(a1.set(1, 0, 0), this.nose)); this.basis();
      this.dir.set(Math.sin(hd), 0, -Math.cos(hd)); this.vel.copy(this.dir).multiplyScalar(this.speed); this.pos.addScaledVector(this.vel, dt); const h = W.ground(this.pos.x, this.pos.z); this.pos.y = h + T.gear * (leg ? .82 : .42); this.lift = 0;
      if (v > 4) { this.at(leg ? [s * T.span * .46, -T.gear * .3, T.len * .1] : [R(-.5, .5), -.3, R(-.1, .25) * T.len], a1); fx.sparks(a1.x, h + .4, a1.z, this.vel.x * .5 + R(-6, 6), R(2, 7), this.vel.z * .5 + R(-6, 6)); if (Math.random() < dt * 20) fx.puff(a1.x, h + .6, a1.z, this.vel.x * .2, 2, this.vel.z * .2, 1.4, 5, 1.2, 0x9a948a, 0xc2bdb4, { drag: 2 }); G.shake = Math.max(G.shake, .25 + .35 * U.clamp(v / 70, 0, 1)); }
      if (!W.baseAt(this.pos.x, this.pos.z) && this.speed > 25) { this.die(null, 'schianto'); return; } if (this.speed > 18) { this.at([0, 0, -T.len * .45], a1); const q = W.hitAt(a1.x, a1.y, a1.z, .5); if (q) { this.struck = true; this.die(null, 'schianto'); return; } }
      if (!this.speed && v > 0 && G.onLand) { this.tip = 0; G.onLand(this, W.baseAt(this.pos.x, this.pos.z)); }
    }

    /* on the carrier. arrest: 'corsa' rolling free after touching down, 'filo' the hook has a wire, 'traino' the deck crew takes her to the catapult, 'pronto' waiting for full
       throttle, 'via' the shot. Off the edge without a shot there is only the sea */
    deck(dt) {
      const T = this.T, K = W.cat(), on = W.deck(this.pos.x, this.pos.z), p = this.pos; this.lift = 0; if (!this.arrest) this.arrest = 'pronto';
      if (!on || !K) { this.arrest = null; this.ground = false; this.tko = 3; this.speed = Math.max(25, this.speed); this.dir.copy(this.f); return; }
      const hd0 = this.heading; let hd = hd0; this.nose = Math.max(0, this.nose - .3 * dt);
      if (this.arrest === 'filo') { hd = hd0 + U.wrap((this.f.z < 0 ? 0 : Math.PI) - hd0) * (1 - Math.exp(-4 * dt)); this.speed = Math.max(0, this.speed - this.aDec * dt); G.shake = Math.max(G.shake, .5 * Math.min(1, this.speed / 40)); if (!this.speed && this.back > 0) { this.back -= dt; const b = 4.5 * Math.max(0, this.back) * dt; p.x -= Math.sin(hd) * b; p.z += Math.cos(hd) * b; } else if (!this.speed) this.arrest = 'traino'; }      // the wire gives, stops her, and pulls her back a little
      else if (this.arrest === 'corsa') {
        this.hookSet = true; if (this.hookM) this.hookK = Math.min(1, this.hookK + 4 * dt); const v = this.speed, th = (this.ab ? U.lerp(T.aMil, T.aAB, this.abk) : T.aMil * this.thr) * this.rpm * this.power * .8, dr = 1 + 4.5e-5 * v * v + (this.thr < .06 ? 2.5 : 0) + this.brk * 5; this.speed = Math.max(0, v + (th - dr) * dt); hd += U.clamp(this.ctrl.roll + this.ctrl.yaw, -1, 1) * .05 * dt;
        if (this.snag(dt) || (this.speed < 2 && this.thr < .3)) { if (this.arrest === 'corsa') this.arrest = 'traino'; if (G.onLand) G.onLand(this, 'us'); }
      }
      else if (this.arrest === 'traino') { this.speed = 0; const dx = K.x - p.x, dz = K.z - p.z, d = Math.hypot(dx, dz), m = Math.min(d, 24 * dt); if (d > .05) { p.x += dx / d * m; p.z += dz / d * m; } hd = hd0 - U.clamp(U.wrap(hd0), -1.2 * dt, 1.2 * dt); if (d < .1 && Math.abs(U.wrap(hd0)) < .01 && G.inp.thr < .8) { this.arrest = 'pronto'; G.say(TX('On the catapult: full throttle to launch', 'Sulla catapulta: manetta al massimo per partire'), 'info', 4); } }
      else if (this.arrest === 'pronto') {               // three seconds of full afterburner (full throttle for those without one), then she goes
        this.speed = 0; hd = 0; this.catT = this.rpm > .97 && (T.ab ? this.ab : this.thr > .98) && !this.mayday ? (this.catT || 0) + dt : 0; if (this.catT >= 3) { this.catT = 0; this.arrest = 'via'; G.audio.cat(); if (this.player) G.audio.airborne(); if (navigator.vibrate) try { navigator.vibrate(60); } catch (e) { /* not allowed here */ } } }
      else { hd = 0; const v1 = T.vStall * 1.28; this.speed = Math.min(v1, this.speed + v1 * v1 / 216 * dt); G.shake = Math.max(G.shake, .55); }
      this.dir.set(Math.sin(hd), 0, -Math.cos(hd)); this.vel.copy(this.dir).multiplyScalar(this.speed); p.addScaledVector(this.vel, dt); p.y = Math.max(on + T.gear, p.y - 14 * dt); if (this.arrest === 'filo') p.x += (U.clamp(p.x, W.carrier.x - 17, W.carrier.x + 5) - p.x) * (1 - Math.exp(-4 * dt));
      if (this.arrest === 'via' && p.z < W.carrier.z - 158) { this.arrest = null; this.naval = true; this.ground = false; this.flown = true; this.tko = 8; if (this.safe > 100) this.safe = 5; this.nose = .12; this.dir.y = .1; this.dir.normalize(); this.vel.copy(this.dir).multiplyScalar(this.speed); p.y += .3; }
      this.q.setFromAxisAngle(Y, -hd).multiply(dq.setFromAxisAngle(a1.set(1, 0, 0), this.nose)); this.basis();
    }

    /* what a hit can break on the player's aircraft: seldom the engine, and only when the hit leaves less than half of the health: then it is an emergency; more often a control surface */
    /* how fast an aircraft in MAYDAY turns by itself: half the usual rate at first, three times after 25 seconds. Aircraft roll, helicopters spin */
    get whirl() { return this.doom ? Math.min(3, .5 + this.mdT * .1) : 1; }
    breakUp(d, how, by) {
      const T = this.T, f = d / T.hp, D = this.dmg, h = !!T.heli, gun = how === 'cannone' || how === 'contraerea';
      /* the more a control is hurt (before this hit), the likelier its part is torn off: 8 in 100 half gone, 20 gone, whatever the health */
      if (!h && !this.ground) for (const k of ['ai', 'ru']) if (D[k] && (k === 'ai' ? !D.wing : !D.fin && T.base !== 'b2' && T.base !== 's70') && Math.random() < (D[k] < 1 ? .08 : .2)) this.shed(k);
      if (!this.mayday && this.hp < T.hp * .5 && Math.random() < Math.min(.25, f * (gun ? .55 : 1))) { this.critical(by); return; }
      const l = ['el', 'ai', 'ru'].filter(k => D[k] < 1); if (!l.length || Math.random() > Math.min(.65, f * 3.6)) return; this.jam(U.pick(l));
    }
    /* the half wing or the fin with its rudder comes off, the control with it (see limp and fly for what is left of the flying) */
    shed(k) {
      const D = this.dmg, T = this.T; const side = Math.random() < .5 ? -1 : 1; D[k] = 1; if (k === 'ai') D.wing = D.sa = D.sa || side; else { D.sr = D.sr || side; D.fin = 1; } this.strip(); G.scrapOf(this, k === 'ai' ? D.wing : 0); G.shake = Math.min(1.6, G.shake + 1.1); G.audio.wire(); G.audio.broken(this);
      if (this.player) G.say(k === 'ai' ? D.wing > 0 ? TX('Right wing torn off', 'Ala destra staccata') : TX('Left wing torn off', 'Ala sinistra staccata') : TX('Rudder torn off', 'Timone staccato'), 'heavy', 4);
    }
    /* what hung under the lost half wing goes with it */
    strip() {
      const s = this.dmg.wing, T = this.T, x = T.swing ? 2 : T.span / 2 * .46; if (!s || T.bay) return;
      this.hung.forEach((e, i) => {
        if (!e || e.whole) return; const all = MOUNT[T.base][this.wpn[i].k], on = [...Array(e.cap).keys()].filter(j => all[j][0] * s < x); if (on.length === e.cap) return; const w = this.wpn[i], g = new THREE.BufferGeometry(), o = e.geometry;
        for (const k of ['position', 'normal', 'color']) { const a = o.attributes[k], z = a.itemSize * e.per, A = new a.array.constructor(z * on.length); on.forEach((j, q) => A.set(a.array.subarray(j * z, j * z + z), q * z)); g.setAttribute(k, new THREE.BufferAttribute(A, a.itemSize, a.normalized)); }
        g.boundingSphere = o.boundingSphere; e.whole = o; e.cap0 = e.cap; w.n = w.W.kind === 'rocket' ? Math.floor(w.n * on.length / e.cap) : on.filter(j => j < w.n).length; e.geometry = g; e.cap = on.length;
      });
    }
    critical(by) { this.mayday = true; if (by && !this.downed) G.onMayday(this, by); this.mdT = 0; this.ab = false; G.auto = null; if (this.ground) G.say('ENGINE', 'danger', 6);      // in the air no banner: the alarm and the red lights of the cockpit say it. What breaks is drawn in 08b-avarie
      G.shake = Math.min(1.6, G.shake + .9); G.audio.radio(); G.audio.broken(this); G.FAIL.strike(this); }
    jam(k) {
      const D = this.dmg, h = !!this.T.heli, s = Math.random() < .5 ? -1 : 1, more = D[k] > 0; D[k] = Math.min(1, D[k] + .5); if (k === 'ai' && !more) D.sa = s; if (k === 'ru' && !more) D.sr = s;
      const n = h ? { el: TX('Pitch control', 'Comando di beccheggio'), ai: TX('Roll control', 'Comando di rollio'), ru: this.T.heli.coax ? TX('Rudders', 'Timoni') : TX('Tail rotor', 'Rotore di coda') }[k] : { el: TX('Elevator', 'Elevatore'), ai: TX('Ailerons', 'Alettoni'), ru: TX('Rudder', 'Timone') }[k], m = k === 'ai' && !h ? 'i' : 'o'; G.say(n + (more ? TX(' almost useless', ' quasi fuori uso') : TX(' damaged', ' danneggiat' + m)), more ? 'heavy' : 'medium', 3.4); if (!G.audio.broken(this)) G.audio.deny();
    }
    /* the controls as they arrive at the surfaces: less travel, and a pull to one side to be held against */
    limp() { const D = this.dmg, c = this.ctrl, air = this.ground ? 0 : 1; if (D.el) c.pitch *= 1 - .6 * D.el; if (D.ai) c.roll = U.clamp(c.roll * (1 - .6 * D.ai) + D.sa * .07 * D.ai * air, -1, 1); if (D.ru) c.yaw = U.clamp(c.yaw * (1 - .7 * D.ru) + D.sr * .22 * D.ru * air, -1, 1);
      /* half a wing gone: she rolls to that side by herself, and it takes nearly the whole stick the other way to hold her level. No fin: the nose wanders from side to side and drags the wings along, and the rudder pedals do nothing */
      if (D.wing && air) { c.roll = U.clamp(c.roll * 1.25 + D.wing * .42 * U.clamp(this.speed / this.T.vCorner, .6, 1.1), -1, 1); c.yaw = U.clamp(c.yaw + D.wing * .12, -1, 1); }
      if (D.fin && air) { const s = Math.sin(this.age * 1.9 + this.id), k = U.noise(this.age * .45, this.id) * 2 - 1; c.yaw = U.clamp(s * .55 + k * .6, -1, 1); c.roll = U.clamp(c.roll + (s * .18 + k * .2), -1, 1); }
      this.faults(); if (this.doom && air) if (this.T.heli) c.yaw = this.mdRoll; else { c.roll = this.mdRoll; c.pitch = c.yaw = c.brake = 0; } }      // a helicopter spins round its mast in the same way (hover, loose). Out of control: full roll to one side, faster and faster (tr in fly: half the usual rate at first, three times after 25 seconds), until she hits or the pilot ejects

    /* guns, bombs, tail turret, flares */
    arms(dt) {
      const T = this.T, gn = T.gun; this.firing = false;
      if (gn && this.trigger && this.ammo > 0 && !this.ground && (this.wi >= 0 || this.gunKey)) {
        this.firing = true; this.gAcc += dt * gn.rps / gn.per;
        while (this.gAcc >= 1 && this.ammo > 0) {
          this.gAcc--; this.ammo = Math.max(0, this.ammo - gn.per); if (gn.two) gn.off[0] *= -1; this.at(gn.off, a1); const s = gn.spread * (this.spreadK || 1);
          a2.copy(this.aimDir || this.f).addScaledVector(this.r, R(-s, s)).addScaledVector(this.u, R(-s, s)).normalize().multiplyScalar(gn.v).add(this.vel);
          G.bullet(a1.x + a2.x * this.gAcc * .008, a1.y + a2.y * this.gAcc * .008, a1.z + a2.z * this.gAcc * .008, a2.x, a2.y, a2.z, gn.life || 1.35, this, gn.dmg, gn.col, gn.ex);
          if (gn.pair) { a1.addScaledVector(this.r, -2 * gn.off[0]); G.bullet(a1.x + a2.x * this.gAcc * .008, a1.y + a2.y * this.gAcc * .008, a1.z + a2.z * this.gAcc * .008, a2.x, a2.y, a2.z, 1.35, this, gn.dmg, gn.col); }
        }
        this.at(gn.off, a1); fx.spot(a1.x + this.vel.x * dt, a1.y + this.vel.y * dt, a1.z + this.vel.z * dt, R(2.6, 4.4) * (T.heli ? .42 : gn.pair ? .6 : 1), gn.col, R(.5, 1), G.SENSE.flash); if (gn.pair) { a1.addScaledVector(this.r, -2 * gn.off[0]); fx.spot(a1.x + this.vel.x * dt, a1.y + this.vel.y * dt, a1.z + this.vel.z * dt, R(1.6, 2.6), gn.col, R(.5, 1), G.SENSE.flash); } if (this.ammo <= 0 && this.player) G.say(TX('Out of ammo: land at base to rearm', 'Munizioni finite: atterra alla base per rifornirti'), 'warn');
      } else this.gAcc = 0;
      /* tail gunner works alone */
      this.turretOn = false;
      if (T.turret && this.age > 2) {
        const e = this.tTgt; if (!e || !e.alive || e.mayday || this.tCd < 0) { this.tCd = .5; let b = T.turret.rng, t = null; for (const p of G.planes) if (p.alive && !p.mayday && p.side === this.foe) { const d = p.pos.distanceTo(this.pos); if (d < b) { a1.copy(p.pos).sub(this.pos).divideScalar(d); if (a1.dot(this.f) < -.35) { b = d; t = p; } } } this.tTgt = t; } this.tCd = (this.tCd || 0) - dt;
        if (this.tTgt && this.tTgt.alive) {
          this.at(T.turret.off, a1); const p = this.tTgt, d = a1.distanceTo(p.pos), tt = d / 880; a2.copy(p.vel).sub(this.vel).multiplyScalar(tt).add(p.pos).sub(a1).normalize();
          if (d < T.turret.rng && a2.dot(this.f) < -.3 && (this.age * .7 + this.id) % 1 < .55) { this.turretOn = true; this.tAcc += dt * 26; while (this.tAcc >= 1) { this.tAcc--; const s = p.player ? .02 : .016; a3.set(a2.x + R(-s, s), a2.y + R(-s, s), a2.z + R(-s, s)).multiplyScalar(880).add(this.vel); G.bullet(a1.x, a1.y, a1.z, a3.x, a3.y, a3.z, 1.3, this, T.turret.dps / 9, this.west ? 0xffa04a : 0x7dff8a); } }
        }
      }
      /* bombs fall while the button is held; a short press still drops a pair. The gunship's shells leave one at a time, when the piece is loaded again */
      const wp = this.weapon; for (const w of this.wpn) if (w.cd > 0) w.cd -= dt; if (this.misCd > 0) this.misCd -= dt;
      if (wp && wp.W.kind === 'shell') { this.dAcc = .99; if ((this.dropping || this.dropMin > 0) && wp.n > 0 && !(wp.cd > 0) && !this.ground && this.aimPt) { wp.n--; wp.cd = 1 / wp.W.rate; this.dropMin = 0; G.fireShell(this, wp.k, this.aimPt); if (wp.n === 0 && this.player && G.mode !== 'libero') G.say(wp.W.short + TX(': out of rounds, land at base to rearm', ': colpi finiti, atterra alla base per rifornirti'), 'warn'); } }
      else if (wp && wp.W.kind === 'rocket' && (this.dropping || this.dropMin > 0) && wp.n > 0 && !this.ground) { this.dAcc += dt * wp.W.rate; while (this.dAcc >= 1 && wp.n > 0) { this.dAcc--; wp.n--; if (this.dropMin > 0) this.dropMin--; G.fireRocket(this, wp); if (wp.n === 0 && this.player && G.mode !== 'libero') G.say(TX('Out of rockets: land at base to rearm', 'Razzi finiti: atterra alla base per rifornirti'), 'warn'); } }
      else if (wp && (wp.W.kind === 'bomb') && (this.dropping || this.dropMin > 0) && wp.n > 0 && !this.ground && (!T.bay || this.bay > .95)) { this.dAcc += dt * wp.W.rate; while (this.dAcc >= 1 && wp.n > 0) { this.dAcc--; wp.n--; if (this.dropMin > 0) this.dropMin--; G.dropBomb(this, wp.k); } } else this.dAcc = .99;
      /* jettison: every bomb on board leaves, one after the other */
      if (this.jett && !this.ground && (!T.bay || this.bay > .95)) { this.jAcc += dt * 12; while (this.jAcc >= 1 && this.jett) { this.jAcc--; const w = this.wpn.find(o => o.n > 0 && isBomb(o.W)); if (w) { w.n--; G.dropBomb(this, w.k); } if (!this.bombLoad) { this.jett = false; this.dropMin = 0; if (this.weapon && this.weapon.n <= 0) { this.nextFull(); if (this.weapon && this.weapon.W.kind === 'nuke') this.wi = -1; } } } }
      if (this.flCd > 0) this.flCd -= dt; if (this.cmCd > 0) this.cmCd -= dt;
    }
    /* bombs still on board: free-fall and guided (laser, television, GPS), never the NUKE nor the missiles */
    get bombLoad() { let n = 0; for (const w of this.wpn) if (isBomb(w.W)) n += w.n; return n; }
    jettison() { if (!this.alive || this.ground || this.jett || !this.bombLoad) return false; this.jett = true; this.jAcc = 1; return true; }
    /* a missile leaves no sooner than a second and a half after the one before; bombs and rockets are not held back */
    /* which radar is working: an SR-71 has both, the one for the ground and the one for the air, and uses one at a time (airR, G.toggleBore) */
    get gscope() { return !!this.T.gscope && !(this.T.scope && this.airR); }
    get scope() { return !!this.T.scope && !this.gscope; }
    /* rpow: the set is switched on. radar: it is transmitting, which with IRST it never does (11a-radar): whoever looks for our radar, theirs or online, looks here. bore: one of the modes, by its old name */
    get radar() { return this.rpow && this.rmode !== 'irst' && !(this.dmg && this.dmg.elec); } set radar(v) { this.rpow = !!v; }
    get irst() { return this.rpow && this.rmode === 'irst' && !this.gscope && !(this.dmg && this.dmg.elec); }
    get bore() { return this.rmode === 'bore'; } set bore(v) { if (v) this.rmode = 'bore'; else if (this.rmode === 'bore') this.rmode = 'rws'; }
    launch() {
      const W0 = this.wi >= 0 && this.weapon && this.weapon.W, mis = !!W0 && (W0.kind === 'ir' || W0.kind === 'radar' || (W0.kind === 'agm' && !W0.tv)); if (mis && this.misCd > 0 && this.weapon.n > 0) return false;
      const ok = this.release(); if (ok && mis) this.misCd = 1.5; return ok;
    }
    release() {                                           // missile or special store; true if something left the rails
      const w = this.weapon; if (this.wi < 0) { if (this.player) { G.audio.deny(); G.say(TX('Weapons off: press WEAP to arm', 'Armi off: premi WEAP per riattivarle'), 'warn', 1.8); } return false; } if (!w || this.ground) return false;
      if (w.W.kind === 'bomb' || w.W.kind === 'rocket') { this.dropMin = Math.max(this.dropMin || 0, 2); return w.n > 0; }
      if (w.n <= 0) { if (this.player) G.audio.deny(); return false; }
      if (w.W.kind === 'shell') { if (!this.aimPt) { if (this.player) { G.audio.deny(); G.say(TX('No shot: the guns only fire to the left', 'Fuori tiro: i cannoni sparano solo a sinistra'), 'warn', 2); } return false; } this.dropMin = 1; return true; }
      if (w.W.kind === 'nuke') { if (T0(this) && this.bay < .95) { if (this.player) G.say(TX('Bay doors opening', 'Stiva in apertura'), 'info', 1.2); return false; } w.n--; G.dropBomb(this, 'nuke'); return true; }
      if (T0(this) && (w.W.tv || w.W.cam) && this.bay < .95) { if (this.player) G.say(TX('Bay doors opening', 'Stiva in apertura'), 'info', 1.2); return false; } if (w.W.gps && this.player && !(this.gps && G.inZone(this, this.gps.pos))) { G.audio.deny(); G.openMap(true); return false; }      // nowhere to go from here: the map says it by itself
      const s = this.seek; if (w.W.kind === 'radar' && this.player) {      // a Sparrow leaves whenever it is told to, and flies to whatever the radar holds, now or later
        w.n--; G.fireMissile(this, w.k, s.state === 3 ? s.target : null);
      } else if (w.W.kind === 'ir' && this.player) {     // a heat seeker leaves at once; with nothing in its eye it goes straight on and is wasted
        const t = s.state === 3 ? s.target : null; w.n--; G.fireMissile(this, w.k, t);
      } else if (w.W.cam) { w.n--; G.fireMissile(this, w.k, this.lz && this.lz.alive ? this.lz : null);      // the LGM needs no lock: the turret steers it
      } else if (w.W.tv && !w.W.laser && !w.W.gps && this.player && !this.tvp) {      // a television bomb with no point chosen goes straight on, as it was inclined
        w.n--; G.fireMissile(this, w.k, null);
      } else if (w.W.gps && this.player) { w.n--; G.fireMissile(this, w.k, this.gps);
      } else if (s.state !== 3 || !s.target) { if (this.player) { G.audio.deny(); G.say(s.why || TX('The missile senses nothing', 'Il missile non sente nulla'), 'warn', 1.8); } return false; }
      else { w.n--; G.fireMissile(this, w.k, s.target); } if (w.n <= 0 && this.player && !G.tvWp(this)) this.nextFull(); return true;
    }
    /* the rack is empty: on to the next one with something in it, or the gun. After the last television bomb, only once it has come down */
    nextFull() { const i = this.wpn.findIndex(z => z.n > 0); if (i >= 0) this.wi = i; else if (this.T.gun) this.cannon = true; this.resetSeek(); }
    resetSeek() { this.seek.decoy = this.seek.from = null; this.seek.state = 0; this.seek.t = 0; this.seek.target = null; this.seek.why = ''; }
    /* the selector: gun, then each store in turn, and the last stop is always OFF */
    nextWeapon() { const n = Math.max(1, this.wpn.length); if (this.cannon) { this.cannon = false; this.wi = 0; } else if (this.wi < 0) { this.wi = 0; this.cannon = !!this.T.gun && this.wpn.length > 0; } else this.wi = this.wi + 1 >= n ? -1 : this.wi + 1; this.dropMin = 0; this.resetSeek(); }
    flare() {
      if (this.flCd > 0 || this.flares <= 0 || this.ground) return false; this.flares--; this.flCd = .45;
      for (const s of [-1, 1]) { const v = this.vel.clone().multiplyScalar(.72).addScaledVector(this.r, s * R(14, 24)).addScaledVector(this.u, -R(12, 20)); G.flares.push({ pos: this.at([s * .6, -.6, this.T.len * .35], new V3()), vel: v, t: 0, life: G.BURN, alive: true }); }
      /* a heat seeker still on the rail that holds this aircraft: the same chances (G.decoy) to lose its LOCK to the flare. While that one burns, inside the ring, it cannot take the aircraft again (seeker) */
      for (const q of G.planes) { const s = q.seek; if (q !== this && !q.mirror && q.alive && s.kind === 'ir' && s.state === 3 && s.target === this && Math.random() < G.decoy(q.weapon && q.weapon.W, q.pos, this)) { s.decoy = s.target = G.flares[G.flares.length - 1]; s.from = this; s.t = 0; s.state = 2; } }
      if (G.net.on) G.net.flared(this); for (const m of G.missiles) if (m.target === this && !m.ghost && m.W.kind === 'ir' && m.pos.distanceTo(this.pos) < 2600) {      // heat only: a radar does not see them; three chances in ten for each pair of flares, four and a half for an all-aspect head in front of the aircraft
        if (Math.random() < G.decoy(m.W, m.pos, this)) { m.target = G.flares[G.flares.length - 1]; m.fooled = true; } }
      if (this.player) G.audio.flare(); return true;
    }
    /* a cloud of chaff: six times in ten (G.BREAK, 09-weapons) every radar that holds this aircraft lets go of it, and for as long as the cloud lasts (G.CHAFF) none can take it again; radar missiles on their way go for the cloud. No use against heat seekers */
    chaff() { if (this.chaffs <= 0 || this.ground) return false; this.chaffs--; G.dropChaff(this, G.cloudUp(this) ? this.cloud.works : undefined); if (G.net.on) G.net.chaffed(this); return true; }
    /* the CM key, and the computer's pilots: a pair of flares and a chaff, always together in the same instant. Chaff thrown while the last cloud is still up keeps its luck: no new roll of the dice. The player can press again only after CM seconds */
    cm() { if (this.flCd > 0 || this.cmCd > 0) return false; const f = this.flare(), c = this.chaff(); if (this.player && (f || c)) this.cmCd = CM; if (c && !f) { this.flCd = .45; if (this.player) G.audio.flare(); } return f || c; }

    /* what the missile heads can see */
    seeker(dt) {
      const s = this.seek, wp = this.weapon, K = wp && wp.W; s.kind = K && (K.kind === 'ir' || K.kind === 'radar' || K.kind === 'agm') ? K.kind : null; if (!s.kind || (wp.n <= 0 && !(this.player && s.kind === 'ir')) || this.ground) { this.resetSeek(); return; }      // the player's heat seeker looks and takes its LOCK with the rails empty too
      if (s.kind === 'radar' && this.player) {            // the player's Sparrows see through the aircraft's own radar: what LOCK or BORE holds, out to its full range
        const L = this.irst && !K.active ? null : this.lock; s.target = L; s.t = L ? Math.min(1, this.lockT / G.ACQ) * K.lock : 0; s.state = !L ? 0 : this.lockT >= G.ACQ ? 3 : 2; return;
      }
      if (s.kind === 'agm') {                             // laser spot on whatever the crew is looking at
        if (K.cam) { s.target = this.lz && this.lz.alive ? this.lz : G.gndLock(this); s.why = ''; s.state = s.target ? 3 : 0; return; }      // no lock, no tone: the missile leaves all the same
        if (K.gps || K.laser) {                          // coordinates that can be reached from here; or a spot of laser light the bomb can see
          const z = K.gps ? this.gps : this.lz && this.lz.alive ? this.lz : G.glint(this.side, this.pos, this.f, K.cone * 2.2, this, K.max); let go = false; if (!z) s.why = K.gps ? TX('No coordinates: press GPS/INS', 'Nessuna coordinata: premi GPS/INS') : TX('No laser: aim the camera and press LASER', 'Nessun laser: punta la camera e premi LASER');
          else if (K.gps) { go = G.inZone(this, z.pos); s.why = ''; } else { a1.copy(z.pos).sub(this.pos); const d = a1.length(); go = d > K.min && d < K.max && a1.dot(this.f) / d > Math.cos(this.lz ? .8 : K.cone * 2.2); s.why = d > K.max ? TX('Target too far', 'Bersaglio lontano') : TX('Target off boresight', 'Bersaglio fuori asse'); }
          if (s.target !== z) { s.target = z; s.t = 0; } if (go) { s.t += dt; s.state = s.t >= K.lock ? 3 : 2; } else { s.t = 0; s.state = z ? 1 : 0; } return;
        }
        const t = K.tv ? this.tvp || null : this.gt && this.gt.alive ? G.markOf(this.gt) : null; let ok = false; s.why = K.tv ? TX('No point picked: going to camera center', 'Nessun punto scelto: va al centro della camera') : TX('No ground target ahead', 'Nessun bersaglio a terra davanti'); if (t) { a1.copy(t.pos).sub(this.pos); const d = a1.length(); ok = d > K.min && d < K.max && a1.dot(this.f) / d > Math.cos(K.cone * 1.5) && W.los(this.pos, t.pos); if (!ok) s.why = d > K.max ? TX('Target too far', 'Bersaglio lontano') : TX('Target masked or off boresight', 'Bersaglio coperto o fuori asse'); }
        if (!ok) { s.state = t ? 1 : 0; s.t = Math.max(0, s.t - dt * 3); s.target = t; } else { if (s.target !== t) { s.target = t; s.t = 0; } s.t += dt; s.state = s.t >= K.lock ? 3 : 2; } return;
      }
      let best = null, bs = 1e9, hear = null, why = '';
      /* a flare as the head sees it: is it inside the ring, far enough, near enough */
      const glow = e => { if (!e.alive || e.t > e.life) return -1; const d = e.pos.distanceTo(this.pos), o = this.player ? G.offRing(this, e) : Math.acos(U.clamp(a1.copy(e.pos).sub(this.pos).dot(this.f) / d, -1, 1)); return o < (this.player ? G.ircNow() : K.gimbal) && d < (this.player ? G.IRMAX : K.max * 1.5) && d > K.min * .8 ? o + d * 1e-5 : -1; };
      if (s.decoy && (s.kind !== 'ir' || glow(s.decoy) < 0)) s.decoy = s.from = null;
      /* behind a hill or a building there is no heat to be seen, and no LOCK, nor can one be kept: looked at again ten times a second */
      const bare = e => { const m = s.bare || (s.bare = new WeakMap()), now = this.age; let c = m.get(e); if (!c || now - c.t > .1 || now < c.t) m.set(e, c = { t: now, ok: W.sight(this.pos, e.pos) }); return c.ok; };
      for (const e of G.planes) {
        if (s.decoy && e === s.from) continue;
        const ally = e.side !== this.foe; if (!e.alive || (ally && (!this.player || e === this || e.ground))) continue; a1.copy(e.pos).sub(this.pos); const d = a1.length(); if (d > Math.max(K.max * 1.5, this.player ? G.IRMAX * 1.12 : 5600)) continue; a1.divideScalar(d);
        const mine = s.kind === 'ir' && this.player, off = mine ? G.offRing(this, e) : Math.acos(U.clamp(a1.dot(this.f), -1, 1)), held = s.state === 3 && s.target === e, cone = mine ? G.ircNow() : held ? K.gimbal : K.cone; if (off > cone * (held || mine ? 1 : 1.25)) continue;      // the player's heat seeker sees what is inside its ring and nothing else: out of the ring, no lock
        const asp = Math.acos(U.clamp(e.f.dot(a1), -1, 1)); let max = K.max, ok = true, no = '';
        if (s.kind === 'ir' && this.player) { max = Math.min(G.IRMAX, K.run || 1e9); if (!K.all && asp > Math.PI / 2) { ok = false; no = TX('Get behind the target', 'Mettiti dietro al bersaglio'); } }      // the player's: 5 nm, anywhere in the rear half; AIM-9X and R-73 from every side
        else if (s.kind === 'ir') { max *= (e.ab ? 1.25 : .45 + e.rpm * .3 + e.thr * .25) * U.lerp(1, .5, U.clamp(asp / Math.PI, 0, 1)); if (asp > K.aspect) { ok = false; no = K === G.WPN.k13 ? TX('K-13: get on the enemy’s tail', 'K-13: mettiti in coda al nemico') : TX('Get behind the target', 'Mettiti dietro al bersaglio'); } }
        if (s.kind !== 'ir' || !this.player) max = Math.min(max, K.life * (K.mean * (this.speed * .75 + K.spd) - e.vel.dot(a1)));      // and never where the missile would run out before getting there
        if (d > max) { ok = false; no = no || TX('Target too far', 'Bersaglio lontano'); } if (d < K.min * .8) { ok = false; no = TX('Too close', 'Troppo vicino'); } if (s.kind === 'radar' && (G.chaffed(e) || G.inClutter(e) || G.low(this) || G.meteo.radar(this.pos, e.pos, this.id))) ok = false; if (off > cone) ok = false;
        if (ok && s.kind === 'ir' && !bare(e)) { why = why || TX('Target masked', 'Bersaglio coperto'); continue; }
        const sc = off + d * 1e-5 - (e === this.target ? (this.player && G.tgtLock ? (s.kind === 'ir' ? .32 : .8) : .12) : 0) - (held ? .3 : 0) + (ally && !(e === this.target && G.tgtLock) ? .12 : 0);       /* enemies before friends; a target picked with Select comes first */
        if (ok) { if (sc < bs) { bs = sc; best = e; } } else if (!hear) { hear = e; why = no; }
      }
      /* a burning flare inside the ring is a source of heat like any other: the head cannot tell */
      if (s.kind === 'ir') for (const e of G.flares) { if (!this.player && e !== s.decoy) continue; const o = glow(e), sc = o - (e === s.decoy || s.state === 3 && s.target === e ? .3 : 0); if (o >= 0 && sc < bs && bare(e)) { bs = sc; best = e; } }
      if (best && s.kind !== 'ir' && !W.los(this.pos, best.pos)) { hear = hear || best; best = null; why = TX('Target masked', 'Bersaglio coperto'); }
      if (best) { if (best !== s.target) { s.target = best; s.t = 0; } s.t += dt; s.state = s.t >= K.lock * (this.lockK || 1) ? 3 : 2; s.why = TX('One moment', 'Ancora un attimo'); }
      else { s.t = Math.max(0, s.t - dt * 3); if (s.t <= 0 || hear !== s.target) { s.target = hear; s.t = 0; } s.state = hear ? 1 : 0; s.why = why || (s.kind === 'ir' ? TX('No heat source', 'Nessuna fonte di calore') : TX('No radar contact', 'Nessun contatto radar')); }
    }

    hurt(d, by, how) {
      if (!this.alive || this.safe > 0 || (G.net.on && G.net.hurt(this, d, by, how))) return; const man = by && (by.player || by.human); if (this.player) d *= man ? Math.max(.6, G.level.dmgIn) : G.level.dmgIn; else if (man) d *= G.level.dmgOut; else d *= this.T.big ? .85 : .55; const vip = this.type === G.vip(); if (vip && !this.player && !man) d *= G.level.b52[G.side] * (this.T.broad ? .42 : 1);      // slow, and a long time over the target
     
      this.hp -= d; if (by) this.lastHit = { by, t: this.age, how }; if (this.player && this.hp > 0) this.breakUp(d, how, by); if (vip && this.flown && by && (by.side !== this.side || man)) G.warHit('b52'); if (this.player) G.onPlayerHit(d); if (this.hp <= 0) this.die(by, how, !!by && !this.player && !this.T.big && !this.T.heli && !this.ground && this.agl > 250 && Math.random() < .35);
    }
    /* crit: not blown apart but finished all the same: engine dead, ailerons gone. She rolls away trailing smoke, and it counts as a kill */
    die(by, how, crit) {
      if (!this.alive) return; if (G.net.on) G.net.died(this, by, how, crit); const out = how === 'eject', cold = out && this.hp > this.T.hp * .3; this.alive = false; this.hp = 0; this.trigger = this.firing = this.turretOn = false; const p = this.pos, T = this.T;
      for (const t of this.trails) t.t.end(); if (this.soot) for (const t of this.soot) t.end(); this.shade.visible = this.rim.visible = false; for (const e of this.fl) e.visible = false; if (this.vapM) this.vapM.visible = false; if (out) { this.left = true; for (const e of this.cabin) e.visible = false; }      // out on the seats, through the canopy
      if (out && this.ground) { this.wreck = { idle: true, o: this.obj, pos: p.clone(), vel: this.vel.clone(), smoke: { end() { /* nothing burning */ } }, done: false, plane: this, len: T.len }; G.wrecks.push(this.wreck); }
      else if (how === 'schianto' || this.ground || this.agl < 12) { G.scene.remove(this.obj); G.crash(p.x, p.z, this, p.y); G.shatter(this, true); }
      else {
        const whole = out || crit; this.crit = !!crit; if (!out) fx.boom(p.x, p.y, p.z, crit ? .3 : how === 'esploso' || how === 'scontro' ? (T.big ? 2.4 : 1.6) : .75, 'mis'); for (let i = 0; i < (whole ? 0 : T.big ? 9 : 5); i++) fx.puff(p.x + R(-3, 3), p.y + R(-2, 2), p.z + R(-3, 3), this.vel.x * .5 + R(-26, 26), this.vel.y * .5 + R(-8, 26), this.vel.z * .5 + R(-26, 26), R(.7, 1.6), .5, R(1.6, 3), 0x2c2a28, 0x1c1b1a, { grav: 16, drag: .25 });
        if (!whole) { G.scene.remove(this.obj); G.shatter(this, false); }      // the explosion breaks her up
        else {
          if (!cold) G.burn(this.obj, G.SENSE.wreck); this.obj.visible = true; this.body.visible = true;
          for (const e of [this.disc, this.holdM]) if (e) e.visible = false; const w = { o: this.obj, pos: p.clone(), vel: this.vel.clone().multiplyScalar(.88), crit, w: crit ? new V3(-.05, 0, R(.9, 1.7) * (Math.random() < .5 ? -1 : 1)) : cold ? new V3(R(-.09, -.03), 0, R(.1, .26) * (Math.random() < .5 ? -1 : 1)) : T.heli ? new V3(R(-.2, .2), R(3.4, 5.2), R(-.3, .3)) : T.big ? new V3(R(-.12, .02), R(-.12, .12), R(.25, .6) * (Math.random() < .5 ? -1 : 1)) : new V3(R(-.7, .1), R(-.4, .4), R(1.4, 3.6) * (Math.random() < .5 ? -1 : 1)), t: 0, big: T.big, plane: this, len: T.len, cold, fuse: crit ? R(2, 4.5) : 0, hulk: out, alive: out };      // hulk: still whole with nobody in her, and what was chasing her goes on (stepMissiles)
          w.smoke = fx.trail({ w0: T.big ? 5 : 2.6, w1: T.big ? 26 : 15, life: 11, col: 0x1d1a18, a: .82, gap: .16 }); G.wrecks.push(w); this.wreck = w;
        }
        if (!this.player && !T.heli && how !== 'atomica' && how !== 'esploso' && how !== 'scontro' && Math.random() < .75) G.bail(this);
      }
      if (G.onKill) G.onKill(this, by, how);
    }
    dispose() { G.scene.remove(this.obj); for (const t of this.trails) t.t.end(); if (this.soot) for (const t of this.soot) t.end(); }

    /* the canopy: up while she stands with the engine off, down as soon as it is started, in LID seconds; closed, the cabin is sealed (07-audio) */
    hood(dt) {
      const up = this.ground && !this.eng && this.speed < .5, o = this.lid; if (!this.lids.length) { this.lid = 0; return; } if (o === undefined) { this.lid = up ? 1 : 0; } else if (up ? o < 1 : o > 0) { this.lid = U.clamp(o + (up ? dt : -dt) / LID, 0, 1); if (this.player) { if (o === 1 || o === 0) G.audio.servo(LID - .2); if (this.lid === 0 || this.lid === 1) G.audio.notch(); } } else return;
      for (const e of this.lids) G.lidPose(e, e.L, this.lid);
    }
    /* visuals that follow the state */
    look(dt) {
      const T = this.T, p = this.pos, gap = p.distanceToSquared(G.camPos), far = gap > 1.4e6, speck = gap > 9e6; this.hood(dt);      // speck: over 3 km away only the airframe is drawn
       for (const e of this.cabin) e.visible = !far && !this.left && (e !== this.crewM || G.fine() > 1); this.wheels(dt); this.sync();
      { const k = this.gearK; this.gearM.visible = k > .04 && !speck; if (this.gearM.visible) { this.gearM.scale.y = .1 + .9 * k; this.gearM.position.y = (1 - k) * T.gear * -.12; } }
      if (this.rotor) {
        const H = T.heli, k = this.rpm; this.spin += dt * k * H.main[4]; this.rotor.rotation.y = this.spin; if (this.tailR) this.tailR.rotation.x = this.spin * 4.7; this.disc.visible = k > .45; this.rotor.visible = !far || k < .5; if (this.rotor2) { this.rotor2.rotation.y = -this.spin; this.rotor2.visible = this.rotor.visible; }
        const g = this.agl; if (k > .6 && g < 19 && !far && (this.wash = (this.wash || 0) - dt) < 0) { this.wash = .22; const wet = W.isWater(p.x, p.z); fx.ring(p.x, p.y - g + .7, p.z, 4, 21, .95, wet ? 0xeaf4f6 : 0xe2d6b8, .34 * (1 - g / 21), .42); }
        if (k > .6 && g < 14 && !far && Math.random() < dt * 16) { const an = R(0, 6.28), r = R(7, 11), wet = W.isWater(p.x, p.z), y = p.y - g + .8, px = p.x + Math.cos(an) * r, pz = p.z + Math.sin(an) * r; if ((px - G.camPos.x) ** 2 + (pz - G.camPos.z) ** 2 > 260) fx.puff(p.x + Math.cos(an) * r, y, p.z + Math.sin(an) * r, Math.cos(an) * R(9, 16), R(1, 4), Math.sin(an) * R(9, 16), .35, R(1, 1.9), R(.5, .9), wet ? 0xdfe9ec : 0xb9a988, wet ? 0xeef4f5 : 0xcdc2aa, { drag: 1.6 }); }
      }
      if (this.doors) { for (const d of this.doors) d.rotation.z = -d.s * 1.75 * this.bay; this.holdM.visible = this.bay > .02 && !far; }
      if (this.ground && !this.arrest && this.thr * this.rpm > .5 && !T.heli && !far && Math.random() < dt * 14) { this.at([R(-1, 1), -T.gear * .8, T.len * .55], a1); fx.puff(a1.x, a1.y, a1.z, this.f.x * -22, 2, this.f.z * -22, 1.5, R(6, 11), R(.8, 1.5), 0xa8a294, 0xc8c3b8, { drag: 1.4 }); }
      { /* shadow: where the sun's ray through the aircraft meets the ground, and the slope there */
        const S = G.env.uSun.value, h = this.agl; this.shade.visible = h < 700 && p.distanceToSquared(G.camPos) < 9e6; if (this.shade.visible) { const k = Math.min(h / Math.max(.2, S.y), 1500), x = p.x - S.x * k, z = p.z - S.z * k, y = W.ground(x, z), e = 9; this.gp.set(x, y, z); this.gn.set(W.ground(x - e, z) - W.ground(x + e, z), 2 * e, W.ground(x, z - e) - W.ground(x, z + e)).normalize(); this.ga = Math.min(1, (700 - h) / 200); } this.rim.visible = this.shade.visible;
      }
      /* the control surfaces: the player's go where stick and pedals are, broken or not; on the others they are read back from how the aircraft turns. Everything else on her skin: what has come off, and the bullet holes */
      if (!T.heli) {
        const c = this.ctrl, w = this.w, me = this.player && !this.mirror, D = this.dmg, S = this.ctl || (this.ctl = new Float32Array(8)), e = 1 - Math.exp(-13 * dt), ro = U.clamp(me ? c.roll : -w.z / T.roll * 1.6, -1, 1), pi = U.clamp(me ? c.pitch : w.x / T.pitch * 1.5, -1, 1), ya = U.clamp(me ? c.yaw : -w.y / T.yaw, -1, 1), el = T.notail ? 1 : 0;
        [ro * -.4 - pi * .34 * el, ro * .4 - pi * .34 * el, -pi * .3 - ro * .1, -pi * .3 + ro * .1, ya * .42, -ya * .42, 1.15 * this.flapK, 1.15 * this.flapK].forEach((v, i) => { S[i] += (U.clamp(v, -.46, .46) - S[i]) * e; });
        const lost = D.wing || D.fin ? (D.wing > 0 ? 1 : D.wing ? 2 : 0) | (D.fin ? 4 : 0) : 0, holes = far ? 0 : U.clamp(1 - this.hp / T.hp, 0, 1); for (const m of this.wR ? [this.body, this.wR, this.wL] : [this.body]) { m.ctl = S; m.lost = lost; m.holes = holes; }
      } else this.body.holes = far ? 0 : U.clamp(1 - this.hp / T.hp, 0, 1);
      if (this.wR) { const want = U.smooth(150, 330, this.speed); this.sweep = U.damp(this.sweep, want, 1.4, dt); this.wR.rotation.y = -this.sweep * .96; this.wL.rotation.y = this.sweep * .96; }
      const off = x => x * this.dmg.wing > T.span * .23; if (this.props) this.props.forEach((e, i) => { e.rotation.z += dt * this.rpm * (i & 1 ? 23 : -23); e.visible = !speck && !off(e.position.x); });      // off: an engine that went with its wing
      for (const e of this.bk) { e.visible = this.brk > .03 && !far; if (e.visible) e.quaternion.setFromAxisAngle(e.ax, e.max * this.brk); }
      this.hung.forEach((e, i) => { if (!e) return; const q = this.wpn[i], n = q.W.kind === 'rocket' ? e.cap : T.bay ? Math.ceil(q.n * e.cap / q.max) : Math.min(q.n, e.cap); e.visible = n > 0 && !far && (!T.bay || (this.bay > .02 && (i === Math.max(0, this.wi)))); e.geometry.setDrawRange(0, n * e.per); });
      for (const [i, e] of this.fl.entries()) { e.visible = this.ab && !far && !off(e.position.x) && !(this.dmg.out >> i & 1); if (e.visible) { const s = T.ab * R(.85, 1.1); e.scale.set(s, s, s * R(3.6, 5) * (.4 + .6 * this.abk)); } }
      { const dusk = G.env.uNight.value > .5; if (this.ab || ((dusk || G.seeing) && this.rpm > .4)) for (const [i, o] of T.eng.entries()) { if (off(o[0]) || this.dmg.out >> i & 1) continue; this.at(o, a1); fx.spot(a1.x, a1.y, a1.z, this.ab ? 1.75 * T.ab : 1.2, this.ab ? 0xff8a3c : 0xff7a3a, this.ab ? .5 : dusk ? .3 : 0, this.ab ? G.SENSE.burner : G.SENSE.exhaust); } }
      /* the white trails of the wing tips: how much lift each half of the wing makes. All of them under a heavy load; when she rolls, one for each wing that is pushed round, the rising one more than the other. The faster she goes, the thicker they are */
      const load = this.gload > (T.big ? 1.9 : 5.2) ? 1 : 0, turn = T.heli ? 0 : -this.w.z / T.roll, wash = this.ground ? 0 : U.smooth(.3, .75, Math.abs(turn)) * U.lerp(.35, 1, U.smooth(T.vStall, T.vCorner * 1.15, this.speed)); for (const t of this.trails) { const sp = (T.swing ? U.lerp(9.3, 5, this.sweep) : T.span / 2) * (t.s === this.dmg.wing ? .46 : 1); this.at([t.s * sp, T.big ? .6 : 0, T.len * .16], a1); t.t.push(a1.x, a1.y, a1.z, dt, p.y < 7000 && !speck ? Math.max(load, wash * (t.s * turn < 0 ? 1 : .65)) : 0); }
      if (this.soot) this.soot.forEach((t, i) => { this.at(T.eng[i], a1); t.push(a1.x + this.f.x * -3, a1.y + this.f.y * -3, a1.z + this.f.z * -3, dt, !this.ab && this.thr * this.rpm > .35 && !off(T.eng[i][0]) && !(this.dmg.out >> i & 1)); });
      this.marks(dt, far); const h = this.mayday && (this.doom || this.dmg.fire) ? Math.min(.27, this.hp / T.hp) : this.hp / T.hp; if (h < .55) { this.smokeCd -= dt; if (this.smokeCd < 0) { this.smokeCd = far ? .12 : .05; this.at([0, 0, T.len * .3], a1); fx.puff(a1.x, a1.y, a1.z, this.vel.x * .25, this.vel.y * .25 + 2, this.vel.z * .25, T.big ? 1.6 : .9, T.big ? 7 : 4.2, h < .28 ? 1.7 : 1.1, h < .28 ? 0x24211f : 0x8a8784, h < .28 ? 0x55514d : 0xc2c0bc, { drag: 2 }); if (h < .28) fx.puff(a1.x, a1.y, a1.z, this.vel.x * .6, this.vel.y * .6, this.vel.z * .6, 1.4, .5, .28, 0xffc050, 0xd8441a, { glow: 1, row: G.SENSE.fire }); } }
    }
    /* the wheels: they turn with the ground speed (slowed for the eye at high speed, or they would seem to stand still, but always faster the faster she goes), jump on the
       bumps of the ground and at touchdown the whole aircraft hops. Everything goes up from the ground, never into it */
    wheels(dt) {
      if (!this.wh.length) return; const g = this.ground, v = this.speed; if (g) this.rv = v; else this.rv *= Math.exp(-.3 * dt);
      if (g && this.wasG === false && !this.arrest) this.hopV = U.clamp(-this.vyAir * .5, 1.5, 3.2); this.wasG = g; if (!g) { this.vyAir = this.vel.y; this.hop = this.hopV = 0; }
      if (this.hop > 0 || this.hopV > 0) { this.hopV -= g0 * dt; this.hop += this.hopV * dt; if (this.hop <= 0) { this.hop = 0; this.hopV = this.hopV < -.6 ? this.hopV * -.45 : 0; } }
      if (!this.gearM.visible) return; const rough = g ? Math.min(1, v / 55) * (W.skin(this.pos.x, this.pos.z) || W.deck(this.pos.x, this.pos.z) ? 1 : 1.8) : 0, w = this.rv / this.wh[0].r; this.turn = (this.turn - w / (1 + w / 80) * dt) % U.TAU;
      for (const q of this.wh) { if (g && !q.y && v > 1.5 && Math.random() < dt * Math.min(12, 2 + v / 4)) q.v = R(.5, 1.3) * rough; if (q.y || q.v > 0) { q.v -= 14 * dt; q.y += q.v * dt; if (q.y <= 0) q.y = q.v = 0; } q.e.position.y = q.at + q.y - (g ? this.bob : 0); q.e.rotation.x = this.turn; }
    }
    sync() {
      const o = this.obj; o.position.copy(this.pos); o.quaternion.copy(this.q); if (!this.wh.length) return; const T = this.T, a = this.agl - T.gear;
      if (a < 6 && this.gearK > .5) o.position.y += this.back0 * Math.max(0, this.f.y) * (1 - Math.max(0, a) / 6);      // nose up she stands on the main wheels: they stay on the ground, the rest rises
      this.bob = this.ground && this.speed > 2 ? ((Math.sin(this.pos.z * .21 + this.id) + 1) * .03 + (Math.sin(this.pos.z * .083) + 1) * .035) * Math.min(1, this.speed / 60) * (1 - Math.min(1, this.lift || 0)) : 0; o.position.y += this.bob + this.hop;
    }
  };

  /* clear line between two points, over the terrain */
  /* does heat get from a to b? Looked at closely, hills and buildings too: long steps high above the ground, short ones near it, where something may stand. near: metres round a where buildings do not count (what a stands on) */
  W.sight = (a, b, near = 12) => {
    const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, d = Math.hypot(x, y, z);
    for (let l = 8; l < d - 8;) { const k = l / d, X = a.x + x * k, Y = a.y + y * k, Z = a.z + z * k, h = Y - W.ground(X, Z); if (h < -4 || h < 175 && l > near && d - l > 12 && W.hitAt(X, Y, Z, 0)) return false; l += h < 175 ? 12 : Math.max(12, (h - 160) * .6); }
    return true;
  };
  W.los = (a, b) => { for (let i = 1; i < 8; i++) { const t = i / 8, y = a.y + (b.y - a.y) * t; if (y < W.ground(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t) - 4) return false; } return true; };
}
