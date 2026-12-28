// Navios do fiorde: cascos, mastros, velas e cordame convertidos do jogo Mar de Ferro (dados/navios.js, ver ferramentas/navios.mjs).
// Navegam em ronda pela baía, trocam bordadas, atiram no dragão e nas tropas, pegam fogo, perdem os mastros e afundam.
'use strict';
J.criaNavios = function (cena) {
  const N = J.navios = { l: [], tiros: [] }, DN = window.NAVIOS || {}, W = J.madeiras;
  const bin = (s, C) => { const r = atob(s), u = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) u[i] = r.charCodeAt(i); return new C(u.buffer); };
  const lin = (h, k = 1) => { const c = new THREE.Color(h); return `vec3(${(c.r * k).toFixed(4)},${(c.g * k).toFixed(4)},${(c.b * k).toFixed(4)})`; };
  // --- geometria: sólidos e panos vêm prontos; cada cabo vira uma fita virada para a câmera ---
  const malha = m => {
    const P = bin(m.P, Int16Array), Q = bin(m.N, Int8Array), V = bin(m.U, Int16Array), n = m.n, p = new Float32Array(n * 3), q = new Float32Array(n * 3), a = new Float32Array(n * 4), b = new Float32Array(n);
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { p[i * 3 + k] = P[i * 4 + k] / 32767 * m.escala; q[i * 3 + k] = Q[i * 4 + k] / 127; } a[i * 4] = V[i * 2] / 512; a[i * 4 + 1] = V[i * 2 + 1] / 512; a[i * 4 + 2] = P[i * 4 + 3] & 31; a[i * 4 + 3] = P[i * 4 + 3] >> 5; b[i] = Q[i * 4 + 3]; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 3)); g.setAttribute('aA', new THREE.BufferAttribute(a, 4)); g.setAttribute('aB', new THREE.BufferAttribute(b, 1));
    g.setIndex(new THREE.BufferAttribute(bin(m.I, m.i32 ? Uint32Array : Uint16Array), 1)); g.computeBoundingSphere(); g.userData.faixas = m.faixas; return g;
  };
  const cabos = c => {
    const d = bin(c.D, Int16Array), n = c.n, ord = Array.from({ length: n }, (_, i) => i).sort((a, b) => d[b * 8 + 6] - d[a * 8 + 6]), p = new Float32Array(n * 12), o = new Float32Array(n * 12), a = new Float32Array(n * 16), I = new Uint16Array(n * 6); let grossos = 0;
    ord.forEach((r, i) => { const A = [0, 1, 2].map(k => d[r * 8 + k] / 32767 * c.escala), B = [3, 4, 5].map(k => d[r * 8 + k] / 32767 * c.escala), raio = d[r * 8 + 6] / 10000; if (raio >= .04) grossos = (i + 1) * 6;
      for (let v = 0; v < 4; v++) { const fim = v > 1; p.set(fim ? B : A, (i * 4 + v) * 3); o.set(fim ? A : B, (i * 4 + v) * 3); a.set([v % 2 ? 1 : -1, raio, d[r * 8 + 7], fim ? 1 : 0], (i * 4 + v) * 4); } I.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2], i * 6); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aO', new THREE.BufferAttribute(o, 3)); g.setAttribute('aA', new THREE.BufferAttribute(a, 4)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 12).fill(1), 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); g.userData.grossos = grossos; return g;
  };
  const copia = g => { const h = new THREE.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(g.index); h.boundingSphere = g.boundingSphere.clone(); h.boundingSphere.radius *= 1.3; h.userData = g.userData; return h; };
  const TIPOS = {}, tipo = t => TIPOS[t] || (TIPOS[t] = { d: DN[t], s: malha(DN[t].solido), p: malha(DN[t].pano), c: cabos(DN[t].cabos) });

  // --- materiais: um para a madeira e o ferro, um para o pano, um para os cabos ---
  const MASTRO = 'uniform mat4 uMastro[4];', VAR = 'attribute vec4 aA;attribute float aB;varying vec4 vA;varying float vB;', FVAR = 'varying vec4 vA;varying float vB;uniform float uQueima,uLado,uSem,uVivo;uniform vec3 uPint,uFaixa;uniform vec2 uFil;';
  const BRASA_GLSL = /* glsl */`vec4 rb=texture2D(uRuido,vPR.xz*.23+vPR.y*.31+uSem),rc=texture2D(uRuido,vPR.xy*.47+vPR.z*.35+uSem);float qb=smoothstep(.04,.6,uQueima*1.25+(rb.x-.5)*.5)*step(.01,uQueima);alb=mix(alb,vec3(.014,.012,.011),qb*.96);rug=mix(rug,.97,qb);met*=1.-qb*.7;emi*=1.-qb;
    float vivo=qb*smoothstep(1.05,.6,uQueima+(rb.y-.5)*.4),fenda=smoothstep(.07,0.,abs(rc.x-.5))+smoothstep(.74,.92,rc.y)*.7;emi+=vec3(1.,.19,.02)*vivo*fenda*(.55+.45*sin(uT*3.1+rc.z*24.))*3.6*uFogoG;`;
  const SOLIDO = { side: THREE.DoubleSide, rim: .5, uni: { tMd: { value: J.tex.madeira }, tMdN: { value: J.tex.madeiraN } }, vsPars: VAR + MASTRO, vsNormal: 'vA=aA;vB=aB;objectNormal=mat3(uMastro[int(aA.w+.5)])*objectNormal;', vs: 'transformed=(uMastro[int(aA.w+.5)]*vec4(transformed,1.)).xyz;',
    fsPars: FVAR + 'uniform sampler2D tMd,tMdN;' + J.CAUSTICA_GLSL + J.INTERIOR_GLSL, fs: /* glsl */`
      int m=int(vA.z+.5);vec4 r=texture2D(uRuido,vPR.xz*.21+vPR.y*.13+uSem),r2=texture2D(uRuido,vA.xy*.35+uSem*3.);vec3 cor=vec3(.1);
      if(m<3){ // tábuas: casco pintado em fiadas, convés e paredes do castelo de popa
        float fi=m==0?vA.y*32.:vA.x*(m==1?19.7:23.3),idf=floor(fi),ff=fract(fi);float bx=(m==0?vA.x*8.9:vA.y*2.1)+fract(idf*.37),fb=fract(bx);float tom=hs(vec2(idf,floor(bx))+uSem*7.);
        if(m==0){float v=vA.y;cor=mix(uPint,uFaixa,max(step(abs(v-uFil.x),.07),step(abs(v-uFil.y),.07)));if(v>.94)cor=${lin('#3f2a1b')};cor=mix(cor,${lin('#cfc6ae')},step(.373,v)*step(v,.40));if(v<.373)cor=${lin('#4d5a3c')};}else cor=m==1?${lin('#8f775a')}:uPint*1.3;
        float fr=smoothstep(0.,.09,ff)*smoothstep(1.,.92,ff)*smoothstep(0.,.012,fb);alb=cor*(.68+.6*tom)*mix(.26,1.,fr);rug=mix(.96,m==1?.9:.8,fr);oc=mix(.5,1.,fr);
        vec3 gd=dFdx(vPW)*dFdx(fi)+dFdy(vPW)*dFdy(fi);float gl=length(gd);if(gl>1e-6)nw=normalize(nw+gd/gl*(smoothstep(.09,0.,ff)-smoothstep(.92,1.,ff))*.45);
        if(m==0){float v=vA.y,esc=texture2D(uRuido,vec2(vA.x*37.,v*.5)+uSem).x;alb*=1.-smoothstep(.55,.8,esc)*smoothstep(.36,.6,v)*.45;alb=mix(alb,vec3(.028,.04,.022),smoothstep(.52,.36,v)*smoothstep(.2,.34,v)*r.x*.9);alb*=1.-.6*step(length(vec2((fb-.03)*6.,ff-.5)),.07);}
      }else if(m==10){ // janelas do camarote: caixilho e, atrás do vidro, um cômodo que não existe (interior mapping)
        vec2 g=vA.xy*vec2(3.,4.),f=fract(g);float cx=step(.09,f.x)*step(f.x,.91)*step(.09,f.y)*step(f.y,.91);vec3 nf=normalize(cross(dFdx(vPW),dFdy(vPW)));if(dot(nf,Vw)<0.)nf=-nf;vec3 tg=normalize(vec3(nf.z,0.,-nf.x)+1e-4),dv=-Vw;float sj=uSem*7.+floor(vPR.z*.6)+floor(vPR.y*.9)*3.;vec4 it=interior(fract(vA.xy),vec3(dot(dv,tg),dv.y,-dot(dv,nf)),sj);
        alb=mix(vec3(.05,.035,.02),vec3(.012,.016,.018),cx);rug=mix(.7,.08,cx);emi=cx*it.rgb*((uCeuCor*.5+uSolCor*.03)*(1.-uNoite)+vec3(1.,.52,.18)*it.a*step(.25,hs(vec2(sj,7.)))*uNoite*uVivo*(3.4+.6*sin(uT*7.+sj*9.))*uFogoG);
      }else if(m==11){alb=vec3(.04,.028,.012);rug=.3;met=.6;emi=vec3(1.,.6,.25)*3.5*uNoite*uVivo*uFogoG;
      }else{vec2 q=vA.xy*vec2(.62,.24);vec4 n=texture2D(tMdN,q);cor=m==3?${lin('#6a5139')}:m==4?${lin('#3d2817')}:m==5?${lin('#241b15')}:m==6?${lin('#a07a3a')}:m==7?${lin('#c79a4a')}:m==8?${lin('#26272a')}:m==9?${lin('#5e1d14')}:m==12?${lin('#c9bda2', .8)}:mix(${CL_GLSL(0)},${CL_GLSL(1)},uLado);
        if(m==7||m==8){met=m==7?.9:.75;rug=(m==7?.36:.5)+.3*r2.x;alb=cor*(.8+.4*r.x);if(m==8)alb=mix(alb,vec3(.10,.045,.02),smoothstep(.5,.8,r2.y)*.6);}
        else if(m==12){alb=cor*(.6+.5*r2.x)*(1.+.08*sin(vA.x*300.)*sin(vA.y*300.));rug=1.;}
        else{alb=cor*(.62+.7*r2.x)*mix(.55,1.,n.w);rug=mix(.55,.9,n.z);vec2 d=n.xy*2.-1.;nw=normalize(nw+vec3(d.x,d.y*.4,d.x)*.5);}}
      alb=mix(alb,alb*.55,smoothstep(.55,.85,r.y)*.5);${BRASA_GLSL}
      // casco molhado junto à linha d'água, com a luz que a água devolve dançando na madeira
      float ag=smoothstep(1.5,.05,vPW.y-(${NIVEL.toFixed(2)})+r.x*.7);alb*=mix(1.,.5,ag);rug=mix(rug,.22,ag*.8);emi+=uSolCor*alb*caustica(vPW.xz+vPW.y*.7)*smoothstep(3.4,.2,vPW.y-(${NIVEL.toFixed(2)}))*(1.-uNoite)*.16;molha(alb,rug,nw,.75);` };
  const RECORTE = 'float bq=texture2D(uRuido,vA.xy*vec2(1.7,1.3)+vB*.37).x*.75+texture2D(uRuido,vA.xy*5.+vB).y*.25,lim=uQueima*1.9-fract(vB*.618)*.4-vA.y*.45;if(bq<lim)discard;';
  const PANO = { side: THREE.DoubleSide, uni: {}, vsPars: VAR + MASTRO, vsNormal: 'vA=aA;vB=aB;objectNormal=mat3(uMastro[int(aA.w+.5)])*objectNormal;',
    vs: /* glsl */`{float bar=sin(clamp(aA.x,0.,1.)*3.1416)*sin(clamp(aA.y,0.,1.)*3.1416);if(aA.z>21.5)transformed+=normal*sin(uT*5.2-aA.x*7.+aB)*.26*aA.x*(.6+.4*uVento.z);else transformed+=normal*(sin(uT*1.3+aB*1.7)*.16+sin(uT*2.9+aA.y*5.+aB)*.06)*bar*(.5+.5*uVento.z);transformed=(uMastro[int(aA.w+.5)]*vec4(transformed,1.)).xyz;}`,
    fsPars: FVAR, fsRecorte: RECORTE, fs: /* glsl */`
      int m=int(vA.z+.5);vec2 q=vA.xy;${RECORTE}float man=texture2D(uRuido,q*.9+vB*.31).x,fio=texture2D(uRuido,q*vec2(60.,9.)).y;vec4 r2=texture2D(uRuido,q*.6+uSem);
      // lona: crua nos aliados, tingida de vermelho escuro nos inimigos; costuras a cada pano e rizes nas velas redondas
      vec3 lona=mix(vec3(.30,.085,.055),vec3(.56,.50,.385),uLado);float cost=smoothstep(.0,.07,abs(fract(q.x*12.)-.5)*2.);alb=lona*(.66+.5*man)*(.94+.12*fio)*mix(.74,1.,cost);
      if(m==20){alb*=1.-.22*(smoothstep(.012,0.,abs(q.y-.72))+smoothstep(.012,0.,abs(q.y-.86)));vec2 e=q*2.-1.;e.y+=.1;float em=uLado>.5?max(step(abs(e.x),.13)*step(abs(e.y),.66),step(abs(e.y-.14),.11)*step(abs(e.x),.5)):step(abs(e.x+e.y*.9),.22)*step(abs(e.x),.7)*step(abs(e.y),.7);alb=mix(alb,uLado>.5?${CL_GLSL(1)}*.8:vec3(.014,.012,.011),em*(.72+.2*man));}
      if(m==22){vec2 e=q*2.-1.;float em=uLado>.5?max(step(abs(e.x+.25),.14),step(abs(e.y),.2)):step(abs(e.y),.28);alb=mix(mix(${CL_GLSL(0)},${CL_GLSL(1)},uLado),uLado>.5?vec3(.5,.47,.4):vec3(.014,.012,.011),em)*(.7+.5*man);}
      alb=mix(alb,alb*.5,smoothstep(.5,.85,man+(1.-q.y)*.25)*.5);rug=.97;
      // o sol atravessa o pano
      float tl=max(0.,dot(-nw*sign(dot(nw,Vw)+1e-4),uSolDir));emi=uSolCor*alb*tl*.34;
      float cha=step(.001,uQueima);alb=mix(alb,vec3(.01),smoothstep(lim+.18,lim+.03,bq)*cha);emi+=vec3(1.,.25,.03)*smoothstep(lim+.06,lim,bq)*cha*6.*uFogoG;molha(alb,rug,nw,.9);` };
  const CABO = { side: THREE.DoubleSide, sombra: false, uni: {}, vsPars: 'attribute vec4 aA;attribute vec3 aO;varying float vCob;uniform float uPx;' + MASTRO,
    vsNormal: 'objectNormal=normalize((inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz-position);',
    vs: /* glsl */`{mat4 mm=uMastro[int(aA.z+.5)];vec3 a=(mm*vec4(position,1.)).xyz,b=(mm*vec4(aO,1.)).xyz,co=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;vec3 d=normalize(aA.w<.5?b-a:a-b),lat=normalize(cross(d,co-a));float larg=max(aA.y,length(co-a)*uPx);vCob=aA.y/larg;transformed=a+lat*aA.x*larg;}`,
    fsPars: 'varying float vCob;uniform float uQueima;', fs: 'if(vCob<.98&&hs(gl_FragCoord.xy)>vCob*1.15)discard;alb=mix(vec3(.05,.038,.024),vec3(.01),smoothstep(.1,.5,uQueima))*(.75+.25*sin(vPR.y*50.+vPR.x*37.));rug=.95;' };

  // --- frota ---
  const PX = { value: .0012 }, FICHA = { galeao: { hp: 900, vel: 3.1, giro: .16, fogo: 46 }, brigue: { hp: 520, vel: 4.2, giro: .24, fogo: 34 }, chalupa: { hp: 300, vel: 5.2, giro: .34, fogo: 25 } };
  const NOMES = [['Carrasco', 'Corvo', 'Maré Negra', 'Abutre', 'Víbora'], ['Boa Esperança', 'Santa Luzia', 'Vigilante', 'Aurora']];
  N.poe = (t, lado, rota, k) => {
    const B = tipo(t), d = B.d, f = FICHA[t], g = new THREE.Group(); g.rotation.order = 'YXZ';
    const uni = { uMastro: { value: [0, 1, 2, 3].map(() => new THREE.Matrix4()) }, uQueima: { value: 0 }, uLado: { value: lado }, uSem: { value: Math.random() }, uVivo: { value: 1 }, uPx: PX, uPint: { value: new THREE.Color(lado ? '#4a2e1c' : '#1c1715') }, uFaixa: { value: new THREE.Color(lado ? '#1d3f73' : '#6a1a12') }, uFil: { value: new THREE.Vector2(...(t === 'galeao' ? [.6, .78] : [.7, 9])) } };
    const ms = J.usa(new THREE.Mesh(copia(B.s)), { nome: 'navio', ...SOLIDO, uni: { ...SOLIDO.uni, ...uni } }), mv = J.usa(new THREE.Mesh(copia(B.p)), { nome: 'velaNavio', ...PANO, uni }), mc = J.usa(new THREE.Mesh(copia(B.c)), { nome: 'caboNavio', ...CABO, uni });
    g.add(ms, mv, mc); cena.add(g); J.agua && J.agua.espelha(g);
    const p0 = rota[k % rota.length], p1 = rota[(k + 1) % rota.length];
    const e = { t, lado, d, f, g, uni, ms, mv, mc, rota, alvo: (k + 1) % rota.length, x: p0[0], z: p0[1], yaw: Math.atan2(p1[0] - p0[0], p1[1] - p0[1]), vel: f.vel, hp: f.hp, calor: 0, q: 0, est: 0, afunda: 0, tomba: 0, rolo: 0, giro: 0, fase: Math.random() * 9, rec: [entre(3, 9), entre(6, 12)], nome: NOMES[lado][N.l.filter(n => n.lado === lado).length % NOMES[lado].length],
      mastros: d.mastros.map((m, i) => ({ cai: 0, v: 0, lado: i % 2 ? 1 : -1, x: m[0], z: m[2], y: N.conves(d, m[2]), topo: d.borda + d.len * (t === 'chalupa' ? .95 : .78) })) };
    N.l.push(e); return e;
  };
  // altura do convés principal num ponto do comprimento (z local)
  N.conves = (d, z) => { const c = d.conves; for (let i = 1; i < c.length; i++) if (z <= c[i][0]) { const t = prende((z - c[i - 1][0]) / (c[i][0] - c[i - 1][0])); return mistura(c[i - 1][1], c[i][1], t); } return c[c.length - 1][1]; };
  N.limpa = () => { for (const e of N.l) { cena.remove(e.g); for (const m of [e.ms, e.mv, e.mc]) { m.geometry.dispose = () => { }; m.material.dispose(); } } N.l.length = N.tiros.length = 0; };
  // rondas dentro da baía: os inimigos giram junto à boca do rio, os aliados chegam pelo canal
  const ronda = (cx, cz, rx, rz, n, giro = 1, f0 = 0) => Array.from({ length: n }, (_, i) => { const a = f0 + giro * i / n * TAU; return [cx + Math.sin(a) * rx, cz + Math.cos(a) * rz]; });
  N.monta = () => {
    N.limpa(); if (!DN.galeao) return; const B = BAIA, rI = ronda(B.x - 6, B.z, 96, 78, 10, 1), rA = ronda(B.x + 150, B.z + 6, 66, 52, 8, -1, 1.2);
    N.poe('galeao', 0, rI, 0); N.poe('brigue', 0, rI, 4); N.poe('chalupa', 0, rI, 7); N.poe('chalupa', 0, ronda(B.x - 40, B.z - 4, 44, 36, 7, -1), 2);
    N.poe('brigue', 1, rA, 0); N.poe('chalupa', 1, rA, 4);
    for (const e of N.l) coloca(e, 0);
  };
  N.conta = lado => N.l.filter(e => e.lado === lado && e.est < 2).length; N.total = lado => N.l.filter(e => e.lado === lado).length;

  const M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4(), V = _v(), V2 = _v(), EX = _v(1, 0, 0), EZ1 = _v(0, 0, 1);
  // coordenadas locais do navio (x para o bordo, z para a proa) de um ponto do mundo
  const local = (e, x, z, o) => { const dx = x - e.x, dz = z - e.z, c = Math.cos(e.yaw), s = Math.sin(e.yaw); o.x = dx * c - dz * s; o.z = dx * s + dz * c; return o; };
  const mundo = (e, lx, ly, lz, o) => o.set(lx, ly, lz).applyMatrix4(e.g.matrixWorld);
  const coloca = (e, dt) => {
    const t = J.t || 0, af = e.afunda, bal = 1 - prende(af), d = e.d;
    e.g.position.set(e.x, NIVEL + Math.sin(t * .62 + e.fase) * .11 * bal - af * af * (d.borda + 7), e.z);
    e.g.rotation.set(Math.sin(t * .43 + e.fase * 2) * .012 * bal + af * e.tomba * .35, e.yaw, Math.sin(t * .5 + e.fase) * .03 * bal - e.giro * .5 + e.rolo + af * e.tomba * .95); e.g.updateMatrixWorld(true);
    e.mastros.forEach((m, i) => { const mt = e.uni.uMastro.value[i + 1]; if (m.cai <= 0) { mt.identity(); return; } const a = m.cai * m.cai * (3 - 2 * m.cai) * 1.7 * m.lado; mt.makeTranslation(m.x, m.y, m.z).multiply(M1.makeRotationZ(a)).multiply(M2.makeRotationX(m.cai * .18)).multiply(M1.makeTranslation(-m.x, -m.y, -m.z)); });
  };
  const derruba = (e, i, lado) => { const m = e.mastros[i]; if (!m || m.cai > 0) return false; m.cai = .001; if (lado) m.lado = lado; mundo(e, m.x, m.y + 6, m.z, V); J.som && J.som.madeira(V.x, V.y, V.z, 1.6); J.som && J.som.desaba(V.x, V.y, V.z, .5); J.part.nuvem(POEIRA, V.x, V.y, V.z, 8, 1.5, 4, 2, .7, 2.6, .5); return true; };
  const afunda = (e, motivo) => {
    if (e.est >= 2) return; e.est = 2; e.tomba = (Math.random() < .5 ? -1 : 1) * entre(.5, 1); e.uni.uVivo.value = 0; e.mastros.forEach((m, i) => setTimeout(() => e.est === 2 && derruba(e, i), 800 + i * 1700));
    J.som && J.som.desaba(e.x, NIVEL + 3, e.z, 1.2); for (let k = 0; k < 16; k++) { local(e, 0, 0, V); const lz = entre(-.4, .4) * e.d.len, lx = entre(-.4, .4) * e.d.boca; mundo(e, lx, e.d.borda * .6, lz, V); J.fisica.solta('tabua', V.x, V.y + 1, V.z, entre(-4, 4), entre(3, 9), entre(-4, 4), entre(.8, 2), entre(.8, 1.8), entre(.8, 2), null, prende(e.q * 1.3)); }
    J.evento && J.evento('navio', e, motivo);
  };
  // dano no casco: devolve quantos navios o golpe alcançou
  N.bate = (x, y, z, r, dano) => {
    let n = 0; for (const e of N.l) { if (e.est >= 2) continue; local(e, x, z, V); const d = e.d; if (Math.abs(V.x) > d.boca * .5 + r || Math.abs(V.z) > d.len * .52 + r || y > NIVEL + d.borda * 1.3 + 5 + r || y < NIVEL - 3) continue; n++; e.hp -= dano * .7; e.rolo += prende(dano * .0006, 0, .05) * (V.x > 0 ? 1 : -1);
      if (dano > 8) { J.som && J.som.madeira(x, y, z, .8); J.part.nuvem(POEIRA, x, y, z, 3, .6, 3, 1.2, .3, 1.4, .45); if (dano > 30) for (let k = 0; k < 3; k++) J.fisica.solta('tabua', x, y + .5, z, entre(-5, 5), entre(2, 7), entre(-5, 5), entre(.6, 1.4), entre(.7, 1.5), entre(.6, 1.4)); }
      if (dano > 20) e.mastros.forEach((m, i) => { if (m.cai <= 0 && Math.hypot(V.x - m.x, V.z - m.z) < 2.2 + r) derruba(e, i, V.x > m.x ? -1 : 1); }); if (e.hp <= 0) afunda(e, 'casco'); } return n;
  };
  // a mira e o sopro param no casco e no velame
  N.ponto = (p, folga) => { for (const e of N.l) { if (e.est >= 2) continue; local(e, p.x, p.z, V); const d = e.d, y = p.y - NIVEL; if (Math.abs(V.x) > d.boca * .7 + folga || Math.abs(V.z) > d.len * .52 + folga || y < -1) continue; if (y < N.conves(d, V.z) + 1.6 + folga && Math.abs(V.x) < d.boca * .5 + folga) return true; for (const m of e.mastros) if (m.cai <= 0 && y < m.topo * .92 && Math.abs(V.z - m.z) < 2.4 + folga) return true; } return false; };
  // calor do fogo: o pano pega primeiro, depois a madeira
  N.aquece = (x, y, z, r, f) => { for (const e of N.l) { if (e.est) continue; local(e, x, z, V); const d = e.d; if (Math.abs(V.x) > d.boca * .5 + r + 1 || Math.abs(V.z) > d.len * .55 + r || y > NIVEL + e.mastros[0].topo + r || y < NIVEL - 2) continue; e.calor += f * (y > NIVEL + d.borda + 2 ? 1.5 : 1); if (e.calor > 2.4 + U.uMolhado.value * 1.6) { e.est = 1; J.som && J.som.fogo(e.x, NIVEL + 5, e.z, 1.5); J.evento && J.evento('navioFogo', e); } } };
  { const aq = W.aquece, bt = W.bate; W.aquece = (x, y, z, r, f) => { aq(x, y, z, r, f); N.aquece(x, y, z, r, f); }; W.bate = (x, y, z, r, dano, vx, vy, vz) => bt(x, y, z, r, dano, vx, vy, vz) + N.bate(x, y, z, r, dano); }

  // bordada: os canhões de um bordo disparam em sequência contra um ponto
  const bordada = (e, bordo, alvo, erro) => { const n = e.d.canhoes, L = e.d.len * .62; for (let i = 0; i < n; i++) N.tiros.push({ t: i * entre(.07, .16) + Math.random() * .1, e, bordo, lz: -L / 2 + L * (i + .5) / n, ax: alvo.x + entre(-erro, erro), ay: alvo.y + entre(-erro, erro) * .5, az: alvo.z + entre(-erro, erro) }); };
  const dispara = q => {
    const e = q.e; if (e.est >= 2) return; mundo(e, q.bordo * e.d.boca * .5, 2.3, q.lz, V); const dx = q.ax - V.x, dy = q.ay - V.y, dz = q.az - V.z, d = Math.hypot(dx, dz), VEL = 105, t = d / VEL;
    W.proj.push({ t: 2, lado: e.lado, x: V.x, y: V.y, z: V.z, vx: dx / t, vy: dy / t + 4.905 * t, vz: dz / t, vida: 7 });
    V2.set(dx, 0, dz).normalize(); J.part.nuvem(FUMACA, V.x + V2.x * 2, V.y, V.z + V2.z * 2, 3, .7, 3.5, 3.2, 1, 4.6, .5); J.part.solta(FOGO, V.x + V2.x, V.y, V.z + V2.z, V2.x * 9, 1, V2.z * 9, .16, .9, 1.9, 1); J.luz(V.x, V.y + 1, V.z, 900); J.som && J.som.canhao(V.x, V.y, V.z); e.rolo -= q.bordo * .004;
  };
  // onde a bala cai: chão, água ou casco
  N.impacto = (p, h) => {
    if (N.bate(p.x, p.y, p.z, 1.2, 60)) return; if (T.mar(p.x, p.z)) { J.part.nuvem(AGUA, p.x, NIVEL + .2, p.z, 14, .8, 9, 1.5, .25, 1.4, .85); J.part.nuvem(FUMACA, p.x, NIVEL + .6, p.z, 2, .6, 2, 1.8, .9, 2.6, .25); J.som && J.som.espirro && J.som.espirro(p.x, NIVEL, p.z); return; }
    T.afundar(1, p.x, p.z, 1.7, .7, 0, 1); J.exercito.sopra(p.x, h - .4, p.z, 4.6, 10, 42, p.lado); J.fisica.sopra(p.x, h, p.z, 5, 6); J.castelo.golpe(p.x, Math.max(p.y, h), p.z, 1.7, 1, 0, 2, 0); W.bate(p.x, h + .5, p.z, 1.8, 50, p.vx * .05, 3, p.vz * .05); J.part.nuvem(POEIRA, p.x, h + .3, p.z, 9, 1.2, 6, 2, .6, 3.4, .55); J.treme(.3, p.x, h, p.z); J.som && J.som.pedra(p.x, h, p.z, 1.4);
  };

  N.passo = dt => {
    const D = J.dragao, cp = J.cam.position, ag = J.agua, ativo = J.jogo.ativo; PX.value = Math.tan(J.cam.fov * Math.PI / 360) * 2 / Math.max(300, J.altTela || innerHeight) * .75;
    for (let i = N.tiros.length - 1; i >= 0; i--) { const q = N.tiros[i]; if ((q.t -= dt) <= 0) { N.tiros.splice(i, 1); dispara(q); } }
    N.l.forEach((e, k) => {
      const d = e.d, f = e.f, dc = Math.hypot(e.x - cp.x, e.z - cp.z);
      if (e.est < 2) {
        // ronda: segue os pontos da rota, mais devagar sem pano ou com fogo a bordo
        const a = e.rota[e.alvo], dx = a[0] - e.x, dz = a[1] - e.z; if (dx * dx + dz * dz < 26 * 26) e.alvo = (e.alvo + 1) % e.rota.length;
        const pano = e.mastros.filter(m => m.cai <= 0).length / e.mastros.length * (1 - prende(e.q * 1.4)); let alvoV = f.vel * (.25 + .75 * pano);
        for (const o of N.l) if (o !== e && o.est < 3) { local(e, o.x, o.z, V); if (V.z > 0 && V.z < d.len * .5 + o.d.len * .5 + 26 && Math.abs(V.x) < d.boca + o.d.boca) alvoV *= .25; }
        e.vel = persegue(e.vel, alvoV, .3, dt); const g = prende(angulo(Math.atan2(dx, dz) - e.yaw) * .8, -1, 1) * f.giro * prende(e.vel / 2.5); e.giro = persegue(e.giro, g, .6, dt); e.yaw = angulo(e.yaw + e.giro * dt);
        e.x += Math.sin(e.yaw) * e.vel * dt; e.z += Math.cos(e.yaw) * e.vel * dt; e.rolo = persegue(e.rolo, 0, 1.2, dt);
        // bordadas: o alvo precisa estar de través
        if (ativo && e.q < .7) for (let b = 0; b < 2; b++) { if ((e.rec[b] -= dt) > 0) continue; const bordo = b ? 1 : -1, alvo = mira(e, bordo); if (!alvo) { e.rec[b] = entre(.6, 1.4); continue; } bordada(e, bordo, alvo.p, alvo.erro); e.rec[b] = entre(11, 17) * (e.t === 'galeao' ? 1.25 : 1); }
        if (e.est === 1) { // em chamas
          e.q += dt / f.fogo * (1 - .45 * U.uChuva.value); e.uni.uQueima.value = Math.min(1, e.q); e.hp -= dt * f.hp / f.fogo * .55; e.mastros.forEach((m, i) => { if (m.cai <= 0 && e.q > .34 + i * .2) derruba(e, i); });
          const taxa = dt * 30 * prende(120 / (dc + 30), .12, 1.5) * (.4 + e.q);
          if (Math.random() < taxa) { const lz = entre(-.42, .42) * d.len, lx = entre(-.36, .36) * d.boca, alto = Math.random() < .35 * (1 - e.q) ? entre(4, e.mastros[0].topo * .7) : 0; mundo(e, alto ? entre(-3, 3) : lx, N.conves(d, lz) + .4 + alto, alto ? sorteia(e.mastros).z : lz, V); J.part.solta(FOGO, V.x, V.y, V.z, 0, entre(1.5, 4), 0, entre(.7, 1.4), 1.5, 4.2, .9); if (Math.random() < .4) J.part.solta(FUMACA, V.x, V.y + 3, V.z, U.uVento.value.x * 2, 4, U.uVento.value.y * 2, entre(4, 7), 2.6, 10, .7); if (Math.random() < .3) J.part.solta(BRASA, V.x, V.y, V.z, entre(-3, 3), entre(3, 8), entre(-3, 3), 2.6, .06, .02, .9); }
          J.luz(e.x, NIVEL + d.borda + 5, e.z, 900 * (.4 + e.q)); if (e.q >= 1 || e.hp <= 0) afunda(e, 'fogo');
        } else if (e.calor > 0) e.calor = Math.max(0, e.calor - dt * .25);
        // o dragão que voa contra o navio arranca mastros e se fere
        if (D.vida > 0 && J.jogo.modo === 'voo') { local(e, D.p.x, D.p.z, V); const hy = D.p.y - NIVEL; if (Math.abs(V.x) < d.boca * .5 + 3 && Math.abs(V.z) < d.len * .5 + 3) { let bateu = false; e.mastros.forEach((m, i) => { if (m.cai <= 0 && hy < m.topo && hy > m.y - 1 && Math.hypot(V.x - m.x, V.z - m.z) < 3.4) bateu = derruba(e, i, V.x > m.x ? -1 : 1) || bateu; }); if (bateu) { J.jogo.fereDragao(7, 'corpo', D.p.x, D.p.y, D.p.z); D.vel *= .72; e.hp -= 60; J.treme(.6); } if (hy < N.conves(d, V.z) + 2.2) { D.v.y = Math.max(D.v.y, 9); D.p.y += 14 * dt; if (!e.toque || J.t - e.toque > 1.2) { e.toque = J.t; J.jogo.fereDragao(5, 'corpo', D.p.x, D.p.y, D.p.z); e.hp -= 90; e.rolo += .07 * (V.x > 0 ? 1 : -1); J.treme(.7); J.som && J.som.madeira(D.p.x, D.p.y, D.p.z, 1.5); if (e.hp <= 0) afunda(e, 'casco'); } } } }
      } else if (e.est === 2) { // a pique
        e.afunda += dt / 24; e.vel = persegue(e.vel, 0, .5, dt); e.x += Math.sin(e.yaw) * e.vel * dt; e.z += Math.cos(e.yaw) * e.vel * dt;
        if (Math.random() < dt * 22 * prende(140 / (dc + 30), .1, 1.4)) { mundo(e, entre(-.5, .5) * d.boca, 0, entre(-.5, .5) * d.len, V); J.part.solta(AGUA, V.x, NIVEL + .2, V.z, entre(-1.5, 1.5), entre(2, 6), entre(-1.5, 1.5), 1.3, .4, 1.8, .8); if (e.q > .1 && Math.random() < .5) J.part.solta(FUMACA, V.x, NIVEL + 1, V.z, 0, 3, 0, entre(3, 5), 2, 7, .5); }
        if (e.afunda >= 1) { e.est = 3; e.g.visible = false; }
      }
      e.mastros.forEach(m => { if (m.cai > 0 && m.cai < 1) { m.v += dt * (.5 + m.cai * 2.4); m.cai = Math.min(1, m.cai + m.v * dt); if (m.cai >= 1) { mundo(e, m.x + m.lado * -9, 1, m.z, V); J.part.nuvem(AGUA, V.x, NIVEL + .3, V.z, 12, 3, 7, 1.4, .3, 1.6, .8); J.som && J.som.espirro && J.som.espirro(V.x, NIVEL, V.z); } } });
      if (e.est < 3) { coloca(e, dt); const fx = e.ms.geometry.userData.faixas; e.ms.geometry.setDrawRange(0, dc > 300 ? fx[0] : dc > 120 ? fx[1] : Infinity); e.mc.visible = dc < 380; e.mc.geometry.setDrawRange(0, dc < 170 ? Infinity : e.mc.geometry.userData.grossos); e.ms.castShadow = e.mv.castShadow = dc < 330; }
      if (ag && k < 8) { ag.cascos[k].set(e.x, e.z, e.yaw, e.est < 2 ? 1 : e.afunda < .8 ? 1 : 0); ag.forma[k].set(d.boca * .5 + .6, d.len * .5 + .8, prende(e.vel / 4) * (e.est < 2 ? 1 : 0), 0); }
    });
    if (ag) for (let k = N.l.length; k < 8; k++) ag.cascos[k].w = 0;
  };
  // escolhe o alvo de um bordo: dragão, navio do outro lado ou tropa em terra
  const mira = (e, bordo) => {
    const D = J.dragao, K = J.cav, ok = (x, z, min, max) => { local(e, x, z, V); const d = Math.hypot(V.x, V.z); return V.x * bordo > 0 && d > min && d < max && Math.abs(V.z) < Math.abs(V.x) * .85 ? d : 0; };
    if (!e.lado) { const alto = D.p.y - NIVEL, dd = D.vida > 0 ? ok(D.p.x, D.p.z, 45, 250) : 0; if (dd && alto < dd * .75 + 12 && Math.random() < .75) { const t = dd / 105; return { p: _v(D.p.x + D.v.x * t * .8, D.p.y + D.v.y * t * .6, D.p.z + D.v.z * t * .8), erro: 3 + dd * .055 }; } }
    let m = null, md = 1e9; for (const o of N.l) if (o.lado !== e.lado && o.est < 2) { const d = ok(o.x, o.z, 30, 300); if (d && d < md) { md = d; m = o; } } if (m && Math.random() < .8) return { p: _v(m.x, NIVEL + 2.5, m.z), erro: 4 + md * .05 };
    const X = J.exercito, gs = (e.lado ? X.linhaI : X.linhaA) || []; for (const g of gs) { if (g.vazio) continue; const d = ok(g.x, g.z, 60, 330); if (d && Math.random() < .45) return { p: _v(g.x, T.chao(g.x, g.z) + 1, g.z), erro: 12 + d * .05 }; }
    return null;
  };
};
