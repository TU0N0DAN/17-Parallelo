# Dalle registrazioni di Vincenzo ricava i file di audio/: AIRBORNE (decollo dalla portaerei), PULL UP per l'USAF e per VPAF/Iraq, FLARE, EJECT, GEAR WARNING, LOCK, TWS, RWR MISSILE MIG, voce dell'R-77, WARNING F-16 e STINGER, taglio dei silenzi e volume.
# fischio-loop.wav (bombe) e' il file originale, copiato com'e'. Uso: python3 strumenti/allarmi.py CARTELLA (con airborne.wav, pullup-new.wav, pullup-mig.wav, flare-mig.wav, flare-usa.wav, eject-mig.wav, gear-mig.wav, lock-f16.wav, lock-mig.wav, rwr-missile-mig.wav, launch-voice-mig.wav, warning-f16.wav, stinger.wav, sam-mig.wav, brk-mig.wav, eng-dmg-mig.wav, gear-dmg-mig.wav, hydro-mig.wav, fire-mig.wav, fuel-out-mig.wav, lowfuel-mig.wav, fire-usa.wav, gwarn-mig.wav, sonic-new.wav, tws-lock.wav, tws-launch.wav a 22050 Hz mono)
import numpy as np, os, sys, wave
H = lambda f: os.path.exists(os.path.join(I, f + '.wav'))      # si lavorano solo i file presenti nella cartella
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio'); I = sys.argv[1]
def rd(f):
    w = wave.open(os.path.join(I, f)); return np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768, w.getframerate()
def wr(f, x, sr, top):
    x = x * top / np.abs(x).max(); w = wave.open(os.path.join(A, f), 'w'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((x * 32767).astype(np.int16).tobytes()); w.close(); print(f, round(len(x) / sr, 2), 's, rms', round(float(np.sqrt((x ** 2).mean())), 3))
def fade(x, a, b):
    x = x.copy(); x[:a] *= np.linspace(0, 1, a); x[-b:] *= np.linspace(1, 0, b); return x
if H('pullup-new'): x, sr = rd('pullup-new.wav'); n = int(.24 * sr); wr('pullup-usaf.wav', np.concatenate([fade(x[n:], 60, 200), x[:n] * 0]), sr, .9)      # PULL UP NEW: la pausa dell'inizio va in fondo, cosi' il suono parte subito e il giro resta uguale
if H('pullup-mig'): x, sr = rd('pullup-mig.wav'); wr('pullup-mig.wav', x, sr, .9)      # gia' un giro esatto: 11 volte 1,44 s
if H('airborne'): x, sr = rd('airborne.wav'); wr('airborne.wav', fade(x[int(.055 * sr):], 200, int(.3 * sr)), sr, .85)
# voci: solo il taglio dei silenzi; le pause tra un giro e l'altro (3 s FLARE, 2 s EJECT) le mette 07-audio (PAUSE)
for f, a, b in (('flare-mig', 0, 2.36), ('flare-usa', .38, 2.6), ('eject-mig', 0, 2.42), ('gear-mig', 0, 2.95), ('alt-mig', 0, 2.9), ('alt-usa', 0, 1.7), ('aoa-mig', 0, 3.8), ('bank-angle-usa', .37, 1.88), ('traffic-mig', 0, 1.65), ('traffic-usa', 0, 1.2), ('flareshot', 0, 1.9)):
    if not H(f): continue
    x, sr = rd(f + '.wav'); wr(f + '.wav', fade(x[int(a * sr):int(b * sr)], 60, 300), sr, .9)
for f, g, a, b in (('lock-f16', 'lock-f16', .09, 1.25), ('lock-mig', 'lock-mig', 0, 2.6), ('rwr-missile-mig', 'rwr-missile-mig', .28, 1.95), ('launch-voice-mig', 'missile-launch-mig', .04, 2.4), ('warning-f16', 'warning-f16', 0, .978), ('stinger', 'stinger-mig', .035, 2.42)):
    if not H(f): continue
    x, sr = rd(f + '.wav'); wr(g + '.wav', fade(x[int(a * sr):int(b * sr)], 40, 300), sr, .9)
# voci dei guai sugli aerei russi (1/1/2027), dagli m4a di Vincenzo: via il decimo di secondo muto in testa e in coda, cosi' partono subito
for f, a, b in (('sam-mig', .03, 2.5), ('brk-mig', .09, 2.49), ('eng-dmg-mig', .09, 2.98), ('gear-dmg-mig', .09, 2.69), ('hydro-mig', .09, 3.59), ('fire-mig', .09, 2.84), ('fuel-out-mig', .09, 3.71), ('lowfuel-mig', .09, 3.86), ('fire-usa', .27, 2.74), ('gwarn-mig', .045, 1.545)):
    if not H(f): continue
    x, sr = rd(f + '.wav'); wr(f + '.wav', fade(x[int(a * sr):int(b * sr)], 40, 300), sr, .9)
# boom sonico nuovo (2/1/2027): la registrazione di Vincenzo intera, al posto di quella del 31/12/2026
if H('sonic-new'): x, sr = rd('sonic-new.wav'); wr('sonic-boom.wav', fade(x, 8, 800), sr, .98)
# BRK USA e OVERG USA (2/1/2027): registrazioni stereo a 24 bit, portate a mono; di BRK via il silenzio in testa e in coda
for f, a, b in (('brk-usa', .2, 1.3), ('overg-usa', 0, 1.02)):
    if not H(f): continue
    w = wave.open(os.path.join(I, f + '.wav')); sr, c = w.getframerate(), w.getnchannels(); d = np.frombuffer(w.readframes(w.getnframes()), np.uint8).reshape(-1, 3).astype(np.int32)
    x = (((d[:, 0] | d[:, 1] << 8 | d[:, 2] << 16) << 8) >> 8).reshape(-1, c).mean(1) / 8388608; wr(f + '.wav', fade(x[int(a * sr):int(b * sr)], 40, 200), sr, .9)
# TWS: suonano in loop; il giro si chiude dove l'onda somiglia di piu' all'inizio, con una dissolvenza di 20 ms
for f, a, b in (('tws-lock', 2.4, 3.3), ('tws-launch', 1.1, 1.62)):
    if not H(f): continue
    x, sr = rd(f + '.wav'); n = int(.02 * sr); h = x[:n]
    c = [(np.dot(x[i:i + n], h) / (np.linalg.norm(x[i:i + n]) * np.linalg.norm(h) + 1e-9), i) for i in range(int(a * sr), int(b * sr))]; k, e = max(c); t = np.linspace(0, 1, n)
    y = x[:e].copy(); y[:n] = x[:n] * t + x[e:e + n] * (1 - t); wr(f + '.wav', y, sr, .9); print('  chiusura', round(float(k), 3))

# STALL: in loop. USA: tre giri uguali da 2,0333 s, basta il taglio esatto. MIG: suono continuo, la fine sfuma nell'inizio per 40 ms
if H('stall-usa'): x, sr = rd('stall-usa.wav'); wr('stall-usa.wav', fade(x[:int(6.1 * sr)], 40, 100), sr, .9)
if H('stall-mig'): x, sr = rd('stall-mig.wav'); n = int(.04 * sr); e = len(x) - n; t = np.linspace(0, np.pi / 2, n); y = x[:e].copy(); y[:n] = x[:n] * np.sin(t) + x[e:] * np.cos(t); wr('stall-mig.wav', y, sr, .9)

# PULL UP nuovi (dicembre 2026): USA come PULL UP NEW, la pausa dell'inizio va in fondo; MIG un giro esatto, com'e'
if H('pull-up-usa'): x, sr = rd('pull-up-usa.wav'); n = int(.22 * sr); wr('pullup-usaf.wav', np.concatenate([fade(x[n:], 60, 200), x[:n] * 0]), sr, .9)
if H('pull-up-mig'): x, sr = rd('pull-up-mig.wav'); wr('pullup-mig.wav', x, sr, .9)
# GBREATH e BREATH (31/12/2026): la stessa registrazione divisa in due, durante il blackout e dopo. Vanno in loop: la fine sfuma nell'inizio per 50 ms (e BREATH perde il silenzio in fondo), senza scatti ne' buchi. Lo stesso guadagno per tutti e due: tra loro resta il volume scelto da Vincenzo
for f, e in (('gbreath', 22), ('breath', 8.34)):
    if not H(f): continue
    x, sr = rd(f + '.wav'); n = int(.05 * sr); x = x[:int(e * sr)]; k = len(x) - n; t = np.linspace(0, np.pi / 2, n); y = x[:k].copy(); y[:n] = x[:n] * np.sin(t) + x[k:] * np.cos(t); wr(f + '.wav', y, sr, 1.05 * np.abs(y).max())
# BINGO (2/1/2027): carburante scarso sugli aerei occidentali; da stereo a mono, via il silenzio in coda. sonic-boom-1.wav e' il boom del 31/12/2026, com'era
if H('bingo'): w = wave.open(os.path.join(I, 'bingo.wav')); sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, w.getnchannels()).mean(1) / 32768; wr('bingo-usa.wav', fade(x[:int(1.37 * sr)], 1, 300), sr, .9)
