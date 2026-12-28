// Vila do porto: o traçado de ruas, casas e cais sai de um colapso de função de onda (WFC) sobre uma grade de lotes.
// Também guarda o trecho de shader do "interior mapping", usado nas janelas das casas e nos camarotes dos navios.
'use strict';
const VILA = { x0: 158, z0: -50, c: 8, nx: 9, nz: 12 };
// Cada peça diz o que mostra em cada lado (N, L, S, O): g grama, r rua, b beira de rua, f frente de casa, w água.
// Dois lados vizinhos só podem se tocar se o par estiver em CASA_COM; a frente de casa só aceita beira de rua.
J.vilaPlano = function (alt) {
  const { x0, z0, c, nx, nz } = VILA, PECAS = [], novo = (t, lados, peso, giros) => { for (let r = 0; r < giros; r++) PECAS.push({ t, r, l: [0, 1, 2, 3].map(k => lados[(k - r + 4) % 4]), peso }); };
  novo('campo', 'gggg', 2.2, 1); novo('reta', 'rbrb', 1.1, 2); novo('curva', 'rrbb', .16, 4); novo('te', 'rrrb', .14, 4); novo('praca', 'rrrr', .12, 1); novo('fim', 'rbbb', .3, 4); novo('casa', 'fggg', 3.4, 4); novo('agua', 'wwww', 30, 1); novo('cais', 'rwww', .8, 4);
  const CASA_COM = new Set(['gg', 'rr', 'bf', 'fb', 'bg', 'gb', 'bb', 'ww', 'wg', 'gw', 'wb', 'bw']), NP = PECAS.length, DX = [0, 1, 0, -1], DZ = [-1, 0, 1, 0];
  // apoio[lado][a]: máscara das peças b que podem ficar do lado `lado` da peça a
  const apoio = DX.map((_, k) => PECAS.map(a => PECAS.reduce((m, b, j) => m | (CASA_COM.has(a.l[k] + b.l[(k + 2) % 4]) ? 1 << j : 0), 0)));
  const molhado = []; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { let m = 0; for (const [a, b] of [[.5, .5], [.2, .2], [.8, .2], [.2, .8], [.8, .8]]) if (alt(x0 + (i + a) * c, z0 + (j + b) * c) < NIVEL + .25) m++; molhado.push(m >= 3 ? 2 : m ? 1 : 0); }
  const conta = m => { let n = 0; while (m) { n += m & 1; m >>>= 1; } return n; };
  const tenta = s => {
    const r = semente(s), D = new Int32Array(nx * nz), pilha = [];
    const corta = (i, m) => { if ((D[i] & m) === D[i]) return true; D[i] &= m; if (!D[i]) return false; pilha.push(i); return true; };
    const espalha = () => { while (pilha.length) { const i = pilha.pop(), x = i % nx, z = i / nx | 0; for (let k = 0; k < 4; k++) { const a = x + DX[k], b = z + DZ[k]; if (a < 0 || b < 0 || a >= nx || b >= nz) continue; let m = 0; for (let p = 0; p < NP; p++) if (D[i] >> p & 1) m |= apoio[k][p]; if (!corta(b * nx + a, m)) return false; } } return true; };
    for (let i = 0; i < nx * nz; i++) { let m = 0; const x = i % nx, z = i / nx | 0; PECAS.forEach((p, j) => { const agua = p.t === 'agua' || p.t === 'cais'; if (molhado[i] === 2 ? !agua : agua || (molhado[i] === 1 && (p.t === 'casa' || p.t === 'praca' || p.t === 'te'))) return; for (let k = 0; k < 4; k++) { const a = x + DX[k], b = z + DZ[k]; if ((a < 0 || b < 0 || a >= nx || b >= nz) && !CASA_COM.has(p.l[k] + (agua ? 'w' : 'g'))) return; } m |= 1 << j; }); D[i] = m; }
    // a estrada do campo de batalha entra pelo oeste
    { const i = (nz >> 1) * nx; let m = 0; PECAS.forEach((p, j) => { if (p.l[3] === 'r' && p.t !== 'agua' && p.t !== 'cais') m |= 1 << j; }); D[i] = m; pilha.push(i); } for (let i = 0; i < nx * nz; i++) pilha.push(i); if (!espalha()) return null;
    for (; ;) { // colapsa sempre o lote com menos opções
      let m = -1, me = 99; for (let i = 0; i < nx * nz; i++) { const n = conta(D[i]), e = n + r() * .6; if (n > 1 && e < me) { me = e; m = i; } } if (m < 0) break;
      let tot = 0; for (let p = 0; p < NP; p++) if (D[m] >> p & 1) tot += PECAS[p].peso; let q = r() * tot, e = 0; for (let p = 0; p < NP; p++) if (D[m] >> p & 1) { e = p; if ((q -= PECAS[p].peso) <= 0) break; } D[m] = 1 << e; pilha.push(m); if (!espalha()) return null;
    }
    return Array.from(D, m => PECAS[31 - Math.clz32(m)]);
  };
  let plano = null, melhor = -1; for (let s = 0; s < 60; s++) { const p = tenta(911 + s * 7); if (!p) continue; const n = t => p.filter(q => q.t === t).length, nota = Math.min(n('casa'), 34) + 6 * Math.min(n('cais'), 3) + 4 * Math.min(n('praca'), 1) - (n('cais') ? 0 : 40); if (nota > melhor) { melhor = nota; plano = p; } }
  const V = { ...VILA, cel: plano || [], pos: i => [x0 + (i % nx + .5) * c, z0 + ((i / nx | 0) + .5) * c] };
  // distância à rua mais próxima, para pintar o chão batido
  V.rua = (x, z) => { const i = Math.floor((x - x0) / c), j = Math.floor((z - z0) / c); if (i < 0 || j < 0 || i >= nx || j >= nz || !plano) return 0; const p = plano[j * nx + i], u = (x - x0) / c - i - .5, v = (z - z0) / c - j - .5; if (p.t === 'praca') return 1; if (p.t === 'agua' || p.t === 'cais') return 0; let d = 9; p.l.forEach((s, k) => { if (s !== 'r') return; const t = prende(u * DX[k] + v * DZ[k], 0, .5); d = Math.min(d, Math.hypot(u - DX[k] * t, v - DZ[k] * t)); }); if (p.t === 'casa') d = Math.min(d, Math.hypot(u - DX[p.r] * .4, v - DZ[p.r] * .4) + .12); return suave(.26, .15, d); };
  V.dentro = (x, z, folga = 0) => x > x0 - folga && z > z0 - folga && x < x0 + nx * c + folga && z < z0 + nz * c + folga;
  return V;
};
// Interior mapping: atrás do vidro não existe geometria. O raio do olhar entra pelo ponto (uv) da janela e é cortado contra
// uma caixa imaginária, o cômodo; conforme a face atingida pinta-se piso de tábua, teto de viga ou parede com um móvel.
J.INTERIOR_GLSL = /* glsl */`
vec4 interior(vec2 uv,vec3 d,float sem){ // d no espaço da janela: x à direita, y para cima, z para dentro. Devolve a cor e a luz da vela
  d.z=max(d.z,.06);vec3 o=vec3(uv,0.),mn=vec3(-.9,-.45,0.),mx=vec3(1.9,1.5,2.4),t3=max((mn-o)/d,(mx-o)/d);float t=min(t3.x,min(t3.y,t3.z));vec3 p=o+d*t,cor;
  if(t3.z<=t3.x&&t3.z<=t3.y){cor=vec3(.34,.29,.22);float mv=step(abs(p.x-(.2+hs(vec2(sem,3.))*.9)),.36)*step(p.y,.42+.3*hs(vec2(sem,5.)));cor=mix(cor,vec3(.085,.055,.035),mv);cor*=.85+.15*hs(floor(p.xy*6.)+sem);}
  else if(t3.y<t3.x)cor=d.y<0.?vec3(.17,.115,.07)*(.65+.35*step(.08,fract(p.x*2.6))):vec3(.12,.09,.06)*(.55+.45*step(.25,fract(p.z*1.7)));
  else cor=vec3(.30,.25,.19)*(.8+.2*step(.5,fract(p.y*1.3+p.z*.4)));
  vec3 vela=vec3(.15+.7*hs(vec2(sem,1.)),.3,.8+.9*hs(vec2(sem,2.)));float dl=length(p-vela);return vec4(cor*exp(-t*.22),1./(1.+dl*dl*1.5));}
`;
