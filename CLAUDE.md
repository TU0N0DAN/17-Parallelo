# 17° Parallelo

Gioco di volo 3D (scenari Vietnam e Iraq) in Three.js 0.160, script semplici senza build. Si gioca su iPhone. Rispondi in italiano, breve, senza emoji.

Tutti i testi che si vedono nel gioco sono in inglese (commenti e questa guida restano in italiano): i testi nuovi vanno scritti in inglese.

## Come lavorare
- Leggi solo i file che servono: usa la mappa qui sotto e `grep`. Le righe sono lunghissime: tagliale (`| cut -c1-400`), non stampare file interi.
- Non toccare quello che non viene chiesto. Prova veloce, solo su ciò che è cambiato. Niente sotto-agenti.
- Deve restare uguale con l'iPhone dritto e con l'app girata, senza tagli.
- Non dire "provato su iPhone": qui si prova solo in simulazione.

## Regole fisse del gioco
- Niente scritte "aggancio/agganciato".
- Niente barra né scritte di rotazione al decollo, niente "porta su il muso", "carrello giù" o "guida camera".
- Dei nemici si mostra solo la distanza, mai il modello. Eccezione: la riga di abbattimento ("F-4 -> MiG-21").
- Su nemici e obiettivi a terra niente riquadri né sagome (unica eccezione: per l'USAF in Guerra una stella a 5 punte, sempre gialla, accanto alla distanza dell'obiettivo della battaglia, `star` in 12-hud; niente frecce speciali): solo la distanza, in giallo gli obiettivi da distruggere e in rosso i nemici in volo e chi spara da terra (quello scelto più grande). Obiettivi a terra (`ground` in 12-hud): nome e distanza solo entro 5 nm (`NEAR`); quello della battaglia (la stella) ha stella e distanza da ogni distanza, il nome solo entro 5 nm; con l'SR-71 nella stratosfera quelli che vede, solo la distanza. Mai frecce verso gli obiettivi a terra, neanche con il LOCK del radar GND. Aerei alleati e nemici: solo la distanza e solo quando sono nell'inquadratura (`others`), mai frecce. Alleati in blu pieno (`BLUE`); in multiplayer anche il nickname, solo dei giocatori veri. La base alleata (nome e croce, `home`) si vede solo girando la visuale verso di lei, mai la freccia. Il punto dove va un'arma guidata è una crocetta.
- Distanze dei nemici: piccole e in rosso pieno (`FOE` in 12-hud), diverso dal rosso degli avvisi (`RED`). Aeroporti, portaerei e città alleate in verde (`home`, `strip`, `H.gmap`); gli aerei alleati restano blu. Rosso e blu pieni e luminosi, mai rosso chiaro o blu chiaro.
- Avvisi MISSILE, PULL UP, BANK ANGLE e STALL in basso (`low` in `warnings`): sotto l'aereo da fuori, sopra il cruscotto in cabina.
- Flare: ogni coppia ha 1 possibilità su 5 di ingannare un missile a calore.
- Il tempo scorre (`W.daylight(G.time)` in 03-world): 15 minuti di sole e 15 di luna; l'anno scelto dà l'ora di partenza. Luci notturne da `uNight`, sempre lette a ogni fotogramma.
- Dal menu pausa "Cambia aereo" (13-ui `change`): altro aereo dello stesso schieramento e partenza, la guerra continua.
- Fuori dal limite della mappa l'aereo gira indietro da solo (`turnBack`) e compare OUT OF COMBAT ZONE per 4 secondi (`G.outT`).
- Portata del radar: MiG-21 20 km, MiG-29K e Su-57 35 km (`G.RADAR.mig`), con il tasto Range 35, 20, 10 km, OFF (`G.ranges`). Gli AIM-120 e R-77 del giocatore con un bersaglio si vedono sul radar (rombo bianco).
- Niente AAA né SAM di uno schieramento vicino alla base dell'altro (`W.FAR`, 10 km; 6 km dalle LZ, `behind` in 05-sites): stanno intorno agli obiettivi, dal lato da cui arriva il nemico (`guard`). Anche le colonne di camion restano dal loro lato del fronte.
- A-10 (USAF) e Su-25 (Iraq), solo scenario Iraq: LGB, JDAM, bomba TV (AGM-62 sull'A-10, KAB-500T `kab500` sul Su-25, uguali), cannone da 30 mm esplosivo (`G30` in 04-models, `ex` raggio delle schegge, `shell` in 09-weapons).
- Il riquadro della camera (laser e TV) sta a sinistra del RWR, grande quanto il radar; sotto il RWR LOCK (tondo), SELECT, MODE, Range e WEAP in verticale; VIEW nell'angolo in basso a sinistra, sotto la manetta. Il valore di MODE si legge solo nel radar.
- BORE: niente scansione, riga verde ferma al centro e nessun contatto sul radar (`inBore` in 11-game, `sweep` in 12-hud); si vede solo il bersaglio preso con LOCK.
- Radar aereo: la riga di scansione e le linee dei contatti si inclinano quanto l'aereo; le doppie barre (orizzonte artificiale) ruotano del doppio, stesso verso.
- Nei testi del gioco: "AAA" per mitragliatrici e cannoni antiaerei, "SAM" per i missili da terra (mai "contraerea" o "batteria").
- SAM radar in gruppi (3, mai più di 5) intorno a un radar GBR (`kind: 'gbr'`, `sam()` in 05-sites), distruttibile: scansiona e fa LOCK solo lui, i lanciatori usano il suo bersaglio (`g.radar`) e senza di lui non sparano e il missile in volo perde la guida. Sul radar a 360 gradi, di terra compaiono solo i GBR (non ZSU). Gli Strela e Chaparral (a calore) sono indipendenti.
- SAM (S-75 e HAWK, `G.AA.sam`, `samLook` in 09-weapons): scansione da 15 km, LOCK da 9,2 km (6 km se il giocatore ha il radar spento), lancio solo dopo 3 secondi di LOCK. Le montagne interrompono scansione, LOCK e guida del missile in volo (`G.groundSees`).
- RWR, il cerchio dei radar che ti vedono (`rwrStep` in 11-game): ogni radar che scansiona, nemico o alleato, ha il suo tempo: una linea ogni 3 secondi, visibile 2, angolo fermo, con il blip RWR SCAN ALARM (`audio/rwr-scan-alarm.wav`). Chi è in LOCK resta fisso e lampeggia. Cerchi e punti dei missili non cambiano. Niente basi alleate sul RWR.
- MiG-21: al posto del radar a 360 gradi (HUD e cabina) l'SPO-10 (`spoOn` in 12-hud): 4 spie intorno alla sagoma, otto settori, nessuna distanza né cerchi o puntini dei missili. Giallo/arancio lento ricerca lontana/vicina, rosso lento LOCK, rosso veloce missile radar; i missili a calore non compaiono. Suoni: RWR SCAN ALARM e MIGLOCK.
- La visuale resta dove la lascia il giocatore.
- Scie (`fx.missileTrail`): missili da terra scia bianca continua per tutto il volo; missili aria-aria scia bianca solo i primi 4 secondi (6 quelli contro il suolo); razzi non guidati fumo nero.
- Niente frecce per i missili in arrivo (resta solo la scritta con la distanza).
- Il mondo non finisce: oltre il limite il terreno continua senza obiettivi; il limite fa solo tornare indietro gli aerei.
- Rifornimento solo atterrando.
- Gli elicotteri non hanno radar. Il loro autopilota tiene inclinazione e manetta; i razzi vanno dritti lungo l'asse.
- Portaerei "Yankee Station" per gli aerei, "LHA Carrier" e le LZ Alpha, Bravo e Charlie solo per gli elicotteri.
- SR-71: segna solo i bersagli a terra (obiettivi in giallo, contraerea in rosso), mai gli aerei, solo con l'SR-71 nella stratosfera (`G.STRATO`, 17.000 m) e dentro il suo ground radar (`recon` in 14-main). Ha 30 LGM.
- Quota massima di ogni aereo da Wikipedia (`CEIL` in 04-models, `T.ceil`).
- Ground radar (`T.gscope`) solo su SR-71, F-111 e B-2: SELECT e LOCK sugli obiettivi a terra. Con LOCK e bombe non guidate (F-111 e B-2): mirino a due cerchi sempre rosso (`raid` in 12-hud), linea verde verticale e triangolini. Con l'autopilota l'aereo va da solo sul bersaglio (`autoFly`) e compare la linea verde orizzontale. Sgancia sempre il giocatore, quando i triangolini si toccano. Misure prese dagli screenshot di riferimento: verticale sulla x del bersaglio, orizzontale a `.17 * sqrt(1 + t / 9)` del raggio (t = secondi allo sgancio), triangolini dello stesso colore; il mirino resta fino a 7 secondi dopo lo sgancio (`past`).
- F-111: il mirino rosso a due cerchi c'è sempre, con qualsiasi arma scelta e anche senza LOCK (al posto della croce del cannone); con le armi su OFF nessun mirino. Linee e triangolini solo come sopra.
- Calcolo dello sgancio: `G.assist` (formula chiusa) sulla posizione tenuta dall'INS e corretta dal radar GND (`G.ins`, `navStep`); senza eco l'INS tiene 4 secondi.
- Autopilota degli aerei: l'imbardata comanda il rollio (`A.rb` in `autoFly`), al massimo 45 gradi, senza staccarlo; lasciata, le ali tornano dritte piano.
- Tempeste: disturbano radar, radar GND e laser (`G.meteo.through`, `G.meteo.jam`).
- Gittata (`run` in `G.WPN`): 25 nm AIM-7, AIM-120 e R-77; 5 nm AIM-9X e R-73; 5 nm + 2 km (11,3 km) AIM-9 e K-13; 20 km LGM. Poi il motore si spegne e cadono. AIM-120 e R-77 senza bersaglio ne cercano uno da soli; quelli del giocatore prendono anche gli alleati.
- IRNV (visione notturna verde), FLIR (bianco e nero) e HEAT (blu e arancio) su F-117, B-2, A-10, Su-25, AC-130, SR-71 e Tu-22 (`nv` in 04-models, `tube` e `uHot` in 14-main).
- Guerra a battaglie (`G.war`, `WAR`/`judge`/`renew` in 11-game). Ogni battaglia ha un obiettivo a terra estratto tra quelli in piedi oltre la linea (mai la città, mai la colonna accanto alla base USAF, entro 10 km; diverso dal precedente). L'USAF la vince distruggendolo, VPAF/Iraq abbattendo un solo B-52 (Iraq: AC-130, `G.vip`). Poi "New Battle in 5 sec". Ciò che è distrutto resta distrutto, anche AAA e SAM; il sorteggio è solo tra quelli ancora in piedi; se non ne resta nessuno se ne ricostruisce uno solo, quello estratto (`rebuild`).
- Fine della guerra: con 3, 5 o 10 battaglie vinte (scelta toccando ancora "Guerra" nel menu, `cfg.war`) l'USAF può distruggere Gia Lâm/Baghdad, gli altri la base aerea USAF (hangar e torre-radar). Prima sono indistruttibili (`G.locked`); sulla mappa GPS sempre segnati: `G.prime`.
- Storia della battaglia (`tale`, `WHY`, `G.onBrief` in 13-ui, chiamata da `orders`): tre schede `#story` (dentro `#log`, sotto i messaggi) una alla volta a ogni battaglia, per i due schieramenti; non fermano il gioco, senza tasti, passano da sole. Un obiettivo nuovo vuole la sua riga in `WHY`.
- B-52 e AC-130 in Guerra non decollano mai da terra: partono in volo sopra la base USAF (`over52`), anche quello del giocatore, a ogni battaglia. Se non c'è, ne arriva uno nuovo lì. I caccia-bombardieri USA del computer colpiscono solo AAA e SAM.
- Portaerei e LHA affondate restano tali fino a fine guerra: spariscono dalle partenze.
- AC-130 (`T.broad`): cannoni a sinistra, vista "Cannoni" fissa sul punto a terra ma solo dentro un cono di 90 gradi in tutto sul lato sinistro (`G.gunCone`; se l'aereo gira la camera aspetta al bordo e poi torna sul punto), Auto gira intorno al punto mirato quando lo si preme, che poi resta fermo (`gunner`, `G.orbit`, `G.fireShell`), tutti esplosivi: obice da 105 a 5/10 dell'atomica e Bofors da 40 a 2,5/10 (`col` in `G.WPN`), fumo a sfera e non a colonna (`fx.sphere`); cannone da 25 mm come il 30 mm di A-10 e Su-25 (`G30`). Valgono anche per il computer (scelta di Vincenzo).
- JDAM e AGM-62 esplodono a 3/10 dell'atomica, le LGB e gli LGM a 2/10 (stessa potenza), la MOAB a 6/10, senza fungo: colonna di fumo (`col` in `G.WPN`, `fx.tower`). Il danno arriva con l'onda d'urto, dopo l'impatto.
- LGB (ex GBU-27, chiave `gbu27`; `laser: 1`, F-117, B-2, A-10 e Su-25, `T.laser`): segue solo un punto illuminato, dal tasto LASER (`#b-des`, `G.designate`, `p.lz`) o dal LOCK a terra di un SR-71 alleato (`G.spots`, `G.glint`); se la luce si spegne cade come una Mk 82.
- Laser Guided Missile, LGM (chiave `lodestar`, `cam: 1`; F-117, B-2, SR-71 e Tu-22, 30 colpi): missile a motore guidato dalla camera (`G.camAim`): al LOCK del LASER se c’è (sull'SR-71 anche al LOCK del radar GND, `G.gndLock`), altrimenti al punto della camera. La camera si segue in tempo reale solo a tutto schermo; usciti, il missile va all'ultimo punto puntato (`m.aim`). Con un LGM selezionato o in volo la camera resta dove lasciata (`G.pod.held`), anche nel riquadro piccolo. Il suono di lock e il tasto fuoco rosso solo con un LOCK vero (laser o radar GND), non per il solo fatto di averlo scelto.
- LGM in volo: sul punto dove va una X rosso chiaro (`PALE`, `lockX` in 12-hud) con sotto LOCK. Gittata 20 km di percorso (`run`), poi motore spento e caduta balistica come una bomba non guidata.
- Camera laser (F-117, B-2, SR-71, Tu-22, A-10 e Su-25; con la bomba TV scelta il riquadro è quello TV, `G.tvHas`; `G.pod`, `G.podView`, `podStep`, vista `laser`): si apre toccando il riquadro, si chiude toccandolo ancora o con VIEW. Gira a 360 gradi, mai oltre 75 gradi dalla verticale della pancia (assi dell'aereo). Oltre i 75 gradi o con un ostacolo in mezzo (`podWhy`) il laser si spegne subito.
- Bombe TV (AGM-62 su A-4 e A-10, KAB-500T su Su-25): nessuna scelta automatica del bersaglio. Camera fissa in avanti lungo il muso; toccando il riquadro (o lo schermo sul pannello in cabina) prende tutto lo schermo (vista `tv`, `G.tvView`) e il punto toccato (`G.tap`, `G.tvTap`, `p.tvp`) è dove va la bomba; senza un punto toccato va al centro della camera al momento dello sgancio (`G.tvAim`).
- JDAM (chiave `gbu31`) e MOAB (`gps: 1`; F-117 e B-2; solo JDAM su F/A-18, A-10 e Su-25): coordinate dalla mappa (tasto GPS/INS, `G.openMap`, `G.setGps`, `H.gmap`), dentro la zona verde (`G.reach`: velocità, direzione, quota). GPS disturbato e deriva inerziale in `m.nav`. Non inseguono mai chi si muove.
- Sulle armi in volo solo il nome (LGM, LGB, JDAM A), mai il pallino né altre scritte.
- JDAM e MOAB: il punto scelto è verde e si chiama ZONE A (`G.ZONE`, `G.setGps`); la lettera avanza solo se ci sono bombe in volo, altrimenti riparte da A. Le bombe prendono la lettera: JDAM A, A2, A3 (`G.zoneTag`, `m.tag`, `m.zone`). Se il punto esce dalla portata nessun avviso; premendo fuoco si riapre la mappa.
- Auto con la camera laser a tutto schermo: l'aereo gira intorno al punto guardato in quel momento (`circle` e `G.auto.ring` in 11-game), con poca inclinazione e timone per restare nei 75 gradi.
- Motore colpito in volo: nessuna scritta MAYDAY in alto (resta solo quella in cabina), allarme sonoro e luci rosse. Gli aerei non si controllano più: rollio al massimo a destra o a sinistra, 50% e 50% (`mdRoll`, `limp` in 08-plane).
- Mappa GPS: obiettivi in giallo solo entro 5 km (in pianta), l'obiettivo della battaglia sempre (la città quando si può distruggere); in verde gli aeroporti alleati e, per gli aerei di marina, la Yankee Station.
- WEAP via da un LGM lascia la camera (`G.camDrop`). Niente popup per missile a calore sprecato, "Carrello su", "CARRELLO...", "Motore in avviamento", "Motore spento", "Avviamento: x%" (resta "IN MOTO x%"), per le armi su OFF, per i 150 km/h, per il carrello lasciato fuori sugli aerei o il consiglio sull'aereo durante il decollo, per la barriera del suono, per "Cannone pronto" o per il bersaglio trovato da AIM-120 e R-77. Autopilota: "Auto ON" e "Auto OFF". Radar: "RADAR LOCK LOST".
- Maniglie EJECT attaccate al bordo alto (`--e`): i fili si vedono solo tirandole.
- JDAM e MOAB: nessun suono di aggancio né della mappa; suona solo la scelta del punto.
- Suoni registrati da Vincenzo (`FILE` in 07-audio, file in `audio/`): HEATSEEKER cerca, HEATSEEK LOCK preso, MAYDAY motore colpito, MIGLOCK aerei non USA presi da un radar, RWR LOCK ALARM USA aereo USA preso da un radar, in loop per tutto il tempo del lock anche con il missile in volo, RWR MISSILE ALARM USA una sola volta per missile (`once`), mai in loop, e solo per i missili diretti al giocatore: quando compare il cerchio del lancio sul RWR (`l.to`) o quando un aereo lancia un missile radar contro il giocatore USA. I lanci contro altri non compaiono sul RWR. MISSILE WARNING (il bip sintetizzato, insieme alla scritta MISSILE x nm): solo con il missile entro 3 nm, accelera mentre si avvicina.
- Altri suoni registrati: LAUNCH 1 o 2 a caso per i missili aria-aria degli aerei (ripuliti dal ronzio HEATSEEKER), MISSILE LASER per l'LGM (si sgancia e accende il motore dopo 0,5 secondi), HEATSEEKER DEAD dal lancio di un missile a calore con bersaglio agganciato fino all'impatto (o finché lo perde; intanto HEATSEEK LOCK tace), fischio delle bombe del giocatore tranne LGB, JDAM e bombe TV (`whistle` in 07-audio): solo `fischio-loop.wav` in loop, Web Audio, 12 voci al massimo passate a caso tra le bombe in aria, tono `scarto * 0.5^caduta` (dallo sgancio al suolo), volume `0.3 / radice(voci)` per la vicinanza alla bomba (pieno accanto, zero a 1 km, `near` e `HEAR`: oltre non si sente e non occupa una voce); formula di Vincenzo, non cambiarla. AIRBORNE quando la portaerei ti lancia. PULL UP in loop per tutto l'allarme (`G.pullUp`): `pullup-usaf` (PULL UP NEW) per USAF, `pullup-mig` per VPAF e Iraq. FLARE MIG / FLARE USA in loop con 3 secondi di pausa insieme al MISSILE WARNING, EJECT MIG in loop con 2 secondi di pausa durante il MAYDAY (pause in `PAUSE`), GEAR WARNING MIG in loop da quando si arriva alla velocità limite con il carrello fuori finché non si preme GEAR per chiuderlo (tace anche a terra o sotto il 90% del limite): i tre "MIG" su tutti gli aerei VPAF e Iraq. LOCK F-16 (solo F-16) e LOCK MIG (VPAF e Iraq) una volta al LOCK radar su un aereo (`A.radarLock`); solo F-16: TWS LOCK in loop finché il LOCK tiene, sostituito da TWS LAUNCH in loop mentre un AIM-120 vola verso il bersaglio in LOCK, senza la nota sintetizzata. RWR MISSILE MIG una volta quando sul RWR di un aereo VPAF/Iraq compare il cerchio di un lancio da terra (non sul MiG-21, che ha l'SPO-10). MISSILE LAUNCH VOICE MIG a ogni R-77 del giocatore. WARNING F-16 una volta a ogni danno a comandi o motore, su tutti gli aerei USAF (`A.broken`). Questi file si ricavano dagli originali con `strumenti/allarmi.py`.
- Avvisi vocali (07-audio `update`), USAF / VPAF e Iraq: BANK ANGLE USA / AOA MIG con la scritta BANK ANGLE, al posto di PULL UP, finché resta (`G.bankAngle`: PULL UP con più di 100 gradi di inclinazione; elicottero capovolto sotto 110 m che scende); STALL USA / STALL MIG in loop per tutto lo stallo; ALT USA / ALT MIG una volta quando scendendo compare GND (`G.GND`, 500 m dal suolo); TRAFFIC USA / TRAFFIC MIG una volta quando un altro aereo in volo, alleato o nemico, arriva a meno di 100 m (di nuovo solo dopo essersi allontanato oltre 150 m). FLARESHOT a ogni flare del giocatore.
- Decollo graduale (`carry`, `off` in 08-plane): il muso si alza con inerzia, l'aereo sale solo di quanto la portanza supera il peso (può riappoggiarsi sulle ruote), e in 6 secondi (8 i grandi) dopo il distacco, o entro 60 m di quota, comandi, spinta e traiettoria passano dal suolo al volo normale.
- Tasto GEAR: solo la scritta GEAR, verde fuori, rosso chiuso, giallo in movimento (`data-g`).
- Ruote: mai dentro il terreno né l'asfalto (`W.skin` in 03-world: spessore delle superfici asfaltate, compreso in `W.ground`), rimbalzano e girano con la velocità (`wheels` in 08-plane); poco attrito sull'asfalto (`W.skin`), molto su erba e sabbia (`paved` in `roll`).
- All'apertura del sito: "Game updated at new version" o "Game already at latest version" (offline.js).
- Il radar perde il contatto sotto 150 m dal livello del mare, non dal suolo (`G.LOW`, `G.inClutter`).
- Bomba TV in volo: nessun riquadro sul punto, né a tutto schermo né nel riquadro piccolo.
- La barra della guerra appare solo quando un B-52, un AC-130, la città (Gia Lâm, Baghdad) o la base aerea USAF vengono danneggiati: mostra le battaglie vinte, o quanto resta di città e base quando si possono distruggere.

## Dove sta cosa (js/, tutto appeso a `G`; `G.U` matematica, `G.W` mondo, `G.fx` effetti)
| File | Contenuto |
|---|---|
| 00-stage | schermo, rotazione a telefono dritto, unità `--u` |
| 02-gfx | luci, materiali, costruttore dei modelli |
| 03-world | mappa dal seme (oltre la griglia continua in `outer()`, senza obiettivi), `W.BASE` (us Nakhon Phanom, vp Vinh, gl Gia Lâm), basi, piste, anni `G.YEARS`; **scenario Iraq: gli anni con `iraq: 1`, `W.iraq`, nomi in `THEATRE`** |
| 04-models | **`G.WPN` armi, `G.TYPES` aerei (prestazioni, carico `wpn`), `TOP` velocità massime**, `G.FLEET` (Vietnam) e `G.GULF` (Iraq), modelli 3D |
| 05-sites | città, ponti, basi, portaerei, contraerea, strade |
| 06-fx, 07-audio | effetti; suoni |
| 06b-meteo | **tempeste** (`G.meteo`): di sabbia con tornado in Iraq, tifoni con fulmini e tornado in Vietnam. Posizioni dal seme e da `G.time` (uguali in multiplayer). Volume nella nebbia degli shader (`G.GLSL_STORM`, `uStorm0/1`); il tornado danneggia solo l'aereo del giocatore |
| 08-plane | volo: `fly` aerei, `hover`/`loose` elicotteri (assistito/libero), `roll` a terra, cavi e catapulta; `MOUNT` posizione delle armi; danni |
| 09-weapons | proiettili, missili, flare, bombe, antiaerea |
| 09b-pilots, 10-ai | espulsione e soccorsi; piloti del computer |
| 11-game | partenze (`G.spawnPlayer`), radar LOCK/SCAN/BORE, ground radar (`G.mapSees`, `G.assist`), punteggio e vittoria, comandi (`heliHands`), autopilota, telecamere, `G.sim` |
| 12-hud, 12a-cockpit, 12b-gyro | HUD, radar, ground radar (`mapOn`, `raid`); cabina (F-111, SR-71 e MiG-21 disegnate da foto in `ART`); giroscopio |
| 13-ui | menu, stick e pulsanti, tastiera, messaggi, testi di aiuto |
| 13b-net | **multiplayer online** (`G.net`): elenco dei server, ingresso, pacchetti 15 volte al secondo. Chi tiene il server fa girare la guerra; se esce, mette in pausa o sparisce (12 secondi di silenzio) il server passa a chi sta giocando (`N.rest`, `hand`, `promote`, `demote`, `follow`; `G.adopt` e `G.takeWar` in 11-game), se non gioca nessuno si chiude e si riapre quando chi lo teneva riprende (`N.dormant`); ognuno decide cosa colpisce, il proprietario calcola il danno. Aerei degli altri: `p.mirror`, persone `p.human`. Elenco e ingresso passano da broker MQTT pubblici (`BROKERS`, funzionano anche con VPN); poi collegamento diretto con `lib/trystero.min.js` (0.27.0) se le reti lo permettono, se no la partita resta sul broker. Solo sul sito: nell'artifact il tasto Online rimanda al sito |
| 14-main | ciclo principale, aereo nel menu, bersagli a terra segnati con l'SR-71, visione notturna |

Avanti è -z, nord è -z. Se cambia un comando, aggiorna anche i testi di aiuto in 13-ui.

## Prova
`node --check js/FILE.js`, poi `node strumenti/prova.js wide caso.js foto.png` (e `tall` se cambia lo schermo). Esempio di `caso.js`:
`const p = start('tu', 'volo', 'vp'); run(5); return [p.type, p.alive, p.wpn.map(w => w.k + ' ' + w.n)]`

Multiplayer: `node strumenti/prova-rete.js caso.js [foto]` apre due o più telefoni finti collegati tra loro. Se aggiungi un'arma o un oggetto che si muove o fa danni, deve passare anche da `G.net` (vedi `fired`, `dropped`, `EV` in 13b-net).

## Aggiornare le due copie (sempre tutte e due)
I file in `js/`, `css/` e `audio/` sono identici nelle due copie. `index.html` è diverso: non copiarlo dall'una all'altra, ripeti la modifica a mano.
1. **Sito** (https://tu0n0dan.github.io/17-Parallelo/, P maiuscola): `python3 strumenti/versione.py`, commit e push su `main`. Senza lo script i telefoni non scaricano la versione nuova. Online dopo circa un minuto.
2. **Artifact** (slug `37d786ac-004f-4dd4-bda8-2ed2ecfbf330`, mai crearne uno nuovo): `get_artifact` per la versione attuale, poi `publish_files` con `base_version` e i soli file cambiati di `js/`, `css/`, `audio/`. Non caricarci `lib/`, `fonts/`, `icone/`, `sw.js`, `offline.js`, `manifest.webmanifest`.

Sul telefono: aprire con la rete, aspettare qualche secondo, chiudere del tutto e riaprire. L'icona non va rifatta.

Il repository è pubblico: niente dati personali. Se cambia la struttura o una regola, aggiorna questa guida.
