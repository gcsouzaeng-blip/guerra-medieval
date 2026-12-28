// Cavaleiro, infantaria, armas e destroços. Frente = +Z, esquerda = +X, 1,82 m de altura.
import { V, clamp, smooth, smin, smax, cone, elip, caixa, malhar, gradiente, simplificar, oclusao, Pecas, curva, juntar } from './sdf.mjs';
export const ossosH = [
  { nome: 'quadril', pai: -1, p: [0, .98, 0] }, { nome: 'tronco', pai: 0, p: [0, 1.1, 0] }, { nome: 'cabeca', pai: 1, p: [0, 1.55, 0] },
  { nome: 'braE', pai: 1, p: [.2, 1.455, -.01] }, { nome: 'anteE', pai: 3, p: [.295, 1.19, -.02] }, { nome: 'braD', pai: 1, p: [-.2, 1.455, -.01] }, { nome: 'anteD', pai: 5, p: [-.295, 1.19, -.02] },
  { nome: 'coxaE', pai: 0, p: [.1, .95, 0] }, { nome: 'canelaE', pai: 7, p: [.115, .52, .012] }, { nome: 'coxaD', pai: 0, p: [-.1, .95, 0] }, { nome: 'canelaD', pai: 9, p: [-.115, .52, .012] }];
const MAT = { placa: 0, malha: 1, couro: 2, pano: 3, pele: 4, escuro: 5, madeira: 6, lamina: 7 };
const B = (p, ...b) => { p.b = b; return p; };
// cilindro reto de eixo vertical, raio r0 embaixo e r1 em cima, achatado em x por s e com a quina arredondada em e
const tubo = (cz, r0, r1, y0, y1, o = {}) => ({ d: (x, y, z) => { const t = clamp((y - y0) / (y1 - y0)), e = o.r ?? .012, q = Math.hypot(x, (z - cz) / (o.s || 1)) - (r0 + (r1 - r0) * t) + e, h = Math.abs(y - (y0 + y1) / 2) - (y1 - y0) / 2 + e; return Math.hypot(Math.max(q, 0), Math.max(h, 0)) + Math.min(Math.max(q, h), 0) - e; }, t: () => .5, k: .2, ...o });
function camadas(tipo) {
  const g = {}, a = (m, p, ...b) => { (g[m] ||= []).push(B(p, ...b)); };
  const arm = tipo === 'infante'; // homem de armas: elmo fechado, malha nos braços e nas pernas, cota de armas longa
  const cot = [.3, 1.19, -.02], pun = [.36, .94, .03], mao = [.378, .885, .04];
  // base comum: pernas e botas
  const plac = tipo === 'cavaleiro', arq = tipo === 'arqueiro', roupa = plac ? 'malha' : 'pano', perna = plac ? 'placa' : arm ? 'malha' : 'pano', braco = plac || arm ? 'malha' : 'pano', luva = plac ? 'placa' : arm ? 'malha' : 'couro';
  a(perna, cone([.1, .93, 0], [.112, .56, .01], plac ? .096 : .09, .068, { k: .03 }), 7); a(perna, cone([.115, .5, .005], [.12, .16, -.008], .064, .046, { k: .03 }), 8); a(perna, elip([.118, .38, -.03], [.055, .13, .06], { k: .03 }), 8);
  a(plac ? 'placa' : 'couro', cone([.12, .062, -.045], [.137, .045, .165], .056, .036, { k: .04 }), 8); a(plac ? 'placa' : 'couro', cone([.12, .3, -.005], [.12, .08, -.02], plac ? .054 : .062, .055, { k: .04 }), 8);
  a(roupa, elip([0, 1.26, 0], [.17, .24, .115], { k: .05, marca: arm ? 1 : 0 }), 1); a(roupa, elip([0, 1.02, 0], [.155, .13, .115], { k: .06, marca: arm ? 1 : 0 }), 0);
  a(braco, cone([.17, 1.45, -.01], cot, .072, .054, { k: .04 }), 3); a(braco, cone(cot, pun, .052, .042, { k: .03 }), 4); a(arm ? 'malha' : roupa, cone([0, 1.46, 0], [0, 1.56, 0], .075, .065, { k: .05 }), 1);
  a(luva, elip(mao, [.042, .06, .05], { k: .03 }), 4); a(luva, cone([.383, .855, .075], [.39, .845, .02], .026, .024, { k: .02 }), 4);
  // o cinto é pintado no shader (faixa em y = 1,01), para a borda sair limpa
  if (plac) {
    a('placa', elip([0, 1.31, .012], [.188, .205, .142], { k: .04 }), 1); a('placa', cone([0, 1.42, .11], [0, 1.18, .125], .03, .04, { k: .06 }), 1); a('placa', cone([0, 1.11, 0], [0, 1.08, 0], .145, .165, { k: .02, s: [1, 1, .82] }), 1);
    for (let i = 0; i < 3; i++) a('placa', cone([0, 1.0 - i * .05, 0], [0, .975 - i * .05, 0], .160 + i * .009, .168 + i * .009, { k: .004, s: [1, 1, .84] }), 0);
    a('placa', elip([.215, 1.482, -.005], [.108, .078, .118], { k: .004 }), 3); a('placa', cone([.24, 1.43, -.008], [.262, 1.35, -.012], .088, .066, { k: .004 }), 3);
    a('placa', elip(cot, [.062, .062, .07], { k: .01 }), 4); a('placa', elip([.335, 1.19, -.035], [.02, .075, .075], { k: .02 }), 4); a('placa', cone([.312, 1.14, -.012], [.356, .96, .026], .058, .047, { k: .01 }), 4); a('placa', cone([.352, .975, .022], [.338, 1.03, .012], .046, .066, { k: .01 }), 4);
    a('placa', elip([.115, .525, .025], [.074, .07, .078], { k: .01 }), 8); a('placa', elip([.165, .525, .0], [.018, .07, .062], { k: .02, marca: 1 }), 8); a('placa', cone([.135, .82, .0], [.125, .74, .0], .1, .1, { k: .008 }), 7);
    a('placa', elip([0, 1.675, -.012], [.112, .142, .14], { k: .02 }), 2); a('placa', cone([0, 1.625, .035], [0, 1.6, .15], .1, .03, { k: .02 }), 2); a('placa', cone([0, 1.7, .02], [0, 1.695, .1], .1, .055, { k: .02 }), 2); a('placa', cone([0, 1.56, -.05], [0, 1.53, -.13], .1, .085, { k: .04 }), 2); a('placa', cone([0, 1.555, .01], [0, 1.5, .02], .092, .118, { k: .02, s: [1.05, 1, 1] }), 1);
    a('placa', caixa([0, 1.805, -.03], [.007, .03, .1], .007, { k: .02 }), 2);
    a('malha', cone([0, .98, 0], [0, .66, 0], .155, .19, { k: .03, s: [1, 1, .86], corte: .76 }), 0);
    // ombreira em lâminas, rodela da axila e gola
    for (let i = 1; i < 3; i++) a('placa', cone([.24 + .012 * i, 1.425 - .042 * i, -.008], [.252 + .012 * i, 1.385 - .042 * i, -.012], .086 - .006 * i, .076 - .006 * i, { k: .003 }), 3);
    a('placa', elip([.166, 1.402, .104], [.037, .037, .012], { k: .004 }), 1); a('placa', cone([0, 1.5, 0], [0, 1.565, .004], .102, .09, { k: .02 }), 1);
    // saiote de pano em quatro abas: o alto preso ao quadril, o resto à coxa, para acompanhar a perna na sela
    for (const [z, rx] of [[.184, -.05], [-.184, .05]]) { a('pano', caixa([.08, .94, z], [.072, .075, .007], .006, { k: .004 }), 0); a('pano', caixa([.08, .72, z * 1.03], [.072, .2, .007], .006, { k: .004, corte: z > 0 ? .56 : .6, rasgo: .03, rx }), 7); }
    // cinto de armas com fivela, ponta solta e bainha no quadril esquerdo
    a('placa', elip([0, 1.2, -.005], [.172, .13, .128], { k: .03 }), 1); // fecha a placa nas costas e na cintura
    a('couro', cone([.19, .97, .01], [.245, .5, -.2], .03, .018, { k: .006, as: 1 }), 0); a('placa', cone([.243, .52, -.19], [.25, .47, -.215], .02, .014, { k: .004, as: 1, marca: 1 }), 0);
    a('couro', cone([.12, 1.47, .09], [-.13, 1.05, .125], .022, .022, { k: .01 }), 1);
  } else if (arm) {
    // cota de armas até o joelho, de barra rasgada, sobre a malha
    a('pano', cone([0, 1.0, 0], [0, .54, 0], .168, .255, { k: .05, s: [1, 1, .84], corte: .61, rasgo: .032, marca: 1 }), 0);
    a('malha', elip([0, 1.485, 0], [.2, .085, .14], { k: .06 }), 1);
    // espaldeira, cotoveleira, joelheira e greva
    a('placa', elip([.222, 1.472, -.005], [.088, .064, .1], { k: .004, marca: 1 }), 3); a('placa', elip(cot, [.058, .056, .064], { k: .008 }), 4);
    a('placa', elip([.115, .525, .025], [.068, .062, .07], { k: .01 }), 8); a('placa', cone([.118, .47, .016], [.121, .2, .004], .07, .054, { k: .006 }), 8);
    // elmo fechado de topo chato; a fenda dos olhos, a cruz de latão e os furos são pintados no shader (marca)
    a('placa', tubo(-.004, .108, .103, 1.522, 1.8, { s: 1.13, r: .022, k: .006, marca: 1 }), 2); a('placa', elip([0, 1.79, -.004], [.088, .028, .098], { k: .02, marca: 1 }), 2);
    a('placa', caixa([0, 1.665, .119], [.007, .118, .006], .004, { k: .004, marca: 1 }), 2); a('placa', tubo(-.004, .1105, .1105, 1.662, 1.692, { s: 1.13, r: .004, k: .004, marca: 1 }), 2);
    a('couro', caixa([-.17, .98, .0], [.03, .05, .045], .015), 0);
  } else {
    a('pano', cone([0, 1.0, 0], [0, .62, 0], .165, .235, { k: .05, s: [1, 1, .84], corte: .7 }), 0);
    a('pele', elip([0, 1.635, .02], [.072, .1, .088], { k: .02 }), 2); a('pele', cone([0, 1.645, .1], [0, 1.615, .118], .012, .017, { k: .02 }), 2);
    if (arq) {
      a('pano', elip([0, 1.66, -.025], [.105, .125, .115], { k: .03 }), 2); a('pano', cone([0, 1.72, -.08], [0, 1.6, -.2], .07, .02, { k: .05 }), 2); a('pano', elip([0, 1.49, -.005], [.185, .075, .13], { k: .05 }), 1);
      a('couro', elip([0, 1.25, .0], [.178, .215, .122], { k: .03 }), 1); a('couro', cone([.312, 1.14, -.012], [.352, .98, .022], .056, .047, { k: .01 }), 4);
      a('couro', cone([-.09, 1.47, -.15], [.09, 1.08, -.16], .052, .046, { k: .02 }), 1);
    } else {
      a('malha', elip([0, 1.645, -.018], [.098, .13, .112], { k: .03 }), 2); a('malha', elip([0, 1.485, 0], [.2, .085, .14], { k: .06 }), 1); a('malha', cone([.17, 1.45, -.01], [.262, 1.29, -.015], .078, .07, { k: .02 }), 3);
      a('placa', elip([0, 1.715, -.005], [.108, .105, .125], { k: .012 }), 2); a('placa', elip([0, 1.7, -.002], [.182, .014, .198], { k: .015 }), 2);
      a('placa', elip([.115, .525, .025], [.066, .06, .068], { k: .01 }), 8);
      a('couro', cone([-.13, 1.45, .1], [.13, 1.06, .13], .02, .02, { k: .01 }), 1); a('couro', caixa([-.17, .98, .0], [.03, .05, .045], .015), 0);
    }
  }
  return g;
}
export function corpoHumano(tipo) {
  const G = camadas(tipo), nomes = Object.keys(G); let mat = 0;
  const bordas = tipo === 'cavaleiro' ? null : null; void bordas;
  const f = (x, y, z) => {
    const ax = Math.abs(x); let d = 9;
    for (const n of nomes) {
      let g = 9; for (const p of G[n]) { let e = p.d(p.as ? x : ax, y, z); if (p.corte) e = smax(e, p.corte + (p.rasgo || .02) * Math.sin(x * 40) + (p.rasgo ? p.rasgo * .7 * Math.sin(x * 93 + z * 61 + 1.3) : 0) - y, .008); g = g > 8 ? e : smin(g, e, p.k); }
      if (n === 'pano') {
        if (y < 1.0 && y > .6) { const a = Math.atan2(x, z); g += (.012 * Math.sin(a * 9 + y * 6) + .007 * Math.sin(a * 17)) * smooth(1, .75, y); }
        if (tipo === 'lanceiro' && y > 1.02 && y < 1.45) g += .0035 * Math.sin(x * 130);
        if (tipo === 'infante' && y < .9) g = Math.max(g, .011 - ax); // fenda na frente e atrás, para andar e montar
      }
      if (n === 'malha' && y < .82 && y > .6) g += .008 * Math.sin(Math.atan2(x, z) * 11);
      if (g < d) { d = g; mat = MAT[n]; }
    }
    if (tipo === 'cavaleiro') {
      const s = Math.max(Math.abs(y - 1.662 - .05 * ax) - .009, ax - .095, .02 - z); if (-s > d) { d = -s; mat = 5; }
    }
    return d;
  };
  const prims = nomes.flatMap(n => G[n]);
  const pesos = (x, y, z) => {
    const ax = Math.abs(x), ds = prims.map(p => p.d(p.as ? x : ax, y, z)), m = Math.min(...ds), A = new Map();
    prims.forEach((p, i) => { const w = Math.exp(-(ds[i] - m) / .018); if (w > .03) { let b = p.b[0]; if (x < 0 && b >= 3) b += b < 5 ? 2 : b < 9 ? 2 : 0; A.set(b, (A.get(b) || 0) + w); } });
    const r = [...A].sort((a, b) => b[1] - a[1]).slice(0, 4), s = r.reduce((a, b) => a + b[1], 0); return r.map(([b, w]) => [b, w / s]);
  };
  // marca: peças que o shader pinta à parte (latão, elmo fechado); vale a da peça mais próxima do ponto
  const marca = p => { let m = 9, v = 0; for (const q of prims) { const d = q.d(q.as ? p[0] : Math.abs(p[0]), p[1], p[2]); if (d < m) { m = d; v = q.marca || 0; } } return v; };
  return { f, pesos, marca, mat: (p, n) => { f(p[0] - n[0] * .004, p[1] - n[1] * .004, p[2] - n[2] * .004); return mat; } };
}
async function finalizar(cru, c, alvo, erro, e = .008) {
  const m = await simplificar(cru, alvo, erro), n = m.pos.length / 3; m.nor = []; m.dad = []; m.osso = []; m.peso = [];
  for (let i = 0; i < n; i++) {
    const p = [m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]], nr = gradiente(c.f, ...p, e); m.nor.push(...nr); m.dad.push(c.mat(p, nr) * 20, oclusao(c.f, p, nr, .025) * 255, c.marca ? c.marca(p) * 255 : 0, 0);
    const w = c.pesos(...p), a = [0, 0, 0, 0], b = [0, 0, 0, 0]; w.forEach(([k, x], j) => { a[j] = k; b[j] = x; }); m.osso.push(...a); m.peso.push(...b);
  }
  return m;
}
const mao = [-.383, .872, .04];
export function espada(K = new Pecas(), c = mao, w = [[6, 1]], comp = .95) {
  const L = [MAT.lamina * 20, 255, 0, 0], g = [MAT.placa * 20, 200, 0, 0], co = [MAT.couro * 20, 200, 0, 0], [x, y, z] = c;
  K.tubo([[x, y, z - .13], [x, y, z + .09]], () => .016, 7, co, w); K.tubo([[x, y, z - .175], [x, y, z - .155], [x, y, z - .13]], t => .005 + .026 * Math.sin(Math.min(1, t * 1.1) * Math.PI), 8, g, w);
  K.tubo([[x, y - .12, z + .1], [x, y, z + .092], [x, y + .12, z + .1]], () => .013, 6, g, w);
  K.tubo([0, .5, .88, 1].map(t => [x, y, z + .1 + comp * t]), t => t > .99 ? .002 : .027 * (1 - t * .35), 4, L, w, { ax: .22, ay: 1 }); return K;
}
export function lanca(K = new Pecas(), c = mao, w = [[6, 1]]) {
  const [x, y, z] = c; K.tubo([[x, y, z - .95], [x, y, z + 1.45]], () => .017, 6, [MAT.madeira * 20, 220, 0, 0], w);
  K.tubo([[x, y, z + 1.4], [x, y, z + 1.52], [x, y, z + 1.6], [x, y, z + 1.82]], t => t > .99 ? .002 : t < .3 ? .022 : .045 * (1.3 - t), 4, [MAT.lamina * 20, 255, 0, 0], w, { ax: .3 }); return K;
}
export function escudo(K = new Pecas(), c = [.43, 1.03, .03], w = [[4, 1]], lado = 1) {
  const P = (u, v) => { const t = v * 2 - 1, larg = .27 * (v > .5 ? 1 : Math.sqrt(Math.max(.0, 1 - ((.5 - v) * 2) ** 2.2))), s = (u * 2 - 1) * larg; return [c[0] + lado * (.075 - .9 * s * s - .02 * t * t), c[1] + t * .4, c[2] + s]; };
  const D = (u, v) => [8 * 20, 235, u * 255, v * 255]; K.grade(8, 10, P, D, () => w); const Q = (u, v) => { const p = P(1 - u, v); p[0] -= lado * .02; return p; }; K.grade(8, 10, Q, () => [MAT.madeira * 20, 120, 0, 0], () => w);
  const borda = []; for (let i = 0; i <= 10; i++) borda.push(P(0, i / 10)); for (let i = 1; i <= 4; i++) borda.push(P(i / 4, 1)); for (let i = 9; i >= 0; i--) borda.push(P(1, i / 10));
  K.tubo(borda, () => .013, 5, [MAT.placa * 20, 180, 0, 0], () => w); K.tubo([0, .4, .8, 1].map(t => [c[0] + lado * (.07 + .05 * t), c[1] + .05, c[2]]), t => .062 * Math.sqrt(1 - t * t * .99), 8, [0, 200, 0, 0], w); return K;
}
export function arco(K = new Pecas(), c = [.383, .872, .04], w = [[4, 1]]) {
  const p = []; for (let i = -7; i <= 7; i++) { const t = i / 7; p.push([c[0], c[1] - .02 + .24 * t * t, c[2] + t * .78]); }
  K.tubo(p, t => .015 * (1 - Math.abs(t * 2 - 1) * .6) + .002, 5, [MAT.madeira * 20, 220, 0, 0], w); K.tubo([p[0], p[14]], () => .0035, 3, [MAT.pano * 20, 220, 0, 0], w); return K;
}
function duplicarTorcao(K, m) { // corrige a orientação dos triângulos pela normal média
  for (let i = 0; i < K.idx.length; i += 3) {
    const [a, b, c] = [K.idx[i], K.idx[i + 1], K.idx[i + 2]], p = k => [K.pos[k * 3], K.pos[k * 3 + 1], K.pos[k * 3 + 2]], n = V.cross(V.sub(p(b), p(a)), V.sub(p(c), p(a))), q = [0, 1, 2].map(j => K.nor[a * 3 + j] + K.nor[b * 3 + j] + K.nor[c * 3 + j]);
    if (V.dot(n, q) < 0) { K.idx[i + 1] = c; K.idx[i + 2] = b; }
  } return K;
}
export { duplicarTorcao as orientar };
export async function gerar() {
  const out = {}, cx = [[-.5, -.02, -.32], [.5, 1.92, .32]];
  const cav = corpoHumano('cavaleiro'), cruC = malhar(cav.f, ...cx, .0062, .02); out.cavaleiro = await finalizar(cruC, cav, 19000, .01); console.log('cavaleiro', cruC.idx.length / 3, '->', out.cavaleiro.idx.length / 3);
  out.espada = orientarN(espada());
  for (const [tipo, arma] of [['infante', K => escudo(espada(K))], ['lanceiro', K => escudo(lanca(K))], ['arqueiro', K => arco(K)]]) {
    const c = corpoHumano(tipo), cru = malhar(c.f, ...cx, .011, .02);
    for (const [l, alvo, er] of [[0, 2100, .02], [1, 620, .05], [2, 170, .14]]) {
      const m = await finalizar(cru, c, alvo, er), K = orientarN(arma(new Pecas())); let K2 = K; const esc = tipo !== 'arqueiro';
      if (l === 2) { K2 = new Pecas(); if (esc) K2.bloco([.5, 1.05, .03], [.012, .37, .24], [160, 230, 128, 128], [[4, 1]]); const z = tipo === 'lanceiro' ? [.45, 1.35] : tipo === 'infante' ? [.55, .55] : null; if (z) K2.bloco([mao[0], mao[1], mao[2] + z[0]], [.012, .022, z[1]], [140, 255, 0, 0], [[6, 1]]); orientarN(K2); } else if (l) { const s = await simplificar({ pos: new Float32Array(K.pos), idx: new Uint32Array(K.idx) }, l === 1 ? 110 : 26, .3); K2 = orientarN(reancorar(s, K)); }
      out[tipo + l] = juntar(m, K2); console.log(tipo + l, out[tipo + l].idx.length / 3);
    }
  }
  // destroços soltos
  const zero = [[0, 1]], solto = K => orientarN(K);
  out.pEspada = solto(espada(new Pecas(), [0, 0, -.4], zero)); out.pLanca = solto(lanca(new Pecas(), [0, 0, -.4], zero)); out.pEscudo = solto(escudo(new Pecas(), [0, 0, 0], zero));
  const el = { f: (x, y, z) => { let d = smin(elip([0, 0, 0], [.108, .105, .125]).d(x, y, z), elip([0, -.015, 0], [.182, .014, .198]).d(x, y, z), .015); return smax(d, -elip([0, -.03, 0], [.094, .1, .112]).d(x, y, z), .004); }, pesos: () => zero, mat: () => 0 };
  out.pElmo = await finalizar(malhar(el.f, [-.22, -.14, -.24], [.22, .14, .24], .009, .02), el, 260, .08);
  // elmo fechado solto: balde de topo chato, oco e aberto embaixo
  const ef = { f: (x, y, z) => smax(smin(tubo(0, .108, .103, -.14, .14, { s: 1.13, r: .022 }).d(x, y, z), tubo(0, .1105, .1105, -.002, .028, { s: 1.13, r: .004 }).d(x, y, z), .004), -tubo(0, .094, .09, -.2, .118, { s: 1.13, r: .01 }).d(x, y, z), .004), pesos: () => zero, mat: () => 0 };
  out.pElmoF = await finalizar(malhar(ef.f, [-.2, -.18, -.2], [.2, .18, .2], .009, .02), ef, 320, .06);
  // blocos quebrados de alvenaria (cubo unitário lascado)
  for (let k = 0; k < 3; k++) {
    const rnd = (s => () => (s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0, ((s ^ s >>> 14) >>> 0) / 4294967296))(k * 77 + 5), cortes = Array.from({ length: 13 }, () => { const n = V.norm([rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1]); return [n, .36 + rnd() * .16 + .12 * Math.max(...n.map(Math.abs))]; });
    const p = { f: (x, y, z) => { let d = caixa([0, 0, 0], [.5, .5, .5], .02).d(x, y, z); for (const [n, h] of cortes) d = smax(d, n[0] * x + n[1] * y + n[2] * z - h, .02); return d + .012 * Math.sin(x * 19 + k) * Math.sin(y * 23) * Math.sin(z * 17); }, pesos: () => zero, mat: () => 0 };
    out['pPedra' + k] = await finalizar(malhar(p.f, [-.6, -.6, -.6], [.6, .6, .6], .04, .08), p, 190, .08, .03);
  }
  const tb = new Pecas(); tb.bloco([0, 0, 0], [.11, .035, 1], [120, 230, 0, 0], zero); tb.tubo([[.05, 0, .98], [.07, .01, 1.3]], t => .05 * (1 - t) + .004, 4, [120, 230, 0, 0], zero, { ay: .5 }); tb.tubo([[-.05, 0, -.98], [-.02, .0, -1.4]], t => .055 * (1 - t) + .004, 4, [120, 230, 0, 0], zero, { ay: .5 }); out.pTabua = solto(tb);
  return out;
}
const orientarN = K => duplicarTorcao(K);
function reancorar(s, K) {
  const r = { pos: [...s.pos], idx: [...s.idx], nor: [], dad: [], osso: [], peso: [] };
  for (let i = 0; i < s.pos.length / 3; i++) { let b = 0, m = 1e9; for (let j = 0; j < K.n; j++) { const d = (K.pos[j * 3] - s.pos[i * 3]) ** 2 + (K.pos[j * 3 + 1] - s.pos[i * 3 + 1]) ** 2 + (K.pos[j * 3 + 2] - s.pos[i * 3 + 2]) ** 2; if (d < m) { m = d; b = j; } } r.nor.push(...K.nor.slice(b * 3, b * 3 + 3)); r.dad.push(...K.dad.slice(b * 4, b * 4 + 4)); r.osso.push(...K.osso.slice(b * 4, b * 4 + 4)); r.peso.push(...K.peso.slice(b * 4, b * 4 + 4)); }
  return r;
}
void curva; void clamp;
