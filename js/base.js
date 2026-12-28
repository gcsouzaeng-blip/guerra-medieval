// Base: estado global, matemática, ruído e leitura das malhas esculpidas.
'use strict';
const J = window.J = { t: 0, dt: 0, uni: {}, passos: [] };
const TAU = Math.PI * 2;
const prende = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const mistura = (a, b, t) => a + (b - a) * t;
const suave = (a, b, x) => { const t = prende((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const persegue = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)); // aproximação independente do fps
const angulo = a => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; };
function semente(s) { return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const acaso = semente(1187), entre = (a, b) => a + Math.random() * (b - a), sorteia = l => l[Math.random() * l.length | 0];

// ruído de gradiente 2D com período opcional
const PERM = (() => { const p = new Uint8Array(512), r = semente(42); for (let i = 0; i < 256; i++) p[i] = i; for (let i = 255; i > 0; i--) { const j = r() * (i + 1) | 0; [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 256; i++) p[i + 256] = p[i]; return p; })();
const GX = new Float32Array(256), GY = new Float32Array(256); for (let i = 0; i < 256; i++) { GX[i] = Math.cos(i / 256 * TAU); GY[i] = Math.sin(i / 256 * TAU); }
function ruido2(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10), X = xi & 255, Y = yi & 255;
  const a = PERM[PERM[X] + Y], b = PERM[PERM[X + 1 & 255] + Y], c = PERM[PERM[X] + (Y + 1 & 255)], d = PERM[PERM[X + 1 & 255] + (Y + 1 & 255)];
  const n0 = GX[a] * fx + GY[a] * fy, n1 = GX[b] * (fx - 1) + GY[b] * fy, n2 = GX[c] * fx + GY[c] * (fy - 1), n3 = GX[d] * (fx - 1) + GY[d] * (fy - 1);
  return (n0 + (n1 - n0) * u + (n2 + (n3 - n2) * u - n0 - (n1 - n0) * u) * v) * 1.5;
}
function fbm2(x, y, o = 4) { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * ruido2(x, y); const t = x * 1.6 + y * 1.2; y = y * 1.6 - x * 1.2; x = t; a *= .5; } return s; }
function crista2(x, y, o = 5) { let s = 0, a = .5, p = 1; for (let i = 0; i < o; i++) { let n = 1 - Math.abs(ruido2(x, y)); n *= n; s += a * n * p; p = prende(n * 1.6); const t = x * 1.6 + y * 1.2; y = y * 1.6 - x * 1.2; x = t; a *= .5; } return s; }

// altura máxima de voo, igual para os dois dragões
const TETO = 240;
// cores dos dois lados: 0 inimigo (vermelho), 1 aliado (azul)
const COR_LADO = [[.36, .020, .011], [.022, .125, .52]], CL_GLSL = l => `vec3(${COR_LADO[l]})`;
// malhas empacotadas em dados/malhas.js
const _malhas = {};
// vértice sem normal (superfície fina, faces opostas se anulam) recebe a direção das suas faces
function consertaNormais(p, n, I) {
  const ruim = i => Math.abs(n[i * 3]) + Math.abs(n[i * 3 + 1]) + Math.abs(n[i * 3 + 2]) < .2, soma = new Map(); for (let i = 0; i < n.length / 3; i++) if (ruim(i)) soma.set(i, [0, 0, 0]); if (!soma.size) return;
  for (let f = 0; f < I.length; f += 3) { const [a, b, c] = [I[f], I[f + 1], I[f + 2]]; if (!soma.has(a) && !soma.has(b) && !soma.has(c)) continue; const u = [0, 1, 2].map(k => p[b * 3 + k] - p[a * 3 + k]), v = [0, 1, 2].map(k => p[c * 3 + k] - p[a * 3 + k]), x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], L = Math.hypot(...x); if (L < 1e-12) continue; for (const i of [a, b, c]) { const s = soma.get(i); if (!s) continue; const o = s[0] * x[0] + s[1] * x[1] + s[2] * x[2] < 0 ? -1 : 1; for (let k = 0; k < 3; k++) s[k] += o * x[k] / L; } }
  for (const [i, s] of soma) { const L = Math.hypot(...s) || 1; for (let k = 0; k < 3; k++) n[i * 3 + k] = L === 1 && !s[k] && k === 1 && !s[0] && !s[2] ? 1 : s[k] / L; }
}
function geometria(nome) {
  if (_malhas[nome]) return _malhas[nome];
  const m = window.MALHAS[nome], b = (s, T) => { const r = atob(s), u = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) u[i] = r.charCodeAt(i); return new T(u.buffer); };
  const g = new THREE.BufferGeometry(), P = b(m.P, Int16Array), N = b(m.N, Int8Array), p = new Float32Array(m.n * 3), n = new Float32Array(m.n * 3);
  for (let i = 0; i < m.n; i++) for (let j = 0; j < 3; j++) { p[i * 3 + j] = P[i * 4 + j] / 32767 * m.escala; n[i * 3 + j] = N[i * 4 + j] / 127; }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  g.setAttribute('aDados', new THREE.BufferAttribute(b(m.D, Uint8Array), 4, true));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(b(m.O, Uint8Array), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(b(m.W, Uint8Array), 4, true));
  g.setIndex(new THREE.BufferAttribute(b(m.I, m.i32 ? Uint32Array : Uint16Array), 1)); consertaNormais(p, n, g.index.array); g.computeBoundingSphere();
  return _malhas[nome] = g;
}
function esqueleto(def) {
  const o = {}, lista = def.map(d => { const b = new THREE.Bone(); b.name = d.nome; o[d.nome] = b; return b; });
  def.forEach((d, i) => { const p = d.pai < 0 ? [0, 0, 0] : def[d.pai].p; lista[i].position.set(d.p[0] - p[0], d.p[1] - p[1], d.p[2] - p[2]); lista[i].userData.base = lista[i].position.clone(); if (d.pai >= 0) lista[d.pai].add(lista[i]); });
  lista[0].updateMatrixWorld(true);
  return { lista, por: o, raiz: lista[0], esq: new THREE.Skeleton(lista) };
}
