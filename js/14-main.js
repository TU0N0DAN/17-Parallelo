/* Renderer, main loop, menu showcase, cockpit pass, picture-in-picture. */
{
  const U = G.U, W = G.W, fx = G.fx, ui = G.ui, S = G.stage, V3 = THREE.Vector3, $ = id => document.getElementById(id), body = document.body;
  let gl; try { gl = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { $('boot-t').textContent = TX('This browser cannot open 3D graphics (WebGL).', 'Questo browser non riesce ad aprire la grafica 3D (WebGL).'); throw e; }
  gl.outputColorSpace = THREE.LinearSRGBColorSpace; gl.autoClear = false; G.gl = gl;
  const scene = G.scene = new THREE.Scene(), cam = G.cam = new THREE.PerspectiveCamera(60, 1, 2.4, 70000), pcam = new THREE.PerspectiveCamera(50, 1.3, 3, 60000); G.camPos = cam.position; pcam.layers.enable(1);
  let WW = 1, HH = 1, q = 1, up = false;                 // up: everything is built, sizes may be applied

  /* the optical axis: a little above the middle of what the bars leave free */
  const mid = () => (S.t + S.uh * (G.viewNow === 'cabina' ? .315 : .44)) / S.h;
  let seen = -1; G.resize = force => {
    if (!up) return; S.fit(); const w = S.w, h = S.h; $('m-flip').hidden = !S.rot; if (!force && seen === S.v) return; seen = S.v; WW = w; HH = h; const d = window.devicePixelRatio || 1, g = G.opt.gfx; body.classList.toggle('retro', g === 'retro'); body.classList.toggle('turned', !!S.rot);
    G.pr = (g === 'retro' ? .42 * Math.max(1, Math.min(1.2, 420 / h)) : Math.min(d, [1, 1.5, 2][G.fine()])) * q; gl.setPixelRatio(G.pr); gl.setSize(w, h, false); cam.aspect = w / h; G.hud.size(w, h, d); { const b = G.hud.box(true), r = $('b-radar').style; r.left = b.x + 'px'; r.top = b.y + 'px'; r.width = b.W + 'px'; r.height = b.h + 'px'; } G.midY = mid(); fx.uPx.value = 2 / (h * G.pr) * Math.max(1, G.pr * .7); fx.uAsp.value.set(w / h, 1);
  };
  /* put the optical axis at a chosen screen point, clear of thumbs and panels */
  const axis = (c, px, py) => { c.setViewOffset(WW, HH, WW / 2 - px, HH / 2 - py, WW, HH); };
  addEventListener('resize', () => G.resize()); addEventListener('orientationchange', () => { for (const t of [60, 250, 700]) setTimeout(() => G.resize(), t); }); if (window.visualViewport) visualViewport.addEventListener('resize', () => G.resize()); if (window.ResizeObserver) new ResizeObserver(() => G.resize()).observe(document.documentElement);

  /* ---------- first screen: the chosen aircraft flying over the theatre ---------- */
  let show = null, ma = 2.2, mt = 0, my = 700; const mv = new V3(), mq = new THREE.Quaternion();
  G.showcase = (type, year, navy = false, cam = 0) => {
    if (W.year !== year) { if (G.theatreOf(year) !== W.th) { W.generate(W.gen.seed, year); G.hud.makeMap(); } else W.setYear(year); } if (show && show.type === type && show.wh === navy && show.cam === cam) return; if (show) { show.dispose(); const i = G.planes.indexOf(show); if (i >= 0) G.planes.splice(i, 1); }
    show = new G.Plane(type, { navy, cam }); show.wh = navy; G.planes.splice(G.planes.indexOf(show), 1); show.speed = 200; show.thr = .8; show.ab = !!show.T.ab && !show.T.big; if (show.soot) show.soot.forEach(t => { t.a *= .7; });
  };
  const menuStep = dt => {
    if (!show) return; mt += dt; const T = show.T, a = 2.5 - mt * .021, R = 5400, x0 = W.CITY.x + 1900, z0 = W.CITY.z + 4400, x = x0 + Math.cos(a) * R, z = z0 + Math.sin(a) * R; let hi = 0; for (let i = 0; i < 6; i++) hi = Math.max(hi, W.ground(x0 + Math.cos(a - i * .05) * R, z0 + Math.sin(a - i * .05) * R)); my = U.damp(my, Math.max(640, hi + 260), .5, dt); const y = my;
    show.prev.copy(show.pos); show.pos.set(x, y, z); const dx = Math.sin(a), dz = -Math.cos(a); show.q.setFromAxisAngle(mv.set(0, 1, 0), -Math.atan2(dx, -dz)); show.q.multiply(mq.setFromAxisAngle(mv.set(0, 0, 1), .3 + Math.sin(mt * .4) * .1)); show.basis(); show.vel.set(dx, 0, dz).multiplyScalar(150); show.speed = 200 + 160 * U.smooth(-.3, .5, Math.sin(mt * .22)); fx.begin(); show.look(dt); show.speed = 200; fx.step(dt);
    /* fit the aircraft in the part of the screen the panel leaves free */
    const x1 = S.box($('panel')).x || WW * .5, y0 = S.t + 50 * S.k, hw = (x1 - S.l) / 2, hh = (HH - y0) / 2; cam.fov = 46; const F = HH / 2 / Math.tan(23 * U.D2R), big = Math.max(T.span, T.len * .86), d = Math.max(F * big * .5 / (hw * .88), F * big * .3 / (hh * .86), 12);
    ma += dt * .1; const o = 2.55 + Math.sin(ma * .7) * 1.1 - Math.atan2(dx, -dz), el = .085 + .07 * Math.sin(ma * .5); cam.position.set(x + Math.sin(o) * Math.cos(el) * d, y + Math.sin(el) * d, z + Math.cos(o) * Math.cos(el) * d); cam.up.set(0, 1, 0); cam.lookAt(x, y, z); axis(cam, S.l + hw, y0 + hh); cam.updateProjectionMatrix();
  };
  /* a fresh map: same three fixed places, everything else redrawn from the number */
  G.newMap = seed => { ui.cfg.seed = seed === undefined ? 1 + (Math.random() * 9999 | 0) : seed; W.generate(ui.cfg.seed, ui.cfg.year); G.hud.makeMap(); U.save('cfg', ui.cfg); };

  /* ---------- picture in picture ---------- */
  const pbox = { x: 0, y: 0, w: 0, h: 0 }; let pk = '';
  const pipShow = kind => {
    if (pk !== kind) { pk = kind; G.pipKind = kind; body.classList.toggle('haspip', !!kind); $('pip').classList.toggle('tv', kind === 'tv'); } if (!kind) return;
    $('pip').classList.toggle('las', kind === 'tv');      // the laser camera and the television one are white
    const q = G.hud.box(), k = S.k, w = q.W, h = 86 * k, x = q.x1 - 2 * q.q - 8 * k - w, y = Math.max(q.y + q.h + 8 * k, S.e + 44 * k), s = $('pip').style;      // to the left of the all-round set, as big as the radar, clear of the EJECT handle
    if (pbox.w !== w || pbox.y !== y || pbox.x !== x || pbox.h !== h) { Object.assign(pbox, { x, y, w, h }); s.left = x + 'px'; s.top = y + 'px'; s.width = w + 'px'; s.height = h + 'px'; }
  };
  const sightCam = (c, p) => { p.at([0, -p.T.len * .08, -p.T.len * .2], c.position); const s = G.sight.pos, d = c.position.distanceTo(s); mv.copy(p.vel).setY(0).normalize(); c.up.copy(mv); c.lookAt(s); c.up.set(0, 1, 0); c.fov = U.clamp(2 * Math.atan(620 / d) / U.D2R, 14, 60); };
  /* the eye of the bomb still under the wing: on its target if it has one, otherwise straight ahead */
  /* the turret's picture has the whole screen: the small one shows the flight */
  const backCam = (c, p) => { p.at([0, p.T.cam[1], p.T.cam[0]], c.position); c.position.y = Math.max(c.position.y, W.ground(c.position.x, c.position.z) + 3.5); c.quaternion.copy(p.q); c.fov = 58; };
  const tvCam = (c, p) => { p.at([0, -1.6, -p.T.len * .42], c.position); const z = G.tvWp(p) ? p.tvp : p.lz || (p.weapon && p.weapon.W.cam && G.gndLock(p)); if (z) { mv.copy(z.pos); c.fov = U.clamp(2 * Math.atan(170 / c.position.distanceTo(mv)) / U.D2R, 2.6, 16); } else { mv.copy(c.position).addScaledVector(G.pod.live && !G.tvWp(p) ? G.pod.dir : p.f, 1000); c.fov = 14; } c.up.copy(p.u); c.lookAt(mv); c.up.set(0, 1, 0); };
  /* the television picture is drawn small, then shown in grey with its lines */
  let tvT = null, tvS = null, tvC = null; const tvShow = () => {
    if (!tvT) { tvT = new THREE.WebGLRenderTarget(300, 210); tvC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); tvS = new THREE.Scene(); const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: tvT.texture }, f: { value: 0 } }, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'uniform sampler2D t; uniform float f; varying vec2 v; void main() { vec3 c = texture2D(t, v).rgb; if (f > 1.5) { gl_FragColor = vec4(c, 1.); return; } float g = dot(c, vec3(.3, .59, .11)); if (f < .5) g = clamp((g - .45) * 1.5 + .45, 0., 1.); g *= .92 + .08 * sin(v.y * 660.); gl_FragColor = vec4(vec3(g), 1.); }' })); q.frustumCulled = false; tvS.add(q); tvS.q = q; }
    const p = G.player; G.env.uHot.value = p && !G.tvWp(p) && !G.tvFly() ? 1 : 0; tvS.q.material.uniforms.f.value = G.env.uHot.value;      // the laser turret looks through the FLIR
    if (due('tv')) { gl.setRenderTarget(tvT); again(); gl.setRenderTarget(null); } G.env.uHot.value = 0;
  };
  /* the inset is the whole scene drawn a second time: so it is drawn a few times a second (G.gfx), without trees and clouds unless the graphics are high, and kept aside in between */
  let insT = null, insN = 0, insK = ''; const due = k => { const s = 1 / G.gfx('inset'), n = k !== insK; insK = k; insN -= G.cockpit.dt; if (!n && insN > .004) return false; insN = n || insN < -.1 ? s : insN + s; return true; };      // .004: a picture that comes a hair early counts, or 30 a second would be 20
  const again = () => { const l = G.fine() < 2 ? W.extras().filter(e => e.visible) : []; for (const e of l) e.visible = false; gl.clear(true, true, false); gl.render(scene, pcam); for (const e of l) e.visible = true; };
  const inset = (kind, w, h) => {
    if (!tvT) tvShow(); if (!insT) insT = new THREE.WebGLRenderTarget(w, h, { samples: 4 }); else if (insT.width !== w || insT.height !== h) { insT.setSize(w, h); insK = ''; }
    if (due(kind)) { gl.setRenderTarget(insT); again(); gl.setRenderTarget(null); }
  };
  const drawPip = () => {
    const p = G.player, play = G.state === 'play', tube = !!p && p.type === 'a4' && G.viewNow === 'cabina' && G.eyeZ < 1.3; G.tv.live = false; let kind = '';      // tube: in the Skyhawk's cockpit the bomb's picture is on the panel
    if (play && G.pip && !(G.pip.k === 'tv' && G.viewNow === 'tv') && !(G.pip.k === 'stick' && G.viewNow === 'mirino') && G.pipCam(pcam)) kind = G.pip.k; else if (play && p && p.alive && (G.viewNow === 'laser' || G.viewNow === 'tv' || G.viewNow === 'mirino' && (p.T.broad || p.T.heli))) { kind = 'volo'; backCam(pcam, p); } else if (play && G.opt.pip && p && p.alive && p.T.broad && !p.ground && G.gunAt) { kind = 'gun'; G.gunEye(p, pcam.position); pcam.up.set(0, 1, 0); pcam.lookAt(G.gunAt); pcam.fov = G.GUNFOV; } else if (play && G.opt.pip && p && p.alive && p.T.heli && p.T.gun && !p.ground) { kind = 'gun'; G.gunEye(p, pcam.position); pcam.up.set(0, 1, 0); pcam.lookAt(G.aimPt); G.gunShake(pcam, p); pcam.fov = G.HGFOV; } else if (play && G.opt.pip && p && p.alive && G.sight.ok && G.viewNow !== 'mirino') { kind = 'mirino'; sightCam(pcam, p); } else if (play && (G.opt.pip || tube) && p && p.alive && !p.ground && (p.lz || (p.weapon && p.weapon.W.tv && !p.weapon.W.gps && p.weapon.n > 0) || G.podOn(p))) { kind = 'tv'; tvCam(pcam, p); }
    if (tube && kind === 'tv') { pipShow(''); pcam.aspect = 1.225; pcam.updateProjectionMatrix(); pcam.updateMatrixWorld(); pcam.layers.disable(1); tvShow(); Object.assign(G.tv, { t: tvT.texture, live: true, ok: !!G.pip || p.seek.state === 3, snow: !!(G.pip && (G.pip.end || G.pip.m && G.pip.m.nosig)) }); return; }
    pipShow(kind); G.tv.pic = kind === 'tv' && tvT ? tvT.texture : null; if (!kind) return; pcam.aspect = pbox.w / pbox.h; G.grain(pcam, kind === 'tv' ? 210 : pbox.h * G.pr); pcam.updateProjectionMatrix(); pcam.updateMatrixWorld(); if (kind === 'mirino' || kind === 'tv' || kind === 'gun') pcam.layers.disable(1); else pcam.layers.enable(1); const y = HH - pbox.y - pbox.h, b = 2;
    const tv = kind === 'tv', keep = !tv; if (tv) tvShow(); else if (keep) inset(kind, Math.round((pbox.w - 2 * b) * G.pr), Math.round((pbox.h - 2 * b) * G.pr)); if (tv || keep) { const u = tvS.q.material.uniforms; u.t.value = (tv ? tvT : insT).texture; if (keep) u.f.value = 2; } gl.setScissorTest(true); gl.setViewport(pbox.x + b, y + b, pbox.w - 2 * b, pbox.h - 2 * b); gl.setScissor(pbox.x + b, y + b, pbox.w - 2 * b, pbox.h - 2 * b); gl.clear(true, true, false); gl.render(tv || keep ? tvS : scene, tv || keep ? tvC : pcam); gl.setScissorTest(false); gl.setViewport(0, 0, WW, HH);
  };
  G.pipBox = pbox;
  /* a short touch on the free part of the picture: in the television eye it picks the point; in the Skyhawk's cockpit, on the panel's screen, it opens the eye */
  G.tap = (x, y) => { const X = x / WW * 2 - 1, Y = 1 - y / HH * 2; if (G.state !== 'play') return false; if (G.viewNow === 'cabina' && G.cockpit.onTv(X, Y)) { G.tvView(true); G.audio.click(); return true; } if (G.viewNow !== 'tv') return false; cam.updateMatrixWorld(); G.tvTap(cam.position.clone(), mv.set(X, Y, .5).unproject(cam).sub(cam.position).normalize().clone()); return true; };

  /* ---------- loop ---------- */
  let last = 0, slow = 0, acc = 0, frames = 0, tq = 0, tc = 0; 
  /* ---------- reconnaissance: while an SR-71 is up in the stratosphere (G.STRATO) its side sees lit up what stands on the ground (objectives yellow, what shoots red), as far as its ground radar covers it at that moment. Never aircraft ---------- */
  /* from afar a target is a speck: a point takes its place, a few pixels wide whatever the distance */
  let dots = null, nd = 0; const DOT = 240, dot = (x, y, z, k = 0) => { if (nd < DOT) { dots.geometry.attributes.k.setX(nd, k); dots.geometry.attributes.position.setXYZ(nd++, x, y, z); } }, dotsUp = () => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DOT * 3), 3)); g.setAttribute('k', new THREE.BufferAttribute(new Float32Array(DOT), 1)); dots = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { px: { value: 1 }, uHot: G.env.uHot }, vertexShader: 'attribute float k; uniform float px; varying float a, y; void main() { y = k; vec4 v = modelViewMatrix * vec4(position, 1.); float d = length(v.xyz); a = smoothstep(500., 1500., d); v.xyz *= 1. - max(25., d * .025) / max(d, 60.); gl_Position = projectionMatrix * v; gl_PointSize = px * mix(11., 6.5, smoothstep(1500., 20000., d)); }', fragmentShader: 'uniform float uHot; varying float a, y; void main() { if (uHot > 0.) discard; float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(1., mix(.09, .66, y) + .3 * smoothstep(.45, 0., d), .05, a * smoothstep(1., .55, d)); }' })); dots.frustumCulled = false; dots.renderOrder = 7; scene.add(dots);
  };
  let mapN = 0; const high = p => p.T.recon && p.alive && !p.ground && !p.gone && (p.strato = p.pos.y > G.STRATO - (p.strato ? 500 : 0)), recon = () => {
    const me = G.player, by = me && G.state !== 'menu' && G.planes.some(p => p.side === me.side && high(p)); if (by && !G.recon) G.say(TX('SR-71 in the stratosphere: ground targets in yellow, AAA and SAM in red', 'SR-71 nella stratosfera: obiettivi a terra in giallo, AAA e SAM in rosso'), 'good', 3); G.recon = !!by;
    if (!dots) dotsUp(); nd = 0;
    if (--mapN < 0) { mapN = 8; const eyes = by ? G.planes.filter(p => p.side === me.side && high(p)) : [], s = (o, live) => { o.seen = live && by && o.side !== me.side && eyes.some(p => G.mapSees(p, o.x, o.y, o.z)); }; for (const g of W.guns) s(g, g.s.alive); for (const o of W.objectives) s(o, !o.dead && !G.locked(o)); }
    for (const o of W.objectives) if (by && o.seen && !o.dead && !G.locked(o)) dot(o.x, o.y + 10, o.z, 1);
    for (const g of W.guns) {
      const on = by && g.seen && g.side !== me.side && g.s.alive; if (!!g.lit !== !!on) { g.lit = on; if (g.s.alive) for (const q of g.s.parts) { q.I.color(q.i, on ? 0xffffff : g.side === 'us' ? 0xe9e6cf : 0xffffff); if (on) { q.I.mesh.instanceColor.setXYZ(q.i, 3.4, .42, .34); } } }
      if (on) dot(g.x, g.y + 6, g.z);
    }
    dots.geometry.setDrawRange(0, nd); dots.geometry.attributes.position.needsUpdate = dots.geometry.attributes.k.needsUpdate = nd > 0; dots.material.uniforms.px.value = G.pr;
  };

  /* ---------- the visions: the materials draw a grey picture of HEAT or of light (uHot, table G.SENSE in 02-gfx), here it is read back and given its colours, with a little grain ---------- */
  let nT = null, nS = null, nC = null;
  /* on: '' nothing, 'ir' the green tube (IRNV), 'heat' the FLIR, which also sees further through the haze. The hour's light is set afresh every frame, then raised here (for the cockpit, seen through the same tube) */
  const lift = on => { W.daylight(G.state === 'menu' ? 0 : G.time || 0); const e = G.env; if (on === 'heat') e.uFog.value *= .55; const s = on ? U.smooth(.2, .7, e.uNight.value) : 0; if (!s) return; for (const [k, m, a] of [['uSunCol', 2, .04], ['uSky', 2.4, .06], ['uGnd', 2.3, .04], ['uFogCol', 1.8, .03], ['uFogSun', 1.8, .03], ['uZen', 2, .03]]) { const c = e[k].value, g = 1 + (m - 1) * s, d = a * s; c.setRGB(c.r * g + d, c.g * g + d, c.b * g + d); } };
  const tube = () => {
    const w = gl.domElement.width, h = gl.domElement.height; if (!nT || nT.image.width !== w || nT.image.height !== h) { if (nT) nT.dispose(); nT = new THREE.FramebufferTexture(w, h); nT.minFilter = nT.magFilter = THREE.LinearFilter; }
    if (!nS) { nC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); nS = new THREE.Scene(); const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, s: { value: 0 }, m: { value: 0 }, r: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `uniform sampler2D t; uniform float s, m; uniform vec2 r; varying vec2 v; float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + s) * 43758.5453); } void main() { vec3 c = texture2D(t, v).rgb;
        if (m > 2.5) { float g = clamp((dot(c, vec3(.3, .59, .11)) - .45) * 1.5 + .45, 0., 1.) * (.94 + .06 * sin(v.y * r.y * 3.2)); gl_FragColor = vec4(vec3(g), 1.); return; }
        float g = clamp(dot(c, vec3(.34, .5, .16)) + (h(floor(v * r)) - .5) * .03, 0., 1.); vec2 q = v - .5; q.x *= .8; float e = 1. - dot(q, q) * .5; vec3 o = vec3(pow(g, .8));
        if (m < .5) o = mix(mix(vec3(.005, .05, .015), vec3(.12, .58, .14), min(1., g / .6)), vec3(.631, 1., .627), smoothstep(.4, 1., g));
        else if (m > 1.5) o = mix(mix(mix(vec3(.01, .02, .16), vec3(.08, .3, .85), smoothstep(0., .34, g)), vec3(.95, .42, .06), smoothstep(.26, .62, g)), vec3(1., .95, .3), smoothstep(.6, 1., g));
        gl_FragColor = vec4(o * e, 1.); }` })); q.frustumCulled = false; nS.add(q); nS.q = q; }
    gl.copyFramebufferToTexture(new THREE.Vector2(0, 0), nT); const u = nS.q.material.uniforms; u.t.value = nT; u.s.value = Math.random() * 40; u.m.value = G.nvOn === 'bn' ? 1 : G.nvOn === 'col' ? 2 : G.nvOn ? 0 : 3; u.r.value.set(WW / 1.6, HH / 1.6); gl.render(nS, nC);
  };
  /* one key: IRNV, the FLIR in black and white, then blue and orange, off */
  G.toggleNight = () => { const p = G.player; if (!p || !p.T.nv || !p.alive) return; if (G.podFull()) G.nv = G.nv === 'ir' ? 'bn' : G.nv === 'col' ? 'ir' : 'col'; else G.nv = G.nv === '' ? 'ir' : G.nv === 'ir' ? 'bn' : G.nv === 'bn' ? 'col' : ''; G.audio.sel(); };

  /* where the picture begins. The depth buffer has a fixed number of steps, and nearly all of them go to what is close: starting 2.4 metres from the eye, two things 15 km away must be five metres apart to be told apart, or they
     flicker through each other. High up there is nothing close but our own aircraft, so the picture begins further out and the steps are worth more down there */
  const nearest = () => { const p = G.player, c = cam.position, k = U.smooth(1200, 4000, c.y - W.ground(c.x, c.z)); return k ? U.lerp(2.4, G.own ? U.clamp((c.distanceTo(p.pos) - Math.max(p.T.len, p.T.span) * .62) * .6, 2.4, 12) : 12, k) : 2.4; };

  G.frame = dt => {
    G.env.uTime.value += dt; G.cockpit.dt = dt; G.zoomShow -= dt; ui.tick(); let inside = false;
    if (G.state === 'menu') { cam.layers.enable(1); menuStep(dt); if ((rest -= dt) < 0) { rest = .3; ready(false); } }
    else {
      if (G.state !== 'pausa' || G.net.on) { G.env.uClock.value += dt; ui.input(dt); G.sim(dt); G.drawBullets(); } if (G.net.on) G.net.tick(dt);
      if (G.player) { G.camera(cam, G.state === 'pausa' && !G.net.on ? 0 : dt); G.midY = mid(); axis(cam, WW / 2, HH * G.midY); cam.near = nearest(); cam.updateProjectionMatrix(); if (G.own) cam.layers.enable(1); else cam.layers.disable(1); inside = G.viewNow === 'cabina' && G.player.alive; }
      ui.labels(); G.audio.update(G.player, dt, G.state !== 'play'); G.drawBombs();
    }
    { const p = G.player, nv = G.state !== 'menu' && !!p && p.alive && p.T.nv && (G.nv || (G.viewNow === 'laser' ? 'bn' : '')) || ''; lift(!nv || nv === 'ir' ? nv : 'heat'); G.nvOn = nv; const e = G.env, S = G.SENSE, n = e.uNight.value, mix = (a, b) => (a + (b - a) * n) / 100; G.seeing = !!nv || pk === 'tv'; e.uHot.value = nv ? nv === 'ir' ? 2 : 1 : 0; e.uLight.value = mix(S.DAYLIGHT, S.MOONLIGHT); e.uSkyV.value.set(mix(S.daySky[0], S.nightSky[0]), mix(S.daySky[1], S.nightSky[1])); } recon();
    { const v = G.viewNow; G.roundness(cam.position.y, G.state === 'menu' || v === 'laser' || v === 'tv' || v === 'mirino'); } cam.updateMatrixWorld(); G.meteo.show(G.state !== 'menu', cam.position); W.haze(cam.position); W.simple(); W.updateTrees(cam.position); G.panes(); fx.flush(); if (inside) G.cockpit.rear(gl, scene, G.player, dt); G.grain(cam, HH * G.pr); gl.clear(true, true, false); gl.render(scene, cam); G.env.uHot.value = 0; if (inside) G.cockpit.render(gl, cam, G.player, c => axis(c, WW / 2, HH * G.midY)); if (G.nvOn || G.state !== 'menu' && G.viewNow === 'tv' && G.player && G.player.alive) tube(); if (inside) G.cockpit.glass(gl, cam, G.player);
    if (G.state !== 'menu') { const e = G.env.uCurve, d = G.env.uDip, c0 = e.value, d0 = d.value; e.value = d.value = 0; drawPip(); e.value = c0; d.value = d0; } else pipShow(''); G.meteo.hide(); G.hud.draw(cam, dt, ui.touch); G.hud.veil(); G.hud.zone(); if (G.mapUp && G.player && G.player.alive && G.state !== 'menu') G.hud.gmap(ui.gmap, dt); if (G.satUp && G.player && G.player.alive && G.state !== 'menu') G.hud.sat(ui.sat); if (G.player && G.state !== 'menu') ui.drawPick();
  };
  /* if the phone cannot keep up (two slow spells in a row) the picture goes down to three quarters, never less, or the aircraft looks out of focus. If that does not make it faster the slowness is not in the pixels (an iPhone saving power
     draws 30 pictures a second whatever they cost): the full picture comes back, and the next try waits longer each time. When it runs smoothly again the picture climbs back by itself */
  const FLOOR = .75; let bad = 0, was = 0, hold = 0, wait = 60; G.pace = real => {
    if (real < .25) { acc += real; frames++; } tq += real; hold -= real; if (tq <= 2.5) return; const ms = acc / Math.max(1, frames) * 1000, n = frames; tq = acc = frames = 0; if (!n) return;
    if (was) { const gain = ms < was * .9; was = 0; if (!gain) { q = 1; hold = wait; wait = Math.min(960, wait * 2); bad = 0; G.resize(true); return; } }
    bad = ms > 27 ? bad + 1 : 0; slow = ms < 17.5 ? slow + 1 : 0;
    if (bad > 1 && q > FLOOR && hold <= 0) { bad = 0; was = ms; q = FLOOR; G.resize(true); } else if (slow > 3 && q < 1) { slow = 0; q = Math.min(1, q * 1.16); G.resize(true); }
  };
  const tick = now => {
    if (G.stop) return; requestAnimationFrame(tick); const real = (now - last) / 1000; last = now; if (!(real > 0)) return; if ((tc += real) > .4) { tc = 0; if (S.changed()) G.resize(); } G.frame(Math.min(.05, real));
    G.pace(real);
  };

  /* ---------- what would hold the picture the first time it is needed, done before: the aircraft the computer sends up here and how each comes apart (one at a time in the menu, the rest at the start), the programs of the graphics card, the cockpit ---------- */
  const done = new Set(); let rest = 2; const ready = all => { for (const t of G.sent()) { const k = W.th + t; if (done.has(k)) continue; done.add(k); G.dissect(t); if (!all) return; } };
  const programs = () => {
    const g = new THREE.Group(), skin = G.model('f4', false).body, l = [G.mistReady(), G.paneMat()]; for (const cam of [0, 1]) for (const how of ['', 'burnt', 'door']) l.push(G.matSkin(cam, how)); for (const m of l) g.add(new THREE.Mesh(skin, m)); g.scale.setScalar(.001); g.position.set(0, 0, -20).applyMatrix4(cam.matrixWorld); g.traverse(e => { e.frustumCulled = false; }); scene.add(g); gl.render(scene, cam); scene.remove(g);      // really drawn, once, behind the cover of the loading: only then are they ready
  };
  { const go = G.start, put = G.spawnPlayer; G.start = o => { go(o); ready(true); }; G.spawnPlayer = (...a) => { const p = put(...a); G.cockpit.ready(gl, p); return p; }; }

  /* ---------- start ---------- */
  setTimeout(() => {
    W.build(scene); fx.init(scene); G.hud.init($('hud')); G.newMap(window.SEED || undefined); up = true; G.resize(true); programs(); ui.paint(); $('boot-b').style.width = '100%';
    G.ready = true; if (!window.HOLD) requestAnimationFrame(t => { last = t; tick(t); }); setTimeout(() => { $('boot').style.opacity = 0; setTimeout(() => $('boot').remove(), 550); }, 120);
  }, 30);
}
