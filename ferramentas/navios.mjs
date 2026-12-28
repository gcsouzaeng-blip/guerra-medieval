// Converte os navios do jogo Mar de Ferro em malhas compactas para o Vale de Cinzas.
// Uso: cd ferramentas && npm install && node navios.mjs "C:\caminho\para\mar-de-ferro"
// Abre o construtor de navios do Mar de Ferro (js/ships.js, three r128) num navegador sem tela, colhe a geometria pronta,
// simplifica as peças miúdas, ordena os triângulos da peça maior para a menor (o jogo desenha só o começo da lista ao longe)
// e grava ../dados/navios.js. Precisa do pacote playwright instalado (npm install playwright) e de um Chromium.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { MeshoptSimplifier } from 'meshoptimizer';

const MAR = process.argv[2], TIPOS = (process.argv[3] || 'galeao,brigue,chalupa').split(',');
if (!MAR || !fs.existsSync(path.join(MAR, 'js/ships.js'))) { console.error('Informe a pasta do Mar de Ferro (a que tem js/ships.js).'); process.exit(1); }
const aqui = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
let chromium; for (const base of [import.meta.url, '/']) { try { ({ chromium } = createRequire(base)('playwright')); break; } catch (e) { } }
if (!chromium) { console.error('Instale o playwright: npm install playwright'); process.exit(1); }

// classes de material do jogo de destino
const CLASSE = { hull: 0, deck: 1, plank: 1, side: 2, wood: 3, raw: 3, darkWood: 4, yard: 5, black: 5, yellow: 6, carved: 6, gold: 7, iron: 8, red: 9, glass: 10, dim: 10, lantern: 11, canvas: 12, hemp: 12, hempDark: 12, boat: 12, blue: 13, sails: 20, staysails: 21, flags: 22 };
const PAGINA = `<!doctype html><meta charset="utf-8"><body><script src="/three.min.js"></script>
${['sim', 'bots', 'env', 'fx', 'parts', 'crew', 'ships'].map(n => `<script src="/js/${n}.js"></script>`).join('')}
<script>
const b64 = a => { const u = new Uint8Array(a.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
window.extrai = (tipo, CLASSE) => {
  const T = THREE, nav = Ships.build(tipo, 0), u = nav.userData, M = Ships.materials(), nome = new Map(); nav.updateMatrixWorld(true);
  for (const k in M) { const v = M[k]; if (v && v.isMaterial) nome.set(v, k); else if (Array.isArray(v)) v.forEach(x => x && x.isMaterial && nome.set(x, k)); else if (v && typeof v === 'object') for (const j in v) v[j] && v[j].isMaterial && nome.set(v[j], k); }
  const fora = new Set([...u.people.meshes, u.scars.hole, u.scars.wood]), grupoDe = x => { for (let p = x.parent; p; p = p.parent) { const i = u.masts.indexOf(p); if (i >= 0) return i + 1; } return 0; };
  const P = [], N = [], UV = [], C = [], cabos = [], v = new T.Vector3(), nm = new T.Matrix3(); let pano = 0;
  nav.traverse(x => {
    if (!x.isMesh || fora.has(x) || x.layers.mask !== 1) return; const mt = nome.get(x.material) || 'darkWood', gr = grupoDe(x), g0 = x.geometry;
    if (g0.attributes.rad) { const p = g0.attributes.position, n = p.count / 14; for (let i = 0; i < n; i++) { const a = v.fromBufferAttribute(p, i * 14).applyMatrix4(x.matrixWorld).toArray(), b = v.fromBufferAttribute(p, i * 14 + 7).applyMatrix4(x.matrixWorld).toArray(); cabos.push(...a, ...b, g0.attributes.rad.getX(i * 14), gr); } return; }
    const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv, cl = CLASSE[mt] ?? 4, extra = cl >= 20 ? pano++ : 0; nm.getNormalMatrix(x.matrixWorld);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(x.matrixWorld); P.push(v.x, v.y, v.z); if (n) v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); else v.set(0, 1, 0); N.push(v.x, v.y, v.z); UV.push(t ? t.getX(i) : 0, t ? t.getY(i) : 0); C.push(cl, gr, extra); }
  });
  const p = u.profile, len = u.len, conves = []; for (let k = 0; k <= 12; k++) { const t = k / 12, y = p.deckY(t); conves.push([p.zAt(t, y), y, p.side(t, y)]); }
  const d = Sim.TYPES[tipo];
  return { len, boca: d.beam, canhoes: d.guns, mastros: u.masts.map(m => [m.position.x, m.position.y, m.position.z]), fogos: u.fires.map(f => f.toArray()), conves, quilha: p.keel, borda: p.sheer(.5),
    P: b64(new Float32Array(P)), N: b64(new Float32Array(N)), UV: b64(new Float32Array(UV)), C: b64(new Uint8Array(C)), cabos };
};
window.OK = 1;
</script>`;

const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') { r.writeHead(200, { 'content-type': 'text/html' }); r.end(PAGINA); return; }
  const f = u === '/three.min.js' ? path.join(aqui, 'node_modules/three/build/three.min.js') : path.join(MAR, u);
  if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': 'text/javascript' }); r.end(fs.readFileSync(f));
});
await new Promise(r => srv.listen(0, r));
const nav = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), pag = await nav.newPage();
pag.on('pageerror', e => console.error('erro na página:', String(e).slice(0, 300)));
await pag.goto(`http://localhost:${srv.address().port}/`); await pag.waitForFunction('window.OK', null, { timeout: 60000 });
await MeshoptSimplifier.ready;

const bin = (s, T) => { const b = Buffer.from(s, 'base64'); return new T(b.buffer, b.byteOffset, b.length / T.BYTES_PER_ELEMENT); };
const b64 = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
const ERRO = +(process.env.ERRO || .012), MIUDO = .22, CORTES = [5, 1.2];   // tolerância da simplificação (m), peça descartada (m) e tamanhos que separam os níveis de detalhe

function converte(bruto) {
  const P = bin(bruto.P, Float32Array), N = bin(bruto.N, Float32Array), UV = bin(bruto.UV, Float32Array), C = bin(bruto.C, Uint8Array), nv = P.length / 3, nt = nv / 3;
  // componentes ligados, por posição soldada
  const pid = new Int32Array(nv), mapa = new Map(); let np = 0;
  for (let i = 0; i < nv; i++) { const k = Math.round(P[i * 3] * 2000) + ',' + Math.round(P[i * 3 + 1] * 2000) + ',' + Math.round(P[i * 3 + 2] * 2000); let q = mapa.get(k); if (q === undefined) { q = np++; mapa.set(k, q); } pid[i] = q; }
  const pai = Int32Array.from({ length: np }, (_, i) => i), acha = a => { while (pai[a] !== a) a = pai[a] = pai[pai[a]]; return a; };
  for (let f = 0; f < nt; f++) { const a = acha(pid[f * 3]); pai[acha(pid[f * 3 + 1])] = a; pai[acha(pid[f * 3 + 2])] = a; }
  const comp = new Map();
  for (let f = 0; f < nt; f++) { const r = acha(pid[f * 3]) + '|' + C[f * 9] + '|' + C[f * 9 + 1]; let o = comp.get(r); if (!o) comp.set(r, o = { tris: [], a: [1e9, 1e9, 1e9], b: [-1e9, -1e9, -1e9], cl: C[f * 9], gr: C[f * 9 + 1] }); o.tris.push(f); for (let k = 0; k < 3; k++) for (let d = 0; d < 3; d++) { const q = P[(f * 3 + k) * 3 + d]; if (q < o.a[d]) o.a[d] = q; if (q > o.b[d]) o.b[d] = q; } }
  const solidos = [], panos = []; let antes = 0, depois = 0;
  for (const o of comp.values()) {
    o.tam = Math.max(o.b[0] - o.a[0], o.b[1] - o.a[1], o.b[2] - o.a[2]); const pano = o.cl >= 20; if (!pano && o.tam < MIUDO) continue;
    // solda vértices iguais (posição, normal, uv) dentro da peça
    const ind = new Map(), vp = [], vn = [], vu = [], ve = [], idx = [];
    for (const f of o.tris) for (let k = 0; k < 3; k++) { const i = f * 3 + k, key = pid[i] + ',' + Math.round(N[i * 3] * 60) + ',' + Math.round(N[i * 3 + 1] * 60) + ',' + Math.round(N[i * 3 + 2] * 60) + ',' + Math.round(UV[i * 2] * 400) + ',' + Math.round(UV[i * 2 + 1] * 400); let q = ind.get(key); if (q === undefined) { q = vp.length / 3; ind.set(key, q); vp.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); vn.push(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]); vu.push(UV[i * 2], UV[i * 2 + 1]); ve.push(C[i * 3 + 2]); } idx.push(q); }
    let I = new Uint32Array(idx); antes += I.length / 3;
    if (!pano && o.cl > 2 && I.length > 36) { const [r] = MeshoptSimplifier.simplify(I, new Float32Array(vp), 3, 12, ERRO, ['ErrorAbsolute']); if (r.length >= 12) I = r; }
    depois += I.length / 3; if (process.env.DETALHE) { const e = (converte.est ||= {}), q = e[o.cl] ||= [0, 0]; q[0] += idx.length / 3; q[1] += I.length / 3; }
    // uv em metros pode começar longe de zero: traz para perto, a textura é contínua
    if (o.cl !== 0 && o.cl !== 10 && !pano) { let mu = 1e9, mv = 1e9; for (let i = 0; i < vu.length; i += 2) { mu = Math.min(mu, vu[i]); mv = Math.min(mv, vu[i + 1]); } mu = Math.floor(mu); mv = Math.floor(mv); for (let i = 0; i < vu.length; i += 2) { vu[i] -= mu; vu[i + 1] -= mv; } }
    (pano ? panos : solidos).push({ ...o, vp, vn, vu, ve, I });
  }
  const junta = lista => {
    lista.sort((a, b) => b.tam - a.tam); const usados = []; let n = 0, ni = 0;
    for (const o of lista) { const usa = new Map(); o.I.forEach(i => { if (!usa.has(i)) usa.set(i, n + usa.size); }); o.usa = usa; n += usa.size; ni += o.I.length; }
    let mx = 0; for (const o of lista) for (const q of o.vp) if (Math.abs(q) > mx) mx = Math.abs(q); const escala = mx * 1.0001, Pq = new Int16Array(n * 4), Nq = new Int8Array(n * 4), Uq = new Int16Array(n * 2), I = n > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let k = 0; const faixas = CORTES.map(() => 0);
    for (const o of lista) {
      for (const [i, j] of o.usa) { for (let d = 0; d < 3; d++) { Pq[j * 4 + d] = Math.round(o.vp[i * 3 + d] / escala * 32767); Nq[j * 4 + d] = Math.round(o.vn[i * 3 + d] * 127); } Pq[j * 4 + 3] = o.cl + 32 * o.gr; Nq[j * 4 + 3] = o.ve[i]; Uq[j * 2] = Math.max(-32767, Math.min(32767, Math.round(o.vu[i * 2] * 512))); Uq[j * 2 + 1] = Math.max(-32767, Math.min(32767, Math.round(o.vu[i * 2 + 1] * 512))); }
      for (const i of o.I) I[k++] = o.usa.get(i); CORTES.forEach((c, q) => { if (o.tam >= c) faixas[q] = k; });
    }
    return { n, escala, i32: n > 65535, faixas, P: b64(Pq), N: b64(Nq), U: b64(Uq), I: b64(I) };
  };
  const cb = bruto.cabos, nc = cb.length / 8, ec = cb.reduce((m, q, i) => i % 8 < 6 && Math.abs(q) > m ? Math.abs(q) : m, 0) * 1.0001, Cq = new Int16Array(nc * 8);
  for (let i = 0; i < nc; i++) { for (let d = 0; d < 6; d++) Cq[i * 8 + d] = Math.round(cb[i * 8 + d] / ec * 32767); Cq[i * 8 + 6] = Math.round(cb[i * 8 + 6] * 10000); Cq[i * 8 + 7] = cb[i * 8 + 7]; }
  const r4 = x => Math.round(x * 1000) / 1000, s = junta(solidos), p = junta(panos);
  if (converte.est) { console.log('  por classe (antes, depois):', JSON.stringify(converte.est)); converte.est = null; }
  console.log(`  ${nt} triângulos na origem, ${antes} aproveitados, ${depois} depois de simplificar; ${s.n} + ${p.n} vértices; ${nc} cabos; níveis ${s.faixas.map(f => f / 3)}`);
  return { len: bruto.len, boca: bruto.boca, canhoes: bruto.canhoes, quilha: r4(bruto.quilha), borda: r4(bruto.borda), mastros: bruto.mastros.map(m => m.map(r4)), fogos: bruto.fogos.map(m => m.map(r4)), conves: bruto.conves.map(m => m.map(r4)), solido: s, pano: p, cabos: { n: nc, escala: ec, D: b64(Cq) } };
}

const saida = {};
for (const t of TIPOS) { console.log(t); saida[t] = converte(await pag.evaluate(([t, c]) => extrai(t, c), [t, CLASSE])); }
await nav.close(); srv.close();
const txt = '// Gerado por ferramentas/navios.mjs a partir dos navios do jogo Mar de Ferro. Não edite à mão.\nwindow.NAVIOS=' + JSON.stringify(saida).replace(/\},"/g, '},\n"') + ';\n';
fs.writeFileSync(path.join(aqui, '../dados/navios.js'), txt); console.log('dados/navios.js', (txt.length / 1048576).toFixed(2), 'MiB');
