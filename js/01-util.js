'use strict';
/* Shared namespace and small maths helpers. Every other script hangs off G. */
const G = window.G = { U: {}, net: {}, stage: window.STAGE, planes: [], missiles: [], bombs: [], structs: [] };
{
  const U = G.U;
  U.TAU = Math.PI * 2;
  U.D2R = Math.PI / 180;
  U.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  U.lerp = (a, b, t) => a + (b - a) * t;
  U.smooth = (a, b, x) => { const t = U.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  U.damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
  U.rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
  U.pick = a => a[Math.random() * a.length | 0];
  U.wrap = a => { a = (a + Math.PI) % U.TAU; return (a < 0 ? a + U.TAU : a) - Math.PI; };
  U.rng = seed => () => {
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  /* value noise */
  const H = U.hash = (x, y) => {
    let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0;
    h = Math.imul(h ^ h >>> 13, 1274126177);
    return ((h ^ h >>> 16) >>> 0) / 4294967296;
  };
  U.noise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = H(xi, yi), b = H(xi + 1, yi), c = H(xi, yi + 1), d = H(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  U.fbm = (x, y, o = 4) => {
    let s = 0, a = .5, n = 0;
    for (let i = 0; i < o; i++) { s += a * U.noise(x + i * 17.3, y - i * 9.1); n += a; a *= .5; x *= 2.03; y *= 2.03; }
    return s / n;
  };
  /* distance from a point to a polyline [[x,z],...] */
  U.polyDist = (pts, x, z) => {
    let best = 1e18;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1];
      const t = U.clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1);
      const ex = a[0] + dx * t - x, ez = a[1] + dz * t - z, d = ex * ex + ez * ez;
      if (d < best) best = d;
    }
    return Math.sqrt(best);
  };
  /* Catmull-Rom resampling of a polyline */
  U.spline = (p, n) => {
    const out = [];
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
      for (let k = 0; k < n; k++) {
        const t = k / n, t2 = t * t, t3 = t2 * t;
        out.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3)));
      }
    }
    out.push(p[p.length - 1].slice());
    return out;
  };
  U.fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, TX(',', '.'));
  /* per-viewer preferences; storage may be missing or throw */
  U.load = (k, d) => { try { const v = localStorage.getItem('p17-' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } };
  U.save = (k, v) => { try { localStorage.setItem('p17-' + k, JSON.stringify(v)); } catch (e) { /* private mode */ } };
}
