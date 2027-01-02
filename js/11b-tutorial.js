/* The tutorial (asked for by Vincenzo, 2/1/2027): one short mission for each thing to learn, flown in the real game with nobody shooting back.
   A mission is a row of LESSONS: aircraft, where it starts and its steps. A step says one thing, lights up the keys it talks about (hi) and waits until it has been done (ok); without ok it is only there to be read.
     id: a name for back to go to. back(p): the id of the step to return to when something has been undone (LOCK lost, missile wasted). w: the weapon that has to stay in hand: with another one chosen it goes back to the step 'weap'
   It runs as Free flight (G.mode 'libero': endless ammunition, no points), with G.tut.on. The note on the screen is the one of the battles' story (#story, 13-ui): no window of its own */
{
  const U = G.U, W = G.W, V3 = THREE.Vector3, a = new V3(), b = new V3(), D = U.D2R;
  const S = G.tut = { on: false, n: 0, i: 0, goal: null, foe: null, text: '', hi: [], end: 0 };
  const K = (touch, key) => G.ui.touch ? touch : TX('key ', 'tasto ') + key + (/^[A-Z/]+$/.test(touch) ? ' (' + touch + ')' : '');
  /* the movement that lifts the nose, and the one that leans the aircraft, with the controls chosen in the options */
  const UP = () => G.gyro && G.gyro.live ? (G.opt.ginv ? TX('tilt the phone away from you', 'inclina il telefono lontano da te') : TX('tilt the phone toward you', 'inclina il telefono verso di te')) : !G.ui.touch ? (G.opt.kinv ? TX('press the Up arrow', 'premi Freccia su') : TX('press the Down arrow', 'premi Freccia giù')) : G.opt.invert ? TX('pull the stick down', 'tira la cloche in giù') : TX('push the stick up', 'porta la cloche in su');
  const SIDE = () => G.gyro && G.gyro.live ? TX('tilt the phone to one side', 'inclina il telefono di lato') : !G.ui.touch ? TX('press the Left or Right arrow', 'premi Freccia sinistra o destra') : TX('move the stick to one side', 'porta la cloche di lato');
  const FIRE = () => G.ui.touch ? TX('the red sight', 'il mirino rosso') : TX('Space', 'Spazio'), Cap = s => s[0].toUpperCase() + s.slice(1);

  /* ---------- places ---------- */
  const find = (kind, side, k = 0) => { const l = W.objectives.filter(o => o.kind === kind && o.side === side && !o.dead); return l[Math.min(k, l.length - 1)] || W.objectives.find(o => o.side === side && !o.dead && o.kind !== 'città'); };
  const fly = (p, x, y, z, h, v) => { p.place(x, y, z, h, v); p.ground = false; p.flown = true; p.off = 1; p.fall = 0; p.w.set(0, 0, 0); p.gearDn = false; p.gearK = 0; p.safe = 4; G.auto = null; if (p.lz) p.lz = null; p.gps = p.tvp = null; };
  /* in the air, dist metres from the target, alt above it and heading for it, from the first side (the one the pilot's base is on first) where it can be seen and there is no hill in between */
  const run = (p, o, dist, alt, v) => {
    const B = W.BASE[p.side], h0 = Math.atan2(o.x - B.x, B.z - o.z); let best = null;
    for (let i = 0; i < 24; i++) {
      const h = h0 + (i & 1 ? 1 : -1) * Math.ceil(i / 2) * 15 * D, x = o.x - Math.sin(h) * dist, z = o.z + Math.cos(h) * dist; let top = o.y; for (let k = 0; k <= 30; k++) top = Math.max(top, W.ground(U.lerp(x, o.x, k / 30), U.lerp(z, o.z, k / 30)));
      const y = Math.max(o.y + alt, top + 350), bad = (W.out(x, z, 2500) ? 1e5 : 0) + (W.los(a.set(x, y, z), b.set(o.x, o.y + 15, o.z)) ? 0 : 4000) + (y - o.y - alt) + i * 20; if (!best || bad < best.bad) best = { bad, x, y, z, h };
    }
    fly(p, best.x, best.y, best.z, best.h, v);
  };
  /* an aircraft to practise on: ahead of the player, dist away and off degrees to one side. It flies level and never fights */
  const foe = (type, dist, off = 0, turn = 0, v = 0, course = 0) => () => {
    const p = G.player; if (S.foe && S.foe.alive) S.foe.gone = true; let h = p.heading + off * D; for (let i = 1; i < 24 && W.out(p.pos.x + Math.sin(h) * dist, p.pos.z - Math.cos(h) * dist, 3000); i++) h = p.heading + off * D + (i & 1 ? 1 : -1) * Math.ceil(i / 2) * 15 * D;
    const x = p.pos.x + Math.sin(h) * dist, z = p.pos.z - Math.cos(h) * dist, T = G.TYPES[type], sp = v || T.vMil * .6, e = new G.Plane(type, { safe: 1 }); let top = 0; for (let k = 0; k < 12; k++) top = Math.max(top, W.ground(x + Math.sin(k) * 2500, z + Math.cos(k) * 2500)); const y = Math.max(p.pos.y, top + 600), c = p.heading + course * D;
    e.place(x, y, z, c, sp); e.flown = true; e.gearDn = false; e.gearK = 0; new G.AI(e, { role: 'drone', skill: .1, home: W.BASE[e.side] }); let hd = c; e.ai.update = function (dt) { if (W.out(e.pos.x, e.pos.z, 2000)) hd = Math.atan2(-e.pos.x, e.pos.z - W.MID); else hd += turn * D * (dt || 0); G.level2d(e, hd, Math.max(y, G.ahead(e, 9) + 400), .5); e.thr = U.clamp(.5 + (sp - e.speed) * .05, 0, 1); }; S.foe = e; S.foeNew = foe(type, dist, off, turn, v, course);
  };
  const down = () => { const e = S.foe; return !e || !e.alive || e.mayday || !!e.downed; }, worn = o => o.parts.reduce((n, s) => n + s.max - Math.max(0, s.alive ? s.hp : 0), 0), hurt = k => () => !!S.goal && (S.goal.dead || worn(S.goal) >= k * S.goal.total);      // worn: the damage done to all its pieces
  const W0 = m => m.W.active && !m.dud && !m.out && !m.target && m.t < 9;      // an AIM-120 that is still looking
  const mine = f => G.missiles.filter(m => m.owner === G.player && f(m)), gone = (k, back) => () => { if (S.t < 1.5 || mine(m => m.k === k && (m.W.kind !== 'radar' || m.target === S.foe || W0(m))).length || G.bombs.some(b => b.owner === G.player)) S.air = S.t; return S.t - S.air > (S.foe ? 1 : 4) ? back : ''; };      // on the ground the damage comes with the shock wave, a little after the hit
  const has = k => p => p.wi >= 0 && !p.cannon && !!p.weapon && p.weapon.k === k;
  /* past the target and with nothing of ours in the air: back to where the run began, instead of a long turn */
  const passed = far => p => { const g = S.goal; if (!g || mine(() => true).length || G.bombs.some(b => b.owner === p)) { S.past = 0; return false; } const dx = g.x - p.pos.x, dz = g.z - p.pos.z, d = Math.hypot(dx, dz), f = (dx * p.f.x + dz * p.f.z) / (d * Math.hypot(p.f.x, p.f.z) || 1); return d > far * 2.2 || f < -.2 && d > far * .45; };

  const WEAP = (k, name, extra) => ({ id: 'weap', hi: ['b-wpn'], t: () => TX(`Press ${K('WEAP', 'R')} until you read ${name}.`, `Premi ${K('WEAP', 'R')} finché leggi ${name}.`) + (extra || ''), ok: has(k) });
  const LOCK = back => ({ id: 'lock', w: back, hi: ['b-lock', 'b-radar'], t: () => TX(`The radar shows the aircraft ahead of you as a contact. Press ${K('LOCK', 'Y')}: a square closes round it.`, `Il radar mostra l’aereo davanti a te come un contatto. Premi ${K('LOCK', 'Y')}: un quadrato si chiude intorno a lui.`), ok: p => !!S.foe && p.lock === S.foe });
  const BAY = TX(' The bomb bay opens by itself.', ' La stiva si apre da sola.');

  const LESSONS = S.lessons = [
    { type: 'mig19', side: 'vp', year: 1967, start: 'pista', name: TX('Flying', 'Pilotare'), steps: [
      { t: () => TX(`Welcome. Start the engine: ${G.ui.touch ? 'slide the lever on the left all the way up' : 'hold Shift'}. From 90% the afterburner lights.`, `Benvenuto. Accendi il motore: ${G.ui.touch ? 'porta la manetta tutta in alto' : 'tieni premuto Maiusc'}. Dal 90% si accende il postbruciatore.`), hi: ['thr'], ok: p => G.inp.thr >= .88 && p.rpm > .5 },
      { t: () => TX(`Let it gather speed along the runway. Past 280 km/h ${UP()}, gently: the aircraft climbs.`, `Lascialo correre sulla pista. Oltre i 280 km/h ${UP()}, piano: l’aereo sale.`), hi: ['stick'], ok: p => !p.ground && p.agl > 25 },
      { t: () => TX(`You are flying. Press ${K('GEAR', 'K')} to raise the wheels: left out, they hold you back.`, `Sei in volo. Premi ${K('GEAR', 'K')} per chiudere il carrello: lasciato fuori, ti frena.`), hi: ['b-gear'], ok: p => !p.gearDn },
      { t: () => TX('Keep climbing up to 800 m. In the sight the speed is on the left and the height on the right.', 'Continua a salire fino a 800 m. Nel mirino la velocità è a sinistra, la quota a destra.'), hi: ['stick'], ok: p => p.pos.y > 800 },
      { t: () => TX(`Now a turn: ${SIDE()} to lean the aircraft, then ${UP()}: it turns to that side. Turn by 90 degrees.`, `Ora una virata: ${SIDE()} per inclinare l’aereo, poi ${UP()}: gira da quella parte. Gira di 90 gradi.`), hi: ['stick'], on: p => { S.turn = 0; S.h = p.heading; }, ok: p => { S.turn += U.wrap(p.heading - S.h); S.h = p.heading; return Math.abs(S.turn) > 1.5; } },
      { t: () => TX(`Bring the wings level. ${G.ui.touch ? 'YAW' : 'Q and E'} moves the nose a little to the left or right, to aim: try it.`, `Rimetti dritte le ali. ${G.ui.touch ? 'IMBARDATA sposta' : 'Q ed E spostano'} un poco il muso a sinistra o a destra, per mirare: prova.`), hi: ['yaw'], ok: () => Math.abs(G.inp.yaw) > .3 },
      { t: () => TX(`To slow down: throttle to half, then ${K('Brake', 'U')}. It opens the airbrakes.`, `Per rallentare: manetta a metà, poi ${K('Brake', 'U')}. Apre gli aerofreni.`), hi: ['thr', 'b-brk'], ok: p => G.inp.brk && G.inp.thr < .7 },
      { t: () => TX(`Close them with ${K('Brake', 'U')} and push the throttle back up: too slow, the aircraft stalls and falls.`, `Richiudili con ${K('Brake', 'U')} e rialza la manetta: troppo lento, l’aereo stalla e cade.`), hi: ['b-brk', 'thr'], ok: () => !G.inp.brk && G.inp.thr > .6 },
      { t: () => TX(`${K('Auto', 'G')} is the autopilot: it holds height and course. Move the stick and the aircraft is yours again.`, `${Cap(K('Auto', 'G'))} è l’autopilota: tiene quota e rotta. Muovi la cloche e l’aereo torna a te.`), hi: ['b-auto'], ok: () => !!G.auto },
      { t: () => TX(`${G.ui.touch ? 'Drag a finger on the sky to look around; two quick taps and you look ahead again. ' : 'Drag the mouse to look around, H to look ahead again. '}${K('VIEW', 'V')} changes the view: try it.`, `${G.ui.touch ? 'Trascina un dito sul cielo per guardarti intorno; due tocchi veloci e guardi di nuovo avanti. ' : 'Trascina il mouse per guardarti intorno, H per guardare di nuovo avanti. '}${Cap(K('VIEW', 'V'))} cambia visuale: prova.`), hi: ['b-view'], on: () => { S.v = G.view; }, ok: () => G.view !== S.v },
      { t: () => TX('Under the pause key there is the satellite map: you, friends, bases and targets. Open it.', 'Sotto il tasto della pausa c’è la mappa da satellite: tu, gli alleati, le basi e gli obiettivi. Aprila.'), hi: ['b-sat'], ok: () => G.satUp },
      { t: () => TX('You are the white arrow. North is to the right. Close the map with the same key.', 'Tu sei la freccia bianca. Il nord è a destra. Chiudi la mappa con lo stesso tasto.'), hi: ['b-sat'], ok: () => !G.satUp } ] },

    { type: 'mig19', side: 'vp', year: 1967, start: 'volo', name: TX('Landing', 'Atterrare'), set: p => {
      const B = W.BASE.vp; let best = null; for (const h of [B.out, B.out + Math.PI]) { let top = 0; for (let d = 1500; d < 7500; d += 250) top = Math.max(top, W.ground(B.x - Math.sin(h) * d, B.z + Math.cos(h) * d) - B.y - (d - 1400) * .07); if (!best || top < best.top) best = { h, top }; }
      fly(p, B.x - Math.sin(best.h) * 6800, B.y + 430 + Math.max(0, best.top), B.z + Math.cos(best.h) * 6800, best.h, 118); G.inp.thr = .4; }, lost: p => { const B = W.BASE.vp; return !p.ground && Math.hypot(p.pos.x - B.x, p.pos.z - B.z) > 11000 || !p.ground && p.pos.y > 1500; }, steps: [
      { t: () => TX(`The runway is straight ahead. Press ${K('GEAR', 'K')}: you land on the wheels.`, `La pista è dritta davanti. Premi ${K('GEAR', 'K')}: si atterra sulle ruote.`), hi: ['b-gear'], ok: p => p.gearDn },
      { t: () => TX(`${K('Flap', 'F')} twice, to 40%: the aircraft holds up at lower speed.`, `${Cap(K('Flap', 'F'))} due volte, fino a 40%: l’aereo si regge anche più piano.`), hi: ['b-flap'], ok: () => G.inp.flap === 2 },
      { t: () => TX('Throttle around 30–40%: keep between 290 and 350 km/h. Point the nose just below the start of the runway and come down slowly, with the wings level.', 'Manetta intorno al 30–40%: resta tra 290 e 350 km/h. Punta il muso appena sotto l’inizio della pista e scendi piano, con le ali dritte.'), hi: ['thr', 'stick'], ok: p => p.agl < 60 || p.ground },
      { t: () => TX(`Just before you touch, ${UP()} a little: the wheels must touch softly.`, `Un attimo prima di toccare, ${UP()} di poco: le ruote devono appoggiarsi piano.`), hi: ['stick'], ok: p => p.ground },
      { t: () => TX(`You are down. Throttle to zero and ${K('Brake', 'U')}, until you stop. At your base you get fuel, weapons and repairs.`, `Sei a terra. Manetta a zero e ${K('Brake', 'U')}, finché ti fermi. Alla tua base hai carburante, armi e riparazioni.`), hi: ['thr', 'b-brk'], ok: p => p.ground && p.speed < 3 } ] },

    { type: 'mig19', side: 'vp', year: 1967, start: 'volo', name: TX('Guns', 'Mitragliatrici'), set: p => { fly(p, 4200, Math.max(1500, W.ground(4200, -6000) + 1000), -6000, Math.PI, 190); foe('ac130', 1700, 0, 0, 115)(); S.far = 5200; }, steps: [
      { t: () => TX('The large aircraft ahead is the target: it will not shoot. Get behind it, closer than 1 km. Slow down if you come in too fast.', 'L’aereo grande davanti è il bersaglio: non spara. Mettiti dietro, a meno di 1 km. Rallenta se arrivi troppo forte.'), hi: ['stick', 'thr'], ok: p => !!S.foe && S.foe.pos.distanceTo(p.pos) < 1000 },
      { t: () => TX(`The gun has a key of its own, ${G.ui.touch ? 'the small red sight' : 'Space with the gun selected'}. Put the cross just ahead of the target, where it is going, and fire short bursts.`, `Il cannone ha un tasto suo, ${G.ui.touch ? 'il mirino rosso piccolo' : 'Spazio con il cannone scelto'}. Porta la croce appena davanti al bersaglio, dove sta andando, e spara raffiche brevi.`), hi: ['b-gun'], ok: p => p.ammo < p.T.gun.n - 15 },
      { t: () => TX(`With ${K('WEAP', 'R')} on the gun two lines appear: fire when the wings of the target fill the space between them. Bring it down.`, `Con ${K('WEAP', 'R')} sul cannone compaiono due linee: spara quando le ali del bersaglio riempiono lo spazio tra loro. Abbattilo.`), hi: ['b-gun', 'b-wpn'], ok: down } ] },

    { type: 'mig19', side: 'vp', year: 1967, start: 'volo', name: TX('Unguided rockets', 'Razzi non guidati'), set: p => { S.goal = find('mercantile', 'us', 1); run(p, S.goal, 6000, 750, 200); S.far = 6000; }, steps: [
      WEAP('s5', 'S-5'),
      { w: 's5', t: () => TX('Rockets go straight where the nose points, and drop a little. The target is the ship with the star: put the nose on it and dive gently.', 'I razzi vanno dritti dove guarda il muso, e calano un poco. Il bersaglio è la nave con la stella: porta il muso su di lei e scendi piano.'), hi: ['stick'], ok: p => { const g = S.goal; a.set(g.x, 12, g.z).sub(p.pos); return a.length() < 2600 && a.normalize().dot(p.f) > .97; } },
      { w: 's5', t: () => TX(`Hold ${FIRE()}: they leave in a row. Then pull away before you get too close.`, `Tieni premuto ${FIRE()}: partono in fila. Poi allontanati prima di arrivare troppo vicino.`), hi: ['b-fire'], ok: hurt(.002) } ] },

    { type: 'b52', side: 'us', year: 1967, start: 'volo', name: TX('Unguided bombs', 'Bombe non guidate'), set: p => { S.goal = find('deposito', 'vp'); run(p, S.goal, 9500, 2100, 215); S.far = 9500; }, steps: [
      WEAP('mk82', 'MK 82', BAY),
      { w: 'mk82', t: () => TX('These bombs just fall. The amber mark on the ground shows where they would land now: steer gently until it runs toward the star. The B-52 turns slowly.', 'Queste bombe cadono e basta. Il segno ambra a terra mostra dove cadrebbero adesso: correggi piano finché va verso la stella. Il B-52 gira lento.'), hi: ['stick'], ok: p => Math.hypot(S.goal.x - p.pos.x, S.goal.z - p.pos.z) < 6500 },
      { w: 'mk82', t: () => TX(`When the mark turns red it is on the target: hold ${FIRE()} and a long row of bombs falls. ${K('VIEW', 'V')} gives you the bombsight.`, `Quando il segno diventa rosso è sul bersaglio: tieni premuto ${FIRE()} e cade una lunga fila di bombe. Con ${K('VIEW', 'V')} hai il mirino.`), hi: ['b-fire', 'b-view'], ok: () => G.bombs.some(b => b.owner === G.player) },
      { t: () => TX('Bombs away. Watch them in the small picture.', 'Bombe sganciate. Guardale nel riquadro.'), ok: hurt(.002), back: gone('mk82', 'weap') } ] },

    { type: 'b52', side: 'us', year: 1967, start: 'volo', name: 'NUKE', set: p => { S.goal = find('hangar', 'vp'); run(p, S.goal, 13000, 5200, 220); S.far = 13000; }, steps: [
      { t: () => TX('There is only one, and it destroys everything within 1,300 m. You must be far away when it goes off: that is why you are at 5,000 m.', 'Ce n’è una sola, e distrugge tutto nel raggio di 1.300 m. Quando scoppia devi essere lontano: per questo sei a 5.000 m.') },
      WEAP('nuke', 'NUKE', BAY),
      { w: 'nuke', t: () => TX(`Fly toward the star. When the mark on the ground reaches it, press ${FIRE()}.`, `Vola verso la stella. Quando il segno a terra la raggiunge, premi ${FIRE()}.`), hi: ['b-fire'], ok: () => G.bombs.some(b => b.owner === G.player && b.k === 'nuke') },
      { t: () => TX('Released. Full throttle and turn away: below 3.5 km the shockwave tears the aircraft apart.', 'Sganciata. Manetta al massimo e gira via: sotto i 3,5 km l’onda d’urto distrugge l’aereo.'), hi: ['thr', 'stick'], ok: () => G.fx.nukes.length > 0 && G.fx.nukes[G.fx.nukes.length - 1].t > 1 },
      { t: () => TX('Explosion. Hold tight, the shockwave is coming.', 'Esplosione. Tieniti, arriva l’onda d’urto.'), ok: () => S.t > 9 } ] },

    { ahead: 1, type: 'f4', side: 'us', year: 1967, start: 'volo', name: TX('AIM-7, semi-active radar', 'AIM-7, radar semiattivo'), set: p => { fly(p, -1500, Math.max(3200, W.ground(-1500, 4000) + 1500), 4000, 0, 250); foe('mig21', 12500, 2, 0, 190, 176)(); S.far = 30000; }, steps: [
      { t: () => TX('The AIM-7 is blind: it follows the echo of your radar. So the LOCK has to hold until it hits.', 'L’AIM-7 è cieco: segue l’eco del tuo radar. Perciò il LOCK deve restare fino all’impatto.') },
      WEAP('aim7', 'AIM-7'), LOCK('aim7'),
      { id: 'ready', w: 'aim7', t: () => TX('Keep the dot inside the large circle. It blinks while the radar takes the target; when it stays still you can fire.', 'Tieni il punto dentro il cerchio grande. Lampeggia mentre il radar prende il bersaglio; quando resta fermo puoi lanciare.'), hi: ['stick'], back: p => p.lock ? '' : 'lock', ok: p => p.seek.state === 3 && p.seek.target === S.foe },
      { w: 'aim7', t: () => TX(`Within about 6 nm press ${FIRE()}. Fox One!`, `Entro circa 6 nm premi ${FIRE()}. Fox One!`), hi: ['b-fire'], back: p => p.lock ? '' : 'lock', ok: () => mine(m => m.k === 'aim7').length > 0 },
      { t: () => TX('Do not turn away and do not touch LOCK: keep the target in front of you until it is hit. Without LOCK the missile is lost.', 'Non girare via e non toccare LOCK: tieni il bersaglio davanti finché è colpito. Senza LOCK il missile è perso.'), ok: down, back: gone('aim7', 'lock') } ] },

    { ahead: 1, type: 'f15', side: 'us', year: 2003, fit: 'aria', start: 'volo', name: TX('AIM-120, active radar', 'AIM-120, radar attivo'), set: p => { fly(p, -1500, Math.max(3600, W.ground(-1500, 5000) + 1500), 5000, 0, 260); foe('mig29k', 15000, -2, 0, 200, 176)(); S.far = 34000; }, steps: [
      { t: () => TX('The AIM-120 has a radar of its own: once launched it finds the target by itself and you can turn away.', 'L’AIM-120 ha un radar suo: una volta partito trova il bersaglio da solo e tu puoi girare via.') },
      WEAP('aim120', 'AIM-120'), LOCK('aim120'),
      { w: 'aim120', t: () => TX(`When the dot stays still inside the circle press ${FIRE()}. Fox Three!`, `Quando il punto resta fermo dentro il cerchio premi ${FIRE()}. Fox Three!`), hi: ['b-fire'], back: p => p.lock || mine(m => m.k === 'aim120').length ? '' : 'lock', ok: () => mine(m => m.k === 'aim120').length > 0 },
      { t: () => TX('Keep the LOCK with the dot in the circle and the hit is certain. Leave it and turn away, and it still hits nine times out of ten.', 'Tieni il LOCK con il punto nel cerchio e il colpo è sicuro. Se lo lasci e giri via, colpisce lo stesso nove volte su dieci.'), ok: down, back: gone('aim120', 'lock') },
      { on: () => { const p = G.player; if (p.lock) G.pressLock(); foe('su57', 7000, 0, 0, 200, 170)(); S.far = 20000; }, w: 'aim120', t: () => TX(`Another one, ahead and close. This time without LOCK: point the nose at it and press ${FIRE()}. The missile takes the one nearest the center, friends too.`, `Un altro, davanti e vicino. Stavolta senza LOCK: punta il muso su di lui e premi ${FIRE()}. Il missile prende il più vicino al centro, anche un alleato.`), id: 'free', hi: ['b-fire'], ok: () => mine(m => m.k === 'aim120').length > 0 },
      { t: () => TX('It is searching by itself. Look at the radar: the dashed line joins it to the target it has found.', 'Cerca da solo. Guarda il radar: la linea tratteggiata lo unisce al bersaglio che ha trovato.'), hi: ['b-radar'], ok: down, back: gone('aim120', 'again') },
      { id: 'again', skip: down, t: () => TX(`Missed: it happens. Press ${K('LOCK', 'Y')} if you want to be sure, then ${FIRE()}.`, `Mancato: succede. Premi ${K('LOCK', 'Y')} se vuoi andare sul sicuro, poi ${FIRE()}.`), hi: ['b-lock', 'b-fire'], ok: down } ] },

    { type: 'a10', side: 'us', year: 2003, start: 'volo', name: TX('Laser-guided bombs', 'Bombe a guida laser'), set: p => { S.goal = find('base', 'vp'); run(p, S.goal, 9500, 2400, 150); S.far = 9500; }, steps: [
      WEAP('gbu27', 'LGB'),
      { id: 'cam', w: 'gbu27', t: () => TX(`The LGB goes where your laser shines. ${G.ui.touch ? 'Tap' : 'Click'} the small picture: it is the laser camera.`, `La LGB va dove brilla il tuo laser. ${G.ui.touch ? 'Tocca' : 'Clicca'} il riquadro: è la camera laser.`), hi: ['pip'], ok: () => G.podFull() },
      { id: 'las', w: 'gbu27', t: () => TX(`Drag the picture until the target with the star is in the middle, then press ${K('LASER', 'M')}. Two fingers zoom.`, `Trascina l’immagine finché il bersaglio con la stella è al centro, poi premi ${K('LASER', 'M')}. Con due dita fai zoom.`), hi: ['b-des'], ok: p => lit(p), back: p => G.podFull() || lit(p) ? '' : 'cam' },
      { w: 'gbu27', t: () => TX(`LOCK is on the target. Fly toward it and, within about 3 nm, press ${FIRE()}.`, `Il LOCK è sul bersaglio. Vola verso di lui e, entro circa 3 nm, premi ${FIRE()}.`), hi: ['b-fire'], ok: () => mine(m => m.k === 'gbu27').length > 0, back: p => p.lz ? '' : 'cam' },
      { t: () => TX('Keep the laser on until it hits. It goes out if the camera has to look more than 75 degrees from straight down, or if a hill gets in between.', 'Tieni acceso il laser fino all’impatto. Si spegne se la camera deve guardare oltre 75 gradi dalla verticale, o se c’è una collina in mezzo.'), ok: hurt(.002), back: gone('gbu27', 'cam') } ] },

    { type: 'a10', side: 'us', year: 2003, start: 'volo', name: 'JDAM', set: p => { S.goal = find('base', 'vp'); run(p, S.goal, 8000, 2800, 155); S.far = 8000; }, steps: [
      { t: () => TX('The JDAM flies to a point on the map with GPS: no laser, no camera, clouds do not matter. It does not follow what moves.', 'La JDAM va su un punto della mappa con il GPS: niente laser, niente camera, le nuvole non contano. Non segue ciò che si muove.') },
      WEAP('gbu31', 'JDAM'),
      { id: 'map', w: 'gbu31', t: () => TX(`Press ${K('GPS/INS', 'M')} to open the map. The green zone is where the bomb can get from here.`, `Premi ${K('GPS/INS', 'M')} per aprire la mappa. La zona verde è dove la bomba può arrivare da qui.`), hi: ['b-des'], ok: p => G.mapUp || !!p.gps },
      { id: 'pick', w: 'gbu31', t: () => TX('Tap the target when it is inside the green zone. If it is still too far, fly toward it for a moment.', 'Tocca il bersaglio quando è dentro la zona verde. Se è ancora troppo lontano, vola un momento verso di lui.'), hi: ['gmap'], ok: p => !!p.gps && near(p.gps.pos, 350), back: p => G.mapUp || p.gps && near(p.gps.pos, 350) ? '' : 'map' },
      { w: 'gbu31', t: () => TX(`ZONE A is set. Press ${FIRE()}: the bomb goes by itself.`, `ZONE A è scelta. Premi ${FIRE()}: la bomba fa da sola.`), hi: ['b-fire'], ok: () => mine(m => m.k === 'gbu31').length > 0, back: p => p.gps ? '' : 'map' },
      { t: () => TX('You can leave at once: it needs nothing more from you.', 'Puoi andartene subito: non ha più bisogno di te.'), ok: hurt(.002), back: gone('gbu31', 'map') } ] },

    { type: 'b2', side: 'us', year: 2003, fit: 'aria', start: 'volo', name: TX('Laser-guided missiles', 'Missili a guida laser'), set: p => { S.goal = find('base', 'vp'); run(p, S.goal, 13000, 1300, 215); S.far = 13000; }, steps: [
      { t: () => TX('The B-2 is a stealth aircraft: below 1,500 m above the sea no radar sees it.', 'Il B-2 è un aereo stealth: sotto i 1.500 m dal mare nessun radar lo vede.') },
      WEAP('lodestar', 'LGM', BAY),
      { id: 'cam', w: 'lodestar', t: () => TX(`The Laser Guided Missile has a motor: 20 km of range. ${G.ui.touch ? 'Tap' : 'Click'} the small picture to open the laser camera.`, `Il Laser Guided Missile ha un motore: 20 km di gittata. ${G.ui.touch ? 'Tocca' : 'Clicca'} il riquadro per aprire la camera laser.`), hi: ['pip'], ok: () => G.podFull() },
      { w: 'lodestar', t: () => TX(`Drag until the target with the star is in the middle and press ${FIRE()}.`, `Trascina finché il bersaglio con la stella è al centro e premi ${FIRE()}.`), hi: ['b-fire'], back: () => G.podFull() || mine(m => m.k === 'lodestar').length ? '' : 'cam', ok: () => mine(m => m.k === 'lodestar').length > 0 },
      { t: () => TX('While the camera is open the missile follows its center: keep it on the target until it hits.', 'Con la camera aperta il missile ne segue il centro: tienila sul bersaglio fino all’impatto.'), ok: hurt(.002), back: gone('lodestar', 'cam') },
      { id: 'las', w: 'lodestar', t: () => TX(`Hit. Now the other way: center the target again and press ${K('LASER', 'M')}. The LOCK stays there by itself, even if you close the camera.`, `Colpito. Ora l’altro modo: centra di nuovo il bersaglio e premi ${K('LASER', 'M')}. Il LOCK resta lì da solo, anche se chiudi la camera.`), hi: ['pip', 'b-des'], ok: p => lit(p) },
      { w: 'lodestar', t: () => TX(`Close the camera if you like and press ${FIRE()}: every missile goes to the LOCK.`, `Chiudi pure la camera e premi ${FIRE()}: ogni missile va sul LOCK.`), hi: ['b-fire'], on: () => { S.was = worn(S.goal); }, back: p => p.lz ? '' : 'las', ok: () => mine(m => m.k === 'lodestar').length > 0 },
      { t: () => TX('Keep the laser on until it hits.', 'Tieni acceso il laser fino all’impatto.'), ok: () => S.goal.dead || worn(S.goal) > S.was + 1, back: gone('lodestar', 'las') } ] }
  ];
  /* is that point on the target of the mission: on it, or beside one of its pieces */
  const near = (v, r) => !!S.goal && (Math.hypot(v.x - S.goal.x, v.z - S.goal.z) < r || S.goal.parts.some(s => Math.hypot(v.x - s.x, v.z - s.z) < 90)), lit = p => !!p.lz && near(p.lz.pos, 220);

  /* ---------- running it ---------- */
  const L = () => LESSONS[S.n], show = () => { const s = L().steps[S.i]; S.text = s ? s.t() : ''; S.hi = s && s.hi || []; if (G.onTut) G.onTut(); };
  const enter = i => { S.i = i; S.t = S.air = 0; S.ask = 0; const s = L().steps[i]; if (s && s.on) s.on(G.player); S.read = s && !s.ok ? U.clamp(1.6 + s.t().length * .062, 4, 12) : 0; show(); };
  const go = id => { const i = L().steps.findIndex(s => s.id === id); if (i >= 0) enter(i); };
  const begin = p => { S.goal = S.foe = S.foeNew = null; S.far = S.past = S.back = 0; if (L().set) L().set(p); p.wi = L().type === 'b52' || L().type === 'b2' ? -1 : p.wi; };
  S.begin = n => { S.on = true; S.n = U.clamp(n | 0, 0, LESSONS.length - 1); S.end = 0; begin(G.player); enter(0); };
  S.stop = () => { S.on = false; S.goal = S.foe = null; S.text = ''; S.hi = []; S.end = 0; if (G.onTut) G.onTut(); };
  S.done = () => U.load('tut', []);
  const win = () => { S.end = 6; S.hi = []; const l = S.done(); if (!l.includes(S.n)) { l.push(S.n); U.save('tut', l); } G.audio.win(); if (G.onTut) G.onTut(); };
  /* put back where the mission began, with the same target */
  const again = p => { begin(p); S.past = 0; G.say(TX('Once more, from the start of the run', 'Ancora una volta, dall’inizio della corsa'), 'info', 2.6); const i = L().steps.findIndex(s => s.id === 'weap'); enter(Math.max(0, i)); };
  S.step = dt => {
    const p = G.player; if (!S.on || !p) return; if (S.end > 0) { const n = Math.ceil(S.end); S.end -= dt; if (S.end <= 0) { S.end = -1; if (G.onTutNext) G.onTutNext(); } else if (Math.ceil(S.end) !== n && G.onTut) G.onTut(); return; } if (S.end < 0 || !p.alive) return;
    const l = L(), s = l.steps[S.i]; if (!s) return; S.t += dt;
    if ((S.ask -= dt) <= 0) { S.ask = .5; const t = s.t(); if (t !== S.text) show(); }      // the controls may have been changed in the options
    if (s.w && !has(s.w)(p) && S.t > 1 && !(mine(() => true).length)) { S.wrong = (S.wrong || 0) + dt; if (S.wrong > 1.5) { S.wrong = 0; return go('weap'); } } else S.wrong = 0;
    /* it got away, or the radar missiles' target has been flown past: another one, ahead */
    if (S.foe && !down()) { a.copy(S.foe.pos).sub(p.pos); const d = a.length(); S.back = l.ahead && d > 1500 && a.dot(p.f) < 0 && !mine(m => m.target === S.foe).length ? (S.back || 0) + dt : 0; if (d > S.far || S.foe.gone || S.back > 4) { S.back = 0; S.foeNew(); G.say(TX('New target ahead', 'Nuovo bersaglio davanti'), 'info', 2.4); } }
    if (S.goal && !S.goal.dead && passed(S.far)(p) || l.lost && l.lost(p)) { S.past += dt; if (S.past > 4) return again(p); } else S.past = 0;
    if (s.ok ? S.t > .7 && s.ok(p) : S.t > S.read) { let i = S.i + 1; while (l.steps[i] && l.steps[i].skip && l.steps[i].skip()) i++; if (i >= l.steps.length) return win(); if (s.ok) G.audio.locked(); return enter(i); }
    if (s.back) { const b = s.back(p); if (b) go(b); }
  };
}
