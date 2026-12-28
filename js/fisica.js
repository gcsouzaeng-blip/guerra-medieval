// Destroços: pedras, tábuas, escudos, elmos e armas como corpos rígidos simples (gravidade, quique, atrito, repouso).
'use strict';
const TIPOS_D = { pedra0: ['pPedra0', 0, .62], pedra1: ['pPedra1', 0, .62], pedra2: ['pPedra2', 0, .62], tabua: ['pTabua', 1, .06], escudo: ['pEscudo', 2, .1], elmo: ['pElmo', 0, .12], elmoF: ['pElmoF', 0, .13], espada: ['pEspada', 1, .03], lanca: ['pLanca', 1, .03] };
J.criaFisica = function (cena) {
  const F = J.fisica = { corpos: [], tipos: {} }, X = J.tex, tx = { tP: { value: X.alvenaria }, tPN: { value: X.alvenariaN }, tE: { value: X.entulho }, tEN: { value: X.entulhoN }, tMd: { value: X.madeira }, tMdN: { value: X.madeiraN } };
  J.texPedra = tx; const cap = { pedra0: .3, pedra1: .3, pedra2: .3, tabua: .3, escudo: .1, elmo: .07, elmoF: .07, espada: .08, lanca: .08 };
  const PEDRA_FS = /* glsl */`vec3 nr=normalize(vNR),w=pesoTri(nr);vec3 q=vPR*.55+vS*7.;vec4 e=tri(tE,q,w);vec3 a1=cor2(e);vec4 p=tri(tP,vPR*.24+vS*3.,w);alb=mix(a1,cor2(p),smoothstep(.35,.6,p.a)*.6)*(.8+.4*fract(vS*17.))*1.15;rug=.92;vec3 d=triN(tEN,q,nr,w,1.)-nr;nw=normalize(nw+d*.8);vec4 r=texture2D(uRuido,vPW.xz*.15);alb=mix(alb,vec3(.075,.058,.042),smoothstep(.45,.75,r.x+.25*nw.y)*.55);oc=vD.y*(.5+.5*e.a);`;
  for (const k in TIPOS_D) {
    const n = Math.ceil(J.q.entulho * cap[k]), g0 = geometria(TIPOS_D[k][0]), g = new THREE.BufferGeometry(); for (const a of ['position', 'normal', 'aDados']) g.setAttribute(a, g0.attributes[a]); g.setIndex(g0.index); const s = new Float32Array(n * 2); g.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 2));
    const m = new THREE.InstancedMesh(g, null, n); m.frustumCulled = false; m.count = 0; const pedra = k.startsWith('pedra');
    if (pedra) J.usa(m, { nome: 'dPedra', uni: tx, vsPars: 'attribute vec2 aS;attribute vec4 aDados;varying float vS;varying vec4 vD;', vsNormal: 'vS=aS.x;vD=aDados;', fsPars: 'uniform sampler2D tP,tPN,tE,tEN;varying float vS;varying vec4 vD;', fs: PEDRA_FS + 'molha(alb,rug,nw,.8);' });
    else J.usa(m, { nome: 'dSolto', uni: uTexHumano(), vsPars: 'attribute vec2 aS;flat out float vM;out vec2 vAD;out vec2 vEsc;attribute vec4 aDados;flat out vec2 vQ;', vsNormal: 'vM=floor(aDados.x*12.75+.5);vAD=aDados.yz;vEsc=aDados.zw;vQ=aS;', fsPars: HUMANO_PARS + 'flat in vec2 vQ;', fs: 'float brasao=step(1.,vQ.x),pinta=0.,nobre=0.,elmoF=0.,semc=fract(vQ.x)*9.,ferrugem=.95,sangue=.5,queima=vQ.y;vec3 pano=mix(' + CL_GLSL(0) + ',' + CL_GLSL(1) + ',brasao);vec3 pr0=vPR;' + HUMANO_FS.replace(/smoothstep\(\.95,\.1,vPR\.y\+\(ru\.x-\.5\)\*1\.1\)/, 'smoothstep(.35,.7,ru.x+.2)') });
    m.customDepthMaterial = undefined; m.userData.semReflexo = 1; cena.add(m); F.tipos[k] = { m, n, s, lista: [], prox: 0, forma: TIPOS_D[k][1], raio: TIPOS_D[k][2] };
  }
  const M = new THREE.Matrix4(), q1 = _q(), ax = _v(), nn = _v();
  F.solta = (k, x, y, z, vx, vy, vz, sx = 1, sy = 1, sz = 1, q = null, queima = 0, lado = 0) => {
    const t = F.tipos[k]; let c; if (t.lista.length < t.n) { c = { i: t.lista.length, t }; t.lista.push(c); F.corpos.push(c); } else { c = t.lista[t.prox]; t.prox = (t.prox + 1) % t.n; if (c.dorme && c.cel >= 0) J.castelo && J.castelo.tiraEntulho(c); }
    c.x = x; c.y = y; c.z = z; c.vx = vx; c.vy = vy; c.vz = vz; c.q = q ? q.clone() : _q().setFromAxisAngle(ax.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize(), Math.random() * 6); c.s = _v(sx, sy, sz); c.r = t.raio * (t.forma === 0 ? Math.min(sx, sy, sz) : 1); const g = Math.min(9, Math.hypot(vx, vy, vz) * .55 + 1) * (t.forma ? 1 : .5); c.wx = entre(-g, g); c.wy = entre(-g, g); c.wz = entre(-g, g); c.dorme = false; c.par = 0; c.cel = -1; c.vida = 0; t.s[c.i * 2] = Math.random() * .99 + lado; t.s[c.i * 2 + 1] = queima; t.m.geometry.attributes.aS.needsUpdate = true; t.sujo = true; return c;
  };
  F.limpa = () => { for (const k in F.tipos) { const t = F.tipos[k]; t.lista.length = 0; t.prox = 0; t.m.count = 0; } F.corpos.length = 0; };
  F.passo = dt => {
    for (const k in F.tipos) {
      const t = F.tipos[k]; let mud = t.sujo; for (const c of t.lista) {
        if (c.dorme) continue; mud = true; c.vida += dt; c.vy -= 9.81 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt;
        const w = Math.hypot(c.wx, c.wy, c.wz); if (w > .01) { q1.setFromAxisAngle(ax.set(c.wx / w, c.wy / w, c.wz / w), w * dt); c.q.premultiply(q1).normalize(); }
        const h = T.chao(c.x, c.z) + (J.castelo ? J.castelo.entulho(c.x, c.z) : 0) + c.r; if (c.y < h) {
          const v = -c.vy; c.y = h; if (v > 0) { c.vy = v > 2.2 ? v * (t.forma ? .28 : .2) : 0; c.vx *= .62; c.vz *= .62; c.wx *= .55; c.wy *= .55; c.wz *= .55; if (v > 5 && t.forma === 0 && c.r > .25) { J.som && J.som.pedra(c.x, c.y, c.z, c.r * v * .06); if (Math.random() < .5) J.part.nuvem(POEIRA, c.x, c.y, c.z, 2, .6, 2.5, 1.4, .4, 1.9, .4); if (v > 8 && Math.random() < .5) T.afundar(1, c.x, c.z, c.r * 2, .35, 0, .7); } if (v > 3 && t.forma && Math.random() < .5) J.som && J.som.metal(c.x, c.y, c.z, .12); if (v > 6 && c.r > .3 && J.exercito) J.exercito.esmaga(c.x, c.z, c.r + .6); }
          if (t.forma) { T.normal(c.x, c.z, nn); ax.set(t.forma === 2 ? 1 : 0, t.forma === 2 ? 0 : 1, 0).applyQuaternion(c.q); if (ax.dot(nn) < 0) nn.negate(); q1.setFromUnitVectors(ax, nn); q1.slerp(_q(), 1 - Math.min(1, dt * 9)); c.q.premultiply(q1); }
          T.normal(c.x, c.z, nn); c.vx += nn.x * 5 * dt; c.vz += nn.z * 5 * dt;
          if (Math.abs(c.vx) + Math.abs(c.vz) + Math.abs(c.vy) < .7) { c.par += dt; if (c.par > .35) { c.dorme = true; if (t.forma === 0 && c.r > .22 && J.castelo) J.castelo.poeEntulho(c); } } else c.par = 0;
        }
      }
      if (mud) { for (const c of t.lista) { M.compose(ax.set(c.x, c.y, c.z), c.q, c.s); t.m.setMatrixAt(c.i, M); } t.m.count = t.lista.length; t.m.instanceMatrix.needsUpdate = true; t.sujo = false; }
    }
  };
  // empurra e acorda os destroços num raio (batida de asa, pisada, cauda)
  F.sopra = (x, y, z, r, f) => { for (const c of F.corpos) { const dx = c.x - x, dy = c.y - y, dz = c.z - z, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d > r) continue; const leve = c.t.forma ? 1 : prende(.35 / (c.r + .15), .1, .9), k = f * (1 - d / r) * leve; if (k < .8) continue; if (c.dorme && c.cel >= 0) J.castelo.tiraEntulho(c); c.dorme = false; c.par = 0; const h = Math.max(.6, Math.hypot(dx, dz)); c.vx += dx / h * k; c.vz += dz / h * k; c.vy += k * .55; c.wx += entre(-k, k); c.wz += entre(-k, k); } };
};
