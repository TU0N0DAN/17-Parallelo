/* What a MAYDAY breaks. A hit that leaves the player's aircraft badly hurt (Plane.critical) draws here one of many outcomes: nothing but the alarm, one thing broken or several, each light or bad, or, one time in five,
   the end of her (doom: she rolls by herself and burns, as it has always been). Everything else can be flown, more or less well, and brought back to a runway, where she is repaired.
   Each failure is one line of LIST: how often it is drawn (w), on which aircraft (ok), and what it does (run: s is 1 light or 2 bad; it writes in p.dmg and returns what is said to the pilot). What the marks in p.dmg do to
   the flying is at the end and in 08-plane (power, limp, legs, roll); what they look like, in look(); the lamps in 12a-cockpit and the words on the left of the HUD in 12-hud (ills) */
{
  const G = window.G, U = G.U, W = G.W, fx = G.fx, R = U.rand, V3 = THREE.Vector3, a = new V3(), P = G.Plane.prototype;
  const F = G.FAIL = { DOOM: .2, CLEAN: .15, BAD: .45, MORE: [.45, .2], FIRE: .3, HYD: .6 };      // how likely: the end of her; no piece lost; a failure being a bad one; a second and a third failure; fire on board. HYD: over this the pumps move nothing but the stick
  /* the marks that are not there on a whole aircraft. out: engines dead, one bit each; engL: power lost by the others; surge: it comes and goes; hyd: pressure gone, 0 to 1, hydR: how fast it goes; elec, pit: 1 flickers, 2 dark; leak: fuel lost in a second;
     gear: 1 stuck where it is, 2 a leg that will not hold; drag: torn skin; fire: health lost in a second */
  F.marks = () => ({ out: 0, engL: 0, surge: 0, hyd: 0, hydR: 0, elec: 0, leak: 0, gear: 0, pit: 0, drag: 0, fire: 0 });
  /* the engines of an aircraft: on those with propellers (AC-130, Tu-95) T.eng is empty, and they are the propellers */
  F.engs = T => T.eng.length ? T.eng : T.props || T.eng;
  const side = x => x > .3 ? 1 : x < -.3 ? -1 : 0, name = (p, i) => { const s = side(F.engs(p.T)[i][0]); return F.engs(p.T).length < 2 || !s ? TX('Engine', 'Motore') : F.engs(p.T).length > 2 ? TX('Engine ', 'Motore ') + (i + 1) : s > 0 ? TX('Right engine', 'Motore destro') : TX('Left engine', 'Motore sinistro'); };
  const fixed = p => !p.T.heli, hurtJam = (p, k, s) => { const D = p.dmg, g = Math.random() < .5 ? -1 : 1; if (k === 'ai' && !D.ai) D.sa = g; if (k === 'ru' && !D.ru) D.sr = g; D[k] = Math.max(D[k], s > 1 ? 1 : .5); };
  const LIST = F.LIST = {
    engOut: { w: 15, ok: fixed, run(p) { const i = Math.random() * F.engs(p.T).length | 0; p.dmg.out |= 1 << i; if (F.engs(p.T).length > 4) p.dmg.out |= 1 << (i ^ 1); return name(p, i) + TX(' out', ' spento'); } },                                     // one engine is gone; with a single one she becomes a glider
    engDmg: { w: 17, ok: () => true, run(p, s) { const D = p.dmg; D.engL = Math.max(D.engL, s > 1 ? R(.45, .65) : R(.2, .35)); if (Math.random() < .5) D.surge = s; return s > 1 ? TX('Engine power failing', 'Motore: poca potenza') : TX('Engine damaged', 'Motore danneggiato'); } },
    wing: { w: 11, ok: p => fixed(p) && !p.dmg.wing, run(p, s) { if (s > 1) { p.shed('ai'); return ''; } hurtJam(p, 'ai', 1); p.dmg.drag += .18; return TX('Wing skin torn', 'Ala squarciata'); } },                                                           // bad: half of it comes off (shed)
    tail: { w: 11, ok: fixed, run(p, s) { if (s > 1 && !p.dmg.fin && p.T.base !== 'b2' && p.T.base !== 's70') { p.shed('ru'); return ''; } hurtJam(p, 'el', s); p.dmg.drag += .08; return TX('Tail damaged', 'Coda danneggiata'); } },
    surf: { w: 15, ok: () => true, run(p, s) { const l = ['el', 'ai', 'ru'].sort(() => Math.random() - .5).slice(0, s); for (const k of l) hurtJam(p, k, 2); return s > 1 ? TX('Control surfaces lost', 'Superfici di comando perse') : TX('A control surface lost', 'Persa una superficie di comando'); } },
    gear: { w: 10, ok: p => !p.ground && (fixed(p) || !!p.T.rgear), run(p, s) { p.dmg.gear = p.T.heli ? 1 : s > 1 && p.gearK < .5 ? 1 : 2; return p.dmg.gear > 1 ? TX('Gear leg damaged', 'Gamba del carrello danneggiata') : TX('Gear jammed', 'Carrello bloccato'); } },
    hyd: { w: 14, ok: () => true, run(p, s) { p.dmg.hyd = Math.max(p.dmg.hyd, .2); p.dmg.hydR = s > 1 ? 1 / 30 : 1 / 90; return s > 1 ? TX('Hydraulic pressure lost', 'Pressione idraulica persa') : TX('Hydraulic leak', 'Perdita idraulica'); } },
    elec: { w: 11, ok: () => true, run(p, s) { p.dmg.elec = Math.max(p.dmg.elec, s); return s > 1 ? TX('Electrical failure', 'Impianto elettrico fuori uso') : TX('Electrical fault: radar lost', 'Guasto elettrico: radar perso'); } },
    fuel: { w: 13, ok: () => true, run(p, s) { p.dmg.leak = Math.max(p.dmg.leak, s > 1 ? .0062 : .0024); return s > 1 ? TX('Fuel tank holed', 'Serbatoio forato') : TX('Fuel leak', 'Perdita di carburante'); } },
    pit: { w: 9, ok: () => true, run(p, s) { p.dmg.pit = Math.max(p.dmg.pit, s); return s > 1 ? TX('Cockpit hit: instruments lost', 'Abitacolo colpito: strumenti persi') : TX('Cockpit hit', 'Abitacolo colpito'); } }
  };
  const draw = (p, used) => { const l = Object.keys(LIST).filter(k => !used.includes(k) && LIST[k].ok(p)); let t = 0; for (const k of l) t += LIST[k].w; t *= Math.random(); for (const k of l) if ((t -= LIST[k].w) <= 0) return k; return l[0]; };
  /* one failure, by name or drawn; for a trial too: G.FAIL.cause(G.player, 'engOut', 2) */
  F.cause = (p, k, s = Math.random() < F.BAD ? 2 : 1) => { const t = LIST[k].run(p, s); if (t && p.player) G.say(t, s > 1 ? 'heavy' : 'medium', 4); return k; };
  F.strike = p => {
    const D = p.dmg; p.mdRoll = 0; F.what = []; if (Math.random() < F.DOOM && !p.ground) { p.mdRoll = Math.random() < .5 ? -1 : 1; D.fire = .01 / 3; F.what.push('doom'); return; }
    if (Math.random() < F.FIRE) { D.fire = R(.0012, .0026); D.fireT = R(25, 70); if (p.player) G.say(TX('Fire on board', 'Fuoco a bordo'), 'heavy', 4); } else D.fire = 0;
    if (Math.random() < F.CLEAN) { if (p.player && !D.fire) G.say(TX('Heavy hit: no system lost', 'Colpo pesante: nessun impianto perso'), 'medium', 4); return; }
    for (let i = 0; i < 3; i++) { if (i && Math.random() > F.MORE[i - 1]) break; F.what.push(F.cause(p, draw(p, F.what))); }
  };
  Object.defineProperties(P, {
    /* out of control: nothing to be done but to eject */
    doom: { get() { return this.mayday && !!this.mdRoll; } },
    /* what the engines still give, 0 to 1 */
    power: { get() { const D = this.dmg, n = F.engs(this.T).length; if (this.doom) return n > 1 ? .62 : .5; if (!D.out && !D.engL) return 1; let k = 0; for (let i = 0; i < n; i++) if (!(D.out >> i & 1)) k++; return k / n * (1 - D.engL) * (D.surge ? 1 - .55 * D.surge / 2 * U.smooth(.55, .8, U.noise(this.age * 1.3, this.id + 3)) : 1); } }
  });
  F.allOut = p => !p.T.heli && p.dmg.out > 0 && p.dmg.out === (1 << F.engs(p.T).length) - 1; F.dead = (p, i) => !!(p.dmg.out >> i & 1); F.noAb = p => p.doom || p.dmg.engL > .3 || F.allOut(p);
  F.engine = p => p.doom || p.dmg.out || p.dmg.engL > .4 ? 2 : p.dmg.engL ? 1 : 0;
  /* the glass of the HUD: it flickers, or shows something only now and then */
  F.dark = p => { const k = Math.max(p.dmg.elec, p.dmg.pit); return !k ? false : U.noise(performance.now() / (k > 1 ? 130 : 90), 7.7) < (k > 1 ? .8 : .3); };
  /* every step, in the player's aircraft: what goes on getting worse, or burns out */
  P.suffer = function (dt) {
    const D = this.dmg; if (!this.mayday) return; if (D.hydR) D.hyd = Math.min(1, D.hyd + D.hydR * dt); if (D.leak && this.fuel > 0 && !this.ground) this.fuel = Math.max(0, this.fuel - D.leak * dt);
    if (D.fireT && (D.fireT -= dt) <= 0) { D.fire = D.fireT = 0; if (this.player) G.say(TX('Fire out', 'Fuoco spento'), 'good', 3); }
    if (D.elec && this.player) { this.lock = null; if (G.auto) G.auto = null; } if (D.hyd > F.HYD && G.auto && this.player) G.auto = null; if (D.surge && this.player && !this.ground && this.power < (1 - D.engL) * .8) G.shake = Math.max(G.shake, .16);
  };
  /* on the stick: no pressure, no strength; a dead engine pulls the nose to its side, and wants the rudder */
  P.faults = function () {
    const D = this.dmg, c = this.ctrl; if (!this.mayday || this.doom) return; const air = this.ground ? 0 : 1;
    if (D.hyd) { c.pitch *= 1 - .5 * D.hyd; c.roll *= 1 - .5 * D.hyd; c.yaw *= 1 - .6 * D.hyd; if (D.hyd > F.HYD) c.brake = 0; }
    if (D.out && air && !this.T.heli) { let s = 0; F.engs(this.T).forEach((e, i) => { if (D.out >> i & 1) s += e[0]; }); const k = U.clamp(s / (this.T.span * .2), -1, 1) * (this.ab ? 1 : this.thr) * this.rpm; c.yaw = U.clamp(c.yaw + .42 * k, -1, 1); c.roll = U.clamp(c.roll + .1 * k, -1, 1); }
    if (D.engL && this.T.heli && c.coll > 0) c.coll *= 1 - .9 * D.engL;
  };
  /* what is seen of it from outside: black smoke from the engine that is out, a white trail of fuel from the wing */
  P.marks = function (dt, far) {
    const D = this.dmg, T = this.T, v = this.vel; if (!this.mayday || this.pos.distanceToSquared(G.camPos) > 1.6e8) return; this.mkT = (this.mkT || 0) - dt; if (this.mkT > 0) return; this.mkT = far ? .12 : .045;
    F.engs(T).forEach((e, i) => { if (!(D.out >> i & 1)) return; this.at(e, a); fx.puff(a.x, a.y, a.z, v.x * .3, v.y * .3 + 2, v.z * .3, T.big ? 1.4 : .7, T.big ? 6 : 3.3, 1.8, 0x1e1b19, 0x4b4643, { drag: 2 }); if (D.fire && Math.random() < .6) fx.puff(a.x, a.y, a.z, v.x * .7, v.y * .7, v.z * .7, 1.3, .5, .25, 0xffc050, 0xd8441a, { glow: 1, row: G.SENSE.fire }); });
    if (D.leak && this.fuel > 0) { const s = D.sa || (this.id & 1 ? 1 : -1); this.at([s * (T.heli ? .8 : T.span * .2), T.heli ? -.4 : 0, T.len * .12], a); fx.puff(a.x, a.y, a.z, v.x * .15, v.y * .15 - 1, v.z * .15, .5, D.leak > .004 ? 3 : 2, 1.6, 0xf3f6f8, 0xdfe6ea, { drag: 2.4 }); }
    if (D.surge && this.power < (1 - D.engL) * .8 && Math.random() < .35) { this.at(F.engs(T)[0], a); fx.spot(a.x, a.y, a.z, 4.5, 0xff9a4a, .9, G.SENSE.burner); }
  };
}
