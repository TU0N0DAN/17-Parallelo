/* Sound. Everything is synthesised but the recordings in FILE, which are looped for as long as they are needed. */
{
  const U = G.U, A = G.audio = { ctx: null, vol: U.load('vol', .8), muted: false };
  let C, master, comp, white, brown, voices = 0;
  /* recordings: heat seeker searching and locked; engine hit; a radar holding us, for non-US aircraft and for US ones; a radar missile on its way to a US one; a radar sweeping over us.
     The two American files are named after what they warn of: the names Vincenzo gave the recordings were swapped at his request. gbreath: the pilot in a blackout or a redout, breath: the same pilot afterwards */
  const FILE = { cerca: 'heatseeker', preso: 'heatseek-lock', mayday: 'mayday', mig: 'miglock', usLock: 'rwr-lock-alarm-usa', usMissile: 'rwr-missile-alarm-usa', scan: 'rwr-scan-alarm',
    dead: 'heatseeker-dead', launch1: 'launch-1', launch2: 'launch-2', laser: 'missile-laser', bomb: 'fischio-loop', airborne: 'airborne', pullUs: 'pullup-usaf', pullMig: 'pullup-mig', flareUs: 'flare-usa', flareMig: 'flare-mig', ejectMig: 'eject-mig', gearMig: 'gear-mig',
    lockF16: 'lock-f16', lockMig: 'lock-mig', twsLock: 'tws-lock', twsShot: 'tws-launch', migMissile: 'rwr-missile-mig', stinger: 'stinger-mig', r77: 'missile-launch-mig', broken: 'warning-f16',
    flare: 'flareshot', trafUs: 'traffic-usa', trafMig: 'traffic-mig', bankUs: 'bank-angle-usa', aoaMig: 'aoa-mig', altUs: 'alt-usa', altMig: 'alt-mig', stallUs: 'stall-usa', stallMig: 'stall-mig', gbreath: 'gbreath', breath: 'breath', boom: 'sonic-boom', boom1: 'sonic-boom-1', kinzhal: 'kinzhal',
    samMig: 'sam-mig', brkMig: 'brk-mig', fireMig: 'fire-mig', engMig: 'eng-dmg-mig', hydMig: 'hydro-mig', gearDmgMig: 'gear-dmg-mig', fuelOutMig: 'fuel-out-mig', lowFuelMig: 'lowfuel-mig', fireUs: 'fire-usa', gMig: 'gwarn-mig', brkUs: 'brk-usa', gUs: 'overg-usa', bingoUs: 'bingo-usa' }, REC = {};
  /* the voices that tell a Russian-built aircraft what has gone wrong with her: one at a time, in this order, each said once */
  let gOver = false; const gWarn = T => T.big ? .8 * (1 + T.pitch * T.vCorner / 9.81) : 12;      // the G warning only above 12 G; the bombers, which cannot pull that much, lower
  const TROUBLE = ['fireMig', 'engMig', 'hydMig', 'gearDmgMig', 'fuelOutMig', 'lowFuelMig', 'bingoUs'], told = new Set(); let queue = [];
  /* seconds of silence between one round and the next of the voices that go on in a loop */
  const PAUSE = { flareUs: 3, flareMig: 3, ejectMig: 2, fireUs: .6 }, pad = (b, s) => { if (!s) return b; const q = C.createBuffer(b.numberOfChannels, b.length + Math.round(s * b.sampleRate), b.sampleRate); for (let i = 0; i < b.numberOfChannels; i++) q.getChannelData(i).set(b.getChannelData(i)); return q; };
  /* a recording made quieter than the one it took the place of, brought back to the same loudness: the new whistle of the bombs is 3.7 dB under the first, the new sonic boom 4 */
  const LEVEL = { bomb: 1.53, boom: 1.5 }, level = (b, v) => { if (v) for (let i = 0; i < b.numberOfChannels; i++) { const d = b.getChannelData(i); for (let j = 0; j < d.length; j++) d[j] *= v; } return b; };
  /* one shot of a recording, as many at once as are asked for */
  const play = (k, v) => { const r = REC[k]; if (!r || !r.b) return false; const g = gain(v, OUT || master), s = C.createBufferSource(); s.buffer = r.b; s.connect(g); const e = moving(q => q(s.playbackRate, 1)); s.onended = () => { e(); g.disconnect(); }; s.start(); return true; };
  /* Doppler: the pitch of whatever comes towards us goes up, of whatever moves away down, by the speed of the one along the line between the two and that of the other. Only for the others: our aircraft, the missiles and
     bombs it let go, its wreck and what stands still (explosions) always keep their own pitch. The ear is our aircraft, not the camera: turning the view, changing it or zooming alters no sound. Without an aircraft it is
     the camera, taken as standing still.
     The pass-by view (by) is the one exception: there the ear is the camera, standing still, and our aircraft, its missiles and bombs are heard from there like all the others.
     Voices and tones of our own cabin sit next to the ear and never change. o: anything with pos and vel. SRC: what the one-shot sounds being started now come from; MV: the ones still sounding, followed until they end */
  const SOUND = 340, NIL = new THREE.Vector3(), ed = new THREE.Vector3(), MV = new Set(); let SRC = null;
  const ours = o => !!(o.owner || o.plane || o).player;
  const by = () => G.viewNow === 'passby' && G.state !== 'menu' && !!G.player && G.player.alive;
  const along = o => { const p = G.player, me = p && p.alive && G.state !== 'menu' && !by() ? p : null; ed.copy(me ? me.pos : G.camPos).sub(o.pos); const d = ed.length(); if (d < 1) return [0, 0]; ed.divideScalar(d); return [o.vel ? o.vel.dot(ed) : o.dir ? o.dir.dot(ed) * (o.speed || 0) : 0, (me ? me.vel : NIL).dot(ed)]; };      // how fast the source comes, how fast the ear goes away
  const dop = o => { if (ours(o) && !by()) return 1; const [a, b] = along(o), m = Math.max(0, a - 260, b - 260); return U.clamp((SOUND - b + m) / (SOUND - a + m), .45, 2.1); };      // m: near and beyond the speed of sound only the difference between the two is left
  const listen = () => { for (const m of MV) m.set(dop(m.o)); };
  const cents = k => 1200 * Math.log2(k), shift = (p, k) => p.setTargetAtTime(k, C.currentTime, .04);
  const moving = f => { const o = SRC; if (!o || ours(o) && !by()) return () => { }; const m = { o, set: k => f((p, base) => shift(p, base === null ? cents(k) : base * k)) }, k = dop(o); f((p, base) => { p.value = base === null ? cents(k) : base * k; }); MV.add(m); return () => MV.delete(m); };
  const from = (o, f) => { SRC = o; try { return f(); } finally { SRC = null; } };
  /* what goes off outside (explosions, sonic booms, the others' launches) is started inside outside(): it goes through one filter, sky, that closes with the canopy as the engines do (shut) */
  let OUT = null, sky = null; const outside = f => { OUT = sky && sky.f; try { return f(); } finally { OUT = null; } };
  /* on for as long as v > 0, each time from its beginning */
  const rec = (k, v, fade = .03) => { const r = REC[k]; if (!r || !r.b) return false; if (v > 0) { if (!r.s) { r.g = gain(0, master); r.s = loop(r.b); r.s.connect(r.g); } to(r.g.gain, v, fade); } else if (r.s) { const { s, g } = r; r.s = r.g = null; to(g.gain, 0, .02); s.stop(C.currentTime + .15); s.onended = () => g.disconnect(); } return true; };
  /* over and over while on; when it ends only the repetition stops: the words being said are said to the end */
  const TONES = new Set(['cerca', 'preso', 'dead', 'gbreath', 'breath']);      // the seeker's tones and the pilot's breath are not warnings: these alone stop at once
  const say = (k, on, v) => { const r = REC[k]; if (on) { if (r.s) r.s.loop = true; rec(k, v); } else if (r.s && r.s.loop) { const { s, g } = r; s.loop = false; s.onended = () => { g.disconnect(); if (r.s === s) r.s = r.g = null; }; } }, saying = k => !!REC[k].s;
  const buf = (s, f) => { const b = C.createBuffer(1, C.sampleRate * s | 0, C.sampleRate), d = b.getChannelData(0); f(d, C.sampleRate); return b; };
  /* a recording played through once; asked for again while it still sounds, it is left alone */
  const once = (k, v) => { const r = REC[k]; if (!r || !r.b) return false; if (r.s) return true; const g = r.g = gain(v, master), s = r.s = C.createBufferSource(); s.buffer = r.b; s.connect(g); s.onended = () => { g.disconnect(); if (r.s === s) r.s = r.g = null; }; s.start(); return true; };
  const loop = (b, rate = 1) => { const s = C.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = rate; s.start(); return s; };
  const gain = (v, to) => { const g = C.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const filt = (t, f, q, to) => { const b = C.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; if (to) b.connect(to); return b; };
  const osc = (t, f, to) => { const o = C.createOscillator(); o.type = t; o.frequency.value = f; o.connect(to); o.start(); return o; };
  const to = (p, v, k = .06) => p.setTargetAtTime(v, C.currentTime, k);
  const E = {}, S = {}, N = {};

  A.unlock = () => {
    if (C) { if (C.state !== 'running') C.resume(); return; }
    const X = window.AudioContext || window.webkitAudioContext; if (!X) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; C = A.ctx = matchMedia('(pointer: fine)').matches ? new X({ latencyHint: 'balanced' }) : new X();      /* a PC busy with the graphics gets a little more sound in reserve, or it crackles; phones as before */ } catch (e) { C = null; return; }
    comp = C.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5;
    /* the compressor makes everything louder and lets peaks out above full scale, which a PC cuts off square: a limiter after it holds them, just under the top (-1 dB: any lower and launches and explosions
       lose their punch), .936 takes back the gain the limiter adds by itself, and the last curve is a straight line up to .85 that bends for whatever still gets through. The two high-passes take away the deep rumble no speaker of ours can play */
    const lim = C.createDynamicsCompressor(), cut = C.createWaveShaper(), sub = filt('highpass', 45, .54, comp); lim.threshold.value = -1; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .002; lim.release.value = .12;
    cut.curve = Float32Array.from({ length: 4097 }, (_, i) => { const x = (i / 2048 - 1) * 2, a = Math.abs(x); return Math.sign(x) * (a < .85 ? a : .85 + .13 * Math.tanh((a - .85) / .13)); });
    comp.connect(lim); const half = gain(.5, cut); lim.connect(gain(.936, half)); cut.connect(C.destination);
    master = gain(A.vol, filt('highpass', 45, 1.31, sub));
    white = buf(2, d => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
    brown = buf(4, d => { let v = 0; for (let i = 0; i < d.length; i++) { v = (v + (Math.random() * 2 - 1) * .035) * .997; d[i] = v * 3.2; } for (let i = 0; i < 3000; i++) { const t = i / 3000; d[i] = d[i] * t + d[d.length - 3000 + i] * (1 - t); } });
    sky = { g: gain(1, master) }; sky.f = filt('lowpass', 20000, .3, sky.g);
    /* engine bed */
    E.out = gain(0, master); E.lp = filt('lowpass', 5000, .3, E.out);
    E.roar = gain(0, E.lp); E.roarF = filt('bandpass', 420, .7, E.roar); loop(white).connect(E.roarF);
    E.rum = gain(0, E.lp); loop(brown).connect(E.rum);
    E.whine = gain(0, E.lp); E.o1 = osc('triangle', 1200, E.whine); E.o2 = osc('sine', 1815, E.whine);
    E.prop = gain(0, E.lp); const pf = filt('lowpass', 520, 1, E.prop); E.p1 = osc('sawtooth', 82, pf); E.p2 = osc('sawtooth', 84.6, pf);
    E.wind = gain(0, E.lp); const wf = filt('highpass', 1700, .4, E.wind); loop(white, .8).connect(wf);
    /* rotor: ten blade slaps a second, speeded up or slowed down to suit the machine */
    const slap = buf(1, (d, sr) => { const T = sr / 10; let lp = 0; for (let i = 0; i < d.length; i++) { const p = i % T, t = p / sr; lp += ((Math.random() * 2 - 1) - lp) * .22; d[i] = Math.sin(t * U.TAU * (88 - t * 340)) * Math.exp(-t * 34) * .95 + lp * Math.exp(-t * 46) * 1.5 + lp * .16; } });
    E.rot = gain(0, master); E.rotF = filt('lowpass', 1500, .5, E.rot); E.rotS = loop(slap); E.rotS.connect(E.rotF);
    /* seeker */
    S.out = gain(0, master); S.src = osc('triangle', 700, filt('lowpass', 2600, .5, S.out));
    /* until the recordings have arrived, or if they never do, a clean note stands in for the heat seekers (never noise: it sounds like a broken speaker).
       Opened by double click on a PC (file://) the browser refuses to read audio/: there the same recordings come from pc/suoni.js, written by strumenti/versione.py and never loaded from the site */
    const local = location.protocol === 'file:' && new Promise((ok, no) => { const e = document.createElement('script'); e.src = 'pc/suoni.js'; e.onload = ok; e.onerror = no; document.head.append(e); }),
      bytes = f => local ? local.then(() => Uint8Array.from(atob(window.SUONI[f]), c => c.charCodeAt(0)).buffer) : fetch('audio/' + f + '.wav').then(q => { if (!q.ok) throw 0; return q.arrayBuffer(); });
    for (const k in FILE) { const r = REC[k] = {}; bytes(FILE[k]).then(b => new Promise((ok, no) => { const q = C.decodeAudioData(b, ok, no); if (q && q.then) q.then(ok, no); })).then(b => { r.b = pad(level(b, LEVEL[k]), PAUSE[k]); }).catch(() => { /* no file */ }); }
    /* the radar missile has its target: one steady, clean note and nothing else, for as long as it holds */
    S.tone = gain(0, master); { const l = filt('lowpass', 3600, .5, S.tone); S.to = osc('triangle', 1175, l); }
    /* guns: one loop per calibre, opened and closed with a gain */
    const mkGun = (rate, low, dec) => buf(1, (d, sr) => { const T = sr / rate; for (let i = 0; i < d.length; i++) { const p = i % T, e = Math.exp(-p / sr * dec); d[i] = ((Math.random() * 2 - 1) * e * .8 + Math.sin(p / sr * U.TAU * low) * e * .7); } });
    for (const [k, b, f] of [['vulcan', mkGun(100, 130, 240), 2600], ['gsh', mkGun(57, 85, 120), 1900], ['quad', mkGun(38, 110, 140), 2100], ['mini', mkGun(66, 150, 330), 3200], ['gau', mkGun(65, 62, 95), 1700], ['chain', mkGun(10, 58, 95), 1800]]) { const g = gain(0, master), l = filt('lowpass', f, .6, g); const s = loop(b); s.connect(l); N[k] = { g, l, f, s, v: 0 }; }
    /* missile warning */
    S.warn = gain(0, master); S.wo = osc('square', 1450, filt('lowpass', 3200, .6, S.warn));
    if (C.state !== 'running') C.resume();
  };
  A.setVol = v => { A.vol = v; U.save('vol', v); if (C) to(master.gain, A.muted ? 0 : v, .03); };
  A.mute = m => { A.muted = m; if (C) to(master.gain, m ? 0 : A.vol, .05); };

  /* one-shot noise burst */
  const burst = (b, dur, f0, f1, vol, type = 'lowpass', q = .5, when = 0, rate = 1) => {
    if (!C || voices > 26) return; voices++;
    const t = C.currentTime + when, s = C.createBufferSource(), g = gain(0, OUT || master), f = filt(type, f0, q, g);
    s.buffer = b; s.playbackRate.value = rate; s.connect(f); s.loop = true;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    const e = moving(k => { k(s.playbackRate, rate); k(f.detune, null); });
    s.start(t, Math.random() * 1.5); s.stop(t + dur + .05); s.onended = () => { voices--; e(); g.disconnect(); };
  };
  const blip = (f, dur, vol, type = 'square', when = 0, f2) => {
    if (!C) return; const t = C.currentTime + when, o = C.createOscillator(), g = gain(0, master); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .005); g.gain.setValueAtTime(vol, t + dur * .7); g.gain.linearRampToValueAtTime(0, t + dur); o.connect(g); o.start(t); o.stop(t + dur + .02); o.onended = () => g.disconnect();
  };
  const ear = (x, y, z) => { const d = Math.hypot(x - G.camPos.x, y - G.camPos.y, z - G.camPos.z); return [d, 1 / (1 + (d / 420) ** 1.35)]; };
  let last = 0;
  const still = (x, y, z, f) => outside(f);      // what stands still (explosions, splashes, guns on the ground) has no Doppler
  A.boom = (x, y, z, s) => { if (C) still(x, y, z, () => boom(x, y, z, s)); };
  const boom = (x, y, z, s) => {
    if (!C) return; const [d, g] = ear(x, y, z), v = g * Math.min(1.5, .55 + s * .4); if (v < .012) return;
    const now = C.currentTime; if (now - last < .035 && v < .5) return; last = now;
    const w = Math.min(3.2, d / 340); burst(brown, 1.1 + s * .6, U.lerp(1500, 260, Math.min(1, d / 4000)), 60, v * 1.5, 'lowpass', .4, w); if (d < 1400) burst(white, .28, 3800, 300, v * .5, 'lowpass', .3, w);
  };
  /* something heavy going into the sea: a dull thump, then the water falling back */
  A.splash = (x, y, z, s) => { if (C) still(x, y, z, () => splash(x, y, z, s)); }; const splash = (x, y, z, s) => { const [d, g] = ear(x, y, z), v = g * Math.min(1.4, .6 + s * .25); if (v < .012) return; const w = Math.min(3.2, d / 340); burst(brown, .7, 240, 45, v * 1.6, 'lowpass', .6, w); burst(white, 1.1, 1900, 350, v * .55, 'lowpass', .3, w + .05); burst(white, 2.4, 900, 260, v * .22, 'bandpass', .5, w + .5); };
  A.nuke = (x, y, z) => { if (C) still(x, y, z, () => nuke(x, y, z)); }; const nuke = (x, y, z) => { const d = ear(x, y, z)[0], w = Math.min(16, d / 340), k = U.clamp(1.4 - d / 14000, .4, 1.3); burst(white, 1.6, 5000, 70, .9 * k, 'lowpass', .3, w); burst(brown, 9, 420, 34, 2.2 * k, 'lowpass', .5, w); burst(brown, 14, 160, 28, 1.4 * k, 'lowpass', .6, w + .8, .6); };
  A.launch = far => { burst(white, 1.7, 2600, 240, far ? .12 : .5, 'bandpass', .6); burst(brown, .5, 900, 100, far ? .1 : .6); };
  /* a missile going off the rails: air to air (a helicopter's Stinger and Igla too) one of the two recorded launches, the LGM and a helicopter's guided missiles its own (the drop, then the motor half a second later), the Kinzhal its own too (let go at .4 s, the motor at .8: Z.DROP), the rest synthesised */
  A.missile = (m, far) => { if (C) from(m, () => far ? outside(() => shoot(m, far)) : shoot(m, far)); };
  const shoot = (m, far) => {
    if (m.k === 'r77' && !far) once('r77', .85);      // the voice of the player's R-77, with a lock or without
    if (m.W.cam && play('laser', far ? .16 : .75) || m.W.hyper && play('kinzhal', far ? .3 : .95)) return;
    const o = !m.sam && m.owner && m.owner.T; if (o && o.heli && m.W.kind === 'agm' && play('laser', far ? .16 : .75)) return;      // a helicopter's guided missiles sound like the LGM
    const air = o && (m.W.kind === 'ir' || m.W.kind === 'radar' && !o.heli); if (!(air && play(Math.random() < .5 ? 'launch1' : 'launch2', far ? .16 : .75))) A.launch(far);
  };
  /* the whistle of the player's falling bombs (all but LGB, JDAM, AGM-62 and KAB-500T). fischio-loop.wav is one steady note that repeats without a seam: only the code makes it sink.
     Each bomb keeps its own pitch (scarto) and the height it was let go from (ySgancio). Twelve at the most whistle at once, picked at random; one source for each voice, started once
     and never again as long as the voice stays on its bomb. When a bomb lands its voice goes to another one still in the air.
     The sound comes from the bomb: fainter the farther it is, nothing from HEAR metres on (a voice is only given to a bomb near enough to be heard) */
  const MDAY = 100, VOCI = 12, HEAR = 1000, WH = [], near = o => U.clamp(1 - o.pos.distanceTo(G.camPos) / HEAR, 0, 1), sings = o => o.owner && o.owner.player && !o.rocket && (o.W.kind === 'bomb' || o.W.kind === 'nuke' || o.W.gps && !o.W.cruise && o.k !== 'gbu31');
  A.dropped = o => { o.scarto = .92 + Math.random() * .16; o.ySgancio = o.pos.y; };
  const pitch = o => {
    if (o.scarto === undefined) A.dropped(o); const ySuolo = G.W.ground(o.pos.x, o.pos.z) + (o.k === 'nuke' ? 360 : 0);      // the atomic bomb goes off above the ground
    o.caduta = Math.max(o.caduta || 0, U.clamp((o.pos.y - o.ySgancio) / Math.min(-1, ySuolo - o.ySgancio), 0, 1)); return o.scarto * (o.k === 'nuke' || o.k === 'gbu43' ? 2 / 3 : 1) * Math.pow(.5, o.caduta);      // never back up, when the bomb passes over a valley
  };
  const hush = q => { to(q.g.gain, 0, .03); q.s.stop(C.currentTime + .2); };
  const whistle = paused => {
    const r = REC.bomb; if (!r || !r.b) return; for (let i = WH.length - 1; i >= 0; i--) if (!G.bombs.includes(WH[i].o) && !G.missiles.includes(WH[i].o) || !near(WH[i].o)) { hush(WH[i]); WH.splice(i, 1); }
    if (!paused && WH.length < VOCI) {
      const wait = []; for (const l of [G.bombs, G.missiles]) for (const o of l) if (sings(o) && near(o) && !WH.some(q => q.o === o)) wait.push(o);
      while (wait.length && WH.length < VOCI) { const o = wait.splice(Math.random() * wait.length | 0, 1)[0], g = gain(0, master), s = C.createBufferSource(); s.buffer = r.b; s.loop = true; s.playbackRate.value = pitch(o); s.connect(g); s.onended = () => g.disconnect(); s.start(0, Math.random() * r.b.duration); WH.push({ o, g, s }); }
    }
    for (const q of WH) { to(q.g.gain, paused ? 0 : .3 / Math.sqrt(WH.length) * near(q.o), .03); to(q.s.playbackRate, pitch(q.o), .03); }
  };
  A.release = () => { burst(brown, .16, 500, 120, .35); blip(170, .05, .08, 'triangle'); };
  A.hit = () => { burst(white, .13, 900, 240, .5, 'bandpass', 3); blip(U.rand(180, 320), .06, .12, 'sawtooth'); };
  A.tick = () => burst(white, .05, 3000, 1200, .12, 'bandpass', 2);
  A.flare = () => { if (!C || play('flare', .6)) return; burst(white, .5, 1400, 500, .22, 'bandpass', .8); };
  A.click = () => blip(660, .035, .06, 'square');
  A.deny = () => { blip(196, .09, .09); blip(165, .13, .09, 'square', .1); };
  A.sel = () => { blip(520, .03, .06); blip(780, .04, .06, 'square', .045); };
  /* the radar holds an enemy: three rising notes, heard over everything. And the blip of a radar sweeping over us, each time its line comes up */
  A.locked = () => [880, 1175, 1568].forEach((f, i) => { blip(f, .09, .13, 'square', i * .1); blip(f * 2, .09, .04, 'sine', i * .1); });
  A.scan = () => { if (!C) return; const r = REC.scan; if (!r || !r.b) { blip(1900, .035, .045, 'triangle'); blip(1500, .05, .045, 'triangle', .05); return; } const g = gain(.3, master), s = C.createBufferSource(); s.buffer = r.b; s.connect(g); s.onended = () => g.disconnect(); s.start(); };
  /* the player's radar has taken an aircraft: once, the F-16 with its own recording, the MiGs and Sukhois with theirs. False: this aircraft has none */
  A.radarLock = p => !!C && (p.T.base === 'f16' ? once('lockF16', .8) : !p.west && once('lockMig', .75));
  /* the air brake put out in flight: once each time, American aircraft and MiG, Su, Tu each with their own voice */
  A.airbrake = p => !!C && !p.ground && once(p.west ? 'brkUs' : 'brkMig', .8);
  /* a control surface or the engine of a USAF aircraft has been hit: once each time */
  A.broken = p => !!C && p.west && !p.T.heli && once('broken', .85);
  A.notch = () => { blip(240, .025, .09, 'triangle'); burst(white, .03, 2600, 900, .1, 'bandpass', 2); };
  A.servo = (secs = 1.5) => { blip(96, secs, .05, 'sawtooth', 0, 124); burst(white, secs, 700, 1100, .06, 'bandpass', 2); burst(brown, .16, 600, 120, .5, 'lowpass', .5, secs); };
  A.rocket = (far, o) => { if (C) from(o || null, () => far ? outside(() => rocket(far)) : rocket(far)); }; const rocket = far => { burst(white, .75, 3400, 420, far ? .1 : .42, 'bandpass', .7); burst(brown, .22, 900, 130, far ? .08 : .5); };
  A.eject = () => { burst(white, .3, 6000, 500, .6); burst(brown, .8, 1600, 70, 1.1); burst(white, 1.5, 2600, 500, .5, 'bandpass', .6, .16); };
  /* off the catapult, together with the word AIRBORNE */
  A.airborne = () => { if (C) play('airborne', .9); };
  A.cat = () => { burst(white, 2.2, 1500, 5200, .5, 'bandpass', .5); burst(brown, 2, 260, 900, 1.1); burst(brown, .4, 1300, 100, 1.2, 'lowpass', .5, 2.3); };
  /* a wire running out under load, and the double crack of an aircraft going through the speed of sound */
  A.wire = () => { burst(white, 1.5, 2600, 500, .5, 'bandpass', 4); burst(brown, .5, 900, 90, 1.3); burst(brown, 1.9, 420, 120, .8); };
  /* two bangs. sonic: the one that comes to us from outside (the others', and ours heard from the pass-by camera), one or the other of Vincenzo's two recordings, by chance, the synthesised one if the files are missing. sonicOwn: going through Mach 1 in the aircraft we fly, the synthesised one of before */
  A.sonic = v => { if (!C) return; const l = ['boom', 'boom1'].filter(k => REC[k] && REC[k].b), k = l[Math.random() * l.length | 0]; outside(() => { if (k) play(k, Math.min(1.3, v * 1.15)); else synthBoom(v); }); };
  A.sonicOwn = () => { if (C) outside(() => synthBoom(1)); };
  const synthBoom = (v, w = 0) => { for (const d of [0, .13]) { burst(brown, .8, 1500, 45, 3 * v, 'lowpass', .8, w + d); burst(white, .16, 5200, 500, 1.3 * v, 'lowpass', .5, w + d); } burst(brown, 3.8, 300, 35, 2 * v, 'lowpass', .6, w + .18); burst(brown, 2.6, 130, 30, 1.4 * v, 'lowpass', .7, w + .5, .6); };
  /* a pilot without a parachute reaching the ground: a dull blow and something wet */
  A.splat = () => { burst(brown, .22, 420, 60, 2.6); burst(white, .3, 1500, 240, .55, 'bandpass', .8, .03); for (let i = 0; i < 5; i++) burst(white, .07, 900 + i * 170, 300, .2, 'bandpass', 3, .12 + i * .06); };
  A.chute = () => { burst(brown, .4, 1300, 160, .9); for (let i = 0; i < 4; i++) burst(white, .16, 900, 300, .16, 'bandpass', 1, .22 + i * .13); };
  let laa = 0; A.aaa = (x, y, z, light) => { if (C) still(x, y, z, () => aaa(x, y, z, light)); }; const aaa = (x, y, z, light) => { const [d, g] = ear(x, y, z), now = C.currentTime; if (g < .02 || now - laa < .07) return; laa = now; const w = Math.min(3, d / 340); if (light) burst(white, .26, 1700, 500, g * .5, 'bandpass', .8, w); else { burst(brown, .4, 1500, 90, g * 1.5, 'lowpass', .5, w); burst(white, .1, 3000, 700, g * .4, 'bandpass', .7, w); } };
  A.tock = n => blip(n > 1 ? 440 : 660, .09, .1);
  A.radio = () => { burst(white, .07, 2200, 1700, .16, 'bandpass', 1.4); burst(white, .1, 1900, 1500, .1, 'bandpass', 1.4, .32); };
  A.win = () => [392, 494, 587, 784].forEach((f, i) => blip(f, .22, .1, 'square', i * .16));
  A.lose = () => [330, 294, 247, 196].forEach((f, i) => blip(f, .28, .1, 'square', i * .2));

  /* what flies past: the three loudest of the other aircraft with an engine running and of the missiles with their motor burning, each with its voice (engine, propellers, turbine), louder behind the nozzle than in front of it.
     Whoever comes faster than sound is not heard until it has gone by */
  /* shut: how much the cabin closes us off from the sounds outside, 1 in the cockpit with the canopy closed and in the laser, TV and GUN cameras, 0 from outside or with the canopy open (p.lid, 08-plane). veil: a filter between open air and closed cabin */
  const veil = (out, inn, k) => out * Math.pow(inn / out, k);
  /* Faster than sound: an aircraft is not heard until the cone it drags behind has reached the ear, a little after it has gone by; then its bang, and after it the noise. The others always, ours only in the pass-by view, where the ear is the
     camera. a.sb: 'sub' slower than sound, true the cone has not got here, false we are inside it; nothing after the ear has jumped, so that the jump itself makes no bang. a.mute: silent for now */
  let wasBy = false; const rel = new THREE.Vector3();
  const cones = p => {
    const b = by(), jump = b !== wasBy || G.passby.cut; wasBy = b; const me = p && p.alive && G.state !== 'menu' && !b ? p : null, ear0 = me ? me.pos : G.camPos;
    for (const a of G.planes) {
      if (jump) a.sb = undefined; a.mute = false;
      if (!a.alive || a.T.heli || a === p && !b) { a.sb = undefined; continue; }
      if (!(a.mach > 1)) { a.sb = 'sub'; continue; }
      rel.copy(ear0).sub(a.pos); const d = rel.length(), x = rel.dot(a.vel) / (a.vel.length() || 1), side = Math.sqrt(Math.max(0, d * d - x * x)), out = !(-x > side * Math.sqrt(a.mach * a.mach - 1));
      if (!out && (a.sb === true || a.sb === 'sub') && d < 6000 && !(G.time - a.sbT < 4)) { a.sbT = G.time; const v = 1.3 / (1 + (d / 450) ** 1.5);      // right beside us the whole bang; half of it at 450 m, a quarter at 950, a distant thud from 3 km
        A.sonic(a === p ? 1.3 : v); if (b || v > .7) G.shake = Math.min(1.6, G.shake + v * .7); if (a === p && navigator.vibrate) try { navigator.vibrate(120); } catch (e) { /* not allowed here */ } }
      a.sb = out; a.mute = out;
    }
  };
  const PASS = [], pass = (p, dt, paused, shut) => {
    const l = []; if (!paused) {
      for (const a of G.planes) if ((a !== p || by()) && a.alive && !a.T.heli && a.rpm > .1) l.push([a, a.T.big ? 260 : 150, 1]);
      for (const m of G.missiles) if (m.t > 1.2 && !m.out && m.pos) l.push([m, 70, .7]);
      for (const q of l) { const o = q[0], d = o.pos.distanceTo(G.camPos), [a] = d < 2500 ? along(o) : [0], f = o.f || o.dir; q[3] = d > 2500 || o.mute || !o.T && a > SOUND && (by() || !ours(o)) ? 0 : q[2] / (1 + (d / q[1]) ** 1.7) * (f ? .7 - .3 * U.clamp(f.dot(ed), -1, 1) : .7); }
    }
    l.sort((a, b) => b[3] - a[3]); const top = l.slice(0, 3).filter(q => q[3] > .012);
    for (const v of PASS) { const q = top.find(t => t[0] === v.o); if (q) { v.w = q[3]; v.new = false; top.splice(top.indexOf(q), 1); } else if (v.o) { v.o = null; v.t = .25; to(v.out.gain, 0, .05); } else v.t -= dt; }
    for (const q of top) { let v = PASS.find(v => !v.o && v.t <= 0); if (!v) { if (PASS.length > 2) continue; v = { t: 0 }; v.out = gain(0, master); v.lp = filt('lowpass', 5200, .3, v.out); v.roar = gain(0, v.lp); v.rf = filt('bandpass', 420, .7, v.roar); loop(white).connect(v.rf); v.rum = gain(0, v.lp); v.rs = loop(brown); v.rs.connect(v.rum); v.whine = gain(0, v.lp); v.o1 = osc('triangle', 1200, v.whine); v.o2 = osc('sine', 1815, v.whine); v.prop = gain(0, v.lp); v.p1 = osc('sawtooth', 82, filt('lowpass', 520, 1, v.prop)); PASS.push(v); } v.o = q[0]; v.w = q[3]; v.new = true; }
    const cut = G.passby.cut; G.passby.cut = false; for (const v of PASS) if (v.o) {
      if (cut) v.new = true;      // the pass-by camera has jumped: the new pitch at once, without sliding there
      const o = v.o, T = o.T && o.rpm !== undefined ? o.T : null, thr = T ? (o.thr || 0) * o.rpm : 1, ab = T && o.ab ? 1 : 0, k = dop(o), s = v.new ? .001 : .04, tone = T ? T.tone || 1 : 1; to(v.out.gain, v.w * U.lerp(1, .55, shut), v.new ? .08 : .05); to(v.lp.frequency, veil(5200, 1500, shut), .1);
      to(v.roar.gain, T ? T.props ? .12 : .3 + thr * .5 + ab * .4 : 1, .06); to(v.rf.frequency, (T ? 260 + thr * 420 * tone + ab * 160 : 1100) * k, s); to(v.rum.gain, T ? .6 + thr * .7 + ab * .9 : .5, .06); to(v.rs.playbackRate, k, s);
      to(v.whine.gain, T && !T.props ? .035 : 0, .06); to(v.o1.frequency, (620 + thr * 1500) * (.6 + tone * .5) * k, s); to(v.o2.frequency, (930 + thr * 2260) * (.6 + tone * .5) * k, s); to(v.prop.gain, T && T.props ? .5 : 0, .06); to(v.p1.frequency, (66 + thr * 24) * k, s);
    }
  };
  /* continuous sounds, called once per frame with the player's aircraft (or null) */
  let beep = 0, wb = 0, down = false, puT = 0, flT = 0, gearUp = false, lkT = 0, miT = 0, bkT = 0, stT = 0, high = 0, gbT = 0, puff = false, who = null; const close = new Set();
  A.update = (p, dt, paused) => {
    if (!C) return;
    const live = p && p.alive && !paused, T = p && p.T, rpm = live ? p.rpm : 0, thr = live ? p.thr * rpm : 0, ab = live && p.ab ? 1 : 0, v = live ? U.clamp(p.speed / 400, 0, 1.2) : 0, shut = !live ? 0 : G.viewNow === 'cabina' ? 1 - (p.lid || 0) : G.viewNow === 'laser' || G.viewNow === 'tv' || G.viewNow === 'mirino' ? 1 : 0, me = p && !p.alive && !paused ? G.me : null, fall = p && !p.alive && !paused && !me && p.wreck && !p.wreck.done && !p.wreck.idle ? p.wreck : null, heli = live && T.heli, gr = live && p.ground && !heli ? U.clamp(p.speed / 70, 0, 1) : 0;
    to(sky.f.frequency, veil(20000, 900, shut), .05); to(sky.g.gain, U.lerp(1, .55, shut), .05);
    if (!paused) { listen(); cones(p); } pass(p, dt, paused, shut);
    /* shot down or out on the seat: every warning of the aircraft stops at once, in the middle of a word too */
    if (!paused) { const d = !!p && !p.alive; if (d && !down) for (const k in REC) if (k !== 'mayday') rec(k, 0); down = d; }
    const far = live && by();      // pass-by: our engine is one of those that go past (pass), not the one we sit on
    to(E.out.gain, far ? 0 : live ? U.lerp(.62, .5, shut) : fall ? .6 : me ? .5 : 0, .12); to(E.lp.frequency, veil(6500, 1500, shut));
    if (live) {
      const sp = .25 + .75 * rpm, bk = p.brk * U.clamp(v * 1.6, 0, 1);   // spool speed, air-brake buffet
      const spool = live && rpm < .98 && p.eng ? .02 * U.smooth(0, .2, rpm) : 0;
      to(E.roar.gain, (heli ? .05 : T.props ? .05 : .07 + thr * .16 + ab * .2) * rpm + bk * .06); to(E.roarF.frequency, (260 + thr * 420 * T.tone + ab * 160) * sp);
      to(E.rum.gain, (T.big ? .42 : heli ? .1 : .2) * (.4 + thr * .6) * rpm + ab * .55 + bk * (.13 + .1 * Math.random()) + gr * (.26 + .22 * Math.random())); to(E.whine.gain, (T.props ? .004 : heli ? .013 : .012 + .012 * T.tone) * U.smooth(.02, .3, rpm) + spool); to(E.o1.frequency, (620 + thr * 1500) * (.6 + T.tone * .5) * sp); to(E.o2.frequency, (930 + thr * 2260) * (.6 + T.tone * .5) * sp);
      to(E.prop.gain, T.props ? (.2 + thr * .16) * U.smooth(.02, .4, rpm) : 0); to(E.p1.frequency, (66 + thr * 24) * sp); to(E.p2.frequency, (68.4 + thr * 24.8) * sp); to(E.wind.gain, v * v * .05 + (p.gload > 4 ? .05 : 0) + v * (1 - rpm) * .07);
    } else if (me) { const f = me.ph === 'fall' || me.ph === 'seat' ? .09 : me.ph === 'chute' ? .022 : .006; to(E.whine.gain, 0); to(E.roar.gain, f * .5); to(E.roarF.frequency, 420); to(E.rum.gain, f * 1.5); to(E.prop.gain, 0); to(E.wind.gain, f * (.8 + .4 * Math.random())); }
    else if (fall) {                                    // the burning wreck roars and its pitch sinks all the way down
      const t = U.clamp(fall.t / 8, 0, 1); to(E.whine.gain, .016); to(E.o1.frequency, 980 - 520 * t); to(E.o2.frequency, 1470 - 780 * t); to(E.roar.gain, .1 + .07 * Math.random()); to(E.roarF.frequency, 560); to(E.rum.gain, .3 + .25 * Math.random()); to(E.prop.gain, 0); to(E.wind.gain, .05 + t * .06);
    }
    { let w = 0, hz = 10.7, who = null; if (!paused) for (const a of G.planes) if (a.alive && a.T.heli) { const g = (a === p && !far ? U.lerp(.72, .6, shut) : ear(a.pos.x, a.pos.y, a.pos.z)[1] * .9) * U.smooth(.08, .7, a.rpm); if (g > w) { w = g; who = a; hz = a.T.heli.main[4] * a.T.heli.main[3] / U.TAU * Math.max(.25, a.rpm); } } to(E.rot.gain, w, .1); to(E.rotS.playbackRate, hz / 10 * (who ? dop(who) : 1), .05); to(E.rotF.frequency, heli ? veil(1500, 800, shut) : 1100); }
    /* seeker */
    const k = live && !(p.weapon && p.weapon.W.gps) ? p.seek : null, st = k ? k.state : 0,      // coordinates (JDAM, MOAB) make no sound: only the touch on the map does
       ir = k && k.kind === 'ir', rad = k && (k.kind === 'radar' || k.kind === 'agm');
    let g = 0, f = 700;
    /* HEATSEEKER DEAD: from the shot of a heat seeker that had its target until it gets there (or loses it) */
    const dead = live && G.missiles.some(m => m.locked && m.owner === p && m.target && !m.fooled && !m.out); rec('dead', dead ? .9 : 0);      // while it plays the LOCK tone keeps quiet
    /* two sounds and no more: one while it searches, the other once it holds the target */
    const own = rec('cerca', ir && st !== 3 ? .5 : 0); rec('preso', ir && st === 3 && !dead ? .75 : 0);
    if (!own && ir) { if (st === 3) { g = .22; f = 1400; } else g = st ? .16 : .1; }
    if (st === 3 && !far) to(E.out.gain, .42, .08);              // the engine steps back so the lock is unmistakable
    to(S.out.gain, g, st === 3 ? .015 : .05); to(S.src.frequency, f, .01);
    /* radar: short beeps that hurry up while it is taking the target, then the steady note */
    { const L = live && p.lock; beep -= dt; if (L && p.lockT < G.ACQ && !(rad && st === 2) && beep <= 0) { beep = U.lerp(.3, .12, p.lockT / G.ACQ); blip(980, .05, .05); } }
    /* somebody's radar holds us, or a radar missile is coming: kept up for half a second, so that it does not stutter when the beam is cut for an instant */
    { const air = live && !heli && !p.ground, us = p && p.west; lkT = !air ? 0 : G.rwr.some(q => q.lock) ? .5 : lkT - dt; miT = !air ? 0 : G.missiles.some(m => m.target === p && !m.fooled && m.W.kind === 'radar') ? .5 : miT - dt;
      say('mig', !us && (lkT > 0 || miT > 0), .3); 
      /* MISSILE ALARM: once for each missile sent at us and nobody else, when its circle comes up on the all-round set or when an aircraft sends a radar missile */
      let shot = false, sting = false, sam = false, air2 = false; for (const l of G.launches) if (!l.rung) { l.rung = true; if (p && l.to === p) { if (us) shot = true; else if (l.m.k === 'chap') sting = true; else if (l.m.W.kind === 'radar') sam = true; } }
      /* from an aircraft: a radar missile; on the Russian-built ones a heat seeker too */
      for (const m of G.missiles) if (!m.rung && !m.sam && m.target === p && (m.W.kind === 'radar' || !us && m.W.kind === 'ir')) m.rung = air2 = true;
      /* Russian-built aircraft, MiG, Su and Tu alike: a radar SAM sent at us is SAM MIG and a Stinger is STINGER, the MiG-21 too; the voice of the missile warning is only for a missile from an aircraft, radar or heat seeker */
      if (air && !us) { if (sting) once('stinger', .8); if (sam) once('samMig', .85); if (air2) once('migMissile', .75); }
      if (air && us && (shot || air2)) once('usMissile', .45); say('usLock', us && lkT > 0, .45); }      // the other one goes on for as long as a radar holds us, missile or no missile
    if (rad && st === 2 && beep <= 0) { beep = U.lerp(.3, .12, U.clamp(k.t / Math.max(.2, (p.weapon ? p.weapon.W.lock : 1) * (p.lockK || 1)), 0, 1)); blip(980, .05, .05); }
    /* the F-16: TWS LOCK for as long as the radar holds, TWS LAUNCH in its place from the moment an AIM-120 leaves with a full LOCK (m.held) until it gets there (or misses), whatever the radar does; never for one sent without a LOCK. The steady note is not for it */
    const f16 = live && p.T.base === 'f16' && !!REC.twsLock.b, tws = f16 && p.lock && p.lockT >= G.ACQ, gone = f16 && G.missiles.some(m => m.owner === p && m.W.active && m.held && !m.out && !m.fooled); if (gone && saying('twsLock')) rec('twsLock', 0); say('twsLock', tws && !gone && !saying('twsShot'), .4); say('twsShot', gone, .4);
    to(S.tone.gain, rad && st === 3 && !f16 ? .17 : 0, .015);
    /* MISSILE WARNING: the beep of an incoming missile, from 3 nm, faster as it closes */
    const m = live ? p.threat : 0, cm = live && !!p.T.flares; wb -= dt; if (m > 0 && m <= 3 * 1852 && wb <= 0) { wb = U.clamp(m / 4200, .09, .5); blip(1480, wb * .5, .085); }
    /* with it, the voice that calls for flares: one for the USAF, one for VPAF and Iraq; three seconds of silence between rounds */
    flT = m > 0 && m <= 3 * 1852 ? .5 : live ? flT - dt : 0; say('flareUs', flT > 0 && cm && p.west, .7); say('flareMig', flT > 0 && cm && !p.west, .7);
    /* GEAR WARNING, VPAF and Iraq: from the speed limit with the wheels out, over and over until they are pulled up (or she is on the ground, or well below the limit again) */
    if (!paused) { const out = live && !heli && !p.ground && !p.west && p.gearDn; if (!out || p.speed < T.vGear * .9) gearUp = false; else if (p.speed >= T.vGear * .985) gearUp = true; } say('gearMig', gearUp && live, .75);
    /* PULL UP: over and over for as long as the warning is up (kept half a second, so that it does not start again at every flicker); one voice for the USAF, another for VPAF and Iraq */
    const air = live && !p.ground, us = p && p.west; puT = air && G.pullUp(p) ? .5 : air ? puT - dt : 0;
    /* BANK ANGLE in its place while those words are up: its own voice for the USAF, AOA for VPAF and Iraq, said again until the wings come back */
    bkT = air && G.bankAngle(p) ? .5 : air ? bkT - dt : 0; const pull = us ? 'pullUs' : 'pullMig', tilt = us ? 'bankUs' : 'aoaMig'; if (bkT > 0 && !saying(pull)) once(tilt, .75);      // neither is ever cut short: the other one waits for the end of the words
    for (const k of ['pullUs', 'pullMig']) say(k, k === pull && puT > 0 && bkT <= 0 && !saying(tilt), .75);
    /* STALL: over and over until the stall is over */
    stT = air && p.stalling ? .25 : air ? stT - dt : 0; say('stallUs', stT > 0 && us, .7); say('stallMig', stT > 0 && !us, .7);
    if (p !== who || !p || !p.alive) { who = p; high = 0; puff = false; close.clear(); told.clear(); queue = []; }
    /* ALT: once, on coming down to where GND shows on the glass (at least two seconds above it before it is said again) */
    if (live) { if (p.agl >= G.GND) high += dt; else { if (high > 2 && air) once(us ? 'altUs' : 'altMig', .75); high = 0; } }
    /* TRAFFIC: another aircraft in flight, friend or foe, nearer than 50 m: once for each approach (it has to get 75 m away first) */
    if (!air) { if (!paused) close.clear(); } else for (const a of G.planes) if (a !== p) { const d = a.alive && !a.ground ? a.pos.distanceTo(p.pos) : 1e9; if (d > 75) close.delete(a); else if (d < 50 && !close.has(a)) { close.add(a); once(us ? 'trafUs' : 'trafMig', .8); } }
    /* engine hit: the alarm fills the cabin, loud at first, then it keeps going underneath */
    /* and it is heard from outside too, by whoever is within MDAY metres of an aircraft that is giving it: ours after the pilot has left it, the others'. The nearest one counts, fainter the farther it is */
    { let v = live && p.mayday && !p.ground ? (p.mdT < 9 ? .5 : .2) * U.lerp(.9, 1.25, shut) : 0; let src = null; const from = (q, o) => { const w = .6 * U.clamp(1 - q.distanceTo(G.camPos) / MDAY, 0, 1); if (w > v) { v = w; src = o; } };
      if (!paused) { for (const a of G.planes) if (a !== p && a.alive && a.mayday && !a.ground) from(a.pos, a); if (me && p.wreck && !p.wreck.done) from(p.wreck.pos || p.pos, p.wreck.pos ? p.wreck : p); }
      if (v > 0) { say('mayday', true, v); if (REC.mayday.s) to(REC.mayday.s.playbackRate, src ? dop(src) : 1, .04); } else if (live || paused) say('mayday', false); else rec('mayday', 0); }
    /* blackout and redout: GBREATH over and over for as long as it lasts (kept half a second, so that it does not start again at every flicker); then it stops and BREATH goes on in its place, over and over, until the next one or the end of this aircraft's flight */
    gbT = !live ? 0 : G.strain !== 0 ? .5 : gbT - dt; if (gbT > 0) puff = true; rec('gbreath', gbT > 0 ? .85 : 0); rec('breath', live && puff && gbT <= 0 ? .85 : 0);
    say('ejectMig', live && p.mayday && (p.doom || p.dmg.fire > 0) && !p.ground && !heli && !p.west, .8);      // and on their aircraft the voice that says to get out, two seconds between rounds
    say('fireUs', live && p.mayday && p.dmg.fire > 0 && !heli && p.west, .85);      // American aircraft: FIRE over and over, for as long as the FIRE warning is on
    /* the G warning, once for each hard manoeuvre (gWarn); it is ready again when the G has gone down */
    if (!live || heli) gOver = false; else if (!gOver && p.gload > gWarn(T)) { gOver = true; once(p.west ? 'gUs' : 'gMig', .85); } else if (gOver && p.gload < gWarn(T) * .65) gOver = false;
    /* MiG, Su, Tu (and the Mi): fire, engine, hydraulics, gear, fuel gone and fuel low. Each one once, when it happens (again only if it was mended in between); on the western ones only BINGO, for the fuel. One after the other and never on top of each other */
    if (live) { const D = p.dmg, now = p.west ? { bingoUs: p.fuel > 0 && p.fuel <= .25 } : { fireMig: p.mayday && D.fire > 0, engMig: p.mayday ? G.FAIL.engine(p) > 0 : !heli && p.hp < T.hp * .3, hydMig: D.hyd > 0, gearDmgMig: D.gear > 0, fuelOutMig: p.fuel <= 0, lowFuelMig: p.fuel > 0 && p.fuel <= .25 };
      for (const k of TROUBLE) if (!now[k]) { told.delete(k); queue = queue.filter(q => q !== k); } else if (!told.has(k)) { told.add(k); queue.push(k); }
      if (queue.length && !TROUBLE.some(saying)) once(queue.shift(), .85); }
    whistle(paused);
    /* guns */
    for (const q in N) { let w = 0, o = null; const up = (g, a) => { if (g > w) { w = g; o = a; } }; for (const a of G.planes) if (a.alive && !paused) { if (a.firing && !a.mute && a.T.gun && a.T.gun.snd === q) up(a === p ? (q === 'gsh' || q === 'gau' || q === 'chain' ? .75 : .62) * (far ? ear(a.pos.x, a.pos.y, a.pos.z)[1] : 1) : ear(a.pos.x, a.pos.y, a.pos.z)[1] * .42, a); if (a.turretOn && q === 'quad') up(a === p && !far ? .4 : ear(a.pos.x, a.pos.y, a.pos.z)[1] * .3, a); } if (o) { to(N[q].s.playbackRate, dop(o), .02); to(N[q].l.frequency, o === p ? N[q].f : veil(N[q].f, 800, shut), .03); } if (w !== N[q].v) { N[q].v = w; to(N[q].g.gain, w, w ? .006 : .035); } }
  };
  A.silence = () => { if (!C) return; for (const g of [E.out, E.rot, S.out, S.tone]) to(g.gain, 0, .05); for (const k in REC) if (TONES.has(k)) rec(k, 0); else say(k, false); for (const q of WH) to(q.g.gain, 0, .05); for (const v of PASS) to(v.out.gain, 0, .05); for (const q in N) { N[q].v = 0; to(N[q].g.gain, 0, .02); } };
}
