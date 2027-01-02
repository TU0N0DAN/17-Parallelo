/* Flying by tilting the phone: turn it like a steering wheel to roll, bring its top edge towards you to climb.
   Only angles are read, nothing is stored. Works where the page may read the sensors: a browser on the phone. */
{
  const U = G.U, S = G.stage, D = U.D2R, Y = G.gyro = { live: false, x: 0, y: 0 };
  let P = null, state = '', heard = 0, on = false, zero = null, roll = 0, lean = 0, at = 0;

  /* the host's own permission is looked up in the background, so that a tap never has to wait for it */
  const host = window.claude && window.claude.use ? window.claude.use('permissions').then(async p => { P = p; if (p) state = await p.state('motion'); }).catch(() => {}) : Promise.resolve();
  const wait = ms => new Promise(r => setTimeout(r, ms));

  const flip = v => { S.flip = G.opt.flip = v; U.save('opt', G.opt); if (G.resize) G.resize(true); }; Y.flip = flip;
  const curve = (v, dead) => { const a = Math.abs(v); return a < dead ? 0 : Math.sign(v) * Math.min(1, ((a - dead) / (1 - dead)) ** 1.25); };
  const tilt = e => {
    if (e.beta === null || e.beta === undefined || e.gamma === null) return; const now = performance.now(), dt = heard ? Math.min(.2, (now - heard) / 1000) : 1; heard = now;
    /* which way is up, seen from the phone and then from the picture on it */
    const b = e.beta * D, g = e.gamma * D, x = -Math.cos(b) * Math.sin(g), y = Math.sin(b), z = Math.cos(b) * Math.cos(g), so = window.screen && screen.orientation, A = ((so && so.angle !== undefined ? so.angle : window.orientation || 0) + S.rot) * D;
    if (!zero && S.rot && Math.abs(x) > .5 && (x > 0) !== (S.rot > 0)) { flip(x < 0); return; }      // held the other way round
    const ux = x * Math.cos(A) - y * Math.sin(A), l = Math.asin(U.clamp(z, -1, 1)), r = Math.asin(U.clamp(-ux / Math.max(.6, Math.cos(zero ? zero.l : l)), -1, 1));
    if (!zero) { zero = { l: U.clamp(l, -.35, 1.3), r: U.clamp(r, -.9, .9) }; roll = r; lean = l; } const k = 1 - Math.exp(-dt / .06); roll += (r - roll) * k; lean += (l - lean) * k;
    Y.x = curve((roll - zero.r) / (30 * D), .09); Y.y = curve((zero.l - lean) / (22 * D), .1) * (G.opt.ginv ? -1 : 1);
  };
  /* how the phone is held right now becomes straight and level */
  Y.centre = () => { zero = null; Y.x = Y.y = 0; };
  Y.off = () => { if (on) removeEventListener('deviceorientation', tilt); on = Y.live = false; heard = 0; Y.x = Y.y = 0; document.body.classList.remove('tilt'); };
  /* call from a tap. Resolves to '' when tilting works, or to why it does not: 'assente' or 'negato' */
  Y.on = async () => {
    if (Y.live) { Y.centre(); return ''; } const E = window.DeviceOrientationEvent, M = window.DeviceMotionEvent; if (!E) return 'assente';
    if (!P && window.claude) await Promise.race([host, wait(1500)]);
    if (P && state !== 'granted') {
      if (state === 'unavailable') return 'assente'; if (state === 'denied') return 'negato'; G.opt.gyro = true; U.save('opt', G.opt);                 // saying yes reloads the page: remember the choice first
      try { await P.request(['motion']); state = await P.state('motion'); } catch (e) { return 'negato'; } if (state === 'unavailable') return 'assente'; if (state === 'denied' || state === 'prompt') return 'negato';
    }
    const q = E.requestPermission ? E : M && M.requestPermission ? M : null; if (q) { let r = ''; try { r = await q.requestPermission(); } catch (e) { return 'assente'; } if (r !== 'granted') return 'negato'; }
    if (!on) { on = true; heard = 0; addEventListener('deviceorientation', tilt); } for (let i = 0; i < 12 && !heard; i++) await wait(100);
    if (!heard) { Y.off(); return 'assente'; } Y.live = true; Y.centre(); document.body.classList.add('tilt'); if (G.ui && G.ui.stickUp) G.ui.stickUp(); return '';
  };
  /* sensors that fall silent must not leave the stick deflected */
  setInterval(() => { if (Y.live && performance.now() - heard > 1500) Y.x = Y.y = 0; }, 500);
}
