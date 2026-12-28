// Pessoas com esqueleto: o cavaleiro do jogador e o senhor do castelo. Também o shader de armadura usado pela tropa.
'use strict';
// vM: material (0 placa, 1 malha, 2 couro, 3 pano, 4 pele, 5 escuro, 6 madeira, 7 lâmina, 8 face do escudo)
const HUMANO_PARS = 'flat in float vM;in vec2 vAD;in vec2 vEsc;uniform sampler2D tMe,tMeN,tMad;' + /* glsl */`
// brasão em q de -1 a 1: cruz pátea para o aliado, banda com cotas para o inimigo
float emblema(vec2 q,float al){vec2 a=abs(q);float cz=max(step(a.x,.10+.30*a.y)*step(a.y,.66),step(a.y,.10+.30*a.x)*step(a.x,.66));float d=abs(q.x+q.y*.8);return mix(max(step(d,.2),step(abs(d-.34),.035)),cz,al);}
// arabesco de Truchet: arcos de quarto de círculo que se emendam em volutas contínuas
float arabesco(vec2 p){vec2 c=floor(p),f=fract(p);if(fract(sin(dot(c,vec2(127.1,311.7)))*43758.5)>.5)f.x=1.-f.x;return smoothstep(.12,.05,min(abs(length(f)-.5),abs(length(f-1.)-.5)));}`;
const HUMANO_FS = /* glsl */`
  int m=int(vM+.5);vec3 w=pesoTri(vNR);float s1=semc*17.;vec4 me=mix(tri(tMe,vPR*3.1+s1,w),tri(tMe,vPR*9.7+s1,w),.45),mn=mix(tri(tMeN,vPR*3.1+s1,w),tri(tMeN,vPR*9.7+s1,w),.45);vec4 ru=texture2D(uRuido,vPR.xy*.8+s1),r2=texture2D(uRuido,vPR.zy*2.6+s1*.7+vPR.x);float fer=clamp(mn.w*ferrugem*1.35,0.,1.)*.82;
  vec3 dn=vec3(0.);float mk=smoothstep(.35,.65,vAD.y),fenda=0.,ouro=0.,ax0=abs(vPR.x),perto=smoothstep(30.,9.,length(cameraPosition-vPW));
  if(m==0||m==7){alb=mix(vec3(.30,.295,.285)*(.72+.5*ru.x),cor2(me)*1.35+vec3(.018,.010,.005),m==7?fer*.4:fer);met=mix(1.,.38,fer*(m==7?.4:1.));rug=mix(m==7?.24:.36,.88,fer)+.10*ru.y;dn=vec3(mn.xy*2.-1.,0.)*.5;
    /* riscos de uso: polidos onde a ferrugem não pegou */float ris=smoothstep(.74,.92,texture2D(uRuido,vec2(vPR.x*23.+vPR.z*13.,vPR.y*1.9)+s1).x)*perto*(1.-fer);alb=mix(alb,vec3(.46,.455,.44),ris*.35);rug=mix(rug,.5,ris*.5);}
  else if(m==1){vec2 q=vPR.xy*vec2(150.,170.);q.x+=step(1.,mod(q.y,2.));vec2 f=fract(q)-.5;float an=smoothstep(.5,.3,abs(length(f)-.3)*2.6);float lo=smoothstep(26.,7.,length(cameraPosition-vPW));alb=mix(vec3(.17,.165,.16),mix(vec3(.04),vec3(.30,.29,.28),an),lo)*(.7+.6*ru.x);alb=mix(alb,vec3(.12,.055,.028),fer*.7);met=.75*(1.-fer*.6);rug=.55;dn=vec3(f,0.)*lo*.7;oc*=mix(.8,.55+.45*an,lo);}
  else if(m==2){alb=vec3(.085,.052,.032)*(.6+.9*ru.x);rug=.62+.2*r2.x;}
  else if(m==3){float tr=sin(vPR.x*700.)*sin(vPR.y*700.);float lo=smoothstep(12.,4.,length(cameraPosition-vPW));alb=pano*(.55+.9*ru.x)*(1.+.12*tr*lo);rug=.95;
    if(mk>.5){/* cota de armas: debrum na barra, na fenda e na gola, e o brasão no peito */vec3 fio=mix(vec3(.016,.014,.013),vec3(.50,.33,.09),brasao)*(.6+.8*ru.x),carga=mix(vec3(.016,.014,.013),vec3(.50,.47,.40),brasao)*(.7+.5*ru.x);
      float deb=max(max(smoothstep(.022,.014,abs(vPR.y-.705)),smoothstep(.034,.026,ax0)*step(vPR.y,.9)*step(.69,vPR.y)),smoothstep(1.425,1.44,vPR.y)*step(ax0,.14));
      vec2 q=vec2(vPR.x/.088,(vPR.y-1.262)/.118);float pn=step(max(abs(q.x),abs(q.y)),1.)*step(0.,vPR.z);deb=max(deb,pn*step(.84,max(abs(q.x),abs(q.y))));
      alb=mix(alb,fio,deb*perto);alb=mix(alb,carga,pn*emblema(q*1.25,brasao)*step(max(abs(q.x),abs(q.y)),.8)*perto);}}
  else if(m==4){alb=vec3(.31,.19,.135)*(.75+.5*ru.x);rug=.55;}
  else if(m==5){alb=vec3(.004);rug=1.;}
  else if(m==6){vec4 q=texture2D(tMad,vPR.zy*vec2(.6,3.));alb=cor2(q)*1.1;rug=.8;}
  else{vec2 q=vEsc*2.-1.;vec4 md=texture2D(tMad,vEsc*vec2(1.,.8)+s1);float un=emblema((q-vec2(0.,.12))*1.12,brasao),fl=step(.8,max(abs(q.x),abs(q.y)))*step(max(abs(q.x),abs(q.y)),.9);vec3 cp=mix(pano*1.3,brasao>.5?vec3(.46,.43,.36):vec3(.016,.014,.013),un);cp=mix(cp,brasao>.5?vec3(.50,.33,.09):vec3(.016,.014,.013),fl);float des=smoothstep(.62,.76,ru.y+.3*r2.x);alb=mix(cp,cor2(md)*1.2,des);rug=.74;dn=vec3(0.);}
  if(m==0){
    if(elmoF>.5&&mk>.5&&vPR.y>1.5&&ax0<.128){/* elmo fechado: cruz de latão, fendas dos olhos e respiros */float fr=step(.03,vPR.z);
      ouro=max(smoothstep(.02,.014,abs(vPR.y-1.677)),smoothstep(.014,.009,ax0)*fr*step(vPR.y,1.79));
      fenda=smoothstep(.0055,.003,abs(vPR.y-1.677))*step(.022,ax0)*step(ax0,.09)*fr;
      vec2 g=vec2(ax0,vPR.y)*46.;fenda=max(fenda,smoothstep(.24,.15,length(fract(g)-.5))*step(.02,ax0)*step(ax0,.082)*step(1.572,vPR.y)*step(vPR.y,1.64)*step(.045,vPR.z)*perto);}
    else if(elmoF<.5){ouro=mk;
      if(nobre>.5){/* aço negro azulado com arabesco gravado a ouro, medalhão no peito e filetes nas lâminas */alb=alb*.30+vec3(.010,.011,.014);rug=mix(rug,.27,.6);
        float mz=smoothstep(.42,.62,texture2D(uRuido,vPR.xy*1.7+vPR.z*.9+s1).z),zona=smoothstep(1.06,1.12,vPR.y)*smoothstep(1.86,1.80,vPR.y)*mz;
        ouro=max(ouro,arabesco((abs(vNR.x)>.72?vPR.zy:vPR.xy)*41.)*zona*perto*.9);
        vec2 qm=(vPR.xy-vec2(0.,1.335))/.062;float rm=length(qm),am=atan(qm.y,qm.x),med=max(smoothstep(.10,.05,abs(rm-.86)),step(rm,.30+.34*pow(abs(cos(am*4.)),3.)))*step(.06,vPR.z)*step(rm,1.);
        ouro=mix(ouro,med,step(rm,1.)*step(.06,vPR.z));
        ouro=max(ouro,smoothstep(.006,.002,abs(fract(vPR.y*18.+.5)-.5)/18.)*(step(.84,vPR.y)*step(vPR.y,1.05)+step(.44,vPR.y)*step(vPR.y,.6)+step(1.36,vPR.y)*step(vPR.y,1.5)*step(.2,ax0))*perto);}}
    vec3 lat=vec3(.46,.32,.12)*(.7+.5*ru.x);float oo=ouro*(1.-fer*(1.-nobre)*.7);alb=mix(alb,lat,oo);met=mix(met,1.,oo);rug=mix(rug,.48,oo*.8);
    alb*=1.-.97*fenda;met*=1.-fenda;rug=mix(rug,1.,fenda);}
  // cinto de couro com tachas e fivela de latão, pintado sobre o que houver na cintura
  if(m<6){float cy=abs(vPR.y-1.01),ci=smoothstep(.027,.023,cy)*step(ax0,.2);if(ci>0.||cy<.034){float an=atan(vPR.x,vPR.z),ta=smoothstep(.16,.08,abs(fract(an*5.)-.5))*smoothstep(.009,.005,cy)*ci,fv=step(ax0,.03)*step(.02,vPR.z)*step(cy,.034)*(1.-step(ax0,.016)*step(cy,.02));
    alb=mix(alb,vec3(.075,.046,.028)*(.6+.9*ru.x),ci);met*=1.-ci;rug=mix(rug,.6,ci);float lt=max(ta,fv);alb=mix(alb,vec3(.46,.32,.12),lt);met=mix(met,1.,lt);rug=mix(rug,.45,lt);}}
  // tinta do exército: listra no elmo e ombreiras, para reconhecer de cima e de costas
  if(m<=2&&pinta>0.){float ax=abs(vPR.x);float ti=max(smoothstep(.062,.050,ax)*smoothstep(1.56,1.60,vPR.y),smoothstep(1.26,1.31,vPR.y)*smoothstep(1.56,1.50,vPR.y)*smoothstep(.13,.16,ax));ti*=pinta*smoothstep(.95,.55,fer+ru.y*.35)*(1.-max(ouro,fenda));if(elmoF>.5&&mk>.5&&(ax0>.128||vPR.z>.03&&vPR.y<1.785))ti=0.;/* o homem de armas já leva a cor no tabardo: espaldeira e frente do elmo ficam em aço */alb=mix(alb,pano*1.25,ti);met*=1.-ti;rug=mix(rug,.62,ti);}
  // lama nas pernas, sangue seco, cavidades encardidas
  float la=smoothstep(.95,.1,vPR.y+(ru.x-.5)*1.1);vec3 lam=vec3(.072,.054,.038);alb=mix(alb,lam,la*.85);met*=1.-la*.85;rug=mix(rug,.9,la*.8);
  float sg=smoothstep(.60,.76,r2.z*.62+ru.y*.62+sangue*.30-.25);alb=mix(alb,vec3(.070,.008,.006),sg*.85);met*=1.-sg*.8;rug=mix(rug,.42,sg);alb*=mix(.35,1.,vAD.x);
  alb=mix(alb,vec3(.014,.012,.011)*(.7+ru.x),queima);met*=1.-queima;rug=mix(rug,.96,queima);emi+=vec3(1.,.2,.03)*queima*(1.-queima)*4.*smoothstep(.55,.7,r2.x)*2.*uFogoG;
  nw=normalize(nw+dn.x*vec3(.6,.0,.6)+dn.y*vec3(0.,.8,0.));oc*=vAD.x;oe=oc;molha(alb,rug,nw,met>.4?.25:.9);`;
const uTexHumano = () => ({ tMe: { value: J.tex.metal }, tMeN: { value: J.tex.metalN }, tMad: { value: J.tex.madeira } });
J.Humano = class {
  constructor(cena, o) {
    this.esq = esqueleto(OSSOS.humano); this.g = new THREE.Group(); this.g.add(this.esq.raiz); this.u = { uPano: { value: new THREE.Color(...o.pano) }, uFer: { value: o.ferrugem }, uSan: { value: .2 }, uQue: { value: 0 }, ...uTexHumano() };
    const geo = geometria('cavaleiro'), vs = 'flat out float vM;out vec2 vAD;out vec2 vEsc;attribute vec4 aDados;', def = { nome: 'humano', preen: .9, rim: .8, uni: this.u, vsPars: vs, vsNormal: 'vM=floor(aDados.x*12.75+.5);vAD=aDados.yz;vEsc=aDados.zw;', fsPars: HUMANO_PARS + 'uniform vec3 uPano;uniform float uFer,uSan,uQue;', fs: `float semc=${o.sem.toFixed(1)},ferrugem=uFer,sangue=uSan,queima=uQue;vec3 pano=uPano;float brasao=${(o.brasao ?? 1).toFixed(1)},pinta=0.,nobre=${(o.nobre || 0).toFixed(1)},elmoF=0.;` + HUMANO_FS, sombra: true };
    const m = this.malha = new THREE.SkinnedMesh(geo); J.usa(m, { ...def, nome: 'humano' + o.sem, vs: '' }); m.customDepthMaterial = undefined; m.frustumCulled = false; this.g.add(m); m.bind(this.esq.esq, new THREE.Matrix4());
    const h = OSSOS.humano[6].p, e = this.espada = new THREE.Mesh(geometria('espada')); J.usa(e, { ...def, nome: 'espada' + o.sem, vs: '' }); e.customDepthMaterial = undefined; e.position.set(-h[0], -h[1], -h[2]); this.maoEsp = new THREE.Group(); this.maoEsp.add(e); this.esq.por.anteD.add(this.maoEsp);
    this.g.scale.setScalar(o.escala || 1); cena.add(this.g); this.alvo = {}; for (const b of this.esq.lista) this.alvo[b.name] = new THREE.Quaternion(); this.yQ = 0;
  }
  // rotações em radianos por osso [x, y, z]
  pose(p, k = 1) { const e = new THREE.Euler(0, 0, 0, 'YXZ'); for (const b of this.esq.lista) { const a = p[b.name]; a ? e.set(a[0], a[1], a[2]) : e.set(0, 0, 0); this.alvo[b.name].setFromEuler(e); b.quaternion.slerp(this.alvo[b.name], k); } const r = this.esq.raiz; r.position.y = mistura(r.position.y, .98 + (p.y || 0), k); }
};
const POSES = {
  sentado: (t, incl, olha) => ({ y: 0, quadril: [incl * .5, 0, 0], tronco: [.1 + incl + .02 * Math.sin(t * 1.7), olha * .25, 0], cabeca: [-incl * 1.2 - .05, olha * .5, 0], coxaE: [-1.25, 0, .62], coxaD: [-1.25, 0, -.62], canelaE: [1.35, 0, -.25], canelaD: [1.35, 0, .25], braE: [-.75, 0, .12], anteE: [-.95, 0, -.25], braD: [-.72, 0, -.12], anteD: [-1.0, 0, .25] }),
  anda: (f, v) => { const s = Math.sin(f), c = Math.cos(f), a = Math.min(1, v / 3) * .75, r = suave(3, 6, v); return { y: -.03 - .05 * r + .035 * Math.abs(c) * a, quadril: [.06 * r, s * .12 * a, 0], tronco: [.07 + .22 * r, -s * .2 * a, 0], cabeca: [-.05 - .18 * r, 0, 0], coxaE: [-s * a - .08, 0, .04], coxaD: [s * a - .08, 0, -.04], canelaE: [.12 + Math.max(0, c) * 1.15 * a, 0, 0], canelaD: [.12 + Math.max(0, -c) * 1.15 * a, 0, 0], braE: [s * a * .8 - .25, 0, .2], anteE: [-.7 - .4 * r, 0, 0], braD: [-s * a * .45 - .35, 0, -.28], anteD: [-.85, 0, 0] }; },
  guarda: t => ({ y: -.07, quadril: [0, .3, 0], tronco: [.12 + .02 * Math.sin(t * 2), -.15, 0], cabeca: [-.05, -.15, 0], coxaE: [-.42, 0, .12], canelaE: [.5, 0, 0], coxaD: [.2, 0, -.18], canelaD: [.35, 0, 0], braE: [-.6, 0, .3], anteE: [-1.2, -.5, 0], braD: [-.55, 0, -.25], anteD: [-1.15 + .04 * Math.sin(t * 2), 0, 0] }),
  // golpes: x em 0..1; preparo, corte e recuperação
  golpe: (n, x) => {
    const p = suave(0, .28, x) * (1 - suave(.28, .5, x)), c = suave(.28, .5, x), r = suave(.68, 1, x), b = (a, d, e) => mistura(mistura(a, d, suave(0, .28, x)), e, c) * (1 - r) + a * r;
    const base = { y: -.12, coxaE: [-.65, 0, .1], canelaE: [.7, 0, 0], coxaD: [.35, 0, -.15], canelaD: [.45, 0, 0], cabeca: [0, 0, 0], braE: [-.5, 0, .5], anteE: [-1.1, -.4, 0] };
    if (n === 0) return { ...base, quadril: [0, b(.2, -.5, .6), 0], tronco: [b(.1, -.12, .4), b(0, -.55, .65), 0], braD: [b(-.6, -2.4, -1.0), 0, b(-.3, -.9, .75)], anteD: [b(-1.1, -1.5, -.15), 0, 0] };
    if (n === 1) return { ...base, quadril: [0, b(.2, .6, -.45), 0], tronco: [b(.1, .15, .2), b(0, .7, -.7), 0], braD: [b(-.6, -1.35, -1.5), 0, b(-.3, .9, -1.1)], anteD: [b(-1.1, -1.7, -.1), 0, 0] };
    return { ...base, y: b(-.1, .05, -.28), quadril: [0, 0, 0], tronco: [b(.1, -.35, .75), 0, 0], braD: [b(-.6, -3.0, -.85), 0, b(-.3, -.15, .1)], braE: [b(-.6, -2.8, -.8), 0, b(.3, -.1, -.1)], anteD: [b(-1.1, -1.1, -.1), 0, 0], anteE: [b(-1.1, -1.2, -.3), 0, 0], p };
  },
  bloqueio: t => ({ y: -.14, quadril: [0, .4, 0], tronco: [.2, -.3, 0], cabeca: [.05, -.1, 0], coxaE: [-.6, 0, .1], canelaE: [.7, 0, 0], coxaD: [.3, 0, -.2], canelaD: [.5, 0, 0], braD: [-1.5, 0, .35], anteD: [-1.1, 0, -.9 + .03 * Math.sin(t * 9)], braE: [-1.3, 0, .1], anteE: [-1.4, -.6, 0] }),
  rola: x => { const a = x * TAU; return { y: -.45 * Math.sin(x * Math.PI), quadril: [a, 0, 0], tronco: [.9, 0, 0], cabeca: [.6, 0, 0], coxaE: [-1.8, 0, 0], coxaD: [-1.7, 0, 0], canelaE: [2, 0, 0], canelaD: [2, 0, 0], braE: [-1.1, 0, 0], braD: [-1, 0, 0], anteE: [-1.6, 0, 0], anteD: [-1.2, 0, 0] }; },
  morto: () => ({ y: -.84, quadril: [-1.5, 0, .1], tronco: [-.05, .2, .15], cabeca: [-.2, .5, 0], coxaE: [.05, 0, .35], coxaD: [-.35, 0, -.25], canelaE: [.2, 0, 0], canelaD: [.7, 0, 0], braE: [-.2, 0, 1.3], braD: [-.4, 0, -1.6], anteE: [-.5, 0, 0], anteD: [-.2, 0, 0] }),
};
// capa: tecido por Verlet, com vento aparente
J.Capa = class {
  constructor(cena, o = {}) {
    const X = this.X = 9, Y = this.Y = 14, n = X * Y; this.p = new Float32Array(n * 3); this.a = new Float32Array(n * 3); this.comp = o.comp || 1.45; const uv = [], id = [];
    for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) { uv.push(i / (X - 1), j / (Y - 1)); if (i < X - 1 && j < Y - 1) { const a = j * X + i; id.push(a, a + X, a + 1, a + 1, a + X, a + X + 1); } }
    const g = this.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aU', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id);
    const cor = o.cor || COR_LADO[1].map(v => v * .38 + .006), rec = 'float bx=texture2D(uRuido,vec2(vUc.x*.55,vUc.y*.16)).x;if(vUc.y>.80+.42*(bx-.42)||(vUc.y>.45&&texture2D(uRuido,vUc*vec2(.7,1.1)+.4).y>.80))discard;';
    const m = this.malha = new THREE.Mesh(g); J.usa(m, { nome: 'capa' + cor[0], side: THREE.DoubleSide, vsPars: 'attribute vec2 aU;varying vec2 vUc;', vsNormal: 'vUc=aU;', fsPars: 'varying vec2 vUc;', fsRecorte: rec, fs: rec + /* glsl */`vec4 r=texture2D(uRuido,vUc*1.3),q=texture2D(uRuido,vUc*6.);float tr=sin(vUc.x*620.)*sin(vUc.y*980.);alb=vec3(${cor})*(.45+1.1*r.x)*(1.+.14*tr);{float dx=abs(vUc.x-.5),db=smoothstep(.405,.42,dx)*smoothstep(.47,.455,dx)+smoothstep(.375,.382,dx)*smoothstep(.396,.389,dx);alb=mix(alb,vec3(.34,.22,.06)*(.6+.9*r.y),db*.9);}alb=mix(alb,vec3(.062,.046,.032),smoothstep(.45,1.,vUc.y+(r.y-.5)*.9)*.85);alb=mix(alb,vec3(.012,.010,.009),smoothstep(.62,.8,bx+vUc.y*.35-.05)*.8);rug=.94;float bl=max(0.,dot(-nw,uSolDir));emi=uSolCor*alb*bl*.22;nw=normalize(nw+(q.xyz-.5)*.35);molha(alb,rug,nw,.95);` });
    m.frustumCulled = false; cena.add(m); this.novo = true;
  }
  // ancE/ancD: ombros (mundo); tras: direção para trás; vel: velocidade do corpo
  passo(dt, ancE, ancD, tras, vel, chao = -1e9) {
    const { X, Y, p, a } = this, seg = this.comp / (Y - 1), larg = i => 1 + .0 * i, w = U.uVento.value; const L = ancE.distanceTo(ancD), sx0 = L / (X - 1);
    if (this.novo || Math.hypot(p[0] - ancE.x, p[1] - ancE.y, p[2] - ancE.z) > 6) { for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) { const k = (j * X + i) * 3, t = i / (X - 1); a[k] = p[k] = mistura(ancE.x, ancD.x, t) + tras.x * j * seg * .4; a[k + 1] = p[k + 1] = mistura(ancE.y, ancD.y, t) - j * seg * .9; a[k + 2] = p[k + 2] = mistura(ancE.z, ancD.z, t) + tras.z * j * seg * .4; } this.novo = false; }
    dt = Math.min(dt, .034); const N = 2, h = dt / N, t0 = J.t; if (h <= 0) return;
    for (let s = 0; s < N; s++) {
      const vx = w.x * w.z * 4.5, vz = w.y * w.z * 4.5;
      for (let j = 1; j < Y; j++) for (let i = 0; i < X; i++) {
        const k = (j * X + i) * 3, q = j / Y, tu = 3.2 + .22 * vel.length(), px = p[k], py = p[k + 1], pz = p[k + 2], ux = (px - a[k]) / h, uy = (py - a[k + 1]) / h, uz = (pz - a[k + 2]) / h;
        const ax = (vx + Math.sin(t0 * 7.1 + i * .9 - j * .8) * tu * q - ux) * 2.1, ay = (Math.sin(t0 * 8.3 + i * .6 - j * .95) * tu * q * .9 - uy) * 2.1 - 9.8, az = (vz + Math.cos(t0 * 6.7 + i * 1.1 - j * .7) * tu * q - uz) * 2.1;
        a[k] = px; a[k + 1] = py; a[k + 2] = pz; p[k] = px + (ux + ax * h) * h; p[k + 1] = py + (uy + ay * h) * h; p[k + 2] = pz + (uz + az * h) * h;
      }
      for (let i = 0; i < X; i++) { const t = i / (X - 1), k = i * 3, cu = Math.sin(t * Math.PI) * .05; p[k] = mistura(ancE.x, ancD.x, t) + tras.x * cu; p[k + 1] = mistura(ancE.y, ancD.y, t) + cu * .5; p[k + 2] = mistura(ancE.z, ancD.z, t) + tras.z * cu; }
      for (let it = 0; it < 4; it++) for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) {
        const k = (j * X + i) * 3; if (j) this.liga(k, k - X * 3, seg, j === 1); if (i) this.liga(k, k - 3, sx0 * (1 + j / Y * 1.1) * larg(i), j === 0);
        if (j) { const dx = p[k] - (ancE.x + ancD.x) / 2, dz = p[k + 2] - (ancE.z + ancD.z) / 2, d = dx * tras.x + dz * tras.z; if (d < .05) { p[k] += tras.x * (.05 - d); p[k + 2] += tras.z * (.05 - d); } if (p[k + 1] < chao + .03) p[k + 1] = chao + .03; }
      }
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.computeVertexNormals();
  }
  liga(i, j, L, fixo) { const p = this.p, x = p[i] - p[j], y = p[i + 1] - p[j + 1], z = p[i + 2] - p[j + 2], d = Math.sqrt(x * x + y * y + z * z) || 1e-5, f = (d - L) / d * (fixo ? 1 : .5); p[i] -= x * f; p[i + 1] -= y * f; p[i + 2] -= z * f; if (!fixo) { p[j] += x * f; p[j + 1] += y * f; p[j + 2] += z * f; } }
};
