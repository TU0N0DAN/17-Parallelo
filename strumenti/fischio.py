# Dai tre fischi registrati (strumenti/suoni/bomb-1..3.wav) ricava audio/bomb-fall.wav: tono fermo e volume uguale, da ripetere in loop senza stacchi.
# Il tono lo fa scendere il gioco mentre la bomba cade (whistle in 07-audio). Uso: python3 strumenti/fischio.py
import numpy as np, wave, os
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio'); F = 2000; X = .18
# file, da, a (secondi), tono all'inizio e alla fine del pezzo (Hz)
CUT = [(1, .4, 1.4, 2175, 1740), (2, .7, 1.6, 2190, 1740), (3, .3, 1.3, 2040, 1690)]
seg = []
for i, a, b, f0, f1 in CUT:
    w = wave.open(os.path.join(A, '..', 'strumenti', 'suoni', f'bomb-{i}.wav')); sr = w.getframerate(); d = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768
    t = np.arange(int(a * sr), int(b * sr)) / sr; ph = np.concatenate([[0], np.cumsum(f0 * (f1 / f0) ** ((t - a) / (b - a)) / F / sr)])[:-1]    # tempo nuovo in cui il tono e' sempre F
    y = np.interp(np.arange(0, ph[-1], 1 / sr), ph, d[int(a * sr):int(b * sr)])
    e = np.sqrt(np.convolve(y ** 2, np.hanning(int(.16 * sr)) / np.hanning(int(.16 * sr)).sum(), 'same')); seg.append(y / np.maximum(e, 1e-3))
n = int(X * sr); up = np.sin(np.linspace(0, np.pi / 2, n)); out = np.zeros(sum(map(len, seg)) - n * len(seg)); p = 0
for s in seg:
    s = s.copy(); s[:n] *= up; s[-n:] *= up[::-1]; np.add.at(out, (p + np.arange(len(s))) % len(out), s); p += len(s) - n
out *= .7 / np.abs(out).max(); w = wave.open(os.path.join(A, 'bomb-fall.wav'), 'w'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((out * 32767).astype(np.int16).tobytes()); w.close(); print(round(len(out) / sr, 2), 's')
