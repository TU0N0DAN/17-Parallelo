/* Renderer, main loop, menu showcase, cockpit pass, picture-in-picture. */
{
  const U = G.U, W = G.W, fx = G.fx, ui = G.ui, S = G.stage, V3 = THREE.Vector3, $ = id => document.getElementById(id), body = document.body;
  let gl; try { gl = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { $('boot-t').textContent = 'Questo browser non riesce ad aprire la grafica 3D (WebGL).'; throw e; }
  gl.outputColorSpace = THREE.LinearSRGBColorSpace; gl.autoClear = false; G.gl = gl;
  const scene = G.scene = new THREE.Scene(), cam = G.cam = new THREE.PerspectiveCamera(60, 1, 2.4, 70000), pcam = new THREE.PerspectiveCamera(50, 1.3, 3, 60000); G.camPos = cam.position; pcam.layers.enable(1);
  let WW = 1, HH = 1, q = 1, up = false;                 // up: everything is built, sizes may be applied

  /* the optical axis: a little above the middle of what the bars leave free */
  const mid = () => (S.t + S.uh * (G.viewNow === 'cabina' ? .385 : .44)) / S.h;
  let seen = -1; G.resize = force => {
    if (!up) return; S.fit(); const w = S.w, h = S.h; $('m-flip').hidden = !S.rot; if (!force && seen === S.v) return; seen = S.v; WW = w; HH = h; const d = window.devicePixelRatio || 1, g = G.opt.gfx; body.classList.toggle('retro', g === 'retro'); body.classList.toggle('turned', !!S.rot);
    G.pr = (g === 'retro' ? .42 * Math.max(1, Math.min(1.2, 420 / h)) : g === 'bassa' ? Math.min(d, 1) : Math.min(d, 1.75)) * q; gl.setPixelRatio(G.pr); gl.setSize(w, h, false); cam.aspect = w / h; G.hud.size(w, h, d); { const b = G.hud.box(true), r = $('b-radar').style; r.left = b.x + 'px'; r.top = b.y + 'px'; r.width = b.W + 'px'; r.height = b.h + 'px'; } G.midY = mid(); fx.uPx.value = 2 / (h * G.pr) * Math.max(1, G.pr * .7); fx.uAsp.value.set(w / h, 1);
  };
  /* put the optical axis at a chosen screen point, clear of thumbs and panels */
  const axis = (c, px, py) => { c.setViewOffset(WW, HH, WW / 2 - px, HH / 2 - py, WW, HH); };
  addEventListener('resize', () => G.resize()); addEventListener('orientationchange', () => { for (const t of [60, 250, 700]) setTimeout(() => G.resize(), t); }); if (window.visualViewport) visualViewport.addEventListener('resize', () => G.resize()); if (window.ResizeObserver) new ResizeObserver(() => G.resize()).observe(document.documentElement);

  /* ---------- first screen: the chosen aircraft flying over the theatre ---------- */
  let show = null, ma = 2.2, mt = 0, my = 700; const mv = new V3(), mq = new THREE.Quaternion();
  G.showcase = (type, year, navy = false) => {
    if (W.year !== year) W.setYear(year); if (show && show.type === type && show.wh === navy) return; if (show) { show.dispose(); const i = G.planes.indexOf(show); if (i >= 0) G.planes.splice(i, 1); }
    show = new G.Plane(type, { navy }); show.wh = navy; G.planes.splice(G.planes.indexOf(show), 1); show.speed = 200; show.thr = .8; show.ab = !!show.T.ab && !show.T.big; if (show.soot) show.soot.forEach(t => { t.a *= .7; });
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
    if (pk !== kind) { pk = kind; G.pipKind = kind; body.classList.toggle('haspip', !!kind); $('pip').classList.toggle('tv', kind === 'tv'); $('log').style.right = ''; } if (!kind) return;
    const q = G.hud.box(), k = S.k, ej = q.x - 64 * k, big = kind === 'nuke' || kind === 'stick' || kind === 'tv', w = big ? U.clamp(S.uw * .23, 130, Math.min(300, ej - 8 - WW / 2 - 26 * k)) : U.clamp(Math.min(S.uh * .29, S.uh - 240 * k), 70, 190), h = big ? w * .7 : w, x = (big ? ej - 8 : q.x - 12 * k) - w, y = S.t + (big ? 38 : 70) * k, s = $('pip').style;
    if (pbox.w !== w || pbox.y !== y || pbox.x !== x || pbox.h !== h) { Object.assign(pbox, { x, y, w, h }); s.left = x + 'px'; s.top = y + 'px'; s.width = w + 'px'; s.height = h + 'px'; } if (big) $('log').style.right = WW - x + 6 + 'px';      // messages make room for the big picture
  };
  const sightCam = (c, p) => { p.at([0, -p.T.len * .08, -p.T.len * .2], c.position); const s = G.sight.pos, d = c.position.distanceTo(s); mv.copy(p.vel).setY(0).normalize(); c.up.copy(mv); c.lookAt(s); c.up.set(0, 1, 0); c.fov = U.clamp(2 * Math.atan(620 / d) / U.D2R, 14, 60); };
  /* the eye of the bomb still under the wing: on its target if it has one, otherwise straight ahead */
  const tvCam = (c, p) => { p.at([0, -1.6, -p.T.len * .42], c.position); if (p.gt && p.gt.alive) { mv.copy(G.markOf(p.gt).pos); c.fov = U.clamp(2 * Math.atan(170 / c.position.distanceTo(mv)) / U.D2R, 2.6, 16); } else { mv.copy(c.position).addScaledVector(p.f, 1000); c.fov = 14; } c.up.copy(p.u); c.lookAt(mv); c.up.set(0, 1, 0); };
  /* the television picture is drawn small, then shown in grey with its lines */
  let tvT = null, tvS = null, tvC = null; const tvShow = () => {
    if (!tvT) { tvT = new THREE.WebGLRenderTarget(300, 210); tvC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); tvS = new THREE.Scene(); const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: tvT.texture } }, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'uniform sampler2D t; varying vec2 v; void main() { float g = dot(texture2D(t, v).rgb, vec3(.3, .59, .11)); g = clamp((g - .45) * 1.5 + .45, 0., 1.); g *= .92 + .08 * sin(v.y * 660.); gl_FragColor = vec4(vec3(g), 1.); }' })); q.frustumCulled = false; tvS.add(q); }
    gl.setRenderTarget(tvT); gl.clear(true, true, false); gl.render(scene, pcam); gl.setRenderTarget(null);
  };
  const drawPip = () => {
    const p = G.player, play = G.state === 'play', tube = !!p && p.type === 'a4' && G.viewNow === 'cabina'; G.tv.live = false; let kind = '';      // tube: in the Skyhawk's cockpit the bomb's picture is on the panel
    if (play && G.pip && !(G.pip.k === 'stick' && G.viewNow === 'mirino') && G.pipCam(pcam)) kind = G.pip.k; else if (play && G.opt.pip && p && p.alive && G.sight.ok && G.viewNow !== 'mirino') { kind = 'mirino'; sightCam(pcam, p); } else if (play && (G.opt.pip || tube) && p && p.alive && !p.ground && p.weapon && p.weapon.W.tv && p.weapon.n > 0) { kind = 'tv'; tvCam(pcam, p); }
    if (tube && kind === 'tv') { pipShow(''); pcam.aspect = 1.225; pcam.updateProjectionMatrix(); pcam.updateMatrixWorld(); pcam.layers.disable(1); tvShow(); Object.assign(G.tv, { t: tvT.texture, live: true, ok: !!G.pip || p.seek.state === 3, snow: !!(G.pip && G.pip.end) }); return; }
    pipShow(kind); if (!kind) return; pcam.aspect = pbox.w / pbox.h; pcam.updateProjectionMatrix(); pcam.updateMatrixWorld(); if (kind === 'mirino' || kind === 'tv') pcam.layers.disable(1); else pcam.layers.enable(1); const y = HH - pbox.y - pbox.h, b = 2;
    const tv = kind === 'tv'; if (tv) tvShow(); gl.setScissorTest(true); gl.setViewport(pbox.x + b, y + b, pbox.w - 2 * b, pbox.h - 2 * b); gl.setScissor(pbox.x + b, y + b, pbox.w - 2 * b, pbox.h - 2 * b); gl.clear(true, true, false); gl.render(tv ? tvS : scene, tv ? tvC : pcam); gl.setScissorTest(false); gl.setViewport(0, 0, WW, HH);
  };
  G.pipBox = pbox;

  /* ---------- loop ---------- */
  let last = 0, slow = 0, acc = 0, frames = 0, tq = 0, tc = 0; 
  G.frame = dt => {
    G.env.uTime.value += dt; G.cockpit.dt = dt; G.zoomShow -= dt; ui.tick(); let inside = false;
    if (G.state === 'menu') { cam.layers.enable(1); menuStep(dt); }
    else {
      if (G.state !== 'pausa') { ui.input(dt); G.sim(dt); G.drawBullets(); }
      if (G.player) { G.camera(cam, G.state === 'pausa' ? 0 : dt); G.midY = mid(); axis(cam, WW / 2, HH * G.midY); cam.updateProjectionMatrix(); if (G.own) cam.layers.enable(1); else cam.layers.disable(1); inside = G.viewNow === 'cabina' && G.player.alive; }
      ui.labels(); G.audio.update(G.player, dt, G.state !== 'play'); G.drawBombs();
    }
    cam.updateMatrixWorld(); W.haze(cam.position); W.updateTrees(cam.position); fx.flush(); gl.clear(true, true, false); gl.render(scene, cam); if (inside) G.cockpit.render(gl, cam, G.player, c => axis(c, WW / 2, HH * G.midY));
    if (G.state !== 'menu') drawPip(); else pipShow(''); G.hud.draw(cam, dt, ui.touch);
  };
  const tick = now => {
    if (G.stop) return; requestAnimationFrame(tick); const real = (now - last) / 1000; last = now; if (!(real > 0)) return; if ((tc += real) > .4) { tc = 0; if (S.changed()) G.resize(); } G.frame(Math.min(.05, real));
    /* ease the resolution down if the phone cannot keep up, back up when it can */
    if (real < .25) { acc += real; frames++; } tq += real; if (tq > 2.5) { const ms = acc / Math.max(1, frames) * 1000; if (ms > 27 && q > .55) { q *= .84; G.resize(true); } else if (ms < 17.5 && q < 1 && ++slow > 3) { slow = 0; q = Math.min(1, q * 1.12); G.resize(true); } tq = acc = frames = 0; }
  };

  /* ---------- start ---------- */
  setTimeout(() => {
    W.build(scene); fx.init(scene); G.hud.init($('hud')); G.newMap(window.SEED || undefined); up = true; G.resize(true); ui.paint(); $('boot-b').style.width = '100%';
    G.ready = true; if (!window.HOLD) requestAnimationFrame(t => { last = t; tick(t); }); setTimeout(() => { $('boot').style.opacity = 0; setTimeout(() => $('boot').remove(), 550); }, 120);
  }, 30);
}
