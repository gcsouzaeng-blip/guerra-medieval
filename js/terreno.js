// Vale: relevo, solo em camadas, marcas permanentes (queimado, sangue, gelo derretido) e deformação dinâmica.
'use strict';
const MUNDO = 2400, NG = 1024, ARENA = 640, ARZ = -20, NEUTRO = 128 / 255;
const CASTELO = { x: 0, z: -205, a: 52, b: 44, h: 9 }, MIRANTE = { x: -26, z: 262, h: 19 };
const rioZ = x => -92 + 15 * Math.sin(x * .011) + 5 * Math.sin(x * .031 + 1), NIVEL = -.9;
// fiorde: o rio deságua numa baía a leste do campo e segue por um canal entre as montanhas até a borda do mundo
const BAIA = { x: 372, z: -78, r: 135 }, XGELO = 206, fiordeZ = x => BAIA.z + 70 * Math.sin((x - 500) * .0046) * suave(500, 680, x), fiordeL = x => 84 + 16 * Math.sin(x * .0071);
const fiorde = (x, z, n) => Math.max(suave(BAIA.r + 26, BAIA.r - 12, Math.hypot((x - BAIA.x) / 1.2, z - BAIA.z) + n * 16), x > BAIA.x ? suave(fiordeL(x) + 24, fiordeL(x) - 10, Math.abs(z - fiordeZ(x)) + n * 12) : 0);
// área de voo: o vale e a baía; fora das duas a tempestade empurra de volta. Devolve o centro para onde voltar, ou null
const CEUS = [[0, -10, 455], [470, -72, 330]], foraDoCeu = (x, z) => { let m = null, dm = 1e9; for (const c of CEUS) { const d = Math.hypot(x - c[0], z - c[1]) - c[2]; if (d < 0) return null; if (d < dm) { dm = d; m = c; } } return m; };
const T = J.terreno = {
  gera() {
    const H = this.H = new Float32Array(NG * NG), S = this.S = new Uint8Array(NG * NG * 4), N = new Uint16Array(NG * NG * 4), px = MUNDO / NG, hf = THREE.DataUtils.toHalfFloat;
    for (let j = 0, i = 0; j < NG; j++) for (let k = 0; k < NG; k++, i++) {
      const x = (k + .5) * px - MUNDO / 2, z = (j + .5) * px - MUNDO / 2, r = Math.hypot(x * .95, (z + 20) * .84), w = ruido2(x * .0016 + 3, z * .0016) * 130, m = suave(290, 860, r + w);
      let h = 2.4 + fbm2(x * .006, z * .006, 4) * 7 + fbm2(x * .045, z * .045, 3) * .9;
      if (m > 0) h += Math.pow(m, 1.35) * (crista2(x * .0021 + 5, z * .0021 + 1, 7) * 430 + 40) + m * fbm2(x * .02, z * .02, 4) * 26;
      const dm = Math.hypot(x - MIRANTE.x, (z - MIRANTE.z) * .8), mi = suave(74, 9, dm); h = mistura(h, MIRANTE.h + fbm2(x * .06, z * .06, 3) * 1.5, mi * mi * .98) + mi * (1 - mi) * crista2(x * .03, z * .03, 5) * 26 * suave(10, 34, dm);
      const rz = rioZ(x), dr = Math.abs(z - rz), lr = 12 + 3 * ruido2(x * .02, 7); h = mistura(h, NIVEL - 3.2, suave(lr + 13, lr - 3, dr) * (1 - suave(420, 620, Math.abs(x))));
      const dc = Math.max(Math.abs(x - CASTELO.x) - CASTELO.a, Math.abs(z - CASTELO.z) - CASTELO.b); h = mistura(h, CASTELO.h + ruido2(x * .08, z * .08) * .25, suave(34, 3, dc));
      { const nf = ruido2(x * .017 + 4, z * .017) * .5, fj = fiorde(x, z, nf); if (x > BAIA.x - 60) { const lg = fiordeL(x), dz = Math.abs(z - fiordeZ(x)), u = suave(lg + 330, lg + 10, dz) * suave(BAIA.x - 60, BAIA.x + 120, x); h = mistura(h, Math.min(h, 5 + (dz - lg) * .55 * (.75 + nf)), u * .86); } if (fj > 0) h = mistura(h, NIVEL - 8.5 - 5 * nf, fj * fj * (3 - 2 * fj)); }
      const rampa = suave(9, 4, Math.abs(x)) * suave(-112, -118, z) * suave(-168, -160, z); if (rampa > 0) h = mistura(h, mistura(1.2, CASTELO.h, suave(-116, -160, z)), rampa);
      H[i] = h;
    }
    const FL = this.erosao(H, px), VL = this.vila = J.vilaPlano((x, z) => this.alt(x, z));
    for (let j = 0, i = 0; j < NG; j++) for (let k = 0; k < NG; k++, i++) {
      const a = H[j * NG + Math.max(0, k - 1)], b = H[j * NG + Math.min(NG - 1, k + 1)], c = H[Math.max(0, j - 1) * NG + k], d = H[Math.min(NG - 1, j + 1) * NG + k], nx = (a - b) / (2 * px), nz = (c - d) / (2 * px), l = 1 / Math.hypot(nx, 1, nz), ny = l;
      N[i * 4] = hf(nx * l); N[i * 4 + 1] = hf(ny); N[i * 4 + 2] = hf(nz * l); N[i * 4 + 3] = hf(1);
      const x = (k + .5) * px - MUNDO / 2, z = (j + .5) * px - MUNDO / 2, h = H[i], n1 = fbm2(x * .013 + 9, z * .013, 4), n2 = fbm2(x * .03 + 2, z * .03 + 8, 4);
      const canal = suave(5, 30, FL[i]), rocha = prende(Math.max(suave(.86, .68, ny), canal * suave(.97, .88, ny) * .85)), campo = suave(150, 60, Math.hypot(x, (z - 40) * .8)), estrada = suave(9, 3, Math.abs(x - 14 * Math.sin(z * .015)) + n2 * 5) * suave(280, 200, z) * (z > -170 ? 1 : 0), margem = suave(28, 12, Math.abs(z - rioZ(x)));
      const patio = suave(6, -4, Math.max(Math.abs(x) - CASTELO.a, Math.abs(z - CASTELO.z) - CASTELO.b)), lama = prende(Math.max(campo * suave(-.12, .22, n1 + .06), estrada, margem * .7, patio, VL.dentro(x, z) ? VL.rua(x, z) : 0, suave(8, 2, Math.abs(z - (VL.z0 + (VL.nz >> 1) * VL.c + VL.c / 2)) + n2 * 4) * suave(118, 135, x) * (x < VL.x0 + 2 ? 1 : 0) * .85)), praia = suave(NIVEL + 3.4, NIVEL + .5, h) * (x > XGELO - 30 ? 1 : 0), neve = (1 - praia) * (1 - canal * .8) * prende(suave(95, 190, h + n1 * 70) * suave(.55, .8, ny) + suave(.16, .36, n2 + n1 * .5 + (z < -60 ? .12 : -.06)) * .9 * suave(.8, .92, ny) * (1 - lama * .8));
      S[i * 4] = prende((1 - lama) * (1 - rocha) * (1 - neve) * (.72 + n2)) * (1 - praia) * 255; S[i * 4 + 1] = neve * 255; S[i * 4 + 2] = Math.max(lama, praia * .9) * 255; S[i * 4 + 3] = rocha * 255;
    }
    const tx = (d, f, t, filt) => { const q = new THREE.DataTexture(d, NG, NG, f, t); q.magFilter = q.minFilter = filt; q.needsUpdate = true; return q; };
    U.uAltura.value = tx(H, THREE.RedFormat, THREE.FloatType, THREE.NearestFilter); U.uAltN.value = tx(N, THREE.RGBAFormat, THREE.HalfFloatType, THREE.LinearFilter); U.uSolo.value = tx(S, THREE.RGBAFormat, THREE.UnsignedByteType, THREE.LinearFilter);
  },
  // Erosão hidráulica por gotas: cada gota de chuva desce a encosta, arranca terra onde corre depressa e a deposita onde perde força.
  // Só as montanhas são erodidas; o campo de batalha, o castelo e o fundo do fiorde ficam como foram moldados. Devolve o fluxo por célula.
  erosao(H, px) {
    const r = semente(4242), FL = new Float32Array(NG * NG), M = new Float32Array(NG * NG), GOTAS = J.q && J.q.leve ? 32000 : 76000, VIDA = 44, INERCIA = .06, CARGA = .11, MINIMA = .004, ARRANCA = .32, DEPOSITA = .3, EVAPORA = .018, GRAV = 4, RAIO = 2, FUNDO = 7 / px;
    for (let j = 0, i = 0; j < NG; j++) for (let k = 0; k < NG; k++, i++) { const x = (k + .5) * px - MUNDO / 2, z = (j + .5) * px - MUNDO / 2; M[i] = H[i] < NIVEL + .6 ? 0 : suave(250, 370, Math.hypot(x, z + 10)) * suave(40, 70, Math.hypot(x - MIRANTE.x, z - MIRANTE.z)); H[i] /= px; }
    const pinc = []; { let s = 0; for (let b = -RAIO; b <= RAIO; b++) for (let a = -RAIO; a <= RAIO; a++) { const d = Math.hypot(a, b); if (d < RAIO + .5) { const w = 1 - d / (RAIO + .5); pinc.push(a, b, w); s += w; } } for (let i = 2; i < pinc.length; i += 3) pinc[i] /= s; }
    const D0 = Float32Array.from(H);
    for (let g = 0; g < GOTAS; g++) {
      let x = 2 + r() * (NG - 5), y = 2 + r() * (NG - 5); if (M[(y | 0) * NG + (x | 0)] < .25) continue; let dx = 0, dy = 0, vel = 1, agua = 1, sed = 0;
      for (let t = 0; t < VIDA; t++) {
        const xi = x | 0, yi = y | 0, u = x - xi, v = y - yi, i = yi * NG + xi, a = H[i], b = H[i + 1], c = H[i + NG], d = H[i + NG + 1], gx = (b - a) * (1 - v) + (d - c) * v, gy = (c - a) * (1 - u) + (d - b) * u, h = a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v;
        dx = dx * INERCIA - gx * (1 - INERCIA); dy = dy * INERCIA - gy * (1 - INERCIA); const l = Math.hypot(dx, dy); if (l < 1e-6) break; dx /= l; dy /= l; x += dx; y += dy; if (x < 2 || y < 2 || x > NG - 3 || y > NG - 3) break;
        const xj = x | 0, yj = y | 0, u2 = x - xj, v2 = y - yj, k = yj * NG + xj, m = M[i]; if (M[k] <= 0) break; const nh = H[k] * (1 - u2) * (1 - v2) + H[k + 1] * u2 * (1 - v2) + H[k + NG] * (1 - u2) * v2 + H[k + NG + 1] * u2 * v2, dh = nh - h, cap = Math.max(-dh * vel * agua * CARGA, MINIMA);
        FL[i] += agua;
        if (sed > cap || dh > 0) { const q = (dh > 0 ? Math.min(dh, sed) : (sed - cap) * DEPOSITA) * m; sed -= q; H[i] += q * (1 - u) * (1 - v); H[i + 1] += q * u * (1 - v); H[i + NG] += q * (1 - u) * v; H[i + NG + 1] += q * u * v; }
        else { const q = Math.min((cap - sed) * ARRANCA, -dh) * m; for (let p = 0; p < pinc.length; p += 3) { const n = i + pinc[p] + pinc[p + 1] * NG, e = Math.min(q * pinc[p + 2], H[n] - D0[n] + FUNDO); if (e > 0) { H[n] -= e; sed += e; } } }
        vel = Math.sqrt(Math.max(0, vel * vel - dh * GRAV)); agua *= 1 - EVAPORA;
      }
    }
    for (let i = 0; i < NG * NG; i++) H[i] *= px; return FL;
  },
  alt(x, z) {
    const u = prende((x / MUNDO + .5) * NG - .5, 0, NG - 1.001), v = prende((z / MUNDO + .5) * NG - .5, 0, NG - 1.001), i = u | 0, j = v | 0, fx = u - i, fz = v - j, H = this.H, a = j * NG + i;
    return (H[a] * (1 - fx) + H[a + 1] * fx) * (1 - fz) + (H[a + NG] * (1 - fx) + H[a + NG + 1] * fx) * fz;
  },
  // altura pisável: gelo, ponte e entulho contam
  // água aberta do fiorde: sem gelo, ninguém anda
  mar(x, z) { return x > XGELO && this.alt(x, z) < NIVEL - .3; },
  chao(x, z) { let h = this.alt(x, z); if (h < NIVEL + .1 && (x > XGELO || Math.abs(z - rioZ(x)) < 26 && !J.fogo.derretido(x, z))) h = Math.max(h, NIVEL + (x > XGELO ? -1.3 : .08)); if (J.castelo) h = Math.max(h, J.castelo.piso(x, z)); return h; },
  normal(x, z, o) { const e = 1.2; return o.set(this.alt(x - e, z) - this.alt(x + e, z), 2 * e, this.alt(x, z - e) - this.alt(x, z + e)).normalize(); },
  solo(x, z, c) { const i = prende((x / MUNDO + .5) * NG, 0, NG - 1) | 0, j = prende((z / MUNDO + .5) * NG, 0, NG - 1) | 0; return this.S[(j * NG + i) * 4 + c] / 255; },
};
const ALTURA_GLSL = /* glsl */`
uniform highp sampler2D uAltura;uniform sampler2D uDeform;
float alt(vec2 p){vec2 u=clamp((p/${MUNDO}.+.5)*${NG}.-.5,vec2(0.),vec2(${NG}.-1.001));ivec2 i=ivec2(u);vec2 f=fract(u);return mix(mix(texelFetch(uAltura,i,0).r,texelFetch(uAltura,i+ivec2(1,0),0).r,f.x),mix(texelFetch(uAltura,i+ivec2(0,1),0).r,texelFetch(uAltura,i+ivec2(1,1),0).r,f.x),f.y);}
float deR(float t){t-=${NEUTRO.toFixed(5)};return t<0.?t*1.75:t*1.0;}
float def(vec2 p){vec2 u=(p-vec2(0.,${ARZ}.))/${ARENA}.+.5;if(any(lessThan(u,vec2(.001)))||any(greaterThan(u,vec2(.999))))return 0.;return deR(textureLod(uDeform,u,0.).r);}
`;
J.ALTURA_GLSL = ALTURA_GLSL;
J.iniciaTerreno = function (cena, R) {
  // --- mapas pintáveis ---
  const alvo = (n, f) => new THREE.WebGLRenderTarget(n, n, { depthBuffer: false, format: f, type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const M = T.marca = alvo(J.q.marca, THREE.RGBAFormat), D = T.deform = alvo(J.q.marca * 2, THREE.RedFormat); U.uMarca.value = M.texture; U.uDeform.value = D.texture;
  J.passoCheio(M, 'out vec4 o;void main(){o=vec4(0.);}'); J.passoCheio(D, `out vec4 o;void main(){o=vec4(${NEUTRO.toFixed(5)});}`);
  T.limpa = () => { fm.length = fd.length = 0; J.passoCheio(M, 'out vec4 o;void main(){o=vec4(0.);}'); J.passoCheio(D, `out vec4 o;void main(){o=vec4(${NEUTRO.toFixed(5)});}`); };
  const MAX = 160, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const A = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4), B = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); A.setUsage(THREE.DynamicDrawUsage); B.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aA', A); g.setAttribute('aB', B);
  const vs = `attribute vec4 aA,aB;varying vec2 v;varying vec4 b;void main(){v=position.xy;b=aB;float c=cos(aA.w),s=sin(aA.w);vec2 p=mat2(c,-s,s,c)*position.xy*aA.z+aA.xy;p=(p-vec2(0.,${ARZ}.))/${ARENA / 2}.;gl_Position=vec4(p,0.,1.);}`;
  const comum = 'precision highp float;varying vec2 v;varying vec4 b;uniform sampler2D uRuido;float rn(float e){return texture2D(uRuido,v*e*.5+b.z).x*.65+texture2D(uRuido,v*e*1.7+b.z*3.).y*.35;}';
  // tipos: 0 queimado, 1 sangue, 2 derretido, 3 brasa curta
  const mt = (fs, eq, o = {}) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: comum + fs, uniforms: { uRuido: U.uRuido }, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: eq, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, ...o });
  const mMarca = mt('void main(){float r=length(v),n=rn(.55);float q=smoothstep(1.,.25,r+(n-.5)*1.1)*b.y;vec4 c=vec4(0.);if(b.x<.5)c=vec4(q,q*b.w,0.,0.);else if(b.x<1.5){float s=smoothstep(.95,.35,r+(rn(1.1)-.5)*2.1);c.b=s*b.y;}else if(b.x<2.5)c.a=q;else c.g=q;gl_FragColor=c;}', THREE.MaxEquation);
  // deformações: 0 pata, 1 cratera, 2 sulco de pés
  const FORMA = `float cap(vec2 p,vec2 a,vec2 b,float r){vec2 q=p-a,e=b-a;return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.))-r;}
   float forma(){vec2 p=v*1.55;if(b.x<.5){float d=length(p-vec2(0.,-.12))-.40;d=min(d,cap(p,vec2(-.18,.1),vec2(-.50,.80),.155));d=min(d,cap(p,vec2(0.,.12),vec2(0.,1.0),.16));d=min(d,cap(p,vec2(.18,.1),vec2(.50,.80),.155));d=min(d,cap(p,vec2(0.,-.3),vec2(.04,-.86),.12));return d;}return length(p)-.85+(rn(.8)-.5)*.45;}`;
  const mFundo = mt(FORMA + `void main(){float d=forma();float p=smoothstep(.10,-.20,d)*b.y;gl_FragColor=vec4(${NEUTRO.toFixed(5)}*(1.-p)+step(p,.002));}`, THREE.MinEquation), mBorda = mt(FORMA + `void main(){float d=forma();float a=exp(-pow((d-.17)/.15,2.))*(.45+.9*rn(.9));float e=smoothstep(1.,.86,max(abs(v.x),abs(v.y)));gl_FragColor=vec4(${NEUTRO.toFixed(5)}+a*e*b.y*b.w*.42);}`, THREE.MaxEquation);
  const q = new THREE.Mesh(g, mMarca); q.frustumCulled = false; const S = new THREE.Scene(), C = new THREE.Camera(); S.add(q); let fm = [], fd = [], tH = 0;
  const solta = (alvo, lista, mats) => { while (lista.length) { const l = lista.splice(0, MAX); l.forEach((e, i) => { A.array.set(e.slice(0, 4), i * 4); B.array.set(e.slice(4), i * 4); }); A.needsUpdate = B.needsUpdate = true; g.instanceCount = l.length; const ac = R.autoClear; R.autoClear = false; R.setRenderTarget(alvo); for (const m of mats) { q.material = m; R.render(S, C); } R.setRenderTarget(null); R.autoClear = ac; } };
  T.marcar = (tipo, x, z, raio, forca = 1, calor = 1) => { if (fm.length < 900) fm.push([x, z, raio, Math.random() * TAU, tipo, forca, Math.random(), calor]); };
  T.afundar = (tipo, x, z, raio, forca = 1, rot = 0, borda = 1) => { if (fd.length < 500) fd.push([x, z, raio, rot, tipo, forca, Math.random(), borda]); };
  T.pinta = dt => {
    solta(M, fm, [mMarca]); solta(D, fd, [mBorda, mFundo]); tH += dt;
    if (tH > .22) { J.passoCheio(M, `out vec4 o;void main(){o=vec4(0.,${(1.01 / 255).toFixed(5)}*2.,0.,0.);}`, {}, { transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.ReverseSubtractEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }); tH = 0; }
  };
  { const pc = J.passoCheio; J.passoCheio = (a, f, u, e) => { const ac = R.autoClear; if (e) R.autoClear = false; pc(a, f, u, e); R.autoClear = ac; }; }

  // --- malha em anéis (clipmap) com transição sem frestas ---
  const N = J.q.anel, niveis = J.q.niveis, esp0 = J.q.passo0, grade = (furo) => {
    const p = [], id = [], h = N / 2, f = furo ? N / 4 - 2 : -1; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) p.push(i - h, 0, j - h);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i - h, z = j - h; if (furo && x >= -f && x < f && z >= -f && z < f) continue; const a = j * (N + 1) + i; (i + j) % 2 ? id.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2) : id.push(a, a + N + 1, a + N + 2, a, a + N + 2, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(id); return g;
  };
  const cheia = grade(false), anel = grade(true), X = J.tex, uni = n => ({ uAnel: { value: new THREE.Vector4() }, tLama: { value: X.lama }, tLamaN: { value: X.lamaN }, tRel: { value: X.relva }, tRelN: { value: X.relvaN }, tRoc: { value: X.rocha }, tRocN: { value: X.rochaN } });
  T.aneis = Array.from({ length: niveis }, (_, n) => {
    const u = uni(n), m = new THREE.Mesh(n ? anel : cheia); m.frustumCulled = false; J.usa(m, {
      nome: 'terreno', uni: u, sombra: false, fsLuz: `{float lf=smoothstep(110.,300.,length(cameraPosition-vPW));vec3 Nf=normalize(texture2D(uAltN,vPW.xz/${MUNDO}.+.5).xyz);float ra=mix(1.,smoothstep(.0,.42,dot(Nf,uSolDir)),lf);reflectedLight.directDiffuse*=ra;reflectedLight.directSpecular*=ra;}`, vsPars: ALTURA_GLSL + 'uniform vec4 uAnel;', // xy centro, z espaçamento
      vs: /* glsl */`vec2 lg=position.xz;float bo=max(abs(lg.x),abs(lg.y))/${N / 2}.;float mo=clamp((bo-.72)/.22,0.,1.);vec2 pa=mod(lg,2.);lg-=pa*mo*vec2(1.);vec2 xz=uAnel.xy+lg*uAnel.z;transformed=vec3(xz.x,alt(xz)+def(xz)-uAnel.w,xz.y);`,
      fsPars: 'uniform sampler2D uAltN,uSolo,uMarca,uDeform,tLama,tLamaN,tRel,tRelN,tRoc,tRocN;float dr(vec2 u){float t=texture2D(uDeform,u).r-' + NEUTRO.toFixed(5) + ';return t<0.?t*1.75:t;}vec3 des(vec4 n,float f){return vec3((n.xy*2.-1.)*f,1.);}',
      fs: /* glsl */`
        vec2 p=vPW.xz;float dist=length(cameraPosition-vPW);vec3 N=normalize(texture2D(uAltN,p/${MUNDO}.+.5).xyz);vec4 so=texture2D(uSolo,p/${MUNDO}.+.5);
        vec2 um=(p-vec2(0.,${ARZ}.))/${ARENA}.+.5;float dentro=step(.002,min(min(um.x,um.y),min(1.-um.x,1.-um.y)));vec4 mk=texture2D(uMarca,um)*dentro;float de=dr(um)*dentro;
        vec4 r1=texture2D(uRuido,p*.021),r2=texture2D(uRuido,p*.0043+.3);float var=r1.x*.6+r2.y*.6-.6;
        // duas escalas por camada para esconder a repetição
        float lon=smoothstep(30.,160.,dist);
        #define CAM(t,tn,e,c,n) vec4 c=mix(texture2D(t,p*e),texture2D(t,p.yx*e*.23+.37),.35+.4*lon);vec4 n=mix(texture2D(tn,p*e),texture2D(tn,p.yx*e*.23+.37).yxzw,.3+.4*lon);
        CAM(tLama,tLamaN,.17,cl,nl) CAM(tRel,tRelN,.26,cg,ng)
        vec3 w3=pesoTri(N);vec3 pr=vPW*.055;vec4 ro=tri(tRoc,pr,w3),rn=vec4(0.);vec3 nr=triN(tRocN,pr,N,w3,1.4);vec4 ro2=tri(tRoc,pr*.21,w3);
        // montanha: relevo e ruído em escala grande nos três eixos, para a encosta não esticar
        float enc=1.-smoothstep(.70,.93,N.y);vec4 rt=tri(uRuido,vPW*.013+.2,w3);vec3 nG=triN(tRocN,pr*.17+.13,N,w3,2.6);nr=normalize(mix(nr,nr*.45+nG,.35+.55*lon));
        float g=clamp(so.r*1.3+var*.7-.05,0.,1.)*(1.-mk.r),ne=clamp(so.g*1.45-.18+var*.9,0.,1.),la=so.b;
        g=smoothstep(.35,.62,g+(cg.a-cl.a)*.55);
        vec3 a=mix(cor2(cl),cor2(cg)*(1.+var*.6),g);float ru=mix(nl.z,ng.z,g);float cav=mix(nl.w,ng.w,g);vec3 dn=mix(des(nl,1.1),des(ng,1.),g);
        vec3 T1=normalize(vec3(1.,0.,0.)-N*N.x),B1=cross(T1,N)*-1.;B1=normalize(vec3(0.,0.,1.)-N*N.z);
        vec3 nn=normalize(T1*dn.x*mix(1.,.45,lon)+B1*dn.y*mix(1.,.45,lon)+N);
        float ro_=smoothstep(.25,.6,so.a+(ro.a-.5)*.5);float estr=texture2D(uRuido,vec2(vPW.y*.017+rt.x*.22,.37+rt.y*.12)).x;a=mix(a,cor2(ro)*(.40+1.25*ro2.a)*mix(vec3(.62,.60,.60),vec3(1.32,1.22,1.10),smoothstep(.34,.66,estr*.7+rt.y*.3)),ro_);ru=mix(ru,.86,ro_);nn=normalize(mix(nn,nr,ro_));cav=mix(cav,.7+.3*ro.a,ro_);
        // neve suja; derrete onde queimou
        float nv=smoothstep(.42,.66,ne+(1.-cl.a)*.28-.1+(.5-r1.z)*.25-(1.-smoothstep(.45,.8,N.y))*.6)*(1.-smoothstep(.05,.4,max(mk.a,mk.r)));nv*=smoothstep(-.30,-.02,de);
        // na encosta a neve pousa nas saliências e acompanha a altura
        float nE=smoothstep(.30,.74,nr.y+(ro2.a-.45)*.55+(rt.x-.5)*.5)*smoothstep(8.,120.,vPW.y+(rt.y-.5)*130.);nv=mix(nv,nE*.92,enc);
        vec3 cn=mix(vec3(.60,.63,.66),vec3(.36,.33,.29),smoothstep(.45,.75,r1.y+so.b*.4));a=mix(a,cn,nv);ru=mix(ru,.62,nv);nn=normalize(mix(nn,N+vec3(r1.x-.5,0.,r1.y-.5)*.25,nv*.8));cav=mix(cav,.95,nv);
        // deformação: lama exposta no fundo da pegada, normal pela derivada
        float e=1.6/ARES.;vec2 gd=vec2(dr(um+vec2(e,0.))-dr(um-vec2(e,0.)),dr(um+vec2(0.,e))-dr(um-vec2(0.,e)))*dentro/(2.*e*${ARENA}.);gd*=smoothstep(140.,30.,dist);
        float fundo=smoothstep(-.03,-.28,de),mexida=smoothstep(.02,.12,abs(de));a=mix(a,cor2(cl)*.72,mexida*.85*(1.-ro_*.6));ru=mix(ru,.5,fundo);nn=normalize(nn-vec3(gd.x,0.,gd.y)*1.25);cav*=1.-.5*fundo;
        // sangue seco
        float sg=smoothstep(.12,.6,mk.b*(.75+.5*cl.a));a=mix(a,vec3(.075,.010,.007),sg*.82);ru=mix(ru,.46,sg*.6);
        // queimado: carvão fosco, rugosidade alta, brasas nas fendas
        float qb=smoothstep(.08,.55,mk.r+(cl.a-.5)*.22*mk.r);vec3 cz=mix(vec3(.010,.009,.009),vec3(.085,.080,.076),smoothstep(.55,.85,r1.y+.25*cl.a));a=mix(a,cz,qb*.95);ru=mix(ru,.97,qb);
        // água: poças nas baixadas e pegadas
        float po=texture2D(uRuido,p*.034+.11).x+texture2D(uRuido,p*.009).y*.5;float poca=smoothstep(.10,.0,(po-.42-uMolhado*.38)+ (cl.a-.45)*.22-fundo*.55)*smoothstep(.22,.6,uMolhado+fundo*.25)*(1.-nv)*(1.-ro_)*smoothstep(.86,.97,N.y)*(1.-g*.45);
        molha(a,ru,N,1.-nv*.6);float on=uChuva*smoothstep(50.,8.,dist);vec2 ri=vec2(0.);if(on>.01){for(int i=0;i<2;i++){vec2 q=p*(1.7+float(i)*.9),ic=floor(q),fc=fract(q)-.5;float hh=hs(ic+float(i)*19.);float tt=fract(uT*1.3+hh);float rr=length(fc);ri+=fc/max(rr,.02)*sin(rr*46.-tt*30.)*exp(-pow((rr-tt*.45)*14.,2.))*(1.-tt);}}
        a=mix(a,a*.38,poca);ru=mix(ru,.045,poca);nn=normalize(mix(nn,N,poca*.93)+vec3(ri.x,0.,ri.y)*.22*on*max(poca,.2));cav=mix(cav,1.,poca);
        float pulso=.6+.4*sin(uT*2.3+r1.x*30.)*sin(uT*3.7+r1.z*20.);float fenda=smoothstep(.55,.2,cl.a+.25*r1.z);emi=vec3(1.,.21,.03)*pow(mk.g,2.2)*fenda*pulso*3.2*uFogoG+vec3(1.,.09,.01)*mk.g*mk.g*.05*uFogoG;
        float lg=smoothstep(90.,340.,dist);ru=max(ru,mix(.58,.90,nv)*lg);a*=1.-.35*nv*lg*(1.-smoothstep(.05,.5,dot(N,uSolDir)));nn=normalize(mix(nn,N,.6*lg));
        alb=a;rug=ru;nw=nn;oc=cav;oe=mix(cav,1.,.4);`.replace("ARES", String(J.q.marca * 2)),
    }); cena.add(m); return { m, u, esp: esp0 * 2 ** n };
  });
  T.segue = c => T.aneis.forEach((a, n) => { const s = a.esp * 2; a.u.uAnel.value.set(Math.round(c.x / s) * s, Math.round(c.z / s) * s, a.esp, n ? .0 : 0); });

  // --- rio congelado: gelo que derrete e vira água ---
  { const p = [], uv = [], id = [], L = 460, n = 168; for (let i = 0; i <= n; i++) { const x = -L + (L + XGELO + 8) * i / n, z = rioZ(x); for (let j = 0; j <= 10; j++) { p.push(x, NIVEL, z + (j / 5 - 1) * 26); uv.push(0, 0); if (i < n && j < 10) { const a = i * 11 + j; id.push(a, a + 1, a + 11, a + 1, a + 12, a + 11); } } }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); gg.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); gg.setIndex(id); gg.computeBoundingSphere();
    const m = new THREE.Mesh(gg); J.usa(m, { nome: 'gelo', sombra: false, uni: { tG: { value: X.gelo }, tGN: { value: X.geloN } }, fsPars: 'uniform sampler2D uMarca,tG,tGN;', fs: /* glsl */`
      vec2 p=vPW.xz;vec2 um=(p-vec2(0.,${ARZ}.))/${ARENA}.+.5;vec4 mk=texture2D(uMarca,um);vec4 c=mix(texture2D(tG,p*.045),texture2D(tG,p.yx*.013),.35),n=texture2D(tGN,p*.045);vec4 r1=texture2D(uRuido,p*.03),r3=texture2D(uRuido,p*.12);
      float ag=smoothstep(.18,.34,max(mk.a,mk.r*.8)+(r3.x-.5)*.16);float bo=smoothstep(.10,.22,max(mk.a,mk.r*.8)+(r3.x-.5)*.16)*(1.-ag);
      float pv=smoothstep(.5,.72,r1.x+r1.y*.3-.05);vec3 ic=cor2(c)*vec3(.72,.82,.86);ic=mix(ic,vec3(.55,.57,.59),pv*.75);ic=mix(ic,vec3(.62,.68,.7),bo);alb=mix(ic,vec3(.010,.013,.014),ag);
      rug=mix(mix(n.z,.7,pv),.05,ag);vec3 gn=normalize(vec3((n.x*2.-1.)*.35,1.,(n.y*2.-1.)*.35));vec2 w=vec2(texture2D(uRuido,p*.06+uT*vec2(.02,.013)).x-texture2D(uRuido,p*.06-uT*vec2(.017,.02)+.4).x,texture2D(uRuido,p*.07+uT*vec2(-.015,.02)).y-.5)*.35;
      nw=normalize(mix(gn,vec3(w.x,1.,w.y),ag));molha(alb,rug,nw,.15);float sg=mk.b*(1.-ag);alb=mix(alb,vec3(.11,.012,.008),smoothstep(.1,.6,sg)*.8);` }); m.receiveShadow = true; cena.add(m); T.gelo = m; }
};
