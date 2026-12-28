// Escultura por campo de distância: primitivas suaves -> malha -> simplificação -> pesos de osso.
import { MeshoptSimplifier } from 'meshoptimizer';

export const V = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: a => Math.hypot(a[0], a[1], a[2]),
  norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
};
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const smin = (a, b, k) => { if (k <= 0) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
export const smax = (a, b, k) => -smin(-a, -b, k);

// Cone redondo (a, b, ra, rb) com escala anisotrópica opcional s
export function cone(a, b, ra, rb, o = {}) {
  const s = o.s || [1, 1, 1], m = Math.min(...s);
  const A = [a[0] / s[0], a[1] / s[1], a[2] / s[2]], B = [b[0] / s[0], b[1] / s[1], b[2] / s[2]];
  const ba = V.sub(B, A), l2 = V.dot(ba, ba), rr = ra - rb, a2 = l2 - rr * rr, il2 = 1 / l2;
  const d = (x, y, z) => {
    const px = x / s[0] - A[0], py = y / s[1] - A[1], pz = z / s[2] - A[2];
    const yy = px * ba[0] + py * ba[1] + pz * ba[2], zz = yy - l2;
    const qx = px * l2 - ba[0] * yy, qy = py * l2 - ba[1] * yy, qz = pz * l2 - ba[2] * yy;
    const x2 = qx * qx + qy * qy + qz * qz, y2 = yy * yy * l2, z2 = zz * zz * l2;
    const k = Math.sign(rr) * rr * rr * x2;
    if (Math.sign(zz) * a2 * z2 > k) return (Math.sqrt(x2 + z2) * il2 - rb) * m;
    if (Math.sign(yy) * a2 * y2 < k) return (Math.sqrt(x2 + y2) * il2 - ra) * m;
    return ((Math.sqrt(x2 * a2 * il2) + yy * rr) * il2 - ra) * m;
  };
  const wa = a, wb = V.sub(b, a), wl = V.dot(wb, wb) || 1;
  return { d, t: (x, y, z) => clamp(((x - wa[0]) * wb[0] + (y - wa[1]) * wb[1] + (z - wa[2]) * wb[2]) / wl), k: .2, ...o };
}
export function elip(c, r, o = {}) {
  const [cx, cy, cz] = c, rx = o.rx || 0, co = Math.cos(rx), si = Math.sin(rx);
  return {
    d: (x, y, z) => {
      const px = x - cx, y0 = y - cy, z0 = z - cz, py = y0 * co + z0 * si, pz = -y0 * si + z0 * co;
      const k0 = Math.hypot(px / r[0], py / r[1], pz / r[2]), k1 = Math.hypot(px / (r[0] * r[0]), py / (r[1] * r[1]), pz / (r[2] * r[2]));
      return k1 < 1e-9 ? -Math.min(...r) : k0 * (k0 - 1) / k1;
    }, t: () => .5, k: .2, ...o
  };
}
export function caixa(c, h, r, o = {}) {
  const rx = o.rx || 0, co = Math.cos(rx), si = Math.sin(rx);
  return {
    d: (x, y, z) => {
      const y0 = y - c[1], z0 = z - c[2], py = y0 * co + z0 * si, pz = -y0 * si + z0 * co;
      const qx = Math.abs(x - c[0]) - h[0] + r, qy = Math.abs(py) - h[1] + r, qz = Math.abs(pz) - h[2] + r;
      return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
    }, t: () => .5, k: .2, ...o
  };
}

// Malha por surface nets em grade densa, avaliando só os blocos perto da superfície
export function malhar(f, min, max, h, margem = 0) {
  const nx = Math.ceil((max[0] - min[0]) / h) + 1, ny = Math.ceil((max[1] - min[1]) / h) + 1, nz = Math.ceil((max[2] - min[2]) / h) + 1;
  const G = new Float32Array(nx * ny * nz).fill(9), id = (i, j, k) => i + nx * (j + ny * k), S = 8;
  for (let k0 = 0; k0 < nz; k0 += S) for (let j0 = 0; j0 < ny; j0 += S) for (let i0 = 0; i0 < nx; i0 += S) {
    const c = f(min[0] + (i0 + S / 2) * h, min[1] + (j0 + S / 2) * h, min[2] + (k0 + S / 2) * h);
    if (Math.abs(c) > S * h * 1.25 + margem) { if (c < 0) for (let k = k0; k < Math.min(nz, k0 + S); k++) for (let j = j0; j < Math.min(ny, j0 + S); j++) G.fill(-9, id(i0, j, k), id(Math.min(nx, i0 + S) - 1, j, k) + 1); continue; }
    for (let k = k0; k < Math.min(nz, k0 + S); k++) for (let j = j0; j < Math.min(ny, j0 + S); j++) for (let i = i0; i < Math.min(nx, i0 + S); i++)
      G[id(i, j, k)] = f(min[0] + i * h, min[1] + j * h, min[2] + k * h);
  }
  const pos = [], idx = [], mapa = new Int32Array(nx * ny * nz).fill(-1);
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], v = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const b = id(i, j, k); let m = 0;
    for (let c = 0; c < 8; c++) { v[c] = G[b + (c & 1) + (c >> 1 & 1) * nx + (c >> 2) * nx * ny]; if (v[c] < 0) m |= 1 << c; }
    if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, n = 0;
    for (const [a, c] of E) {
      if ((m >> a & 1) === (m >> c & 1)) continue;
      const t = v[a] / (v[a] - v[c]);
      x += (a & 1) + t * ((c & 1) - (a & 1)); y += (a >> 1 & 1) + t * ((c >> 1 & 1) - (a >> 1 & 1)); z += (a >> 2) + t * ((c >> 2) - (a >> 2)); n++;
    }
    mapa[b] = pos.length / 3; pos.push(min[0] + (i + x / n) * h, min[1] + (j + y / n) * h, min[2] + (k + z / n) * h);
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const b = id(i, j, k), s = G[b] < 0;
    if (s !== G[b + 1] < 0) quad(mapa[b - nx - nx * ny], mapa[b - nx * ny], mapa[b], mapa[b - nx], !s);
    if (s !== G[b + nx] < 0) quad(mapa[b - 1 - nx * ny], mapa[b - 1], mapa[b], mapa[b - nx * ny], !s);
    if (s !== G[b + nx * ny] < 0) quad(mapa[b - 1 - nx], mapa[b - nx], mapa[b], mapa[b - 1], !s);
  }
  return { pos: new Float32Array(pos), idx: new Uint32Array(idx) };
}
export function gradiente(f, x, y, z, e) {
  return V.norm([f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)]);
}
export async function simplificar(m, alvoTris, erro = .02) {
  await MeshoptSimplifier.ready;
  const [r, e] = MeshoptSimplifier.simplify(m.idx, m.pos, 3, Math.min(m.idx.length, alvoTris * 3), erro, []);
  const novo = new Map(), pos = [], idx = new Uint32Array(r.length);
  r.forEach((a, i) => { let n = novo.get(a); if (n === undefined) { n = pos.length / 3; novo.set(a, n); pos.push(m.pos[a * 3], m.pos[a * 3 + 1], m.pos[a * 3 + 2]); } idx[i] = n; });
  return { pos: new Float32Array(pos), idx, erro: e };
}
export function oclusao(f, p, n, passo) {
  let o = 0, w = 1;
  for (let i = 1; i <= 5; i++) { const h = passo * i; o += w * Math.max(0, h - f(p[0] + n[0] * h, p[1] + n[1] * h, p[2] + n[2] * h)) / h; w *= .72; }
  return clamp(1 - o * .42);
}

// Construtor de peças explícitas (chifres, garras, espinhos, tubos, lâminas, painéis)
export class Pecas {
  constructor() { this.pos = []; this.nor = []; this.dad = []; this.osso = []; this.peso = []; this.idx = []; }
  get n() { return this.pos.length / 3; }
  vert(p, nr, dad, w) {
    this.pos.push(...p); this.nor.push(...nr); this.dad.push(...dad);
    const o = [0, 0, 0, 0], q = [0, 0, 0, 0]; w.slice(0, 4).forEach(([b, x], i) => { o[i] = b; q[i] = x; });
    this.osso.push(...o); this.peso.push(...q); return this.n - 1;
  }
  // tubo ao longo de pontos; raio r(t); achatamento [sx, sy]; anéis de crescimento
  tubo(pts, r, lados, dad, pesos, o = {}) {
    const N = pts.length, base = this.n, up0 = o.up || [0, 1, 0];
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1), T = V.norm(V.sub(pts[Math.min(N - 1, i + 1)], pts[Math.max(0, i - 1)]));
      let S = V.cross(up0, T); if (V.len(S) < .05) S = V.cross([1, 0, 0], T); S = V.norm(S); const U = V.cross(T, S), R = r(t);
      for (let j = 0; j <= lados; j++) {
        const a = j / lados * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), ax = o.ax || 1, ay = o.ay || 1;
        const off = V.add(V.mul(S, c * R * ax), V.mul(U, s * R * ay)), nn = V.norm(V.add(V.mul(S, c / ax), V.mul(U, s / ay)));
        this.vert(V.add(pts[i], off), nn, typeof dad === 'function' ? dad(t) : dad, typeof pesos === 'function' ? pesos(t) : pesos);
      }
    }
    const L = lados + 1;
    for (let i = 0; i < N - 1; i++) for (let j = 0; j < lados; j++) { const a = base + i * L + j; this.idx.push(a, a + 1, a + L, a + 1, a + L + 1, a + L); }
    return this;
  }
  grade(nu, nv, P, D, W, o = {}) {
    const base = this.n, e = 1e-3;
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const u = i / nu, v = j / nv, p = P(u, v);
      const du = V.sub(P(Math.min(1, u + e), v), P(Math.max(0, u - e), v)), dv = V.sub(P(u, Math.min(1, v + e)), P(u, Math.max(0, v - e)));
      let nr = V.norm(V.cross(du, dv)); if (o.cima && nr[1] < 0) nr = V.mul(nr, -1);
      this.vert(p, nr, D(u, v), W(u, v));
    }
    const L = nv + 1;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = base + i * L + j; this.idx.push(a, a + L, a + 1, a + 1, a + L, a + L + 1); }
    return this;
  }
  bloco(c, h, dad, pesos, afina = 1) {
    const F = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    for (const n of F) {
      const u = n[1] ? [1, 0, 0] : [0, 1, 0], w = V.cross(n, u), b = this.n;
      for (const [a, d] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const q = [0, 1, 2].map(i => n[i] + u[i] * a + w[i] * d), k = q[1] > 0 ? afina : 1;
        this.vert([c[0] + q[0] * h[0] * k, c[1] + q[1] * h[1], c[2] + q[2] * h[2] * k], n, dad, pesos);
      }
      this.idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    return this;
  }
}
// curva de Catmull-Rom amostrada
export function curva(p, n) {
  const r = [], g = i => p[clamp(i, 0, p.length - 1)];
  for (let i = 0; i <= n; i++) {
    const x = i / n * (p.length - 1), k = Math.min(p.length - 2, Math.floor(x)), t = x - k, a = g(k - 1), b = g(k), c = g(k + 1), d = g(k + 2);
    r.push([0, 1, 2].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)));
  }
  return r;
}
// Empacota: posição int16, normal int8, dados uint8, ossos/pesos uint8
export function empacotar(m) {
  const n = m.pos.length / 3; let e = 0; for (const x of m.pos) e = Math.max(e, Math.abs(x));
  const P = new Int16Array(n * 4), N = new Int8Array(n * 4), D = new Uint8Array(n * 4), O = new Uint8Array(n * 4), W = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < 3; j++) { P[i * 4 + j] = Math.round(m.pos[i * 3 + j] / e * 32767); N[i * 4 + j] = Math.round(clamp(m.nor[i * 3 + j], -1, 1) * 127); }
    for (let j = 0; j < 4; j++) D[i * 4 + j] = Math.round(clamp(m.dad[i * 4 + j], 0, 255));
    let s = 0; for (let j = 0; j < 4; j++) s += m.peso[i * 4 + j]; s ||= 1; let q = 0;
    for (let j = 0; j < 4; j++) { O[i * 4 + j] = m.osso[i * 4 + j]; W[i * 4 + j] = Math.round(m.peso[i * 4 + j] / s * 255); q += W[i * 4 + j]; }
    W[i * 4] += 255 - q;
  }
  const I = n > 65535 ? new Uint32Array(m.idx) : new Uint16Array(m.idx), b64 = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
  return { n, escala: e, i32: n > 65535, P: b64(P), N: b64(N), D: b64(D), O: b64(O), W: b64(W), I: b64(I) };
}
export function juntar(...ms) {
  const r = { pos: [], nor: [], dad: [], osso: [], peso: [], idx: [] };
  for (const m of ms) { const b = r.pos.length / 3; for (const k of ['pos', 'nor', 'dad', 'osso', 'peso']) for (const x of m[k]) r[k].push(x); for (const i of m.idx) r.idx.push(i + b); }
  return r;
}
