// Efeitos de voo e de fogo desenhados junto das partículas: rastros de vórtice nas pontas das asas e o dardo do jato com diamantes de choque.
'use strict';
J.criaEfeitos = function (cenaP) {
  const F = J.efeitos = { rastros: [], jatos: [] }, PROF = /* glsl */`uniform sampler2D tD;uniform vec2 uRes,uNF;float fundo(){float z=texture2D(tD,gl_FragCoord.xy/uRes).r;return uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x));}`;
  const comum = { tD: J.pos.profundidade, uRes: J.pos.resolucao, uNF: { value: new THREE.Vector2(.12, 2600) }, uT: U.uT, uSolCor: U.uSolCor, uNevoaCor: U.uNevoaCor, uFogoG: U.uFogoG, uRuido3: U.uRuido3 };
  const mistura1 = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };

  // ---------- vórtices de ponta de asa ----------
  // A asa que sustenta peso enrola o ar na ponta; em curva fechada ou ar úmido o miolo do vórtice condensa e risca o céu.
  const NR = 4, NP = 44, VIDA = 1.25, PASSO = 1.1, gr = new THREE.BufferGeometry(), pos = new Float32Array(NR * NP * 6), ant = new Float32Array(NR * NP * 6), dd = new Float32Array(NR * NP * 6), idx = [];
  for (let r = 0; r < NR; r++) for (let i = 0; i < NP - 1; i++) { const a = (r * NP + i) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const aP = new THREE.BufferAttribute(pos, 3), aA = new THREE.BufferAttribute(ant, 3), aD = new THREE.BufferAttribute(dd, 3); for (const a of [aP, aA, aD]) a.setUsage(THREE.DynamicDrawUsage); gr.setAttribute('position', aP); gr.setAttribute('aAnt', aA); gr.setAttribute('aD', aD); gr.setIndex(idx);
  const mr = new THREE.Mesh(gr, new THREE.ShaderMaterial({ ...mistura1, side: THREE.DoubleSide, uniforms: comum,
    vertexShader: /* glsl */`attribute vec3 aAnt,aD;varying vec3 vD;varying float vz;void main(){vec4 c=viewMatrix*vec4(position,1.),a=viewMatrix*vec4(aAnt,1.);vec2 d=c.xy/max(-c.z,.1)-a.xy/max(-a.z,.1);float l=length(d);d=l>1e-6?d/l:vec2(1.,0.);c.xy+=vec2(-d.y,d.x)*aD.x*mix(.10,.9,aD.y);vD=aD;vz=-c.z;gl_Position=projectionMatrix*c;}`,
    fragmentShader: /* glsl */`precision highp float;${PROF}uniform vec3 uSolCor,uNevoaCor;varying vec3 vD;varying float vz;void main(){float e=1.-abs(vD.x),a=smoothstep(0.,.7,e)*vD.z*pow(1.-vD.y,1.7)*smoothstep(0.,.05,vD.y)*.24*(.7+.3*sin(vD.y*37.+vz*.3));a*=clamp((fundo()-vz)/.8,0.,1.)*smoothstep(2.,7.,vz);if(a<=.002)discard;gl_FragColor=vec4((uNevoaCor*1.3+uSolCor*.11)*a,a);}` }));
  mr.frustumCulled = false; mr.renderOrder = 4; cenaP.add(mr);
  F.rastro = () => { const k = F.rastros.length; if (k >= NR) return null; const t = { k, n: 0, p: new Float32Array(NP * 3), id: new Float32Array(NP), f: new Float32Array(NP), giro: 0, poe(x, y, z, forca, dt) { const p = this.p; for (let i = 0; i < this.n; i++) this.id[i] += dt / VIDA; const longe = this.n && Math.hypot(x - p[3], y - p[4], z - p[5]) > 60; if (longe) this.n = 0; if (this.n < 2 || Math.hypot(p[3] - x, p[4] - y, p[5] - z) > PASSO) { p.copyWithin(3, 0, (NP - 1) * 3); this.id.copyWithin(1, 0, NP - 1); this.f.copyWithin(1, 0, NP - 1); this.n = Math.min(NP, this.n + 1); } p[0] = x; p[1] = y; p[2] = z; this.id[0] = 0; this.f[0] = forca; } }; F.rastros.push(t); return t; };
  // ---------- dardo do jato com diamantes de choque ----------
  // O fogo sai da garganta mais rápido que o som no gás quente; a pressão oscila em células e cada nó brilha como um disco.
  const gj = new THREE.CylinderGeometry(1, 1, 1, 14, 22, true); gj.rotateX(Math.PI / 2); gj.translate(0, 0, .5);
  F.jato = (cor = [1, 1, 1]) => {
    const m = new THREE.Mesh(gj, new THREE.ShaderMaterial({ ...mistura1, side: THREE.DoubleSide, uniforms: { ...comum, uF: { value: 0 }, uCor: { value: new THREE.Vector3(...cor) } },
      vertexShader: /* glsl */`varying float vu,vz;varying vec3 vN,vV;void main(){vu=position.z;float r=mix(.2,.62,pow(vu,.8));vec3 p=vec3(position.xy*r,position.z*7.5);vec4 c=modelViewMatrix*vec4(p,1.);vN=normalMatrix*vec3(position.xy,-.06);vV=-c.xyz;vz=-c.z;gl_Position=projectionMatrix*c;}`,
      fragmentShader: /* glsl */`precision highp float;uniform mediump sampler3D uRuido3;${PROF}uniform float uF,uT,uFogoG;uniform vec3 uCor;varying float vu,vz;varying vec3 vN,vV;
        void main(){float rr=1.-abs(dot(normalize(vN),normalize(vV)));float n=texture(uRuido3,vec3(vu*1.6-uT*2.4,rr*.6,uT*.7)).r;
          float fase=vu*5.2+(n-.5)*.22,cel=abs(sin(3.14159*fase)),rc=.2+.62*cel;float nucleo=smoothstep(rc,rc*.3,rr),disco=pow(1.-cel,5.)*smoothstep(.62,.05,rr)*step(fase,5.);
          float cai=exp(-vu*2.3)*smoothstep(0.,.03,vu)*(1.-smoothstep(.8,1.,vu));vec3 cor=mix(vec3(1.5,.42,.05),vec3(3.2,2.2,.95),nucleo*(1.-vu))*uCor;
          vec3 c=(cor*(nucleo*.42+smoothstep(1.,.3,rr)*.1)+vec3(2.6,2.3,2.0)*disco*2.)*cai*uF*(.8+.4*n)*2.2*uFogoG;c*=clamp((fundo()-vz)/.5,0.,1.)*smoothstep(.6,2.2,vz);gl_FragColor=vec4(c,0.);}` }));
    m.frustumCulled = false; m.renderOrder = 6; m.visible = false; cenaP.add(m); const j = { m, alvo: 0, f: 0, poe(boca, dir, forca) { m.position.copy(boca); m.quaternion.setFromUnitVectors(EZ, dir); this.alvo = forca; } }; F.jatos.push(j); return j;
  };
  F.passo = dt => {
    for (const j of F.jatos) { j.f = persegue(j.f, j.alvo, j.alvo > j.f ? 14 : 9, dt); j.alvo = 0; j.m.visible = j.f > .02; j.m.material.uniforms.uF.value = j.f; }
    let vivo = false; for (const t of F.rastros) for (let i = 0; i < NP; i++) {
      const o = (t.k * NP + i) * 6, k = Math.min(i, Math.max(0, t.n - 1)), q = Math.min(k + 1, Math.max(0, t.n - 1)), p = t.p, id = i < t.n ? Math.min(1, t.id[k]) : 1, f = i < t.n ? t.f[k] : 0; if (f > 0 && id < 1) vivo = true;
      // o fio gira em hélice em volta do eixo do vórtice
      const an = (p[k * 3] + p[k * 3 + 2]) * .9 + t.k, rx = Math.cos(an) * .1 * id, ry = Math.sin(an) * .1 * id;
      for (let s = 0; s < 2; s++) { const a = o + s * 3; pos[a] = p[k * 3] + rx; pos[a + 1] = p[k * 3 + 1] + ry; pos[a + 2] = p[k * 3 + 2]; if (q !== k) { ant[a] = p[q * 3]; ant[a + 1] = p[q * 3 + 1]; ant[a + 2] = p[q * 3 + 2]; } else { ant[a] = 2 * p[k * 3] - p[Math.max(0, k - 1) * 3]; ant[a + 1] = 2 * p[k * 3 + 1] - p[Math.max(0, k - 1) * 3 + 1]; ant[a + 2] = 2 * p[k * 3 + 2] - p[Math.max(0, k - 1) * 3 + 2]; } dd[a] = s ? 1 : -1; dd[a + 1] = id; dd[a + 2] = f; }
    }
    mr.visible = vivo; if (vivo) aP.needsUpdate = aA.needsUpdate = aD.needsUpdate = true;
  };
  // pontas das asas de um dragão: prolonga o último osso do dedo de ataque
  const A = _v(), B = _v();
  F.asas = (esq, rs, forca, dt) => { for (let s = 0; s < 2; s++) { esq.por[s ? 'd0aD' : 'd0aE'].getWorldPosition(A); esq.por[s ? 'd0bD' : 'd0bE'].getWorldPosition(B); B.addScaledVector(A.subVectors(B, A), .92); rs[s].poe(B.x, B.y, B.z, forca, dt); } };
};
