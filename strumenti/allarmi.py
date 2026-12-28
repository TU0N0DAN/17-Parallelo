# Dalle registrazioni di Vincenzo ricava i file di audio/: AIRBORNE (decollo dalla portaerei), PULL UP per l'USAF e per VPAF/Iraq, FLARE, EJECT e GEAR WARNING, taglio dei silenzi e volume.
# fischio-loop.wav (bombe) e' il file originale, copiato com'e'. Uso: python3 strumenti/allarmi.py CARTELLA (con airborne.wav, pullup-new.wav, pullup-mig.wav, flare-mig.wav, flare-usa.wav, eject-mig.wav, gear-mig.wav a 22050 Hz mono)
import numpy as np, os, sys, wave
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio'); I = sys.argv[1]
def rd(f):
    w = wave.open(os.path.join(I, f)); return np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768, w.getframerate()
def wr(f, x, sr, top):
    x = x * top / np.abs(x).max(); w = wave.open(os.path.join(A, f), 'w'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((x * 32767).astype(np.int16).tobytes()); w.close(); print(f, round(len(x) / sr, 2), 's, rms', round(float(np.sqrt((x ** 2).mean())), 3))
def fade(x, a, b):
    x = x.copy(); x[:a] *= np.linspace(0, 1, a); x[-b:] *= np.linspace(1, 0, b); return x
x, sr = rd('pullup-new.wav'); n = int(.24 * sr); wr('pullup-usaf.wav', np.concatenate([fade(x[n:], 60, 200), x[:n] * 0]), sr, .9)      # PULL UP NEW: la pausa dell'inizio va in fondo, cosi' il suono parte subito e il giro resta uguale
x, sr = rd('pullup-mig.wav'); wr('pullup-mig.wav', x, sr, .9)      # gia' un giro esatto: 11 volte 1,44 s
x, sr = rd('airborne.wav'); wr('airborne.wav', fade(x[int(.055 * sr):], 200, int(.3 * sr)), sr, .85)
# voci: solo il taglio dei silenzi; le pause tra un giro e l'altro (3 s FLARE, 2 s EJECT) le mette 07-audio (PAUSE)
for f, a, b in (('flare-mig', 0, 2.36), ('flare-usa', .38, 2.6), ('eject-mig', 0, 2.42), ('gear-mig', 0, 2.95)):
    x, sr = rd(f + '.wav'); wr(f + '.wav', fade(x[int(a * sr):int(b * sr)], 60, 300), sr, .9)
