/* Aircraft: performance figures, loadouts and the low-poly models themselves.
   Models are drawn nose at z=0 and shifted so the centre of gravity sits at the origin; forward is -z. */
{
  const U = G.U, GB = G.GB, V3 = THREE.Vector3, D = U.D2R;

  /* ---------- weapons ---------- */
  /* run: how far the motor carries it, m of path flown (25 nm the radar ones, 5 nm the heat seekers, 20 km the LGM). Then it goes out and the missile falls */
  G.WPN = {
    aim9: { name: 'AIM-9 Sidewinder', short: 'AIM-9', kind: 'ir', run: 5 * 1852 + 2000, cone: 13 * D, aspect: 90 * D, min: 320, max: 3600, lock: .75, turn: .62, life: 10, mean: .74, spd: 560, dmg: 90, fuze: 15, gimbal: 42 * D, call: 'Fox Two!' },
    k13: { name: 'K-13', short: 'K-13', kind: 'ir', run: 5 * 1852 + 2000, cone: 12 * D, aspect: 52 * D, min: 320, max: 3100, lock: .95, turn: .52, life: 9.5, mean: .74, spd: 520, dmg: 85, fuze: 14, gimbal: 30 * D, call: TX('K-13 away!', 'Lancio K-13!') },
    aim7: { name: 'AIM-7 Sparrow', short: 'AIM-7', kind: 'radar', run: 25 * 1852, cone: 30 * D, min: 900, max: 11000, lock: 1.9, turn: .44, life: 17, mean: .6, spd: 720, dmg: 125, fuze: 19, gimbal: 58 * D, far: { life: 60, drag: .015 }, call: 'Fox One!' },
    /* aspect: a heat seeker takes its LOCK only in the rear half of a target; those with all: 1 (AIM-9X, R-73, Stinger, Strela) from every side, but in the half in front of it flares draw them off half as often again (G.decoy, 09-weapons; Vincenzo). today's: aim120 and r77 carry a radar of their own (active): they need no help after the launch, and sent off with no target they look for one by themselves, friend or foe */
    aim9x: { name: 'AIM-9X Sidewinder', short: 'AIM-9X', kind: 'ir', run: 5 * 1852, sure: 1, all: 1, cone: 24 * D, aspect: 180 * D, min: 260, max: 4600, lock: .5, turn: 1.05, life: 12, mean: .76, spd: 640, dmg: 100, fuze: 15, gimbal: 80 * D, call: 'Fox Two!' },
    r73: { name: 'R-73', short: 'R-73', kind: 'ir', run: 5 * 1852, sure: 1, all: 1, cone: 22 * D, aspect: 180 * D, min: 280, max: 4300, lock: .6, turn: .95, life: 11, mean: .76, spd: 620, dmg: 95, fuze: 15, gimbal: 70 * D, call: TX('R-73 away!', 'Lancio R-73!') },
    aim120: { name: 'AIM-120 AMRAAM', short: 'AIM-120', kind: 'radar', run: 25 * 1852, active: 1, sure: 1, cone: 40 * D, min: 700, max: 14000, lock: 1.3, turn: .62, life: 22, mean: .66, spd: 860, dmg: 130, fuze: 19, gimbal: 65 * D, far: { life: 60, drag: .012 }, call: 'Fox Three!' },
    r77: { name: 'R-77', short: 'R-77', kind: 'radar', run: 25 * 1852, active: 1, sure: 1, cone: 40 * D, min: 700, max: 13000, lock: 1.4, turn: .6, life: 21, mean: .66, spd: 840, dmg: 125, fuze: 19, gimbal: 62 * D, far: { life: 60, drag: .012 }, call: TX('R-77 away!', 'Lancio R-77!') },
    /* tv: falls without an engine and can steer. laser: flies to whatever is lit by a laser of its own side (G.spots), and only as long as it is lit.
       gps: flies by itself to coordinates given before the release (G.setGps) */
    gbu27: { name: TX('Laser-guided LGB', 'LGB a guida laser'), short: 'LGB', kind: 'agm', tv: true, laser: true, cone: 13 * D, min: 700, max: 12000, lock: .8, turn: .55, life: 70, spd: 60, dmg: 1300, r: 130, boom: 2.3, col: .2, fuze: 6, gimbal: 3, call: TX('LGB released', 'LGB sganciata') },
    /* cam: a powered missile steered by the laser turret of the aircraft that fired it (G.camAim): to the laser lock if there is one, otherwise to wherever the turret looks, all the way down */
    lodestar: { name: 'Laser Guided Missile', short: 'LGM', kind: 'agm', cam: true, run: 20000, lock: 0, turn: 1.1, life: 90, spd: 340, dmg: 520, r: 52, boom: .92, col: .2, fuze: 6, gimbal: 4, call: '' },
    gbu31: { name: 'JDAM', short: 'JDAM', kind: 'agm', tv: true, gps: true, cone: 13 * D, min: 700, max: 12000, lock: .3, turn: .55, life: 130, spd: 60, dmg: 900, r: 120, boom: 2, col: .3, fuze: 6, gimbal: 3, call: TX('JDAM released', 'JDAM sganciata') },
    gbu43: { name: 'GBU-43 MOAB', short: 'MOAB', kind: 'agm', tv: true, gps: true, cone: 13 * D, min: 700, max: 12000, lock: .3, turn: .4, life: 130, spd: 60, dmg: 3000, r: 300, boom: 4, col: .6, fuze: 6, gimbal: 3, call: TX('MOAB released: get clear', 'MOAB sganciata: allontanati') },
    sam: { name: 'S-75', short: 'S-75', kind: 'radar', turn: .34, life: 19, spd: 640, dmg: 85, fuze: 26, gimbal: 3 },
    hawk: { name: 'HAWK', short: 'HAWK', kind: 'radar', turn: .36, life: 17, spd: 640, dmg: 80, fuze: 24, gimbal: 3 },
    /* the Kinzhal of the MiG-31: goes by itself to coordinates of the GPS map, like the JDAM, but with an engine, on a high path and far faster than anything else. hyper: flown by G.KINZ (09c-kinzhal); every figure is the game's, scaled to its map, not a measure of the real one */
    kinzhal: { name: 'Kh-47M2 Kinzhal', short: 'KINZHAL', kind: 'agm', gps: true, hyper: true, burn: 13, cone: 13 * D, min: 4000, max: 60000, lock: .3, turn: .5, life: 600, spd: 60, dmg: 2200, r: 170, boom: 3, col: .6, fuze: 12, gimbal: 3, call: TX('Kinzhal away!', 'Lancio Kinzhal!') },
    /* the SCALP of the Ukrainian MiG-31, the same missile as the Storm Shadow: to coordinates of the GPS map, low over the ground. cruise: flown by G.SCALP (09d-scalp) */
    scalp: { name: 'SCALP / Storm Shadow', short: 'SCALP', kind: 'agm', gps: true, cruise: true, cone: 13 * D, min: 5000, max: 62000, lock: .3, turn: .5, life: 900, spd: 60, dmg: 1500, r: 130, boom: 2.3, col: .32, fuze: 8, gimbal: 3, call: TX('SCALP away!', 'Lancio SCALP!') },
    mk82: { name: TX('Mk 82 500 lb', 'Mk 82 da 227 kg'), short: 'MK 82', kind: 'bomb', r: 82, dmg: 150, boom: 1, rate: 13 },
    mk82r: { name: TX('Mk 82 retarded', 'Mk 82 frenata'), short: 'MK 82', kind: 'bomb', r: 82, dmg: 150, boom: 1, rate: 12, drag: .55 },
    m117: { name: TX('M117 750 lb', 'M117 da 340 kg'), short: 'M117', kind: 'bomb', r: 95, dmg: 190, boom: 1.2, rate: 9 },
    fab250: { name: 'FAB-250', short: 'FAB-250', kind: 'bomb', r: 84, dmg: 155, boom: 1.05, rate: 11 },
    fab500: { name: 'FAB-500', short: 'FAB-500', kind: 'bomb', r: 112, dmg: 240, boom: 1.35, rate: 8 },
    agm62: { name: 'AGM-62 Walleye', short: 'AGM-62', kind: 'agm', tv: true, cone: 11 * D, min: 700, max: 9500, lock: .9, turn: .5, life: 60, spd: 60, dmg: 520, r: 105, boom: 1.6, col: .3, fuze: 6, gimbal: 3, call: TX('Walleye released', 'Walleye sganciata') },      // glides, no engine: a television eye in the nose holds the picture it was shown
    kab500: { name: 'KAB-500T', short: 'KAB-500', kind: 'agm', tv: true, cone: 11 * D, min: 700, max: 9500, lock: .9, turn: .5, life: 60, spd: 60, dmg: 520, r: 105, boom: 1.6, col: .3, fuze: 6, gimbal: 3, call: TX('KAB-500T released', 'KAB-500T sganciata') },      // the Russian one, the same in every way
    rkt: { name: TX('70 mm rockets', 'Razzi da 70 mm'), short: 'FFAR 70', kind: 'rocket', r: 30, dmg: 80, boom: .71, rate: 5.5, spd: 620, life: 6 },
    lau3: { name: TX('LAU-3/A 70 mm rockets', 'Razzi LAU-3/A da 70 mm'), short: 'LAU-3', kind: 'rocket', r: 30, dmg: 80, boom: .71, rate: 5.5, spd: 620, life: 6 },
    tow: { name: 'BGM-71 TOW', short: 'TOW', kind: 'agm', cone: 16 * D, min: 260, max: 4600, lock: 1, turn: .95, life: 17, spd: 340, dmg: 330, r: 30, fuze: 5, gimbal: 3, call: 'TOW!' },
    at2: { name: '9M17 Falanga', short: 'FALANGA', kind: 'agm', cone: 16 * D, min: 300, max: 5200, lock: 1, turn: .95, life: 17, spd: 380, dmg: 330, r: 30, fuze: 5, gimbal: 3, call: 'Falanga!' },
    s5: { name: TX('S-5 57 mm rockets', 'Razzi S-5 da 57 mm'), short: 'S-5', kind: 'rocket', r: 28, dmg: 72, boom: .68, rate: 6.5, spd: 620, life: 6 },
    /* the guided missiles of today's attack helicopters. by: who keeps them on their target (guided, 09-weapons). sal: the spot of a laser, the helicopter's own or a friend's; up first, then down on top of the target. beam: rides the laser beam
       that the helicopter holds on the target, flat and very fast. cmd: steered by radio along the crew's line of sight, a little above it until the end. hold: how far off the nose the target may go while the missile is on its way.
       Ranges and speeds are the real ones as they are published, on the map's own scale */
    agm114: { name: 'AGM-114 Hellfire', short: 'HELLFIRE', kind: 'agm', by: 'sal', hold: 110 * D, cone: 36 * D, min: 500, max: 8000, lock: .8, turn: .8, life: 30, spd: 430, drag: .02, dmg: 420, r: 34, boom: 1, fuze: 5, gimbal: 3, call: TX('Hellfire away!', 'Lancio Hellfire!') },
    vikhr: { name: '9K121 Vikhr', short: 'VIKHR', kind: 'agm', by: 'beam', hold: 35 * D, cone: 14 * D, min: 400, max: 9000, lock: .8, turn: 1.1, life: 22, spd: 600, drag: .012, dmg: 360, r: 30, boom: .9, fuze: 5, gimbal: 3, call: TX('Vikhr away!', 'Lancio Vikhr!') },
    ataka: { name: '9M120 Ataka', short: 'ATAKA', kind: 'agm', by: 'cmd', hold: 60 * D, cone: 20 * D, min: 400, max: 6000, lock: .8, turn: 1, life: 18, spd: 520, drag: .02, dmg: 340, r: 30, boom: .9, fuze: 5, gimbal: 3, call: TX('Ataka away!', 'Lancio Ataka!') },
    hydra: { name: TX('Hydra 70 rockets, 70 mm', 'Razzi Hydra 70 da 70 mm'), short: 'HYDRA 70', kind: 'rocket', r: 30, dmg: 80, boom: .71, rate: 5.5, spd: 620, life: 6 },
    s8: { name: TX('S-8 80 mm rockets', 'Razzi S-8 da 80 mm'), short: 'S-8', kind: 'rocket', r: 33, dmg: 92, boom: .78, rate: 5.5, spd: 620, life: 6 },
    /* the small heat seekers a helicopter carries against other aircraft: from every side, like the ones fired from the ground, but not far */
    atas: { name: 'AIM-92 Stinger', short: 'STINGER', kind: 'ir', run: 4800, sure: 1, all: 1, cone: 20 * D, aspect: 180 * D, min: 200, max: 4000, lock: .6, turn: .9, life: 10, mean: .76, spd: 600, dmg: 85, fuze: 13, gimbal: 60 * D, call: 'Stinger!' },
    igla: { name: '9K38 Igla-V', short: 'IGLA-V', kind: 'ir', run: 5200, sure: 1, all: 1, cone: 20 * D, aspect: 180 * D, min: 200, max: 4000, lock: .6, turn: .85, life: 10, mean: .76, spd: 570, dmg: 85, fuze: 13, gimbal: 55 * D, call: 'Igla!' },
    strela: { name: 'Strela', short: 'STRELA', kind: 'ir', all: 1, turn: .44, life: 7.5, spd: 520, dmg: 44, fuze: 13, gimbal: 2.4 },
    chap: { name: 'Stinger', short: 'STINGER', kind: 'ir', all: 1, turn: .44, life: 7.5, spd: 520, dmg: 44, fuze: 13, gimbal: 2.4 },
    /* the AC-130's guns. A shell flies to the point in the gunner's sight (G.fireShell); off: where the barrel is, rate: rounds per second. col, above: how big the explosion is against the atomic bomb's (fx.tower; the shells make a round cloud, fx.sphere) */
    m102: { name: TX('105 mm howitzer', 'Obice da 105 mm'), short: TX('HOWITZER 105', 'OBICE 105'), kind: 'shell', r: 100, dmg: 700, boom: 1.7, col: .5, rate: .3, v: 560, life: 16, off: [-3.6, -1.1, 6.4] },
    l60: { name: TX('40 mm Bofors', 'Bofors da 40 mm'), short: 'BOFORS 40', kind: 'shell', r: 30, dmg: 150, boom: .6, col: .25, rate: 2, v: 850, life: 11, off: [-3.4, -1, 4.4] },
    nuke: { name: 'NUKE', short: 'NUKE', kind: 'nuke', r: 1300, rate: .5 }
  };

  /* ---------- aircraft ----------
     speeds m/s, accelerations m/s2, rates rad/s. gun.per = rounds per simulated bullet. */
  const VUL = (n, off) => ({ name: 'M61 Vulcan', short: 'VULCAN', n, rps: 100, per: 2, dmg: 6.5, v: 1030, spread: .0055, col: 0xffa04a, snd: 'vulcan', off });
  /* the 30 mm of the A-10 and of the Su-25, the same for both: ex, how far from where it bursts a shell still does harm, m */
  const G30 = (name, short, off, col) => ({ name: name + TX(' 30 mm explosive', ' da 30 mm esplosivo'), short, n: 1150, rps: 65, per: 2, dmg: 22, v: 1010, spread: .0052, life: 2.4, ex: 9, col, snd: 'gau', off });
  G.TYPES = {
    f4: { side: 'us', name: 'F-4', nick: 'Phantom II', role: TX('Fighter', 'Caccia'), since: 1960, len: 19.2, span: 11.7, cg: 10.6, gear: 2.5, hp: 105, vStall: 72, vCorner: 215, vMil: 300, vAB: 425, aMil: 8.6, aAB: 15.5, ki: 105, pitch: .56, roll: 2.7, yaw: .22, resp: 5, gun: VUL(2000, [0, -1, -10]), wpn: [['aim9', 4], ['aim7', 4], ['mk82', 6]], flares: 16, navy: 1, hook: [-.5, 4.2, 3.3, .62], cam: [27, 6.2], eye: [0, 1.4, -5.3], eng: [[.72, -.35, 5.4], [-.72, -.35, 5.4]], ab: 1.05, tone: .85, smoke: 1 },
    f105: { side: 'us', name: 'F-105', nick: 'Thunderchief', role: TX('Fighter-bomber', 'Cacciabombardiere'), since: 1958, len: 19.6, span: 10.6, cg: 11, gear: 2.7, hp: 125, vStall: 80, vCorner: 240, vMil: 315, vAB: 445, aMil: 8.2, aAB: 14.5, ki: 130, pitch: .44, roll: 2.5, yaw: .2, resp: 4.6, gun: VUL(1028, [-.5, 0, -10]), wpn: [['mk82', 18], ['aim9', 2]], flares: 14, cam: [28, 6.4], eye: [0, 1.4, -5.8], eng: [[0, 0, 8.4]], ab: 1.25, tone: .8 },
    f111: { side: 'us', name: 'F-111', nick: 'Aardvark', role: TX('Low-level bomber', 'Bombardiere a bassa quota'), since: 1967, len: 22.4, span: 19.2, cg: 12.4, gear: 2.7, hp: 135, vStall: 66, vCorner: 225, vMil: 310, vAB: 455, aMil: 7.8, aAB: 14.5, ki: 135, pitch: .4, roll: 1.9, yaw: .2, resp: 4.2, gun: VUL(2000, [.6, -.7, -10]), wpn: [['mk82r', 24], ['aim9', 2]], flares: 20, cam: [32, 7.4], eye: [-.5, 1.25, -5.8], eng: [[.78, -.1, 9], [-.78, -.1, 9]], ab: 1.1, tone: .75, swing: true, tfr: true },
    a4: { side: 'us', name: 'A-4', nick: 'Skyhawk', role: TX('Attack, US Navy', 'Attacco, US Navy'), since: 1956, navy: 2, hook: [-.62, 2.3, 2.7, .68], len: 12.2, span: 8.4, cg: 6.6, gear: 2.35, hp: 95, vStall: 62, vCorner: 195, vMil: 295, vAB: 295, aMil: 7.8, aAB: 7.8, ki: 100, pitch: .6, roll: 3.3, yaw: .25, resp: 5.6, gun: { name: 'Colt Mk 12', short: 'MK 12', n: 400, rps: 34, per: 1, dmg: 8, v: 1010, spread: .0065, col: 0xffa04a, snd: 'gsh', off: [.62, -.45, -2.6], two: 1 }, wpn: [['agm62', 3], ['mk82', 6]], loads: { bombe: { name: '3 AGM-62, 6 Mk 82', wpn: [['agm62', 3], ['mk82', 6]] }, aria: { name: '2 AIM-9, 6 Mk 82', wpn: [['aim9', 2], ['agm62', 1], ['mk82', 6]] } }, flares: 14, cam: [20, 5], eye: [0, 1.08, -3.15], eng: [[0, .1, 4.5]], tone: .95, smoke: 1 },
    /* gun.pair: both barrels fire together. loads: what can be hung under the wings, chosen before the flight */
    f5: { side: 'us', name: 'F-5E', nick: 'Tiger II', role: TX('Light fighter', 'Caccia leggero'), since: 1972, len: 14.4, span: 8.2, cg: 8, gear: 2.1, hp: 90, vStall: 68, vCorner: 205, vMil: 298, vAB: 412, aMil: 8.4, aAB: 14.8, ki: 108, pitch: .62, roll: 3.1, yaw: .24, resp: 5.6, gun: { name: TX('twin M39A2 20 mm', 'due M39A2 da 20 mm'), short: 'M39A2', n: 560, rps: 50, per: 2, pair: 1, dmg: 7, v: 1010, spread: .0062, col: 0xffa04a, snd: 'gsh', off: [.2, .3, -6.3] }, wpn: [['aim9', 2], ['lau3', 38], ['mk82', 6]], loads: { bombe: { name: '6 Mk 82, 2 AIM-9', wpn: [['aim9', 2], ['lau3', 38], ['mk82', 6]] }, aria: { name: '4 AIM-9', wpn: [['aim9', 4], ['lau3', 38]] } }, flares: 14, cam: [21.5, 5.1], eye: [0, .98, -3.35], eng: [[.32, .1, 5.6], [-.32, .1, 5.6]], ab: .8, tone: 1 },
    b52: { side: 'us', name: 'B-52', nick: 'Stratofortress', role: TX('Strategic bomber', 'Bombardiere strategico'), since: 1955, big: true, len: 47.7, span: 56.4, cg: 23, gear: 4.6, hp: 420, vStall: 76, vCorner: 190, vMil: 262, vAB: 262, aMil: 3.4, aAB: 3.4, ki: 95, pitch: .19, roll: .62, yaw: .1, resp: 2, wpn: [['mk82', 84], ['nuke', 1]], bay: { z0: 17.4, z1: 26.4, w: 3, h: 4.2, y: .1, e: 3 }, rot: .05, nose: .04, flares: 40, turret: { rng: 1150, dps: 34, off: [0, 1, 24] }, cam: [74, 17], eye: [0, 2.6, -19.5], eng: [[17.8, -.9, -1.2], [15.9, -.9, -1.2], [-17.8, -.9, -1.2], [-15.9, -.9, -1.2], [10.6, -.7, -6], [8.7, -.7, -6], [-10.6, -.7, -6], [-8.7, -.7, -6]], tone: .45, smoke: 1 },
    mig21: { side: 'vp', name: 'MiG-21', nick: 'Fishbed', role: TX('Fighter', 'Caccia'), since: 1959, len: 14.5, span: 7.15, cg: 7.6, gear: 2, hp: 85, vStall: 74, vCorner: 205, vMil: 295, vAB: 420, aMil: 8.8, aAB: 16.5, ki: 118, pitch: .63, roll: 3, yaw: .24, resp: 5.6, gun: { name: 'GSh-23', short: 'GSh-23', n: 500, rps: 57, per: 1, dmg: 7.5, v: 760, spread: .0068, col: 0x7dff8a, snd: 'gsh', off: [0, -.9, -5] }, wpn: [['k13', 4]], kits: { 0: { name: 'MiG-21 M', pit: 'mig21m', paint: 4 }, 3: { name: 'MiG-21 PFL', wpn: [['k13', 2]], pit: 'mig21', paint: 3 } }, flares: 12, cam: [22, 5.2], eye: [0, 1.12, -3.9], eng: [[0, 0, 4.6]], ab: 1.05, tone: 1 },
    mig17: { side: 'vp', name: 'MiG-17', nick: 'Fresco', role: TX('Dogfighter', 'Caccia da duello'), since: 1952, len: 11.4, span: 9.6, cg: 5.9, gear: 1.95, hp: 82, vStall: 62, vCorner: 172, vMil: 284, vAB: 318, aMil: 7.4, aAB: 11.4, ki: 92, pitch: .76, roll: 2.6, yaw: .26, resp: 6, gun: { name: TX('N-37 and NR-23', 'N-37 e NR-23'), short: 'N-37 + NR-23', n: 400, rps: 34, per: 1, dmg: 11.5, v: 730, spread: .0075, col: 0x7dff8a, snd: 'gsh', off: [0, -.75, -4.6] }, wpn: [], flares: 10, cam: [19, 4.8], eye: [0, 1.1, -2.6], eng: [[0, -.02, 5.1]], ab: .95, tone: .9 },
    mig19: { side: 'vp', name: 'MiG-19', nick: 'Farmer', role: TX('Twin-engine fighter', 'Caccia bimotore'), since: 1955, len: 12.5, span: 9, cg: 6.8, gear: 2, hp: 92, vStall: 70, vCorner: 192, vMil: 300, vAB: 400, aMil: 8.2, aAB: 15, ki: 104, pitch: .68, roll: 2.8, yaw: .25, resp: 5.8, gun: { name: TX('three NR-30 30 mm', 'tre NR-30 da 30 mm'), short: 'NR-30', n: 420, rps: 45, per: 1, dmg: 11, v: 780, spread: .0072, col: 0x7dff8a, snd: 'gsh', off: [.92, -.16, -3.5], two: 1 }, wpn: [['s5', 32]], flares: 10, cam: [20, 5], eye: [0, 1.1, -3.7], eng: [[.34, 0, 5.5], [-.34, 0, 5.5]], ab: .9, tone: .95 },
    tu95: { side: 'vp', name: 'Tu-95', nick: 'Bear', role: TX('Tupolev bomber', 'Bombardiere Tupolev'), since: 1956, big: true, len: 46.2, span: 50.1, cg: 21, gear: 4.4, hp: 560, vStall: 70, vCorner: 180, vMil: 252, vAB: 252, aMil: 3.6, aAB: 3.6, ki: 92, pitch: .19, roll: .65, yaw: .1, resp: 2, wpn: [['fab250', 130], ['nuke', 1]], bay: { z0: 14.6, z1: 23.6, w: 2.9, h: 3, y: .02, e: 2 }, rot: .05, nose: .12, flares: 34, turret: { rng: 1200, dps: 34, off: [0, .8, 24] }, cam: [70, 16], eye: [0, 1.9, -17], eng: [], props: [[6.4, .1, -9.6], [-6.4, .1, -9.6], [12.6, -.1, -5.2], [-12.6, -.1, -5.2]], tone: .3 },
    tu22: { side: 'vp', name: 'Tu-22', nick: 'Blinder', role: TX('Tupolev bomber', 'Bombardiere Tupolev'), since: 1962, big: true, len: 41.6, span: 23.6, cg: 23, gear: 3.6, hp: 400, vStall: 84, vCorner: 215, vMil: 290, vAB: 390, aMil: 5, aAB: 9.5, ki: 110, pitch: .25, roll: 1, yaw: .11, resp: 2.6, nv: true, wpn: [['fab500', 130], ['lodestar', 10], ['nuke', 1]], bay: { z0: 17.4, z1: 25.4, w: 2.16, h: 2.4, y: .05, e: 2 }, rot: .06, nose: .16, gk: .44, flares: 28, turret: { rng: 1200, dps: 30, off: [0, .3, 18.5] }, cam: [60, 14], eye: [0, 1.4, -15.5], eng: [[1.05, 2.15, 18.6], [-1.05, 2.15, 18.6]], ab: 1.15, tone: .6 },
    /* ---- the reconnaissance aircraft: speed, height and the LGM */
    sr71: { side: 'us', name: 'SR-71', nick: 'Blackbird', role: TX('Reconnaissance', 'Ricognitore'), since: 1966, recon: true, nv: true, thin: 1.05, len: 32.7, span: 16.9, cg: 19.5, gear: 3.3, hp: 130, vStall: 92, vCorner: 330, vMil: 330, vAB: 900, aMil: 11, aAB: 30, ki: 150, pitch: .46, roll: 1.7, yaw: .16, resp: 3.6, wpn: [['lodestar', 15]], flares: 0, cam: [44, 9.5], eye: [0, 1.12, -12.9], eng: [[5.2, 0, 9.6], [-5.2, 0, 9.6]], ab: 1.7, tone: .7 },
    /* ---- the gunship: three guns out of the left side (broad), pr: length of the propeller blades */
    ac130: { side: 'us', name: 'AC-130', nick: 'Spectre', role: TX('Gunship', 'Cannoniera volante'), since: 1972, big: true, broad: true, nv: true, len: 29.8, span: 40.4, cg: 13, gear: 3.1, hp: 440, vStall: 50, vCorner: 105, vMil: 133, vAB: 133, aMil: 2.7, aAB: 2.7, ki: 40, pitch: .3, roll: .85, yaw: .13, resp: 2.4, gun: Object.assign(G30('', 'CANNONE 25', [-2.3, -.7, -6], 0xffa04a), { name: TX('25 mm explosive cannon', 'Cannone da 25 mm esplosivo'), n: 3000, spread: .0042, life: 4.2 }), wpn: [['m102', 120], ['l60', 320]], flares: 60, cam: [48, 12], eye: [-.55, 1.62, -8.9], eng: [], props: [[4.95, 1.75, -5.9], [-4.95, 1.75, -5.9], [10.1, 1.8, -5.6], [-10.1, 1.8, -5.6]], pr: 2.05, tone: .3 },
    /* ---- the Gulf ---- */
    f16: { side: 'us', name: 'F-16', nick: 'Fighting Falcon', role: TX('Multirole fighter', 'Caccia multiruolo'), since: 1978, len: 15, span: 9.9, cg: 8.6, gear: 2.2, hp: 105, vStall: 66, vCorner: 215, vMil: 305, vAB: 430, aMil: 9.4, aAB: 18.5, ki: 104, pitch: .72, roll: 3.6, yaw: .25, resp: 6.2, gun: VUL(511, [-.62, .3, -4.2]), wpn: [['aim9x', 2], ['aim120', 4], ['mk82', 6]], loads: { bombe: { name: '6 Mk 82', wpn: [['aim9x', 2], ['aim120', 2], ['mk82', 6]] }, aria: { name: '4 AIM-120', wpn: [['aim9x', 2], ['aim120', 4]] } }, flares: 18, cam: [22, 5.4], eye: [0, 1.0, -4.1], eng: [[0, 0, 6.2]], ab: 1.15, tone: .9 },
    f15: { side: 'us', name: 'F-15', nick: 'Eagle', role: TX('Fighter', 'Caccia'), since: 1976, len: 19.4, span: 13, cg: 11, gear: 2.7, hp: 120, vStall: 68, vCorner: 220, vMil: 312, vAB: 455, aMil: 9.6, aAB: 19.5, ki: 104, pitch: .66, roll: 3, yaw: .24, resp: 5.6, gun: VUL(940, [1.7, .35, -3.8]), wpn: [['aim9x', 4], ['aim120', 4]], loads: { bombe: { name: '4 JDAM', wpn: [['aim9x', 2], ['aim120', 2], ['gbu31', 4]] }, aria: { name: '4 AIM-9X, 4 AIM-120', wpn: [['aim9x', 4], ['aim120', 4]] } }, flares: 20, cam: [28, 6.4], eye: [0, 1.32, -5.7], eng: [[.85, -.05, 7.2], [-.85, -.05, 7.2]], ab: 1.1, tone: .8 },
    f18: { side: 'us', name: 'F-18', nick: 'Hornet', role: TX('Fighter, US Navy', 'Caccia, US Navy'), since: 1983, navy: 1, hook: [-.62, 4.4, 3.2, .62], len: 17.1, span: 12.3, cg: 9.8, gear: 2.55, hp: 112, vStall: 62, vCorner: 205, vMil: 300, vAB: 415, aMil: 9, aAB: 17, ki: 108, pitch: .7, roll: 3.1, yaw: .26, resp: 5.8, gun: VUL(578, [0, .3, -9]), wpn: [['aim9x', 2], ['aim120', 2], ['mk82', 8]], loads: { bombe: { name: '2 JDAM, 8 Mk 82', wpn: [['aim9x', 2], ['aim120', 2], ['gbu31', 2], ['mk82', 8]] }, aria: { name: '2 JDAM, 2 LGB, 2 AGM-62', wpn: [['aim9x', 2], ['aim120', 4], ['gbu31', 2], ['gbu27', 2], ['agm62', 2]] } }, flares: 18, cam: [25, 6], eye: [0, 1.2, -5.1], eng: [[.55, -.05, 6.9], [-.55, -.05, 6.9]], ab: 1, tone: .88 },
    f35: { side: 'us', name: 'F-35', nick: 'Lightning II', role: TX('Multirole fighter', 'Caccia multiruolo'), since: 2015, len: 15.7, span: 10.7, cg: 8.8, gear: 2.4, hp: 118, vStall: 68, vCorner: 215, vMil: 305, vAB: 420, aMil: 9.4, aAB: 17.5, ki: 106, pitch: .66, roll: 3, yaw: .24, resp: 5.8, gun: { name: TX('GAU-22 25 mm', 'GAU-22 da 25 mm'), short: 'GAU-22', n: 180, rps: 55, per: 1, dmg: 13, v: 1040, spread: .0055, col: 0xffa04a, snd: 'vulcan', off: [-1.1, .75, -2.4] }, wpn: [['aim9x', 2], ['aim120', 2], ['gbu31', 2]], flares: 18, cam: [23, 5.6], eye: [0, 1.18, -4.8], eng: [[0, 0, 6.4]], ab: 1.3, tone: .8 },
    f22: { side: 'us', name: 'F-22', nick: 'Raptor', role: TX('Fighter', 'Caccia'), since: 2005, len: 18.9, span: 13.6, cg: 10.7, gear: 2.7, hp: 125, vStall: 64, vCorner: 215, vMil: 345, vAB: 450, aMil: 11, aAB: 21, ki: 98, pitch: .8, roll: 3.3, yaw: .28, resp: 6.4, gun: VUL(480, [1.2, .7, -2]), wpn: [['aim9x', 2], ['aim120', 6]], loads: { bombe: { name: '2 JDAM', wpn: [['aim9x', 2], ['aim120', 2], ['gbu31', 2]] }, aria: { name: '2 AIM-9X, 6 AIM-120', wpn: [['aim9x', 2], ['aim120', 6]] } }, flares: 20, cam: [28, 6.4], eye: [0, 1.2, -5.9], eng: [[.6, .05, 7], [-.6, .05, 7]], ab: 1.1, tone: .8 },
    f117: { side: 'us', name: 'F-117', nick: 'Nighthawk', role: TX('Night attack', 'Attacco notturno'), since: 1983, nv: true, len: 20.1, span: 13.2, cg: 11.4, gear: 2.6, hp: 105, vStall: 74, vCorner: 205, vMil: 275, vAB: 275, aMil: 7, aAB: 7, ki: 115, pitch: .42, roll: 2, yaw: .18, resp: 4.2, wpn: [['gbu27', 2], ['lodestar', 10], ['gbu31', 2], ['gbu43', 1]], flares: 16, cam: [28, 6.6], eye: [0, 1.2, -6.4], eng: [[1.3, .25, 3.6], [-1.3, .25, 3.6]], tone: .7 },
    b2: { side: 'us', name: 'B-2', nick: 'Spirit', role: TX('Strategic bomber', 'Bombardiere strategico'), since: 1997, big: true, nv: true, len: 21, span: 52.4, cg: 9.4, gear: 3.7, hp: 380, vStall: 74, vCorner: 185, vMil: 272, vAB: 272, aMil: 3.8, aAB: 3.8, ki: 92, pitch: .21, roll: .8, yaw: .1, resp: 2.2, wpn: [['mk82', 80], ['gbu31', 3], ['nuke', 1]], loads: { aria: { name: '15 LGM, 4 LGB, 1 MOAB', wpn: [['lodestar', 15], ['gbu27', 4], ['gbu43', 1]] }, bombe: { name: '80 Mk 82, 3 JDAM, 1 NUKE', wpn: [['mk82', 80], ['gbu31', 3], ['nuke', 1]] } }, bay: { z0: 7.5, z1: 14, w: 3, h: 2.6, y: -.1, e: 3 }, rot: .05, nose: .05, flares: 34, cam: [60, 14], eye: [-.5, 1.62, -5.6], eng: [[4.6, .7, 5], [-4.6, .7, 5]], tone: .5 },
    a10: { side: 'us', name: 'A-10', nick: 'Warthog', role: TX('Ground attack', 'Attacco al suolo'), since: 1977, nv: true, navy: 1, hook: [-.75, 4.6, 3, .6], len: 16.3, span: 17.5, cg: 8, gear: 2.5, hp: 210, vStall: 56, vCorner: 150, vMil: 196, vAB: 196, aMil: 5.4, aAB: 5.4, ki: 74, pitch: .56, roll: 2.1, yaw: .26, resp: 5, gun: G30('GAU-8', 'GAU-8', [-.1, -.5, -8.6], 0xffa04a), wpn: [['agm62', 4], ['gbu27', 4], ['gbu31', 1]], flares: 40, cam: [27, 6.6], eye: [0, 1.2, -4.75], eng: [[1.45, 1.15, 5.4], [-1.45, 1.15, 5.4]], tone: .7 },
    mig29k: { side: 'vp', name: 'MiG-29K', nick: 'Fulcrum', role: TX('Multirole fighter', 'Caccia multiruolo'), since: 2010, len: 17.3, span: 12, cg: 10.2, gear: 2.6, hp: 112, vStall: 66, vCorner: 215, vMil: 305, vAB: 440, aMil: 9.4, aAB: 18.8, ki: 104, pitch: .71, roll: 3.1, yaw: .26, resp: 5.8, gun: { name: TX('GSh-30-1 30 mm', 'GSh-30-1 da 30 mm'), short: 'GSh-30-1', n: 150, rps: 25, per: 1, dmg: 19, v: 860, spread: .005, col: 0x7dff8a, snd: 'gsh', off: [-1, .3, -4.6] }, wpn: [['r73', 4], ['r77', 4]], loads: { bombe: { name: '4 FAB-500', wpn: [['r73', 2], ['r77', 2], ['fab500', 4]] }, aria: { name: '4 R-73, 4 R-77', wpn: [['r73', 4], ['r77', 4]] } }, flares: 18, cam: [25, 6], eye: [0, 1.16, -5.2], eng: [[.95, -.2, 6.6], [-.95, -.2, 6.6]], ab: 1.05, tone: .85, smoke: 1 },
    su57: { side: 'vp', name: 'Su-57', nick: 'Felon', role: TX('Fighter', 'Caccia'), since: 2020, len: 20.1, span: 14.1, cg: 11.2, gear: 2.8, hp: 125, vStall: 64, vCorner: 215, vMil: 335, vAB: 448, aMil: 10.6, aAB: 20.5, ki: 100, pitch: .78, roll: 3.2, yaw: .28, resp: 6.2, gun: { name: TX('30 mm cannon', 'Cannone da 30 mm'), short: '30 MM', n: 150, rps: 25, per: 1, dmg: 19, v: 860, spread: .005, col: 0x7dff8a, snd: 'gsh', off: [1, .3, -5] }, wpn: [['r73', 2], ['r77', 4]], flares: 20, cam: [29, 6.6], eye: [0, 1.2, -6.1], eng: [[1.45, -.1, 7.6], [-1.45, -.1, 7.6]], ab: 1.1, tone: .8 },
    /* no crew on board: a jet drone that flies as a wing, kept in the air by a controller. One engine, two bays */
    s70: { side: 'vp', name: 'Su-S70', nick: 'Okhotnik', role: TX('Stealth attack drone', 'Drone d’attacco stealth'), since: 2019, len: 14, span: 20, cg: 7.6, gear: 2.4, hp: 115, vStall: 66, vCorner: 200, vMil: 278, vAB: 278, aMil: 8, aAB: 8, ki: 100, pitch: .5, roll: 2.3, yaw: .2, resp: 4.8, nv: true, wpn: [['lodestar', 10], ['gbu27', 4], ['gbu31', 2], ['nuke', 1]], flares: 18, cam: [26, 6.2], eye: [0, .95, -5.2], eng: [[0, .1, 6.2]], tone: .7 },
    su25: { side: 'vp', name: 'Su-25', nick: 'Frogfoot', role: TX('Ground attack', 'Attacco al suolo'), since: 1981, nv: true, len: 15.5, span: 14.4, cg: 7.6, gear: 2.4, hp: 195, vStall: 62, vCorner: 175, vMil: 271, vAB: 271, aMil: 6.6, aAB: 6.6, ki: 92, pitch: .54, roll: 2.3, yaw: .24, resp: 5, gun: G30('GSh-30-2', 'GSh-30-2', [-.35, -.8, -7], 0x7dff8a), wpn: [['kab500', 4], ['gbu27', 4], ['gbu31', 1]], flares: 32, cam: [24, 5.8], eye: [0, 1.17, -3.95], eng: [[.88, 0, 4.7], [-.88, 0, 4.7]], tone: .85, smoke: 1 },
    /* helicopters. heli: top speed, climb and sink m/s, pedal turn rate at the hover, main rotor [y, z, radius, blades, rad/s], tail rotor [x, y, z, radius].
       cyc: how the player's machine handles: how hard the stick pushes in roll and pitch, rad/s, and the most G at speed */
    huey: { side: 'us', name: 'UH-1', nick: 'Huey', role: TX('Helicopter', 'Elicottero'), since: 1959, len: 12.8, span: 14.6, cg: 4.1, gear: 1.92, hp: 100, vStall: 1, vCorner: 60, vMil: 72, vAB: 72, aMil: 4, aAB: 4, ki: 1, pitch: .5, roll: 1, yaw: 1, resp: 4, cyc: { roll: 2, pitch: 1.5, n: 2.1 }, heli: { v: 72, up: 12.5, dn: 9, yaw: 1.3, main: [2.62, -.15, 7.3, 2, 33.5], tail: [.42, 2.35, 8.15, 1.3] }, seats: 8, gun: { name: 'M134 Minigun', short: 'M134', n: 4000, rps: 66, per: 2, dmg: 4.6, v: 850, spread: .0085, col: 0xff8a55, snd: 'mini', off: [1.72, -.5, -1.9], two: 1, arc: [1.15, .3, 1.05] }, wpn: [['rkt', 38]], flares: 12, cam: [18.5, 4.7], eye: [-.58, .72, -2.05], eng: [[0, 1.35, 2.6]], tone: .7 },
    ah1: { side: 'us', name: 'AH-1', nick: 'Cobra', role: TX('Attack helicopter', 'Elicottero d’attacco'), since: 1967, len: 13.6, span: 13.4, cg: 5, gear: 1.78, hp: 128, vStall: 1, vCorner: 66, vMil: 98, vAB: 98, aMil: 5, aAB: 5, ki: 1, pitch: .5, roll: 1, yaw: 1, resp: 4.4, cyc: { roll: 2.4, pitch: 1.9, n: 2.8 }, heli: { v: 98, up: 17, dn: 10, yaw: 1.6, main: [2.32, 0, 6.7, 2, 34], tail: [.3, 1.95, 8.4, 1.3] }, seats: 2, gun: { name: 'M134 Minigun', short: 'M134', n: 4000, rps: 66, per: 2, dmg: 5.4, v: 850, spread: .0075, col: 0xff8a55, snd: 'mini', off: [.1, -.92, -4.95], arc: [1.9, .3, .87] }, wpn: [['tow', 4], ['rkt', 38]], flares: 14, cam: [18.5, 4.6], eye: [0, 1.0, -1.6], eng: [[0, 1.2, 2.9]], tone: .74 },
    /* the interceptor: very fast and very high, heavy in the turns. Two loads: the missiles for the air, or one Kinzhal under the belly with the heat seekers */
    mig31: { side: 'vp', name: 'MiG-31', nick: 'Foxhound', role: TX('Interceptor', 'Intercettore'), since: 1981, len: 21.6, span: 13.5, cg: 12.6, gear: 3, hp: 150, vStall: 79, vCorner: 265, vMil: 330, vAB: 500, aMil: 7.2, aAB: 17.6, ki: 150, pitch: .33, roll: 1.75, yaw: .17, resp: 3.6, gun: { name: TX('GSh-6-23 23 mm', 'GSh-6-23 da 23 mm'), short: 'GSh-6-23', n: 260, rps: 60, per: 2, dmg: 9.5, v: 820, spread: .0065, col: 0x7dff8a, snd: 'vulcan', off: [1.75, -.5, -1.2] }, wpn: [['r73', 4], ['r77', 4]], loads: { bombe: { name: '1 Kinzhal, 4 R-73', wpn: [['r73', 4], ['kinzhal', 1]] }, aria: { name: '4 R-73, 4 R-77', wpn: [['r73', 4], ['r77', 4]] } }, flares: 24, cam: [33, 7.6], eye: [0, 1.4, -7], eng: [[.93, -.08, 9], [-.93, -.08, 9]], ab: 1.3, tone: .7, smoke: 1 },
    mi24: { side: 'vp', name: 'Mi-24', nick: 'Hind', role: TX('Attack helicopter', 'Elicottero d’attacco'), since: 1972, len: 17.5, span: 17.3, cg: 6.6, gear: 2.35, hp: 165, vStall: 1, vCorner: 74, vMil: 93, vAB: 93, aMil: 5, aAB: 5, ki: 1, pitch: .5, roll: 1, yaw: 1, resp: 4, rgear: true, cyc: { roll: 2, pitch: 1.5, n: 2.4 }, heli: { v: 93, up: 15, dn: 10, yaw: 1.2, main: [2.72, -.1, 8.65, 5, 25], tail: [-.42, 2.55, 10.15, 1.95] }, seats: 8, gun: { name: TX('Yak-B 12.7 mm', 'Jak-B da 12,7 mm'), short: 'JAK-B', n: 1470, rps: 72, per: 2, dmg: 6.4, v: 810, spread: .0075, col: 0x7dff8a, snd: 'mini', off: [0, -1.12, -6.4], arc: [1.05, .35, 1] }, wpn: [['at2', 4], ['s5', 64]], flares: 14, cam: [24, 5.8], eye: [0, 1.34, -3.25], eng: [[.95, 1.2, .9], [-.95, 1.2, .9]], tone: .6 },
    /* today's. coax: a second rotor above the first, turning the other way, this far up, and no tail rotor; rx: how far from the middle the rocket pods hang; tail[4]: its blades, tail[5]: set as an X; sweep: blades with swept tips */
    uh60: { side: 'us', name: 'UH-60', nick: 'Black Hawk', role: TX('Helicopter', 'Elicottero'), since: 1979, len: 15.4, span: 16.4, cg: 5.5, gear: 1.95, hp: 150, vStall: 1, vCorner: 68, vMil: 99, vAB: 99, aMil: 4.6, aAB: 4.6, ki: 1, pitch: .5, roll: 1, yaw: 1, resp: 4.2, cyc: { roll: 2.1, pitch: 1.55, n: 2.5 }, heli: { v: 99, up: 15, dn: 10, yaw: 1.35, sweep: 1, main: [2.3, 0, 8.18, 4, 27], tail: [.46, 2.42, 9.35, 1.68, 4] }, seats: 11, gun: { name: 'M134 Minigun', short: 'M134', n: 4000, rps: 66, per: 2, dmg: 5, v: 850, spread: .0085, col: 0xff8a55, snd: 'mini', off: [1.5, -.1, -2.5], two: 1, arc: [1.15, .3, 1.05] }, wpn: [['agm114', 8], ['hydra', 38]], loads: { bombe: { name: '8 Hellfire, 38 Hydra 70', wpn: [['agm114', 8], ['hydra', 38]] }, aria: { name: '8 Hellfire, 4 Stinger', wpn: [['agm114', 8], ['atas', 4]] } }, rx: 2.5, flares: 16, cam: [20, 5], eye: [-.52, .78, -3.45], eng: [[.74, 1.25, 2.4], [-.74, 1.25, 2.4]], tone: .78 },
    ah64: { side: 'us', name: 'AH-64', nick: 'Apache', role: TX('Attack helicopter', 'Elicottero d’attacco'), since: 1984, len: 15.1, span: 14.6, cg: 5.7, gear: 1.95, hp: 165, vStall: 1, vCorner: 70, vMil: 101, vAB: 101, aMil: 5.2, aAB: 5.2, ki: 1, pitch: .5, roll: 1, yaw: 1, resp: 4.5, cyc: { roll: 2.45, pitch: 1.9, n: 3 }, heli: { v: 101, up: 17, dn: 11, yaw: 1.6, sweep: 1, main: [2.3, 0, 7.3, 4, 30.3], tail: [-.42, 1.9, 8.75, 1.4, 4, 1] }, seats: 2, gun: { name: TX('M230 30 mm explosive', 'M230 da 30 mm esplosivo'), short: 'M230', n: 1200, rps: 11, per: 1, dmg: 26, v: 805, spread: .0065, life: 3.2, ex: 7, col: 0xff8a55, snd: 'chain', off: [0, -1.25, -4.7], arc: [1.5, .2, 1.05] }, wpn: [['agm114', 16], ['atas', 2]], loads: { bombe: { name: '16 Hellfire, 2 Stinger', wpn: [['agm114', 16], ['atas', 2]] }, aria: { name: '8 Hellfire, 38 Hydra 70, 4 Stinger', wpn: [['agm114', 8], ['hydra', 38], ['atas', 4]] } }, rx: 2.15, flares: 18, cam: [19.5, 4.9], eye: [0, 1.22, -1.85], eng: [[.95, .8, 1.5], [-.95, .8, 1.5]], tone: .76 },
    ka52: { side: 'vp', name: 'Ka-52', nick: 'Alligator', role: TX('Attack helicopter', 'Elicottero d’attacco'), since: 2008, len: 14.2, span: 14.5, cg: 5.2, gear: 2.1, hp: 165, vStall: 1, vCorner: 70, vMil: 87.5, vAB: 87.5, aMil: 5.2, aAB: 5.2, ki: 1, pitch: .5, roll: 1, yaw: 1, resp: 4.5, rgear: [2.42, 1.34, 6.7], cyc: { roll: 2.4, pitch: 1.9, n: 3 }, heli: { v: 87.5, up: 17, dn: 11, yaw: 1.7, main: [1.76, 0, 7.25, 3, 29], coax: 1.14, sweep: 1 }, seats: 2, gun: { name: TX('2A42 30 mm explosive', '2A42 da 30 mm esplosivo'), short: '2A42', n: 460, rps: 9, per: 1, dmg: 30, v: 960, spread: .0045, life: 3, ex: 7.5, col: 0x7dff8a, snd: 'chain', off: [1.05, -.62, -3.2], arc: [.3, .15, .65] }, wpn: [['vikhr', 12], ['s8', 40], ['igla', 4]], rx: 1.75, flares: 18, cam: [20, 5.4], eye: [-.46, .7, -2.55], eng: [[1.5, .97, 2], [-1.5, .97, 2]], tone: .68 },
    mi28: { side: 'vp', name: 'Mi-28', nick: 'Havoc', role: TX('Attack helicopter', 'Elicottero d’attacco'), since: 2009, len: 17, span: 17.2, cg: 6.4, gear: 2.15, hp: 180, vStall: 1, vCorner: 72, vMil: 89, vAB: 89, aMil: 5, aAB: 5, ki: 1, pitch: .5, roll: 1, yaw: 1, resp: 4.2, cyc: { roll: 2.25, pitch: 1.75, n: 2.9 }, heli: { v: 89, up: 15, dn: 10, yaw: 1.4, main: [2.7, 0, 8.6, 5, 25.3], tail: [.5, 2.15, 9.7, 1.92, 4, 1] }, seats: 2, gun: { name: TX('2A42 30 mm explosive', '2A42 da 30 mm esplosivo'), short: '2A42', n: 250, rps: 9, per: 1, dmg: 30, v: 960, spread: .005, life: 3, ex: 7.5, col: 0x7dff8a, snd: 'chain', off: [0, -1.35, -5.6], arc: [1.9, .22, .7] }, wpn: [['ataka', 16], ['s8', 40]], loads: { bombe: { name: '16 Ataka, 40 S-8', wpn: [['ataka', 16], ['s8', 40]] }, aria: { name: '16 Ataka, 8 Igla-V', wpn: [['ataka', 16], ['igla', 8]] } }, rx: 1.75, flares: 18, cam: [23, 5.7], eye: [0, 1.42, -2.3], eng: [[1.1, 1, 1.9], [-1.1, 1, 1.9]], tone: .62 },
    mi4: { side: 'vp', name: 'Mi-4', nick: 'Hound', role: TX('Rescue helicopter', 'Elicottero di soccorso'), since: 1953, len: 16.6, span: 17.6, cg: 5, gear: 2.2, hp: 110, vStall: 1, vCorner: 55, vMil: 60, vAB: 60, aMil: 4, aAB: 4, ki: 1, pitch: .5, roll: 1, yaw: 1, resp: 4, heli: { v: 62, up: 10, dn: 8, yaw: 1, main: [2.95, -.3, 8.8, 4, 24], tail: [.5, 2.6, 11.3, 1.7] }, seats: 10, wpn: [], flares: 10, cam: [22, 5.6], eye: [-.5, 1.4, -2.9], eng: [[0, -.6, -3.6]], tone: .3 }
  };
  /* who carries a search radar: of the Americans the F-4 alone. vGear: the most the undercarriage stands, m/s, on a round number of km/h */
  /* top: the highest speed in level flight, km/h, as Wikipedia gives it; low: the same near the ground, where it is known. Reached high up, less in the thick air below */
  const TOP = { f4: [2370], f105: [2240], f111: [2656, 1472], a4: [1083], f5: [1740], b52: [1050], mig21: [2175, 1300], mig17: [1145, 1100], mig19: [1452, 1100], tu95: [925], tu22: [1510], sr71: [4785, 1350], ac130: [480], f16: [2178, 1480], f15: [2665, 1480], f18: [1915, 1400], f35: [1930, 1300], f22: [2414, 1500], f117: [993], b2: [1010], a10: [706], su25: [975], mig29k: [2200, 1400], mig31: [3000, 1500], su57: [2135, 1400], s70: [1000] };      // SR-71: Mach 4,5
  /* ceil: service ceiling, m, as Wikipedia gives it. STRATO: where the stratosphere begins over the tropics; from up there an SR-71 lights up what is on the ground */
  const CEIL = { f4: 18000, f105: 14800, f111: 20000, a4: 12880, f5: 15800, b52: 15000, mig21: 17500, mig17: 16600, mig19: 17500, tu95: 13716, tu22: 13300, sr71: 26000, ac130: 12000, f16: 18000, f15: 20000, f18: 15000, f35: 15000, f22: 20000, f117: 14000, b2: 15200, a10: 13700, su25: 7000, mig29k: 17500, mig31: 20600, su57: 18800, s70: 18000, huey: 3800, ah1: 3500, mi24: 5750, mi4: 5500, uh60: 5790, ah64: 6100, ka52: 5500, mi28: 5700 }; G.STRATO = 17000;
  for (const k in TOP) { const T = G.TYPES[k], [t, l] = TOP[k]; T.top = t; T.vTop = t / 3.6; T.vLow = Math.min(T.vTop, l ? l / 3.6 : T.ab ? T.vMil * Math.sqrt(T.aAB / T.aMil) : T.vTop); }
  for (const k in G.TYPES) { const T = G.TYPES[k]; T.scope = !T.heli && (/^(f(4|15|16|18|22|35)|sr71)$/.test(k) || T.side === 'vp' && k !== 'su25'); T.stealth = /^(b2|f117|f22|f35|su57|s70)$/.test(k); T.gscope = k === 'sr71' || k === 'f111' || k === 'b2'; T.laser = k === 'f117' || k === 'b2' || k === 'sr71' || k === 'tu22' || k === 'a10' || k === 'su25' || k === 's70'; T.ceil = CEIL[k]; T.vGear = Math.round(T.vStall * .648) * 10 / 3.6; }
  /* west: built in the West, whoever flies it. Instruments in nm, green sets, the voices of its cockpit; the others count in km and have theirs */
  for (const k in G.TYPES) { const T = G.TYPES[k]; T.west = T.side === 'us'; T.base = k; }
  /* what the bombs weigh on the one who carries them (heft, 08-plane). kg: each bomb; t: the aircraft ready to fight, without them. loadG: the most G an aircraft pulls, with nothing under the wings */
  G.BOMBKG = { mk82: 227, mk82r: 227, m117: 340, fab250: 250, fab500: 500, gbu27: 900, gbu31: 930, gbu43: 9800, agm62: 500, kab500: 560, nuke: 1000 };
  const TONS = { f4: 18, f105: 16, f111: 30, a4: 8, f5: 7, b52: 120, tu95: 120, tu22: 85, f16: 12, f15: 19, f18: 16, f35: 20, f22: 26, f117: 17, b2: 90, a10: 15, mig29k: 15, su57: 25, s70: 15, su25: 13 }; for (const k in TONS) G.TYPES[k].tons = TONS[k];
  G.loadG = T => T.cyc ? T.cyc.n : 1 + T.pitch * T.vCorner / 9.81;
  /* Ukraine: the same aircraft under other flags, each an entry of its own because some fly on both sides. base: the entry it takes shape, cockpit and pylons from (G.alias) */
  for (const t of Object.values(G.TYPES)) t.nv = true;      // IRNV, FLIR and HEAT on every aircraft and helicopter, before the copies below are made
  const KIN = { r_su57: ['su57', 'us'], r_s70: ['s70', 'us'], r_mig29k: ['mig29k', 'us', { navy: 1 }], r_mig31: ['mig31', 'us'], r_su25: ['su25', 'us'], r_tu22: ['tu22', 'us'], r_tu95: ['tu95', 'us'], r_mi24: ['mi24', 'us'], r_ka52: ['ka52', 'us'], r_mi28: ['mi28', 'us'], r_mi4: ['mi4', 'us'], u_f16: ['f16', 'vp'], u_mig29: ['mig29k', 'vp', { name: 'MiG-29' }], u_mig31: ['mig31', 'vp', { wpn: [['scalp', 2], ['r73', 4]], loads: { bombe: { name: '2 SCALP / Storm Shadow, 4 R-73', wpn: [['scalp', 2], ['r73', 4]] }, aria: { name: '4 R-73, 4 R-77', wpn: [['r73', 4], ['r77', 4]] } } }], u_su25: ['su25', 'vp'], u_mi24: ['mi24', 'vp'], u_uh60: ['uh60', 'vp'], u_mi4: ['mi4', 'vp'] };
  for (const k in KIN) { const [b, side, o] = KIN[k]; G.TYPES[k] = Object.assign({}, G.TYPES[b], { side, base: b, nat: k[0] === 'r' ? 'ru' : 'ua' }, o); }
  G.alias = t => { for (const k in KIN) if (t[KIN[k][0]] !== undefined) t[k] = t[KIN[k][0]]; return t; };
  G.FLEET = { us: ['f4', 'f5', 'a4', 'f105', 'f111', 'b52', 'sr71', 'huey', 'ah1'], vp: ['mig21', 'mig19', 'mig17', 'mi24', 'tu95', 'tu'] };      // the Tu-95 in every year of Vietnam; 'tu' is the year's own (YEARS in 03-world)
  G.GULF = { us: ['f16', 'f15', 'f18', 'f22', 'f35', 'f117', 'b2', 'a10', 'ac130', 'b52', 'sr71', 'uh60', 'ah64'], vp: ['mig29k', 'su57', 'su25', 'mig21', 'mi24', 'tu'] }; G.SNOW = { us: ['r_su57', 'r_mig31', 'r_s70', 'r_mig29k', 'r_su25', 'r_tu22', 'r_tu95', 'r_mi24', 'r_ka52', 'r_mi28'], vp: ['u_f16', 'u_mig29', 'u_mig31', 'u_su25', 'u_mi24', 'u_uh60'] }; G.fleetOf = (side, th = G.W.th) => [G.FLEET, G.GULF, G.SNOW][th][side];
  /* the aircraft the Americans cannot afford to lose: five B-52s over Vietnam, three AC-130s over Iraq, three Tu-22s of the Russians over Ukraine */
  G.vip = () => ['b52', 'ac130', 'r_tu22'][G.W.th]; G.vipName = () => G.TYPES[G.vip()].name;
  /* over Ukraine, once the Russian base can be destroyed, a Tu-22 shot down no longer wins the battle: another takes its place, and only the base is left to win */
  G.vipFree = () => !!G.W.snow && G.open('vp');
  /* what a side is called on the screen, in the theatre of that year */
  G.sideName = (s, y = G.W.year) => [['USAF', 'VPAF'], ['USAF', 'IRAQ'], [TX('RUSSIA', 'RUSSIA'), TX('UKRAINE', 'UCRAINA')]][G.theatreOf(y)][s === 'us' ? 0 : 1];
  /* the versions of one aircraft (T.kits), chosen with the livery: each may have its own name, weapons and cockpit (pit, 12a-cockpit). paint: its colours (G.paintOf) */
  G.kitOf = (T, cam) => T.kits ? T.kits[cam] || T.kits[0] : null;
  G.wpnOf = (T, fit, cam) => { const k = G.kitOf(T, cam); return k && k.wpn || (T.loads && T.loads[fit] || T).wpn; };
  G.RESCUE = { get us() { return G.W.snow ? 'r_mi4' : G.W.iraq ? 'uh60' : 'huey'; }, get vp() { return G.W.snow ? 'u_mi4' : 'mi4'; } };

  /* ---------- paint schemes ---------- */
  const SEA = [0xb08f5e, 0x5f7a45, 0x3d5438];
  const camo = (belly, o = {}) => (part, x, y, z, nx, ny) => {
    if (part === 'glass') return [0x31444f, .95];
    if (part === 'dark') return 0x14171a;
    if (part === 'noz') return [0x5a5650, .55];
    if (part === 'radome') return [o.radome || 0x24272a, .2];
    if (part === 'steel') return [0x9a9a94, .5];
    if (part === 'tank') return [ny < -.2 ? belly : SEA[1], .08];
    if (ny < -.32 || (part === 'body' && y < (o.line === undefined ? -.35 : o.line))) return [belly, .07];
    const n = U.noise(x * (o.f || .3) + 7.3 + (part === 'fin' ? y * .4 : 0), z * (o.f || .3) * .8 + 3.1);
    return [SEA[n < .4 ? 0 : n < .63 ? 1 : 2], .07];
  };
  const metal = (tone, o = {}) => (part, x, y, z, nx, ny) => {
    if (part === 'glass') return [0x31444f, .95];
    if (part === 'dark') return 0x14171a;
    if (part === 'noz') return [0x5c5a57, .6];
    if (part === 'radome') return [o.radome || 0x3f6b4d, .2];
    if (part === 'steel') return [0x8e9296, .6];
    if (part === 'prop') return 0x2b2d2f;
    const k = 1 + (U.hash(Math.round(x * 2.2) + 40, Math.round(z * 1.1) + (part === 'fin' ? Math.round(y) * 9 : 0)) - .5) * .11, c = G.hex(tone).map(v => Math.min(255, v * k * 255 | 0));
    return [c[0] << 16 | c[1] << 8 | c[2], .5];
  };

  const navy = (part, x, y, z, nx, ny) => {              // the Navy's: white all over, a shade colder on top
    if (part === 'glass') return [0x31444f, .95]; if (part === 'dark') return 0x14171a; if (part === 'noz') return [0x5a5650, .55]; if (part === 'radome') return [0x2b2f32, .2]; if (part === 'steel') return [0xd5d8d6, .5]; if (part === 'red') return 0xb8332c;
    return ny < -.3 || (part === 'body' && y < -.3) ? [0xfbfbf7, .3] : [0xecefee, .35];
  };
  /* one drab colour, a little patchy */
  const drab = (tone, belly) => (part, x, y, z, nx, ny) => {
    if (part === 'glass') return [0x2c3b42, .95]; if (part === 'wiper') return 0x15181a; if (part === 'dark') return 0x15181a; if (part === 'noz') return [0x4b4743, .4]; if (part === 'steel') return [0x7f8482, .5]; if (part === 'prop') return 0x26282a; if (part === 'tip') return 0xe0b92e; if (part === 'pod') return [0x3a3f33, .15];
    const k = 1 + (U.hash(Math.round(x * 1.7) + 21, Math.round(z * 1.3) + Math.round(y * 2) * 7) - .5) * .14, c = G.hex(belly && ny < -.4 ? belly : tone).map(v => Math.min(255, v * k * 255 | 0)); return [c[0] << 16 | c[1] << 8 | c[2], .1];
  };
  const mottle = (part, x, y, z, nx, ny) => {            // north Vietnamese field camouflage
    if (part === 'glass') return [0x31444f, .95]; if (part === 'dark') return 0x14171a; if (part === 'noz') return [0x5c5a57, .6]; if (part === 'steel') return [0x8e9296, .6]; if (ny < -.45) return [0xa8b3b6, .3];
    const n = U.noise(x * .8 + 3.1 + (part === 'fin' ? y * .9 : 0), z * .7 + 8.4); return [n < .42 ? 0x7d8a55 : n < .62 ? 0x5b7044 : 0x8f8a62, .1];
  };

  const hind = (part, x, y, z, nx, ny) => {              // sand and green over a pale blue belly
    if (part === 'glass') return [0x2f424b, .95]; if (part === 'dark') return 0x15181a; if (part === 'noz') return [0x4b4743, .4]; if (part === 'steel') return [0x7f8482, .5]; if (part === 'prop') return 0x26282a; if (part === 'tip') return 0xe0b92e; if (part === 'pod') return [0x68705f, .2]; if (ny < -.5) return [0x8fa6ae, .15];
    const n = U.noise(x * .7 + 5.3 + (part === 'fin' ? y * .8 : 0), z * .42 + 2.2); return [n < .5 ? 0xa8976a : 0x55693f, .1];
  };

  /* today's greys: two tones, matt */
  const grey = (top, spot, belly, o = {}) => (part, x, y, z, nx, ny) => {
    if (part === 'wiper') return 0x15181a; if (part === 'glass') return o.gold ? [0x7a6234, .95] : [0x2a3a42, .95]; if (part === 'dark') return 0x14171a; if (part === 'noz') return [0x55524e, .5]; if (part === 'radome') return [o.radome || spot, .1]; if (part === 'steel') return [0x9a9e9e, .4];
    if (ny < -.35) return [belly, .1]; return [U.noise(x * .3 + 4.1 + (part === 'fin' ? y * .4 : 0), z * .24 + 6.7) > .56 ? spot : top, .1];
  };
  const black = (tone, k = .14) => (part, x, y, z, nx, ny, nz) => { if (part === 'glass') return [0x3a3524, .95]; if (part === 'dark') return 0x08090a; if (part === 'noz') return [0x3a3734, .4]; if (part === 'steel') return [0x4c4e52, .4]; const q = 1 + ny * .16 + (nx || 0) * .05, c = G.hex(tone).map(v => Math.min(255, Math.max(0, v * q * 255)) | 0); return [c[0] << 16 | c[1] << 8 | c[2], k]; };
  const dune = (part, x, y, z, nx, ny) => { if (part === 'glass') return [0x31444f, .95]; if (part === 'dark') return 0x14171a; if (part === 'noz') return [0x55524e, .55]; if (part === 'radome') return [0xb9b2a0, .1]; if (part === 'steel') return [0x8e9296, .5]; if (ny < -.4) return [0x9fb0b8, .12]; const n = U.noise(x * .42 + 3.3 + (part === 'fin' ? y * .6 : 0), z * .3 + 5.1); return [nat ? n < .47 ? 0xaeb9c0 : n < .64 ? 0x7d8a94 : 0x94a1aa : n < .47 ? 0xc2a878 : n < .64 ? 0x8f7450 : 0x7c8460, .08]; };      // sand, brown and a little green

  /* ---------- what is painted on the skin: two pictures drawn once, looked up by the skin's shader (02-gfx, SKIN). No files to load, so it also works with a double click on index.html ---------- */
  const sheet = (w, h, draw, o) => { const c = document.createElement('canvas'), t = new THREE.CanvasTexture(c), paint = () => { c.width = w; c.height = h; draw(c.getContext('2d')); t.needsUpdate = true; }; paint(); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = Math.min(8, G.gl ? G.gl.capabilities.getMaxAnisotropy() : 1); Object.assign(t, o); t.onUpdate = () => { c.width = c.height = 1; }; if (G.gl) G.gl.domElement.addEventListener('webglcontextrestored', paint); return t; };      // once on the graphics chip the canvas gives its memory back; when the phone has taken the chip away and gives it back (the app was in the background) it is drawn again
  G.sheet = sheet;
  /* the national markings, one to a cell of 256 dots. Each: half its width and half its height, in units of its radius, then how it is drawn with that radius as 1 and y downwards.
     us: star and bars. vp: the red one with the yellow star. iraq: the flag. ru: red star edged in white and blue. ua: yellow trident on a blue disc edged in yellow */
  const star = (c, R, k, x = 0, y = 0) => { c.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * U.TAU, q = i & 1 ? R * k : R; c.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q); } c.fill(); }, round = (c, R) => { c.beginPath(); c.arc(0, 0, R, 0, 7); c.fill(); }, bars = (c, h, x1) => { c.fillRect(-x1, -h, 2 * x1, 2 * h); };
  const BADGE = {
    us: [2.3, 1.15, (c, ink) => { ink(0x1f3a6b); bars(c, .42, 2.1); ink(0xf4f2ea); bars(c, .3, 1.98); ink(0xb8332c); bars(c, .09, 1.98); ink(0x1f3a6b); round(c, 1.08); ink(0xf4f2ea); star(c, 1, .4); }],
    vp: [2.3, 1.15, (c, ink) => { ink(0xffd21f); bars(c, .42, 2.1); ink(0xc9241f); bars(c, .3, 1.98); ink(0xffd21f); round(c, 1.08); ink(0xc9241f); round(c, .95); ink(0xffd21f); star(c, .8, .4); }],
    iraq: [1.62, 1.08, (c, ink) => { ink(0xc9241f); c.fillRect(-1.5, -1, 3, .67); ink(0xf4f2ea); c.fillRect(-1.5, -.34, 3, .68); ink(0x17181a); c.fillRect(-1.5, .34, 3, .66); ink(0x1f7a3c); for (const x of [-.93, 0, .93]) star(c, .3, .4, x, .03); }],
    ru: [1.62, 1.62, (c, ink) => { ink(0x24458f); star(c, 1.5, .42); ink(0xf4f2ea); star(c, 1.36, .42); ink(0xc9241f); star(c, 1.12, .42); }],
    ua: [1.24, 1.24, (c, ink) => { ink(0xffd21f); round(c, 1.12); ink(0x1f5fb8); round(c, .96); ink(0xffd21f); c.beginPath(); for (const e of [-1, 1]) { c.moveTo(e * .3, -.42); c.lineTo(e * .52, -.68); c.lineTo(e * .52, .3); c.lineTo(e * .16, .3); c.lineTo(0, .72); c.lineTo(0, .3); c.quadraticCurveTo(e * .1, .1, e * .1, -.5); c.lineTo(0, -.74); c.lineTo(0, .3); c.lineTo(e * .16, .17); c.lineTo(e * .39, .17); c.lineTo(e * .39, -.1); c.quadraticCurveTo(e * .3, -.2, e * .3, -.42); c.closePath(); } c.fill(); }]
  }, BADGES = Object.keys(BADGE);
  let markT = null; G.markTex = () => markT || (markT = sheet(1024, 512, c => { BADGES.forEach((k, i) => { const [w, h, f] = BADGE[k]; c.save(); c.translate(i % 4 * 256 + 128, (i >> 2) * 256 + 128); c.scale(128 / w, 128 / h); f(c, v => { c.fillStyle = '#' + v.toString(16).padStart(6, '0'); }); c.restore(); }); }, { premultiplyAlpha: true }));

  /* ERDL, the American leaf camouflage of the Vietnam years: over a ground colour, two layers of leaves that lock into one another and black branches on top. The outlines of a square that repeats without a join, one layer to a string:
     two letters to a corner (how far it is from the one before, in 512ths of the side), the first corner in four; a space starts the next outline. The picture holds one layer in red, one in green, one in blue: the colours are given by the livery */
  const LEAF = [
    '2./TTOWLWEVNcDWR^QVRRRMNQOSOVPaQ[N[OVSYUVS_KVQWS_UWU[ZZWYXZ[VSXRTRSRONSRUQWQ[SXQWPTOPCNHSPULSQQQOQHUMQMQORKJQLOMRMRRQSLWITLTOROPOISOVO[QTRSRQQKQLMJQIPIJKAEEQPROTLTGSPUQWR_S`XZSZVbW^SVUYX^OXTWTVUVVWYUWSWM]TVYZ]YVTYRZTURUPRHTP]E]GTPLGPJAHPPRNWKTMUSZT[SWUVU[a[YZUXXVUWSaP]S^QaVVRTRROMNRNVMVOYOUPFANQBNPSJXESNPJKJSRPTP`JYMbPWTZWZ[UT]S[TWSUQXJUHTRVRZVUS^K[PUTUTXZVYYZ_TYU[PXSbZ_ZUVTWQ]PWMVOVQVXXWV`WYRVTTVPXSUUXVUVS^M_JYQ[OcQUQWLVQVR]TZOWRfTXW[WeaUYV[SURUIYPTGRJOMTOTKZFVQVT^QZQVE]PTQPRPUJQIQSLVKWQVTW][TVR]TYRWOYNYPUPSNOPRHYLXOTMQOOSPTOUPVP_MWRYTUQTOPLRPVKSQQRITGQNTPUQVU]SXPYQZPUOSBSNQMMQOSNSHRQQRKSEVCQMUKUIWLRFTRVNeM`VZTb_[[W[]b[TUSVQVMSMRLOQSIWQWUX_bTURUQTIUHYQUPYOUQTQSLMOQPTJVQVTYRYTVTUWUVSZL^OVSVUXWUVTbW[VaVU^RdXVWV]TTUTYPYSURRPNJRNUIRMUPWQ[UVSTQXKVQXQXSYS_VVRUPSNMIRLTMWISJUMTPOLQLOKRKTIUQURdNXTTUTVP]SWUWWUURYLWMVP]R]QbUVVV^UV[Wg`UVRZUVUSWOTLTPWQWRWTXZUTUSXOWRVTZVXTrQXSYVWXTVP^PWOTKQQSPaL]T]QVQTPTORPQQPQMUKQMRMQQNSOTNYIYRUTUW[SYQVPVJVOSKOLMJ^QTPSEHQPOFQQQSPUKYK]SVVYUYRXQXOVJSPTRURWTUVSZPUS]ZTVTXSWRWPULVQVR^QZTUTUVS[R]L[J^OUTUTT[UVVS[R]SVSUUTWSWOYQYN[OVHUOWRWQdZ^VUZUWU[ZWZVUYUaSXTWVV[SVQUOUKUJXNTERMXMVPUOZLbQUQTFRIOPOSOSNVPYOWFRGOIPRLSLPQSQUQ`PYPVOTFRORPPPNRHKMSQULPNPRQSNXQSMNKRQRRRUNRIUMSQFGPMPPNRPSLWKWFhN_JZLZSUTTXVXS^QWT]]UXTWK_QULUL]NWOTPSPQOOPMOQNRJVLSRTRUTZRWPVNSOSKPKOQQSMUJUOWOTRLJPGVKTKXJURYSWQWQVOTMSJQPKLPRJUOSPQQNQQCKKHMGQPGQRSRTWaS`UVZZUUTXQXAhPUMSPULYLXL]GXLSDMKSOPNLREIHNF 18.BTWVXUSXOTQSQOOPRQTQT 0+.oTUUTYPTQPRORQT 2j/(V[TZTTUTcSZN]OTQSQTLQPMOHPOSIYMX .>/DXVXWTVSZUXUU[U]VWSYRVOUPSQNNPRNSMPMRPQRQSMRQLS 210jTOVPWRZTVSXP`O`IWRVSUUSYVXRWSTWWYUaQeVXVW]SXUdQ]SVTWQUQSLPPSPTM[S]QWPUNSPQRPTJRQQQMSQQQPSMNNOKIN=LJNLLQP /t20UWTSTSUQSMTPRRQTPV',
    '._.0UOYNUQSJPKRPUOWNVPVR_SWQ]LWFUPURVSZWUSWMYOVJZNURRPOPORJTNROQQOPMTPXN_MYS_WVUZ[^X[UWSXR_LWRWTWUXYXWeXTRUJXL[NXSWUYX[T^VUVTZVVXTZQXVVT[QVS[XTUSUM`LYS_PZPTLUKZOUOTPROLNMRLRPIOKMQRK[KUJWJULXOTEQCURUSUX[W_SWRVPUKVFUNRMLQSQSJYNXIWP_LZP]RUQTPSJRQRNNKRQPNIPQMQ 0H/8TOUQ]OSQTMVO]PVT]VVSTQYHRJQMSPWL[KOFTMVOURbSWU^Y[U]YTXQ_TVVTZPYTVSURXNWRXTZYTWR]WXSUSTKXKUMWPTKRKMNSNYMWQUPXSZSWY[X^bZTSUNSOSNh^VTUQUOQOPQJNOMRLUKWOaPVT[XXTXP]LWRYSVRTOSOOQLROQNLQJTOYM]QZSTQOEUFPITLSPPPORJXLTMPLOQPSPSQWPTOQPMMMKRNTNTQ`M^QWJVP`PXTWWTWRZQWPUFTRTTU`X]PZR^UYSUTSYP^TXSVQUMURVTUZXUVQ[SaTVWXUVTaUU`VXQZOXS]VZWYUTUU`WXSTRVLVPWQZTUTT]TWTYVY[YRVTV^QZSgUVVTXOUTTVOWSVUUZUUURUQULVKXPSMQPTM[E]NTNPQSGWMTMQLOIRNROQNOLRQRSPYRYNWLVNTQRMPOQQPTPXOXPTOSPRNNKGOQNSRUS[QVPVPUQSKOPSI]RVSVU[UUVT_SURVNUQ^Q[OVSUUTUP^UdTUWUZRWTVUXYZUUTTURURTKUIZQUR_QXPUMVNWQTESPRRPSMTMYHVMSQQMSMNUOSEKEOGSQTO`K]JXQ[O]QUQQPNSNUOZNSGXHSORPMNRQTQVPVR^T]Q]SURQNLGOPRSO^QTPTLRKNDSRUT]Q]OULSPRNNMQGBJOLRMOKQPO 2t/7TVUSZP[T[SXTWVXWVWSXS]TUUR]LVSYTVRUOSPQQPQLNNJNNSQWLROHQGROUPUOZPUIXQW 1I10SQVOYMXRZUWVWWWTUTciWU_P`KZQ_T^VYR_O_WWSZQVTYWUVTXRWQTHWJYGVQVR_RZSUWV^UVRURWJVPXR`SVRWLYOXLXOSRHERPSLMKVKTIVKTJTQVQXQWTXWVTTQULTOWPVQbR[UWUUVV[X^SVRYTUUTYQWS[V[XVVY]TVSZUU`TVTXWWSUSYN[OTPTHZ<SQOMTPTRVTUVWeUWWUZTXWVSTRSPQNQQNSQROORPUQYOVRYTYPUPTQRORPNPNNBIPOPJQRMRPQQJPPEMRSMWMRQRPNHJRPTJWOXR_UWPUPSPPLSPTPUPVR[U[QVPSKUNVQZQYT`RXTUURVOXQWOcK_WbUSWQUNXHVPVSWVWXU^^WUUSWOXSUWU`SUTT]RYO^L`RYSVW[QYTU[XZUYUZUZSURUPPKLJTKWMVPdSWWVWSXRYRVPVOUNUQUTSZR_WWUZY[XWX]YUYSXPWPULTMRPRQPPKRQJOMSNVT^QWPULUFUKWDUGRLPQTLYCYQVO[LZQUDSJNISRTRVR^TV]WZ]ZWTVRUM_HVPRPRPKKKROTJKMQPQNQHRQLRLNQTRYQU?ROQIIQJQPPSITQUQXKYRUVZUhU[RWMXSTTTYSYTXUWVWYUWSXR]OZMW9WHWORMNMWOTISNRMPKGMXPSPSQQRPSJQPGLGPLQQPSKUMUQaOTRSQQQHRLVJREZPVSZP[TUYZTWSWQWN]SZQZS^PWMUQSPPQPROTNXKSMLFJNROROTNWNSPSPPMRIVO`GSQRRLRLOROUISQJI 3B/^TUUSUSSQRPRSQT 3e0(TNTPVQVSXUYYUWSWRXQWPUPSMQPPQO 0>1(UTWS_OTRQOPQPTLW 0g3*VZTSURSQRPPQ 1q31UPVSVTTVSUPSOR',
    '.0.jUKTKVLVQYOWMYNWJXMSKUMPNROUJURWVUOUQYPVSUUTVQZPUNSPSRTR[YYV[ZVUTRUOXPZTUZWTTSULWP]QWMPKTLSNVMXHZOU /?.UTPZRVT[VXRURWNTJVIUQURTUSVP_PXRWSV_ZWWSUMUES>KNP /r.bYNYRWUXW[VaY[ReMSQSITRWW[dUScRXQZI`FZPXRVS^ZcVXWTTOUMTNRKQPSIfJZNZLWRVSXTVVS[Q]OYTXU[YSUSTPUNVPTNRGQPTTV[cZZSUQSMPKKJNONNLNMRQRNVERPBNKWKSMQLORTTUZWTTSTQSKOKTLRQSSWWYSWSTPTRTP]RTQQRGTHRSQTO_RURSRQSPXJSQMNONMO 32.dTPVRZ^UTTSTBTQTS`_XSTSTVPZT[UU]UUTUVU[S][XWYUYSZXZVXTZQ^UaQXQUPQNENMPRNUOSLSJNPRNXLVOTPRSQUP[LUOeQYR[UVHQONNOSMXOTPQPOOPLQWQXMYPSRD@MFLN 22/ITQ^N]RVRQIUIOMSOVFWNaMSTQYUYVT^PVTTTRWO[TTTUUUSUPTNQPTNWQXT[XZXYUWUZRYTXRUQSNQLQJJIQKOJP .*/pUOUQVSXUTRULUQXWUTURUOVTXYZXXX[P]SZOaQVSTTTVSUPVIUQ[PVQQQLQRRTLXMUCTIPJOMXNTQRRQSN 2*0/TQVQdQ]VZYTSVNZJRDTPUSUTWZTUURXNVRTUSTM[JhTU_XUUVYWT]Q[M[OYQVSPXOVLVJVOVRUTYUXZW^TYUWU[Y`S]UTTSTOUJSHNDVQUP[NWPSOORORNTDROJOLKKQPROPNMLOPRJTPS?MQQ /)0U_M^SYQXIVGXKVQTTTUR]R[O]STZQ`QVSYUUS_N[L[PTSTTQWOXMWRUVVVTXNWRUSTURUPWTWRUDQILOTOWSUXYUZWYVYQ[QUQTPRQOTOWOSPPOKNONJSHPJTIRHTLQ 0v0TSLULYIVOYQWOVSTURYT^P]NWNVHT 0A0WSQURYSYU[YVT[R[N]RTTTW^WZS[U[OWSVSYUURUOUQWPXQZLYQZRTSSVO]TUWVSVQTRSKOORPUQZTUUV]WYXTUSTKTNS;MPSRSRWT_W[TVS_RURSPQLBKKMDQSLTIXJRPQMOLPMNLRKNMQ 1f13SQVP]M]OVNVQ^OXNVQVRXTUSZIVQURTTTVQ^VXSUMVKSQTTU[WXZWSbNcQVTVTRUQUIVRTP^SUTU^WZW^WWSWQVQVMUMUPVQWSVUTVSVRYVVTURUOVRTTUVT[R`UYUTTSUQUQTJSQTTVVYTYRVQTLOONQTNWPRSPXIRQRQLUMRMPLKLPRTRTU_RURSNOQHKRNQPTRKTKQKRQMSKVOTOPMQPVPTPQRMRRRSIYSTXYSYRUOUPWQURSRQRLKLPRMVOTPR .:1_TReWUSURTQQNMNOMSPUR[Wa^VTVRRPNMPNSNROTQURXVXTVV]aT^]SZVURVORLTOTPXOY_RZSd[Z_cYZVYTYRTLRNQPQOMIMQSLTMQRPXKQOPPLSHNKVMSMRINDO 2Q1vUIUSYWWVUWTWQ]RUQRNPOOQO /w1vTKUQTTW[RXPVPP .]3+UP`QUQTJRHRLQPTRWT[R`T[WXZ[TVRZN[QXOYP_P[RWUYYRTPVSU_YZ]VTTLURVTMEQJSPTMSQQRNSMQNSNRKONQQRTQTRdMTLVOUUW[[T^YVTjMaV^L`MVRVSUTTTQWOVSUWVUPTSY[ZVURTLTOYHXP[RTTPZKbLYSU[XZ[^Y]]VUUQS8UPWNTSXZUXLkSUf]YYUTVQ]GWIWMeF]OSQSKTNTRXTYXiUeX[PXMWQXQYSY[TVRUMTRT][VTVR[FXOZPZRYTUUSUMWM[KYTYXWTUQVNVHTMRPQLNNSPQHJORPSO^FfT[RYSUQTRRRRRLUISJZASQQSGUHTNRKPQSQTO]NXQYSVVaSYT]QYQSPOPNRKPNRSRTPUSUTYS]UVUUZX[]]YWc`eV[SWRYU[SUPSKMQRQTQXPWNUNSRORPTQXLTRQIRRPSRRUQZMTPRQQRJRNSROQLQLOFQIPMPQHQPSNVK]IVIYNSSRTP^KXJSQJNMKDLHTJWCUSORLSQXT[W_LTQRROPOPKHPJOQRTRURSMPLPIYRUTT[_WYV[TYRVOQQSSWVfPWSVQXNYQXPXSUUXVTZNUOTSRWSZY[V[SVQUMRLPPQPPOJLPQPPOQLRRITJQLOLUMVQSNKRNRHKPOOPOQRRST]NULSKNQRKVLTQTTbQ]UYSWQYQUPRQPQFPOPSLYMVPSQQSPVO^MUQTKRQLSLQRTN[SZRWQUPTQSRRQMRROQMQ .12eSGUNWOZPTIWEXMZOTTUZRXPZSZRZb`TV>PQTOYX^XW``TUPUMRGOMKIMQQ 0>2HSVZ[WbTaN]TUTUVU[UWUVWTZUUTRXMWQWNVRXQSRRPQSIXRRUJWJPHRHPOQQLUOSPQKMMRMQRS 033(S[TUUTXPURSRPNMPRT 2@3^TQYQ[SSUSWPWOTKM'
  ];
  let camT = null; G.camTex = () => camT || (camT = (n => sheet(n, n, c => {
    const val = q => { const v = q.charCodeAt(0) - 40; return v > 52 ? v - 1 : v; }; c.fillStyle = '#000'; c.fillRect(0, 0, n, n); c.globalCompositeOperation = 'lighter'; c.scale(n / 512, n / 512);
    LEAF.forEach((t, i) => {
      c.fillStyle = ['#f00', '#0f0', '#00f'][i]; c.beginPath();
      for (const o of t.split(' ')) {
        const v = [...o].map(val), P = [[v[0] * 86 + v[1] - 512, v[2] * 86 + v[3] - 512]]; for (let e = 4; e < v.length; e += 2) { const p = P[P.length - 1]; P.push([p[0] + v[e] - 43, p[1] + v[e + 1] - 43]); }
        /* rounded off: every corner pulls the line between the middles of its two sides. Drawn again wherever it crosses the edge of the square */
        const x0 = Math.min(...P.map(p => p[0])), x1 = Math.max(...P.map(p => p[0])), y0 = Math.min(...P.map(p => p[1])), y1 = Math.max(...P.map(p => p[1])), m = P.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        for (const X of [-512, 0, 512]) for (const Y of [-512, 0, 512]) { if (x1 + X < 0 || x0 + X > 512 || y1 + Y < 0 || y0 + Y > 512) continue; const s = mid(P[m - 1], P[0]); c.moveTo(s[0] + X, s[1] + Y); P.forEach((p, e) => { const q = mid(p, P[(e + 1) % m]); c.quadraticCurveTo(p[0] + X, p[1] + Y, q[0] + X, q[1] + Y); }); c.closePath(); }
      }
      c.fill('evenodd');
    });
  }, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }))(G.opt && !G.fine() ? 512 : 1024));
  /* the patterns of the other real liveries, in the same three layers, drawn dot by dot on a square that repeats without a join. wave: big soft-edged patches, sprayed by hand. splinter: long pieces with straight edges. digital: small squares, thicker towards the middle of each patch */
  const PAT = (() => {
    const wrap = (a, n) => ((a % n) + n) % n, noise = (x, y, n, s) => { const i = Math.floor(x), j = Math.floor(y), f = U.smooth(0, 1, x - i), g = U.smooth(0, 1, y - j), h = (a, b) => U.hash(wrap(a, n) + s * 37 + 3, wrap(b, n) + s * 91 + 7); return U.lerp(U.lerp(h(i, j), h(i + 1, j), f), U.lerp(h(i, j + 1), h(i + 1, j + 1), f), g); };
    const cells = Array.from({ length: 15 }, (_, i) => [U.hash(i + 61, 5), U.hash(i + 17, 83), U.hash(i + 29, 41) * Math.PI, i % 3]);
    return {
      wave: (x, y) => { const q = x + .035 * Math.sin(y * 4 * Math.PI), f = s => noise(q * 3, y * 3, 3, s) * .72 + noise(q * 6, y * 6, 6, s + 4) * .28; return [f(1) > .53, f(2) > .6, 0]; },
      splinter: (x, y) => { let b = 9, k = 0; for (const [u, v, r, c] of cells) for (const X of [-1, 0, 1]) for (const Y of [-1, 0, 1]) { const dx = x - u - X, dy = y - v - Y, e = dx * Math.cos(r) + dy * Math.sin(r), g = dy * Math.cos(r) - dx * Math.sin(r), d = Math.max(Math.abs(e) * .42 + Math.abs(g) * .25, Math.abs(g) * 1.15); if (d < b) { b = d; k = c; } } return [k === 1, k === 2, 0]; },
      digital: (x, y) => { const n = 44, i = Math.floor(x * n), j = Math.floor(y * n), r = (U.hash(i + 301, j + 77) - .5) * .13, f = s => noise(i / n * 5, j / n * 5, 5, s) + r; return [f(1) > .52, f(2) > .58, f(3) > .69]; }
    };
  })(), patT = {};
  const patTex = k => k === 'leaf' ? G.camTex() : patT[k] || (patT[k] = sheet(512, 512, c => { const n = 512, q = c.createImageData(n, n), d = q.data, f = PAT[k]; for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i += 4) { const v = f((x + .5) / n, (y + .5) / n); d[i] = v[0] ? 255 : 0; d[i + 1] = v[1] ? 255 : 0; d[i + 2] = v[2] ? 255 : 0; d[i + 3] = 255; } c.putImageData(q, 0, 0); }, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }));
  /* the liveries that can be chosen besides the aircraft's own (number 0), two for each theatre: name, then ground, leaves, more leaves, branches */
  const ERDL = [
    [['ERDL green', 'ERDL verde', 0x98a463, 0x55703c, 0x6d4f34, 0x1c1e1a], ['ERDL brown', 'ERDL bruna', 0xbda57c, 0x73553a, 0x4e6139, 0x1e1c19]],
    [['ERDL sand', 'ERDL sabbia', 0xd9c39a, 0xb8935f, 0x86643f, 0x4a3626], ['ERDL rock', 'ERDL roccia', 0xc2a27a, 0x8f6d4a, 0x6b6a52, 0x2f2720]],
    [['ERDL snow', 'ERDL neve', 0xeef2f4, 0xc3ced6, 0x8f9ca6, 0x3c464c], ['ERDL forest', 'ERDL bosco', 0xdfe6ea, 0x6f7f74, 0x5a5246, 0x23292a]]
  ];
  G.liveries = (th = G.W.th) => ERDL[th].map(([en, it, ...c]) => ({ name: TX(en, it), c }));
  /* the paints of the two MiG-21 (T.kits), the same in every theatre: 3 white, 4 the green of Vietnam. An aircraft with versions has only theirs; paintOf: from the livery that was chosen to what matSkin wants */
  const PAINTS = { 3: [0xf6f7f5, 0xf1f3f2, 0xfafbf9, 0xeceff0], 4: ERDL[0][0].slice(2) };
  /* the liveries copied from the real ones, the same in every theatre, each only on the aircraft that wore it (or its close relatives): number (up to 15, 13b-net), name, pattern, ground colour and those of the three layers, belly (0: like the rest), aircraft */
  const REAL = {}; for (const [i, en, it, tex, c, belly, on] of [
    [5, 'Southeast Asia', 'Sud-est asiatico', 'wave', [0xb59466, 0x5d7146, 0x37492f, 0], 0xc6c7c0, 'a4 f5 b52 ac130'],
    [6, 'Grey over white', 'Grigia e bianca', 'wave', [0x9fa5a6, 0xa6acac, 0x989e9f, 0], 0xf2f2ec, 'f4 a4 tu95 tu22'],
    [7, 'Aggressor blue', 'Aggressor blu', 'wave', [0x8fb3c9, 0x5c86a6, 0x33546f, 0], 0xb9c6cc, 'f16 f15 f18 f5 a4'],
    [8, 'Arctic splinter', 'Splinter artica', 'splinter', [0xe4e8e9, 0x8d979d, 0x2c3135, 0], 0xb3bbbf, 'f16 f18 f35 su57'],
    [9, 'Desert', 'Deserto', 'wave', [0xceb387, 0x9c7a50, 0x6e6444, 0], 0xb4bfc3, 'f16 f15 f18 f5 a4 a10 ah1 huey uh60 ah64 mig17 mig29k su25 mi24 mi28 mi4 tu22'],
    [10, 'Have Glass', 'Have Glass', 'wave', [0x53585c, 0x565b5f, 0x4f5458, 0], 0x60666a, 'f16 f15 f22 f35 f111 ac130 b52 s70'],
    [11, 'European One', 'European One', 'wave', [0x46533c, 0x35443a, 0x3b3f41, 0], 0, 'f4 f16 f105 a10 b52 ac130 f111 huey ah1 uh60 ah64'],
    [12, 'Pixel grey', 'Pixel grigia', 'digital', [0xc4cacd, 0x98a1a6, 0x6c757b, 0x474f56], 0xb9c1c5, 'mig29k su25 su57 f16 mi24 mi28 ka52'],
    [13, 'Flanker blue', 'Blu Flanker', 'wave', [0x9dbccb, 0x6b90a8, 0x8499a3, 0], 0xb5cad4, 'su57 s70 mig29k su25 mig17 mig31'],
    [14, 'Fulcrum green', 'Verde Fulcrum', 'wave', [0x98a08d, 0x66735c, 0x7e8a78, 0], 0xadbcc2, 'mig29k mig17 mi24 mi28 mi4'],
    [15, 'Afghanistan', 'Afghanistan', 'wave', [0xb79d6b, 0x5c6c3d, 0x86744a, 0], 0x93b4c4, 'su25 mi24 mi4 mig17']
  ]) { PAINTS[i] = c; REAL[i] = { name: TX(en, it), tex, belly, on: new Set(on.split(' ')) }; }
  const own = Object.keys(REAL).map(Number), PLAIN = new Set(['sr71', 'b2', 'f117']);      // these only have the colours they are born with (the F-117 its black)
  G.camsOf = T => T.kits ? Object.keys(T.kits).map(Number) : PLAIN.has(T.base) ? [0] : REAL[10].on.has(T.base) ? [10, 1, 2, ...own.filter(i => i !== 10 && REAL[i].on.has(T.base))] : [0, 1, 2, ...own.filter(i => REAL[i].on.has(T.base))];      // who wears Have Glass has it instead of the standard livery
  G.camFor = (T, cam) => { const l = G.camsOf(T); return l.includes(cam) ? cam : l[0]; };      // the livery the aircraft really wears: the first of its list if it does not have that one
  G.paintOf = (T, cam) => T.kits ? G.kitOf(T, cam).paint : cam; G.paints = i => PAINTS[i] || G.liveries()[i - 1].c;
  G.camName = (T, i, th) => T.kits ? T.kits[i].name : REAL[i] ? REAL[i].name : i ? G.liveries(th)[i - 1].name : 'Standard';
  /* the material of the skin. cam: 0 the aircraft's own colours, 1 and 2 the liveries of the theatre, 3 and more the paints above; how: '' whole, 'door' seen from both sides, 'burnt' a wreck */
  const skins = {};
  G.matSkin = (cam = 0, how = '') => { const L = cam ? { c: G.paints(cam) } : null, id = (L ? (cam > 2 ? 'k' : G.W.th) + '' + cam : '') + how; return skins[id] || (skins[id] = G.mat({ gloss: 1, double: !!how, burnt: how === 'burnt', skin: Object.assign({ uMark: { value: G.markTex() } }, L && { uCam: { value: patTex(REAL[cam] ? REAL[cam].tex : 'leaf') }, uBelly: { value: REAL[cam] && REAL[cam].belly ? new THREE.Vector4(...G.hex(REAL[cam].belly), 1) : new THREE.Vector4() }, uPal: { value: L.c.map(h => new V3(...G.hex(h))) } }) })); };

  /* national markings: only noted down here (where, facing where, which way is up, how big). The model builder paints them into the skin that lies there (GB.skin) */
  let nat = '';
  const mark = (g, side, x, y, z, r, n = [0, 1, 0], up = [0, 0, -1]) => { const k = nat || (side === 'vp' && G.W.iraq ? 'iraq' : side), [w, h] = BADGE[k]; g.marks.push({ x, y, z, r, n, up, w: w * r, h: h * r, cell: BADGES.indexOf(k) }); };
  const sides = (g, side, x, y, z, r) => { mark(g, side, x, y, z, r, [1, 0, 0], [0, 1, 0]); mark(g, side, -x, y, z, r, [-1, 0, 0], [0, 1, 0]); };

  /* ---------- the shapes. s = metres from the nose ---------- */
  /* for the helicopters: a round bar from a to b (r1: its other end), a wheel standing on its axle (y: the axle), a ball with the windows of what looks out of it (lens: [how high the middle is, width, height, x]), a row of blades of an intake or of an exhaust */
  const rod = (g, a, b, r, col, n = 8, r1 = r) => { const d = new V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), s = Math.abs(d.y) > .95 ? new V3(1, 0, 0) : new V3(0, 1, 0).cross(d).normalize(), q = d.clone().cross(s), P = (o, k, i) => { const t = i / n * U.TAU, c = Math.cos(t) * k, e = Math.sin(t) * k; return [o[0] + s.x * c + q.x * e, o[1] + s.y * c + q.y * e, o[2] + s.z * c + q.z * e]; }, m = a.map((v, i) => (v + b[i]) / 2); for (let i = 0; i < n; i++) { g.quad(P(a, r, i), P(a, r, i + 1), P(b, r1, i + 1), P(b, r1, i), col, m); g.tri(a, P(a, r, i), P(a, r, i + 1), col, m); g.tri(b, P(b, r1, i), P(b, r1, i + 1), col, m); } };
  const roll = (g, x, y, z, r, w) => { rod(g, [x - w / 2, y, z], [x + w / 2, y, z], r, 0x1b1c1d, 14); rod(g, [x - w * .54, y, z], [x + w * .54, y, z], r * .56, 0x8c9290, 10); rod(g, [x - w * .6, y, z], [x + w * .6, y, z], r * .18, 0x3a3e3e, 6); };
  const globe = (g, x, y, z, r, col, lens = []) => { const s = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI; s.push([z - Math.cos(a) * r, y, Math.max(.02, 2 * r * Math.sin(a)), Math.max(.02, 2 * r * Math.sin(a)), 2, x]); } g.loft(s, 14, col); for (const [u, w, h, v = 0] of lens) { const d = .03, f = z - Math.sqrt(Math.max(.01, r * r - (Math.abs(v) + w / 2) ** 2 - (Math.abs(u) + h / 2) ** 2)) - d; g.box(x + v, y + u, f + .05, w + .05, h + .05, .12, 0x15181a); g.box(x + v, y + u, f - .005, w, h, .02, [0x27455a, .9]); } };
  const SHAPE = {
    f4(g) {
      g.paint = g.nv ? navy : camo(0xc9cac2);
      g.loft([[0, -.22, .1, .1], [.9, -.2, .55, .6], [2.1, -.12, .98, 1.08]], 10, 'radome');
      g.loft([[2.1, -.12, .98, 1.08], [3.4, 0, 1.28, 1.5, 2.2], [5, .05, 1.42, 1.72, 2.4], [7.5, .08, 1.5, 1.8, 2.6], [10.5, .1, 1.7, 1.72, 2.6], [13.5, .2, 1.6, 1.5, 2.4], [16, .5, .95, 1, 2.2], [18.2, .62, .5, .62], [19.1, .66, .16, .42]], 12, 'body');
      g.loft([[1.5, -.62, .2, .16], [2.3, -.72, .34, .34], [3.7, -.72, .4, .4], [4.5, -.7, .2, .2]], 6, 'body');   // gun fairing
      g.loft([[3.7, .8, .34, .1], [4.35, 1.02, .8, .62], [5.4, 1.12, .92, .82], [6.7, 1.08, .92, .8], [7.7, .98, .8, .5], [9.6, .92, .55, .3]], 8, 'glass');
      for (const [s, y, w, h] of [[4.42, 1.03, .85, .67], [5.75, 1.12, .96, .86], [7.05, 1.05, .93, .76]]) g.loft([[s, y, w, h], [s + .13, y, w, h]], 8, 'frame');
      g.mirror(m => {
        m.loft([[5.9, .02, .5, 1.42, 4, 1.02], [6.3, 0, .62, 1.5, 4, 1.06], [8.2, -.05, .9, 1.56, 3.4, 1.1], [11.5, -.12, 1.02, 1.4, 3, 1.02], [14.2, -.28, 1.12, 1.16, 2.4, .78], [15.1, -.33, 1.1, 1.1, 2, .74]], 10, 'body', { front: 'dark' });
        m.loft([[15.1, -.33, 1.06, 1.06, 2, .74], [16.1, -.35, .9, .9, 2, .73]], 10, 'noz', { back: 'dark' });
        m.surf([[.9, -.52, 6.9, 6.35, .42], [2.6, -.52, 9.1, 4.75, .32], [4.25, -.52, 11.2, 2.95, .2]], 'wing', { sub: 2 });
        m.surf([[4.25, -.52, 10.88, 3.27, .2], [5.85, -.18, 13.15, 1.25, .1]], 'wing');
        m.surf([[.35, .5, 15.7, 2.7, .2], [2.7, -.5, 17.9, 1.05, .08]], 'tail', { sub: 2 });
      });
      g.surf([[0, .95, 12.7, 5.2, .28], [0, 1.75, 14.1, 3.7, .2], [0, 3, 16.9, 1.75, .12]], 'fin', { t: [1, 0, 0] });
      mark(g, 'us', -3.1, -.32, 11.6, .56); mark(g, 'us', 3.1, -.72, 11.6, .56, [0, -1, 0]); sides(g, 'us', 1.56, .1, 9.6, .42);
    },
    a4(g) {                                               // small delta wing, humped back, intakes high behind the canopy
      g.paint = navy;
      g.loft([[0, -.12, .08, .08], [.7, -.1, .5, .54], [1.45, -.04, .82, .94]], 10, 'radome');
      g.loft([[1.45, -.04, .82, .94], [2.8, .04, 1.06, 1.32, 2.2], [4.2, .1, 1.22, 1.58, 2.4], [6.4, .1, 1.32, 1.66, 2.4], [8.6, .08, 1.22, 1.48, 2.2], [10.4, .1, .95, 1.06]], 12, 'body');
      g.loft([[10.4, .1, .95, 1.06], [11.1, .1, .74, .78]], 12, 'noz', { back: 'dark' });
      g.loft([[2.1, .58, .3, .12], [2.7, .86, .66, .56], [3.45, 1.02, .78, .76], [4.25, .98, .68, .56], [4.9, .9, .46, .3]], 8, 'glass'); for (const [z, y, w, h] of [[2.75, .88, .7, .62], [4.1, .99, .74, .64]]) g.loft([[z, y, w, h], [z + .1, y, w, h]], 8, 'frame');
      g.loft([[4.5, .86, .62, .4], [5.4, .96, .74, .5, 2.6], [7.4, .92, .66, .42, 2.6], [8.8, .78, .4, .2]], 8, 'body');
      g.mirror(m => {
        m.loft([[4.35, .36, .36, .82, 3, .73], [5, .34, .44, .92, 3, .72], [7, .2, .36, .9, 2.6, .62], [8.8, .12, .2, .5, 2, .5]], 8, 'body', { front: 'dark' });
        m.surf([[.45, -.5, 4.1, 5.2, .3], [2.3, -.47, 5.9, 3.3, .2], [4.15, -.43, 7.7, 1.35, .09]], 'wing', { sub: 2 });
        m.surf([[.12, 1.02, 9.7, 2, .15], [1.72, 1.02, 11.25, .8, .06]], 'tail');
        m.beam([.62, -.42, 4.6], [.62, -.45, 2.9], .11, 'dark'); m.beam([1.95, -.6, 6.4], [1.95, -.84, 6.4], .12, 'steel'); m.beam([3, -.56, 7.1], [3, -.86, 7.1], .1, 'steel');
      });
      g.surf([[0, .7, 7.9, 3.7, .22], [0, 1.9, 9.8, 2.3, .15], [0, 3.05, 11.3, 1.05, .07]], 'fin', { t: [1, 0, 0] }); g.surf([[0, 2.85, 11.05, 1.25, .1], [0, 3.1, 11.4, 1, .06]], 'red', { t: [1, 0, 0] });
      g.beam([.6, -.2, 2.6], [.6, -.12, -1.1], .07, 'steel');      // refuelling probe
      mark(g, 'us', -2.6, -.32, 7.6, .4); mark(g, 'us', 2.6, -.62, 7.6, .4, [0, -1, 0]); sides(g, 'us', .63, .05, 9.2, .3);
    },
    f5(g) {                                               // needle nose, short thin wings with a missile on each tip, two small engines side by side
      g.paint = camo(0xc3c7c4, { radome: 0x2a2d30 });
      g.loft([[0, -.14, .06, .06], [.6, -.11, .34, .34], [1.6, -.06, .6, .64]], 10, 'radome');
      g.loft([[1.6, -.06, .6, .64], [3, .02, .8, .98, 2.2], [4.6, .07, .94, 1.2, 2.4], [6.2, .06, 1.12, 1.26, 2.6], [8.4, .02, 1.16, 1.2, 2.6], [10.8, .05, 1.28, 1.08, 2.6], [12.6, .08, 1.28, .88, 2.6]], 12, 'body');
      g.loft([[3.2, .45, .3, .1], [3.9, .7, .62, .52], [4.75, .84, .72, .7], [5.6, .8, .66, .58], [6.4, .68, .42, .26]], 8, 'glass'); for (const [z, y, w, h] of [[3.95, .72, .66, .56], [5.55, .81, .7, .62]]) g.loft([[z, y, w, h], [z + .1, y, w, h]], 8, 'frame');
      g.loft([[5.8, .7, .58, .46], [7.4, .62, .52, .44, 2.4], [10.6, .52, .34, .3]], 8, 'body');
      g.mirror(m => {
        m.loft([[5.75, 0, .28, .64, 3, .64], [6.4, 0, .42, .78, 3, .66], [9, -.02, .5, .8, 2.8, .6], [12, .04, .26, .5, 2.4, .46]], 8, 'body', { front: 'dark' });
        m.loft([[12.5, .08, .64, .72, 2, .32], [13.4, .1, .56, .56, 2, .32], [14, .1, .48, .48, 2, .32]], 10, 'noz', { back: 'dark' });
        m.surf([[.5, -.32, 5.3, 3, .08], [1.15, -.33, 6.95, 2.6, .1]], 'wing'); m.surf([[.6, -.34, 6.7, 3.5, .2], [4, -.34, 9.1, .98, .08]], 'wing', { sub: 2 });
        m.loft([[7.8, -.34, .06, .06, 2, 4.06], [8.1, -.34, .14, .14, 2, 4.06], [10.2, -.34, .14, .14, 2, 4.06], [10.4, -.34, .06, .06, 2, 4.06]], 6, 'steel');
        m.surf([[.5, -.28, 11.5, 1.9, .12], [2.15, -.32, 13, .85, .06]], 'tail');
        for (const x of [1.85, 2.85]) m.surf([[x, -.36, 7.7, 1.5, .1], [x, -.62, 7.9, 1.2, .1]], 'wing', { t: [1, 0, 0] });
        m.beam([.2, .3, 2.6], [.2, .28, 1.75], .075, 'dark');
      });
      g.surf([[0, .5, 9.8, 3.5, .2], [0, 1.5, 11.1, 2.3, .14], [0, 2.95, 12.9, 1.1, .07]], 'fin', { t: [1, 0, 0] });
      mark(g, 'us', -2.5, -.24, 9, .36); mark(g, 'us', 3.42, -.42, 9.3, .25, [0, -1, 0]); sides(g, 'us', .66, .12, 10.8, .26);
    },
    f105(g) {
      g.paint = camo(0xc6c7be);
      g.loft([[0, -.12, .08, .08], [1, -.1, .5, .55], [2.2, -.05, .85, 1]], 10, 'radome', {});
      g.loft([[2.2, -.05, .85, 1], [3.8, 0, 1.15, 1.5, 2.3], [5.6, .05, 1.3, 1.85, 2.5], [8, .05, 1.36, 2, 2.6], [10.4, .05, 1.26, 2, 2.4], [13, .05, 1.46, 2.02, 2.3], [16, .02, 1.48, 1.8, 2.1], [18.3, 0, 1.3, 1.42]], 12, 'body');
      g.loft([[18.3, 0, 1.3, 1.42], [19.6, 0, 1.12, 1.2]], 12, 'noz', { back: 'dark' });
      g.loft([[4.1, .85, .3, .12], [4.8, 1.08, .74, .62], [5.7, 1.18, .82, .8], [6.7, 1.12, .7, .62], [8.2, 1, .52, .3], [11.5, .98, .4, .34]], 8, 'glass');
      g.loft([[6.6, 1.12, .74, .66], [8.4, 1.04, .62, .5], [12.6, 1, .5, .4]], 8, 'body');
      g.mirror(m => {
        m.loft([[8.9, .12, .1, .5, 4, .78], [8.1, .12, .1, .66, 4, 1.75]], 4, 'dark');
        m.quad([.7, .5, 9.1], [1.85, .42, 7.9], [1.85, .34, 13], [.7, .5, 13.6], 'wing', [1, -2, 11]); m.quad([.7, -.2, 9.1], [1.85, -.16, 7.9], [1.85, -.1, 13], [.7, -.2, 13.6], 'wing', [1, 3, 11]);
        m.quad([.7, .5, 9.1], [1.85, .42, 7.9], [1.85, -.16, 7.9], [.7, -.2, 9.1], 'dark', [1.2, 0, 12]);
        m.quad([1.85, .42, 7.9], [1.85, .34, 13], [1.85, -.1, 13], [1.85, -.16, 7.9], 'wing', [0, 0, 10]);
        m.surf([[1.7, .12, 8.9, 4.1, .4], [5.3, .02, 12.7, 1.75, .14]], 'wing', { sub: 3 });
        m.surf([[.6, -.35, 15.3, 2.7, .22], [2.62, -.35, 17.4, 1.15, .1]], 'tail', { sub: 2 });
      });
      g.surf([[0, .9, 11.9, 5.7, .34], [0, 2, 14, 3.9, .24], [0, 3.9, 16.9, 1.95, .12]], 'fin', { t: [1, 0, 0] });
      g.surf([[0, -.8, 15.4, 2.9, .14], [0, -1.5, 16.6, 1.6, .08]], 'fin', { t: [1, 0, 0] });
      mark(g, 'us', -3.3, .32, 12.1, .55); mark(g, 'us', 3.3, -.14, 12.1, .55, [0, -1, 0]); sides(g, 'us', .72, .1, 14.6, .42);
    },
    f111(g) {
      g.paint = camo(0x24272a, { line: -.42 });
      g.loft([[0, -.3, .08, .08], [1.4, -.24, .72, .62], [2.7, -.16, 1.18, 1]], 10, 'radome', {});
      g.loft([[2.7, -.16, 1.18, 1], [4.4, -.02, 1.72, 1.42, 2.4], [6.4, .08, 1.98, 1.62, 2.6], [8.6, .08, 2.3, 1.62, 3], [11, .05, 2.9, 1.55, 3.4], [15, .02, 3, 1.42, 3.6], [18.5, .02, 2.7, 1.2, 3.2], [20.2, .02, 2.3, .95, 3]], 12, 'body');
      g.loft([[4.7, .62, .7, .12], [5.6, .88, 1.36, .66], [6.8, .96, 1.5, .78], [8, .9, 1.36, .56], [9.6, .82, .9, .26]], 8, 'glass'); g.loft([[4.9, .95, .1, .5], [8.2, 1.33, .1, .12]], 4, 'frame');
      g.mirror(m => {
        m.surf([[1, .52, 8.6, 9.6, .3], [2.35, .5, 11.4, 6, .24]], 'wing');
        m.loft([[10, -.3, .75, .95, 2.4, 1.5], [11.2, -.32, .95, 1, 2.6, 1.42], [15, -.25, 1.15, 1.05, 2.4, 1.05], [19.6, -.12, 1.22, 1.22, 2, .8]], 8, 'body', { front: 'dark' });
        m.loft([[19.6, -.12, 1.2, 1.2, 2, .8], [21.4, -.1, .95, .95, 2, .78]], 10, 'noz', { back: 'dark' });
        m.surf([[1.3, .08, 16.6, 4.1, .24], [4.5, .02, 20.6, 1.35, .08]], 'tail', { sub: 3 });
        m.surf([[1.05, -.55, 16.2, 3.1, .1], [1.35, -1.25, 17.2, 1.8, .06]], 'fin', { t: [.92, .4, 0] });
      });
      g.surf([[0, .7, 14.4, 5.9, .28], [0, 1.9, 16.4, 4, .2], [0, 3.5, 19, 1.9, .1]], 'fin', { t: [1, 0, 0] });
      sides(g, 'us', 1.5, -.12, 13.4, .38);
    },
    /* starboard wing panel around its pivot, drawn swept forward */
    f111wing(g) { g.paint = camo(0x24272a); g.surf([[-.3, 0, -1.5, 3.1, .34], [3.5, .02, -.55, 2.3, .24], [7.5, .05, .55, 1.35, .12]], 'wing', { sub: 2 }); },
    b52(g) {
      const c = camo(0x1f2225, { line: -.6, f: .115 }); g.paint = c;
      g.loft([[0, -.7, .3, .3], [.9, -.62, 1.7, 1.8], [2.2, -.45, 2.4, 2.7]], 12, 'radome');
      g.loft([[2.2, -.45, 2.4, 2.7, 2.2], [4, -.1, 2.85, 3.7, 2.6], [6.5, .1, 3, 4.2, 3], [17.4, .1, 3, 4.2, 3], [26.4, .1, 3, 4.2, 3], [27, .1, 3, 4.2, 3], [35, .35, 2.7, 3.7, 2.8], [42, .85, 1.9, 2.5, 2.4], [47, 1.15, 1.1, 1.35, 2.2]], 12, 'body', { bay: [17.4, 26.4] });
      g.loft([[47, 1.1, 1, 1.2, 3], [47.7, 1.1, .7, .8, 3]], 8, 'steel'); for (const x of [-.18, .18]) for (const y of [.95, 1.3]) g.beam([x, y, 47.6], [x, y, 49], .08, 'dark');
      g.loft([[2.9, 1.15, 1.5, .5], [3.6, 1.55, 2.1, .8], [4.9, 1.95, 2.2, .7], [5.8, 2.1, 1.6, .3]], 8, 'glass'); g.loft([[4.7, 1.98, 2.3, .78], [6.4, 2.1, 1.9, .42], [8, 2.15, .8, .12]], 8, 'body');
      g.mirror(m => {
        m.surf([[1, 1.75, 12.6, 10.4, 1.25], [9.6, 1.55, 19.2, 7.6, .8], [17, 1.7, 24.7, 5.4, .55], [28.2, 2.5, 33, 3.2, .26]], 'wing', { sub: 3 });
        for (const [x, z, y] of [[9.65, 14.2, -.65], [16.85, 19.4, -.8]]) {
          for (const e of [-.95, .95]) m.loft([[z, y, 1.35, 1.35, 2, x + e], [z + .5, y, 1.6, 1.6, 2, x + e], [z + 2.4, y, 1.68, 1.68, 2, x + e], [z + 4.4, y, 1.15, 1.15, 2, x + e], [z + 5.2, y, .8, .8, 2, x + e]], 9, 'body', { front: 'dark', back: 'dark' });
          m.surf([[x, y + .5, z + .8, 5.6, .5], [x, 1.35, z + 4, 6.5, .4]], 'wing', { t: [1, 0, 0] });
        }
        m.loft([[26.6, .7, .3, .3, 2, 24.6], [28.4, .7, 1.25, 1.25, 2, 24.6], [33.5, .75, 1.25, 1.25, 2, 24.6], [36.6, .8, .2, .2, 2, 24.6]], 8, 'tank');
        m.surf([[.7, 1.5, 38, 6.6, .5], [8.4, 1.75, 44.2, 2.7, .2]], 'tail', { sub: 3 });
      });
      g.surf([[0, 2, 34.6, 10.4, .8], [0, 5.4, 38.8, 7.2, .5], [0, 9.6, 43.7, 3.8, .24]], 'fin', { t: [1, 0, 0], sub: 2 });
      mark(g, 'us', -19, 2.18, 28, 1.05); mark(g, 'us', 19.7, 1.42, 28.4, 1.05, [0, -1, 0]); sides(g, 'us', 1.52, .4, 31.5, .85);
    },
    ac130(g) {
      g.paint = grey(0x565c61, 0x50565b, 0x4a5055);
      g.loft([[0, -.95, .3, .3], [.5, -.9, 1.5, 1.4], [1.4, -.7, 2.5, 2.3]], 12, 'radome');
      g.loft([[1.4, -.7, 2.5, 2.3], [2.8, -.2, 3.6, 3.6], [4.8, .05, 4.2, 4.3], [7, .1, 4.3, 4.4], [18.5, .1, 4.3, 4.4], [22.5, .7, 3.8, 3.5], [26.5, 1.5, 2.3, 2.1], [29.8, 2, .8, .8]], 14, 'body');
      g.loft([[2.1, .75, 1.8, .5], [2.9, 1.3, 2.9, 1.1], [3.9, 1.68, 3, .95], [4.9, 2, 2, .4]], 8, 'glass'); g.loft([[3.85, 1.74, 3.05, .95], [4.9, 2.02, 2.6, .5], [7, 2.2, 1.2, .1]], 8, 'body');
      g.mirror(m => {
        m.surf([[.9, 2.35, 10, 5, .75], [9.6, 2.45, 10.1, 4.6, .55], [20.2, 2.6, 11.2, 2.5, .25]], 'wing', { sub: 3 });
        for (const [x, y, z] of [[4.95, 1.75, 7.2], [10.1, 1.8, 7.5]]) m.loft([[z, y, .85, .85, 2, x], [z + .7, y - .1, 1.15, 1.5, 2, x], [z + 3.6, y, 1.15, 1.4, 2, x], [z + 6, y + .2, .7, .8, 2, x]], 9, 'body', { front: 'dark', back: 'dark' });
        m.loft([[8.2, 1.15, .3, .3, 2, 7.5], [9.6, 1.1, 1.1, 1.1, 2, 7.5], [14, 1.1, 1.1, 1.1, 2, 7.5], [16, 1.15, .2, .2, 2, 7.5]], 8, 'tank');
        m.loft([[10.6, -1.35, .3, .4, 2, 2.1], [12, -1.35, 1.2, 1.7, 3, 2.1], [17, -1.35, 1.2, 1.7, 3, 2.1], [18.8, -1.3, .2, .4, 2, 2.1]], 8, 'body');
        m.surf([[.4, 2.25, 24.4, 4.8, .45], [8, 2.35, 25.9, 2.5, .2]], 'tail', { sub: 2 });
      });
      g.surf([[0, 1.9, 20.6, 8.4, .6], [0, 4.6, 24.2, 5.4, .5], [0, 9.6, 26, 3.1, .25]], 'fin', { t: [1, 0, 0], sub: 2 });
      /* out of the left side: two Vulcans ahead of the wing, then the Bofors and the howitzer behind the wheels */
      for (const z of [6.4, 7.5]) { g.box(-2.05, -.55, z, .5, .8, .9, 'dark'); g.beam([-2, -.55, z], [-3.5, -1, z], .2, 'steel'); }
      g.box(-2.05, -.7, 17.4, .5, 1.2, 1.3, 'dark'); g.beam([-2, -.7, 17.4], [-4.3, -1.35, 17.4], .16, 'steel'); g.box(-2, -.75, 19.4, .6, 1.4, 1.5, 'dark'); g.beam([-2, -.75, 19.4], [-4.4, -1.4, 19.4], .3, 'steel');
      g.loft([[2.4, -2, .3, .3, 2, -.9], [2.7, -2.1, .75, .75, 2, -.9], [3.2, -2, .3, .3, 2, -.9]], 8, 'dark');
      mark(g, 'us', -15, 2.72, 12.9, .9); mark(g, 'us', 15, 2.36, 12.9, .9, [0, -1, 0]); sides(g, 'us', 2.08, .56, 21.7, .62);
    },
    a10(g) {                                              // straight wing, two engines on the shoulders, twin fins, the gun under the nose
      g.paint = grey(0x737c80, 0x5d666b, 0x8d969a); const B = [[1.5, .02, 1.12, 1.3, 2.2], [2.8, .06, 1.28, 1.6, 2.5], [5, .08, 1.34, 1.66, 2.7], [8, .1, 1.34, 1.6, 2.7], [10.6, .16, 1.2, 1.4, 2.5], [13.2, .28, .86, .98, 2.3], [15.9, .42, .36, .42]];
      g.loft([[0, -.14, .3, .34], [.35, -.11, .66, .76], [1.5, .02, 1.12, 1.3, 2.2]], 12, 'body'); g.loft(B, 12, 'body');
      g.beam([-.1, -.5, -.6], [-.1, -.5, 1], .3, 'dark'); g.beam([-.1, -.5, -.68], [-.1, -.5, -.55], .36, 'steel');
      g.loft([[1.75, .62, .4, .16], [2.3, .9, .82, .66], [3.2, 1.1, .94, .92], [4.2, 1.04, .88, .8], [5.2, .84, .5, .3]], 10, 'glass'); for (const [z, y, w, h] of [[2.32, .91, .86, .7], [4.1, 1.05, .91, .84]]) g.loft([[z, y, w, h], [z + .1, y, w, h]], 10, 'frame'); g.loft([[4.6, .84, .66, .5], [6.4, .82, .56, .4], [9, .74, .3, .2]], 8, 'body');
      g.mirror(m => {
        m.surf([[.55, -.42, 6.1, 3.1, .46], [3.7, -.42, 6.1, 3.05, .42], [8.45, .22, 7.05, 2, .2]], 'wing', { sub: 2 }); m.surf([[8.45, .22, 7.05, 2, .2], [8.75, -.08, 7.5, 1.45, .08]], 'wing');
        m.loft([[5.3, -.62, .16, .16, 2, 2.55], [5.8, -.66, .52, .56, 2, 2.55], [8.4, -.62, .52, .56, 2, 2.55], [9.8, -.5, .14, .14, 2, 2.55]], 8, 'body');
        m.loft([[9.2, 1.18, 1.26, 1.26, 2, 1.45], [9.6, 1.18, 1.5, 1.5, 2, 1.45], [11.2, 1.18, 1.48, 1.48, 2, 1.45], [12.5, 1.17, 1.16, 1.16, 2, 1.45]], 12, 'body', { front: 'dark' }); m.loft([[12.5, 1.17, 1.1, 1.1, 2, 1.45], [13.3, 1.16, .82, .82, 2, 1.45]], 12, 'noz', { back: 'dark' }); m.surf([[.35, .7, 9.9, 2.6, .34], [1, .98, 10, 2.3, .3]], 'body');
        m.surf([[.2, .36, 13.6, 2.05, .22], [2.85, .36, 13.8, 1.85, .18]], 'tail', { sub: 2 }); m.surf([[2.85, -.42, 14.3, 1.35, .12], [2.88, .36, 13.7, 2.2, .18], [2.9, 2.3, 14.5, 1.3, .1]], 'fin', { t: [1, 0, 0] });
        for (const [x, y] of [[1.55, -.44], [4.5, -.31], [5.9, -.12]]) m.surf([[x, y, 6.7, 1.7, .12], [x, y - .46, 6.9, 1.35, .1]], 'wing', { t: [1, 0, 0] });
      });
      mark(g, 'us', -6.2, .2, 8.1, .42); mark(g, 'us', 7.2, -.1, 7.95, .42, [0, -1, 0]); sides(g, 'us', .66, .15, 9.6, .3);
    },
    su25(g) {                                             // blunt armoured nose, engines along the flanks, pods on the wing tips
      g.paint = dune;
      g.loft([[0, -.26, .3, .3], [.3, -.22, .56, .6], [1.6, -.02, 1.08, 1.24, 2.2]], 12, 'body'); g.loft([[1.6, -.02, 1.08, 1.24, 2.2], [3, .08, 1.26, 1.6, 2.4], [4.8, .12, 1.3, 1.74, 2.6], [7.6, .1, 1.3, 1.56, 2.8], [10.6, .14, 1.16, 1.32, 2.6], [13.4, .3, .76, .9], [15.4, .42, .3, .4]], 12, 'body');
      g.loft([[2.4, .64, .36, .14], [2.9, .9, .76, .58], [3.6, 1.07, .84, .8], [4.35, 1.03, .78, .68], [4.7, .98, .7, .58]], 10, 'glass'); for (const [z, y, w, h] of [[2.92, .91, .8, .62], [4.2, 1.04, .82, .74]]) g.loft([[z, y, w, h], [z + .1, y, w, h]], 10, 'frame'); g.loft([[4.6, .94, .72, .62], [7, .84, .62, .5, 2.4], [10.8, .66, .4, .34]], 8, 'body');
      g.beam([.22, -.1, -1.3], [.22, -.12, .5], .06, 'steel'); g.beam([-.22, -.1, -.8], [-.22, -.12, .5], .06, 'steel'); for (const x of [-.42, -.28]) g.beam([x, -.5, .85], [x, -.6, 2.6], .1, 'dark');
      g.mirror(m => {
        m.loft([[4.7, .02, .66, 1, 3, .94], [5.4, 0, .84, 1.1, 2.8, .96], [8.8, -.04, .88, 1.04, 2.4, .97], [11.2, 0, .74, .8, 2, .9]], 10, 'body', { front: 'dark' }); m.loft([[11.2, 0, .7, .76, 2, .9], [12.2, 0, .56, .58, 2, .88]], 10, 'noz', { back: 'dark' });
        m.surf([[.95, .44, 5.9, 3.2, .38], [4, .34, 6.8, 2.35, .27], [6.95, .22, 7.7, 1.4, .15]], 'wing', { sub: 2 }); m.loft([[7.1, .2, .14, .14, 2, 7.05], [7.6, .2, .32, .36, 2, 7.05], [9.6, .2, .32, .36, 2, 7.05], [10.2, .2, .1, .1, 2, 7.05]], 8, 'body');
        m.surf([[.25, .55, 12.8, 2, .17], [2.35, .66, 13.8, 1.05, .08]], 'tail', { sub: 2 });
        for (const [x, y] of [[2.2, .3], [3.5, .26], [4.8, .22]]) m.surf([[x, y, 6.7, 1.7, .1], [x, y - .5, 6.9, 1.35, .1]], 'wing', { t: [1, 0, 0] });
      });
      g.surf([[0, .66, 11, 3.7, .26], [0, 1.9, 12.4, 2.4, .19], [0, 3.1, 13.9, 1.3, .1]], 'fin', { t: [1, 0, 0] });
      for (const e of [-1, 1]) { mark(g, 'vp', e * 5.8, .35, 8.25, .4); mark(g, 'vp', e * 5.8, .15, 8.25, .4, [0, -1, 0]); } sides(g, 'vp', .1, 1.62, 13.35, .36);
    },
    mig21(g) {
      g.paint = metal(0xc3c9cc);
      g.loft([[-.55, 0, .06, .06], [.15, 0, .42, .42], [.75, 0, .6, .6]], 10, 'radome');
      g.loft([[0, 0, .95, .95], [.35, 0, 1.06, 1.06], [2, .02, 1.22, 1.24], [4.2, .04, 1.28, 1.36], [7, .04, 1.32, 1.36], [9.6, .02, 1.26, 1.3], [11.6, 0, 1.1, 1.12], [12.2, 0, 1.02, 1.04]], 12, 'body', { front: 'dark' });
      g.loft([[12.2, 0, .98, 1], [13, 0, .82, .82]], 12, 'noz', { back: 'dark' });
      g.beam([0, .52, -2.4], [0, .5, .4], .07, 'steel');
      g.loft([[2.2, .6, .3, .1], [2.8, .78, .62, .48], [3.5, .86, .7, .62], [4.3, .82, .64, .56], [4.7, .8, .6, .5]], 8, 'glass');
      g.loft([[4.6, .78, .62, .56], [6, .74, .56, .5], [8.6, .7, .42, .4], [10.8, .62, .22, .2]], 8, 'body');
      g.mirror(m => {
        m.surf([[.55, -.02, 4.75, 5.05, .24], [2, -.04, 7, 2.85, .16], [3.58, -.06, 9.4, .55, .07]], 'wing', { sub: 2 });
        m.surf([[.48, .02, 9.9, 2.1, .14], [1.88, .02, 12, .8, .06]], 'tail');
      });
      g.surf([[0, .55, 7.5, 4.6, .24], [0, 1.6, 9.5, 3, .16], [0, 2.5, 11.1, 1.7, .08]], 'fin', { t: [1, 0, 0] });
      g.surf([[0, 2.44, 11, 1.8, .1], [0, 2.72, 11.45, 1.45, .06]], 'radome', { t: [1, 0, 0] });
      g.surf([[0, -.5, 8.6, 3, .1], [0, -1.05, 9.7, 1.9, .06]], 'fin', { t: [1, 0, 0] });
      mark(g, 'vp', -2.2, .1, 8.5, .36); mark(g, 'vp', 2.2, .1, 8.5, .36); mark(g, 'vp', -2.2, -.16, 8.5, .36, [0, -1, 0]); mark(g, 'vp', 2.2, -.16, 8.5, .36, [0, -1, 0]); for (const e of [-1, 1]) mark(g, 'vp', e * .5, .45, 8.35, .3, [e * .766, .643, 0], [-e * .643, .766, 0]);
    },
    mig17(g) {
      g.paint = mottle;
      g.loft([[0, 0, .98, 1.06, 2.2], [.3, 0, 1.12, 1.2, 2.2], [1.8, .02, 1.42, 1.5, 2.2], [4, .03, 1.54, 1.6, 2.2], [6.6, .02, 1.48, 1.52], [9, 0, 1.18, 1.22], [10.6, -.02, .88, .9]], 12, 'body', { front: 'dark' });
      g.box(0, 0, .16, .1, 1, .3, 'steel'); g.loft([[10.6, -.02, .84, .86], [11.2, -.02, .7, .72]], 12, 'noz', { back: 'dark' });
      g.loft([[2, .6, .3, .1], [2.55, .86, .68, .54], [3.3, 1, .78, .74], [4.2, .94, .66, .56], [5, .82, .44, .24]], 8, 'glass'); for (const [z, y, w, h] of [[2.72, .9, .73, .62], [4.02, .96, .72, .62]]) g.loft([[z, y, w, h], [z + .1, y, w, h]], 8, 'frame');
      g.loft([[4.7, .8, .5, .32], [6.4, .74, .36, .3], [7.8, .7, .2, .18]], 6, 'body');
      g.mirror(m => {
        m.surf([[.62, -.06, 3.5, 3.35, .32], [2.5, -.14, 5.2, 2.7, .24], [4.8, -.24, 7.5, 1.5, .1]], 'wing', { sub: 3 });
        for (const [x, z, y] of [[1.75, 4.6, -.1], [2.9, 5.7, -.15], [4, 6.8, -.2]]) m.surf([[x, y, z, 1.5, .05], [x, y + .26, z + .1, 1.25, .03]], 'steel', { t: [1, 0, 0] });
        m.surf([[.08, 1.72, 8.9, 1.55, .15], [1.75, 1.86, 10.45, .72, .06]], 'tail', { sub: 2 });
      });
      g.surf([[0, .6, 7.3, 3.5, .26], [0, 1.72, 8.7, 2.35, .18], [0, 2.95, 10.15, 1.2, .09]], 'fin', { t: [1, 0, 0] }); g.surf([[0, -.55, 8.7, 1.7, .1], [0, -.95, 9.4, 1, .05]], 'fin', { t: [1, 0, 0] });
      g.beam([.36, -.6, 1.9], [.36, -.66, -.15], .13, 'dark'); for (const x of [-.4, -.2]) g.beam([x, -.62, 1.7], [x, -.67, .3], .09, 'dark'); g.beam([-4.1, -.2, 6.9], [-4.1, -.2, 5.4], .05, 'steel');
      for (const e of [-1, 1]) { mark(g, 'vp', e * 3.45, -.05, 7.42, .42); mark(g, 'vp', e * 3.45, -.3, 7.42, .42, [0, -1, 0]); } sides(g, 'vp', .7, .08, 7.9, .34);
    },
    mig19(g) {      // two engines side by side, a nose intake, sharply swept wings with one tall fence each, the tail planes low on the fuselage
      g.paint = metal(0xc3c9cc);
      g.loft([[0, 0, .86, .9], [.4, 0, 1, 1.06], [1.8, .02, 1.32, 1.4, 2.2], [3.8, .03, 1.48, 1.55, 2.2], [6.4, .02, 1.56, 1.5, 2.4], [8.6, 0, 1.52, 1.3, 2.6], [10.4, 0, 1.44, 1.02, 2.6], [11.6, 0, 1.34, .8, 2.8]], 12, 'body', { front: 'dark' });
      g.box(0, 0, .16, .07, .86, .3, 'steel'); g.beam([0, -.46, -1.7], [0, -.5, .6], .06, 'steel'); for (const e of [-1, 1]) g.loft([[11.6, 0, .66, .74, 2, e * .34], [12.4, 0, .54, .58, 2, e * .34]], 10, 'noz', { back: 'dark' });
      g.loft([[1.75, .6, .3, .1], [2.3, .85, .66, .54], [3.05, .99, .76, .74], [3.9, .93, .66, .56], [4.65, .8, .44, .24]], 8, 'glass'); for (const [z, y, w, h] of [[2.45, .89, .7, .6], [3.78, .95, .71, .62]]) g.loft([[z, y, w, h], [z + .1, y, w, h]], 8, 'frame');
      g.loft([[4.4, .76, .46, .32], [6.2, .73, .34, .3], [7.9, .7, .2, .18]], 6, 'body');
      g.mirror(m => {
        m.surf([[.66, -.1, 3.9, 3.7, .3], [2.5, -.18, 6.45, 2.5, .2], [4.5, -.3, 9.25, 1.2, .09]], 'wing', { sub: 3 });
        m.surf([[2.25, -.17, 6.15, 2.5, .05], [2.25, .16, 6.3, 2.3, .03]], 'steel', { t: [1, 0, 0] });
        m.surf([[.66, -.1, 9.9, 1.75, .14], [2.45, -.14, 11.75, .7, .06]], 'tail', { sub: 2 });
      });
      g.surf([[0, .58, 7.7, 3.7, .26], [0, 1.75, 9.35, 2.5, .18], [0, 2.9, 11, 1.4, .09]], 'fin', { t: [1, 0, 0] }); g.surf([[0, -.5, 9.3, 2.1, .1], [0, -1, 10.25, 1.15, .05]], 'fin', { t: [1, 0, 0] });
      for (const x of [-.92, .92]) g.beam([x, -.14, 4.4], [x, -.15, 3.15], .12, 'dark'); g.beam([.46, -.5, 2.3], [.5, -.54, .45], .11, 'dark');      // the three NR-30: in the wing roots and under the nose
      for (const e of [-1, 1]) { mark(g, 'vp', e * 3.35, -.1, 8.5, .4); mark(g, 'vp', e * 3.35, -.36, 8.5, .4, [0, -1, 0]); } sides(g, 'vp', .74, .08, 8.85, .36);
    },
    f16(g) {
      g.paint = grey(0x8b949a, 0x6f7a82, 0xa9b1b5); const B = [[2, -.02, .85, .8], [3.6, .05, 1.05, 1.05], [5.2, .05, 1.2, 1.25, 2.4], [8, 0, 1.5, 1.22, 2.6], [11, 0, 1.4, 1.2, 2.4], [13.5, 0, 1.18, 1.16]];
      g.beam([0, -.1, -.7], [0, -.1, .2], .06, 'steel'); g.loft([[0, -.1, .06, .06], [1, -.08, .52, .48], B[0]], 10, 'radome'); g.loft(B, 12, 'body'); g.loft([[13.5, 0, 1.14, 1.12], [15, 0, .84, .84]], 12, 'noz', { back: 'dark' });
      g.loft([[4.5, -.86, 1.2, .62, 3], [5.6, -.88, 1.22, .72, 3], [9.4, -.6, 1.16, .74, 2.6], [12.4, -.28, .8, .5]], 10, 'body', { front: 'dark' });
      g.loft([[2.5, .36, .3, .1], [3.3, .62, .74, .58], [4.4, .84, .86, .86], [5.4, .78, .78, .7], [6.4, .62, .46, .3]], 9, 'glass'); g.loft([[5.35, .78, .81, .73], [5.46, .77, .8, .71]], 9, 'frame'); g.loft([[5.5, .56, .66, .56], [8, .56, .58, .44], [11.4, .48, .42, .3]], 8, 'body');
      g.mirror(m => {
        m.surf([[.42, .1, 4, 5, .08], [1.05, .06, 6.5, 2.8, .12]], 'wing'); m.surf([[.7, 0, 6.9, 4.7, .22], [4.7, 0, 9.5, 1.2, .08]], 'wing', { sub: 2 }); m.loft([[8.7, 0, .05, .05, 2, 4.82], [8.9, 0, .12, .12, 2, 4.82], [11, 0, .12, .12, 2, 4.82]], 6, 'steel');
        m.surf([[.55, -.05, 11.7, 2.4, .14], [2.75, -.22, 13.5, .95, .06]], 'tail'); m.surf([[.5, -.5, 10.6, 1.5, .06], [.8, -1.05, 11.1, .9, .04]], 'fin', { t: [.88, .47, 0] }); m.beam([2.7, -.1, 8.7], [2.7, -.4, 8.7], .1, 'steel');
      });
      g.surf([[0, .45, 9.6, 4.3, .22], [0, 1.2, 11.1, 2.7, .16], [0, 3.3, 13.3, 1.25, .08]], 'fin', { t: [1, 0, 0] }); mark(g, 'us', -2.9, .16, 9.8, .42); mark(g, 'us', 2.9, -.16, 9.8, .42, [0, -1, 0]); sides(g, 'us', .6, -.78, 6.95, .26);
    },
    f15(g) {
      g.paint = grey(0x8d979d, 0x77838b, 0xa7b0b4, { radome: 0x5f696f }); const B = [[2.2, -.05, 1, 1.05], [4, .05, 1.25, 1.4, 2.4], [6, .12, 1.4, 1.5, 2.6], [9, .16, 1.6, 1.4, 3], [13, .1, 1.8, 1.05, 3.4], [16.8, .02, 1.5, .6, 3]];
      g.loft([[0, -.22, .07, .07], [1, -.15, .58, .6], B[0]], 10, 'radome'); g.loft(B, 12, 'body'); g.loft([[3.5, .68, .4, .14], [4.4, .96, .9, .76], [5.5, 1.1, 1, 1], [6.7, 1.02, .92, .8], [7.8, .86, .6, .36]], 9, 'glass'); g.loft([[6.5, 1.03, .96, .86], [6.62, 1.02, .95, .84]], 9, 'frame'); g.loft([[7, .84, .9, .6], [10, .72, .9, .4], [13, .55, .7, .3]], 8, 'body');
      g.mirror(m => {
        m.loft([[5.5, .12, .74, 1.2, 6, 1.12], [6.6, .02, .86, 1.36, 5, 1.16], [9.5, -.05, 1.02, 1.3, 4, 1.14], [14, -.06, 1.16, 1.16, 2.6, .98], [16.7, -.05, 1.12, 1.12, 2, .85]], 10, 'body', { front: 'dark' }); m.loft([[16.7, -.05, 1.08, 1.08, 2, .85], [18.4, -.05, .84, .84, 2, .85]], 10, 'noz', { back: 'dark' });
        m.surf([[1.4, .45, 7.9, 6.4, .32], [4.1, .38, 10.6, 3.9, .2], [6.5, .3, 13, 1.75, .08]], 'wing', { sub: 2 }); m.beam([1.85, 0, 13], [1.85, 0, 17.8], .32, 'body', .5); m.surf([[1.95, 0, 15.5, 3.1, .14], [4.3, 0, 17.9, 1.35, .06]], 'tail', { sub: 2 });
        m.surf([[1.9, .15, 13.7, 3.6, .16], [1.95, 3.35, 16.6, 1.35, .08]], 'fin', { t: [1, 0, 0] }); m.beam([1.95, 3.4, 16.4], [1.95, 3.4, 18], .12, 'steel');
      });
      mark(g, 'us', -4, .56, 12.2, .55); mark(g, 'us', 4, .18, 12.2, .55, [0, -1, 0]); sides(g, 'us', 1.58, 0, 7.25, .32);
    },
    f18(g) {
      g.paint = grey(0x98a2a7, 0x7d888e, 0xb4bcbf, { radome: 0x8d979c }); const B = [[2, -.05, .9, .92], [3.8, .06, 1.12, 1.3, 2.3], [6, .1, 1.3, 1.42, 2.6], [9, .05, 1.7, 1.3, 3], [12.5, .02, 1.7, 1.12, 3], [15.2, 0, 1.4, .8, 2.6]];
      g.loft([[0, -.2, .06, .06], [1, -.14, .52, .52], B[0]], 10, 'radome'); g.loft(B, 12, 'body'); g.loft([[3, .58, .36, .12], [3.8, .82, .8, .66], [4.9, .98, .9, .9], [6, .92, .82, .72], [7, .78, .56, .36]], 9, 'glass'); g.loft([[4.1, .88, .85, .76], [4.2, .89, .86, .78]], 9, 'frame'); g.loft([[6.3, .74, .84, .6], [9.5, .62, .7, .4], [12.5, .5, .4, .2]], 8, 'body');
      g.mirror(m => {
        m.surf([[.5, .4, 3.6, 6.6, .1], [1.05, .37, 5.4, 4.8, .12], [1.5, .32, 7.6, 3.4, .14]], 'wing'); m.loft([[7.2, -.2, .66, .8, 2.6, 1.02], [8, -.22, .74, .92, 2.6, 1.02], [11, -.15, .84, .94, 2.4, .86], [15.3, -.05, .92, .92, 2, .56]], 9, 'body', { front: 'dark' }); m.loft([[15.3, -.05, .9, .9, 2, .56], [16.8, -.05, .68, .68, 2, .56]], 10, 'noz', { back: 'dark' });
        m.surf([[1.2, .28, 8.1, 4.4, .24], [5.7, .12, 10.4, 1.95, .1]], 'wing', { sub: 2 }); m.loft([[9.8, .1, .05, .05, 2, 5.85], [10, .1, .13, .13, 2, 5.85], [12.4, .1, .13, .13, 2, 5.85]], 6, 'steel'); for (const x of [2.3, 3.6]) m.surf([[x, .15, 9.2, 2, .1], [x, -.25, 9.4, 1.6, .08]], 'wing', { t: [1, 0, 0] });
        m.surf([[.95, -.05, 13.4, 2.6, .14], [3.35, -.12, 15.4, 1.1, .06]], 'tail', { sub: 2 }); m.surf([[.95, .5, 10.4, 3.2, .16], [1.85, 3.1, 12.9, 1.4, .08]], 'fin', { t: [.945, -.327, 0] });
      });
      mark(g, 'us', -3.7, .34, 11, .46); mark(g, 'us', 4.7, .06, 11.2, .4, [0, -1, 0]); sides(g, 'us', .6, -.12, 4.55, .25);
    },
    f35(g) {
      g.paint = grey(0x737c82, 0x6a7379, 0x7d868b, { radome: 0x646d73, gold: 1 }); const B = [[2.5, 0, 1.55, 1.2, 1.7], [4.4, .06, 2.1, 1.6, 1.9], [6.4, .05, 2.75, 1.75, 2.2], [10, .05, 2.8, 1.6, 2.4], [12.6, .02, 1.9, 1.36, 2.2], [14, 0, 1.34, 1.28]];
      g.loft([[0, -.14, .06, .05, 1.6], [1.1, -.08, .86, .62, 1.6], B[0]], 12, 'radome'); g.loft(B, 12, 'body'); g.loft([[14, 0, 1.3, 1.24], [15.5, 0, .96, .96]], 12, 'noz', { back: 'dark' }); g.loft([[2.5, .5, .4, .14], [3.3, .74, .9, .66], [4.2, .9, .98, .84], [5.2, .88, .9, .66], [6, .8, .7, .4]], 9, 'glass'); g.loft([[5.3, .7, 1.2, .76], [8, .66, 1.3, .7], [11.5, .45, .8, .5]], 9, 'body'); g.loft([[2.2, -.52, .2, .12, 1.6], [2.6, -.62, .36, .3, 1.6], [3.1, -.62, .3, .2, 1.6]], 6, 'glass');
      g.mirror(m => {
        m.loft([[4.9, .08, .6, 1.05, 3, 1.2], [6.2, .06, .7, 1.15, 3, 1.22], [9, .04, .5, 1, 3, 1.2]], 8, 'body', { front: 'dark' }); m.surf([[.9, .16, 4.6, 7, .1], [1.5, .12, 5.8, 5.8, .16]], 'wing'); m.surf([[1.3, .05, 6.2, 5.8, .3], [5.35, 0, 9.9, 1.6, .08]], 'wing', { sub: 2 });
        m.surf([[1, 0, 12.4, 3, .15], [3.45, -.02, 14.2, 1.3, .06]], 'tail', { sub: 2 }); m.surf([[1.1, .45, 10.8, 3.2, .16], [2.05, 2.75, 13, 1.45, .08]], 'fin', { t: [.925, -.38, 0] });
      });
      mark(g, 'us', -3.4, .16, 10, .42); mark(g, 'us', 3.4, -.13, 10, .42, [0, -1, 0]);
    },
    f22(g) {
      g.paint = grey(0x7d868b, 0x656f75, 0x8b9498, { radome: 0x6b757b, gold: 1 }); const B = [[2.8, -.02, 1.5, 1.05, 1.6], [4.8, .05, 1.9, 1.5, 1.8], [7, .06, 2.7, 1.6, 2.4], [11, .05, 3.2, 1.5, 3], [14.6, .05, 2.9, 1.2, 3.4], [16.4, .05, 2.5, .9, 4]];
      g.loft([[0, -.14, .06, .05, 1.6], [1.3, -.1, .8, .52, 1.5], B[0]], 12, 'radome'); g.loft(B, 12, 'body'); g.loft([[3, .42, .36, .12], [3.9, .7, .84, .62], [5, .9, .98, .86], [6.1, .86, .9, .72], [7.2, .72, .6, .4]], 9, 'glass'); g.loft([[6.4, .6, 1, .7], [9, .62, 1.1, .56], [13, .5, .8, .4]], 9, 'body');
      g.mirror(m => {
        m.loft([[5.4, 0, .74, 1, 5, 1.24], [6.8, 0, .86, 1.12, 4, 1.26], [10, 0, .7, 1.1, 3, 1.36]], 8, 'body', { front: 'dark' }); m.box(.62, .05, 17, 1, .62, 1.6, 'noz'); m.box(.62, .05, 17.82, .8, .4, .06, 'dark');
        m.surf([[1, .2, 5, 9, .1], [1.7, .16, 7, 7.4, .2]], 'wing'); m.surf([[1.5, .12, 7.1, 7.6, .34], [4.4, .08, 10.5, 4.6, .2], [6.8, .04, 13.4, 1.6, .08]], 'wing', { sub: 2 }); m.surf([[1.5, .05, 14.6, 3.6, .16], [4.3, .02, 17, 1.6, .06]], 'tail', { sub: 2 }); m.surf([[1.5, .5, 11.8, 4.7, .2], [2.65, 3.2, 14.8, 2.1, .08]], 'fin', { t: [.92, -.39, 0] });
      });
      mark(g, 'us', -4.2, .22, 12.4, .5); mark(g, 'us', 4.2, -.08, 12.4, .5, [0, -1, 0]);
    },
    f117(g) {                                             // flat plates only: every line is an edge
      g.paint = black(0x26282c); const N = [0, -.15, 0], E1 = [1.55, -.12, 3.74], L2 = [3.3, -.1, 7.95], TL = [6.6, -.08, 15.9], TT = [6.6, -.08, 17], W1 = [2.3, -.06, 13.4], C0 = [0, .5, 2.7], C1 = [.66, .46, 3.8], A0 = [0, 1.42, 4.7], Cs = [.8, .72, 5.6], R1 = [0, 1.78, 6.4], S1 = [1.75, .62, 7.2], S2 = [2.1, .95, 9], R2 = [0, 1.42, 10.4], S3 = [2.1, .42, 13.4], TE = [0, .2, 17.3], K0 = [0, -.55, 5], K1 = [0, -.55, 12.5], TB = [0, .05, 17.3], In = [0, 0, 9];
      const wb = [4, 0, 12.6]; g.mirror(m => {
        for (const [a, b, c, k] of [[N, E1, C0], [C0, E1, C1], [C0, C1, A0, 'glass'], [C1, Cs, A0, 'glass'], [E1, S1, C1], [C1, S1, Cs], [A0, Cs, R1], [Cs, S1, R1], [E1, L2, S1], [S1, L2, S2], [S1, S2, R1, 'dark'], [R1, S2, R2], [S2, S3, R2], [R2, S3, TE], [S2, L2, W1], [S2, W1, S3], [S3, W1, TE, 'noz']]) m.tri(a, b, c, k || 'body', In);
        m.quad(L2, TL, TT, W1, 'wing', [4.4, -5, 13]); for (const [a, b, c] of [[N, E1, K0], [E1, L2, K0], [K0, L2, K1], [L2, W1, K1], [W1, TB, K1]]) m.tri(a, b, c, 'body', [0, 3, 9]); m.quad([3.3, -.13, 7.95], [6.6, -.1, 15.9], [6.6, -.1, 17], [2.3, -.1, 13.4], 'wing', [4.4, 5, 13]);
        { const fl = (x, t, y) => { const p = [x, y, 13.35 + (x - 2.3) * .837 - t]; if (!t) p.d = [0, -1, 0, 7]; return p; }, plate = (y, r) => m.quad(fl(2.75, 1, y), fl(4.7, 1, y), fl(4.7, 0, y), fl(2.75, 0, y), 'wing', [3.7, r, 14]); plate(-.125, 5); plate(-.12, -5); }      // flaps: plates lying under the back edge, which swing down
        m.surf([[.2, .3, 15, 2.9, .14], [2.45, 2.7, 18.1, 2, .06]], 'fin', { t: [.73, -.68, 0] }); m.beam([.66, .47, 3.8], [0, 1.43, 4.7], .05, 'frame');
      });
    },
    b2(g) {
      g.paint = black(0x3a4046, .1); g.loft([[-.1, 0, .3, .12, 2], [1, .02, 3, .8, 2.4], [3.5, .05, 3, 1.9, 2.8], [7.5, -.1, 3, 2.6, 3], [14, -.1, 3, 2.6, 3], [17.8, .08, 1.4, .3, 2.4]], 12, 'body', { bay: [7.5, 14] });
      g.loft([[1.8, .5, 1.4, .4], [3.4, .95, 3, 1.3, 2.4], [6, 1.15, 3.7, 1.7, 2.5], [10, 1, 3.6, 1.5, 2.5], [14.5, .55, 2.4, .7], [17, .2, .8, .15]], 12, 'body'); g.mirror(m => { m.quad([.06, 1.36, 3.02], [.78, 1.3, 3.06], [.74, 1.72, 4.1], [.06, 1.82, 4.05], 'glass', [0, 0, 6]); m.quad([.86, 1.28, 3.12], [1.42, 1.06, 3.7], [1.46, 1.42, 4.6], [.84, 1.7, 4.2], 'glass', [0, 0, 6]);
        m.surf([[1.45, .08, .92, 16, 1.9], [4.8, .1, 3.1, 11.7, 1.7], [9.2, .1, 6, 11.6, 1.1], [13.5, .1, 8.8, 6.1, .7], [24.6, .1, 16, 5, .3], [26.2, .1, 17, 1, .06]], 'wing', { sub: 2 }); m.loft([[5.2, .75, 2.7, .7, 3, 4.5], [7, .95, 3, 1.1, 3, 4.5], [11, .75, 2.7, .8, 3, 4.5], [13.8, .4, 2, .16, 3, 4.5]], 10, 'body', { front: 'dark' }); m.box(4.5, .62, 13.2, 1.9, .06, 1.5, 'noz'); });
      mark(g, 'us', -17, .4, 13.6, .9);
    },
    sr71(g) {                                             // a long blade with a sharp edge all round, two great engines, black against the heat
      g.paint = black(0x24262b, .22); g.beam([0, .02, -1.5], [0, 0, .3], .07, 'steel'); g.loft([[0, 0, .07, .06, 1.5], [1.6, 0, .95, .42, 1.4], [4, .02, 1.9, .95, 1.4], [8, .05, 2.6, 1.5, 1.5], [13, .05, 3, 1.75, 1.6], [18, 0, 2.7, 1.7, 1.8], [24, 0, 2, 1.45, 2], [30, .08, .9, .7, 2], [32.7, .14, .08, .08, 2]], 14, 'body');
      g.loft([[5, .4, .3, .1], [5.8, .68, .76, .5], [6.9, .82, .88, .6], [8.3, .8, .78, .54], [9.4, .74, .5, .28]], 8, 'glass'); g.loft([[6.4, .76, .86, .6], [6.52, .78, .87, .61]], 8, 'frame'); g.loft([[9, .72, .66, .38], [10.5, .75, .6, .34], [16, .72, .3, .2]], 8, 'body');
      g.mirror(m => {
        m.surf([[1, 0, 9.5, 18.5, .12], [1.35, 0, 14.4, 14, .3], [4.2, 0, 19.2, 9.6, .28]], 'wing', { sub: 2 }); m.surf([[6, 0, 21.4, 7.2, .22], [8.45, -.02, 25.6, 3.1, .06]], 'wing');
        m.loft([[15.6, 0, .05, .05, 2, 5.2], [17.6, 0, 1, 1, 2, 5.2]], 10, 'steel'); m.loft([[17.3, 0, 1.45, 1.45, 2, 5.2], [18.6, 0, 1.7, 1.7, 2, 5.2], [22, 0, 1.85, 1.85, 2, 5.2], [27, 0, 1.7, 1.7, 2, 5.2]], 12, 'body', { front: 'dark' }); m.loft([[27, 0, 1.62, 1.62, 2, 5.2], [29.2, 0, 1.36, 1.36, 2, 5.2]], 12, 'noz', { back: 'dark' });
        m.surf([[5.2, .7, 22.6, 5.6, .2], [4.65, 3.4, 25.8, 2.6, .08]], 'fin', { t: [.98, .2, 0] });
      });
      mark(g, 'us', -7.2, .1, 26.9, .42);
    },
    mig29k(g) {
      g.paint = dune; const B = [[2, -.12, .9, .92], [3.8, 0, 1.12, 1.3, 2.3], [6, .12, 1.3, 1.36, 2.6], [9, .2, 1.7, 1, 3], [13, .14, 1.9, .7, 3.4], [16, .05, 1.3, .36, 3]];
      g.beam([0, -.26, -.9], [0, -.26, .1], .06, 'steel'); g.loft([[0, -.26, .06, .06], [1, -.2, .54, .54], B[0]], 10, 'radome'); g.loft(B, 12, 'body'); g.loft([[2.9, .5, .36, .12], [3.7, .78, .8, .66], [4.8, .95, .9, .9], [5.9, .9, .82, .7], [6.9, .78, .6, .4]], 9, 'glass'); g.loft([[4, .84, .85, .74], [4.1, .85, .86, .76]], 9, 'frame'); g.loft([[6, .72, .9, .66], [9, .62, .9, .5], [13, .42, .6, .3]], 8, 'body');
      g.mirror(m => {
        m.surf([[.5, .3, 4.2, 7, .1], [1.3, .26, 6, 5.4, .16]], 'wing'); m.loft([[6.6, -.38, .86, .82, 5, 1.05], [7.6, -.42, .94, .96, 4, 1.05], [11, -.3, 1.06, 1.06, 2.6, 1], [15, -.18, 1.08, 1.08, 2, .95]], 10, 'body', { front: 'dark' }); m.loft([[15, -.18, 1.04, 1.04, 2, .95], [16.7, -.2, .82, .82, 2, .95]], 10, 'noz', { back: 'dark' });
        m.surf([[1.4, .2, 7.7, 5.2, .26], [5.95, .02, 11.6, 1.7, .08]], 'wing', { sub: 2 }); m.beam([1.75, .05, 12], [1.75, 0, 16.2], .3, 'body', .5); m.surf([[1.8, 0, 13.7, 3.1, .14], [3.9, -.02, 15.9, 1.2, .06]], 'tail', { sub: 2 }); m.surf([[1.72, .15, 11.2, 4, .18], [2.1, 3.1, 14.5, 1.6, .08]], 'fin', { t: [.99, -.12, 0] });
      });
      for (const e of [-1, 1]) mark(g, 'vp', e * 3.6, .25, 10.8, .42); sides(g, 'vp', 1.93, 1.5, 14.4, .32);
    },
    mig31(g) {
      g.paint = grey(0xa9b2b6, 0x98a2a7, 0xb4bcbf, { radome: 0xc9cdca }); const B = [[2.9, -.16, 1.22, 1.2], [4.2, -.04, 1.34, 1.5, 2.4], [6.6, .1, 1.42, 1.74, 2.8], [9.2, .16, 1.9, 1.66, 3.2], [13, .2, 2.1, 1.5, 3.4], [17.5, .18, 1.6, 1.3, 3], [20.3, .1, .7, .7, 2.4]];
      g.beam([0, -.34, -1], [0, -.34, .1], .07, 'steel'); g.loft([[0, -.34, .08, .08], [.9, -.3, .56, .56], [2, -.22, .98, .96], B[0]], 12, 'radome'); g.loft(B, 12, 'body');
      g.loft([[3.5, .5, .36, .12], [4.35, .84, .84, .68], [5.4, 1.02, .96, .88], [6.8, 1.08, .98, .88], [7.9, 1.04, .94, .8], [8.8, .96, .78, .5]], 9, 'glass'); g.loft([[4.5, .9, .9, .76], [4.62, .92, .92, .79]], 9, 'frame'); g.loft([[6.55, 1.08, 1, .9], [6.72, 1.08, 1, .9]], 9, 'frame'); g.loft([[8.1, .88, 1.02, .86], [10.5, .8, 1.06, .74], [14.5, .66, .8, .5], [18.6, .5, .4, .3]], 9, 'body');
      g.mirror(m => {
        /* the two great boxes of the intakes, raked back from the top, then the engines down to the wide nozzles */
        m.loft([[7.1, .05, .9, 1.62, 8, 1.3], [8.8, .02, 1, 1.7, 7, 1.34], [12.5, -.02, 1.24, 1.56, 4, 1.22], [16.8, -.05, 1.36, 1.42, 2.8, 1.02], [19.7, -.06, 1.34, 1.34, 2, .94]], 12, 'body', { front: 'dark' }); m.surf([[.86, .86, 6.3, 1.6, .05], [1.76, .86, 6.7, 1.3, .05]], 'body');
        m.loft([[19.7, -.06, 1.3, 1.3, 2, .94], [20.8, -.07, 1.22, 1.22, 2, .94], [21.6, -.08, 1.04, 1.04, 2, .94]], 12, 'noz', { back: 'dark' });
        m.surf([[1.3, .62, 7.6, 3.2, .1], [1.75, .6, 9, 1.9, .12]], 'wing'); m.surf([[1.5, .58, 9.6, 6.3, .34], [4.3, .46, 12.1, 3.8, .2], [6.73, .34, 14.3, 1.8, .08]], 'wing', { sub: 2 }); for (const x of [3.1, 5]) m.surf([[x, .55 - x * .025, 10.9 + (x - 3.1) * .7, 3.2, .05], [x, .9 - x * .025, 11.6 + (x - 3.1) * .7, 2.5, .03]], 'wing', { t: [1, 0, 0] });
        m.surf([[1.6, -.18, 17.1, 3.5, .18], [4.35, -.3, 20.1, 1.5, .07]], 'tail', { sub: 2 }); m.surf([[1.3, .55, 13.9, 4.9, .22], [1.72, 2.1, 15.9, 3.3, .14], [2.06, 3.5, 17.8, 2, .07]], 'fin', { t: [.98, -.2, 0] }); m.surf([[1.35, -.68, 16.6, 2.9, .1], [1.75, -1.5, 17.7, 1.5, .05]], 'fin', { t: [.9, .43, 0] });
      });
      for (const e of [-1, 1]) mark(g, 'vp', e * 4.1, .55, 13.4, .5); sides(g, 'vp', 1.72, 1.75, 16.9, .42);
    },
    su57(g) {
      g.paint = grey(0x9aa6ad, 0x5f6d78, 0xa8b3b8, { radome: 0xb9c0c2, gold: 1 }); const B = [[2.6, -.05, 1.3, 1, 1.7], [4.6, .04, 1.6, 1.4, 2], [7, .1, 2, 1.4, 2.4], [11, .1, 2.6, 1.1, 3], [15.5, .1, 1.6, .7, 2.6], [20.1, .1, .3, .25, 2]];
      g.loft([[0, -.2, .06, .05, 1.6], [1.2, -.14, .7, .5, 1.6], B[0]], 12, 'radome'); g.loft(B, 12, 'body'); g.loft([[3.2, .42, .36, .12], [4, .68, .82, .6], [5.1, .88, .94, .84], [6.2, .84, .86, .68], [7.2, .74, .6, .4]], 9, 'glass'); g.loft([[4.4, .77, .9, .74], [4.5, .78, .91, .75]], 9, 'frame'); g.loft([[6.4, .62, .96, .66], [10, .56, 1, .46], [15, .36, .5, .3]], 9, 'body');
      g.mirror(m => {
        m.surf([[.7, .16, 5, 9.5, .1], [1.9, .12, 7, 8.4, .2]], 'wing'); m.loft([[7, -.3, .95, .9, 5, 1.45], [8.2, -.34, 1.04, 1.04, 4, 1.48], [12, -.24, 1.14, 1.12, 2.8, 1.48], [16.4, -.1, 1.14, 1.14, 2, 1.45]], 10, 'body', { front: 'dark' }); m.loft([[16.4, -.1, 1.1, 1.1, 2, 1.45], [18.7, -.1, .84, .84, 2, 1.45]], 10, 'noz', { back: 'dark' });
        m.surf([[1.8, .12, 7.6, 8.8, .34], [4.6, .06, 11.4, 4.9, .2], [7.05, .02, 14.7, 1.5, .08]], 'wing', { sub: 2 }); m.surf([[2.1, .02, 15.8, 3.3, .14], [5, 0, 18.4, 1.3, .06]], 'tail', { sub: 2 }); m.surf([[2.05, .35, 14.6, 3.1, .16], [2.95, 2.5, 16.9, 1.5, .08]], 'fin', { t: [.92, -.39, 0] });
      });
      for (const e of [-1, 1]) mark(g, 'vp', e * 4.4, .2, 13, .46);
    },
    s70(g) {                                              // a thick body lost in a bent wing: no tail, the intake on the back, one nozzle
      g.paint = grey(0x6d767c, 0x565f66, 0x7b858a); g.loft([[0, -.02, .1, .05, 1.6], [1.2, .02, 1.5, .55, 1.8], [3, .06, 2.7, 1.2, 2.2], [6, .06, 3.3, 1.6, 2.4], [9.5, .04, 3, 1.4, 2.4], [12.2, .04, 1.7, .95, 2.2], [13.2, .04, 1.05, .9, 2]], 14, 'body');
      g.loft([[2.7, .72, .7, .2, 2.2], [3.5, .92, 1.35, .66, 2.4], [6, .86, 1.4, .7, 2.4], [9.5, .6, 1.1, .5, 2.2], [12, .4, .6, .2]], 10, 'body', { front: 'dark' }); g.loft([[13.1, .04, .98, .86, 2], [14, .04, .78, .7, 2]], 10, 'noz', { back: 'dark' });
      g.mirror(m => { m.surf([[.7, .03, 1.9, 10.6, .5], [2.6, .03, 4.2, 7, .46], [6.2, .02, 8.1, 3.4, .28], [10, 0, 12, 1.3, .08]], 'wing', { sub: 2 }); m.box(1.05, -.76, 6.4, .9, .04, 3.6, 'dark'); });
      for (const e of [-1, 1]) mark(g, 'vp', e * 6.3, .17, 9.4, .44);
    },
    huey(g) {                                             // round nose, two big windscreens, cabin doors slid back, the engine on the roof, skids
      g.paint = drab(0x687049, 0x596040);
      g.loft([[0, -.46, .3, .24], [.1, -.45, .8, .66, 2.1], [.35, -.41, 1.45, 1.08, 2.3], [.8, -.3, 2.05, 1.46, 2.7], [1.4, -.14, 2.42, 1.8, 3.2], [2.1, .02, 2.58, 2.12, 3.8], [3, .1, 2.6, 2.32, 4.2], [5, .1, 2.6, 2.32, 4.2], [5.7, .16, 2.3, 2.14, 3.6], [6.4, .32, 1.62, 1.72, 3], [7.1, .52, 1.02, 1.2, 2.5], [9.4, .76, .68, .8], [12.15, 1.06, .36, .46]], 16, 'body');
      g.loft([[.52, .22, 1.3, .2, 3], [.8, .4, 1.86, .74, 3.6], [1.25, .62, 2.2, 1.06, 4], [1.7, .76, 2.4, 1.06, 4.4], [2.2, .8, 2.5, .98, 4.6], [2.9, .8, 2.54, .88, 4.6]], 14, 'glass');
      for (const e of [-1, 1]) { g.beam([e * .1, .44, .62], [e * .62, .78, .98], .03, 'wiper'); }      // the wipers
      g.loft([[.02, -.5, .2, .14], [-.02, -.5, .16, .1]].reverse(), 8, 0xd9dcd6); rod(g, [.5, 1.24, 3], [.5, 1.56, 2.6], .02, 'steel', 5); rod(g, [0, -.1, .3], [0, -.05, -.25], .018, 'steel', 5);
      g.mirror(m => {
        m.loft([[.2, -.66, .3, .2, 2, .46], [.46, -.68, .78, .46, 2.3, .58], [.95, -.72, .72, .4, 2.3, .74], [1.15, -.74, .3, .2, 2, .78]], 8, 'glass');
        m.quad([1.305, .12, 1.62], [1.315, .12, 2.42], [1.31, 1, 2.42], [1.28, 1, 1.9], 'glass', [0, .4, 2.1]); m.beam([1.31, -.72, 1.5], [1.31, -.72, 2.5], .03, 0x3c4330); m.beam([1.315, .06, 1.5], [1.32, .06, 2.5], .03, 0x3c4330); m.beam([1.32, -.8, 2.55], [1.32, 1.08, 2.55], .05, 'frame', .04); m.box(1.33, -.1, 2.36, .03, .05, .16, 'steel');
        m.quad([1.318, -.86, 2.68], [1.318, -.86, 4.72], [1.305, .96, 4.72], [1.305, .96, 2.68], 'dark', [0, 0, 3.6]); m.beam([1.33, 1, 2.6], [1.33, 1, 6], .05, 'steel'); m.beam([1.33, -.9, 2.6], [1.33, -.9, 5.6], .05, 'steel');
        m.quad([1.315, -.8, 4.78], [1.27, -.66, 5.6], [1.25, .9, 5.6], [1.312, .96, 4.78], 0x59613f, [0, 0, 5]); m.quad([1.325, .1, 4.9], [1.29, .1, 5.45], [1.28, .74, 5.45], [1.322, .74, 4.9], 'glass', [0, 0, 5]);      // the cabin door slid back, with its window
        m.box(1, -.34, 3.9, .5, .07, 1.3, 0x6d6a45); rod(m, [1.35, -.72, 3.3], [1.35, -.06, 3.3], .035, 'steel', 6); m.box(1.5, -.02, 3.3, .1, .16, .5, 'dark'); rod(m, [1.52, .01, 3.1], [1.85, -.05, 2.35], .028, 'dark', 6);      // troop seat and door gun
        m.beam([.9, -.78, 3.1], [2.02, -.66, 3.1], .13, 'steel'); rod(m, [2.02, -.78, 1.78], [2.02, -.78, 3.85], .21, 'pod', 14); rod(m, [2.02, -.78, 1.75], [2.02, -.78, 1.79], .18, 'dark', 12); rod(m, [2.02, -.78, 3.85], [2.02, -.78, 4.05], .21, 'pod', 14, .12); rod(m, [1.72, -.5, 3.2], [1.72, -.5, 2.3], .11, 'dark', 8); rod(m, [1.72, -.5, 2.3], [1.72, -.5, 1.5], .065, 'steel', 8);
        m.surf([[.25, .74, 8.75, .98, .12], [1.45, .74, 8.95, .7, .07]], 'tail');
        for (const z of [2.35, 4.45]) { rod(m, [0, -1.02, z], [.8, -1.06, z], .055, 'steel', 7); rod(m, [.8, -1.06, z], [1.28, -1.8, z], .055, 'steel', 7); } rod(m, [1.3, -1.83, 1.15], [1.3, -1.83, 5.6], .05, 'steel', 8); rod(m, [1.3, -1.83, 1.15], [1.3, -1.76, .8], .05, 'steel', 8); rod(m, [1.3, -1.76, .8], [1.3, -1.52, .55], .05, 'steel', 8);
        m.quad([.668, 1.38, 3.2], [.668, 1.38, 3.95], [.655, 1.78, 3.95], [.655, 1.78, 3.3], 'dark', [0, 1.5, 3.5]);
      });
      g.loft([[2.55, 1.28, .7, .1, 2.4], [2.95, 1.46, 1.2, .5, 2.8], [3.5, 1.58, 1.34, .84, 3], [4.9, 1.6, 1.34, .9, 3], [5.7, 1.5, 1.08, .82, 2.6], [6.4, 1.36, .74, .66, 2.2]], 12, 'body'); g.loft([[6.3, 1.38, .56, .54], [7.05, 1.46, .48, .48]], 12, 'noz', { back: 'dark' }); g.loft([[3.45, 1.98, .5, .1], [3.95, 2.06, .56, .22], [4.5, 2, .4, .1]], 10, 'body');
      rod(g, [0, 1.9, 3.95], [0, 2.62, 3.95], .07, 'steel', 10); for (const e of [-1, 1]) rod(g, [e * .22, 1.98, 3.95], [e * .24, 2.5, 3.95], .022, 'steel', 5); rod(g, [0, 2.14, 3.95], [0, 2.2, 3.95], .27, 'steel', 12);
      g.surf([[0, 1.02, 10.8, 1.75, .24], [0, 2.8, 12.25, .88, .13]], 'fin', { t: [1, 0, 0] }); g.surf([[0, .84, 11.3, .9, .1], [0, .38, 11.85, .5, .06]], 'fin', { t: [1, 0, 0] }); rod(g, [0, .5, 12.1], [0, .24, 12.75], .025, 'steel', 5); g.loft([[6.9, 1.06, .2, .1], [7.4, 1.13, .24, .16], [10.6, 1.28, .18, .12], [10.9, 1.25, .1, .05]], 6, 'body'); rod(g, [0, 2.35, 12.55], [.42, 2.35, 12.3], .09, 'steel', 8);
      g.box(0, -.76, 6.1, .1, .26, .4, 'body', .8, .6); sides(g, 'us', .35, .84, 9.9, .24);
    },
    ah1(g) {                                              // narrow as a plank, two men one behind the other, shark's teeth on the nose
      g.paint = drab(0x5d6644, 0x50583b);
      const B = [[0, -.36, .16, .14, 2], [.12, -.35, .38, .36, 2.1], [.4, -.32, .64, .62, 2.3], [.9, -.25, .84, .92, 2.6], [1.9, -.14, .94, 1.2, 3], [3.4, -.04, .98, 1.46, 3.4], [5.6, 0, 1.02, 1.56, 3.4], [6.6, .04, .98, 1.46, 3.1], [7.6, .16, .8, 1.16, 2.7], [9.4, .36, .54, .82, 2.3], [13.3, .68, .26, .4, 2]]; g.loft(B, 16, 'body');
      g.loft([[1.02, .14, .34, .1], [1.42, .4, .64, .5, 3.2], [2.1, .62, .8, .86, 3.4], [3, .8, .86, 1.04, 3.4], [3.8, .88, .87, 1.02, 3.4], [4.2, .88, .86, .98, 3.4]], 14, 'glass');
      g.loft([[.78, -.76, .24, .18], [.95, -.83, .6, .5], [1.5, -.84, .62, .54], [1.72, -.78, .3, .24]], 12, 0x3b4232); rod(g, [.13, -.92, 1], [.13, -.92, -.02], .066, 'dark', 9); rod(g, [-.13, -.92, 1], [-.13, -.92, .42], .07, 'steel', 9);      // turret: Minigun and grenade launcher
      g.loft([[4.1, .88, .84, .94, 3.4], [4.55, 1.06, .88, .8, 3], [5.1, 1.2, .9, .86, 3], [6.4, 1.16, .9, .86, 3], [7.3, 1, .7, .64, 2.6], [8.3, .82, .42, .4]], 12, 'body'); g.loft([[6.9, 1.2, .5, .5], [7.5, 1.32, .5, .5], [8.1, 1.42, .44, .44]], 12, 'noz', { back: 'dark' });
      g.loft([[4.5, 1.6, .2, .1], [5, 1.72, .36, .3], [5.5, 1.64, .2, .1]], 9, 'body'); rod(g, [0, 1.6, 5], [0, 2.32, 5], .075, 'steel', 10); rod(g, [0, 1.9, 5], [0, 1.96, 5], .25, 'steel', 12); for (const e of [-1, 1]) rod(g, [e * .2, 1.75, 5], [e * .22, 2.24, 5], .02, 'steel', 5);
      rod(g, [.2, 1.4, 4.5], [.2, 1.62, 4.4], .02, 'steel', 5); g.loft([[4.1, 1.42, .05, .05], [4.25, 1.44, .24, .16], [4.6, 1.43, .2, .1]], 8, 0x2a2d2b);
      g.mirror(m => {
        m.quad([.455, .98, 4.62], [.455, .98, 5.15], [.452, 1.44, 5.15], [.442, 1.44, 4.72], 'dark', [0, 1.2, 5]); m.beam([.46, .95, 4.55], [.46, .95, 5.25], .05, 'body', .04); for (let i = 0; i < 4; i++) m.beam([.462, 1.04 + i * .1, 5.5], [.462, 1.04 + i * .1, 6.1], .025, 0x2c3225);
        m.surf([[.44, -.2, 4.35, 1.05, .22], [1.72, -.26, 4.5, .8, .14]], 'wing'); m.beam([1, -.28, 4.85], [1, -.46, 4.85], .1, 'steel'); m.beam([1.52, -.28, 4.8], [1.52, -.5, 4.8], .1, 'steel'); m.box(1.52, -.5, 4.75, .34, .05, .9, 'steel');
        rod(m, [1, -.62, 4], [1, -.62, 5.55], .2, 'pod', 14); rod(m, [1, -.62, 3.97], [1, -.62, 4.01], .17, 'dark', 12); rod(m, [1, -.62, 5.55], [1, -.62, 5.72], .2, 'pod', 14, .12);
        for (const z of [3.7, 5.7]) { m.beam([.3, -.72, z], [1.02, -1.64, z + .06], .05, 'steel', .2); } rod(m, [1.02, -1.69, 2.6], [1.02, -1.69, 6.7], .05, 'steel', 8); rod(m, [1.02, -1.69, 2.6], [1.02, -1.62, 2.3], .05, 'steel', 8); rod(m, [1.02, -1.62, 2.3], [1.02, -1.4, 2.06], .05, 'steel', 8);
        m.surf([[.2, .5, 9.7, .8, .11], [1.05, .5, 9.9, .65, .07]], 'tail');
        /* the grin: red inside, two rows of teeth and an eye, laid just off the skin */
        const at = (z, y, k = .022) => { let i = 1; while (i < B.length - 1 && B[i][0] < z) i++; const a = B[i - 1], b = B[i], t = (z - a[0]) / (b[0] - a[0]), L = q => a[q] + (b[q] - a[q]) * t, e = Math.min(.985, Math.abs(2 * (y - L(1)) / L(3))); return [L(2) / 2 * Math.pow(1 - Math.pow(e, L(4)), 1 / L(4)) + k, y, z]; };
        const z = t => .2 + 1.62 * t, up = t => -.3 + .17 * t * t, lo = t => up(t) - (.09 + .24 * Math.sin(Math.PI * Math.pow(t, .75))) * (1 - t * t * t), n = 9, r = [0, -.3, 1];
        for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, c = (a + b) / 2, q = up(c) - lo(c); m.quad(at(z(a), up(a)), at(z(b), up(b)), at(z(b), lo(b)), at(z(a), lo(a)), 0x9c2018, r); if (i < n - 1) { m.tri(at(z(a), up(a), .034), at(z(b), up(b), .034), at(z(c), up(c) - q * .46, .034), 0xf4f1e6, r); m.tri(at(z(a), lo(a), .034), at(z(b), lo(b), .034), at(z(c), lo(c) + q * .4, .034), 0xf4f1e6, r); } }
        for (const [R, k, c] of [[.105, .024, 0xf4f1e6], [.05, .038, 0x15181a]]) for (let i = 0; i < 9; i++) { const a = i / 9 * U.TAU, b = (i + 1) / 9 * U.TAU, P = q => at(1.02 + Math.cos(q) * R, Math.sin(q) * R * .8, k); m.tri(at(1.02, 0, k), P(a), P(b), c, r); }
      });
      g.surf([[0, .74, 11.8, 1.55, .22], [0, 2.5, 13.2, .88, .13]], 'fin', { t: [1, 0, 0] }); g.surf([[0, .57, 12.3, .85, .1], [0, .02, 12.95, .5, .06]], 'fin', { t: [1, 0, 0] }); rod(g, [0, .1, 13], [0, -.14, 13.5], .03, 'steel', 6); rod(g, [0, 1.95, 13.4], [.3, 1.95, 13.4], .08, 'steel', 8); sides(g, 'us', .29, .32, 9.05, .22);
    },
    mi24(g) {                                             // two bubbles, one above the other, drooping wings, a cabin with windows between them and the boom
      g.paint = hind;
      g.loft([[0, -.38, .3, .28], [.1, -.37, .7, .66, 2.1], [.35, -.35, 1.02, 1.02, 2.3], [1, -.3, 1.28, 1.32, 2.7], [2.4, -.22, 1.48, 1.58, 3.1], [3.6, -.14, 1.66, 1.88, 3.4], [4.6, -.1, 1.72, 2.04, 3.5], [8.1, -.08, 1.72, 2.04, 3.5], [9.2, .02, 1.5, 1.76, 3], [10.4, .2, 1.1, 1.26, 2.6], [12.5, .42, .76, .9], [16.4, .82, .46, .58]], 16, 'body');
      g.loft([[.6, -.98, .26, .18], [.82, -1.02, .6, .5], [1.34, -1.02, .62, .52], [1.56, -.98, .3, .2]], 12, 0x2b2f2c); for (let i = 0; i < 4; i++) { const a = i / 4 * U.TAU + .4; rod(g, [Math.cos(a) * .055, -1.06 + Math.sin(a) * .055, .9], [Math.cos(a) * .055, -1.06 + Math.sin(a) * .055, -.32], .024, 'dark', 6); } rod(g, [0, -1.06, -.28], [0, -1.06, -.18], .085, 'dark', 9);      // the four barrels under the chin
      g.box(.42, -.98, 1.9, .34, .36, .62, 'body', .9, .9); g.box(.42, -1, 1.57, .26, .24, .04, [0x27455a, .9]); globe(g, -.42, -.98, 1.75, .2, 'body', [[0, .14, .14]]);      // what looks for the targets, and the aerial of the missiles
      rod(g, [.46, .32, .7], [.5, .32, -1.2], .026, 'steel', 7); for (const z of [-.5, -.9]) { g.box(.49, .32, z, .2, .012, .07, 'steel'); g.box(.49, .32, z, .012, .2, .07, 'steel'); }
      g.loft([[.92, .28, .5, .24, 2.6], [1.15, .4, .92, .72, 2.5], [1.55, .5, 1.1, 1.02, 2.3], [2.1, .53, 1.14, 1.1, 2.2], [2.6, .5, .98, .96, 2.2], [2.88, .42, .6, .6]], 14, 'glass'); g.loft([[2.58, .78, .5, .3, 2.6], [2.8, .96, .96, .82, 2.5], [3.2, 1.06, 1.16, 1.12, 2.3], [3.8, 1.1, 1.18, 1.18, 2.2], [4.3, 1.04, 1, 1, 2.2], [4.6, .94, .6, .6]], 14, 'glass');
      g.mirror(m => {
        globe(m, .44, 1.36, 3.72, .33, 'body'); m.loft([[3.7, 1.36, .5, .5, 2, .44], [3.98, 1.35, .74, .74, 2.3, .45], [4.5, 1.34, .84, .86, 2.6, .46], [6.2, 1.34, .9, .94, 2.7, .47], [7.4, 1.26, .84, .84, 2.5, .47], [8.3, 1.1, .5, .5, 2.2, .4]], 12, 'body'); m.loft([[6.5, 1.3, .2, .44, 2, .86], [6.95, 1.3, .5, .5, 2, .98], [7.4, 1.3, .52, .52, 2, 1.12]], 12, 'noz', { back: 'dark' });
        m.surf([[.7, .18, 5.3, 2.25, .32], [3.2, -.52, 5.75, 1.25, .2]], 'wing'); for (const [x, y] of [[1.62, -.46], [2.42, -.68]]) { m.box(x, y + .2, 6.25, .1, .3, .7, 'body'); rod(m, [x, y - .14, 5.2], [x, y - .14, 7.1], .225, 'pod', 14); rod(m, [x, y - .14, 5.17], [x, y - .14, 5.21], .19, 'dark', 12); rod(m, [x, y - .14, 7.1], [x, y - .14, 7.35], .225, 'pod', 14, .12); } m.beam([3.22, -.5, 5.75], [3.22, -1.12, 5.9], .09, 'body', .09); m.beam([3.22, -.5, 6.7], [3.22, -1.12, 6.6], .09, 'body', .09); m.box(3.36, -1.14, 6.2, .5, .08, 1.3, 'steel');
        m.surf([[.2, .72, 14.1, 1.2, .14], [1.9, .72, 14.35, .95, .08]], 'tail'); for (const z of [4.95, 5.85, 6.75, 7.65]) { m.quad([.874, .12, z - .04], [.874, .12, z + .54], [.862, .62, z + .54], [.862, .62, z - .04], 0x3a4030, [0, 0, z]); m.quad([.88, .16, z], [.88, .16, z + .5], [.868, .58, z + .5], [.868, .58, z], 'glass', [0, 0, z]); }
        m.beam([.87, .72, 4.75], [.87, .72, 8.3], .025, 0x3a4030); m.beam([.875, -.02, 4.75], [.875, -.02, 8.3], .025, 0x3a4030); m.beam([.88, -.9, 4.75], [.875, .72, 4.75], .025, 0x3a4030); m.beam([.875, -.9, 6.1], [.872, .1, 6.1], .025, 0x3a4030); m.box(.2, -1.02, 8.7, .22, .3, .5, 'body', .8, .7);
      });
      g.loft([[4.2, 1.5, .5, .2], [4.7, 1.72, .8, .6, 2.6], [5.6, 1.86, 1, .78, 2.8], [7.3, 1.8, 1, .8, 2.8], [8.6, 1.36, .74, .66, 2.5], [9.9, .92, .46, .4]], 12, 'body'); g.box(0, 2.16, 5.2, .5, .18, .7, 'body', .8, .7); rod(g, [0, 1.95, 6.5], [0, 2.78, 6.5], .13, 'steel', 12); rod(g, [0, 2.36, 6.5], [0, 2.44, 6.5], .42, 'steel', 14); for (let i = 0; i < 5; i++) { const a = i / 5 * U.TAU; rod(g, [Math.cos(a) * .38, 2.42, 6.5 + Math.sin(a) * .38], [Math.cos(a) * .42, 2.66, 6.5 + Math.sin(a) * .42], .025, 'steel', 5); }
      for (let i = 0; i < 4; i++) g.beam([.02, .84 + i * .035, 10.4 + i * 1.1], [.02, 1.14 + i * .03, 10.5 + i * 1.1], .03, 'steel', .2); globe(g, 0, 1.42, 9.2, .2, 0xb0352a);
      g.surf([[0, .9, 14.3, 2.35, .32], [0, 3.05, 16.45, 1.1, .17]], 'fin', { t: [1, 0, 0] }); rod(g, [0, 2.55, 16.75], [-.42, 2.55, 16.75], .13, 'steel', 9); rod(g, [0, .55, 16.1], [0, .1, 16.75], .04, 'steel', 7); sides(g, 'vp', .46, .38, 11.2, .27); sides(g, 'vp', .87, -.45, 4.7, .36);
    },
    uh60(g) {                                             // long and low, a flat roof with the two engines on it, a tail wheel and a tail plane as wide as a wing
      g.paint = drab(0x4f5a41, 0x485239);
      g.loft([[0, -.66, .5, .28, 2.4], [.12, -.64, 1.05, .6, 2.6], [.45, -.56, 1.6, 1, 2.9], [1, -.4, 2, 1.38, 3.3], [1.7, -.2, 2.24, 1.78, 3.9], [2.5, -.06, 2.36, 2.04, 4.4], [7.1, -.06, 2.36, 2.04, 4.4], [7.9, .04, 2.06, 1.84, 3.8], [8.8, .22, 1.46, 1.44, 3], [9.8, .4, .96, 1.08, 2.5], [12.6, .57, .62, .8], [14.3, .68, .36, .54]], 16, 'body');
      g.loft([[.62, .02, 1.3, .2, 3.4], [.95, .24, 1.78, .78, 4], [1.45, .5, 2.06, 1.06, 4.6], [1.95, .68, 2.22, .9, 5], [2.5, .7, 2.3, .78, 5]], 14, 'glass');
      for (const e of [-1, 1]) { g.beam([e * .16, .16, .7], [e * .5, .5, .98], .025, 'wiper'); }
      g.loft([[2.1, .98, 1, .2, 2.8], [2.6, 1.14, 1.5, .5, 3], [3.2, 1.28, 1.56, .78, 3], [6.7, 1.28, 1.46, .82, 3], [7.8, 1.02, 1, .6, 2.6], [8.8, .84, .6, .36]], 12, 'body'); g.loft([[4.2, 1.66, .5, .2], [4.8, 1.82, .86, .42, 2.6], [6.2, 1.8, .86, .42, 2.6], [7.1, 1.58, .46, .2]], 12, 'body');
      rod(g, [0, 1.8, 5.5], [0, 2.3, 5.5], .14, 'steel', 12); rod(g, [0, 2.02, 5.5], [0, 2.09, 5.5], .36, 'steel', 14); for (let i = 0; i < 4; i++) { const a = i / 4 * U.TAU + .4; rod(g, [Math.cos(a) * .32, 2.06, 5.5 + Math.sin(a) * .32], [Math.cos(a) * .34, 2.26, 5.5 + Math.sin(a) * .34], .025, 'steel', 5); }
      g.mirror(m => {
        m.loft([[.3, -.72, .3, .2, 2, .42], [.6, -.74, .74, .42, 2, .58], [1, -.76, .6, .34, 2, .74]], 8, 'glass');
        m.quad([1.172, -.02, 1.72], [1.19, -.02, 2.45], [1.17, .84, 2.45], [1.11, .84, 1.95], 'glass', [0, .3, 2.1]); m.beam([1.14, -.72, 1.66], [1.18, -.06, 1.66], .03, 0x2f3627); m.beam([1.19, -.8, 2.52], [1.16, .9, 2.52], .035, 0x2f3627); m.beam([1.18, -.08, 1.66], [1.19, -.08, 2.52], .03, 0x2f3627); m.box(1.2, -.2, 2.36, .03, .05, .16, 'steel');
        m.quad([1.192, -.15, 2.72], [1.192, -.15, 3.5], [1.17, .7, 3.5], [1.17, .7, 2.72], 'dark', [0, 0, 3.1]); for (const z of [4.2, 5.25]) m.quad([1.194, -.1, z], [1.194, -.1, z + .85], [1.172, .66, z + .85], [1.172, .66, z], 'glass', [0, 0, z]); m.beam([1.2, .8, 3.7], [1.2, .8, 7.2], .05, 'frame'); m.beam([1.19, -.8, 3.72], [1.19, .76, 3.72], .035, 0x2f3627); m.beam([1.19, -.8, 6.25], [1.17, .76, 6.25], .035, 0x2f3627); m.beam([1.19, -.8, 3.72], [1.19, -.8, 6.25], .035, 0x2f3627); m.box(1.2, -.25, 3.95, .03, .05, .18, 'steel');
        rod(m, [1.15, -.24, 3.1], [1.5, -.14, 3.05], .04, 'steel', 7); rod(m, [1.5, -.1, 3.1], [1.5, -.1, 2.2], .065, 'dark', 9); m.box(1.5, -.1, 3.25, .2, .24, .34, 'dark');      // the Minigun at the gunner's window
        m.loft([[3.2, 1.28, .5, .52, 2.4, .78], [3.5, 1.28, .7, .72, 2.6, .78], [6.4, 1.28, .7, .76, 2.6, .78], [7.2, 1.24, .62, .64, 2.3, .82]], 12, 'body', { front: 'dark' }); rod(m, [.78, 1.28, 3.16], [.78, 1.28, 3.28], .12, 'steel', 10); m.loft([[6.9, 1.26, .5, .54, 2.6, .86], [7.4, 1.3, .62, .62, 2.8, 1], [8, 1.34, .58, .56, 2.8, 1.08]], 10, 'noz', { back: 'dark' });
        m.surf([[1.05, .72, 4.35, 1.05, .19], [2.95, .42, 4.5, .85, .14]], 'wing'); rod(m, [1.18, -.3, 4.7], [2, .54, 4.9], .045, 'steel', 7); rod(m, [1.18, -.3, 5.1], [2, .54, 4.95], .045, 'steel', 7); for (const x of [1.72, 2.5]) m.box(x, .36 - (x - 1.05) * .079, 4.9, .11, .5, .6, 'body', 1, 1);
        rod(m, [.9, -.62, 3.95], [1.42, -1.5, 3.9], .08, 'steel', 8); rod(m, [1, -.9, 5.05], [1.42, -1.58, 3.95], .05, 'steel', 7); roll(m, 1.52, -1.6, 3.9, .34, .22);
        m.surf([[.15, .52, 13, 1.2, .15], [2.19, .52, 13.2, .95, .08]], 'tail'); m.box(.62, .98, 8.6, .05, .18, .4, 'dark');
      });
      rod(g, [0, .2, 12.2], [0, -1.4, 12.6], .07, 'steel', 8); rod(g, [0, .2, 12.9], [0, -1.35, 12.62], .04, 'steel', 6); roll(g, 0, -1.68, 12.72, .26, .16); g.surf([[0, .7, 12.3, 2.15, .3], [0, 2.75, 14.45, 1.2, .18]], 'fin', { t: [1, 0, 0] }); rod(g, [0, 2.42, 14.85], [.46, 2.42, 14.85], .12, 'steel', 9); g.loft([[8.4, .98, .2, .1], [9, .98, .26, .2], [12.2, 1.05, .22, .16], [12.6, 1.05, .1, .1]], 6, 'body'); g.surf([[0, -1.05, 3.2, .3, .05], [0, -1.3, 3.35, .18, .03]], 'fin', { t: [1, 0, 0] }); sides(g, 'us', .36, .52, 11, .22);
    },
    ah64(g) {                                             // a narrow body with flat panes, the eyes in the drums on the nose, the chain gun between the wheels, the engines on their own at the sides
      g.paint = drab(0x525c42, 0x4b553c);
      g.loft([[.02, -.34, .42, .42, 2.6], [.2, -.34, .7, .7, 3], [.6, -.32, .86, .9, 3.4], [1.2, -.28, .96, 1.06, 3.6], [2.8, -.2, 1.06, 1.34, 3.8], [5, -.08, 1.16, 1.56, 3.8], [6.6, 0, 1.12, 1.5, 3.4], [7.6, .08, .98, 1.26, 3], [9.2, .3, .66, .88, 2.6], [13, .52, .42, .6], [14.5, .62, .28, .48]], 16, 'body');
      /* the sight of the gunner, a drum split in two that turns, and over it that of the pilot */
      rod(g, [-.4, -.42, -.16], [.4, -.42, -.16], .29, 0x2f3528, 16); g.box(0, -.42, .1, .5, .44, .5, 0x3a4131); for (const [x, w] of [[-.21, .3], [.2, .26]]) { g.box(x, -.4, -.43, w + .05, .34, .1, 0x15181a); g.box(x, -.4, -.485, w, .28, .02, x < 0 ? [0x9a5a2a, .9] : [0x27455a, .9]); } g.box(0, -.42, -.18, .03, .6, .62, 0x1b1f18); rod(g, [0, -.1, .02], [0, .06, .02], .2, 0x2f3528, 12); g.box(0, .12, .02, .3, .24, .36, 0x2f3528, .85, .9); g.box(0, .12, -.17, .2, .15, .03, [0x9a5a2a, .9]);
      g.loft([[1.15, .18, .56, .1, 5], [1.55, .42, .78, .56, 7], [1.9, .56, .9, .84, 8], [2.55, .62, .94, .94, 8], [2.95, .72, .96, 1.02, 8], [3.35, .98, .98, 1.08, 8], [4.3, 1.02, .98, 1.04, 8], [4.75, 1, .84, .8, 6]], 16, 'glass');
      g.loft([[4.35, 1.02, .6, .5], [4.85, 1.2, .9, .86, 3], [6.6, 1.16, .9, .86, 3], [7.7, .88, .62, .6, 2.6], [8.8, .66, .4, .36]], 12, 'body'); g.loft([[4.85, 1.56, .4, .2], [5.25, 1.72, .7, .42, 2.6], [6.1, 1.72, .7, .42, 2.6], [6.7, 1.56, .36, .2]], 12, 'body');
      rod(g, [0, 1.7, 5.7], [0, 2.3, 5.7], .13, 'steel', 12); rod(g, [0, 1.99, 5.7], [0, 2.06, 5.7], .33, 'steel', 14); for (let i = 0; i < 4; i++) { const a = i / 4 * U.TAU + .4; rod(g, [Math.cos(a) * .29, 2.03, 5.7 + Math.sin(a) * .29], [Math.cos(a) * .32, 2.26, 5.7 + Math.sin(a) * .32], .025, 'steel', 5); }
      g.box(0, -.98, 1.62, .34, .12, .6, 'body'); rod(g, [0, -1.02, 1.55], [0, -1.16, 1.42], .15, 'steel', 9); rod(g, [0, -1.25, 1.1], [0, -1.25, -.12], .042, 'dark', 9); rod(g, [0, -1.25, 1], [0, -1.25, .78], .06, 'dark', 9); rod(g, [0, -1.25, -.2], [0, -1.25, -.06], .06, 'dark', 9); g.box(0, -1.22, 1.38, .22, .24, .66, 'dark'); for (const e of [-1, 1]) { g.beam([e * .2, -.94, 1.95], [e * .1, -1.2, 1.55], .05, 'steel'); g.beam([e * .17, -1, 1.3], [e * .1, -1.2, 1.25], .05, 'steel'); }
      g.mirror(m => {
        m.loft([[.95, -.6, .1, .24, 3, .44], [1.35, -.56, .36, .5, 4, .54], [4.1, -.5, .44, .62, 4, .64], [4.75, -.48, .14, .3, 3, .58]], 10, 'body'); for (const z of [1.9, 2.55, 3.2, 3.85]) m.beam([.57 + .066 * (z - 1.35), -.78, z], [.565 + .066 * (z - 1.35) + .2, -.34, z], .014, 0x343b2b);      // the long boxes of the electronics along the sides
        m.loft([[4.1, .76, .5, .56, 2.8, .96], [4.32, .78, .74, .8, 3, .98], [6.1, .8, .78, .82, 3, .98], [6.8, .8, .66, .7, 2.8, .96]], 14, 'body', { front: 'dark' }); rod(m, [.96, .76, 4.02], [.96, .76, 4.2], .13, 'steel', 10); m.box(.6, .74, 5.2, .36, .5, 1.5, 'body'); m.loft([[6.5, .82, .5, .66, 3, 1.02], [6.95, .84, .66, .74, 3.4, 1.06], [7.5, .88, .6, .66, 3.4, 1.14]], 10, 'noz', { back: 'dark' }); for (let i = 0; i < 2; i++) m.box(1.15, .74 + i * .26, 7.5, .54, .03, .06, 'steel');
        m.surf([[.5, -.1, 4.85, 1.25, .22], [2.66, -.18, 5.05, .85, .15]], 'wing'); for (const x of [1.42, 2.15]) m.box(x, -.3, 5.42, .13, .34, .8, 'body', 1, 1);
        rod(m, [.46, -.6, 3.75], [1.02, -1.48, 3.85], .08, 'steel', 8); rod(m, [.46, -.8, 4.85], [1.02, -1.52, 3.95], .05, 'steel', 7); roll(m, 1.08, -1.58, 3.85, .37, .24);
        m.surf([[.12, .38, 13.4, 1.1, .14], [1.7, .38, 13.55, .9, .08]], 'tail'); m.box(.53, .12, 2, .03, .04, 1.3, 0x343b2b); m.box(.56, .18, 3.7, .03, .04, 1.4, 0x343b2b); m.beam([.5, .05, 6.9], [.5, .05, 7.5], .03, 0x343b2b);
      });
      rod(g, [0, .2, 13.3], [0, -1.45, 13.9], .06, 'steel', 8); rod(g, [0, .3, 14.2], [0, -1.4, 13.92], .04, 'steel', 6); roll(g, 0, -1.71, 14, .24, .15); g.surf([[0, .6, 11.9, 2.1, .3], [0, 2.75, 14.05, 1.1, .17]], 'fin', { t: [1, 0, 0] }); rod(g, [0, 1.9, 14.45], [-.42, 1.9, 14.45], .11, 'steel', 9); g.loft([[7.9, .84, .2, .14], [8.5, .86, .28, .22], [12, .92, .2, .16], [12.4, .9, .1, .1]], 6, 'body'); g.surf([[0, .9, 9.6, .35, .04], [0, 1.22, 9.75, .2, .03]], 'fin', { t: [1, 0, 0] }); sides(g, 'us', .3, .47, 11.2, .2);
    },
    ka52(g) {                                             // a broad, blunt nose, the crew side by side behind two flat windscreens under a solid roof, two rotors one above the other on a tall mast, no tail rotor: fin at the very end and two small ones on the tail plane
      { const tone = grey(0x4c555a, 0x424a4f, 0x8aa3ae); g.paint = (k, x, y, z, nx, ny, nz) => tone(k, x, y, z, nx, z < 1.1 ? 0 : ny, nz); }
      g.loft([[0, -.42, .34, .28, 2.2], [.08, -.42, .8, .64, 2.2], [.28, -.42, 1.24, 1, 2.3], [.6, -.41, 1.56, 1.24, 2.5], [1.05, -.38, 1.78, 1.42, 2.8], [1.7, -.3, 1.92, 1.58, 3.2], [2.6, -.2, 1.98, 1.78, 3.8], [3.8, -.1, 1.96, 1.98, 4], [5.4, -.06, 1.8, 1.98, 3.8], [6.8, .03, 1.52, 1.78, 3.3], [8, .18, 1.14, 1.4, 2.8], [9.4, .32, .82, 1.02, 2.4], [11.6, .46, .54, .7], [13.3, .55, .28, .38], [13.6, .56, .12, .16]], 20, 'body');
      g.loft([[.415, -.415, 1.38, 1.1, 2.4], [.44, -.415, 1.405, 1.125, 2.4]], 20, 0x343b3f);      // where the cone of the radar begins
      globe(g, 0, -1.2, 1.16, .33, 0x343b3e, [[.04, .24, .26, -.13], [.06, .16, .18, .14]]); rod(g, [0, -.98, 1.16], [0, -.8, 1.16], .29, 0x3a4246, 14);      // the ball of the sight, ahead of the nose wheel
      rod(g, [.55, .2, 1.05], [.58, .36, .25], .022, 'steel', 6); rod(g, [-.55, .2, 1.05], [-.58, .32, .6], .018, 'steel', 6);
      g.loft([[1.12, .2, 1.3, .14, 4], [1.5, .42, 1.62, .66, 6], [1.9, .54, 1.76, .96, 7], [2.3, .58, 1.84, 1.08, 7], [3.3, .58, 1.88, 1.1, 7], [3.85, .54, 1.78, .98, 6]], 18, 'glass');
      for (const e of [-1, 1]) g.beam([e * .12, .32, 1.2], [e * .6, .5, 1.44], .03, 'wiper');      // the wipers
      /* behind the cabin: the hump of the gearbox, the mast with its plates and rods between the rotors */
      g.loft([[3.45, .84, 1.3, .5, 4], [3.9, 1, 1.42, .86, 3.6], [4.6, 1.08, 1.4, .98, 3.2], [6.2, 1.04, 1.3, .96, 3], [7.4, .9, 1.06, .8, 2.8], [9, .7, .62, .5, 2.4], [10.2, .62, .34, .3]], 14, 'body'); g.loft([[4.2, 1.5, .5, .1], [4.75, 1.58, .84, .26, 2.6], [5.6, 1.58, .84, .26, 2.6], [6.3, 1.46, .46, .14]], 12, 'body');
      rod(g, [0, 1.5, 5.2], [0, 2.9, 5.2], .125, 'steel', 12); for (const [y, r] of [[1.62, .36], [1.98, .3], [2.58, .34]]) rod(g, [0, y - .035, 5.2], [0, y + .035, 5.2], r, 'steel', 14); for (let i = 0; i < 3; i++) { const a = i / 3 * U.TAU + .5, c = Math.cos(a), s = Math.sin(a); rod(g, [c * .32, 1.45, 5.2 + s * .32], [c * .32, 1.68, 5.2 + s * .32], .03, 'steel', 6); rod(g, [c * .26, 1.98, 5.2 + s * .26], [c * .3, 2.58, 5.2 + s * .3], .026, 'steel', 6); rod(g, [-c * .3, 2.58, 5.2 - s * .3], [-c * .36, 2.84, 5.2 - s * .36], .024, 'steel', 6); }
      /* the 2A42, on the right side: cradle, feed and the long barrel with its muzzle brake */
      g.box(1.02, -.56, 4.25, .34, .46, 1.5, 'body', .9, .94); g.box(1.06, -.6, 3.44, .22, .26, .3, 0x2b2f30); rod(g, [1.05, -.62, 3.4], [1.05, -.62, 1.95], .04, 'dark', 9); rod(g, [1.05, -.62, 3.4], [1.05, -.62, 2.9], .06, 'dark', 9); rod(g, [1.05, -.62, 2.02], [1.05, -.62, 1.84], .065, 'dark', 9);
      g.mirror(m => {
        /* the engine: the round dust filter standing in front of the intake, the nacelle on the shoulder, the nozzle turned out */
        globe(m, 1.13, .92, 3.66, .3, 0x596267); m.loft([[3.62, .92, .52, .52, 2, 1.13], [3.86, .92, .78, .78, 2.2, 1.13], [4.3, .92, .84, .86, 2.5, 1.12], [6, .9, .84, .86, 2.6, 1.1], [6.9, .86, .68, .7, 2.4, 1.04], [7.5, .8, .4, .44, 2.2, .92]], 14, 'body', { front: 'dark' }); m.loft([[6.3, .94, .3, .5, 2.2, 1.3], [6.75, .96, .52, .56, 2.2, 1.44], [7.25, .98, .54, .56, 2.2, 1.62]], 12, 'noz', { back: 'dark' }); for (let i = 0; i < 4; i++) m.beam([1.46, .68 + i * .11, 4.9], [1.5, .68 + i * .11, 5.6], .03, 0x2e3538);
        m.surf([[.8, .16, 4.75, 1.5, .26], [3.4, -.12, 5, 1, .17]], 'wing'); m.loft([[4.35, -.1, .06, .06, 2, 3.52], [4.6, -.1, .28, .3, 2.4, 3.52], [5.2, -.1, .34, .38, 2.6, 3.52], [6.1, -.1, .34, .38, 2.6, 3.52], [6.6, -.1, .18, .2, 2.2, 3.52]], 10, 'body'); for (let i = 0; i < 3; i++) m.box(3.7, -.1, 5.35 + i * .24, .02, .22, .17, 0x23282a); for (const [x, y] of [[1.75, .04], [2.45, -.04], [3.1, -.1]]) m.box(x, y - .19, 5.42, .1, .34, .8, 'body');
        m.surf([[.2, .44, 10.05, 1.2, .15], [1.72, .44, 10.2, 1.05, .11]], 'tail'); m.surf([[1.74, -.2, 10.55, .75, .06], [1.74, .1, 10.12, 1.2, .1], [1.74, .44, 9.98, 1.36, .12], [1.74, .9, 10.15, 1.2, .1], [1.74, 1.26, 10.65, .72, .06]], 'fin', { t: [1, 0, 0] });
        /* doors with their edges and handle, the jammers' heads, steps, aerials */
        m.beam([.97, -.9, 1.98], [.97, .1, 1.98], .025, 0x2e3538); m.beam([.985, -.95, 3.32], [.985, .2, 3.32], .025, 0x2e3538); m.beam([.97, -.92, 1.98], [.985, -.95, 3.32], .025, 0x2e3538); m.box(.995, -.04, 3.1, .03, .05, .2, 'steel'); m.box(.96, -1, 2.6, .16, .04, .3, 'steel'); globe(m, .86, -.78, 6.5, .17, 0x343b3e, [[0, .12, .12]]); m.box(.78, -.66, 6.55, .2, .16, .34, 'body');
      });
      g.surf([[0, .45, 11.1, 2.3, .3], [0, 1.5, 12.5, 1.15, .17]], 'fin', { t: [1, 0, 0] }); g.surf([[0, .4, 11.9, 1.4, .18], [0, -.12, 12.5, .8, .1]], 'fin', { t: [1, 0, 0] }); g.surf([[0, .84, 9.2, .4, .05], [0, 1.14, 9.4, .22, .03]], 'fin', { t: [1, 0, 0] }); g.surf([[0, -.7, 7.2, .4, .05], [0, -1, 7.35, .22, .03]], 'fin', { t: [1, 0, 0] }); sides(g, 'vp', .42, .34, 9, .26);
    },
    mi28(g) {                                             // two cabins of flat armoured glass, one behind and above the other, a ball on the nose and one over the rotor, a chin gun, five blades
      g.paint = drab(0x59634f, 0x8fa9b4);
      g.loft([[.05, -.5, .5, .5, 2.6], [.2, -.48, .8, .82, 2.9], [.6, -.43, 1, 1.04, 3.3], [1.3, -.36, 1.12, 1.22, 3.7], [3.1, -.2, 1.26, 1.56, 4], [5.6, -.08, 1.38, 1.8, 4], [7, 0, 1.34, 1.7, 3.6], [8.4, .1, 1.1, 1.38, 3], [10, .3, .78, .98, 2.5], [13.6, .56, .48, .66], [16, .76, .32, .5]], 16, 'body');
      rod(g, [0, .1, .95], [0, .1, .1], .2, 'body', 14); globe(g, 0, .1, .08, .2, 0xd6d9d2);      // the aerial that guides the missiles
      rod(g, [-.36, -.5, .06], [.36, -.5, .06], .3, 0x3a4236, 16); for (const [x, w] of [[-.18, .26], [.18, .22]]) { g.box(x, -.48, -.21, w + .05, .36, .08, 0x15181a); g.box(x, -.48, -.255, w, .3, .02, [0x27455a, .9]); } globe(g, 0, -1.02, .62, .24, 0x343b32, [[.02, .2, .18]]);
      g.loft([[1.02, .14, .62, .1, 5], [1.35, .36, .9, .52, 7], [1.7, .5, 1, .84, 8], [2.5, .56, 1.04, .98, 8], [2.85, .5, .9, .8, 7]], 16, 'glass'); g.loft([[2.72, .7, .7, .3, 5], [3, .94, .98, .8, 7], [3.35, 1.06, 1.06, 1.06, 8], [4.4, 1.1, 1.08, 1.1, 8], [4.95, 1.06, .92, .86, 6]], 16, 'glass');
      g.loft([[4.5, 1.12, .7, .6], [5.1, 1.34, 1.04, .9, 3], [7.4, 1.3, 1.04, .9, 3], [8.7, .98, .7, .62, 2.6], [10, .74, .4, .36]], 12, 'body'); g.loft([[5.3, 1.78, .5, .2], [5.8, 1.98, .84, .5, 2.6], [7, 1.98, .84, .5, 2.6], [7.8, 1.74, .44, .26]], 12, 'body');
      rod(g, [0, 1.95, 6.4], [0, 2.95, 6.4], .14, 'steel', 12); rod(g, [0, 2.36, 6.4], [0, 2.44, 6.4], .4, 'steel', 14); for (let i = 0; i < 5; i++) { const a = i / 5 * U.TAU; rod(g, [Math.cos(a) * .36, 2.4, 6.4 + Math.sin(a) * .36], [Math.cos(a) * .4, 2.64, 6.4 + Math.sin(a) * .4], .025, 'steel', 5); } globe(g, 0, 3.12, 6.4, .3, 0x6c7668);
      g.loft([[1.3, -1.12, .3, .2], [1.55, -1.16, .62, .34, 2.6], [2.4, -1.16, .62, .34, 2.6], [2.7, -1.1, .3, .2]], 10, 'body'); g.box(0, -1.34, 1.9, .3, .3, .9, 'dark'); rod(g, [0, -1.35, 1.5], [0, -1.35, -.3], .042, 'dark', 9); rod(g, [0, -1.35, 1.5], [0, -1.35, .9], .065, 'dark', 9); rod(g, [0, -1.35, -.4], [0, -1.35, -.24], .065, 'dark', 9); for (const e of [-1, 1]) g.box(e * .3, -1.3, 1.95, .24, .26, .56, 'body');
      g.mirror(m => {
        globe(m, 1.1, 1.02, 4.5, .3, 0x6c7668); m.loft([[4.45, 1.02, .5, .5, 2, 1.1], [4.72, 1.02, .8, .82, 2.3, 1.1], [5.2, 1.04, .88, .9, 2.6, 1.1], [7.1, 1.04, .88, .9, 2.6, 1.1], [8.1, .98, .66, .66, 2.3, 1.06]], 14, 'body', { front: 'dark' }); m.box(.72, .96, 6.1, .3, .6, 1.9, 'body'); m.loft([[7.4, 1, .44, .5, 2.2, 1.24], [7.9, .96, .56, .56, 2.2, 1.34], [8.5, .84, .54, .54, 2.2, 1.46]], 12, 'noz', { back: 'dark' });
        m.surf([[.6, .1, 5.85, 1.6, .28], [2.85, -.24, 6.1, 1.05, .18]], 'wing'); m.loft([[5.4, -.24, .06, .06, 2, 2.97], [5.65, -.24, .3, .32, 2.4, 2.97], [6.3, -.24, .36, .38, 2.6, 2.97], [7.2, -.24, .34, .36, 2.6, 2.97], [7.8, -.24, .14, .14, 2, 2.97]], 10, 'body'); for (const [x, y] of [[1.75, -.06], [2.45, -.16]]) m.box(x, y - .18, 6.45, .11, .36, .85, 'body');
        rod(m, [.5, -.72, 5.15], [1.2, -1.66, 4.9], .085, 'steel', 8); rod(m, [.55, -.9, 6], [1.2, -1.72, 5], .05, 'steel', 7); roll(m, 1.28, -1.76, 4.9, .39, .28); m.box(.64, -.1, 1.95, .03, .04, 1.1, 0x3c4438); m.box(.67, .22, 3.95, .03, .04, 1.2, 0x3c4438);
      });
      g.surf([[-.1, 2.35, 15.4, 1, .13], [-2, 2.35, 15.6, .8, .08]], 'tail'); rod(g, [0, .3, 14], [0, -1.55, 14.45], .065, 'steel', 8); rod(g, [0, .35, 14.9], [0, -1.5, 14.47], .04, 'steel', 6); roll(g, 0, -1.89, 14.55, .26, .17); g.surf([[0, .7, 13.5, 2.35, .32], [0, 2.9, 15.85, 1.2, .18]], 'fin', { t: [1, 0, 0] }); rod(g, [0, 2.15, 16.1], [.5, 2.15, 16.1], .12, 'steel', 9); g.loft([[9.4, .84, .24, .16], [10, .86, .3, .24], [13.6, 1.06, .22, .18], [14, 1, .1, .1]], 6, 'body'); sides(g, 'vp', .34, .52, 11.9, .26);
    },
    mi4(g) {
      g.paint = drab(0x6b7550, 0x9aa6a4);
      g.loft([[0, -.72, 1.1, 1.1], [.4, -.68, 1.85, 1.95], [1.3, -.5, 2.05, 2.3, 2.4], [2.6, -.32, 2.1, 2.66, 3], [7.6, -.32, 2.1, 2.6, 3], [9, .1, 1.5, 1.8, 2.6], [12, .72, .85, 1], [16, 1.35, .42, .5]], 12, 'body', { front: 'dark' });
      g.loft([[.75, .62, 1.1, .2], [1.25, 1.08, 1.7, .95, 2.8], [2.2, 1.3, 1.8, 1.02, 3], [3.1, 1.28, 1.6, .6, 3]], 8, 'glass'); for (const [z, y, w, h] of [[1.3, 1.1, 1.74, .98], [2.24, 1.3, 1.84, 1.06]]) g.loft([[z, y, w, h, 3], [z + .1, y, w, h, 3]], 8, 'frame'); g.loft([[2.9, 1.2, 1.3, .7], [3.8, 1.55, 1.4, 1, 2.6], [5.6, 1.5, 1.3, .9, 2.6], [7.6, .9, .7, .4]], 9, 'body');
      g.mirror(m => { for (const z of [3.6, 4.7, 5.8]) m.quad([1.06, -.1, z], [1.06, -.1, z + .6], [1.06, .5, z + .6], [1.06, .5, z], 'glass', [0, 0, z]); m.quad([1.065, -1.45, 6.5], [1.065, -1.45, 7.5], [1.06, .4, 7.5], [1.06, .4, 6.5], 'dark', [0, 0, 7]); m.surf([[.35, .85, 12.4, 1, .1], [1.7, .85, 12.6, .8, .06]], 'tail');
        for (const [x, z, k] of [[.85, 1.9, .5], [1.6, 6.9, .72]]) { m.beam([.8, -1.2, z], [x, -1.9, z], .1, 'steel'); m.loft([[z - k / 2, -2.2 + k / 2, .2, .06, 2, x], [z - k / 4, -2.2 + k / 2, .22, k, 2, x], [z + k / 4, -2.2 + k / 2, .22, k, 2, x], [z + k / 2, -2.2 + k / 2, .2, .06, 2, x]], 7, 'dark'); } });
      g.beam([0, 1.9, 4.7], [0, 2.95, 4.7], .2, 'steel'); g.surf([[0, 1.3, 14.8, 1.8, .24], [0, 2.9, 16, .95, .12]], 'fin', { t: [1, 0, 0] }); sides(g, 'vp', .5, .75, 11.7, .34); sides(g, 'vp', 1.07, -.75, 3.2, .4);
    },
    tu95(g) {
      g.paint = metal(0xc6ccce);
      g.loft([[0, -.35, .5, .5], [.9, -.28, 1.6, 1.6], [2, -.18, 2.15, 2.2]], 12, 'glass');
      g.loft([[2, -.18, 2.15, 2.2], [4.5, 0, 2.75, 2.85], [8, .02, 2.9, 3], [14.6, .02, 2.9, 3], [23.6, .02, 2.9, 3], [32, .05, 2.8, 2.9], [40, .4, 2, 2.2], [45, .75, 1.25, 1.4]], 12, 'body', { bay: [14.6, 23.6] });
      g.loft([[45, .75, 1.25, 1.4], [46.2, .75, .8, .9]], 10, 'glass'); for (const x of [-.17, .17]) g.beam([x, .55, 46], [x, .55, 47.5], .1, 'dark');
      g.loft([[3.3, 1, 1.2, .4], [4.2, 1.4, 1.8, .8], [5.6, 1.6, 1.9, .7], [7.2, 1.6, 1.1, .24]], 8, 'glass');
      g.mirror(m => {
        m.surf([[1.2, .1, 14.2, 9.2, 1.1], [6.4, 0, 18, 7.6, .8], [12.6, -.15, 22.4, 5.8, .55], [25, -.55, 31.4, 3, .24]], 'wing', { sub: 2 });
        m.loft([[11.9, .1, 1.1, 1.1, 2, 6.4], [13.4, .05, 1.5, 1.6, 2, 6.4], [19, -.15, 1.5, 1.7, 2, 6.4], [25, -.25, 1.35, 1.55, 2, 6.4], [30, -.1, .2, .2, 2, 6.4]], 9, 'body');
        m.loft([[16.3, -.1, 1.1, 1.1, 2, 12.6], [17.8, -.12, 1.4, 1.45, 2, 12.6], [23, -.25, 1.25, 1.35, 2, 12.6], [26.6, -.2, .3, .3, 2, 12.6]], 9, 'body');
        m.surf([[.8, 1.3, 38.8, 5.6, .42], [7.4, 1.45, 43.8, 2.3, .16]], 'tail', { sub: 2 });
      });
      g.surf([[0, 1.2, 33.6, 11.4, .6], [0, 3, 38, 7, .45], [0, 7.9, 43.6, 3.4, .2]], 'fin', { t: [1, 0, 0], sub: 2 });
      for (const e of [-1, 1]) { mark(g, 'vp', e * 18.6, .02, 28.6, .95); mark(g, 'vp', e * 18.6, -.66, 28.6, .95, [0, -1, 0]); } sides(g, 'vp', 1.46, .3, 34, .72);
    },
    tu22(g) {
      g.paint = metal(0xbfc6ca, { radome: 0x32383b });
      g.loft([[-1.6, .1, .05, .05], [0, .05, .4, .4], [2.4, 0, 1.2, 1.25]], 12, 'radome');
      g.loft([[2.4, 0, 1.2, 1.25], [5.5, .02, 1.9, 2], [9, .02, 2.3, 2.4], [15, .02, 2.4, 2.5], [17.4, .05, 2.16, 2.4], [25.4, .05, 2.16, 2.4], [28, .1, 2.2, 2.3], [35, .2, 1.9, 1.9], [40, .3, 1.1, 1.1]], 12, 'body', { bay: [17.4, 25.4] });
      g.loft([[40, .3, 1.1, 1.1], [41.6, .3, .6, .6]], 8, 'steel'); g.beam([0, .3, 41.4], [0, .3, 43], .13, 'dark');
      g.loft([[5.6, .85, .4, .1], [6.6, 1.1, .9, .5], [8, 1.18, .95, .52], [9.8, 1.15, .5, .12]], 8, 'glass');
      g.mirror(m => {
        m.surf([[.9, -.3, 13.6, 15, .7], [3.4, -.32, 20.6, 8.8, .48], [11.8, -.45, 31.6, 2.9, .16]], 'wing', { sub: 3 });
        m.loft([[23, -.5, .3, .3, 2, 4.7], [25, -.52, .9, 1, 2, 4.7], [30.5, -.45, .85, .95, 2, 4.7], [34, -.4, .1, .1, 2, 4.7]], 8, 'body');
        m.loft([[28.6, 1.95, 1.45, 1.45, 2, 1.02], [29.3, 2, 1.68, 1.68, 2, 1.04], [34, 2.08, 1.8, 1.8, 2, 1.06], [39.6, 2.14, 1.6, 1.6, 2, 1.05]], 10, 'body', { front: 'dark' });
        m.loft([[39.6, 2.14, 1.55, 1.55, 2, 1.05], [41.4, 2.15, 1.25, 1.25, 2, 1.05]], 10, 'noz', { back: 'dark' });
        m.surf([[.8, -.1, 34.2, 5, .3], [5.6, -.1, 39.4, 1.9, .12]], 'tail', { sub: 2 });
      });
      g.surf([[0, 1.2, 28.6, 10.4, .6], [0, 3, 32.4, 7.2, .42], [0, 6.3, 38, 3.3, .16]], 'fin', { t: [1, 0, 0], sub: 2 });
      for (const e of [-1, 1]) { mark(g, 'vp', e * 7.6, -.06, 28.8, .72); mark(g, 'vp', e * 7.6, -.68, 28.8, .72, [0, -1, 0]); } sides(g, 'vp', 1.17, .1, 11.6, .6);
    }
  };
  const gearOf = (g, T) => {                             // wheels and struts, shown on the ground
    if (T.heli) {                                        // only the Hind folds its wheels away
      if (!T.rgear) return; const y = -T.gear, [n, x, z] = T.rgear.length ? T.rgear : [2.2, 1.4, 7.5]; rod(g, [0, -.8, n + .25 - T.cg], [0, y + .5, n - T.cg], .075, 'steel', 9); rod(g, [0, y + .52, n - T.cg], [0, y + .26, n + .06 - T.cg], .05, 'steel', 8); rod(g, [-.2, y + .26, n + .06 - T.cg], [.2, y + .26, n + .06 - T.cg], .035, 'steel', 7); rod(g, [0, -.8, n + .75 - T.cg], [0, y + .62, n + .05 - T.cg], .035, 'steel', 6); g.box(0, -.94, n + .6 - T.cg, .44, .03, .9, 0x2a2f31);
      for (const e of [-1, 1]) { roll(g, e * .17, y + .26, n + .06 - T.cg, .26, .15); rod(g, [e * .62, -.62, z - .25 - T.cg], [e * (x - .16), y + .62, z - .04 - T.cg], .085, 'steel', 9); rod(g, [e * (x - .17), y + .64, z - .04 - T.cg], [e * (x - .15), y + .4, z - T.cg], .055, 'steel', 8); rod(g, [e * .6, -.7, z - 1 - T.cg], [e * (x - .18), y + .7, z - .08 - T.cg], .04, 'steel', 7); rod(g, [e * (x - .17), y + .4, z - T.cg], [e * x, y + .4, z - T.cg], .045, 'steel', 7); roll(g, e * x, y + .4, z - T.cg, .4, .25); } return;
    }
    const w = T.big ? 1.15 : .72, y = -T.gear + w / 2, nz = -T.cg * .62, mz = T.len * .06, tr = T.big ? 2.6 : T.span * .2;
    const leg = (x, z, k = 1) => g.beam([x * .85, -.2, z], [x, y, z], .16 * k, 'steel');
    for (const q of legsOf(T)) leg(q[0], q[1], q[2]);
  };
  /* where the wheels are: [x, z, size]. They are separate meshes, because they turn and jump (Plane.wheels) */
  const legsOf = T => { const nz = -T.cg * .62, mz = T.len * .06, tr = T.big ? 2.6 : T.span * .2, k = T.big ? 1.6 : 1, l = [[0, nz, 1], [tr, mz, k], [-tr, mz, k]]; if (T.big) l.push([tr, mz + 2.4, k], [-tr, mz + 2.4, k]); return l; };
  const wheelOf = (g, r, k) => {                         // a pair of tyres on one axle, light spokes and ribs in the tread so that the turning shows
    const n = 16, P = (x, q, i) => [x, Math.cos(i / n * U.TAU) * q, Math.sin(i / n * U.TAU) * q];
    for (const s of [-1, 1]) { const c = s * .2 * k, x0 = c - .15 * k, x1 = c + .15 * k, o = [c, 0, 0]; for (let i = 0; i < n; i++) { g.quad(P(x0, r, i), P(x1, r, i), P(x1, r, i + 1), P(x0, r, i + 1), i % 4 ? 0x1b1c1d : 0x3a3c3d, o); for (const x of [x0, x1]) { g.quad(P(x, r, i), P(x, r * .6, i), P(x, r * .6, i + 1), P(x, r, i + 1), 0x202122, o); g.tri([x, 0, 0], P(x, r * .6, i), P(x, r * .6, i + 1), i % 4 < 2 ? 0xc9cdce : 0x55595b, o); } } }
  };
  /* ---------- the cockpit as it is seen from outside: a hole in the skin under the canopy, the tub with seats, panel and stick, the crew, the clear glass and the hood that opens (first person has its own, 12a-cockpit).
     take: which of the glass lofts of SHAPE are the canopy (the others stay dark windows); seats: [z, x] of each man; ws: where the fixed windscreen ends; lids: from where to where goes each piece that opens and
     how (aft: hinged behind, fwd: in front, side: on the right, slide: it slides back, gull: two halves hinged along the middle), a: how far; bows: other frames; aft: where the glass ends when nothing opens; tail: what the end is made of. No lids: windows that do not open.
     All lengths in metres from the nose, as in SHAPE */
  const GOLD = [0xb98b3a, .2], CLEAR = [0x9fb6ba, .1], CAB = {
    f4: { seats: [[5.35], [7.05]], ws: 4.55, lids: [[4.55, 6.2, 'aft', .75], [6.27, 7.9, 'aft', .75]] }, f105: { seats: [[5.5]], ws: 4.75, lids: [[4.75, 6.6, 'aft', .7]] }, f111: { seats: [[6.6, .4], [6.6, -.4]], ws: 5.75, lids: [[5.75, 7.7, 'gull', 1.05]] },
    a4: { seats: [[3.5]], ws: 2.85, lids: [[2.85, 4.3, 'aft', .75]] }, f5: { seats: [[4.75]], ws: 4, lids: [[4, 5.6, 'aft', .7]] }, mig21: { seats: [[3.65]], ws: 2.85, lids: [[2.85, 4.25, 'side', 1.25]] }, mig17: { seats: [[3.35]], ws: 2.68, lids: [[2.68, 4.5, 'slide', 1.15]] },
    mig19: { seats: [[3.1]], ws: 2.45, lids: [[2.45, 4.3, 'slide', 1.15]] },
    a10: { seats: [[3.3]], ws: 2.4, lids: [[2.4, 4.3, 'aft', .75]] }, su25: { seats: [[3.68]], ws: 2.95, lids: [[2.95, 4.3, 'side', 1.25]] }, f16: { seats: [[4.5]], lids: [[2.5, 5.4, 'aft', .62]], tail: 'glass', tint: [0xa89a62, .13] }, f15: { seats: [[5.35]], ws: 4.35, lids: [[4.35, 6.55, 'aft', .7]] },
    f18: { seats: [[4.75]], ws: 4.1, lids: [[4.1, 6, 'aft', .7]] }, f35: { seats: [[4.15]], lids: [[2.5, 5.3, 'fwd', .7]], bows: [3.5], tint: GOLD }, f22: { seats: [[4.95]], lids: [[3, 6.4, 'aft', .6]], tint: GOLD }, mig29k: { seats: [[5]], ws: 4, lids: [[4, 6, 'aft', .7]] },
    mig31: { seats: [[5.55], [7.45]], ws: 4.55, lids: [[4.55, 6.55, 'aft', .7], [6.72, 8.55, 'aft', .7]] },
    su57: { seats: [[5.2]], ws: 4.4, lids: [[4.4, 6.5, 'slide', 1.5]], tint: GOLD }, sr71: { seats: [[6.75], [8.35]], ws: 5.75, lids: [[5.75, 7.45, 'aft', .7], [7.5, 9.1, 'aft', .7]], suit: 1 },
    b52: { seats: [[4.05, .5], [4.05, -.5]], bows: [3.6], posts: 3 }, ac130: { seats: [[3.25, .62], [3.25, -.62]], bows: [2.9], posts: 4 }, tu95: { take: [2], seats: [[5, .48], [5, -.48]], bows: [4.2], aft: 5.65, posts: 3 }, tu22: { seats: [[7.6]], bows: [6.6], aft: 8.2, posts: 2 },
    huey: { seats: [[1.62, .52], [1.62, -.52]], bows: [1.42], posts: 3, pw: .08, aft: 2.2, roof: [[1.42, 2.22, .17, 0]], heli: 1 }, ah1: { seats: [[3.42], [2.12]], bows: [1.5, 2.7, 3.15, 4.12], posts: 2, heli: 1 }, mi24: { take: [0, 1], seats: [[3.5, 0, 1], [1.95, 0, 0]], bows: [1.35, 1.95, 2.84, 3.3, 4.2], posts: 2, heli: 1 }, mi4: { seats: [[2.15, .42], [2.15, -.42]], bows: [1.3, 2.24], posts: 3, heli: 1 },
    uh60: { seats: [[1.95, .52], [1.95, -.52]], bows: [1.5], posts: 4, pw: .08, aft: 2.3, roof: [[1.5, 2.32, .17, 0]], heli: 1 }, ah64: { seats: [[4], [2.45]], bows: [1.92, 2.92, 3.36, 4.3], posts: 2, heli: 1 }, ka52: { seats: [[2.7, .46], [2.7, -.46]], bows: [1.98, 3.34], posts: 3, pw: .08, aft: 3.4, roof: [[1.98, 3.4, .56, 0]], heli: 1 }, mi28: { take: [0, 1], seats: [[4.02, 0, 1], [2.32, 0, 0]], bows: [1.72, 2.5, 3.36, 4.36], posts: 2, roof: [[1.74, 2.85, .3, 0], [3.38, 4.95, .3, 1]], heli: 1 },
    f117: { seats: [[4.4]], tint: GOLD, flat: [[0, .5, 2.7], [.66, .46, 3.8], [0, 1.42, 4.7], [.8, .72, 5.6]], lids: [[2.7, 5.6, 'aft', .55]] },
    b2: { seats: [[3.72, .42], [3.72, -.42]], tint: GOLD, panes: [[[.06, 1.36, 3.02], [.78, 1.3, 3.06], [.74, 1.72, 4.1], [.06, 1.82, 4.05]], [[.86, 1.28, 3.12], [1.42, 1.06, 3.7], [1.46, 1.42, 4.6], [.84, 1.7, 4.2]]] }
  };
  const PIT = { tub: 0x2c3234, floor: 0x181b1c, board: 0x16191a, hood: 0x101213, seat: 0x363c31, pad: 0x23271f, rail: 0x6b706a };
  /* glass: smooth, seen through, brighter towards its edges, with the sun and the sky on it */
  let paneM; const SHUT = { value: 0 }, paneMat = () => paneM || (paneM = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: G.baseU({ uShut: SHUT }),
    vertexShader: `${G.GLSL_LIT} attribute vec4 color; varying vec3 n,p; varying vec4 c,k; void main(){vec4 w=modelMatrix*vec4(position,1.);n=mat3(modelMatrix)*normal;p=w.xyz;c=vec4(color.rgb*(uSky+uSunCol*.6),color.a);k=vec4(fogC(w.xyz),fogF(w.xyz));gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `uniform vec3 uSun,uSunCol,uZen,uFogCol,uGnd; uniform float uHot,uLight,uShut; varying vec3 n,p; varying vec4 c,k; void main(){
      if(uHot>0.){vec3 s=${G.senseV('plane')};gl_FragColor=vec4(vec3(uHot<1.5?s.x:min(1.,s.y+s.z*uLight)),max(.4,uShut));return;}
      vec3 m=normalize(n),v=normalize(p-cameraPosition);if(dot(m,v)>0.)m=-m;vec3 r=reflect(v,m);float f=pow(1.-abs(dot(m,v)),3.),g=.07+.6*f,a=c.a+(1.-c.a)*g,s=pow(max(dot(r,uSun),0.),90.);
      vec3 e=r.y>0.?mix(uFogCol,uZen,sqrt(r.y)):mix(uFogCol,uGnd,min(1.,-r.y*3.));if(uShut>0.){gl_FragColor=vec4(mix(mix(mix(c.rgb*.16+.01,e,min(1.,g*1.3)),uSunCol+.2,s),k.rgb,k.a),1.);return;}vec3 o=(c.rgb*c.a+e*(1.-c.a)*g)/a;gl_FragColor=vec4(mix(mix(o,uSunCol+.2,s),k.rgb,k.a),max(a,s*.95));}` }));
  /* one of the crew, sitting: the top of the helmet at h */
  const sitter = (g, x, h, z, us, c) => {
    const y = h - .92, suit = c.suit ? 0xc9a24e : us ? 0x5f6a46 : 0x6d6a55, vest = c.suit ? 0xb08a3c : us ? 0x3b422f : 0x4a4636, hel = c.suit ? [0xe9e7df, .5] : c.heli ? [us ? 0x5a6246 : 0xc9c4b2, .25] : us ? [0xd9dad4, .4] : [0xe9e6da, .4], H = y + .77, L = (l, col) => g.loft(l.map(([dz, dy, w, k]) => [z + dz, H + dy, w, k, 2.2, x]), 10, col);
    L([[-.125, -.005, .13, .15], [-.09, 0, .21, .24], [0, .01, .25, .285], [.08, .005, .235, .255], [.135, -.005, .13, .15]], hel); L([[-.15, .035, .1, .06], [-.118, .04, .2, .115], [-.05, .045, .262, .14]], [0x0d1114, .95]);
    g.box(x, H - .085, z - .13, .1, .1, .1, 0x2a2f2e, .8, .8); g.beam([x, H - .12, z - .15], [x + .08, y + .42, z - .15], .035, 0x3a403d);
    g.box(x, y + .58, z + .01, .16, .08, .17, suit); g.box(x, y + .34, z + .02, .4, .44, .25, suit, .92); g.box(x, y + .36, z + .01, .36, .36, .28, vest, .9);
    for (const s of [-1, 1]) {
      g.box(x + s * .1, y + .38, z - .137, .045, .36, .012, 0x8d8a6c); const sh = [x + s * .22, y + .5, z + .02], el = [x + s * .27, y + .24, z - .14], hd = s > 0 ? [x + .04, y + .16, z - .4] : [x - .24, y + .14, z - .4]; g.beam(sh, el, .125, suit); g.beam(el, hd, .1, suit); g.box(hd[0], hd[1], hd[2], .085, .09, .11, 0x2b2f28);
      g.box(x + s * .2, y + .52, z + .02, .13, .11, .19, suit, .8, .8); g.beam([x + s * .11, y, z], [x + s * .12, y + .05, z - .44], .16, suit); g.beam([x + s * .12, y + .05, z - .44], [x + s * .12, y - .3, z - .5], .13, suit);
    }
  };
  const chair = (g, x, h, z, c) => {
    const y = h - .92; g.box(x, y + .33, z + .235, .44, .78, .1, PIT.seat); g.box(x, h - .15, z + .225, .27, .25, .13, PIT.pad); g.box(x, y - .06, z - .02, .44, .12, .46, PIT.seat); for (const s of [-1, 1]) g.beam([x + s * .19, y - .2, z + .3], [x + s * .19, h - .06, z + .3], .05, PIT.rail);
    if (!c.heli && !c.posts) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.box(x + s * .04 * (i + .5), h - .01, z + .17, .036, .03, .03, i % 2 ? 0x161616 : 0xf0c52b);
  };
  /* everything of the cockpit that is part of the airframe goes into g; what moves, the glass and the crew are left in m */
  const fit = (g, c, T, m) => {
    const cg = -g.oz, us = T.west, tint = c.tint || CLEAR, D3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    /* the skin seen from above and from below */
    const P = g.p, up = [], dn = []; for (let i = 0; i < P.length; i += 9) { const a = [P[i], P[i + 1], P[i + 2] + cg], b = [P[i + 3], P[i + 4], P[i + 5] + cg], q = [P[i + 6], P[i + 7], P[i + 8] + cg], n = (b[2] - a[2]) * (q[0] - a[0]) - (b[0] - a[0]) * (q[2] - a[2]); if (Math.abs(n) > 1e-6) (n > 0 ? up : dn).push([a, b, q, n]); }
    const hit = (l, x, z, d, best) => { for (const [a, b, q, n] of l) { const u = ((z - a[2]) * (q[0] - a[0]) - (x - a[0]) * (q[2] - a[2])) / n, v = ((b[2] - a[2]) * (x - a[0]) - (b[0] - a[0]) * (z - a[2])) / n; if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue; const y = a[1] + u * (b[1] - a[1]) + v * (q[1] - a[1]); if (d * y > d * best) best = y; } return best; };
    const top = (x, z) => hit(up, x, z, 1, -9), low = z => hit(dn, 0, z, -1, 9);
    /* panes gathered by piece: 0 what stays, 1 on the lids */
    const panes = [], pane = i => panes[i] || (panes[i] = { P: [], N: [], I: [] }), hull = [], lids = [], gbs = [], lidG = i => gbs[i] || (gbs[i] = Object.assign(new GB(g.paint), { lid: i })), men = new GB(), rims = [], cuts = [], stand = [], wide = [], late = [], after = f => c.heli ? late.push(f) : f();      // after: the frames of a helicopter are added once the hole is cut, or it would cut them too
    if (c.flat || c.panes) {
      const flat = (i, l) => { const o = pane(i), a = new V3(...l[0]), n = new V3(...l[1]).sub(a).cross(new V3(...l[2]).sub(a)).normalize(), k = o.P.length / 3; if (n.y < 0) n.negate(); for (const v of l) { o.P.push(...v); o.N.push(n.x, n.y, n.z); } for (let j = 1; j < l.length - 1; j++) o.I.push(k, k + j, k + j + 1); }, flip = v => [-v[0], v[1], v[2]];
      if (c.flat) {
        const [C0, C1, A0, Cs] = c.flat, t = lidG(1); for (const f of [v => v, flip]) { flat(1, [C0, C1, A0].map(f)); flat(1, [C1, Cs, A0].map(f)); for (const [a, b] of [[C1, A0], [Cs, A0], [C0, C1], [C1, Cs]]) t.beam(f(a), f(b), .06, 'frame'); } t.beam(C0, A0, .05, 'frame');
        rims.push([C0, C1, Cs, [0, 1.36, 4.85], flip(Cs), flip(C1)]); lids.push([1, [0, Cs[1], Cs[2]], 'aft', c.lids[0][3]]);
      } else for (const q of c.panes) for (const f of [v => v, flip]) { const l = q.map(f); flat(0, l); cuts.push(l.map(v => [v[0], v[2]])); rims.push(l); for (let i = 0; i < 4; i++) g.beam(l[i], l[(i + 1) % 4], .05, 'body'); }
      for (const [z, x = 0] of c.seats) stand.push([x, c.flat ? 1.2 : 1.52, z]);
    } else c.got.forEach((G0, gi) => {
      const S = G0.sec, z0 = S[0][0], zE = S[S.length - 1][0], sec = z => { let i = 1; while (i < S.length - 1 && S[i][0] < z) i++; const a = S[i - 1], b = S[i], t = U.clamp((z - a[0]) / (b[0] - a[0]), 0, 1); return [1, 2, 3, 4].map(e => (a[e] || 2) + ((b[e] || 2) - (a[e] || 2)) * t); };
      const on = (z, a, o = 0) => { const [y, w, h, e] = sec(z), s = Math.sin(a), k = Math.cos(a), p = 2 / e; return [(w / 2 + o) * Math.sign(s) * Math.abs(s) ** p, y + (h / 2 + o) * Math.sign(k) * Math.abs(k) ** p, z]; }, nor = (z, a) => { const [y, w, h, e] = sec(z), q = on(z, a), x = q[0] / (w / 2), v = (q[1] - y) / (h / 2), n = new V3(Math.sign(x) * Math.abs(x) ** (e - 1) / w, Math.sign(v) * Math.abs(v) ** (e - 1) / h, 0), d = .04, r = on(z + d, a), l = on(z - d, a); n.normalize(); n.z = -((r[0] - l[0]) * n.x + (r[1] - l[1]) * n.y) / (r[2] - l[2] || 1); return n.normalize(); };
      /* down to where it meets the skin */
      const memo = {}, sill = z => { const k = z.toFixed(3); if (memo[k] !== undefined) return memo[k]; let a = 0; for (; a < 2; a += .05) { const q = on(z, a); if (q[1] <= top(q[0], z)) break; } return memo[k] = a; };
      const shell = (za, zb, i, col, a0, a1) => {                            // a piece of the canopy: glass, or skin where it ends
        const n = Math.max(2, Math.round((zb - za) / .16)), m2 = 14, o = col ? null : pane(i), t = i ? lidG(i) : g; let pr = null; for (let j = 0; j <= n; j++) { const z = za + (zb - za) * j / n, s = Math.min(sill(z) + .06, 2.05), l = []; for (let k = 0; k <= m2; k++) { const a = U.lerp(a0 === undefined ? -s : a0 * s, a1 === undefined ? s : a1 * s, k / m2); l.push(o ? o.P.length / 3 : on(z, a)); if (o) { const q = on(z, a), v = nor(z, a); o.P.push(...q); o.N.push(v.x, v.y, v.z); hull.push(q); } }
          if (pr) for (let k = 0; k < m2; k++) if (o) o.I.push(pr[k], l[k], l[k + 1], pr[k], l[k + 1], pr[k + 1]); else t.quad(pr[k], pr[k + 1], l[k + 1], l[k], col, [0, sec(z)[0] - .2, z]); pr = l; }
      };
      const bow = (...q) => after(() => bow0(...q)), rail = (...q) => after(() => rail0(...q)), bow0 = (z, i, w = .07, a0, a1) => { const t = i ? lidG(i) : g, s = sill(z) + .05, n = 14; if (s < .3) return; for (let k = 0; k < n; k++) { const a = U.lerp(a0 === undefined ? -s : a0 * s, a1 === undefined ? s : a1 * s, k / n), b = U.lerp(a0 === undefined ? -s : a0 * s, a1 === undefined ? s : a1 * s, (k + 1) / n), y = sec(z)[0], q = [on(z - w / 2, a, .014), on(z - w / 2, b, .014), on(z + w / 2, b, .014), on(z + w / 2, a, .014)], r = [on(z - w / 2, a, -.02), on(z - w / 2, b, -.02), on(z + w / 2, b, -.02), on(z + w / 2, a, -.02)]; t.quad(...q, 'frame', [0, y - .3, z]); t.quad(...r, 'frame', [q[0][0] * 9, y + (q[0][1] - y) * 9 + 9, z]); t.quad(q[0], q[1], r[1], r[0], 'frame', [0, y, z + 9]); t.quad(q[3], q[2], r[2], r[3], 'frame', [0, y, z - 9]); } };
      const rail0 = (za, zb, i, e, w = .05) => { const t = i ? lidG(i) : g, n = Math.max(2, Math.round((zb - za) / .2)); for (let j = 0; j < n; j++) { const z = U.lerp(za, zb, j / n), y = U.lerp(za, zb, (j + 1) / n), a = e(z), b = e(y); if (a === null || b === null) continue; t.beam(on(z, a, -.002), on(y, b, -.002), w, 'frame', w); } };
      const L = c.lids || [], last = L.length ? L[L.length - 1][1] : c.aft || zE, ws = L.length ? c.ws || z0 : last, edge = s => z => s * sill(z);
      { const s = sill(z0) || .8, r = [0, sec(z0)[0] - .1, z0 + .5], cap = [on(z0, -s), on(z0, -s / 2), on(z0, 0), on(z0, s / 2), on(z0, s)], b = L.length && !c.ws ? lidG(1) : g; for (let k = 0; k < 4; k++) b.tri(cap[k], cap[k + 1], [0, top(0, z0) - .05, z0], 'frame', r); }
      if (ws > z0) { shell(z0, ws, 0); if (L.length) { bow(ws - .04, 0); for (const s of [-.42, .42]) rail(z0 + .05, ws - .05, 0, z => s * Math.min(1.5, sill(z)), .04); } else for (let k = 0; k < (c.posts || 0); k++) { const f = c.posts === 1 ? 0 : -.62 + 1.24 * k / (c.posts - 1); rail(z0 + .05, last - .1, 0, z => sill(z) < (c.heli ? .12 : .3) ? null : f * Math.min(1.5, sill(z)), c.pw || .045); } for (const s of [-1, 1]) rail(z0 + .05, ws, 0, edge(s), .05); }
      /* a solid roof over the glass: from, to, how far down the sides (1: to the sill) */
      for (const [a, b, f, q] of c.roof || []) if (q === gi) after(() => { const n = 5, m2 = 8, P = (z, k) => on(z, (k / m2 * 2 - 1) * f * sill(z), .02); for (let j = 0; j < n; j++) { const z = U.lerp(a, b, j / n), y = U.lerp(a, b, (j + 1) / n); for (let k = 0; k < m2; k++) g.quad(P(z, k), P(z, k + 1), P(y, k + 1), P(y, k), 'body', [0, sec(z)[0] - .3, z]); } });
      if (!L.length) for (const z of c.bows || []) if (z > z0 && z < zE) bow(z, 0);
      let id = 1; for (const [a, b, how, k] of L) {
        const gull = how === 'gull', mid = (a + b) / 2, sx = on(mid, sill(mid)), yb = on(b, sill(b))[1], at = how === 'aft' ? [0, yb, b] : how === 'fwd' ? [0, on(a + .3, sill(a + .3))[1], a] : how === 'side' ? sx : [0, on(mid, 0)[1], mid];
        for (const s of gull ? [1, -1] : [0]) { const h = s > 0 ? [0, 1] : s ? [-1, 0] : []; shell(a, b, id, null, ...h); bow(a + .035, id, .06, ...h); bow(b - .035, id, .08, ...h); for (const e of s ? [s] : [-1, 1]) rail(a + .02, b, id, edge(e), .055); if (s) rail(a, b, id, () => s * .04, .05); for (const z of c.bows || []) if (z > a && z < b) bow(z, id, .06); lids.push([id++, at, how, s < 0 ? -k : k]); }
        if (gull) rail(a, b, 0, () => 0, .05);
      }
      if (zE > last + .05) { shell(last, zE, 0, c.tail === 'glass' ? null : 'body'); if (c.tail === 'glass') bow(last + .04, 0); }
      /* a helicopter: where the glass stands higher than the skin a sill closes it underneath, and a wall at the back */
      if (c.heli) after(() => { const P = (z, e) => { const q = on(z, e * Math.min(sill(z), 1.75)); let t = -9; for (let x = q[0]; t < -5 && Math.abs(x) > .05; x *= .94) t = top(x, z); return [q, [q[0], t < -5 ? q[1] : Math.min(q[1], t - .05), z]]; }, n = Math.max(3, Math.round((zE - z0) / .2)), k = 10, s = sill(zE - .01), y = sec(zE)[0], f = top(0, zE) - .05; for (const e of [-1, 1]) for (let j = 0; j < n; j++) { const a = P(z0 + .02 + (zE - z0 - .03) * j / n, e), b = P(z0 + .02 + (zE - z0 - .03) * (j + 1) / n, e); g.quad(a[0], b[0], b[1], a[1], 'body', [0, a[1][1], a[0][2]]); } for (let j = 0; j < k; j++) { const a = on(zE, -s + 2 * s * j / k), b = on(zE, -s + 2 * s * (j + 1) / k); g.quad(a, b, [b[0], Math.min(b[1], f), zE], [a[0], Math.min(a[1], f), zE], 'body', [0, y, zE - 1]); } });
      /* the hole, as far back as the last seat */
      const mine = c.seats.filter(s => c.got.length < 2 || s[2] === gi), zs = mine.map(s => s[0]), hb = Math.min(Math.max(...zs) + .5, last - .08), R = [], Lf = []; wide.push(R); let za = z0 + .1; while (za < hb && on(za, 0)[1] - top(0, za) < .12) za += .05;
      for (let j = 0, n = Math.max(3, Math.round((hb - za) / .25)); j <= n; j++) { const z = U.lerp(za, hb, j / n), s = sill(z), x = Math.max(.12, Math.abs(on(z, Math.min(s, 1.57))[0]) * .9); R.push([x, top(x, z), z]); Lf.push([-x, top(-x, z), z]); if (j) cuts.push([[R[j - 1][0], R[j - 1][2]], [x, z], [-x, z], [-R[j - 1][0], R[j - 1][2]]]); }
      rims.push([...R, ...Lf.reverse()]); for (const [z, x = 0] of mine) { const e = sec(z), t = e[0] + e[2] / 2 * Math.max(0, 1 - (Math.min(.98, Math.abs(x) / (e[1] / 2))) ** e[3]) ** (1 / e[3]); stand.push([x, Math.min(t - .06, top(0, z) + .68), z]); }
    });
    /* cut the hole, then line it: walls down to the floor, all facing in */
    const floor = Math.max(Math.min(...stand.map(s => s[1])) - 1.2, ...stand.map(s => low(s[2]) + .1)); if (cuts.length) g.hole(cuts, floor); for (const f of late) f();
    for (const r of rims) { const n = r.length, mid = [0, floor, r.reduce((s, v) => s + v[2], 0) / n]; mid[0] = r.reduce((s, v) => s + v[0], 0) / n; for (let i = 0; i < n; i++) { const a = r[i], b = r[(i + 1) % n], A = [a[0], floor, a[2]], B = [b[0], floor, b[2]], o = [(a[0] + b[0]) - mid[0], floor + .3, (a[2] + b[2]) - mid[2]]; if (Math.hypot(a[0] - b[0], a[2] - b[2]) < .01) continue; g.quad(a, b, B, A, PIT.tub, o); g.tri(A, B, mid, PIT.floor, [mid[0], floor - 5, mid[2]]); } }
    /* furniture. One panel for each row of seats */
    const rows = new Map(); for (const s of stand) { if (!rows.has(s[2])) rows.set(s[2], []); rows.get(s[2]).push(s); chair(g, ...s, c); sitter(men, ...s, us, c); g.beam([s[0], Math.max(floor, s[1] - 1.2), s[2] - .42], [s[0] + .02, s[1] - .72, s[2] - .42], .035, PIT.hood); }
    for (const [z, l] of rows) { const rim = c.flat || c.panes ? .5 : top(0, z - .7), h = l[0][1], zp = z - .72, half = Math.min(9, ...wide.map(R => { const q = R.find(v => v[2] > zp - .15); return q && zp > R[0][2] - .3 ? q[0] : 9; })), w = Math.min(half * 2 - .06, l.length > 1 ? Math.abs(l[0][0]) * 2 + .7 : .56), y = Math.min(h - .24, Math.max(h - (c.heli ? .52 : .34), rim + .02), ...(c.heli ? hull.filter(q => Math.abs(q[2] - zp + .17) < .12 && Math.abs(q[0]) < w * .4).map(q => q[1] - .07) : [])); if (c.panes) continue; g.box(0, y - .24, zp, w, .44, .06, PIT.board); g.box(0, y, zp - .04, w * .94, .05, .26, PIT.hood, .9);
      for (const s of l) for (let i = 0; i < 6; i++) { const x = s[0] + (i % 3 - 1) * .15, v = y - .12 - (i / 3 | 0) * .15; g.box(x, v, zp + .034, .1, .1, .012, i % 3 === 1 && !i ? 0x4a5a50 : i === 1 && us ? 0x3f8f4c : 0x8d9593); g.box(x, v, zp + .042, .08, .08, .01, i === 1 && us ? 0x1f5a2a : 0x0b0d0d); }
      if (!c.heli && !c.posts) for (const s of [-1, 1]) { g.box(s * .24, h - .72, z - .15, .12, .12, .8, PIT.board); for (let i = 0; i < 4; i++) g.box(s * .24, h - .655, z - .42 + i * .15, .07, .01, .04, i % 2 ? 0xb9bfbd : 0xc0a02c); } }
    /* pieces, each from its own hinge */
    const glass = (o, at) => { if (!o || !o.I.length) return null; const e = new THREE.BufferGeometry(), n = o.P.length / 3, h = G.hex(tint[0]), C = new Float32Array(n * 4); for (let i = 0; i < n; i++) C.set([h[0], h[1], h[2], tint[1]], i * 4); e.setAttribute('position', new THREE.BufferAttribute(new Float32Array(o.P.map((v, i) => v - at[i % 3])), 3)); e.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(o.N), 3)); e.setAttribute('color', new THREE.BufferAttribute(C, 4)); e.setIndex(o.I); e.computeBoundingSphere(); e.shared = true; return e; };
    const solid = (b, at) => { if (!b.p.length) return null; for (let i = 0; i < b.p.length; i++) b.p[i] -= at[i % 3]; b.skinned(); b.t = Array(b.p.length / 3 * 2).fill(0); b.tile = g.tile; for (let i = 0; i < b.p.length / 3; i++) { b.t[i * 2] = b.p[i * 3]; b.t[i * 2 + 1] = b.p[i * 3 + 2] + at[2]; } const e = b.geo(); e.shared = true; return e; };
    m.pane = glass(panes[0], [0, 0, cg]); m.crew = solid(men, [0, 0, cg]);
    m.lids = lids.map(([i, at, how, k]) => ({ g: solid(lidG(i), at), pane: glass(panes[i], at), at: [at[0], at[1], at[2] - cg], how, k }));
    m.hull = hull;
  };
  /* how a lid sits, from closed (0) to open (1) */
  G.lidPose = (e, L, t) => { const a = U.smooth(0, 1, t) * L.k; e.rotation.set(L.how === 'aft' ? a : L.how === 'fwd' ? -a : 0, 0, L.how === 'side' ? -a : L.how === 'gull' ? a : 0); e.position.set(L.at[0], L.at[1] + (L.how === 'slide' ? Math.min(.1, a * .3) : 0), L.at[2] + (L.how === 'slide' ? a : 0)); };
  /* seen through only with the high graphics (G.fine): with the others it is dark and shiny, and hides an empty cockpit. Called by 14-main before every picture */
  G.panes = () => { const m = paneMat(), shut = G.fine() < 2; if (m.transparent === shut) { m.transparent = !shut; m.depthWrite = shut; SHUT.value = shut ? 1 : 0; } };
  G.paneMat = paneMat; G.hoodOf = T => (CAB[T.base] || {}).lids;
  /* the glass of an aircraft standing on the flight line, over the merged mesh of its body (parked) */
  G.glaze = (o, type, nv) => { const g = G.model(type, nv).parkedGlass(); if (g) { const e = new THREE.Mesh(g, paneMat()); e.renderOrder = 4; o.add(e); } return o; };
  const cache = {}, HINGED = new Set(['a4', 'mig17', 'a10', 'su25', 'b52', 'tu95', 'ac130', 'f117']);      // a tail plane with elevators; on the others the whole tail plane turns
  /* nv: the same aircraft in the Navy's white */
  G.model = (type, nv) => {
    const key = nv && type === 'f4' ? 'f4n' : G.W.iraq && G.TYPES[type].side === 'vp' ? type + 'q' : type, shape = G.TYPES[type].base; if (cache[key]) return cache[key];
    const T = G.TYPES[type], mk = (f, off = true, skip, skin) => { const g = new GB(); g.nv = nv; if (skin) { g.skinned(); if (skin === 1 && !T.heli) { g.half = off ? T.span / 2 : 7.5; g.slab = !HINGED.has(shape); } g.tile = 7.5 * U.clamp(Math.max(T.len, (T.span || 0) * .6) / 16, .8, 3); } if (off) g.oz = -T.cg; nat = T.nat || ''; f(g); nat = ''; const o = g.geo(skip); o.shared = true; return o; };      // tile: metres covered by one square of camouflage
    /* open: the airframe without its canopy, as the pilot sees it from the seat */
    T.notail = !T.heli && ['f117', 'b2', 's70', 'sr71'].includes(shape);      // the elevators are on the wing
    const c = CAB[shape], M0 = {}, m = cache[key] = Object.assign(M0, { body: mk(g => { if (c) g.cab = { take: c.take || [0], got: [], n: 0, bare: c.flat || c.panes }; SHAPE[shape](g); if (c) { c.got = g.cab.got; g.cab = null; fit(g, c, T, M0); } }, true, T.bay && ['bay'], 1) }, { gear: mk(g => { g.paint = metal(0xaaaaaa); gearOf(g, T); }, false) }); Object.defineProperty(m, 'open', { get() { return this._o || (this._o = mk(g => SHAPE[shape](g), true, T.bay ? ['glass', 'frame', 'bay'] : ['glass', 'frame', 'wiper'], 1)      /* wiper: from the seat it would stand in the middle of the view */); } });
    { const r = (T.big ? 1.15 : .72) / 2, G1 = {}; m.wheels = T.heli ? [] : legsOf(T).map(([x, z, k]) => ({ at: [x, r - T.gear, z], r, g: G1[k] || (G1[k] = mk(g => { g.paint = metal(0xaaaaaa); wheelOf(g, r, k); }, false)) })); }
    if (T.swing) { m.wingR = mk(SHAPE.f111wing, false, 0, 1); m.wingL = mk(g => { SHAPE.f111wing(g); const flip = (l, n) => { for (let i = 0; i < l.length; i += 3 * n) { for (const k of [0, n, 2 * n]) l[i + k] *= -1; for (let q = 0; q < n; q++) { const t = l[i + n + q]; l[i + n + q] = l[i + 2 * n + q]; l[i + 2 * n + q] = t; } } }; flip(g.p, 3); flip(g.t, 2); flip(g.v, 4); for (let i = 3; i < g.v.length; i += 4) if (g.v[i]) g.v[i]++; }, false, 0, 1); m.pivot = [2.05, .55, 12.3 - T.cg]; }
    if (T.hook) m.hook = mk(g => { const L = T.hook[2], n = 6; for (let i = 0; i < n; i++) g.beam([0, 0, L * i / n], [0, 0, L * (i + 1) / n], .11, i & 1 ? 0x15181a : 0xf4f4ee); g.box(0, .02, L, .34, .2, .26, 0x2a2d2f); }, false);      // striped, hinged under the tail
    if (T.props) m.prop = mk(g => { g.paint = metal(0xc6ccce); g.loft([[-1.1, 0, .1, .1], [-.5, 0, .75, .75], [.1, 0, 1.05, 1.05]], 8, 'body'); for (let i = 0; i < 4; i++) { const a = i / 4 * U.TAU, c = Math.cos(a), s = Math.sin(a), n = [-s, c]; const P = (r, w, z) => [c * r + n[0] * w, s * r + n[1] * w, z]; const B = T.pr || 2.75; for (const [q, z] of T.pr ? [[0, -.3]] : [[0, -.35], [.785, .05]]) { const C = Math.cos(a + q), S = Math.sin(a + q), K = (r, w, zz) => [C * r - S * w, S * r + C * w, zz]; g.quad(K(.4, -.13, z), K(B, -.17, z), K(B, .17, z + .12), K(.4, .13, z + .12), 'prop', [0, 0, z - 4]); g.quad(K(.4, -.13, z), K(B, -.17, z), K(B, .17, z + .12), K(.4, .13, z + .12), 'prop', [0, 0, z + 4]); } } }, false);
    if (T.heli) {
      /* hub, an arm and a grip for each blade, the blade itself: thin, a little twisted, hanging, with a yellow end (sweep: swept back). way: which way it turns */
      const [, , R, n] = T.heli.main, tr = T.heli.tail, whirl = way => mk(g => {
        g.paint = drab(0x2b2e2c); rod(g, [0, -.09, 0], [0, .1, 0], n === 2 ? .15 : .25, 'steel', 12); rod(g, [0, .1, 0], [0, .19, 0], n === 2 ? .1 : .17, 'steel', 10, .06); if (shape === 'huey') { rod(g, [0, .2, -1.3], [0, .2, 1.3], .025, 'steel', 6); for (const e of [-1, 1]) rod(g, [0, .2, e * 1.3], [0, .2, e * 1.44], .05, 'steel', 8); }
        for (let i = 0; i < n; i++) {
          const a = i / n * U.TAU, c = Math.cos(a), q = Math.sin(a), w = T.heli.w || (n === 2 ? .27 : .265), P = (r, k, h) => [c * r - q * k * way, h, q * r + c * k * way], r0 = n === 2 ? .95 : R * .15, dr = r => -.02 * r;
          rod(g, P(.1, 0, 0), P(r0 * .72, 0, dr(r0 * .72)), n === 2 ? .085 : .07, 'steel', 8); rod(g, P(r0 * .6, 0, dr(r0 * .6)), P(r0 * 1.06, 0, dr(r0)), .1, 0x3a3e3c, 8); if (n > 2) rod(g, P(r0 * .7, -.02, .01), P(r0 * .55, -.3, -.02), .03, 'steel', 6);      // arm, grip, lever of the pitch
          const S = [[r0, .55, 0], [r0 * 1.35, 1, 0], [R * .6, 1, 0], [R * .93, 1, 0], [R, T.heli.sweep ? .62 : 1, T.heli.sweep ? .24 : 0]];
          for (let j = 0; j < 4; j++) { const [u, k0, o0] = S[j], [v, k1, o1] = S[j + 1], e = (r, k, o, x, h) => P(r, o + x * w * k, dr(r) + h - x * .035 * (1 - r / R) - (x > 0 ? .012 : 0)), col = j === 3 ? 'tip' : 'prop'; for (const [h, ref] of [[1, [0, -9, 0]], [-1, [0, 9, 0]]]) { const M = h * .032 - .02; g.quad(e(u, k0, o0, -1, -.02), e(v, k1, o1, -1, -.02), e(v, k1, o1, -.4, M), e(u, k0, o0, -.4, M), col, ref); g.quad(e(u, k0, o0, -.4, M), e(v, k1, o1, -.4, M), e(v, k1, o1, 1, -.02), e(u, k0, o0, 1, -.02), col, ref); } }
        }
      }, false); m.rotor = whirl(1); if (T.heli.coax) m.rotor2 = whirl(-1);
      if (tr) m.tailR = mk(g => { g.paint = drab(0x2b2e2c); rod(g, [-.13, 0, 0], [.13, 0, 0], .13, 'steel', 9); for (const a of T.name === 'Mi-24' ? [0, 2.094, 4.189] : tr[5] ? [0, .96, Math.PI, Math.PI + .96] : tr[4] ? [0, 1, 2, 3].map(i => i * Math.PI / 2) : [0, Math.PI]) { const c = Math.cos(a), q = Math.sin(a), P = (r, k, h) => [h, c * r - q * k, q * r + c * k], W0 = tr[3] * .075; rod(g, P(.05, 0, .03), P(tr[3] * .24, 0, .03), .045, 'steel', 6); for (const [u, v, col] of [[.2, .9, 'prop'], [.9, 1, 'tip']]) { const r0 = u * tr[3], r1 = v * tr[3]; for (const e of [-1, 1]) g.quad(P(r0, -W0, .03), P(r1, -W0, .03), P(r1, W0, .05), P(r0, W0, .05), col, [e * 5, 0, 0]); } } }, false);
    }
    if (T.bay) {                                         // two doors hinged along the belly, a dark hold behind them
      const B = T.bay, z0 = B.z0 - T.cg, z1 = B.z1 - T.cg, pt = d => { const c = Math.cos(d * D), q = Math.sin(d * D), e = 2 / B.e; return [B.w / 2 * Math.sign(c) * Math.abs(c) ** e, B.y + B.h / 2 * Math.sign(q) * Math.abs(q) ** e]; }, H = pt(225), Mi = pt(255), top = B.y - .12, k = B.w / 2 - .08;
      /* outside they are skin like the belly around them, camouflage included: s, how far round the fuselage each edge is (see GB.loft) */
      m.doorL = mk(g => { const z0 = B.z0, z1 = B.z1, pm = metal(0x9aa09c), out = T.west ? 0x1f2225 : 0xb3b9bb; g.paint = (k, ...r) => k === 'bay' ? out : pm(k, ...r); const a = [0, 0], b = [Mi[0] - H[0], Mi[1] - H[1]], c = [-H[0] - .01, Mi[1] - H[1]], far = (p, r) => Math.hypot(p[0] - r[0], p[1] - r[1]), s = [-far(pt(75), pt(105)) / 2]; for (let d = 135; d <= 225; d += 30) s[0] -= far(pt(d), pt(d - 30)); s[1] = s[0] - far(a, b); s[2] = s[1] - far(b, c); const q = (p, r, col, dy, ref, u, v) => g.quad([p[0], p[1] + dy, z0, u], [r[0], r[1] + dy, z0, v], [r[0], r[1] + dy, z1, v], [p[0], p[1] + dy, z1, u], col, ref); q(a, b, 'bay', 0, [0, 9, 0], s[0], s[1]); q(b, c, 'bay', 0, [0, 9, 0], s[1], s[2]); q(a, b, 0x8f9a84, .05, [0, -9, 0], 0, 0); q(b, c, 0x8f9a84, .05, [0, -9, 0], 0, 0); for (let i = 1; i < 6; i++) { const z = U.lerp(z0, z1, i / 6); g.beam([.05, .02, z], [b[0], b[1] + .09, z], .06, 0x6f7867); g.beam([b[0], b[1] + .09, z], [c[0] - .05, c[1] + .09, z], .06, 0x6f7867); } }, true, 0, 1);
      m.hinge = [-H[0], H[1]];
      m.hold = mk(g => { const n = [0, top - .6, (z0 + z1) / 2], w = 0x59614f, fl = (a, b, c, d, col) => { g.quad(a, b, c, d, col, [n[0], n[1] + 90, n[2]]); }; const y0 = H[1]; g.quad([-k, top, z0], [k, top, z0], [k, top, z1], [-k, top, z1], 0x474e40, [0, 99, 0]); for (const e of [-1, 1]) { g.quad([e * k, top, z0], [e * k, top, z1], [e * -H[0], y0, z1], [e * -H[0], y0, z0], w, [e * 99, 0, 0]); } g.quad([-k, top, z0], [k, top, z0], [k, y0 - .2, z0], [-k, y0 - .2, z0], w, [0, 0, -99]); g.quad([-k, top, z1], [k, top, z1], [k, y0 - .2, z1], [-k, y0 - .2, z1], w, [0, 0, 99]); for (let i = 1; i < 5; i++) { const z = U.lerp(z0, z1, i / 5); g.beam([-k, top - .06, z], [k, top - .06, z], .1, 0x737c69); } for (const x of [-.31, .31]) g.beam([x * B.w / 3, top - .1, z0 + .2], [x * B.w / 3, top - .1, z1 - .2], .08, 0x8c9382); }, false);
    }
    m.parked = () => {                                   // one merged mesh for the flight line
      if (m._p) return m._p; const L = [[m.body], [m.gear], ...m.wheels.map(w => [w.g, w.at])]; if (m.wingR) { L.push([m.wingR, m.pivot]); L.push([m.wingL, [-m.pivot[0], m.pivot[1], m.pivot[2]]]); } if (m.prop) for (const p of T.props) L.push([m.prop, p]); if (m.rotor) { L.push([m.rotor, [0, T.heli.main[0], T.heli.main[1]]]); if (m.rotor2) L.push([m.rotor2, [0, T.heli.main[0] + T.heli.coax, T.heli.main[1]]]); if (m.tailR) L.push([m.tailR, T.heli.tail]); }
      for (const q of m.lids || []) if (q.g) { const e = new THREE.Object3D(); G.lidPose(e, q, 1); e.updateMatrix(); L.push([q.g.clone().applyMatrix4(e.matrix)]); }      // nobody on board and the canopy up
      const g = new THREE.BufferGeometry(); let n = 0; for (const q of L) n += q[0].attributes.position.count;
      const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Uint8Array(n * 4), A = new Float32Array(n * 4).fill(9), S = new Uint8Array(n * 4); let o = 0;
      for (const [q, off = [0, 0, 0]] of L) { const a = q.attributes, k = a.position.count; for (let i = 0; i < k; i++) for (let e = 0; e < 3; e++) P[(o + i) * 3 + e] = a.position.array[i * 3 + e] + off[e]; N.set(a.normal.array, o * 3); C.set(a.color.array, o * 4); if (a.aPaint) { A.set(a.aPaint.array, o * 4); S.set(a.aSkin.array, o * 4); } o += k; }
      g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('aPaint', new THREE.BufferAttribute(A, 4)); g.setAttribute('aSkin', new THREE.BufferAttribute(S, 4)); g.computeBoundingSphere(); g.shared = true; return m._p = g;
    };
    m.parkedGlass = () => {
      if (m._g !== undefined) return m._g; const L = []; if (m.pane) L.push(m.pane); for (const q of m.lids || []) if (q.pane) { const e = new THREE.Object3D(); G.lidPose(e, q, 1); e.updateMatrix(); L.push(q.pane.clone().applyMatrix4(e.matrix)); } if (!L.length) return m._g = null;
      const g = new THREE.BufferGeometry(), I = []; let n = 0; for (const q of L) { for (const i of q.index.array) I.push(i + n); n += q.attributes.position.count; } for (const [k, z] of [['position', 3], ['normal', 3], ['color', 4]]) { const a = new Float32Array(n * z); let o = 0; for (const q of L) { a.set(q.attributes[k].array, o); o += q.attributes[k].array.length; } g.setAttribute(k, new THREE.BufferAttribute(a, z)); } g.setIndex(I); g.computeBoundingSphere(); g.shared = true; return m._g = g;
    };
    return m;
  };

  /* ---------- air brakes: hinged plates, [x, y, z of the hinge, width, length, hinge axis, opening angle, belly/side normal] ---------- */
  const BRK = {
    f4: [[2, -.62, 1.4, 1.5, 1.1, 'x', .95], [-2, -.62, 1.4, 1.5, 1.1, 'x', .95]],
    f105: [[0, .74, 7.1, .95, 1.5, 'x', -.8], [0, -.74, 7.1, .95, 1.5, 'x', .8], [.76, 0, 7.1, .95, 1.5, 'y', .8], [-.76, 0, 7.1, .95, 1.5, 'y', -.8]],
    f111: [[0, -.82, -1.6, 1.7, 1.9, 'x', 1.05]],
    ac130: [], b52: [[9, 2.35, -1.2, 5.4, 1.5, 'x', -.8], [-9, 2.35, -1.2, 5.4, 1.5, 'x', -.8]],
    f5: [[.32, -.56, -.9, .46, .9, 'x', .8], [-.32, -.56, -.9, .46, .9, 'x', .8]],
    a4: [[.62, .1, 1.9, .7, 1.1, 'y', .85], [-.62, .1, 1.9, .7, 1.1, 'y', -.85]],
    mig17: [[.72, -.1, 2.1, .7, 1, 'y', .85], [-.72, -.1, 2.1, .7, 1, 'y', -.85]], huey: [], ah1: [], mi4: [], mi24: [], uh60: [], ah64: [], ka52: [], mi28: [],
    mig19: [[.76, -.3, 1.7, .55, 1, 'y', .85], [-.76, -.3, 1.7, .55, 1, 'y', -.85], [0, -.72, .6, .6, .9, 'x', .7]],
    mig21: [[.5, -.62, -2.7, .5, 1.1, 'x', .75], [-.5, -.62, -2.7, .5, 1.1, 'x', .75], [0, -.68, 1.2, .8, 1, 'x', .7]],
    sr71: [], f117: [], f16: [[.78, -.02, 4.4, .5, .8, 'x', .8], [-.78, -.02, 4.4, .5, .8, 'x', .8]], f15: [[0, .92, -1.8, 1, 2.2, 'x', -.7]], f18: [[0, .72, 1.6, .9, 1.3, 'x', -.9]], f35: [], f22: [], a10: [], su25: [], b2: [[21, .3, 8.6, 3.4, 1.4, 'x', -.7], [-21, .3, 8.6, 3.4, 1.4, 'x', -.7]], mig29k: [[0, .5, 3.4, .9, 1.4, 'x', -.8]], mig31: [[.62, -.66, -2.2, .7, 1.5, 'x', .8], [-.62, -.66, -2.2, .7, 1.5, 'x', .8]], su57: [], s70: [],
    tu95: [[10, .5, 4.2, 4.6, 1.3, 'x', -.75], [-10, .5, 4.2, 4.6, 1.3, 'x', -.75]],
    tu22: [[7, -.1, 7.4, 3, 1.2, 'x', -.75], [-7, -.1, 7.4, 3, 1.2, 'x', -.75]]
  };
  const bkc = {};
  G.airbrakes = type => bkc[type] || (bkc[type] = BRK[G.TYPES[type].base].map(([x, y, z, w, l, ax, max]) => { const g = new GB(), v = ax === 'y'; g.box(0, 0, l / 2, v ? .09 : w, v ? w : .09, l, 0xb0443a); g.box(v ? Math.sign(x) * .06 : 0, v ? 0 : Math.sign(max) * -.06, l / 2, v ? .04 : w * .96, v ? w * .96 : .04, l * .96, 0x8b8f8c); const o = g.geo(); o.shared = true; return { g: o, at: [x, y, z], ax: v ? new V3(0, 1, 0) : new V3(1, 0, 0), max: v ? max : max }; }));

  /* ---------- stores ---------- */
  const store = {};
  G.store = k => {
    if (store[k]) return store[k];
    const g = new GB(); g.paint = metal(0xdfe2de);
    const mis = (L, r, body, nose, f1, f2, fs) => {
      g.loft([[-L / 2, 0, .04, .04], [-L / 2 + L * .1, 0, r * 2, r * 2]], 6, nose); g.loft([[-L / 2 + L * .1, 0, r * 2, r * 2], [L / 2, 0, r * 2, r * 2]], 6, body, { back: 'dark' });
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, c = Math.cos(a), s = Math.sin(a), t = [-s, c, 0]; g.surf([[c * r, s * r, f1, L * .13, .03], [c * (r + fs[0]), s * (r + fs[0]), f1 + L * .1, L * .04, .02]], body, { t }); g.surf([[c * r, s * r, f2, L * .16, .03], [c * (r + fs[1]), s * (r + fs[1]), f2 + L * .08, L * .09, .02]], body, { t }); }
    };
    if (k === 'aim9') mis(2.95, .1, 0xeeeee6, 0x4a4f52, -1.05, 1, [.22, .3]);
    else if (k === 'k13') mis(2.85, .1, 0xc9cfcf, 0x4d5a50, -1.0, .95, [.22, .28]);
    else if (k === 'aim7') mis(3.7, .15, 0xf0efe8, 0xd9d6c8, -.55, 1.2, [.48, .34]);
    else if (k === 'aim9x') mis(3, .085, 0xc9cfd2, 0x3f4447, -.5, 1.15, [.1, .2]);
    else if (k === 'aim120') mis(3.65, .12, 0xd9ddde, 0xb9bfc0, -.2, 1.25, [.26, .3]);
    else if (k === 'r73') mis(2.9, .11, 0xe2e3dd, 0x33383a, -1, 1, [.2, .28]);
    else if (k === 'r77') mis(3.6, .13, 0xe6e7e2, 0xb8bcb6, -.1, 1.3, [.22, .32]);
    else if (k === 'kinzhal') {
      g.loft([[-3.75, 0, .04, .04], [-3.3, 0, .22, .22], [-2.2, 0, .6, .6], [-1.1, 0, .9, .9]], 12, 0x3a4145); g.loft([[-1.1, 0, .9, .9], [-.9, 0, .95, .95], [3, 0, .95, .95]], 12, 0xe4e6e1); g.loft([[3, 0, .95, .95], [3.3, 0, .9, .9], [3.85, 0, .7, .7]], 12, 0x9fa6a6, { back: 'dark' }); for (const z of [-.5, 1.6]) g.loft([[z, 0, .965, .965], [z + .07, 0, .965, .965]], 12, 0x5a6266);
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, c = Math.cos(a), s = Math.sin(a); g.surf([[c * .44, s * .44, 2.3, .95, .05], [c * .92, s * .92, 2.75, .45, .03]], 0xc9cdc8, { t: [-s, c, 0] }); }
    }
    else if (k === 'scalp' || k === 'scalpw') {          // square sides, a flat belly with the intake, the wings folded along the back; scalpw: in flight, with the wings out
      const c = 0x8d979b; g.loft([[-2.55, .02, .1, .1], [-2.4, .02, .28, .3, 2.4], [-1.9, 0, .46, .5, 3], [-1.2, 0, .5, .58, 4], [1.5, 0, .5, .58, 4], [2.2, .04, .4, .44, 3], [2.55, .06, .28, .3]], 12, c, { back: 'dark' }); g.loft([[-2.58, .02, .05, .05], [-2.46, .02, .24, .25, 2.4]], 10, 0x20282c); g.loft([[.2, -.3, .34, .1, 3], [.45, -.36, .36, .2, 3], [1.5, -.32, .3, .14, 3]], 8, 0x7b868a, { front: 'dark' });
      if (k === 'scalpw') for (const s of [-1, 1]) g.surf([[s * .2, .24, -.35, .62, .07], [s * 1.5, .24, .05, .42, .04]], c, { t: [0, 1, 0] }); else for (const s of [-1, 1]) g.box(s * .13, .31, .1, .2, .05, 1.5, 0x7b868a);
      for (const [x, y] of [[1, .7], [-1, .7], [1, -.55], [-1, -.55]]) g.surf([[x * .18, y * .3, 1.85, .5, .04], [x * .62, y * .95, 2.15, .3, .03]], c, { t: [-y, x, 0] });
    }
    else if (k === 'lodestar') mis(3.3, .14, 0x555c60, 0x1f2a2e, -.2, 1.25, [.4, .28]);
    else if (k === 'tow') mis(1.35, .085, 0x565c3e, 0x24282a, -.1, .45, [.1, .13]);
    else if (k === 'at2') mis(1.7, .1, 0x3f4436, 0x1d2022, -.35, .6, [.12, .16]);
    else if (k === 'agm114') mis(1.63, .09, 0x4a4f3c, 0x23282c, -.12, .55, [.08, .16]);
    else if (k === 'vikhr') mis(2.75, .066, 0x7a8479, 0x2a2f2e, -.9, 1, [.05, .08]);
    else if (k === 'ataka') mis(1.85, .068, 0x6f7a66, 0x2a2f2e, -.6, .6, [.05, .09]);
    else if (k === 'atas' || k === 'igla') mis(1.6, .04, k === 'igla' ? 0x6a7566 : 0x515a42, 0x22272a, -.5, .6, [.05, .07]);
    else if (k === 'strela' || k === 'chap') mis(2.4, .1, 0xd8d8cc, 0x5c5f55, -.8, .8, [.18, .2]);
    else if (k === 'agm62') { g.loft([[-1.7, 0, .16, .16], [-1.62, 0, .26, .26]], 8, 0x1d2a30, { front: 0x3d5a66 }); g.loft([[-1.62, 0, .26, .26], [-1.3, 0, .38, .38], [1.5, 0, .38, .38], [1.72, 0, .3, .3]], 8, 0xf2f1ea, { back: 'dark' }); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, c = Math.cos(a), s = Math.sin(a); g.surf([[c * .18, s * .18, -.35, 1.95, .04], [c * .58, s * .58, .85, .75, .03]], 0xf2f1ea, { t: [-s, c, 0] }); } }
    else if (k === 'kab500') { g.loft([[-1.52, 0, .2, .2], [-1.4, 0, .34, .34]], 10, 0x1d2a30, { front: 0x3d5a66 }); g.loft([[-1.4, 0, .34, .34], [-1.05, 0, .4, .4], [.7, 0, .4, .4], [1.25, 0, .3, .3], [1.52, 0, .24, .24]], 10, 0x8f9a92, { back: 'dark' }); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, c = Math.cos(a), s = Math.sin(a); g.surf([[c * .16, s * .16, -.95, .3, .03], [c * .34, s * .34, -.85, .18, .02]], 0xd9ddd6, { t: [-s, c, 0] }); g.surf([[c * .14, s * .14, .55, .95, .04], [c * .42, s * .42, .85, .62, .03]], 0xd9ddd6, { t: [-s, c, 0] }); } }
    else if (k === 'lau3') { g.loft([[-1.1, 0, .2, .2], [-.85, 0, .42, .42], [.8, 0, .42, .42], [1.05, 0, .3, .3]], 10, 0xe6e7df, { front: 'dark', back: 'dark' }); g.loft([[-.5, 0, .43, .43], [-.44, 0, .43, .43]], 10, 0x8c3b2e); }
    else if (k === 'hydra' || k === 's8') { const r = k === 's8' ? .52 : .4, c = k === 's8' ? 0x8b958f : 0x56604a; g.loft([[-.85, 0, r * .7, r * .7], [-.7, 0, r, r], [.65, 0, r, r], [.9, 0, r * .6, r * .6]], 12, c, { front: 'dark', back: 'dark' }); for (const z of [-.35, .3]) g.loft([[z, 0, r + .012, r + .012], [z + .05, 0, r + .012, r + .012]], 12, 0x3a403a); }      // today's pods: nineteen Hydra 70, twenty S-8
    else if (k === 's5') { g.loft([[-.95, 0, .14, .14], [-.72, 0, .42, .42], [.7, 0, .42, .42], [.95, 0, .3, .3]], 10, 0x8f9a92, { front: 'dark', back: 'dark' }); g.loft([[-.45, 0, .43, .43], [-.39, 0, .43, .43]], 10, 0x44504a); }      // the pod of the S-5 under a wing
    else if (k === 'rkt') mis(1.3, .055, 0x5c6147, 0x8c3b2e, .4, .5, [.05, .1]);
    else if (k === 'sam' || k === 'hawk') mis(k === 'sam' ? 9 : 5, .32, 0xe2e4dc, 0xb5503c, -1.6, 2.6, [.6, 1]);
    else {
      const big = k === 'nuke', gb = k.startsWith('gbu'), L = big ? 4.4 : k === 'gbu43' ? 9.1 : gb ? 3.7 : k === 'fab500' ? 2.8 : 2.4, r = big ? .42 : k === 'gbu43' ? .5 : gb ? .24 : k === 'fab500' ? .28 : .2, col = big ? 0xcfd2cc : k[0] === 'f' ? 0x6d7470 : gb ? 0x7c8589 : 0x59633f;
      g.loft([[-L / 2, 0, .06, .06], [-L * .34, 0, r * 1.7, r * 1.7], [-L * .1, 0, r * 2, r * 2], [L * .16, 0, r * 1.9, r * 1.9], [L / 2, 0, r * .6, r * .6]], 8, col, big ? { front: 0xb8332c } : {});
      if (big) g.loft([[-L * .52, 0, .06, .06], [-L * .36, 0, r * 1.72, r * 1.72]], 8, 0xb8332c); else if (k !== 'fab250' && k !== 'fab500') g.loft([[-L * .3, 0, r * 1.84, r * 1.84], [-L * .26, 0, r * 1.94, r * 1.94]], 8, 0xe0b92e);
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, c = Math.cos(a), s = Math.sin(a); g.surf([[c * r * .4, s * r * .4, L * .24, L * .27, .03], [c * r * 1.55, s * r * 1.55, L * .32, L * .2, .02]], col, { t: [-s, c, 0] }); }
    }
    const o = g.geo(); o.shared = true; return store[k] = o;
  };
  /* parachute for retarded bombs and ejected crews */
  G.chute = () => { if (store.ch) return store.ch; const g = new GB(), n = 8; for (let i = 0; i < n; i++) { const a = i / n * U.TAU, b = (i + 1) / n * U.TAU, P = (t, r, y) => [Math.cos(t) * r, y, Math.sin(t) * r], c = i % 2 ? 0xf2efe4 : 0xe08a3c; g.quad(P(a, 1, 0), P(b, 1, 0), P(b, .7, .55), P(a, .7, .55), c, [0, -.4, 0]); g.tri(P(a, .7, .55), P(b, .7, .55), [0, .75, 0], c, [0, -.4, 0]); g.beam(P(a, 1, 0), [0, -1.9, 0], .02, 0xd8d4c8); } const o = g.geo(); o.shared = true; return store.ch = o; };
}
