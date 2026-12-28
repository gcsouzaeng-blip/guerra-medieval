// Partículas: fogo, fumaça, brasas, poeira, neve, sangue e respingos. Física simples no CPU, desenho em uma chamada.
'use strict';
const FOGO = 0, FUMACA = 1, BRASA = 2, POEIRA = 3, SANGUE = 4, AGUA = 5, SOPRO = 6;
J.criaParticulas = function (cena) {
  const N = J.q.part, E = 12, d = new Float32Array(N * E); // x y z vx vy vz idade vida tam0 tam1 tipo sem
  const P = J.part = { d, N, vivas: 0 }, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const A = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), B = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), Vv = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); for (const a of [A, B, Vv]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aA', A); g.setAttribute('aB', B); g.setAttribute('aV', Vv);
  P.luz = { value: new THREE.Vector4(0, 0, 0, 0) };
  const m = new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { tD: J.pos.profundidade, uRes: J.pos.resolucao, uNF: { value: new THREE.Vector2(.12, 2600) }, uRuido3: U.uRuido3, uT: U.uT, uSolCor: U.uSolCor, uSolDir: U.uSolDir, uNevoaCor: U.uNevoaCor, uLuz: P.luz, uFogoG: U.uFogoG },
    vertexShader: /* glsl */`attribute vec4 aA,aB;attribute vec3 aV;varying vec2 v;varying vec4 b;varying float vz;varying vec3 vP;void main(){vec4 c=viewMatrix*vec4(aA.xyz,1.);float s=aA.w;vec2 q=position.xy;float a=aB.w*6.283+(aB.x<1.5?aB.y*(aB.w-.5)*2.4:0.);
      if(aB.x>1.5&&aB.x<2.5||aB.x>3.5&&aB.x<5.5){vec3 ve=mat3(viewMatrix)*aV;vec2 d=ve.xy;float l=length(d);d=l>.01?d/l:vec2(0.,1.);c.xy+=(d*q.y*(1.+min(l*.045,3.5))+vec2(-d.y,d.x)*q.x)*s;}else c.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*q*s;
      v=q;b=aB;vz=-c.z;vP=aA.xyz;gl_Position=projectionMatrix*c;}`,
    fragmentShader: /* glsl */`precision highp float;uniform mediump sampler3D uRuido3;uniform sampler2D tD;uniform vec2 uRes,uNF;uniform float uT,uFogoG;uniform vec3 uSolCor,uSolDir,uNevoaCor;uniform vec4 uLuz;varying vec2 v;varying vec4 b;varying float vz;varying vec3 vP;
      vec3 fogo(float t){return vec3(1.)*mix(mix(vec3(.42,.022,.002),vec3(1.7,.33,.022),smoothstep(.05,.45,t)),vec3(3.0,1.35,.30),smoothstep(.45,1.,t));}
      void main(){float r=length(v);if(r>1.)discard;float z=texture2D(tD,gl_FragCoord.xy/uRes).r;z=uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x));float ma=clamp((z-vz)/(b.x<1.5||b.x>5.5?1.1:.25),0.,1.)*(b.x<.5||b.x>1.5&&b.x<2.5||b.x>3.5?smoothstep(.2,1.4,vz):smoothstep(1.5,9.,vz));if(ma<=0.)discard;float i=b.y,tp=b.x;vec4 c=vec4(0.);
       if(tp<1.5||tp>5.5||(tp>2.5&&tp<3.5)){vec3 q=vec3(v*(tp<.5?.20:.17)+b.w*7.,b.w*3.+i*(tp<1.5?.55:.18));float n=texture(uRuido3,q).r*.62+texture(uRuido3,q*2.3+vec3(0.,-uT*.25,0.)).r*.38;float f=1.-r;
        if(tp<.5||tp>5.5){float den=smoothstep(.0,.5,f*1.25+(n-.5)*1.7-i*i*.85-.10);float jo=tp>5.5?1.35:1.;float te=clamp((n*.75+f*.75)*(1.18-i*1.05)*jo,0.,1.);float a=den*smoothstep(0.,tp>5.5?.2:.05,i)*(1.-smoothstep(.72,1.,i));vec3 k=fogo(te)*(tp>5.5?2.5:2.1)*b.z*uFogoG;float esc=smoothstep(.55,.95,i);c=vec4(k*a*(1.-esc*.75),a*mix(.62,.7,esc));}
        else{float den=smoothstep(.12,.75,f+(n-.5)*1.25);float a=den*b.z*smoothstep(0.,.12,i)*(1.-smoothstep(.45,1.,i));float lu=.45+.55*clamp(dot(normalize(vec3(v,.7)),vec3(0.,.8,.3))+n-.4,0.,1.);vec3 base=tp<1.5?mix(vec3(.022,.020,.019),vec3(.10,.095,.09),i):vec3(.20,.17,.135);vec3 L=uNevoaCor*1.0+uSolCor*.055*lu;vec3 dl=uLuz.xyz-vP;L+=vec3(1.,.38,.1)*uLuz.w/(6.+dot(dl,dl))*.12;vec3 k=base*L*(tp<1.5?2.2:3.);if(tp<1.5)k+=vec3(1.,.22,.03)*pow(max(0.,1.-i*4.5),2.)*n*1.6;c=vec4(k*a,a);}}
       else if(tp<2.5){float e=smoothstep(1.,.0,r);float p=(1.-i)*(.6+.4*sin(uT*31.+b.w*90.));c=vec4(vec3(1.,.33,.055)*e*e*p*11.*b.z*uFogoG,0.);}
       else if(tp<4.5){float e=smoothstep(1.,.55,r)*(1.-smoothstep(.7,1.,i));c=vec4(vec3(.09,.006,.004)*(uNevoaCor*1.6+uSolCor*.2)*e,e*.92);}
       else{float e=smoothstep(1.,.2,r)*(1.-i)*.6;c=vec4((uNevoaCor*1.3+uSolCor*.12)*e,e*.5);}
       gl_FragColor=c*ma;}` });
  const malha = new THREE.Mesh(g, m); malha.frustumCulled = false; malha.renderOrder = 5; cena.add(malha); let cur = 0; const ordem = new Uint32Array(N), chave = new Float32Array(N);
  P.solta = (tp, x, y, z, vx, vy, vz, vida, t0, t1, forca = 1) => { let i = cur, k = 0; while (k < 24 && d[i * E + 7] > 0 && d[i * E + 6] < d[i * E + 7]) { i = (i + 1) % N; k++; } cur = (i + 1) % N; const o = i * E; d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = vx; d[o + 4] = vy; d[o + 5] = vz; d[o + 6] = 0; d[o + 7] = vida; d[o + 8] = t0; d[o + 9] = t1; d[o + 10] = tp; d[o + 11] = Math.floor(Math.random() * 999) + prende(forca, 0, .999); };
  P.passo = dt => {
    const w = U.uVento.value, vx = w.x * w.z * 3.2, vz = w.y * w.z * 3.2;
    for (let i = 0; i < N; i++) {
      const o = i * E; if (!(d[o + 7] > 0)) continue; d[o + 6] += dt; if (d[o + 6] >= d[o + 7]) { d[o + 7] = 0; continue; } const tp = d[o + 10], id = d[o + 6] / d[o + 7];
      let sobe = 0, ar = 0; if (tp === FOGO) { sobe = 7.5 * (1 - id * .4); ar = 1.5; } else if (tp === SOPRO) { sobe = 6 * id; ar = .75 + id * 2.1; } else if (tp === FUMACA) { sobe = 1.7; ar = .7; } else if (tp === BRASA) { sobe = 1.2; ar = .6; } else if (tp === POEIRA) { sobe = -.25; ar = 1.7; } else sobe = -9.8;
      const k = Math.exp(-ar * dt); if (ar) { d[o + 3] = (d[o + 3] - vx) * k + vx; d[o + 5] = (d[o + 5] - vz) * k + vz; d[o + 4] *= k; } d[o + 4] += sobe * dt;
      if (tp === BRASA || tp === FOGO || tp === SOPRO) { const f = tp === BRASA ? 9 : 14, a = J.t * 3 + d[o + 11]; d[o + 3] += Math.sin(a * 1.7 + d[o + 1] * .6) * f * dt; d[o + 5] += Math.cos(a * 1.3 + d[o + 1] * .5) * f * dt; }
      d[o] += d[o + 3] * dt; d[o + 1] += d[o + 4] * dt; d[o + 2] += d[o + 5] * dt;
      if (tp !== FUMACA) { const h = T.chao(d[o], d[o + 2]); if (d[o + 1] < h) { d[o + 1] = h; if (tp === SOPRO) { // o jato bate no chão, abre em leque e queima
              const s = Math.abs(d[o + 4]) * .6; d[o + 4] = 1.5; const a = Math.random() * TAU; d[o + 3] = d[o + 3] * .55 + Math.cos(a) * s * .5; d[o + 5] = d[o + 5] * .55 + Math.sin(a) * s * .5; if (Math.random() < .3) J.fogo.acende(d[o], d[o + 2], 1.0, 3.2); }
            else if (tp === SANGUE) { if (Math.random() < .5) T.marcar(1, d[o], d[o + 2], entre(.3, .9), entre(.5, .95)); d[o + 7] = 0; } else if (tp === AGUA) d[o + 7] = 0; else { d[o + 4] = Math.abs(d[o + 4]) * .3; d[o + 3] *= .7; d[o + 5] *= .7; } } }
      if (tp === SOPRO && J.castelo && (i + J.quadro & 3) === 0) J.castelo.calor(d[o], d[o + 1], d[o + 2]);
    }
  };
  P.envia = cam => {
    const f = cam.matrixWorldInverse.elements; let n = 0; for (let i = 0; i < N; i++) { const o = i * E; if (!(d[o + 7] > 0)) continue; const z = f[2] * d[o] + f[6] * d[o + 1] + f[10] * d[o + 2] + f[14]; if (z > 0) continue; chave[i] = z; ordem[n++] = i; }
    const s = ordem.subarray(0, n); s.sort((a, b) => chave[a] - chave[b]);
    for (let k = 0; k < n; k++) { const o = s[k] * E, id = d[o + 6] / d[o + 7]; A.array[k * 4] = d[o]; A.array[k * 4 + 1] = d[o + 1]; A.array[k * 4 + 2] = d[o + 2]; A.array[k * 4 + 3] = mistura(d[o + 8], d[o + 9], 1 - (1 - id) * (1 - id)); const q = Math.floor(d[o + 11]); B.array[k * 4] = d[o + 10]; B.array[k * 4 + 1] = id; B.array[k * 4 + 2] = d[o + 11] - q; B.array[k * 4 + 3] = q / 999; Vv.array[k * 3] = d[o + 3]; Vv.array[k * 3 + 1] = d[o + 4]; Vv.array[k * 3 + 2] = d[o + 5]; }
    for (const a of [A, B, Vv]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } g.instanceCount = n; P.vivas = n;
  };
  // atalhos
  P.nuvem = (tp, x, y, z, n, r, vel, vida, t0, t1, f = 1) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, q = Math.sqrt(Math.random()) * r; P.solta(tp, x + Math.cos(a) * q, y + Math.random() * r * .3, z + Math.sin(a) * q, Math.cos(a) * vel * Math.random(), vel * entre(.1, .7), Math.sin(a) * vel * Math.random(), vida * entre(.6, 1.2), t0, t1 * entre(.7, 1.2), f); } };
  P.explode = (x, y, z, e = 1) => { P.nuvem(FOGO, x, y, z, 22 * e | 0, 1.5 * e, 13 * e, .9, .9 * e, 4.2 * e, .99); P.nuvem(FUMACA, x, y + 1, z, 12 * e | 0, 2 * e, 7 * e, 3.4, 1.6 * e, 7 * e, .75); for (let i = 0; i < 34 * e; i++) { const a = Math.random() * TAU, v = entre(6, 24) * e; P.solta(BRASA, x, y, z, Math.cos(a) * v, entre(4, 20) * e, Math.sin(a) * v, entre(.8, 2.6), .07, .03, .99); } };

  // chuva e cinzas: tudo na GPU, em volta da câmera
  const nc = J.q.chuva, gc = new THREE.InstancedBufferGeometry(); gc.setAttribute('position', g.getAttribute('position')); gc.setIndex(g.getIndex()); const s = new Float32Array(nc * 4); for (let i = 0; i < s.length; i++) s[i] = Math.random(); gc.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 4));
  const mc = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uT: U.uT, uChuva: U.uChuva, uVento: U.uVento, uNevoaCor: U.uNevoaCor, uSolCor: U.uSolCor, uRelampago: U.uRelampago, uNoite: U.uNoite, tD: J.pos.profundidade, uRes: J.pos.resolucao, uNF: m.uniforms.uNF, uLuz: P.luz },
    vertexShader: /* glsl */`attribute vec4 aS;uniform float uT,uChuva;uniform vec3 uVento;varying vec2 v;varying float vz,vk,vc;varying vec3 vP;void main(){v=position.xy;vk=aS.w;bool ch=aS.w<uChuva*.93;vc=ch?1.:0.;bool ci=aS.w>.93;vec3 c=cameraPosition;vec3 vel=ch?vec3(uVento.x*uVento.z*5.,-27.-aS.w*7.,uVento.y*uVento.z*5.):vec3(uVento.x*uVento.z*2.,-.5+aS.z,uVento.y*uVento.z*2.);vec3 cx=ch?vec3(44.,30.,44.):vec3(56.,26.,56.);vec3 p=aS.xyz*cx+vel*uT;p=mod(p-c+cx*.5,cx)-cx*.5+c;if(!ch)p+=vec3(sin(uT*1.3+aS.x*40.),cos(uT+aS.y*50.),sin(uT*.9+aS.z*30.))*.7;vP=p;
      vec4 q=viewMatrix*vec4(p,1.);if(ch){vec3 d=normalize(mat3(viewMatrix)*vel);vec2 e=normalize(d.xy+1e-4);q.xyz+=d*position.y*(.34+.3*aS.z);q.xy+=vec2(-e.y,e.x)*position.x*(.0045+.0009*-q.z);}else q.xy+=position.xy*(ci?.028+.03*aS.x:0.);vz=-q.z;gl_Position=(ch||ci)?projectionMatrix*q:vec4(2.,2.,2.,1.);}`,
    fragmentShader: /* glsl */`precision highp float;uniform sampler2D tD;uniform vec2 uRes,uNF;uniform vec3 uNevoaCor,uSolCor;uniform float uRelampago,uNoite,uT;uniform vec4 uLuz;varying vec2 v;varying float vz,vk,vc;varying vec3 vP;void main(){float z=texture2D(tD,gl_FragCoord.xy/uRes).r;z=uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x));if(z<vz)discard;float pe=smoothstep(.6,2.,vz);if(vc>.5){float a=(1.-abs(v.x))*(1.-v.y*v.y)*.30*smoothstep(26.,8.,vz)*pe;vec3 d=uLuz.xyz-vP;vec3 L=uNevoaCor*1.9+uSolCor*.05+vec3(1.,.4,.12)*uLuz.w/(8.+dot(d,d))*.12+vec3(.5,.6,.8)*uRelampago;gl_FragColor=vec4(L*a,a*.4);}else{float r=length(v);if(r>1.)discard;float a=smoothstep(1.,.4,r)*.6*pe*smoothstep(28.,14.,vz);float q=step(.975,vk)*(.4+.6*uNoite)*(.5+.5*sin(uT*5.+vk*900.));gl_FragColor=vec4(uNevoaCor*.55*a+vec3(1.,.28,.05)*q*a*5.,a*(1.-q));}}` });
  const ch = new THREE.Mesh(gc, mc); ch.frustumCulled = false; ch.renderOrder = 6; gc.instanceCount = nc; cena.add(ch);
};
