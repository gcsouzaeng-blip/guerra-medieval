// Anatomia do dragão. Frente = +Z, cima = +Y, esquerda = +X. Metros, pose de repouso com as asas abertas.
import { V, clamp, smooth, smin, smax, cone, elip, malhar, gradiente, simplificar, oclusao, Pecas, curva, juntar } from './sdf.mjs';

// ---------- esqueleto ----------
export const ossos = []; const O = {};
const osso = (nome, pai, p) => { O[nome] = ossos.length; ossos.push({ nome, pai: pai === null ? -1 : O[pai], p }); };
osso('bacia', null, [0, 3.45, -1.7]); osso('ventre', 'bacia', [0, 3.5, -.3]); osso('peito', 'ventre', [0, 3.75, 1.1]);
osso('p0', 'peito', [0, 4.15, 2.45]); osso('p1', 'p0', [0, 4.65, 3.35]); osso('p2', 'p1', [0, 5.25, 4.15]); osso('p3', 'p2', [0, 5.8, 4.95]); osso('p4', 'p3', [0, 6.2, 5.85]); osso('p5', 'p4', [0, 6.4, 6.6]);
osso('cabeca', 'p5', [0, 6.45, 7.15]); osso('queixo', 'cabeca', [0, 6.2, 7.4]);
const cauda = [[0, 3.35, -3.05], [0, 3.15, -4.4], [0, 2.95, -5.7], [0, 2.8, -7], [0, 2.7, -8.3], [0, 2.65, -9.6], [0, 2.65, -10.9], [0, 2.7, -12.2], [0, 2.8, -13.4]];
cauda.forEach((p, i) => osso('c' + i, i ? 'c' + (i - 1) : 'bacia', p));
const M = p => [-p[0], p[1], p[2]];
const asa = { om: [1.1, 4.7, 1], co: [4.1, 5.05, -.6], pu: [7.4, 5.1, 1.3] };
const dedos = [[[10.9, 5.16, 1.95], [14.7, 5, .8]], [[10.35, 5.12, -.9], [13.4, 4.95, -4.1]], [[8.85, 5.1, -2.1], [10.2, 4.9, -6.3]], [[6.95, 5.08, -2], [6.7, 4.88, -6.5]]];
const pf = [[1, 3.35, 1.7], [1.5, 2.15, 1.05], [1.5, .98, 1.75], [1.5, .36, 2.05]], pt = [[.95, 3.35, -1.85], [1.5, 2.15, -1.0], [1.5, 1.05, -2.35], [1.5, .34, -1.75]];
for (const [l, f] of [['E', p => p], ['D', M]]) {
  osso('om' + l, 'peito', f(asa.om)); osso('co' + l, 'om' + l, f(asa.co)); osso('pu' + l, 'co' + l, f(asa.pu));
  dedos.forEach((d, i) => { osso(`d${i}a${l}`, 'pu' + l, f(asa.pu)); osso(`d${i}b${l}`, `d${i}a${l}`, f(d[0])); });
  pf.forEach((p, i) => osso('f' + i + l, i ? 'f' + (i - 1) + l : 'peito', f(p)));
  pt.forEach((p, i) => osso('t' + i + l, i ? 't' + (i - 1) + l : 'bacia', f(p)));
}

// ---------- corpo (metade x >= 0, espelhada) ----------
const corpo = [], P = (prim, ...b) => { prim.b = b; corpo.push(prim); return prim; };
const seg = (a, b, ra, rb, pai, eu, filho, o = {}) => P(cone(a, b, ra, rb, o), pai, eu, filho);
const J = n => ossos[O[n]].p;
seg(J('bacia'), J('ventre'), .98, .98, 'bacia', 'bacia', 'ventre', { k: .5, s: [.92, 1.02, 1] });
seg(J('ventre'), J('peito'), .98, 1.3, 'bacia', 'ventre', 'peito', { k: .5, s: [.9, 1.06, 1] });
seg(J('peito'), J('p0'), 1.3, .92, 'ventre', 'peito', 'p0', { k: .55, s: [.92, 1.05, 1] });
const rp = [.98, .76, .61, .51, .44, .42, .45], nomesP = ['p0', 'p1', 'p2', 'p3', 'p4', 'p5', 'cabeca'];
for (let i = 0; i < 6; i++) seg(J(nomesP[i]), J(nomesP[i + 1]), rp[i], rp[i + 1], i ? nomesP[i - 1] : 'peito', nomesP[i], nomesP[i + 1], { k: .3, s: [.88, 1.08, 1] });
const rc = [.82, .64, .52, .425, .345, .275, .215, .165, .115, .05];
seg(J('bacia'), J('c0'), 1.0, .82, 'bacia', 'bacia', 'c0', { k: .4 });
for (let i = 0; i < 9; i++) seg(J('c' + i), i < 8 ? J('c' + (i + 1)) : [0, 2.92, -14.5], rc[i], rc[i + 1], i ? 'c' + (i - 1) : 'bacia', 'c' + i, i < 8 ? 'c' + (i + 1) : 'c8', { k: .3, s: [.94, 1.04, 1] });
// músculos
P(elip([.58, 3.05, 1.75], [.68, .92, 1.0], { k: .35 }), 'peito'); P(elip([.0, 2.55, 1.55], [.42, .45, 1.2], { k: .4 }), 'peito');
P(elip([.98, 4.45, .95], [.55, .6, 1.1], { k: .35 }), 'peito'); P(elip([.72, 4.35, -.35], [.5, .42, 1.3], { k: .4 }), 'ventre');
P(elip([.82, 3.65, -1.95], [.62, .85, 1.05], { k: .4 }), 'bacia'); P(cone([.55, 3.95, 2.6], [.32, 5.5, 4.9], .3, .16, { k: .22 }), 'peito', 'p1', 'p2');
for (let i = 0; i < 5; i++) P(cone([.82 - i * .02, 4.1, .75 - i * .5], [.86 - i * .05, 2.85, .35 - i * .5], .13, .1, { k: .14 }), i < 3 ? 'peito' : 'ventre');
// braço da asa
seg([.7, 4.55, 1], asa.om, .6, .52, 'peito', 'peito', 'omE', { k: .3 });
seg(asa.om, asa.co, .60, .36, 'peito', 'omE', 'coE', { k: .2 }); seg(asa.co, asa.pu, .40, .23, 'omE', 'coE', 'puE', { k: .12 });
P(elip([2.25, 4.93, .35], [1.1, .46, .58], { k: .25 }), 'omE'); P(elip([4.95, 5.10, -.18], [1.0, .33, .40], { k: .2 }), 'coE'); P(elip(asa.pu, [.33, .30, .38], { k: .14 }), 'puE'); P(elip(asa.co, [.42, .38, .42], { k: .15 }), 'coE');
// pernas
seg(pf[0], pf[1], .74, .44, 'peito', 'f0E', 'f1E', { k: .3 }); seg(pf[1], pf[2], .45, .29, 'f0E', 'f1E', 'f2E', { k: .12 }); seg(pf[2], pf[3], .29, .31, 'f1E', 'f2E', 'f3E', { k: .1 });
P(elip([1.36, 2.95, 1.42], [.50, .80, .62], { k: .16 }), 'f0E'); P(elip([1.56, 1.76, 1.30], [.38, .54, .40], { k: .13 }), 'f1E'); P(elip([1.30, 1.80, 1.12], [.26, .42, .30], { k: .12 }), 'f1E');
seg(pt[0], pt[1], .92, .52, 'bacia', 't0E', 't1E', { k: .32 }); seg(pt[1], pt[2], .50, .28, 't0E', 't1E', 't2E', { k: .14 }); seg(pt[2], pt[3], .28, .32, 't1E', 't2E', 't3E', { k: .1 });
P(elip([1.3, 2.8, -1.5], [.60, 1.02, .82], { k: .2, rx: -.5 }), 't0E'); P(elip([1.5, 1.75, -1.72], [.3, .55, .34], { k: .16, rx: -.7 }), 't1E');
const dedoes = [], mistura2 = (a, b, t) => a + (b - a) * t;
for (const [p, z0, n] of [[pf[3], .75, 'f3E'], [pt[3], .9, 't3E']]) for (const [dx, dz] of [[-.4, .82], [0, 1], [.4, .82], [.05, -.62]]) {
  const m = [p[0] + dx * .7, .34, p[2] + dz * z0 * .55], f = [p[0] + dx, .15, p[2] + dz * z0];
  P(cone(p, m, .27, .20, { k: .08 }), n); P(cone(m, f, .205, .15, { k: .05 }), n); P(elip(V.lerp(m, f, .15), [.17, .20, .17], { k: .05 }), n); dedoes.push([m, f, n]);
}
// cabeça (coordenadas locais ao pivô, inclinada para baixo)
const H = J('cabeca'), inc = .2, ci = Math.cos(inc), si = Math.sin(inc);
const h = ([x, y, z]) => [x, H[1] + y * ci - z * si, H[2] + y * si + z * ci];
const hr = (c, r, o) => elip(h(c), r, { rx: -inc, ...o });
P(hr([0, .06, .22], [.47, .43, .68], { k: .22 }), 'cabeca'); P(cone(h([0, .02, .55]), h([0, -.03, 1.9]), .4, .2, { k: .16, s: [.98, .82, 1] }), 'cabeca');
P(hr([0, .02, 1.92], [.205, .14, .22], { k: .1 }), 'cabeca'); P(hr([.115, .1, 1.96], [.065, .06, .13], { k: .06 }), 'cabeca');
P(cone(h([.35, .39, .0]), h([.235, .235, 1.0]), .13, .07, { k: .045 }), 'cabeca'); P(cone(h([.2, .23, 1.0]), h([.1, .14, 1.85]), .06, .045, { k: .05 }), 'cabeca'); P(cone(h([.4, -.02, .42]), h([.42, -.12, -.08]), .09, .13, { k: .06 }), 'cabeca'); for (let i = 0; i < 5; i++) P(hr([.0, .28 - i * .035, .85 + i * .2], [.06, .055, .08], { k: .03 }), 'cabeca'); P(cone(h([.33, -.02, .98]), h([.36, .0, .35]), .06, .1, { k: .08 }), 'cabeca');
P(hr([.42, -.1, .16], [.25, .36, .46], { k: .14 }), 'cabeca'); P(hr([.30, .26, -.12], [.26, .22, .34], { k: .14 }), 'cabeca'); P(cone(h([.47, .37, .22]), h([.25, .245, 1.02]), .135, .06, { k: .05 }), 'cabeca'); P(cone(h([0, .03, 1.80]), h([0, -.17, 2.27]), .185, .06, { k: .10, s: [1, .9, 1] }), 'cabeca'); P(cone(h([.3, -.13, .7]), h([.17, -.13, 1.95]), .085, .065, { k: .08 }), 'cabeca');
P(cone(h([0, .3, .75]), h([0, .13, 1.8]), .075, .05, { k: .09 }), 'cabeca');
const boca = [], Q = p => { p.b = ['queixo']; boca.push(p); };
Q(cone(h([.26, -.34, .28]), h([.13, -.35, 1.86]), .13, .075, { k: .06 })); Q(hr([0, -.36, 1.84], [.17, .085, .17], { k: .1 })); Q(cone(h([0, -.4, .35]), h([0, -.385, 1.8]), .2, .1, { k: .12, s: [1, .5, 1] }));
Q(hr([.2, -.3, .22], [.16, .2, .24], { k: .1 }));
const orbita = hr([.375, .155, .7], [.12, .1, .15]), narina = hr([.145, .10, 2.05], [.045, .035, .075]);
const fendaY = z => -.235 - .02 * Math.sin(z * 5);

const local = (x, y, z) => { const a = y - H[1], b = z - H[2]; return [x, a * ci + b * si, -a * si + b * ci]; };
// eixo da coluna para armadura e correias
const espinha = [...cauda.slice(0, 1), J('bacia'), J('ventre'), J('peito'), ...nomesP.map(J)];
const comp = [0]; for (let i = 1; i < espinha.length; i++) comp.push(comp[i - 1] + V.len(V.sub(espinha[i], espinha[i - 1])));
function naEspinha(x, y, z) {
  let m = 1e9, r = null;
  for (let i = 0; i < espinha.length - 1; i++) {
    const a = espinha[i], ab = V.sub(espinha[i + 1], a), t = clamp(((y - a[1]) * ab[1] + (z - a[2]) * ab[2]) / V.dot(ab, ab)), q = V.add(a, V.mul(ab, t)), d = (x * x) + (y - q[1]) ** 2 + (z - q[2]) ** 2;
    if (d < m) { m = d; const T = V.norm(ab), up = [0, T[2], -T[1]]; r = { s: comp[i] + t * V.len(ab), ang: Math.atan2(x, (y - q[1]) * up[1] + (z - q[2]) * up[2]) }; }
  }
  return r;
}
const sPe = comp[3], sP0 = comp[4], sCab = comp[comp.length - 1];
function base(x, y, z) {
  x = Math.abs(x); let d = 9;
  for (const p of corpo) { const e = p.d(x, y, z); d = d > 8 ? e : smin(d, e, p.k); }
  const dx = z - 6.6;
  if (dx > 0) {
    const l = local(x, y, z);
    d = smax(d, -orbita.d(x, y, z), .05); d = smax(d, -narina.d(x, y, z), .03);
    if (l[2] > .28) d = smax(d, -Math.max(fendaY(l[2]) - .3 - l[1], l[1] - fendaY(l[2]), .3 - l[2]), .02);
    let q = 9; for (const p of boca) { const e = p.d(x, y, z); q = q > 8 ? e : smin(q, e, p.k); }
    if (l[2] > .3) q = smax(q, l[1] - fendaY(l[2]) + .04, .02);
    d = Math.min(d, q);
  }
  return d;
}
const eixoVentre = (y, z) => z + y * .55 * smooth(2.2, 4, z);
let ultimo = 0; // material da última avaliação
export function f(x, y, z) {
  let d = base(x, y, z); ultimo = 0;
  const e = naEspinha(x, y, z), a = Math.abs(e.ang);
  if (d > -.2 && d < .4) {
    // lâminas de armadura no pescoço e no dorso
    if (e.s > sP0 + .35 && e.s < sP0 + 1.35) {
      const u = (e.s - sP0 - .35) / .5, fr = u - Math.floor(u), larg = 1.02 - .12 * Math.cos(fr * 6.283);
      const pl = Math.max(d - .05 - .045 * (1 - fr), (a - larg) * .55, (Math.abs(fr - .5) - .455) * .5);
      if (pl < d) { d = pl; ultimo = 6; }
    }
    // correias de couro da sela
    for (const [s0, w] of [[comp[2] + .3, .13], [sP0 + .12, .11]]) {
      const c = smax(d - .06, Math.abs(e.s - s0 + (a - 1.4) * .12) - w, .04); if (c < d) { d = c; ultimo = 5; }
    }
    // placas do ventre em relevo, imbricadas da garganta à cauda
    if (ultimo === 0 && Math.abs(x) < 1.0 && y > 1.9 && e.s < sCab - .1) { const v = smooth(1.95, 2.35, a), u = eixoVentre(y, z) * 2.6, fr = u - Math.floor(u); if (v > 0) d -= v * .044 * (smooth(0, .24, fr) * (1 - .8 * fr)); }
    // placas das patas: canela e antebraço
    const ax = Math.abs(x); if (ultimo === 0 && y < 1.75 && y > .42 && ax > .9) { const u = y * 5.2, fr = u - Math.floor(u), zc = z > 0 ? 1.55 + (1.75 - y) * .2 : -1.95 + Math.abs(1.1 - y) * -.1, fz = smooth(-.10, .12, z - zc); d -= fz * .026 * smooth(1, .86, fr) * smooth(-.15, .75, fr) * smooth(1.75, 1.55, y); }
  }
  return d;
}
const larguraPeso = .16;
function pesos(x, y, z) {
  const e = x >= 0, ax = Math.abs(x), A = new Map(), l = local(ax, y, z);
  const naBoca = z > 6.9 && l[2] > .3 && l[1] < fendaY(l[2]) - .02 || z > 6.9 && l[1] < -.36 && l[2] > .1;
  if (naBoca) return [[O.queixo, 1]];
  let m = 1e9; const ds = corpo.map(p => { const d = p.d(ax, y, z); m = Math.min(m, d); return d; });
  corpo.forEach((p, i) => {
    const w = Math.exp(-(ds[i] - m) / larguraPeso); if (w < .02) return;
    const nome = n => { const k = e ? n : n.replace(/E$/, 'D'); return O[k]; }, som = (n, v) => { if (v > 0) { const k = nome(n); A.set(k, (A.get(k) || 0) + v * w); } };
    if (p.b.length === 1) return som(p.b[0], 1);
    const t = p.t(ax, y, z), a = .5 * (1 - smooth(0, .45, t)), c = .5 * smooth(.55, 1, t);
    som(p.b[0], a); som(p.b[2], c); som(p.b[1], 1 - a - c);
  });
  const r = [...A].sort((a, b) => b[1] - a[1]).slice(0, 4), s = r.reduce((a, b) => a + b[1], 0);
  return r.map(([b, w]) => [b, w / s]);
}
// dados por vértice: material, oclusão, ventre, tamanho de escama
function dados(p, n) {
  f(p[0], p[1], p[2]); f(p[0] - n[0] * .02, p[1] - n[1] * .02, p[2] - n[2] * .02); let mat = ultimo; const l = local(Math.abs(p[0]), p[1], p[2]);
  if (p[2] > 7.2 && l[2] > .34 && l[2] < 1.98 && Math.abs(l[1] - fendaY(l[2]) + .02) < .035 && Math.abs(n[1]) > .7 && Math.abs(p[0]) < .24) mat = 3;
  const e = naEspinha(...p), v = p[2] > -14 && Math.abs(p[0]) < 1.1 ? smooth(1.95, 2.3, Math.abs(e.ang)) * (p[1] > 1.9 ? 1 : 0) : 0;
  const dorso = smooth(1.2, .2, Math.abs(e.ang)) * (Math.abs(p[0]) < 1.2 ? 1 : 0), cab = smooth(6.6, 7.2, p[2]);
  return [mat * 20, oclusao(f, p, n, .07) * 255, v * 255 * (1 - cab * .5), (dorso * (1 - cab) * .7 + .3 * (1 - cab)) * 255];
}

// ---------- peças duras: chifres, espinhos, garras, dentes ----------
function duras() {
  const K = new Pecas(), R = (n, l) => O[l ? n : n.replace(/E$/, 'D')];
  const chifre = (pts, r, n, lados = 9, aneis = 16) => { const c = curva(pts, aneis); return [c, t => r * Math.pow(1 - t, .72) * (1 + .1 * Math.sin(t * 60) * (1 - t)) + .004, lados, t => [20, 110 + 145 * Math.min(1, t * 3), 0, t * 255], n]; };
  for (const e of [1, 0]) {
    const s = p => e ? p : M(p), cab = [[O.cabeca, 1]];
    const C = (pts, r, l = 9, a = 16) => K.tubo(...chifre(pts.map(p => s(h(p))), r, cab, l, a));
    // chifre principal: sobe, abre e volta para trás, com serrilha na aresta externa
    const maior = [[.30, .30, .02], [.48, .56, -.36], [.66, .82, -.92], [.72, 1.04, -1.52], [.63, 1.34, -2.06], [.48, 1.74, -2.36]]; C(maior, .20, 12, 34);
    C([[0, .15, 1.90], [0, .32, 1.90], [0, .50, 1.76]], .075, 8, 9);
    { const c = curva(maior, 24); for (let i = 3; i < 19; i++) { const p = c[i], q = c[i + 1], T = V.norm(V.sub(q, p)), F = V.norm([.60, .70, -.10]), g = .17 * (1 - i / 26), r0 = .20 * Math.pow(1 - i / 24, .72), b = V.add(p, V.mul(F, r0 * .7)); C([b, V.add(b, V.add(V.mul(F, g * .7), V.mul(T, g * .25))), V.add(b, V.add(V.mul(F, g), V.mul(T, g * .8)))], .05 * (1 - i / 30), 5, 4); } }
    // segundo par: lateral, curvo para a frente, e terceiro par atrás da mandíbula
    const lado = [[.46, .05, -.02], [.74, .06, -.34], [.98, .20, -.62], [1.08, .48, -.74], [1.04, .74, -.68]]; C(lado, .135, 10, 24);
    { const c = curva(lado, 16); for (let i = 3; i < 12; i++) { const p = c[i], F = V.norm([.35, -.75, -.5]), g = .11 * (1 - i / 18), b = V.add(p, V.mul(F, .06)); C([b, V.add(b, V.mul(F, g * .7)), V.add(b, V.add(V.mul(F, g), [0, .03, -.03]))], .035, 5, 3); } }
    C([[.46, -.22, .02], [.70, -.34, -.24], [.84, -.36, -.56], [.86, -.24, -.84]], .095, 9, 16); C([[.40, -.42, .22], [.56, -.60, .02], [.66, -.70, -.24]], .065, 7, 9);
    // tiara: chifres curtos entre os maiores, arcada e ponte do focinho
    C([[.12, .42, .02], [.17, .68, -.16], [.18, .92, -.40]], .085, 8, 10); C([[.20, .42, .22], [.27, .60, .08], [.30, .76, -.10]], .06, 7, 8);
    for (let i = 0; i < 5; i++) { const u = i / 4, a = [mistura2(.42, .30, u), mistura2(.36, .30, u), mistura2(.34, .98, u)], g = .20 - .10 * u; C([a, V.add(a, [g * .45, g * .55, -g * .3]), V.add(a, [g * .6, g * .95, -g * 1.0])], .055 - .02 * u, 6, 6); }
    // leque de espinhos da bochecha
    for (let i = 0; i < 7; i++) { const a = -.95 + i * .27, b = [.52 - Math.abs(i - 3) * .015, -.12 + Math.sin(a) * .26, .12 - Math.cos(a) * .12], g = .26 - Math.abs(i - 3) * .025; C([b, V.add(b, [g * .62, Math.sin(a) * g * .5, -g * .4]), V.add(b, [g * .85, Math.sin(a) * g, -g * 1.05])], .058, 6, 6); }
    // tubérculos: escamas cônicas que dão relevo de pedra ao rosto
    { let q = 9; const rr = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 74; i++) { const z = -.05 + rr() * 1.95, ang = .12 + rr() * 1.9, dir = V.norm([Math.sin(ang), Math.cos(ang) * .9, 0]); let t = 1.1; const o = h([0, 0, z]), D = V.sub(h(V.add([0, 0, z], dir)), o); for (let k = 0; k < 26; k++) { const w = V.add(o, V.mul(D, t)); t -= base(...w) * .8; } const w = V.add(o, V.mul(D, t - .02)), l = local(...w); if (V.len(V.sub(l, [.375, .155, .7])) < .24 || l[1] < fendaY(l[2]) + .05 && l[2] > .25) continue; const g = (.030 + rr() * .036) * (1 - .35 * smooth(.6, 1.9, z)); K.tubo([w, V.add(w, V.mul(D, g * .75)), V.add(w, V.add(V.mul(D, g * 1.15), [0, 0, -g * .7]))].map(s), t => g * [1.25, .85, .08][Math.round(t * 2)], 6, [0, 235, 0, 60], cab); } }
    // coroa da nuca, serrilha da mandíbula e do focinho: espinhos curtos e densos que nascem da pele, varridos para trás
    { const tras = V.sub(h([0, 0, -1]), h([0, 0, 0])), pele = (z, dir) => { const o = h([0, 0, z]), D = V.sub(h(V.add([0, 0, z], dir)), o); let t = 1.3; for (let k = 0; k < 30; k++) t -= base(...V.add(o, V.mul(D, t))) * .8; return [V.add(o, V.mul(D, t - .05)), D]; };
      const esp = (z, dir, g, r, osso, varre = 1.2) => { const [w, D] = pele(z, dir); K.tubo(...chifre([w, V.add(w, V.add(V.mul(D, g * .45), V.mul(tras, g * .4 * varre))), V.add(w, V.add(V.mul(D, g * .62), V.mul(tras, g * varre)))].map(s), r, osso, 7, 7)); };
      for (let i = 0; i < 7; i++) { const u = i / 6, an = .30 + u * 1.45; esp(.02 - .16 * Math.sin(u * Math.PI), V.norm([Math.sin(an), Math.cos(an), 0]), .60 - .22 * Math.abs(u - .35), .075, cab); }
      for (let i = 0; i < 8; i++) { const u = i / 7; esp(.22 + 1.3 * u, V.norm([.78, -.62, 0]), .32 - .17 * u, .055 - .02 * u, [[O.queixo, 1]], 1.0); }
      for (let i = 0; i < 5; i++) { const u = i / 4; esp(.95 + .85 * u, V.norm([.55, .83, 0]), .17 - .07 * u, .038, cab, .9); } }
    for (let i = 0; i < 3; i++) { const p = [.1, -.42, 1.55 - i * .32]; K.tubo(...chifre([p, [.13, -.52, p[2] - .06], [.14, -.6, p[2] - .16]].map(q => s(h(q))), .035, [[O.queixo, 1]], 6, 5)); }
    // raios dos leques
    for (const [n, L, a0, a1, b0, b1] of [[6, 1.12, 1.0, -.55, [.40, .22, -.22], [.46, -.24, -.10]], [4, .74, -.45, -1.25, [.44, -.26, .0], [.34, -.44, .22]]]) { const q = LEQUE(n, L, a0, a1, b0, b1); for (let k = 0; k < n; k++) K.tubo([0, .2, .4, .6, .8, 1, 1.07].map(t => s(h(q(k, t)))), t => .042 * (1 - t * .9) + .003, 6, t => [t > .8 ? 20 : 0, 210, 0, t * 255], cab); }
    // dentes
    for (let i = 0; i < 13; i++) {
      const u = i / 12, z = .55 + 1.45 * u, x = .305 - .15 * u - (u > .93 ? .05 : 0), g = [.12, .1, .16, .11, .2, .12, .13, .1, .15, .11, .19, .24, .16][i];
      K.tubo(...chifre([[x, -.18, z], [x + .015, -.2 - g * .55, z + .015], [x - .005, -.2 - g, z - .01]].map(q => s(h(q))), .034 + g * .06, cab, 6, 5));
      if (i < 12) { const z2 = z + .06, g2 = [.09, .12, .08, .13, .1, .09, .12, .09, .12, .1, .2, .13][i]; K.tubo(...chifre([[x - .045, -.3, z2], [x - .04, -.28 + g2 * .55, z2 + .01], [x - .05, -.28 + g2, z2 - .01]].map(q => s(h(q))), .03 + g2 * .05, [[O.queixo, 1]], 6, 5)); }
    }
    // garras
    for (const [a, b, n] of dedoes) {
      const d = V.norm([b[0] - a[0], 0, b[2] - a[2]]), q = k => V.add(b, k), g = [V.sub(b, V.mul(d, .04)), q([d[0] * .16, .06, d[2] * .16]), q([d[0] * .32, .0, d[2] * .32]), q([d[0] * .4, -.13, d[2] * .4])];
      K.tubo(...chifre(g.map(s), .115, [[R(n, e), 1]], 8, 9));
    }
    // esporões do punho e do cotovelo da asa
    K.tubo(curva([asa.pu, V.add(asa.pu, [.06, .26, .36]), V.add(asa.pu, [.12, .40, .74])].map(s), 8), t => .19 - .05 * t + .04 * Math.exp(-(((t - .95) / .12) ** 2)), 9, [0, 220, 0, 60], [[R('puE', e), 1]]);
    K.tubo(...chifre([V.add(asa.pu, [.11, .38, .68]), V.add(asa.pu, [.18, .50, 1.02]), V.add(asa.pu, [.32, .40, 1.34]), V.add(asa.pu, [.48, .10, 1.46])].map(s), .155, [[R('puE', e), 1]], 9, 14));
    for (let i = 0; i < 9; i++) { const u = i / 8, a = u < .5 ? V.lerp(asa.om, asa.co, .25 + u * 1.5) : V.lerp(asa.co, asa.pu, (u - .5) * 1.7), g = .30 + .28 * Math.exp(-(((u - .5) / .16) ** 2)), b = V.add(a, [0, .30 - .08 * u, .10]); K.tubo(...chifre([b, V.add(b, [-.04, g * .7, -.10]), V.add(b, [.04, g * 1.25, -.10 - g * .8])].map(s), .085, [[R(u < .5 ? 'omE' : 'coE', e), 1]], 7, 7)); }
    // espinhos do cotovelo da pata e do jarrete
    for (const [a, n, k] of [[pf[1], 'f1E', 1], [pt[2], 't2E', .8]]) for (let i = 0; i < 3; i++) { const b = V.add(a, [.18 + i * .02, .16 - i * .26, -.26 + i * .03]), g = (.52 - i * .13) * k; K.tubo(...chifre([b, V.add(b, [.10, .06, -g * .6]), V.add(b, [.14, .22, -g * 1.1])].map(s), .10 - i * .02, [[R(n, e), 1]], 7, 7)); }
    K.tubo(...chifre([asa.co, V.add(asa.co, [-.08, .16, -.50]), V.add(asa.co, [.05, .42, -1.0])].map(s), .17, [[R('coE', e), 1]], 8, 8));
    // lâminas da ponta da cauda
    K.tubo(...[curva([[.02, 2.85, -13.6], [.42, 2.95, -14.2], [.5, 3.0, -14.9], [.28, 3.02, -15.4]].map(s), 9), t => .13 * Math.pow(1 - t, .6) * Math.min(1, t * 5 + .4) + .004, 6, t => [20, 200, 0, t * 255], [[O.c8, 1]], { ax: 1, ay: .35 }]);
    // fileira lateral
    for (let i = 0; i < 16; i++) {
      const z = -3 - i * .62, k = clamp(Math.floor((-z - 3.05) / 1.32), 0, 8), t = clamp((-z - 3.05) / 1.32 - k), y = V.lerp(cauda[k], cauda[Math.min(8, k + 1)], t)[1], r = rc[k] + (rc[k + 1] - rc[k]) * t, g = .24 * (1 - i / 20);
      K.tubo(...chifre([[r * .72, y + r * .55, z], [r * .72 + g * .5, y + r * .6 + g * .5, z - g * .7], [r * .72 + g * .55, y + r * .6 + g * .75, z - g * 1.6]].map(s), .07 * (1 - i / 22), [[O['c' + k], 1]], 6, 5));
    }
  }
  // crista dorsal
  let passo = 0;
  for (let s = 0; s < 1;) {
    const L = [...cauda].reverse().concat([J('bacia'), J('ventre'), J('peito'), ...nomesP.map(J)]), nm = ['c8', 'c7', 'c6', 'c5', 'c4', 'c3', 'c2', 'c1', 'c0', 'bacia', 'ventre', 'peito', ...nomesP];
    const x = s * (L.length - 1), k = Math.min(L.length - 2, Math.floor(x)), t = x - k, c = V.lerp(L[k], L[k + 1], t), T = V.norm(V.sub(L[k + 1], L[k])), U = [0, T[2], -T[1]];
    let d = 2.4; for (let i = 0; i < 24; i++) d -= base(0, c[1] + U[1] * d, c[2] + U[2] * d) * .8;
    const alto = s > .5 && s < .6 ? .5 : 1, tam = (.30 + .46 * Math.sin(Math.min(1, s * 1.12) * Math.PI) ** .8 + .30 * smooth(.62, .8, s) * (1 - smooth(.93, 1, s))) * (passo % 2 ? .66 : 1) * alto, naSela = c[2] > .95 && c[2] < 2.75;
    if (!naSela) {
      const b = [0, c[1] + U[1] * (d - .05), c[2] + U[2] * (d - .05)], w = t < .5 ? [[O[nm[k]], 1 - t], [O[nm[Math.max(0, k)]], t]] : [[O[nm[k + 1]], t - .5 + .5], [O[nm[k]], 1.5 - t - .5]];
      const pt3 = [b, V.add(b, V.add(V.mul(U, tam * .55), V.mul(T, -tam * .25))), V.add(b, V.add(V.mul(U, tam), V.mul(T, -tam * .85)))];
      K.tubo(curva(pt3, 7), q => tam * .42 * Math.pow(1 - q, .8) + .003, 8, q => [20, 90 + 165 * Math.min(1, q * 2.2), 0, q * 255], w, { ax: 1.12, ay: .20, up: [1, 0, 0] });
      const ult = K.pos; void ult;
    }
    passo++; s += .0135 + .010 * Math.sin(s * Math.PI);
  }
  // dedos da asa
  for (const e of [1, 0]) dedos.forEach((d, i) => {
    const s = p => e ? p : M(p), A = R(`d${i}aE`, 1), l = e ? 'E' : 'D', a = O[`d${i}a${l}`], b = O[`d${i}b${l}`]; void A;
    K.tubo(curva([asa.pu, V.lerp(asa.pu, d[0], .5), d[0], V.lerp(d[0], d[1], .5), d[1]].map(s), 22), t => (.155 - .035 * i * .4) * (1 - t * .84) * (1 + .5 * Math.exp(-(((t - .5) / .035) ** 2)) + .4 * Math.exp(-((t / .05) ** 2))) + .008, 7,
      t => [t > .97 ? 20 : 0, 200, 60, 60], t => { const m = smooth(.42, .58, t); return m <= 0 ? [[a, 1]] : m >= 1 ? [[b, 1]] : [[a, 1 - m], [b, m]]; });
  });
  return K;
}
// ---------- membranas ----------
function membranas() {
  const K = new Pecas(), W = asa.pu;
  const F = i => { const c = curva([W, V.lerp(W, dedos[i][0], .5), dedos[i][0], V.lerp(dedos[i][0], dedos[i][1], .5), dedos[i][1]], 60); return v => { const x = clamp(v) * 60, k = Math.min(59, Math.floor(x)); return V.lerp(c[k], c[k + 1], x - k); }; };
  const fs = [0, 1, 2, 3].map(F), pd = (i, v, l) => { const m = smooth(.4, .6, v); return [[O[`d${i}a${l}`], 1 - m], [O[`d${i}b${l}`], m]]; };
  const mistura = (a, b, u) => { const m = new Map(); a.forEach(([k, w]) => m.set(k, (m.get(k) || 0) + w * (1 - u))); b.forEach(([k, w]) => m.set(k, (m.get(k) || 0) + w * u)); return [...m].filter(x => x[1] > .001).sort((x, y) => y[1] - x[1]).slice(0, 4); };
  for (const e of [1, 0]) {
    const s = p => e ? p : M(p), l = e ? 'E' : 'D';
    // painéis entre dedos. dados: u entre dedos, v até a borda, painel, proximidade da borda livre
    for (let i = 0; i < 3; i++) {
      const vv = (u, v) => v * (1 - .36 * Math.pow(4 * u * (1 - u), .62) * v);
      K.grade(16, 26, (u, v) => { const q = vv(u, v), p = V.lerp(fs[i](q), fs[i + 1](q), u); p[1] -= .22 * Math.sin(u * Math.PI) * Math.sin(Math.min(1, q * 1.1) * Math.PI * .8); return s(p); },
        (u, v) => [u * 255, v * 255, i * 40, smooth(.55, 1, v) * 255], (u, v) => mistura(pd(i, vv(u, v), l), pd(i + 1, vv(u, v), l), u), { cima: true });
    }
    // painel interno: braço -> borda de fuga, do dedo 4 ao corpo
    const braco = u => u < .5 ? V.lerp(W, asa.co, u * 2) : V.lerp(asa.co, [1.05, 4.45, .35], (u - .5) * 2), tip = dedos[3][1], A = [.72, 3.95, -3.1];
    const fuga = u => { const p = V.lerp(tip, A, u); p[2] += 2.3 * Math.sin(u * Math.PI) ** .72; return p; };
    K.grade(26, 22, (u, v) => { const reto = V.lerp(braco(u), fuga(u), v), d = fs[3](v), m = Math.pow(1 - u, 7), p = V.lerp(reto, d, m); p[1] -= .28 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI * .75); return s(p); },
      (u, v) => [u * 255, v * 255, 120, smooth(.6, 1, v) * (1 - smooth(.8, 1, u)) * 255],
      (u, v) => {
        const br = u < .5 ? [['pu' + l, smooth(.12, 0, u) * .5], ['co' + l, 1 - smooth(.12, 0, u) * .5 - smooth(.4, .5, u) * .5], ['om' + l, smooth(.4, .5, u) * .5]] : [['co' + l, .5 * (1 - smooth(.5, .62, u))], ['om' + l, 1 - .5 * (1 - smooth(.5, .62, u)) - smooth(.85, 1, u)], ['peito', smooth(.85, 1, u)]];
        const top = br.map(([n, w]) => [O[n], Math.max(0, w)]), bot = mistura(pd(3, v, l), [[O.ventre, 1 - v], [O.bacia, v]], smooth(0, 1, u)); return mistura(top, bot, smooth(0, 1, v * (1 - .0 * u)));
      }, { cima: true });
    // propatágio: borda de ataque entre ombro e punho
    const frente = u => { const p = V.lerp([1.15, 4.85, 1.65], [7.35, 5.12, 1.42], u); p[2] -= .75 * Math.sin(u * Math.PI); return p; }, tras = u => u < .5 ? V.lerp([1.1, 4.8, 1], asa.co, u * 2) : V.lerp(asa.co, W, (u - .5) * 2);
    K.grade(22, 6, (u, v) => s(V.lerp(tras(u), frente(u), v)), (u, v) => [u * 255, v * 120, 160, 0],
      u => { const m = smooth(.3, .7, u); return [[O['om' + l], 1 - m], [O['co' + l], m]]; }, { cima: true });
  }
  // leques da face: membrana entre raios, como orelhas de peixe
  for (const e of [1, 0]) for (const [n, L, a0, a1, b0, b1] of [[6, 1.12, 1.0, -.55, [.40, .22, -.22], [.46, -.24, -.10]], [4, .74, -.45, -1.25, [.44, -.26, .0], [.34, -.44, .22]]]) {
    const s = p => e ? p : M(p), raio = LEQUE(n, L, a0, a1, b0, b1); K.grade(n * 7, 9, (u, v) => { const x = u * (n - 1), k = Math.min(n - 2, Math.floor(x)), t = x - k, q = v * (1 - .34 * Math.pow(4 * t * (1 - t), .7) * v), p = V.lerp(raio(k, q), raio(k + 1, q), t); p[0] += .05 * Math.sin(t * Math.PI) * q; return s(h(p)); }, (u, v) => [((u * (n - 1)) % 1) * 255, v * 255, 200, smooth(.6, 1, v) * 200], () => [[O.cabeca, 1]]);
  }
  return K;
}
// raio k do leque, percorrido de 0 (base) a 1 (ponta), em coordenadas da cabeça
function LEQUE(n, L, a0, a1, b0, b1) { return (k, t) => { const u = k / (n - 1), a = a0 + (a1 - a0) * u, b = V.lerp(b0, b1, u), l = L * (.72 + .28 * Math.sin((u * .8 + .1) * Math.PI)); return V.add(b, [t * l * (.62 - .22 * t), Math.sin(a) * l * t + .05 * t * t, -Math.cos(a) * l * t * (.75 + .25 * t)]); }; }
export async function gerar() {
  console.time('dragão: malha'); const cru = malhar(f, [-8, -.05, -14.8], [8, 7.6, 9.6], .029, .12); console.timeEnd('dragão: malha'); console.log('  triângulos brutos', cru.idx.length / 3);
  const out = {};
  for (const [nome, alvo] of [['corpo', 46000], ['corpoLeve', 15000]]) {
    const m = await simplificar(cru, alvo, .01), n = m.pos.length / 3; m.nor = []; m.dad = []; m.osso = []; m.peso = [];
    for (let i = 0; i < n; i++) {
      const p = [m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]], nr = gradiente(f, ...p, .022); m.nor.push(...nr); m.dad.push(...dados(p, nr));
      const w = pesos(...p), a = [0, 0, 0, 0], b = [0, 0, 0, 0]; w.forEach(([k, x], j) => { a[j] = k; b[j] = x; }); m.osso.push(...a); m.peso.push(...b);
    }
    console.log(' ', nome, m.idx.length / 3, 'tris', n, 'vértices'); out[nome] = m;
  }
  out.duras = duras(); out.membranas = membranas();
  console.log('  duras', out.duras.idx.length / 3, 'membranas', out.membranas.idx.length / 3);
  out.olho = [h([.31, .155, .7]), h([-.31, .155, .7])]; out.focinho = h([0, -.2, 2.1]); return out;
}
export { juntar };
