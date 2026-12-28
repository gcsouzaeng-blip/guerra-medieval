// Dragão: malha com esqueleto, escamas com deslocamento, membranas com espalhamento sob a pele, animação procedural.
'use strict';
const _v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _q = () => new THREE.Quaternion(), EX = _v(1, 0, 0), EY = _v(0, 1, 0), EZ = _v(0, 0, 1), CENTRO = 4;
// o do jogador é negro, com sela e rédeas; o rival é o mesmo corpo em pele vermelha, sem cavaleiro
J.criaDragao = function (cena, rival = false) {
  const D = { p: _v(), v: _v(), yaw: 0, pitch: 0, roll: 0, q: _q(), fase: 0, bat: 0, dobra: 0, mergulho: 0, olhaY: 0, olhaP: 0, boca: 0, andaF: 0, giro: 0, chao: 0, vida: 100, asas: 100, calor: 100, folego: 100, ataque: null, tA: 0, alvoAtaque: _v(), recuo: 0 }; if (!rival) J.dragao = D;
  const esq = D.esq = esqueleto(OSSOS.dragao), B = esq.por, g = D.g = new THREE.Group(); g.add(esq.raiz); cena.add(g);
  const X = J.tex, uni = D.u = { tEs: { value: X.escama }, tEsN: { value: X.escamaN }, tMe: { value: X.metal }, tMeN: { value: X.metalN }, tMb: { value: X.membrana }, tMbN: { value: X.membranaN }, uFerida: { value: 0 }, uSome: { value: 0 }, uRasgo: { value: .0 }, uLama: { value: .35 }, uLuz: J.part ? J.part.luz : { value: new THREE.Vector4() }, uBrilho: { value: 0 }, uNegro: { value: rival ? 0 : 1 } };
  // pesos de material separados, para interpolar sem faixas falsas
  for (const n of ['dragao_corpo', 'dragao_corpoLeve', 'dragao_duras']) { const ge = geometria(n); if (ge.attributes.aMat) continue; const d = ge.attributes.aDados.array, k = ge.attributes.aDados.count, m = new Uint8Array(k * 4); for (let i = 0; i < k; i++) { const t = Math.round(d[i * 4] / 20); m[i * 4] = t === 6 ? 255 : 0; m[i * 4 + 1] = t === 5 ? 255 : 0; m[i * 4 + 2] = t === 3 ? 255 : 0; m[i * 4 + 3] = t === 1 ? 255 : 0; } ge.setAttribute('aMat', new THREE.BufferAttribute(m, 4, true)); }
  const cic = [[-.95, 4.75, 1.9, -.55, 3.0, 2.45], [1.02, 4.2, .6, .98, 3.3, -.9], [-.98, 4.3, -.4, -1.0, 3.1, -1.0], [-1.0, 4.45, -.7, -1.02, 3.2, -1.35], [.42, 5.6, 5.2, .5, 4.6, 4.35], [-.3, 6.62, 8.75, -.38, 6.1, 7.6], [.36, 6.75, 7.7, .28, 6.35, 8.5], [1.6, 3.2, -1.7, 1.5, 2.1, -1.2], [-1.55, 2.9, 1.6, -1.6, 1.9, .9], [-.5, 3.5, -4.0, -.55, 2.8, -5.3], [3.2, 5.25, .1, 2.2, 5.3, .7]];
  const CIC = `const int NC=${cic.length};vec4 cicatriz(vec3 p,float n){float g=0.,b=0.;vec3 A[NC],C[NC];${cic.map((c, i) => `A[${i}]=vec3(${c.slice(0, 3).map(x => x.toFixed(2))});C[${i}]=vec3(${c.slice(3).map(x => x.toFixed(2))});`).join('')}for(int i=0;i<NC;i++){vec3 q=p-A[i],e=C[i]-A[i];float t=clamp(dot(q,e)/dot(e,e),0.,1.);float d=length(q-e*t)+(n-.5)*.10;float l=.050*sin(t*3.1416)+.008;g=max(g,smoothstep(l,l*.25,d));b=max(b,smoothstep(l*3.2,l*1.1,d));}return vec4(g,b,0.,0.);}`;
  // com o cavaleiro a pé, a parte do dragão colada na câmera some em pontilhado
  const SOME = 'if(uSome>0.){float ds=length(cameraPosition-vPW);if(fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))>=smoothstep(uSome*.45,uSome,ds))discard;}';
  const corpoDef = {
    nome: 'dragaoCorpo', uni, preen: 1.15, rim: 1.25, vsPars: 'attribute vec4 aDados,aMat;varying vec4 vD,vMt;uniform sampler2D tEs;',
    // deslocamento real das placas de escama
    vsNormal: 'vD=aDados;vMt=aMat;', vs: 'vec3 wv=pow(abs(normal),vec3(5.));wv/=wv.x+wv.y+wv.z;vec3 pe=position*mix(.52,.30,aDados.w);float dh=textureLod(tEs,pe.zy,2.).a*wv.x+textureLod(tEs,pe.xz,2.).a*wv.y+textureLod(tEs,pe.xy,2.).a*wv.z;transformed+=normal*(dh-.3)*mix(.022,.070,aDados.w)*(1.-aMat.x)*(1.-aMat.y)*(1.-aMat.z)*(1.-aMat.w);',
    fsPars: 'varying vec4 vD,vMt;uniform sampler2D tEs,tEsN,tMe,tMeN;uniform float uFerida,uLama,uBrilho,uNegro,uSome;uniform vec4 uLuz;' + CIC,
    fs: SOME + /* glsl */`
      vec3 nr=normalize(vNR),w=pesoTri(nr);vec4 r1=texture2D(uRuido,vPR.zy*.17+vPR.x*.09),r2=texture2D(uRuido,vPR.zy*.9+vPR.x*.5);
      float dor=vD.w,ven=vD.z*(1.-vMt.x)*(1.-vMt.y)*(1.-smoothstep(7.0,7.7,vPR.z)*.95);vec3 pe=vPR*mix(.52,.30,smoothstep(.45,.75,dor));vec4 e=tri(tEs,pe,w),en=tri(tEsN,pe,w);vec3 dn=triN(tEsN,pe,nr,w,1.25)-nr;vec4 e2=tri(tEs,pe*3.1,w);dn+=(triN(tEsN,pe*3.1,nr,w,.5)-nr)*.7;float rosto=smoothstep(6.7,7.2,vPR.z);if(rosto>0.){vec3 pf=vPR*1.05+3.;vec4 ef=tri(tEs,pf,w);dn=mix(dn,(triN(tEsN,pf,nr,w,1.7)-nr)*1.25+(triN(tEsN,pe*3.1,nr,w,.8)-nr)*.6,rosto);e=mix(e,ef,rosto);en=mix(en,tri(tEsN,pf,w),rosto);}
      vec3 a=cor2(e)*mix(1.35,.70,dor*.8)*(.72+.75*r1.x);a=mix(a,a*vec3(1.35,1.9,1.5),smoothstep(3.0,.9,vPR.y)*step(vPR.z,6.)*.55);a=mix(a,a*vec3(.55,.42,.40),smoothstep(.5,.72,r1.y)*.7);float ru=en.z*.92+.05,cv=en.w*(.6+.4*smoothstep(.1,.5,e.a));float me_=0.;
      // ventre: placas largas transversais
      float eix=vPR.z*1.0+vPR.y*mix(.0,.55,smoothstep(2.2,4.,vPR.z));float pl=fract(eix*2.6);float bv=smoothstep(0.,.16,pl)*smoothstep(1.,.86,pl);float cl=vPR.y>1.9?1.:0.;vec3 av=mix(vec3(.46,.345,.195),vec3(.30,.185,.095),smoothstep(.25,.75,r1.x))*mix(vec3(.30,.13,.09),vec3(1.05),bv)*(.72+.5*r2.x);a=mix(a,av,ven*.92);dn=mix(dn,vec3(0.,0.,(smoothstep(.0,.16,pl)*smoothstep(.34,.16,pl)-smoothstep(1.,.86,pl)*smoothstep(.66,.86,pl))*.7)+(r2.xyz-.5)*.25,ven);cv=mix(cv,.4+.6*bv,ven);ru=mix(ru,.56,ven);
      // pele negra: carvão azulado, ventre cinza de osso, brasa nas frestas
      if(uNegro>.5){float lz=dot(a,vec3(.55,.3,.15));a=mix(mix(vec3(.010,.011,.014),vec3(.115,.120,.135),smoothstep(.02,.34,lz)),vec3(lz)*vec3(.72,.70,.66),ven*.85);}
      // cicatrizes
      vec4 ci=cicatriz(vPR,r2.x);a=mix(a,vec3(.24,.115,.095),ci.y*.62);a=mix(a,vec3(.10,.018,.014),ci.x);dn=mix(dn,dn*.2,ci.y);cv*=1.-.55*ci.x;ru=mix(ru,.42,ci.y*.6);
      float fr=smoothstep(.80-uFerida*.42,.90-uFerida*.35,r1.x*.62+r2.y*.5)*step(.02,uFerida);a=mix(a,vec3(.115,.006,.004),fr*.9);ru=mix(ru,.2,fr);
      // sujeira nas frestas, lama nas patas e no ventre, sangue no focinho
      float suj=smoothstep(.62,.18,e.a)*smoothstep(.25,.7,r1.x+.25);a=mix(a,vec3(.052,.040,.029),suj*.72*(1.-ven*.5));float lm=smoothstep(1.7+uLama*1.6,.25,vPR.y+(r1.y-.5)*1.7)*step(vPR.z,6.5);vec3 lc=vec3(.088,.067,.047)*(.6+.8*r2.x);a=mix(a,lc,lm*.86);ru=mix(ru,.88,lm*.8);cv=mix(cv,.75,lm*.5);dn*=1.-.55*lm;
      float sb=smoothstep(8.3,9.5,vPR.z)*smoothstep(.36,.62,r2.x+r1.y*.3);a=mix(a,vec3(.075,.006,.004),sb*.8);ru=mix(ru,.38,sb);
      // boca, couro e ferro
      a=mix(a,vec3(.17,.030,.026)*(.6+.8*r2.x),vMt.z);ru=mix(ru,.22,vMt.z);a=mix(a,vec3(.060,.036,.022)*(.6+.9*r2.x),vMt.y);ru=mix(ru,.68,vMt.y);dn=mix(dn,(r2.xyz-.5)*.4,max(vMt.y,vMt.z));
      vec4 m=tri(tMe,vPR*.62,w),mn=tri(tMeN,vPR*.62,w);float fe=clamp(mn.w*1.25,0.,1.);float f=smoothstep(.4,.6,vMt.x);a=mix(a,mix(vec3(.30,.29,.28)*(.6+.7*r2.x),cor2(m),fe),f);me_=f*mix(1.,.1,fe);ru=mix(ru,mix(.36,.88,fe),f);dn=mix(dn,triN(tMeN,vPR*.62,nr,w,.8)-nr,f);cv=mix(cv,1.,f);
      // osso e chifre
      float os=vMt.w;float an=sin(vD.w*150.+r2.x*5.);vec3 co=mix(vec3(.060,.048,.038),vec3(.36,.31,.225),smoothstep(.05,.85,vD.w))*(.78+.12*an+.4*(r2.x-.5));co=mix(co,vec3(.07,.012,.008),smoothstep(.5,.7,r1.y+.2*vD.w)*.5);a=mix(a,co,os);ru=mix(ru,.42+.2*r2.y,os);dn=mix(dn,vec3(0.,an*.06,an*.06),os);cv=mix(cv,vD.y,os);
      // brilho do fogo subindo pela garganta
      emi=vec3(1.,.20,.03)*uBrilho*uFogoG*(vMt.z*5.+ven*smoothstep(3.,6.8,vPR.z)*smoothstep(.62,.95,1.-bv+.2*r2.x)*1.4)+uNegro*vec3(1.,.17,.02)*uFogoG*smoothstep(.30,.10,e.a)*smoothstep(.50,.72,r1.x)*(1.-vMt.x)*(1.-vMt.y)*(1.-vMt.w)*(.35+.25*sin(uT*1.7+vPR.z*2.))*(1.+1.6*uNoite);
      vec3 Nr=normalize(nr+dn);vec3 T0=normalize(nw);nw=normalize(T0+(Nr-nr)*1.05*vec3(1.));alb=a;rug=ru;met=me_;oc=cv*mix(.25,1.,vD.y);oe=oc;molha(alb,rug,nw,.55*(1.-f));
      // a pele negra se destaca pelo contorno que recebe do céu, mais forte à noite
      if(uNegro>.5){float bo=1.-max(0.,dot(nw,Vw));emi+=mix(uNevoaCor,uCeuCor,.5)*oc*(.010+.30*bo*bo*bo+uNoite*(.12+1.1*bo*bo))*(.55+.9*e.a);}`,
  };
  // normal de detalhe calculado na pose de repouso e girado pelo osso: passa a rotação ao fragmento
  corpoDef.vsPars += 'varying vec3 vRx,vRy,vRz;'; corpoDef.vsFim = `{mat4 sk=bindMatrixInverse*(skinWeight.x*getBoneMatrix(skinIndex.x)+skinWeight.y*getBoneMatrix(skinIndex.y))*bindMatrix;mat3 r=mat3(modelMatrix)*mat3(sk);vRx=r[0];vRy=r[1];vRz=r[2];}`;
  corpoDef.fsPars += 'varying vec3 vRx,vRy,vRz;'; corpoDef.fs = corpoDef.fs.replace('nw=normalize(T0+(Nr-nr)*1.05*vec3(1.));', 'mat3 Rm=mat3(vRx,vRy,vRz);nw=normalize(T0+normalize(Rm*nr)*0.+(Rm*(Nr-nr))*1.1/max(length(vRx),.2));');
  const pele = (nome, def, dobro) => { const m = new THREE.SkinnedMesh(geometria(nome)); J.usa(m, def); m.frustumCulled = false; g.add(m); m.bind(esq.esq, new THREE.Matrix4()); void dobro; return m; };
  D.corpo = pele(J.q.leve || rival ? 'dragao_corpoLeve' : 'dragao_corpo', corpoDef); D.corpo.customDepthMaterial = undefined; D.duras = pele('dragao_duras', { ...corpoDef, nome: 'dragaoDuras' }); D.duras.customDepthMaterial = undefined;
  const RASGO = 'float n1=texture2D(uRuido,vPR.xz*vec2(.085,.055)).x,n2=texture2D(uRuido,vPR.xz*.31).y;float fen=abs(texture2D(uRuido,vec2(vD.x*.9+vD.z*3.,vD.y*.16+sign(vPR.x)*.21)).x-.5);float lq=step(.7,vD.z);float furo=(vD.w*(.08+.40*n2)+smoothstep(.62,.92,n1)*.62+smoothstep(.035,.0,fen)*vD.w*.70+(n2-.5)*.16)*(1.-lq*.6);float lim=.60-uRasgo*.34;if(furo>lim)discard;';
  D.membrana = pele('dragao_membranas', {
    nome: 'membrana', side: THREE.DoubleSide, uni, preen: .55, rim: .6, vsPars: 'attribute vec4 aDados;varying vec4 vD;uniform vec4 uAsaB;', vsNormal: 'vD=aDados;', fsPars: 'varying vec4 vD;uniform sampler2D tMb,tMbN;uniform float uRasgo,uFerida,uNegro,uSome;uniform vec4 uLuz;', fsRecorte: RASGO,
    vs: 'float bo=sin(aDados.x*3.1416)*aDados.y;transformed.y+=bo*(.16*sin(uT*9.+position.x*1.1+position.z*.9)*.5+.05*sin(uT*23.+position.z*3.))*aDados.w*.7;',
    fs: SOME + RASGO + /* glsl */`vec2 q=vPR.xz*.15;vec4 m=texture2D(tMb,q),n=texture2D(tMbN,q);vec4 r1=texture2D(uRuido,vPR.xz*.05),r2=texture2D(uRuido,vPR.xz*.6);
      float esp=clamp(n.w*.75+.22+.35*smoothstep(.12,.0,min(vD.x,1.-vD.x))+.25*(1.-vD.y),0.,1.4);float leq=step(.7,vD.z);float vb=clamp(vD.y+(r1.x-.5)*.35,0.,1.);vec3 alto=mix(vec3(.105,.014,.011),vec3(.42,.095,.022),smoothstep(.35,1.,vb));vec3 baixo=mix(vec3(.30,.155,.085),vec3(.44,.165,.050),smoothstep(.3,1.,vb));alb=mix(baixo,alto,gl_FrontFacing==(vNR.y>0.)?1.:0.)*(.55+1.1*dot(cor2(m),vec3(2.2,1.6,1.2)))*(.7+.6*r1.x);alb=mix(alb,mix(vec3(.13,.014,.010),vec3(.40,.10,.03),vb*vb)*(.6+.8*r2.x),leq);float beira=smoothstep(lim-.13,lim,furo);alb=mix(alb,vec3(.025,.012,.010),beira*.85);alb=mix(alb,vec3(.085,.066,.048),smoothstep(.52,.72,r1.y+.2*r2.x)*.5);if(uNegro>.5){float lz=dot(alb,vec3(.4,.4,.2));alb=mix(vec3(lz)*vec3(.34,.33,.36),mix(alb*vec3(1.5,.95,.5),vec3(.62,.19,.035)*(.55+.9*r2.x),.6),smoothstep(.50,.98,vb+(r2.x-.5)*.25)*.95);}rug=n.z*.9+.08;oc=.85;
      vec3 dn=vec3(n.x*2.-1.,0.,n.y*2.-1.);nw=normalize(nw+dn*.45);
      // espalhamento sob a pele: absorção de Beer por espessura; o vermelho atravessa mais
      vec3 tr=exp(-esp*vec3(.95,3.9,6.2))*(1.-beira*.8);float atras=max(0.,dot(-nw,uSolDir));float frente=pow(max(0.,dot(-Vw,uSolDir)),4.);tr*=mix(vec3(1.),vec3(.42,.36,.30),uNegro*(1.-smoothstep(.45,.95,vb)));emi=uSolCor*tr*(atras*.34+atras*frente*.95)*(.75+.5*r2.x);
      vec3 dl=uLuz.xyz-vPW;float d2=dot(dl,dl);emi+=vec3(1.,.38,.10)*uLuz.w/(10.+d2)*tr*max(0.,dot(-nw,normalize(dl)))*.32;emi+=uCeuCor*tr*max(0.,nw.y*-1.*.5+.5)*.35;molha(alb,rug,nw,.4);if(uNegro>.5){float bo=1.-abs(dot(nw,Vw));emi+=mix(uNevoaCor,uCeuCor,.5)*(.010+.14*bo*bo+uNoite*(.07+.45*bo*bo))*(1.-beira);emi+=vec3(1.,.24,.03)*uFogoG*smoothstep(.70,1.05,vb+(r2.x-.5)*.3)*(.03+.20*uNoite);}`,
  });
  D.membrana.material.userData.uni.uAsaB = { value: new THREE.Vector4() };
  // olhos
  D.olhos = OSSOS.olho.map(p => { const m = new THREE.Mesh(new THREE.SphereGeometry(.115, 20, 14)); J.usa(m, { nome: 'olho', sombra: false, uni: { uLado: { value: 1 } }, fs: 'vec3 d=normalize(vPR);float s=abs(d.x);vec2 q=d.zy;float ir=length(q);float pu=smoothstep(.11,.05,abs(q.x)/(1.-min(.95,abs(q.y)*1.6)));alb=mix(vec3(.95,.56,.06),vec3(.50,.13,.012),smoothstep(.25,.8,ir));alb*=.6+.8*texture2D(uRuido,vec2(atan(q.y,q.x)*2.,ir*.2)).x;alb=mix(alb,vec3(.004),pu);alb=mix(alb,vec3(.03,.008,.006),smoothstep(.72,.8,ir));rug=.06;emi=alb*(1.-pu)*(.5+1.6*uNoite)*uFogoG;' }); const c = OSSOS.dragao[9].p; m.position.set(p[0] - c[0], p[1] - c[1], p[2] - c[2]); B.cabeca.add(m); return m; });
  // sela
  if (!rival) { const s = D.sela = new THREE.Mesh(new THREE.TorusGeometry(.40, .13, 10, 22)); s.scale.set(1, .5, 1.45); s.rotation.x = 1.45; J.usa(s, { nome: 'sela', fs: 'vec4 r=texture2D(uRuido,vPR.xy*1.1);alb=vec3(.075,.043,.026)*(.5+r.x);rug=.6;nw=normalize(nw+(r.xyz-.5)*.3);molha(alb,rug,nw,.6);' }); const c = OSSOS.dragao[2].p; s.position.set(0, 5.17 - c[1], 1.98 - c[2]); B.peito.add(s); }

  // ---------- cavaleiro, capa e rédeas ----------
  const K = rival ? null : J.cav = new J.Humano(cena, { pano: COR_LADO[1].map(v => v * .34 + .006), ferrugem: .5, sem: 1, escala: 1.12 }); if (K) { K.vida = 100; K.capa = new J.Capa(cena); K.montado = true; }
  D.selaP = new THREE.Object3D(); { const c = OSSOS.dragao[2].p; D.selaP.position.set(0, 5.22 - c[1], 1.86 - c[2]); B.peito.add(D.selaP); }
  D.boco = [1, -1].map(s => { const o = new THREE.Object3D(); o.position.set(s * .33, -.32, 1.0); B.cabeca.add(o); return o; }); D.fuc = new THREE.Object3D(); { const c = OSSOS.dragao[9].p, f = OSSOS.focinho; D.fuc.position.set(f[0] - c[0], f[1] - c[1], f[2] - c[2]); B.cabeca.add(D.fuc); }
  if (!rival) { const NS = 26, LD = 5, n = 2 * (NS + 1) * LD, pos = new Float32Array(n * 3), t = new Float32Array(n), id = []; for (let r = 0; r < 2; r++) for (let i = 0; i <= NS; i++) for (let k = 0; k < LD; k++) { const a = (r * (NS + 1) + i) * LD + k; t[a] = i / NS; if (i < NS) { const b = (r * (NS + 1) + i) * LD + (k + 1) % LD; id.push(a, b, a + LD, b, b + LD, a + LD); } }
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); ge.setAttribute('aT', new THREE.BufferAttribute(t, 1)); ge.setIndex(id);
    const m = new THREE.Mesh(ge, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uT: U.uT, uG: U.uFogoG, uA: { value: 1 } }, vertexShader: 'attribute float aT;varying float t;void main(){t=aT;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: 'varying float t;uniform float uT,uG,uA;void main(){float p=.55+.45*sin(t*42.-uT*9.);float r=pow(p,3.);gl_FragColor=vec4(mix(vec3(.10,.42,.52),vec3(.62,1.15,1.2),r)*(1.1+2.6*r)*uG*uA,1.);}' })); m.frustumCulled = false; cena.add(m); D.redeas = m;
    const A = _v(), C = _v(), P = _v(), Q = _v(), S = _v(), Uu = _v(), Tt = _v();
    D.passaRedeas = () => { m.visible = K.montado; if (!m.visible) return; const te = 1 - .5 * D.dobra; for (let r = 0; r < 2; r++) { K.esq.por[r ? 'anteD' : 'anteE'].localToWorld(A.set(r ? -.085 : .085, -.30, .06)); D.boco[r].getWorldPosition(C); const L = A.distanceTo(C), f = i => { const t = i / NS; P.lerpVectors(A, C, t); P.y -= Math.sin(t * Math.PI) * L * .075 * te; P.addScaledVector(S, Math.sin(t * Math.PI) * (r ? -1 : 1) * (.42 + .05 * Math.sin(J.t * 6 + t * 9))); return P; }; Tt.subVectors(C, A).normalize(); S.crossVectors(EY, Tt).normalize(); S.negate(); if (S.dot(_v(1, 0, 0).applyQuaternion(D.g.quaternion)) < 0) S.negate();
        for (let i = 0; i <= NS; i++) { f(i); Q.copy(P); Uu.crossVectors(Tt, S).normalize(); const ra = .017 + .006 * Math.sin(i / NS * 42 - J.t * 9); for (let k = 0; k < LD; k++) { const a = k / LD * TAU, o = ((r * (NS + 1) + i) * LD + k) * 3; pos[o] = Q.x + (S.x * Math.cos(a) + Uu.x * Math.sin(a)) * ra; pos[o + 1] = Q.y + (S.y * Math.cos(a) + Uu.y * Math.sin(a)) * ra; pos[o + 2] = Q.z + (S.z * Math.cos(a) + Uu.z * Math.sin(a)) * ra; } } } ge.attributes.position.needsUpdate = true; };
    // cabresto mágico no focinho
    const h = new THREE.Mesh(new THREE.TorusGeometry(.33, .017, 6, 40), m.material.clone()); h.material.uniforms = m.material.uniforms; const cg = h.geometry, at = new Float32Array(cg.attributes.position.count); for (let i = 0; i < at.length; i++) at[i] = cg.attributes.uv.getX(i); cg.setAttribute('aT', new THREE.BufferAttribute(at, 1)); h.material.vertexShader = 'attribute float aT;varying float t;void main(){t=aT;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'; h.position.set(0, -.27, 1.03); h.scale.set(1, 1.05, 1); h.rotation.x = .2; B.cabeca.add(h); D.cabresto = h; }

  // ---------- pose ----------
  const E = new THREE.Euler(), qa = _q(), qb = _q(); const gira = (n, x, y, z, ordem = 'YXZ') => { E.set(x, y, z, ordem); B[n].quaternion.setFromEuler(E); };
  const pernas = D.pernas = [['f', 'E', 1], ['f', 'D', -1], ['t', 'E', 1], ['t', 'D', -1]].map(([t, l, s], i) => { const o = [0, 1, 2, 3].map(k => B[t + k + l]), bp = k => { const d = OSSOS.dragao.find(q => q.nome === t + k + l).p; return _v(...d); }, b = [0, 1, 2, 3].map(bp); return { t, l, s, i, o, b, L1: b[0].distanceTo(b[1]), L2: b[1].distanceTo(b[2]), casa: b[3].clone().setY(0), d3: b[2].clone().sub(b[3]), pe: _v(), de: _v(), para: _v(), norma: _v(0, 1, 0), k: 1, noAr: false, afunda: 0 }; });
  const hist = new Float32Array(64); let hi = 0;
  D.pose = dt => {
    const t = J.t, no = D.chao, voo = 1 - no, f = D.fase, A = D.bat, dob = D.dobra, me = D.mergulho; hist[hi = (hi + 1) % 64] = D.giro; const lag = k => hist[(hi - Math.min(60, k | 0) + 64) % 64];
    const resp = Math.sin(t * 1.5) * .02; let atq = D.ataque, x = D.tA, mord = 0, caud = 0, garra = 0, sac = 0; if (atq === 'mordida') mord = x; if (atq === 'cauda') caud = x; if (atq === 'garra') garra = x; if (atq === 'rugido') sac = x;
    const bote = mord ? suave(0, .32, mord) * -1 * (1 - suave(.32, .48, mord)) + suave(.32, .5, mord) * (1 - suave(.62, 1, mord)) * 1.6 : 0;
    // coluna e pescoço
    const cur = D.giro; gira('bacia', garra ? -.32 * Math.sin(garra * Math.PI) : 0, caud ? Math.sin(caud * TAU) * -.35 : 0, 0); gira('ventre', resp + Math.sin(f) * .035 * A, cur * .10, 0); gira('peito', -resp - Math.sin(f - .4) * .045 * A, cur * .12, 0);
    const oy = prende(D.olhaY, -1.5, 1.5), op = prende(D.olhaP, -1.1, 1.1), est = voo * (.34 + .16 * me); const NN = ['p0', 'p1', 'p2', 'p3', 'p4', 'p5'];
    NN.forEach((n, i) => { const w = [.17, .19, .2, .17, .14, .13][i], base = est * [1.15, .7, .15, -.35, -.65, -.45][i] + no * [.12, .02, -.02, .05, .12, .1][i]; gira(n, base + op * w * (no ? .95 : .8) + Math.sin(t * 1.1 - i * .5) * .018 + Math.sin(f - i * .45) * .03 * A * voo + bote * [.32, .22, .12, -.02, -.16, -.2][i] + (sac ? -.14 * Math.sin(sac * Math.PI) : 0), oy * w * 1.0 + cur * .05 + Math.sin(t * .7 - i * .6) * .02, 0); });
    gira('cabeca', -est * .18 + op * .14 + bote * -.12 + no * -.05 + (sac ? -.35 * Math.sin(sac * Math.PI) : 0), oy * .18, oy * -.12); const bo = Math.max(D.boca, mord ? Math.sin(Math.min(1, mord * 2) * Math.PI) * .9 : 0, sac ? Math.sin(sac * Math.PI) : 0); gira('queixo', bo * .62, 0, 0);
    // cauda com atraso
    for (let i = 0; i < 9; i++) gira('c' + i, (voo * -.02 + no * [-.07, -.03, .02, .02, .02, .01, 0, 0, 0][i]) + Math.sin(f - 1 - i * .5) * .04 * A + Math.sin(t * .8 - i * .5) * .015 - D.pitchV * .06, lag(4 + i * 4) * -.13 + Math.sin(t * .9 - i * .55) * (.035 + .02 * no) + (caud ? Math.sin(Math.max(0, Math.min(1, caud * 1.25 - i * .028)) * TAU) * .30 : 0), 0);
    // asas
    for (const l of ['E', 'D']) {
      const s = l === 'E' ? 1 : -1, r = (n, y, z, xx = 0) => { E.set(xx, y * s, z * s, 'ZYX'); B[n + l].quaternion.setFromEuler(E); }; const sub = Math.max(0, Math.cos(f)) * A; // subida: recolhe um pouco
      const bat = Math.sin(f), tr = prende(D.roll * s * .25, -.25, .25), ab = 1 - dob, pl = Math.sin(t * 1.3 + s) * .02, dano = (1 - D.asas / 100) * .25 * s * Math.sin(t * 7) * .1;
      const Ug = D.guardaAsa || 0; // asas entreabertas no chão
      r('om', ab * (sub * .12 + me * .75) + dob * (.78 - Ug * .55), ab * (bat * .68 * A + .13 + pl - tr + me * .12 + dano) + dob * (.62 + Ug * .25), ab * (-.10 * Math.cos(f) * A) + dob * -.15);
      r('co', ab * (-sub * .45 - me * 1.15) + dob * (-1.42 + Ug * .7), ab * (Math.sin(f - .75) * .30 * A - .08) + dob * (-.55 - .1 * Ug));
      r('pu', ab * (sub * .30 + me * .55) + dob * (.55 - Ug * .25), ab * (Math.sin(f - 1.25) * .26 * A - .03) + dob * -.42);
      [[1.48, 0], [.82, .3], [.38, .6], [.04, .9]].forEach(([d, k], i) => { r(`d${i}a`, ab * (me * d * .5) + dob * d * (1 - Ug * .55), ab * Math.sin(f - 1.6 - k * .3) * .17 * A); r(`d${i}b`, ab * me * .1 + dob * (i === 0 ? .12 : 0), ab * (Math.sin(f - 2.2 - k * .3) * .26 * A - .05) + dob * -.12); });
    }
    // pernas: recolhidas em voo; apoio por cinemática inversa no chão
    if (no < .999) for (const p of pernas) { const s = p.s, k = p.t === 'f', b = Math.sin(f - 1) * .07 * A, pou = D.poda || 0; const a = k ? [.95 - pou * 1.1, -.55 + pou * .1, 1.0 - pou * .8, .5] : [1.15 - pou * 1.35, .55 - pou * .5, .35, .75 - pou * .5]; p.o.forEach((o, i) => { E.set((a[i] + b) * voo, 0, i ? 0 : -s * .12 * voo); o.quaternion.setFromEuler(E); }); }
  };
  // ---- cinemática inversa ----
  const m4 = new THREE.Matrix4(), H = _v(), F = _v(), N1 = _v(), dir = _v(), pole = _v(), JK = _v(), Rp = _q(), Ri = _q(), Rn = _q(), da = _v(), db = _v();
  D.apoia = peso => {
    g.updateMatrixWorld(true); m4.copy(g.matrixWorld).invert(); const qi = g.quaternion.clone().invert();
    for (const p of pernas) {
      const k = p.t === 'f'; p.o[0].getWorldPosition(H).applyMatrix4(m4); F.copy(p.pe).applyMatrix4(m4); N1.copy(p.norma).applyQuaternion(qi);
      const er = p.noAr ? Math.sin(p.k * Math.PI) : 0; F.addScaledVector(N1, .34); const inc = _v().copy(p.d3); inc.applyAxisAngle(EX, er * (k ? .7 : .55)); F.add(inc); // tornozelo
      dir.subVectors(F, H); let L = prende(dir.length(), .4, (p.L1 + p.L2) * .998); dir.normalize(); const c = prende((p.L1 * p.L1 + L * L - p.L2 * p.L2) / (2 * p.L1 * L), -1, 1), s = Math.sqrt(1 - c * c); pole.set(p.s * .35, 0, k ? -1 : 1); pole.addScaledVector(dir, -pole.dot(dir)).normalize(); JK.copy(H).addScaledVector(dir, p.L1 * c).addScaledVector(pole, p.L1 * s); F.copy(H).addScaledVector(dir, L);
      const aplica = (o, bA, bB, A, C) => { da.subVectors(bB, bA).normalize(); db.subVectors(C, A).normalize(); Rn.setFromUnitVectors(da, db); o.parent.getWorldQuaternion(Rp).premultiply(qi); Ri.copy(Rp).invert(); o.quaternion.slerp(qa.copy(Ri).multiply(Rn), peso); o.updateMatrixWorld(true); };
      aplica(p.o[0], p.b[0], p.b[1], H, JK); aplica(p.o[1], p.b[1], p.b[2], JK, F);
      p.o[2].parent.getWorldQuaternion(Rp).premultiply(qi); Rn.setFromAxisAngle(EX, er * (k ? .7 : .55)); p.o[2].quaternion.slerp(qb.copy(Rp).invert().multiply(Rn), peso); p.o[2].updateMatrixWorld(true);
      p.o[3].parent.getWorldQuaternion(Rp).premultiply(qi); Rn.setFromUnitVectors(EY, N1); if (er) Rn.multiply(qa.setFromAxisAngle(EX, er * .9)); p.o[3].quaternion.slerp(qb.copy(Rp).invert().multiply(Rn), peso);
    }
  };
  D.pitchV = 0;
  D.monta = () => { D.selaP.updateWorldMatrix(true, false); D.selaP.getWorldPosition(K.g.position); D.selaP.getWorldQuaternion(K.g.quaternion); K.g.position.add(_v(0, -.98 * K.g.scale.x, 0).applyQuaternion(K.g.quaternion)); };
  D.capa = dt => { const e = _v(.17, .36, -.13), d = _v(-.17, .36, -.13), tr = K.esq.por.tronco; K.g.updateMatrixWorld(true); tr.localToWorld(e); tr.localToWorld(d); const tras = _v(0, 0, -1).applyQuaternion(tr.getWorldQuaternion(_q())); K.capa.passo(dt, e, d, tras, K.montado ? D.v : K.v, K.montado ? K.g.position.y + .55 : K.g.position.y); };

  // ---------- mapa de velocidade (motion blur por osso) ----------
  const VE = J.velCena ||= { cv: new THREE.Scene(), itens: [] }, { cv, itens } = VE, mkV = (m, sk, geo = m.geometry) => { if (!sk.boneTexture) sk.computeBoneTexture(); const t = sk.boneTexture, a = new Float32Array(t.image.data), pt = new THREE.DataTexture(a, t.image.width, t.image.height, THREE.RGBAFormat, THREE.FloatType); pt.needsUpdate = true; const c = new THREE.SkinnedMesh(geo, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uA: { value: pt }, uVPA: { value: new THREE.Matrix4() } }, vertexShader: `#include <common>\n#include <skinning_pars_vertex>\nuniform highp sampler2D uA;uniform mat4 uVPA;varying vec4 a,b;mat4 an(float i){int s=textureSize(uA,0).x,j=int(i)*4,x=j%s,y=j/s;return mat4(texelFetch(uA,ivec2(x,y),0),texelFetch(uA,ivec2(x+1,y),0),texelFetch(uA,ivec2(x+2,y),0),texelFetch(uA,ivec2(x+3,y),0));}void main(){vec4 p=bindMatrix*vec4(position,1.);vec4 n=vec4(0.),o=vec4(0.);for(int k=0;k<4;k++){float w=skinWeight[k];if(w>0.){n+=getBoneMatrix(skinIndex[k])*p*w;o+=an(skinIndex[k])*p*w;}}n.w=o.w=1.;a=projectionMatrix*viewMatrix*n;b=uVPA*o;gl_Position=a;}`, fragmentShader: 'varying vec4 a,b;void main(){gl_FragColor=vec4((a.xy/a.w-b.xy/b.w)*.5,0.,1.);}' })); c.frustumCulled = false; c.bind(sk, new THREE.Matrix4()); cv.add(c); itens.push([c, t, pt, D]); };
  mkV(D.corpo, esq.esq, geometria('dragao_corpoLeve')); mkV(D.membrana, esq.esq); mkV(D.duras, esq.esq); if (rival) return D; mkV(K.malha, K.esq.esq); { const z = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'void main(){gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(0.,0.,0.,1.);}' }); for (const m of [K.capa.malha, D.redeas]) { const c = new THREE.Mesh(m.geometry, z); c.frustumCulled = false; cv.add(c); } }
  D.velocidade = R => (alvo, vpA) => { R.setRenderTarget(alvo); const cc = R.getClearAlpha(); R.setClearAlpha(0); R.clear(); R.setClearAlpha(cc); for (const [c, , , dono] of itens) { c.material.uniforms.uVPA.value.copy(vpA); c.visible = dono.g.visible; } R.render(cv, J.cam); for (const [, t, pt] of itens) { pt.image.data.set(t.image.data); pt.needsUpdate = true; } };
};
