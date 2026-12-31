# Da lanciare dopo ogni modifica al gioco: aggiorna elenco dei file e numero di versione in sw.js, se no i telefoni restano alla versione vecchia
import base64, hashlib, json, os, re, struct
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
D = ('audio', 'css', 'fonts', 'icone', 'js', 'lib'); T = ['index.html', 'manifest.webmanifest', 'offline.js']
fs = sorted(T + [os.path.join(a, f).replace(os.sep, '/') for d in D for a, _, b in os.walk(d) for f in b if not f.startswith('.')])
v = hashlib.sha256(b''.join(open(f, 'rb').read() for f in fs)).hexdigest()[:10]
s = open('sw.js').read()
s, n = re.subn(r"const V = '.*?', FILES = \[.*?\];", lambda m: "const V = 'p17-%s', FILES = %s;" % (v, json.dumps(['./'] + [f for f in fs if f != 'index.html'])), s)
assert n == 1
open('sw.js', 'w').write(s); print(v, len(fs), 'file')

# pc/suoni.js: le stesse registrazioni di audio/ dentro uno script. Aprendo index.html con un doppio clic il browser non lascia leggere i .wav, uno script si'. Dal sito non viene mai caricato, percio' non e' nell'elenco di sw.js
def suono(f):
    b = open(f, 'rb').read(); p, t = 12, b''
    while p + 8 <= len(b):
        n = struct.unpack('<I', b[p + 4:p + 8])[0]
        if b[p:p + 4] in (b'fmt ', b'data'): t += b[p:p + 8 + n + (n & 1)]
        p += 8 + n + (n & 1)
    return base64.b64encode(b'RIFF' + struct.pack('<I', 4 + len(t)) + b'WAVE' + t).decode()
os.makedirs('pc', exist_ok=True)
with open('pc/suoni.js', 'w') as o: o.write('window.SUONI = ' + json.dumps({f[:-4]: suono('audio/' + f) for f in sorted(os.listdir('audio')) if f.endswith('.wav')}, indent=0) + ';\n')
print('pc/suoni.js', os.path.getsize('pc/suoni.js') // 1024, 'KB')
