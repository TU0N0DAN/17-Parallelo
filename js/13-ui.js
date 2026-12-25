/* Menu, touch controls, throttle, keyboard, messages and the pause/respawn/result sheets. */
{
  const U = G.U, W = G.W, S = G.stage, $ = id => document.getElementById(id), body = document.body, inp = G.inp, ui = G.ui = {};
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  /* ---------- choices on the first screen ---------- */
  const MODES = [['battaglia', 'Guerra'], ['duello', 'Duello'], ['libero', 'Volo libero']], YEARS = [[1967, 'giorno'], [1968, 'tramonto'], [1972, 'notte']], LV = ['recluta', 'veterano', 'asso'], ST = { volo: 'In volo', pista: 'Dalla pista', gialam: 'Gia Lâm', nave: 'Portaerei' };
  /* navy 1: airfield or carrier; 2: a ship's aircraft, never from the airfield */
  const starts = T => T.navy === 2 ? ['nave', 'volo'] : T.navy ? ['pista', 'nave', 'volo'] : T.side === 'vp' ? ['pista', 'gialam', 'volo'] : ['pista', 'volo'], startOf = t => { const l = starts(G.TYPES[G.resolveType(t, cfg.year)]); return l.includes(cfg.start) ? cfg.start : l[0]; };
  const old = U.load('cfg', {}), cfg = ui.cfg = Object.assign({ side: 'us', us: 'f4', vp: 'mig21', mode: 'battaglia', year: 1967, level: 'recluta', start: 'pista', fit: 'bombe' }, old, old.v === 2 ? null : { start: 'pista' }, { v: 2 });
  if (cfg.us === 'ah64') cfg.us = 'ah1'; if (!G.FLEET.us.includes(cfg.us)) cfg.us = 'f4'; if (!G.FLEET.vp.includes(cfg.vp)) cfg.vp = 'mig21'; if (!G.YEARS[cfg.year]) cfg.year = 1967; if (!G.LEVELS[cfg.level]) cfg.level = 'recluta'; if (!ST[cfg.start]) cfg.start = 'pista';
  if (G.opt.kinv === undefined) G.opt.kinv = false; if (G.opt.ginv === undefined) G.opt.ginv = false;
  const typeOf = () => { const t = cfg[cfg.side]; return t === 'tu' ? G.YEARS[cfg.year].tu : t; };
  const loadout = T => (T.gun ? [[T.gun.n, T.gun.name]] : []).concat(G.wpnOf(T, cfg.fit).map(([k, n]) => [n, k === 'nuke' ? (n > 1 ? 'Atomiche' : 'Atomica') : G.WPN[k].name.replace(/ (Sidewinder|Sparrow)$/, '')]));
  /* what hangs under the wings, for the aircraft that give a choice */
  const fits = T => T.loads ? Object.entries(T.loads).map(([k, l]) => `<button type="button" data-fit="${k}" aria-pressed="${cfg.fit === k}">${l.name}</button>`).join('') : '';
  const paint = ui.paint = () => {
    const T = G.TYPES[typeOf()];
    body.classList.toggle('us', cfg.side === 'us'); body.classList.toggle('vp', cfg.side === 'vp'); for (const s of ['us', 'vp']) $('s-' + s).setAttribute('aria-pressed', cfg.side === s);
    $('m-name').textContent = T.name; $('m-name').className = T.name.length > 5 ? 'long' : ''; $('m-nick').textContent = T.nick; $('m-role').textContent = T.role + ', dal ' + T.since + (T.top ? ', max ' + U.fmt(T.top) + ' km/h' : '');
    $('m-wpn').innerHTML = loadout(T).filter(([, s]) => !T.loads || !/^(AIM|Mk)/.test(s)).map(([n, s]) => `<li><b>${U.fmt(n)}</b>${esc(s)}</li>`).join(''); $('m-fit').hidden = !T.loads; $('m-fit').innerHTML = fits(T);
    const duel = !T.big && !T.heli; if (!duel && cfg.mode === 'duello') cfg.mode = 'battaglia';
    $('m-mode').innerHTML = MODES.filter(m => m[0] !== 'duello' || duel).map(([k, n]) => `<button type="button" data-v="${k}" aria-pressed="${cfg.mode === k}">${n}</button>`).join('');
    $('m-year').innerHTML = YEARS.map(([y, n]) => `<button type="button" data-v="${y}" aria-pressed="${cfg.year === y}"><b>${y}</b><small>${n}</small></button>`).join('');
    const two = (id, a, b) => { $(id).innerHTML = `<small>${a}</small><b>${b}</b>`; }; two('m-level', 'Livello', G.LEVELS[cfg.level].name); const st = startOf(cfg[cfg.side]); two('m-start', 'Partenza', cfg.side === 'vp' && st === 'pista' ? 'Vinh' : ST[st]); two('m-ctl', 'Comandi', ui.touch ? (G.opt.gyro ? 'Giroscopio' : 'Dita') : 'Tastiera');
    $('m-go').textContent = st === 'volo' ? 'Attacca' : 'Decolla'; $('m-seed').textContent = cfg.seed; $('m-flip').hidden = !S.rot;
    U.save('cfg', cfg); if (G.showcase) G.showcase(typeOf(), cfg.year, startOf(cfg[cfg.side]) === 'nave');
  };
  const press = f => e => { G.audio.unlock(); G.audio.click(); f(e.target.closest('button')); };
  $('m-side').onclick = press(b => { if (b) { cfg.side = b.dataset.v; paint(); } }); $('m-mode').onclick = press(b => { if (b) { cfg.mode = b.dataset.v; paint(); } }); $('m-year').onclick = press(b => { if (b) { cfg.year = +b.dataset.v; paint(); } });
  $('m-fit').onclick = press(b => { if (b) { cfg.fit = b.dataset.fit; paint(); } });
  $('m-level').onclick = press(() => { cfg.level = LV[(LV.indexOf(cfg.level) + 1) % 3]; paint(); }); $('m-start').onclick = press(() => { const t = cfg[cfg.side], l = starts(G.TYPES[typeOf()]); cfg.start = l[(l.indexOf(startOf(t)) + 1) % l.length]; paint(); }); $('m-ctl').onclick = press(() => { if (ui.touch) tilt(!G.opt.gyro); else settings(); });
  $('m-map').onclick = press(() => { G.newMap(); paint(); }); $('m-flip').onclick = press(() => G.gyro.flip(!S.flip));
  /* not on an iPhone or iPad: there any quick drag downwards on the stick closes the full screen again, by design, in the middle of a flight */
  { const f = $('m-full'), root = document.documentElement, ok = !S.ios && document.fullscreenEnabled && root.requestFullscreen; f.hidden = !ok; f.onclick = press(() => { if (document.fullscreenElement) { document.exitFullscreen(); return; } root.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => { /* not allowed here: the turned stage does the job */ }); }); document.addEventListener('fullscreenchange', () => setTimeout(() => G.resize(true), 200)); }
  const turn = d => { const l = G.FLEET[cfg.side]; cfg[cfg.side] = l[(l.indexOf(cfg[cfg.side]) + d + l.length) % l.length]; paint(); };
  $('m-prev').onclick = press(() => turn(-1)); $('m-next').onclick = press(() => turn(1)); $('m-help').onclick = press(() => settings());
  { let x0 = null; $('m-swipe').onpointerdown = e => { x0 = S.at(e)[0]; }; $('m-swipe').onpointerup = e => { const d = S.at(e)[0] - x0; if (x0 !== null && Math.abs(d) > 40) turn(d < 0 ? 1 : -1); x0 = null; }; }

  /* ---------- tilt control: try it as soon as it is chosen, and say plainly when it cannot work ---------- */
  const NOGYRO = { assente: ['Giroscopio non disponibile', 'Questa pagina non riceve i sensori di movimento. Dentro l’app Claude sono chiusi alle pagine: copia il link del gioco, incollalo in Safari o Chrome sul telefono, entra in claude.ai e scegli di nuovo Giroscopio.'], negato: ['Giroscopio non autorizzato', 'Il permesso per i sensori di movimento è stato rifiutato. Riattivalo dal menu Permessi dell’artifact, o dalle impostazioni del browser, e riprova.'] };
  const tilt = async (want, then) => {
    if (!want) { G.gyro.off(); G.opt.gyro = false; U.save('opt', G.opt); paint(); return true; }
    $('m-ctl').disabled = true; const no = await G.gyro.on(); $('m-ctl').disabled = false; G.opt.gyro = !no; U.save('opt', G.opt); if (cfg.seed) paint(); if (!no) return true;
    const [t, x] = NOGYRO[no]; sheet(t, `<p>${x}</p><p>Intanto puoi pilotare con le dita: la cloche è a sinistra.</p>`, [['Va bene', () => { shut(); if (then) then(); }, 1]]); return false;
  };

  /* ---------- sheets ---------- */
  const sheet = (title, html, acts, wide) => {
    $('sh-t').textContent = title; $('sh-b').innerHTML = html; $('sh-b').onclick = null; $('sheet').classList.toggle('wide', !!wide); $('sh-a').innerHTML = acts.map((a, i) => `<button type="button" id="act-${i}" class="${a[2] ? 'main' : ''}">${esc(a[0])}</button>`).join(''); acts.forEach((a, i) => { $('act-' + i).onclick = press(() => a[1]()); }); $('sheet').hidden = false; $('sheet').firstElementChild.scrollTop = 0; body.classList.add('modal'); release(); const m = $('sh-a').querySelector('.main'); if (m && !ui.touch) m.focus();
  };
  const shut = () => { $('sheet').hidden = true; body.classList.remove('modal'); if (G.gyro.live) G.gyro.centre(); };
  const seg = (k, l) => `<div class="seg" data-o="${k}">${l.map(([v, n]) => `<button type="button" data-v="${v}" aria-pressed="${String(G.opt[k]) === String(v)}">${n}</button>`).join('')}</div>`;
  const row = (n, h) => `<div class="opt"><span>${n}</span>${h}</div>`, li = l => `<ul class="keys-l">${l.map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join('')}</ul>`;
  const stickRow = () => row('Cloche', seg(ui.touch ? 'invert' : 'kinv', ui.touch ? [[false, 'Su = sali'], [true, 'Giù = sali']] : [[false, 'Giù = sali'], [true, 'Su = sali']]));
  const keysHtml = () => li(ui.touch ? [
    ['Cloche', 'A sinistra, ferma al suo posto. Lati: rollio, anche fino a capovolgerti. Su e giù: il muso'], ['Imbardata', 'Il cursore accanto alla cloche gira il muso a sinistra e a destra. Lasciato, torna al centro'], ['Manetta', 'Da 90% il postbruciatore, sotto 10% gli aerofreni, a 0 il motore si spegne'], ['GEAR', 'Carrello. ON per decollare e atterrare, OFF in volo: non esce sopra una certa velocità, e finché è fuori non la superi'], ['Rifornimento', 'Atterra alla tua base: appena tocchi terra hai di nuovo tutto'], ['Elicottero', 'Manetta: sali, fermo, scendi. Cloche entro l’anello: vola e si raddrizza da solo. Spinta fino al bordo: si capovolge. Non ha radar: il mirino segue lo sguardo'],
    ['Tasto grande', 'Spara l’arma scelta: tieni premuto per la raffica. Rosso: il missile può partire'], ['Arma', 'Cambia: cannone, missili, bombe o razzi, OFF. Con le bombe la stiva si apre'], ['Select', 'Sceglie il bersaglio, uno dopo l’altro, prima i nemici e poi gli alleati: anche loro si possono colpire. Tieni premuto per seguirlo con lo sguardo'], ['LOCK', 'Il radar prende il contatto scelto, o quello più vicino al muso, e lo tiene finché resta sul radar. Premi ancora per tornare a SCAN. L’AIM-7 si sgancia, accende il motore dopo 1,5 secondi e va guidato fino alla fine: tieni il puntino dentro il cerchio del radar, fuori perde precisione. Parte anche senza, dritto: se poi premi LOCK lo segue'], ['MODE', 'Solo F-4: cambia il radar tra SCAN, che cerca davanti a te, e BORE, che prende da solo il contatto che passa nel cerchio dove guardi'], ['RANGE', 'Solo F-4: portata del radar, 25, 15 o 5 nm, poi OFF'], ['Radar', 'F-4: 25 nm davanti a te, in alto più lontano. Tocca lo schermo per accenderlo o spegnerlo. Sotto 100 m dal suolo, tuoi o del bersaglio, il contatto si perde: così sfuggi anche ai radar e ai missili radar nemici'], ['Flare', 'Ingannano solo i missili a ricerca di calore, non quelli a guida radar'], ['AIM-9, K-13', 'Da dietro il bersaglio, entro 2,7 nm (5 km). Partono subito e fanno da soli: puoi cambiare bersaglio. Senza bersaglio vanno sprecati'], ['Cerchio', 'Avvisa se un radar nemico ti vede: ogni linea verde punta verso chi lo fa. Lampeggia quando ti punta. Un cerchio verde segna il punto da cui è partito un missile da terra'], ['EJECT', 'Tira giù le due leve, una a sinistra e una a destra: il pilota si lancia e aspetta l’elicottero'],
    ['Vista', 'Dentro la cabina o dietro l’aereo; tieni premuto per girargli intorno'], ['Schermo', 'Un dito trascina la vista, due dita la avvicinano o la allontanano: resta dove la lasci. Due tocchi la riportano dritta'], ['Auto', 'Raddrizza l’aereo e tiene rotta e quota']
  ] : [
    ['Frecce o WASD', 'Cloche. Lati: rollio, anche fino a capovolgerti. Giù o S: muso su'], ['Maiusc, Z', 'Manetta: da 90% postbruciatore, sotto 10% aerofreni. Un altro colpo di Z a fondo corsa spegne il motore'], ['K', 'Carrello GEAR: giù per decollare e atterrare, su in volo'], ['Rifornimento', 'Atterra alla tua base: appena tocchi terra hai di nuovo tutto'], ['Q, E', 'Imbardata, a sinistra e a destra'], ['Elicottero', 'W e S avanti e indietro, Maiusc e Z sali e scendi. Due colpi rapidi su un tasto di direzione, tenendo il secondo: si capovolge. Non ha radar'], ['Spazio o Invio', 'Spara l’arma scelta: tieni premuto per la raffica'],
    ['R, X', 'Cambia arma (cannone, missili, bombe o razzi, OFF), flare'], ['T, Y, N', 'Select sceglie il bersaglio, LOCK lo tiene con il radar, MODE passa da SCAN a BORE, che prende chi guardi'], ['J due volte', 'Le due leve EJECT'], ['O', 'Radar acceso o spento'], ['V, C, H', 'Prima e terza persona, giro intorno all’aereo, ricentra la vista'], ['Mouse', 'Trascina per guardarti attorno, rotella per lo zoom: la vista resta dove la lasci'], ['G, B, L, P', 'Autopilota, guarda indietro, segui il bersaglio, pausa']
  ]);
  const news = () => li([['Danni', 'Elevatore, alettoni o timone colpiti rispondono meno e tirano da un lato. Motore colpito: MAYDAY, metà spinta'], ['Portaerei', 'Al largo di Gia Lâm, per A-4 e F-4. Tieni i postbruciatori accesi 3 secondi (A-4: manetta al massimo) e parte la catapulta. Per tornare: carrello giù, il gancio scende da solo e prende uno dei quattro cavi, anche mentre corri sul ponte. Se li manchi, manetta al massimo e riparti'], ['AGM-62', 'Bomba a guida TV: tieni il bersaglio al centro del riquadro, sgancia quando è rosso'], ['Mach 1', 'Con il postbruciatore, o in picchiata, superi la barriera del suono']]);
  const options = () => row('Volo', seg('volo', [['libero', '360 gradi'], ['assistito', 'Assistito']])) + stickRow() + (ui.touch ? row('Giroscopio', seg('gyro', [[true, 'Sì'], [false, 'No']])) + (G.opt.gyro ? row('Inclinazione', seg('ginv', [[false, 'Verso di te = sali'], [true, 'Lontano = sali']])) : '') : '') + row('Aiuto mira', seg('aim', [[true, 'Sì'], [false, 'No']])) + row('Riquadro bombe', seg('pip', [[true, 'Sì'], [false, 'No']])) + row('Grafica', seg('gfx', [['retro', 'Retrò'], ['bassa', 'Bassa'], ['media', 'Media']])) + row('<label for="o-sens">Sensibilità</label>', `<input id="o-sens" type="range" min="0.5" max="1.6" step="0.1" value="${G.opt.sens}">`) + row('<label for="o-vol">Volume</label>', `<input id="o-vol" type="range" min="0" max="1" step="0.05" value="${G.audio.vol}">`);
  let back = null;                                       // where the settings sheet returns to
  const settings = ui.settings = f => { back = f || null; sheet('Comandi e opzioni', `<div class="cols"><div>${options()}${S.slim() ? SLIM : ''}<p id="scr">${esc(S.report())}</p></div><div>${keysHtml()}${news()}</div></div>`, [['Fatto', () => { shut(); if (back) back(); }, 1]], true); };
  $('sh-b').addEventListener('click', async e => {
    const b = e.target.closest('[data-o] button'); if (!b) return; const k = b.parentNode.dataset.o, v = b.dataset.v === 'true' ? true : b.dataset.v === 'false' ? false : b.dataset.v; G.audio.click();
    if (k === 'gyro') { const f = back; if (await tilt(v, () => settings(f))) settings(f); return; }
    G.opt[k] = v; for (const c of b.parentNode.children) c.setAttribute('aria-pressed', c === b); U.save('opt', G.opt); if (k === 'gfx') G.resize(true);
  });
  $('sh-b').addEventListener('input', e => { if (e.target.id === 'o-sens') { G.opt.sens = +e.target.value; U.save('opt', G.opt); } if (e.target.id === 'o-vol') { G.audio.unlock(); G.audio.setVol(+e.target.value); } });

  const play = () => { shut(); G.state = 'play'; };
  const go = ui.go = () => {
    G.audio.unlock(); S.fly = false; G.resize(); S.fly = true; body.classList.remove('menu'); body.classList.add('fly'); fin(null); $('log').innerHTML = ''; G.start({ side: cfg.side, type: cfg[cfg.side], mode: cfg.mode, year: cfg.year, level: cfg.level, start: startOf(cfg[cfg.side]), fit: cfg.fit });
    if (!U.load('seen4', false)) { U.save('seen4', true); G.state = 'pausa'; G.audio.silence(); sheet('Prima di partire', keysHtml() + '<p>I missili a ricerca di calore si sentono: il ronzio basso cerca, quando sale di tono hanno il bersaglio e puoi lanciare. L’AIM-7 fa bip mentre cerca e un fischio fisso quando puoi lanciare.</p>', [['Ho capito', play, 1], ['Opzioni', () => settings(play)]], true); }
  };
  $('m-go').onclick = press(async () => { if (ui.touch && G.opt.gyro && !G.gyro.live && !await tilt(true, go)) return; go(); });
  const toMenu = ui.toMenu = () => { shut(); G.audio.silence(); G.clear(); G.state = 'menu'; S.fly = false; body.classList.add('menu'); body.classList.remove('fly', 'haspip'); fin(null); G.newMap(); paint(); };
  const again = () => { shut(); go(); };
  const pause = ui.pause = () => { if (G.state !== 'play') return; G.state = 'pausa'; G.audio.silence(); const list = G.mode === 'battaglia' ? `<p>${G.side === 'us' ? 'Vinci se Gia Lâm è distrutta, perdi se cadono ' + G.LOSS + ' B-52 in volo.' : 'Vinci abbattendo ' + G.LOSS + ' B-52 in volo, perdi se Gia Lâm è distrutta.'} B-52 persi: ${G.lost52} su ${G.LOSS}. Gia Lâm in piedi: ${Math.ceil(W.city.left * 100)}%.</p><p>Gli altri bersagli rallentano i rinforzi nemici.</p><ul class="goals">${W.objectives.filter(o => o.side !== G.side && o !== W.city).map(o => `<li class="${o.dead ? 'done' : ''}"><span>${esc(o.name)}</span><b>${o.dead ? 'distrutto' : o.left > .98 ? 'intatto' : Math.round(o.left * 100) + '%'}</b></li>`).join('')}</ul>` : `<p>${G.mode === 'duello' ? 'Ondata ' + G.wave + ', abbattuti ' + G.stats.kills : 'Volo libero'}</p>`; sheet('Pausa', list, [['Riprendi', play, 1], ['Comandi e opzioni', () => settings(() => { G.state = 'play'; pause(); })], ['Ricomincia', again], ['Menu', toMenu]], true); };
  $('b-pause').onclick = press(pause); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

  /* down: pick another aircraft of the same side */
  G.onDead = () => {
    const l = G.FLEET[G.side]; let pick = l.find(t => G.resolveType(t) === G.playerType) || l[0];
    const me = G.me, note = !me ? '' : me.saved ? '' : G.side === 'us' ? ' Il tuo pilota è rimasto a terra: con un elicottero puoi andare a prenderlo tu.' : ' Il tuo pilota aspetta i soccorsi.', html = () => `<p>${esc(G.deadWhy)}.${note} Scegli con cosa ripartire.</p><div class="pick">${l.map(t => { const T = G.TYPES[G.resolveType(t)]; return `<button type="button" data-t="${t}" aria-pressed="${t === pick}"><b>${T.name}</b>${esc(T.nick)}</button>`; }).join('')}</div><div class="seg" id="d-fit"></div>`, load = () => { const h = fits(G.TYPES[G.resolveType(pick)]); $('d-fit').hidden = !h; $('d-fit').innerHTML = h; };
    sheet(me && me.saved ? 'Pilota in salvo' : G.player && G.player.T.heli ? 'Elicottero perduto' : 'Aereo perduto', html(), [['Riparti', () => { shut(); cfg[G.side] = pick; G.cfg.fit = cfg.fit; U.save('cfg', cfg); G.state = 'play'; const at = G.planes.indexOf(G.player); if (at >= 0) G.planes.splice(at, 1); const st = startOf(pick); G.spawnPlayer(pick, st); if (st === 'nave' && !W.cat()) G.say('Portaerei affondata: si parte altrove', 'warn', 4); }, 1], ['Menu', toMenu]], true); load(); $('sh-b').onclick = e => { const f = e.target.closest('[data-fit]'); if (f) { cfg.fit = f.dataset.fit; G.audio.click(); load(); return; } const b = e.target.closest('[data-t]'); if (b) { pick = b.dataset.t; G.audio.click(); load(); for (const c of b.parentNode.children) c.setAttribute('aria-pressed', c === b); } };
  };
  /* the war is decided: a plate over the flight, which goes on, and five seconds later everything starts again */
  const fin = win => { const f = $('fin'); body.classList.toggle('fin', !!win); f.hidden = !win; if (!win) return; f.className = win.good === undefined ? '' : win.good ? 'good' : 'bad'; $('fin-t').textContent = win.t; $('fin-w').textContent = win.w; $('fin-c').textContent = ''; };
  G.onEnd = () => {
    const s = G.stats, win = G.over === G.side, key = 'best-' + G.mode, best = U.load(key, 0), rec = s.score > best && s.score > 0; if (rec) U.save(key, s.score); const pts = `${U.fmt(s.score)} punti${rec ? ', nuovo record' : ''}`;
    if (G.mode === 'duello') fin({ t: 'Fine del duello', w: `Ondata ${G.wave}, abbattuti ${s.kills}. ${pts}` });
    else fin({ good: win, t: win ? 'Vittoria' : 'Sconfitta', w: `${G.over === 'us' ? 'Gia Lâm è distrutta' : 'Cinque B-52 abbattuti'}. ${pts}` });
  };
  G.onCount = n => { $('fin-c').textContent = n > 5 ? '' : 'Nuova partita tra ' + n; if (n <= 5) G.audio.tock(n); }; G.onRenew = () => fin(null);
  /* a tap while the wreck is falling goes straight to the next aircraft */
  const skip = () => { const p = G.player; if (G.state === 'play' && p && !p.alive && G.deadT > .1 && performance.now() - (G.diedAt || 0) > 900) G.deadT = .05; };

  /* ---------- messages ---------- */
  /* an iPhone that turns the page itself: the app lays its bar across the top and the picture shrinks. Nothing in here can win that room
     back, so the game stops at once, says what does, and goes on by itself as soon as the page is upright again */
  const SLIM = '<p>L’iPhone ha girato anche l’app, che ora si tiene una fascia in alto e due ai lati: per questo il gioco sembra tagliato.</p><p><b>Per riavere lo schermo pieno:</b> apri il Centro di Controllo e attiva il blocco rotazione, il lucchetto con la freccia intorno. Poi gioca tenendo l’iPhone di lato come sempre.</p>';
  let turnAt = 0, told = false, asking = false; ui.turned = () => {
    if (asking && !S.slim()) { asking = false; if (G.state === 'pausa') { shut(); G.state = 'play'; } } if (G.state !== 'play') { turnAt = 0; return; }
    if (!S.slim() || told) return; if (!turnAt) turnAt = performance.now(); if (performance.now() - turnAt < 700) return;      // not while the screen is still turning
    told = asking = true; G.state = 'pausa'; release(); G.audio.silence(); sheet('Schermo ridotto', SLIM, [['Continua così', () => { asking = false; shut(); G.state = 'play'; }, 1]]);
  };
  const lines = []; G.say = (t, k = 'info', secs = 2.8) => { if (lines.some(l => l.t === t && performance.now() - l.at < 1500)) return; const p = document.createElement('p'); p.textContent = t; p.className = k; $('log').append(p); lines.push({ t, p, at: performance.now(), end: performance.now() + secs * 1000 }); while (lines.length > (S.h < 480 ? 2 : 3)) lines.shift().p.remove(); G.lines = lines.length; G.logH = $('log').offsetHeight; };
  ui.tick = () => { ui.turned(); const n = performance.now(); for (let i = lines.length - 1; i >= 0; i--) if (lines[i].end < n) { lines[i].p.remove(); lines.splice(i, 1); G.logH = $('log').offsetHeight; } G.lines = lines.length; };

  /* ---------- touch ---------- */
  ui.touch = S.touch; const setTouch = v => { ui.touch = v; body.classList.toggle('keys', !v); if (v && !S.touch) { S.touch = true; if (G.resize) G.resize(true); } }; setTouch(ui.touch);
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !ui.touch) { setTouch(true); if (G.state === 'menu' && cfg.seed) paint(); } }, true);
  addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('gesturestart', e => e.preventDefault());
  /* every touch belongs to the page: left to itself a tap or a swipe is also offered to the app around it, which may answer by
     bringing back its bar. So the default is always refused, and buttons get their click from here. Only lists that scroll,
     sliders and the share button keep theirs */
  { const far = { passive: false, capture: true }, open = new Map(), on = (e, q) => e.target.closest && e.target.closest(q), own = e => on(e, 'input,claude-share');
    document.addEventListener('touchstart', e => { for (const t of e.changedTouches) open.set(t.identifier, { b: own(e) ? null : on(e, 'button'), x: t.clientX, y: t.clientY }); if (!own(e) && !on(e, '.card,.body') && e.cancelable) e.preventDefault(); }, far);
    document.addEventListener('touchmove', e => { for (const t of e.changedTouches) { const o = open.get(t.identifier); if (o && o.b && Math.hypot(t.clientX - o.x, t.clientY - o.y) > 14) o.b = null; } if (!own(e) && !on(e, '.card,.body') && e.cancelable) e.preventDefault(); }, far);
    document.addEventListener('touchend', e => { const go = []; for (const t of e.changedTouches) { const o = open.get(t.identifier); open.delete(t.identifier); if (o && o.b && o.b.isConnected && !o.b.disabled) go.push(o.b); } if (!own(e) && e.cancelable && (go.length || !on(e, '.card,.body'))) e.preventDefault(); for (const b of go) b.click(); }, far);
    document.addEventListener('touchcancel', e => { for (const t of e.changedTouches) open.delete(t.identifier); }, far); }
  const hc = () => !!(G.player && G.player.T.heli);
  const grab = (n, id) => { try { n.setPointerCapture(id); } catch (x) { /* gone already */ } }, ends = (n, f) => { for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) n.addEventListener(t, f); };
  { const z = $('stick'), base = $('base'), knob = $('knob'); let id = null, ox = 0, oy = 0;                 // the ring never moves: the knob goes where the finger is, measured from the ring's own centre
    const curve = v => Math.sign(v) * Math.abs(v) ** 1.45;
    const mv = e => { const R = (hc() ? 62 : 56) * S.k, [x, y] = S.at(e); let dx = x - ox, dy = y - oy; const l = Math.hypot(dx, dy); if (l > R) { dx *= R / l; dy *= R / l; } knob.style.transform = `translate(${dx}px,${dy}px)`; inp.x = curve(dx / R); inp.y = curve(dy / R) * (G.opt.invert ? 1 : -1); inp.fwd = -curve(dy / R); inp.rim = Math.min(1, l / R); };
    z.addEventListener('pointerdown', e => { if (id !== null) return; id = e.pointerId; grab(z, id); const r = S.box(base); ox = r.x + r.w / 2; oy = r.y + r.h / 2; mv(e); }); z.addEventListener('pointermove', e => { if (e.pointerId === id) mv(e); });
    ends(z, ui.stickUp = e => { if (e && e.pointerId !== id) return; id = null; inp.x = inp.y = inp.fwd = inp.rim = 0; knob.style.transform = ''; }); }
  /* rudder: a slide beside the stick, back to the middle when let go */
  { const z = $('yaw'), nub = $('yaw-k'); let id = null; const mv = e => { const r = S.box(z), R = r.w / 2 - 25 * S.k, d = U.clamp((S.at(e)[0] - r.x - r.w / 2) / R, -1, 1); nub.style.transform = `translateX(${d * R}px)`; inp.yaw = Math.abs(d) < .06 ? 0 : Math.sign(d) * Math.abs(d) ** 1.3; };
    z.addEventListener('pointerdown', e => { e.preventDefault(); if (id !== null) return; id = e.pointerId; grab(z, id); z.classList.add('on'); mv(e); }); z.addEventListener('pointermove', e => { if (e.pointerId === id) mv(e); });
    ends(z, ui.yawUp = e => { if (e && e.pointerId !== id) return; id = null; inp.yaw = 0; nub.style.transform = ''; z.classList.remove('on'); }); }
  /* one finger on the free part of the screen looks around, two fingers zoom; both stay where they are left. Two quick taps bring
     everything back to the front, at its natural size */
  const peek = (dx, dy) => { const K = G.look, k = .0059 / S.k / Math.max(1, G.zoom), x = K.x + dx * k; K.x = G.viewNow === 'cabina' ? U.clamp(x, -2.7, 2.7) : U.wrap(x); K.y = U.clamp(K.y - dy * k, -1.15, 1.2); };
  { const z = $('look'), on = new Map(); let far = 0, tap = 0, gap = 0, z0 = 1; const span = () => { const [a, b] = [...on.values()]; return Math.max(24, Math.hypot(a[0] - b[0], a[1] - b[1])); };
    z.addEventListener('pointerdown', e => { skip(); if (on.size > 1) return; grab(z, e.pointerId); if (!on.size) far = 0; on.set(e.pointerId, S.at(e)); if (on.size === 2) { gap = span(); z0 = G.zoom; far = 99; } });
    z.addEventListener('pointermove', e => { const q = on.get(e.pointerId); if (!q) return; const [x, y] = S.at(e), dx = x - q[0], dy = y - q[1]; on.set(e.pointerId, [x, y]); if (on.size === 2) { G.setZoom(z0 * (span() / gap) ** 1.15); return; } far += Math.abs(dx) + Math.abs(dy); if (far > 5) peek(dx, dy); });
    ends(z, e => { if (!on.delete(e.pointerId)) return; if (on.size) return; const n = performance.now(); if (far < 9 && e.type === 'pointerup') { if (n - tap < 330) { G.recentre(); G.audio.sel(); tap = 0; } else tap = n; } });
    z.addEventListener('wheel', e => { e.preventDefault(); G.setZoom(G.zoom * Math.exp(-U.clamp(e.deltaY, -120, 120) * (e.ctrlKey ? .012 : .0022))); }, { passive: false }); }
  const hold = (id, down, up) => { const b = $(id); let on = false; b.addEventListener('pointerdown', e => { e.preventDefault(); on = true; b.classList.add('on'); grab(b, e.pointerId); down(); }); ends(b, () => { if (!on) return; on = false; b.classList.remove('on'); if (up) up(); }); };
  const kindNow = () => { const p = G.player; return p && p.weapon ? p.weapon.W.kind : ''; }, special = () => { const k = kindNow(); if (k === 'bomb' || k === 'rocket') inp.drop = true; G.fireSpecial(); };
  /* one trigger for everything: it fires whatever the selector is on */
  const shoot = on => { const p = G.player; if (!on) inp.fire = inp.drop = false; else if (p && p.gunSel) inp.fire = true; else special(); };
  hold('b-fire', () => shoot(true), () => shoot(false));
  /* helicopters: the finger that fires also points */
  { const b = $('b-fire'); let x0 = 0, y0 = 0; b.addEventListener('pointerdown', e => { [x0, y0] = S.at(e); }); b.addEventListener('pointermove', e => { if (!b.classList.contains('on') || !G.player || !G.player.T.heli) return; const [x, y] = S.at(e); peek((x - x0) * .8, (y - y0) * .8); x0 = x; y0 = y; }); }
  const swap = () => { const p = G.player; if (p && p.alive && G.state === 'play') { p.nextWeapon(); inp.fire = inp.drop = false; G.audio.sel(); if (p.wi < 0) G.say('Armi off', 'info', 1.4); else if (p.gunSel) G.say('Cannone pronto', 'info', 1.4); } }, flare = () => { const p = G.player; if (p && p.alive && !p.flare() && p.flares <= 0) G.say('Flare esauriti', 'warn'); };
  hold('b-wpn', swap); hold('b-flare', flare); hold('b-auto', () => G.toggleAuto()); hold('b-gyro', () => { G.gyro.centre(); G.audio.sel(); G.say('Giroscopio: questa ora è la posizione dritta', 'info', 2); });
  hold('b-lock', () => G.pressLock()); hold('b-bore', () => G.toggleBore()); hold('b-rng', () => G.cycleRange());
  { let t0 = 0, tm = 0; hold('b-tgt', () => { t0 = performance.now(); tm = setTimeout(() => { inp.look = true; }, 260); }, () => { clearTimeout(tm); if (performance.now() - t0 < 260) G.cycleTarget(); inp.look = false; }); }
  { let tm = 0, far = false; hold('b-view', () => { far = false; tm = setTimeout(() => { far = true; if (G.view !== 'esterna') G.orbitView(); }, 380); }, () => { clearTimeout(tm); if (far) { if (G.view === 'esterna') G.orbitView(); } else { G.nextView(); G.audio.click(); } }); }
  /* ---------- EJECT: two handles; each springs back when the finger leaves it, and the seat goes when both are out together ---------- */
  const EJ = {}, OUT = 20; const lay = (L, d, go) => { L.s.style.transition = go ? 'none' : 'transform .16s'; L.s.style.transform = `translateY(${d}px)`; }, back1 = L => { clearTimeout(L.c); L.id = null; L.out = false; lay(L, 0); };
  /* keep: how long it still counts as pulled after it has been let go */
  const pull = (k, keep) => { const L = EJ[k], o = EJ[k === 'l' ? 'r' : 'l']; if (!G.canEject()) return; const n = performance.now(); L.out = true; L.t = keep ? n + keep : 0; lay(L, OUT * S.k, true); G.audio.notch(); if (navigator.vibrate) try { navigator.vibrate(35); } catch (e) { /* not allowed here */ } clearTimeout(L.c); if (keep) L.c = setTimeout(() => back1(L), keep); if (o.out || o.t > n) { L.t = o.t = 0; G.eject(); for (const q of [L, o]) { clearTimeout(q.c); q.c = setTimeout(() => back1(q), 300); } } };
  ui.ejUp = () => { for (const k in EJ) { EJ[k].t = 0; back1(EJ[k]); } };
  for (const k of ['l', 'r']) { const b = $('ej-' + k), L = EJ[k] = { b, s: b.querySelector('svg'), t: 0, c: 0, id: null, out: false }; let y0 = 0;
    b.addEventListener('pointerdown', e => { e.preventDefault(); if (e.pointerType === 'mouse') { pull(k, 1500); return; } clearTimeout(L.c); L.id = e.pointerId; L.out = false; L.t = 0; grab(b, L.id); y0 = S.at(e)[1]; });
    b.addEventListener('pointermove', e => { if (e.pointerId !== L.id || L.out) return; const d = U.clamp(S.at(e)[1] - y0, 0, OUT * S.k); lay(L, d, true); if (d > 13 * S.k) pull(k); });
    const free = () => { if (L.id === null) return; if (L.out) L.t = performance.now() + 500; back1(L); }; ends(b, e => { if (e.pointerId === L.id) free(); });
    for (const t of ['touchend', 'touchcancel']) b.addEventListener(t, e => { if (!e.targetTouches.length) free(); }); }      // the pointer's own end can go missing when the handles are hidden under the finger
  $('b-gear').addEventListener('pointerdown', e => { e.preventDefault(); G.toggleGear(); });
  $('b-radar').addEventListener('pointerdown', e => { e.preventDefault(); G.toggleRadar(); });
  $('pip').onclick = () => { if (G.pipKind === 'mirino') { G.view = 'mirino'; G.audio.click(); } };

  /* ---------- throttle: a tall lever with three marked zones ---------- */
  /* height along the track (0 bottom, 1 top) against percent; the two end zones get a little more room than 10% each */
  const ZP = [[0, 0], [.075, 0], [.0751, .01], [.2, .1], [.2001, .101], [.85, .899], [.8501, .9], [1, 1]], ZH = [[0, 0], [.075, 0], [.0751, .01], [.4, .42], [.62, .58], [1, 1]], via = (v, a, b) => { const Z = hc() ? ZH : ZP; for (let i = 1; i < Z.length; i++) if (v <= Z[i][a]) { const p = Z[i - 1], q = Z[i]; return U.lerp(p[b], q[b], q[a] - p[a] < 1e-9 ? 1 : (v - p[a]) / (q[a] - p[a])); } return 1; };
  const zone = v => v <= .004 ? 'off' : hc() ? (v < .42 ? 'dw' : v > .58 ? 'up' : 'hv') : v <= .1 ? 'br' : v >= .9 ? 'ab' : 'mid'; let zn = '';
  ui.setThr = v => { inp.thr = U.clamp(v, 0, 1); const z = zone(inp.thr), p = G.player; if (z === zn) return; const was = zn; zn = z; if (!was || !p || !p.alive || G.state !== 'play') return; if (navigator.vibrate) try { navigator.vibrate(z === 'off' ? 40 : 15); } catch (e) { /* not allowed here */ } G.audio.notch(); if (z === 'off') G.say('Motore spento', 'danger', 2.4); else if (was === 'off') G.say(p.fuel > 0 ? 'Motore in avviamento' : 'Serbatoi vuoti', p.fuel > 0 ? 'info' : 'danger', 2.2); };
  { const t = $('thr'), rail = $('thr-r'); let id = null; const set = e => { const r = S.box(rail), y = S.at(e)[1]; ui.setThr(via(U.clamp(1 - (y - r.y) / r.h, 0, 1), 0, 1)); };
    t.addEventListener('pointerdown', e => { if (id !== null || G.state !== 'play') return; id = e.pointerId; grab(t, id); set(e); }); t.addEventListener('pointermove', e => { if (e.pointerId === id) set(e); }); ends(t, e => { if (e.pointerId === id) id = null; }); }

  /* ---------- keyboard and gamepad ---------- */
  const key = {}; let cut = false; const KEYS = { KeyR: swap, KeyX: flare, KeyT: () => G.cycleTarget(), KeyV: () => G.nextView(), KeyC: () => G.orbitView(), KeyG: () => G.toggleAuto(), KeyO: () => G.toggleRadar(), KeyY: () => G.pressLock(), KeyN: () => G.toggleBore(), KeyK: () => G.toggleGear(), KeyH: () => { G.recentre(); G.audio.sel(); }, KeyJ: () => pull(EJ.l.out ? 'r' : 'l', 1500), KeyP: pause, Escape: pause };
  const DIR = { ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1, KeyA: 1, KeyD: 1, KeyW: 1, KeyS: 1 }, let0 = {}; let twice = '';
  addEventListener('keydown', e => {
    if (G.state !== 'play' || e.metaKey || e.altKey || e.ctrlKey) return; if (/^(Arrow|Space|Tab|Key|Shift|Control|Enter|Escape)/.test(e.code)) e.preventDefault(); if (ui.touch && !e.repeat) setTouch(false); if (e.repeat) return; key[e.code] = true; if (DIR[e.code] && performance.now() - (let0[e.code] || -1e9) < 260) twice = e.code; if (e.code === 'Space' || e.code === 'Enter') skip();
    if (KEYS[e.code]) KEYS[e.code](); if (/^(Space|Enter|KeyF)$/.test(e.code)) shoot(true); if (e.code === 'KeyZ') cut = inp.thr <= .0101;    // a fresh press at the idle stop shuts the engine down
  });
  addEventListener('keyup', e => { key[e.code] = false; let0[e.code] = performance.now(); if (e.code === twice) twice = ''; if (/^(Space|Enter|KeyF)$/.test(e.code)) shoot(false); });
  const release = ui.release = () => { for (const k in key) key[k] = false; twice = ''; inp.fire = inp.drop = inp.look = inp.back = false; inp.yaw = 0; ui.stickUp(); ui.yawUp(); }; addEventListener('blur', release);
  const pads = {}; ui.input = dt => {
    let gp = null; try { gp = navigator.getGamepads && [...navigator.getGamepads()].find(Boolean); } catch (e) { gp = null; }
    if (!ui.touch) {
      const x = (key.ArrowRight || key.KeyD ? 1 : 0) - (key.ArrowLeft || key.KeyA ? 1 : 0), y = ((key.ArrowDown || key.KeyS ? 1 : 0) - (key.ArrowUp || key.KeyW ? 1 : 0)) * (G.opt.kinv ? -1 : 1); inp.x = U.damp(inp.x, x, x ? 5 : 9, dt); inp.y = U.damp(inp.y, y, y ? 5 : 9, dt); if (Math.abs(inp.x) < .01) inp.x = 0; if (Math.abs(inp.y) < .01) inp.y = 0; const fw = (key.ArrowUp || key.KeyW ? 1 : 0) - (key.ArrowDown || key.KeyS ? 1 : 0); inp.fwd = U.damp(inp.fwd, fw, fw ? 5 : 9, dt); if (Math.abs(inp.fwd) < .01) inp.fwd = 0; inp.rim = twice ? 1 : 0;
      inp.yaw = (key.KeyE ? 1 : 0) - (key.KeyQ ? 1 : 0); inp.back = !!key.KeyB; inp.look = !!key.KeyL;
      const up = key.ShiftLeft || key.ShiftRight, dn = key.KeyZ; if (up) ui.setThr(Math.max(.01, inp.thr + dt * .6)); else if (dn) ui.setThr(cut ? 0 : Math.max(Math.min(inp.thr, .01), inp.thr - dt * .6));
      else if (hc() && inp.thr >= .01 && inp.thr !== .5 && !G.player.ground) ui.setThr(Math.abs(inp.thr - .5) < .02 ? .5 : U.damp(inp.thr, .5, 3.2, dt));      // keys let go: hold the height
    }
    if (gp && gp.axes.length > 1) { const z = v => Math.abs(v) < .12 ? 0 : v, bt = i => gp.buttons[i] && gp.buttons[i].pressed, once = (i, f) => { if (bt(i) && !pads[i]) f(); pads[i] = bt(i); }; if (z(gp.axes[0]) || z(gp.axes[1])) { inp.x = z(gp.axes[0]); inp.y = z(gp.axes[1]); inp.fwd = -inp.y; inp.rim = Math.min(1, Math.hypot(gp.axes[0], gp.axes[1])); } if (bt(5)) ui.setThr(inp.thr + dt * .6); if (bt(4)) ui.setThr(Math.max(.01, inp.thr - dt * .6)); once(0, () => { skip(); shoot(true); }); once(7, () => shoot(true)); { const d = bt(0) || bt(7); if (!d && pads.d) shoot(false); pads.d = d; } once(1, flare); once(2, swap); once(3, () => G.cycleTarget()); once(9, pause); once(8, () => G.nextView()); }
  };

  /* ---------- live labels on the buttons ---------- */
  const trefoil = () => { const P = (r, a) => [16 + r * Math.cos(a * U.D2R), 16 + r * Math.sin(a * U.D2R)].map(v => v.toFixed(2)).join(' '); let d = 'M19.200 16a3.200 3.200 0 10-6.400 0a3.200 3.200 0 106.400 0z'; for (const a of [-90, 30, 150]) d += `M${P(5.4, a - 30)}L${P(14, a - 30)}A14 14 0 01${P(14, a + 30)}L${P(5.4, a + 30)}A5.400 5.400 0 00${P(5.4, a - 30)}z`; return d; };
  const IC = { gun: 'M12 29V13c0-4 1.600-7 4-10 2.400 3 4 6 4 10v16zM12 23h8M3 29V19c0-3 1-5 2.500-7C7 14 8 16 8 19v10zM24 29V19c0-3 1-5 2.500-7 1.500 2 2.500 4 2.500 7v10z', ir: 'M6 26l3-3M9 23L22 10c2-2 4-4 5-7-3 1-5 3-7 5L7 21zM7 21l-4-1 5-5M11 25l1 4 5-5', bomb: 'M16 29c-5-4-6-9-6-13 0-3 2-5 6-5s6 2 6 5c0 4-1 9-6 13zM12 11l-2-8M20 11l2-8M16 11V3M10 3h12', nuke: trefoil(), rocket: 'M5 27l3-8M8 19L20 7c2-1.500 4-2.500 6-3-.5 2-1.500 4-3 6L11 22zM8 19l-3 0 3-4M11 22l0 3 4-3M12 27l9-9M24 15l3-3', off: 'M16 3a13 13 0 100 26 13 13 0 000-26zM7 7l18 18' }; IC.agm = IC.ir;
  const last = {}; const put = (id, v) => { if (last[id] !== v) { last[id] = v; $(id).textContent = v; } }, icon = (id, k) => { if (last[id] !== k) { last[id] = k; $(id).setAttribute('d', IC[k]); $(id).classList.toggle('fill', k === 'nuke'); } };
  ui.labels = () => {
    const p = G.player; if (!p) return; const w = p.weapon, off = p.wi < 0, k = off ? 'off' : w ? (w.W.tv ? 'bomb' : w.W.kind === 'radar' ? 'ir' : w.W.kind) : 'ir';
    icon('i-fire', p.gunSel ? 'gun' : k); put('n-wpn', p.gunSel ? p.T.gun.short + ' ' + p.ammo : off || !w ? 'OFF' : w.W.short + ' x ' + w.n); put('n-mode', p.lock ? 'LOCK' : p.bore ? 'BORE' : 'SCAN'); put('n-rng', p.radar ? String(p.rr) : 'OFF'); put('n-flare', String(p.flares)); put('n-auto', p.T.tfr ? 'Raso' : 'Auto'); const l = G.views(); put('n-view', { insegui: 'Esterna', cabina: 'Cabina', mirino: 'Mirino' }[l[(l.indexOf(G.view) + 1) % l.length]]);
    const c = body.classList, cl = (n, v) => { if (last[n] !== v) { last[n] = v; c.toggle(n, v); } }; cl('heli', !!p.T.heli); cl('norad', !p.T.scope); cl('nobore', !G.sparrow(p)); { const k = p.lock ? 'held' : '', o = p.bore ? 'held' : ''; if (last.lb !== k) $('b-lock').classList.toggle('held', !!(last.lb = k)); if (last.bb !== o) { last.bb = o; $('b-bore').setAttribute('aria-pressed', !!o); } } cl('down', !p.alive); cl('noej', !!p.T.heli || (G.state === 'play' && !G.canEject())); cl('flips', !!p.T.heli && G.opt.volo === 'libero'); cl('nogear', !!p.T.heli && !p.T.rgear);
    { const g = p.gearK > .97 && p.gearDn ? 'on' : p.gearK < .03 && !p.gearDn ? 'off' : 'mv'; if (last.gr !== g) { last.gr = g; $('b-gear').dataset.g = g; } if (last.gd !== p.gearDn) { last.gd = p.gearDn; put('n-gear', p.gearDn ? 'ON' : 'OFF'); $('b-gear').setAttribute('aria-pressed', p.gearDn); $('b-gear').setAttribute('aria-label', p.gearDn ? 'Carrello giù' : 'Carrello su'); } const o = p.ctrl.over > .4; if (last.ov !== o) { last.ov = o; $('stick').classList.toggle('over', o); } }
    if (last.rd !== p.radar) { last.rd = p.radar; $('b-radar').setAttribute('aria-pressed', p.radar); } if (last.au !== !!G.auto) { last.au = !!G.auto; $('b-auto').classList.toggle('on', !!G.auto); }
    if (last.t !== inp.thr || last.ty !== p.type) { last.t = inp.thr; last.ty = p.type; const f = inp.thr <= .004 ? 3.7 : via(inp.thr, 1, 0) * 100, h = $('thr-r'); h.style.setProperty('--f', f.toFixed(1) + '%'); put('thr-n', Math.round(inp.thr * 100) + '%'); put('thr-ab', p.T.ab ? 'PB' : 'MAX'); $('thr').dataset.z = zone(inp.thr); $('thr').setAttribute('aria-valuenow', Math.round(inp.thr * 100)); }
    const lock = p.seek.state === 3; if (last.lk !== lock) { last.lk = lock; $('b-fire').classList.toggle('lock', lock); }
  };
  G.onSpawn = p => {
    ui.ejUp();
    zn = zone(inp.thr); const T = p.T, tip = T.big ? 'Premi Arma: la stiva si apre. Poi tieni premuto per sganciare' : T.tfr ? 'Raso: il radar di profilo segue il terreno da solo' : p.type === 'a4' ? 'AGM-62: tieni il bersaglio al centro del riquadro TV, poi fuoco' : p.type === 'mig21' ? 'K-13: mettiti in coda e lancia quando il ronzio sale' : p.type === 'mig17' ? 'Solo cannoni: vira più stretto di loro e resta in coda' : p.type === 'huey' ? 'La Minigun spara dove guardi: trascina lo schermo' : p.type === 'ah1' ? 'La Minigun segue lo sguardo. TOW quando il rombo è rosso' : p.type === 'mi24' ? 'La mitragliatrice segue lo sguardo. Falanga: rombo rosso' : p.type === 'f4' ? 'AIM-9: lancia al ronzio alto. AIM-7: LOCK, poi lancia. MODE su BORE prende chi guardi' : p.type === 'f5' ? 'Razzi LAU-3/A: cadono nel cerchietto giallo. Tieni premuto per la raffica' : 'Bombe pronte: punta un ponte';
    if (ui.tipFor !== p.type) { ui.tipFor = p.type; setTimeout(() => { if (G.state === 'play' && G.player === p && p.alive) G.say(ui.touch ? tip : tip.replace('Premi Arma', 'Premi R'), 'info', 6); }, 9000); if (T.heli && G.opt.volo === 'libero') setTimeout(() => { if (G.state === 'play' && G.player === p && p.alive) G.say(ui.touch ? 'Cloche spinta fino al bordo: l’elicottero si capovolge' : 'Due colpi su una direzione, tieni il secondo: si capovolge', 'info', 6); }, 24000); }
  };
}
