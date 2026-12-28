// Exército: centenas de soldados instanciados. A pose de cada um é um vetor de 11 números; o shader dobra os membros.
'use strict';
const POSE_GLSL = /* glsl */`
attribute vec4 aDados,skinIndex,skinWeight,aP0,aP1,aP2,aP3,aP4,aP5;flat out float vM;out vec2 vAD;out vec2 vEsc;flat out vec4 vI;
vec3 pS;
void gira(mat3 r,vec3 c,inout vec3 p,inout vec3 n){p=c+r*(p-c);n=r*n;}
void osso(int b,inout vec3 p,inout vec3 n){
  float s=sin(aP1.x),c=cos(aP1.x),a=aP1.y,g=aP1.w,fl=aP3.w,t=uT*15.+aP5.x*40.;
  if(b>=7){bool e=b<9;float k=e?1.:-1.;if(b==8||b==10)gira(rX(.10+max(0.,c*k)*1.25*min(a*1.3,1.)+g*1.5+fl*(.8+.7*sin(t+k))),vec3(k*.115,.52,.012),p,n);
    gira(rZ(k*(.05+g*.14))*rX(-s*k*a-g*(e?1.25:.45)-fl*.8*sin(t*.9+k*1.6)),vec3(k*.1,.95,0.),p,n);}
  else{
    if(b==4)gira(rX(aP2.w-fl*.5),vec3(.295,1.19,-.02),p,n);if(b==6)gira(rX(aP2.y-fl*.5),vec3(-.295,1.19,-.02),p,n);
    if(b==3||b==4)gira(rZ(aP3.y+fl*.9)*rX(aP2.z+s*a*.55-fl*(1.6+.9*sin(t*1.1))),vec3(.2,1.455,-.01),p,n);
    if(b==5||b==6)gira(rZ(aP3.x-fl*.9)*rX(aP2.x-s*a*.40-fl*(1.6+.9*cos(t*1.2))),vec3(-.2,1.455,-.01),p,n);
    if(b==2)gira(rX(-aP1.z*.8)*rY(-aP3.z*.6),vec3(0.,1.55,0.),p,n);
    if(b>=1)gira(rY(aP3.z-s*a*.16)*rX(aP1.z),vec3(0.,1.1,0.),p,n);
  }
}`, POSE_VN = /* glsl */`
  vM=floor(aDados.x*12.75+.5);vAD=aDados.yz;vEsc=aDados.zw;vI=aP5;
  {vec3 p1=position,n1=normal;osso(int(skinIndex.x+.5),p1,n1);if(skinWeight.y>.05){vec3 p2=position,n2=normal;osso(int(skinIndex.y+.5),p2,n2);float w=skinWeight.x/(skinWeight.x+skinWeight.y);p1=mix(p2,p1,w);n1=mix(n2,n1,w);}
  if(aP5.w>1.5&&vM>5.5)p1=vec3(0.,.9,0.);
  p1.y-=aP1.w*.26-abs(cos(aP1.x))*.045*aP1.y;float al=.95+.13*aP5.x;p1*=al;vec3 c0=vec3(0.,.9,0.);p1=rq(aP4,p1-c0)+c0;n1=rq(aP4,n1);mat3 y=rY(aP0.w);pS=y*p1+aP0.xyz;objectNormal=y*n1;}`;
const [S_NORMAL, S_VOA, S_CAIDO, S_MORTO, S_BOCA] = [0, 1, 2, 3, 4], INIMIGO = 0, ALIADO = 1;
J.criaExercito = function (cena) {
  const X = J.exercito = { s: [], grupos: [], moral: 1, mortos: 0, reserva: Math.round(J.q.soldados * .35) }, S = X.s, NT = J.q.soldados;
  // ---------- malhas: 3 tipos × 3 níveis de detalhe ----------
  const TIPOS = ['infante', 'lanceiro', 'arqueiro'], lotes = [];
  for (let t = 0; t < 3; t++) for (let l = 0; l < 3; l++) {
    const g0 = geometria(TIPOS[t] + l), g = new THREE.InstancedBufferGeometry(); for (const a of ['position', 'normal', 'aDados', 'skinIndex', 'skinWeight']) g.setAttribute(a, g0.attributes[a]); g.setIndex(g0.index);
    const b = new THREE.InstancedInterleavedBuffer(new Float32Array(NT * 24), 24); b.setUsage(THREE.DynamicDrawUsage); for (let k = 0; k < 6; k++) g.setAttribute('aP' + k, new THREE.InterleavedBufferAttribute(b, 4, k * 4)); g.instanceCount = 0;
    const m = new THREE.Mesh(g); m.frustumCulled = false; J.usa(m, { nome: 'tropa', preen: 1.3, rim: .6, uni: J.uTropa ||= uTexHumano(), vsPars: POSE_GLSL, vsNormal: POSE_VN, vs: 'transformed=pS;', fsPars: HUMANO_PARS + 'flat in vec4 vI;', fs: 'float semc=vI.x*31.,ferrugem=.55+.75*fract(vI.x*7.3),sangue=vI.z,queima=clamp(vI.y,0.,1.);float ld=mod(vI.w,2.);float brasao=ld,pinta=1.;vec3 pano=mix(' + CL_GLSL(0) + ',' + CL_GLSL(1) + ',ld)*(.75+.45*fract(vI.x*3.7));float lj=smoothstep(22.,95.,length(cameraPosition-vPW))*(1.-queima);vec3 viva=pano;pano=mix(pano*mix(.62,.30,ld)+vec3(.010,.009,.007),viva,lj);' + HUMANO_FS + '/* perto é pano gasto; longe a cor do lado ganha força */float tec=m==3||m==8?1.:0.;alb=mix(alb,viva*1.5,lj*.55);emi+=viva*(1.-queima)*(lj*.16+uNoite*(.022*tec+.22*lj))*mix(1.,1.6,ld);' }); if (l === 2) m.receiveShadow = false; m.userData.semReflexo = 1; cena.add(m); lotes.push({ g, b, a: b.array, n: 0 });
  }
  // ---------- soldados e grupos ----------
  const novo = (lado, tipo, x, z, grp, sx, sz) => { const s = { i: S.length, lado, tipo, x, z, y: 0, yaw: lado ? Math.PI : 0, vx: 0, vz: 0, vy: 0, est: S_NORMAL, tE: 0, hp: (tipo === 2 ? 26 : tipo ? 38 : 44) * (lado ? 1.45 : 1), sem: Math.random(), fase: Math.random() * TAU, q: new THREE.Quaternion(), w: _v(), fogo: 0, queima: 0, sangue: 0, solto: false, grp, sx, sz, alvo: null, modo: 0, pensa: Math.random() * .5, atk: -1, cool: Math.random() * 3, medo: 0, cor: entre(.6, 1.3), foge: 0, muro: false, p: new Float32Array(11), pt: new Float32Array(11), d: 0, dQ: 0 }; s.y = J.chaoY(x, z, 99); S.push(s); return s; };
  const grupo = (lado, tipo, n, x, z, col, o = {}) => { const g = { lado, tipo, x, z, dx: x, dz: z, yaw: lado ? Math.PI : 0, vel: 1.5, n, ...o }; X.grupos.push(g); for (let i = 0; i < n; i++) { const c = i % col, r = i / col | 0, sx = (c - (Math.min(col, n - r * col) - 1) / 2) * (o.esp || 1.35) + entre(-.18, .18), sz = r * (o.fil || 1.7) + entre(-.2, .2), s = novo(lado, Array.isArray(tipo) ? tipo[(r === 0 ? 0 : 1) % tipo.length] : tipo, x + sx, z + (lado ? sz : -sz), g, sx, sz); if (o.muro) { s.muro = true; } } return g; };
  X.monta = () => {
    const f = k => Math.round(NT * k); X.grupos.length = S.length = 0; X.mortos = 0; X.moral = 1; X.reserva = Math.round(NT * .35); X.reservaA = Math.round(NT * .6);
    X.linhaA = [grupo(ALIADO, [1, 0], f(.09), -34, 138, 11), grupo(ALIADO, [1, 0], f(.09), 24, 140, 11), grupo(ALIADO, 2, f(.04), -5, 152, 12, { fil: 2.2 })];
    X.linhaI = [grupo(INIMIGO, [1, 0], f(.10), -48, 58, 12), grupo(INIMIGO, [0, 1], f(.11), 0, 62, 12), grupo(INIMIGO, [1, 0], f(.10), 50, 58, 12)]; grupo(INIMIGO, 2, f(.07), -26, 34, 14, { fil: 2.2, esp: 1.7 }); grupo(INIMIGO, 2, f(.07), 28, 34, 14, { fil: 2.2, esp: 1.7 });
    grupo(INIMIGO, [1, 0], f(.08), -44, -52, 10); grupo(INIMIGO, [0, 1], f(.08), 40, -50, 10); grupo(INIMIGO, [1, 0], f(.05), 0, -140, 8);
    const zM = CASTELO.z + CASTELO.b - 6; grupo(INIMIGO, 2, f(.045), -24, zM, 99, { muro: true, esp: 2.1 }); grupo(INIMIGO, 2, f(.045), 24, zM, 99, { muro: true, esp: 2.1 }); X.guarda = grupo(INIMIGO, [0, 1], NT - S.length, 0, CASTELO.z + 20, 7);
    X.totalI = S.filter(s => !s.lado).length + X.reserva; X.vivos = [X.totalI - X.reserva, S.length - (X.totalI - X.reserva)]; X.totalA = X.vivos[1] + X.reservaA;
  };
  // ---------- grade espacial ----------
  const GN = 180, GC = 4, cab = new Int32Array(GN * GN), prox = new Int32Array(NT), gc = (x, z) => { const i = Math.floor(x / GC) + GN / 2, j = Math.floor((z + 20) / GC) + GN / 2; return i < 0 || j < 0 || i >= GN || j >= GN ? -1 : j * GN + i; };
  const perto = X.perto = (x, z, r, f) => { const n = Math.ceil(r / GC); for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const c = gc(x + i * GC, z + j * GC); if (c < 0) continue; for (let k = cab[c]; k >= 0; k = prox[k]) { const s = S[k], dx = s.x - x, dz = s.z - z, d = dx * dx + dz * dz; if (d < r * r) f(s, Math.sqrt(d)); } } };
  // ---------- dano ----------
  const conta = s => { if (s.contado) return; s.contado = true; X.vivos[s.lado]--; if (!s.lado) { X.mortos++; J.jogo && J.jogo.abate(s); } perto(s.x, s.z, 9, q => { if (q.lado === s.lado) q.medo += .16 / q.cor; }); };
  X.larga = s => { if (s.solto) return; s.solto = true; const v = () => entre(-2.5, 2.5); if (s.d < 90) { if (s.tipo < 2) J.fisica.solta('escudo', s.x, s.y + 1.2, s.z, s.vx * .7 + v(), 3 + Math.random() * 3, s.vz * .7 + v(), 1, 1, 1, null, s.queima, s.lado); if (s.tipo !== 2) J.fisica.solta(s.tipo ? 'lanca' : 'espada', s.x, s.y + 1.3, s.z, s.vx * .8 + v(), 2 + Math.random() * 4, s.vz * .8 + v()); if (Math.random() < .3) J.fisica.solta('elmo', s.x, s.y + 1.8, s.z, s.vx + v(), 4, s.vz + v()); } };
  X.lanca = (s, vx, vy, vz) => { if (s.est === S_BOCA) return; s.vx = vx; s.vy = vy; s.vz = vz; s.est = S_VOA; s.tE = 0; s.atk = -1; const v = Math.hypot(vx, vy, vz); s.w.set(vz, entre(-2, 2), -vx).multiplyScalar(.45).add(_v(entre(-2, 2), 0, entre(-2, 2))); s.y += .05; if (v > 7) X.larga(s); };
  X.fere = (s, d, vx = 0, vy = 0, vz = 0, sangra = true) => {
    if (s.est === S_MORTO && s.y < 900) { if (Math.hypot(vx, vy, vz) > 3) X.lanca(s, vx, vy, vz); return false; } s.hp -= d; s.medo += .1; const morre = s.hp <= 0 && !s.contado; if (sangra && s.d < 80) { s.sangue = Math.min(1, s.sangue + .4); for (let k = 0; k < 4; k++) J.part.solta(SANGUE, s.x, s.y + 1.2, s.z, vx * .3 + entre(-1.6, 1.6), entre(.6, 3), vz * .3 + entre(-1.6, 1.6), 1.2, .03, .07); }
    if (morre) { conta(s); if (sangra) T.marcar(1, s.x + entre(-.3, .3), s.z + entre(-.3, .3), entre(.7, 1.3), .85); J.som && J.som.grito(s.x, s.y + 1.5, s.z); } if (morre || Math.hypot(vx, vy, vz) > 3.2) X.lanca(s, vx || entre(-1, 1), vy || 1.2, vz || entre(-1, 1)); return morre;
  };
  X.queima = (x, z, r, d) => perto(x, z, r + .4, s => { if (s.est === S_BOCA || J.t - s.dQ < .12) return; s.dQ = J.t; if (s.est === S_MORTO) { s.queima = Math.min(1, s.queima + .08); return; } s.fogo = Math.max(s.fogo, entre(2.2, 4)); s.hp -= d * .35; s.medo += .5; s.queima = Math.min(1, s.queima + .10); });
  X.esmaga = (x, z, r) => { let n = 0; perto(x, z, r, (s, d) => { if (s.est === S_MORTO || s.est === S_BOCA || s.y - T.alt(x, z) > 4) return; const k = 4 / (d + .5); X.fere(s, 90, (s.x - x) * k, 1.6, (s.z - z) * k); n++; }); return n; };
  X.sopra = (x, y, z, r, f, dano = 0) => { let n = 0; perto(x, z, r, (s, d) => { if (s.est === S_BOCA) return; const D = Math.hypot(d, s.y + 1 - y), k = f * Math.pow(1 - Math.min(1, D / r), .7) * entre(.7, 1.15); if (k < 2.6) { s.medo += .04; return; } const h = Math.max(d, .8); if (dano) X.fere(s, dano * k / f, (s.x - x) / h * k, k * .55 + 1.5, (s.z - z) / h * k, false); else X.lanca(s, (s.x - x) / h * k, k * .5 + 1, (s.z - z) / h * k); n++; }); return n; };
  X.golpeia = (p, r, dano, vx, vy, vz, max = 99, lado = -1) => { const a = []; perto(p.x, p.z, r + .4, (s, d) => { if (s.est === S_MORTO || s.est === S_BOCA || lado === s.lado || Math.abs(s.y + 1 - p.y) > r + 1.1) return; a.push([d, s]); }); a.sort((q, w) => q[0] - w[0]); let n = 0; for (const [, s] of a) { if (n++ >= max) break; X.fere(s, dano, vx, vy, vz); } return Math.min(n, max); };
  X.agarra = (p, r) => { let m = null, md = 9; perto(p.x, p.z, r, (s, d) => { if (s.est === S_MORTO || s.est === S_BOCA || s.lado || Math.abs(s.y + 1 - p.y) > r + 1.4) return; if (d < md) { md = d; m = s; } }); if (m) { m.est = S_BOCA; m.tE = 0; X.larga(m); } return m; };
  X.solta = (s, vx, vy, vz) => { if (s.est !== S_BOCA) return; s.est = S_NORMAL; X.fere(s, 999, vx, vy, vz); };
  // ---------- flechas ----------
  { const NF = Math.round(NT * .7), g = new THREE.CylinderGeometry(.012, .012, .85, 5); g.rotateX(Math.PI / 2); const h = new THREE.ConeGeometry(.03, .1, 4); h.rotateX(Math.PI / 2); h.translate(0, 0, .46); const p = [], n = [], id = []; for (const q of [g, h]) { const o = p.length / 3; p.push(...q.attributes.position.array); n.push(...q.attributes.normal.array); id.push(...[...q.index.array].map(i => i + o)); } for (const a of [0, 1.57]) { const o = p.length / 3, c = Math.cos(a) * .055, s = Math.sin(a) * .055; p.push(c, s, -.42, -c, -s, -.42, -c, -s, -.26, c, s, -.26); n.push(...Array(4).fill([-Math.sin(a), Math.cos(a), 0]).flat()); id.push(o, o + 1, o + 2, o, o + 2, o + 3, o, o + 2, o + 1, o, o + 3, o + 2); }
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); ge.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); ge.setIndex(id); const m = new THREE.InstancedMesh(ge, null, NF); J.usa(m, { nome: 'flecha', sombra: false, fs: 'alb=vPR.z>.40?vec3(.10,.095,.09):vPR.z<-.25?vec3(.25,.22,.17):vec3(.10,.065,.038);rug=.7;' }); m.frustumCulled = false; m.count = 0; m.userData.semReflexo = 1; cena.add(m);
    const F = X.flechas = []; let cur = 0; const M = new THREE.Matrix4(), Q = _q(), V = _v(), D = _v(), E = _v(); X.atira = (x, y, z, vx, vy, vz, lado) => { const f = F.length < NF ? (F.push({}), F[F.length - 1]) : F[cur = (cur + 1) % NF]; Object.assign(f, { x, y, z, vx, vy, vz, lado, preso: 0, vida: 6 }); };
    X.passoFlechas = dt => { let k = 0; const c = J.cam.position; for (const f of F) { if (f.vida <= 0) continue; f.vida -= dt; if (!f.preso) { f.vy -= 9.81 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; const h = T.chao(f.x, f.z); if (f.y < h) { f.y = h + .1; f.preso = 1; f.vida = 14; } else if (f.lado === INIMIGO && J.jogo.flecha(f)) { f.vida = 0; continue; } else if (f.y < h + 2.2) perto(f.x, f.z, .6, s => { if (s.lado !== f.lado && s.est === S_NORMAL && !f.preso && f.vida > 0) { f.vida = 0; if (s.tipo < 2 && !s.solto && Math.random() < .78) { if (s.d < 40) J.som && J.som.madeira(s.x, s.y + 1.2, s.z, .4); } else X.fere(s, 12, f.vx * .05, .5, f.vz * .05); } }); D.set(f.vx, f.vy, f.vz).normalize(); f.dx = D.x; f.dy = D.y; f.dz = D.z; } if (f.vida <= 0) continue; Q.setFromUnitVectors(EZ, D.set(f.dx, f.dy, f.dz)); const e = 1 + Math.min(1.6, V.set(f.x, f.y, f.z).distanceTo(c) * .012); m.setMatrixAt(k++, M.compose(V, Q, E.set(e, e, 1))); } m.count = k; m.instanceMatrix.needsUpdate = true; }; }
  // ---------- comportamento ----------
  const Dg = J.dragao, K = J.cav, tp = _v(), qa = _q(), eixo = _v(), nn = _v();
  const deita = s => { // orientação deitada sobre o terreno
    T.normal(s.x, s.z, nn); qa.setFromAxisAngle(EY, s.yaw); eixo.copy(nn).applyQuaternion(qa.invert()); const f = _v(0, 0, 1).applyQuaternion(s.q), sg = f.dot(eixo) > 0 ? 1 : -1; qa.setFromUnitVectors(f.normalize(), eixo.multiplyScalar(sg)); return qa.multiply(s.q); };
  const pensa = s => {
    s.pensa = entre(.3, .55); if (s.fogo > 0) { s.modo = 5; return; } if (s.foge > 0) { s.modo = 4; return; }
    if (!s.lado && s.medo > 1.0 + s.cor || (X.debandada && !s.lado)) { s.medo = 0; s.foge = entre(5, 9); s.modo = 4; return; }
    s.alvo = null; const dD = Math.hypot(Dg.p.x - s.x, Dg.p.z - s.z), noChao = Dg.chao > .5 && Dg.vida > 0;
    if (s.tipo === 2) { s.modo = 3; return; } if (s.muro) { s.modo = 0; return; }
    if (!s.lado && !K.montado && K.vida > 0) { const d = Math.hypot(K.g.position.x - s.x, K.g.position.z - s.z); if (d < 24 && Math.abs(K.g.position.y - s.y) < 4) { s.modo = 1; return; } }
    if (!s.lado && noChao && dD < 28) { s.modo = 2; return; }
    let m = null, md = 13; perto(s.x, s.z, 13, (q, d) => { if (q.lado !== s.lado && q.est === S_NORMAL) { const c = d + (q.nAt || 0) * 1.6; if (c < md) { md = c; m = q; } } }); if (m) { s.alvo = m; s.modo = 6; m.nAt = (m.nAt || 0) + 1; return; } s.modo = 0;
  };
  X.fichas = 0;
  const passoSoldado = (s, dt) => {
    s.d = Math.hypot(s.x - J.cam.position.x, s.z - J.cam.position.z, s.y - J.cam.position.y); const P = s.pt; s.tE += dt;
    if (s.est === S_BOCA) { P.set([.2, .2, .1, 0, -.4, 0, -.4, 0, 0, 0, .8]); return; }
    if (s.est === S_MORTO) { P.set([.25, .05, .12, -.3, -.4, -.5, -.5, -1.3 + s.sem * .8, 1.3 - s.sem, .2, 0]); if (s.fogo > 0) { s.fogo -= dt * .5; s.queima = Math.min(1, s.queima + dt * .15); if (Math.random() < dt * 5) J.part.solta(FOGO, s.x + entre(-.5, .5), s.y + .95, s.z + entre(-.5, .5), 0, .8, 0, .6, .3, .6, .8); }
      if (s.tE > 26 && (s.lado || s.d > 60 || X.mortos > NT * .5)) { if (s.tE > 30) { if (!s.lado && X.reserva > 0 && s.d > 40) { X.reserva--; renasce(s); } else if (s.lado && X.reservaA > 0 && s.d > 40) { X.reservaA--; renasce(s); } else s.y = s.tE > 60 && s.d > 60 ? -999 : s.y; } } return; }
    if (s.est === S_VOA) {
      s.vy -= 9.81 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; const w = s.w.length(); if (w > .01) { tp.copy(s.w).divideScalar(w); qa.setFromAxisAngle(EY, -s.yaw); tp.applyQuaternion(qa); qa.setFromAxisAngle(tp, w * dt); s.q.premultiply(qa).normalize(); }
      P.set([.3, .1, .3, 0, -.5, 0, -.5, 0, 0, 0, s.hp > 0 ? 1 : .45]); const h = T.chao(s.x, s.z) - .72; if (s.y < h) { const v = -s.vy; s.y = h; if (v > 9 && s.hp > 0) { s.hp -= (v - 7) * 7; if (s.hp <= 0) conta(s); } if (v > 4) { J.part.nuvem(POEIRA, s.x, h + .8, s.z, 2, .5, 2, 1.1, .3, 1.3, .35); T.afundar(2, s.x, s.z, .55, .3, s.yaw, .5); if (s.d < 40) J.som && J.som.corpo(s.x, h, s.z); } s.vy = v > 3.5 ? v * .22 : 0; const k = v > 3.5 ? .6 : Math.exp(-5 * dt); s.vx *= k; s.vz *= k; s.w.multiplyScalar(k * .8); s.q.slerp(deita(s), v > 3.5 ? .35 : 1 - Math.exp(-9 * dt)); if (Math.hypot(s.vx, s.vz) < .5 && !s.vy) { s.q.copy(deita(s)); s.est = s.hp > 0 ? S_CAIDO : S_MORTO; s.tE = 0; if (s.hp <= 0) { conta(s); X.larga(s); } } if (T.alt(s.x, s.z) < NIVEL - .5 && J.fogo.derretido(s.x, s.z)) { s.hp = 0; conta(s); s.est = S_MORTO; s.y = -999; J.part.nuvem(AGUA, s.x, NIVEL, s.z, 8, .8, 5, .8, .1, .2, .8); } } return;
    }
    if (s.est === S_CAIDO) { P.set([.1, .05, .1, -.3, -.4, -.4, -.4, -.6, .6, 0, 0]); if (s.tE > 1.2 + s.sem * 1.6) { const k = 1 - Math.exp(-4 * dt); s.q.slerp(qa.identity(), k); s.y = persegue(s.y, J.chaoY(s.x, s.z, s.y + 2), 4, dt); if (Math.abs(s.q.w) > .995) { s.q.identity(); s.est = S_NORMAL; s.vx = s.vz = 0; s.medo += .3; } } return; }
    // ---- em pé ----
    if ((s.pensa -= dt) < 0) pensa(s); s.medo = Math.max(0, s.medo - dt * .035); s.foge -= dt; s.cool -= dt; let ax = 0, az = 0, vel = 0, olha = null; const g = s.grp;
    if (s.fogo > 0) { s.fogo -= dt; s.hp -= dt * 13; s.queima = Math.min(.9, s.queima + dt * .22); if (Math.random() < dt * (s.d < 70 ? 16 : 5)) J.part.solta(FOGO, s.x + entre(-.25, .25), s.y + entre(.5, 1.7), s.z + entre(-.25, .25), s.vx * .5, 1.2, s.vz * .5, entre(.35, .7), .28, .75, .85); if (s.d < 90 && Math.random() < dt * 3) J.luz(s.x, s.y + 1.4, s.z, 60); if (s.hp <= 0) { conta(s); X.lanca(s, s.vx * .5, .6, s.vz * .5); return; } if (s.fogo <= 0) s.modo = 0; }
    const modo = s.modo; const alvoC = modo === 1 ? K.g.position : modo === 2 ? Dg.p : modo === 6 && s.alvo ? s.alvo : null;
    if (modo === 5) { const a = s.sem * TAU + J.t * (1.1 + s.sem) * (s.i % 2 ? 1 : -1); ax = Math.sin(a); az = Math.cos(a); vel = 4.3; }
    else if (modo === 4) { let dx = s.x - Dg.p.x, dz = s.z - Dg.p.z; if (Math.hypot(dx, dz) > 90) { dx = s.sem - .5; dz = s.lado ? 1 : -1; } const d = Math.hypot(dx, dz) || 1; ax = dx / d; az = dz / d - .25; vel = 4.4; }
    else if (alvoC) {
      if (modo === 6 && (s.alvo.est !== S_NORMAL)) { s.pensa = 0; s.alvo = null; } else {
        const dx = alvoC.x - s.x, dz = alvoC.z - s.z, d = Math.hypot(dx, dz) || 1; olha = Math.atan2(dx, dz); const al = modo === 2 ? (s.tipo ? 6.4 : 4.6) : s.tipo ? 2.2 : 1.45, ficha = modo !== 1 || X.fichas < 4 || s.atk >= 0, quer = ficha ? al : 3.6 + s.sem * 2.2; if (modo === 1 && d < al + 1 && s.cool < 1) X.fichas++;
        if (d > quer) { ax = dx / d; az = dz / d; vel = d > quer + 4 ? 3.9 : 1.9; } else if (d < quer * .62) { ax = -dx / d; az = -dz / d; vel = 1.5; } else { const l = s.i % 2 ? 1 : -1; ax = dz / d * l; az = -dx / d * l; vel = modo === 1 && !ficha ? .9 : 0; }
        if (d < al + .5 && s.cool < 0 && s.atk < 0 && ficha) { s.atk = 0; s.bateu = false; s.cool = entre(1.3, 3) * (modo === 1 ? 1.25 : 1); }
        if (s.atk >= .45 && !s.bateu) { s.bateu = true; if (d < al + 1) { if (modo === 6) X.fere(s.alvo, s.tipo ? 13 : 15, dx / d, .5, dz / d); else if (modo === 1) J.jogo.fereCav(s.tipo ? 9 : 7, s.x, s.z); else J.jogo.fereDragao(s.tipo ? .5 : .24, 'corpo', s.x, s.y + 1.6, s.z); if (s.d < 45) J.som && J.som.metal(s.x, s.y + 1.3, s.z, .3); } }
      }
    } else if (modo === 3) { // arqueiro
      let a = null, dA = 1e9; if (!s.lado) { if (!K.montado && K.vida > 0) { a = K.g.position; dA = Math.hypot(a.x - s.x, a.z - s.z); } const dd = Math.hypot(Dg.p.x - s.x, Dg.p.z - s.z); if (Dg.vida > 0 && dd < 135 && dd < dA * 1.4) { a = Dg.p; dA = dd; } } if (dA > 135) { const o = s.lado ? X.linhaI : X.linhaA, h = o[s.i % 2]; a = _v(h.x + entre(-6, 6), 0, h.z); a.y = T.alt(a.x, a.z); dA = Math.hypot(a.x - s.x, a.z - s.z); if (dA > 135 || h.vazio) a = null; }
      if (a) { olha = Math.atan2(a.x - s.x, a.z - s.z); if (s.cool < 0) { s.atk = 0; s.bateu = false; s.cool = entre(3.2, 5.5); } if (s.atk > .72 && !s.bateu) { s.bateu = true; const V = 46, t = dA / V * 1.06, er = .012 * dA + .6, voo = a === Dg.p, tx = a.x + (voo ? Dg.v.x * t : 0) + entre(-er, er), tz = a.z + (voo ? Dg.v.z * t : 0) + entre(-er, er), ty = a.y + (voo ? 2 + Dg.v.y * t : 1) + entre(-er, er) * .6; X.atira(s.x, s.y + 1.5, s.z, (tx - s.x) / t, (ty - s.y - 1.5) / t + 4.9 * t, (tz - s.z) / t, s.lado); if (s.d < 60) J.som && J.som.arco(s.x, s.y, s.z); } }
      const dS = Math.hypot(g.x + s.sx - s.x, g.z + (s.lado ? s.sz : -s.sz) - s.z); if (dS > 1.6 && s.atk < 0 && !s.muro) { ax = (g.x + s.sx - s.x) / dS; az = (g.z + (s.lado ? s.sz : -s.sz) - s.z) / dS; vel = 2; olha = null; }
    } else { const dx = g.x + s.sx - s.x, dz = g.z + (s.lado ? s.sz : -s.sz) - s.z, d = Math.hypot(dx, dz); if (d > .5) { ax = dx / d; az = dz / d; vel = Math.min(d > 9 ? 3.6 : 1.7, d * 1.5); } if (d < 2) olha = g.yaw; }
    // separação, obstáculos e muros
    let sx = 0, sz = 0; if (!s.muro) { perto(s.x, s.z, 1.15, (q, d) => { if (q === s || q.est === S_MORTO || q.est === S_BOCA) return; const k = (1.15 - d) / (d + .05); sx += (s.x - q.x) * k; sz += (s.z - q.z) * k; }); for (const o of J.obst) { const dx = s.x - o.x, dz = s.z - o.z, d2 = dx * dx + dz * dz, r = o.r + .7; if (d2 < r * r && o.on) { const d = Math.sqrt(d2) + .01; sx += dx / d * 2.4; sz += dz / d * 2.4; } } if (Dg.chao > .5 && modo !== 2) { const dx = s.x - Dg.p.x, dz = s.z - Dg.p.z, d = Math.hypot(dx, dz); if (d < 5) { sx += dx / (d + .1) * 2; sz += dz / (d + .1) * 2; } } }
    const lento = s.atk >= 0 ? .25 : 1; s.vx = persegue(s.vx, ax * vel * lento + sx * 1.6, 7, dt); s.vz = persegue(s.vz, az * vel * lento + sz * 1.6, 7, dt); const nx = s.x + s.vx * dt, nz = s.z + s.vz * dt; if (!s.muro) { const h = J.chaoY(nx, nz, s.y); if (h - s.y > 1.1) { s.vx *= -.3; s.vz *= -.3; } else { s.x = nx; s.z = nz; if (h < s.y - 1.6) { X.lanca(s, s.vx, .5, s.vz); return; } s.y = h > s.y ? h : persegue(s.y, h, 14, dt); } } else { const h = J.chaoY(s.x, s.z, 99); if (h < s.y - 1.2) { X.lanca(s, entre(-1, 1), .5, entre(0, 2)); return; } s.y = h; }
    if (s.d < 34 && Math.random() < dt * .8 && vel > 1) T.afundar(2, s.x, s.z, .3, .18, s.yaw, .4); if (T.alt(s.x, s.z) < NIVEL - .4 && J.fogo.derretido(s.x, s.z)) { X.lanca(s, 0, .4, 0); s.hp = 0; return; }
    const v = Math.hypot(s.vx, s.vz); if (olha === null && v > .4) olha = Math.atan2(s.vx, s.vz); if (olha !== null) s.yaw += angulo(olha - s.yaw) * (1 - Math.exp(-8 * dt)); s.fase += dt * (2.2 + v * 2.05) * (v > .25 ? 1 : 0);
    // pose
    const re = Math.sin(J.t * 1.6 + s.sem * 9) * .03, cor = suave(2.4, 4, v), am = Math.min(1, v / 2.6) * (.55 + .35 * cor); if (s.atk >= 0) { s.atk += dt / (s.tipo === 2 ? 1.5 : s.tipo ? .85 : .75); if (s.atk > 1) s.atk = -1; } const k = s.atk;
    if (s.fogo > 0) P.set([am, .15, .05, 0, -.4, 0, -.4, 0, 0, Math.sin(J.t * 9) * .4, 1]);
    else if (s.tipo === 2) k >= 0 ? P.set([am, -.05, .08, k < .72 ? mistura(-.8, -1.45, suave(0, .3, k)) : -1.5, k < .72 ? mistura(-.4, -2.1, suave(.15, .6, k)) : -.9, -1.55, -.05, -.25, .1, -.75, 0]) : P.set([am, .06 + .12 * cor, .04, -.25, -.5, -.35, -.5, -.12, .12, 0, 0]);
    else if (s.tipo === 1) { const e = k >= 0 ? suave(.28, .45, k) * (1 - suave(.6, 1, k)) : 0, pr = k >= 0 ? suave(0, .25, k) * (1 - suave(.28, .4, k)) : 0, alt = modo === 2 ? .35 : 0, pront = modo === 1 || modo === 2 || modo === 6 ? 1 : 0; P.set([am, .08 + .16 * cor + e * .3, .06 + pront * .14 + e * .12, mistura(-.25, -.75, pront) + pr * .7 - e * .75 - alt, mistura(-1.15, -.95, pront) - pr * .6 + e * .8, -.85 - .25 * pront, -1.15, -.15, .2, pront * -.35 + pr * -.3 + e * .55, 0]); }
    else { const pr = k >= 0 ? suave(0, .3, k) * (1 - suave(.32, .5, k)) : 0, e = k >= 0 ? suave(.32, .5, k) * (1 - suave(.65, 1, k)) : 0, pront = modo === 1 || modo === 2 || modo === 6 ? 1 : 0; P.set([am, .08 + .18 * cor + e * .3 - pr * .1, .05 + pront * .13, mistura(-.2, -.7, pront) - pr * 1.7 - e * .5 + re, mistura(-.6, -1.1, pront) - pr * .3 + e * .9, mistura(-.45, -.95, pront) + re, mistura(-1, -1.2, pront), -.2 - pr * .4 + e * .4, .2, pront * -.2 - pr * .45 + e * .7, 0]); }
  };
  const renasce = s => { const g = sorteia(s.lado ? X.linhaA : X.grupos.filter(g => !g.lado && !g.muro && g !== X.guarda)); Object.assign(s, { x: entre(-60, 60), z: s.lado ? entre(196, 214) : entre(-150, -120), est: S_NORMAL, tE: 0, hp: (s.tipo === 2 ? 26 : 42) * (s.lado ? 1.45 : 1), fogo: 0, queima: 0, sangue: 0, solto: false, contado: false, medo: 0, foge: 0, atk: -1, vx: 0, vz: 0, grp: g, muro: false }); s.q.identity(); s.y = J.chaoY(s.x, s.z, 99); X.vivos[s.lado]++; };
  X.ordena = (x, z) => {
    const vivos = X.linhaA.filter(g => !g.vazio && g.vivos); if (!vivos.length) return null;
    const r = Math.hypot(x, z + 10); if (r > 400) { x *= 400 / r; z = (z + 10) * 400 / r - 10; } if (Math.abs(x - CASTELO.x) < CASTELO.a + 8 && Math.abs(z - CASTELO.z) < CASTELO.b + 8 && J.castelo.brecha < 26) z = CASTELO.z + CASTELO.b + 14;
    const pe = vivos.filter(g => g.tipo !== 2); for (const g of vivos) { const i = pe.indexOf(g), sul = z < g.z ? 1 : -1; g.dx = x + (i < 0 ? 0 : (i - (pe.length - 1) / 2) * 19); g.dz = z + (i < 0 ? 15 * sul : 0); g.yaw = Math.atan2(g.dx - g.x, g.dz - g.z); g.vel = 3.5; g.ordem = true; } for (const s of S) if (s.lado) { s.medo *= .25; s.foge = 0; } return _v(x, T.alt(x, z), z);
  };
  X.avanca = () => { X.linhaA.forEach((g, i) => { if (g.ordem) return; g.dz = i === 2 ? 112 : 82; g.vel = 2.6; }); X.linhaI.forEach(g => { g.dz = 90; }); };
  // cada pelotão tem um porta-estandarte; se ele cai, outro soldado assume
  let tP = 0; const passoPelotoes = dt => {
    if ((tP -= dt) < 0) { tP = .25; for (const g of X.grupos) g.cx = g.cy = g.cz = g.vivos = 0; for (const s of S) if (s.est !== S_MORTO && !s.contado && s.y > -900) { const g = s.grp; g.cx += s.x; g.cy += s.y; g.cz += s.z; g.vivos++; if (!g.porta || g.porta.est === S_MORTO || g.porta.contado || g.porta.grp !== g) g.porta = s; } for (const g of X.grupos) if (g.vivos) { g.cx /= g.vivos; g.cy /= g.vivos; g.cz /= g.vivos; } }
    X.grupos.forEach((g, i) => J.madeiras.pendao(i, g.vivos && g.porta && g.porta.est === S_NORMAL ? g.porta : null, g.lado));
  };
  // de que lado é o soldado sob a mira: 1 aliado, 0 inimigo, -1 ninguém
  X.sobMira = (o, d, ate) => { const p = _v(); for (let t = 3; t < Math.min(ate + 3, 170); t += 1.2 + t * .012) { p.copy(o).addScaledVector(d, t); let l = -1, m = .75 + t * .012; perto(p.x, p.z, m, (s, k) => { if (s.est !== S_MORTO && !s.contado && Math.abs(s.y + 1 - p.y) < 1.1 + t * .008 && k < m) { m = k; l = s.lado; } }); if (l >= 0) return l; } return -1; };
  X.passo = dt => {
    passoPelotoes(dt);
    cab.fill(-1); for (const s of S) { if (s.y < -900) continue; const c = gc(s.x, s.z); if (c < 0) { prox[s.i] = -1; continue; } prox[s.i] = cab[c]; cab[c] = s.i; s.nAt = 0; } X.fichas = 0;
    for (const g of X.grupos) { const dx = g.dx - g.x, dz = g.dz - g.z, d = Math.hypot(dx, dz); if (d > .2) { const v = Math.min(g.vel * dt, d); g.x += dx / d * v; g.z += dz / d * v; } }
    if ((X.tR = (X.tR || 0) - dt) < 0) { X.tR = 3; const v = X.grupos.map(() => 0); for (const s of S) if (s.est !== S_MORTO) v[X.grupos.indexOf(s.grp)]++; X.grupos.forEach((g, i) => { g.vazio = v[i] < 3; }); if (X.linhaA.every(g => g.vazio)) X.linhaI.forEach((g, i) => { g.dz = 60; }); X.moral = X.vivos[0] / Math.max(1, X.totalI - X.reserva); }
    for (const s of S) if (s.y > -900) { passoSoldado(s, dt); const k = 1 - Math.exp(-(s.est === S_NORMAL ? s.atk >= 0 ? 20 : 11 : 14) * dt); for (let i = 0; i < 11; i++) s.p[i] += (s.pt[i] - s.p[i]) * k; } X.passoFlechas(dt);
  };
  // distribui por tipo e nível de detalhe
  const fr = new THREE.Frustum(), mv = new THREE.Matrix4(), sph = new THREE.Sphere(_v(), 2);
  X.envia = cam => { fr.setFromProjectionMatrix(mv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); for (const l of lotes) l.n = 0; for (const s of S) { if (s.y < -900) continue; const c = cam.position, d = Math.hypot(s.x - c.x, s.y - c.y, s.z - c.z); sph.center.set(s.x, s.y + 1, s.z); if (d > 45 && !fr.intersectsSphere(sph)) continue; const l = lotes[s.tipo * 3 + (d < 15 ? 0 : d < 62 ? 1 : 2)], a = l.a, o = l.n++ * 24, p = s.p; a[o] = s.x; a[o + 1] = s.y; a[o + 2] = s.z; a[o + 3] = s.yaw; a[o + 4] = s.fase; a[o + 5] = p[0]; a[o + 6] = p[1]; a[o + 7] = p[2]; a[o + 8] = p[3]; a[o + 9] = p[4]; a[o + 10] = p[5]; a[o + 11] = p[6]; a[o + 12] = p[7]; a[o + 13] = p[8]; a[o + 14] = p[9]; a[o + 15] = p[10]; a[o + 16] = s.q.x; a[o + 17] = s.q.y; a[o + 18] = s.q.z; a[o + 19] = s.q.w; a[o + 20] = s.sem; a[o + 21] = s.queima; a[o + 22] = s.sangue; a[o + 23] = s.lado + (s.solto ? 2 : 0); } for (const l of lotes) { l.g.instanceCount = l.n; l.b.clearUpdateRanges(); l.b.addUpdateRange(0, l.n * 24); l.b.needsUpdate = true; } };
};
