# Da lanciare dopo ogni modifica al gioco: aggiorna elenco dei file e numero di versione in sw.js, se no i telefoni restano alla versione vecchia
import hashlib, json, os, re
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
D = ('audio', 'css', 'fonts', 'icone', 'js', 'lib'); T = ['index.html', 'manifest.webmanifest', 'offline.js']
fs = sorted(T + [os.path.join(a, f).replace(os.sep, '/') for d in D for a, _, b in os.walk(d) for f in b if not f.startswith('.')])
v = hashlib.sha256(b''.join(open(f, 'rb').read() for f in fs)).hexdigest()[:10]
s = open('sw.js').read()
s, n = re.subn(r"const V = '.*?', FILES = \[.*?\];", lambda m: "const V = 'p17-%s', FILES = %s;" % (v, json.dumps(['./'] + [f for f in fs if f != 'index.html'])), s)
assert n == 1
open('sw.js', 'w').write(s); print(v, len(fs), 'file')
