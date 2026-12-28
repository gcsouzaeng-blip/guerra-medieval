// Céu, sol/lua, hora do dia e clima dinâmico (vento, chuva, relâmpagos).
'use strict';
// momentos do dia: elevação do sol, cores (linear, HDR), névoa e exposição
const MOMENTOS = [
  { h: 0, el: 13, luz: [1.0, .77, .52], i: 5.6, topo: [.17, .205, .25], hor: [.62, .53, .43], halo: [.8, .5, .27], nev: [.50, .445, .38], den: 1, ev: .74, noite: 0 },
  { h: .3, el: 5, luz: [1.0, .52, .24], i: 4.4, topo: [.085, .105, .15], hor: [.50, .315, .20], halo: [1.1, .42, .14], nev: [.34, .255, .195], den: 1.1, ev: .95, noite: .25 },
  { h: .42, el: -4, luz: [.9, .3, .14], i: .0, topo: [.022, .03, .052], hor: [.13, .092, .082], halo: [.4, .12, .05], nev: [.075, .066, .068], den: 1.15, ev: 1.9, noite: .8 },
  { h: .55, el: -30, luz: [.44, .56, .8], i: 1.9, topo: [.013, .019, .033], hor: [.046, .058, .080], halo: [.0, .0, .0], nev: [.046, .056, .074], den: 1.0, ev: 2.9, noite: 1 },
  { h: .82, el: -30, luz: [.44, .56, .8], i: 1.9, topo: [.013, .019, .033], hor: [.046, .058, .080], halo: [.0, .0, .0], nev: [.046, .056, .074], den: 1.0, ev: 2.9, noite: 1 },
  { h: .92, el: -3, luz: [.9, .42, .26], i: .0, topo: [.03, .042, .066], hor: [.20, .15, .135], halo: [.6, .25, .12], nev: [.12, .108, .108], den: 1.45, ev: 1.6, noite: .6 },
  { h: 1, el: 9, luz: [1.0, .74, .55], i: 4.8, topo: [.15, .18, .22], hor: [.58, .50, .43], halo: [.9, .6, .38], nev: [.46, .42, .37], den: 1.35, ev: 1.12, noite: 0 },
];
const CEU_GLSL = /* glsl */`
uniform vec3 uTopo,uHor,uHalo,uSolDir,uSolCor,uLuaDir;uniform vec2 uRay;uniform float uNoite,uNuv,uT,uRelampago,uDisco;uniform sampler2D uRuido;uniform vec3 uNevoaCor;
float hh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float nuvem(vec2 p){return texture2D(uRuido,p).x*.62+texture2D(uRuido,p*2.7+.3).y*.27+texture2D(uRuido,p*7.1+.7).x*.13;}
// Espalhamento de Rayleigh e de Mie pelo modelo analítico de Preetham: azul no alto, horizonte que avermelha quando o sol baixa
vec3 atmosfera(vec3 d,vec3 sol){
 const vec3 bR=vec3(5.80e-6,1.356e-5,3.027e-5)*1.6,bM=vec3(7.98e-6,1.2e-5,1.77e-5)*1.35;float mu=dot(d,sol),z=acos(clamp(d.y,0.,1.)),inv=1./(cos(z)+.15*pow(93.885-degrees(z),-1.253));
 vec3 fex=exp(-(bR*8400.+bM*1250.)*inv);float fR=.0596831*(1.+mu*mu),g=.78,fM=.0795775*(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5);
 float sE=1000.*max(0.,1.-exp(-((1.6110-acos(clamp(sol.y,-1.,1.)))/1.5)));vec3 fase=(bR*fR+bM*fM)/(bR+bM);
 vec3 L=pow(sE*fase*(1.-fex),vec3(1.5));L*=mix(vec3(1.),pow(sE*fase*fex,vec3(.5)),clamp(pow(1.-sol.y,5.),0.,1.));return pow(L*.04+vec3(0.,.0003,.00075),vec3(.62));}
vec3 ceu(vec3 d){
 float y=d.y;vec3 c=mix(uHor,uTopo,pow(clamp(y,0.,1.),.42));float s=max(dot(d,uSolDir),0.);float dia=1.-uNoite;
 {vec3 at=atmosfera(d,uSolDir);float la=dot(at,vec3(.27,.62,.11));at=mix(vec3(la),at,.7)*uRay.x;c=mix(c,at,uRay.y*smoothstep(-.03,.05,uSolDir.y));}
 c+=uHalo*(pow(s,5.)*.42+pow(s,26.)*.9)*(1.-uNuv*.75);
 if(uDisco>.5)c+=uSolCor*(smoothstep(.99955,.9998,s)*60.+pow(s,900.)*4.)*dia*(1.-uNuv);
 float m=max(dot(d,uLuaDir),0.);float cr=texture2D(uRuido,d.xy*9.).x;
 if(uDisco>.5&&y>0.){c+=vec3(.62,.72,.9)*uNoite*(smoothstep(.99972,.99980,m)*(3.2+3.*cr)+pow(m,420.)*.22+pow(m,24.)*.018);
  vec3 q=floor(d*330.);float st=hh(q);c+=vec3(.8,.88,1.)*step(.9983,st)*uNoite*(1.-uNuv)*.55*(.5+.5*sin(uT*3.+st*900.))*smoothstep(.02,.3,y);}
 if(y>.004){vec2 p=d.xz/(y+.16)*.085+uT*vec2(.0011,.0006);float n=nuvem(p);float cob=mix(.58,.36,uNuv);float a=smoothstep(cob,cob+.20,n);vec3 sd=uSolDir;float n2=nuvem(p-normalize(sd.xz+1e-4)*.02);
  float lu=clamp((n-n2)*3.6+.5,0.,1.);vec3 esc=mix(uTopo*.75+uHor*.16,uTopo*.45+uHor*.1,uNuv),cla=uHor*.85+uHalo*(.35+2.2*pow(s,6.))*(1.-uNuv*.8)+vec3(.02,.024,.03)*uNoite*(1.+4.*pow(m,8.));
  vec3 cn=mix(esc,cla,lu*(1.-.5*uNuv));cn*=.8+.4*n;cn+=vec3(.6,.7,1.)*uRelampago*(.4+1.6*smoothstep(.4,.8,texture2D(uRuido,p*.6+.17).y));c=mix(c,cn,a*smoothstep(.0,.13,y)*.96);}
 c=mix(uNevoaCor*1.02,c,smoothstep(-.02,.17,y));
 if(y<0.)c=mix(uNevoaCor,uNevoaCor*vec3(.42,.38,.33),smoothstep(0.,-.35,y));
 return c;}
`;
J.ceu = {
  hora: 0, chuva: 0, chuvaAlvo: 0, nuv: .35, trocaClima: 40, relamp: 0, proxRelamp: 5, rajada: 0, ligaCiclo: true,
  inicia(cena, R) {
    const u = this.u = { uTopo: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uHalo: { value: new THREE.Color() }, uLuaDir: { value: new THREE.Vector3(-.42, .52, -.74).normalize() }, uRay: { value: new THREE.Vector2(.5, .6) }, uNuv: { value: .4 }, uDisco: { value: 1 }, uSolDir: { value: new THREE.Vector3() }, uSolCor: { value: new THREE.Color() }, uNoite: U.uNoite, uT: U.uT, uRelampago: U.uRelampago, uRuido: U.uRuido, uNevoaCor: U.uNevoaCor };
    const vs = 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}', mat = d => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: d ? { ...u, uDisco: { value: 0 } } : u, vertexShader: vs, fragmentShader: 'precision highp float;varying vec3 vD;' + CEU_GLSL + 'void main(){gl_FragColor=vec4(ceu(normalize(vD)),1.);}' });
    const domo = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 24), mat(0)); domo.frustumCulled = false; domo.renderOrder = 50; cena.add(domo);
    this.cenaEnv = new THREE.Scene(); const d2 = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), mat(1)); d2.frustumCulled = false; this.cenaEnv.add(d2);
    this.pm = new THREE.PMREMGenerator(R); this.cena = cena;
    const s = this.sol = new THREE.DirectionalLight(0xffffff, 3); s.castShadow = true; s.shadow.mapSize.setScalar(J.q.sombra); s.shadow.camera.near = 1; s.shadow.camera.far = 520; s.shadow.bias = -.0006; s.shadow.normalBias = .09; cena.add(s, s.target); this.atualiza(0, true);
  },
  amb() { const v = this.env; this.env = this.pm.fromScene(this.cenaEnv, 0, .1, 100, { size: 128 }); this.cena.environment = this.env.texture; if (v) v.dispose(); this.tEnv = 0; },
  clima(dt) {
    this.trocaClima -= dt; if (this.trocaClima < 0) { const chovendo = this.chuvaAlvo > .1; this.chuvaAlvo = chovendo ? 0 : entre(.55, 1); this.trocaClima = chovendo ? entre(50, 90) : entre(45, 80); if (!chovendo && J.hud) J.hud.fala('A chuva chega ao vale. O fogo vai pegar menos.'); }
    this.chuva = persegue(this.chuva, this.chuvaAlvo, .14, dt); U.uChuva.value = this.chuva;
    U.uMolhado.value = prende(U.uMolhado.value + dt * (this.chuva > .08 ? this.chuva * .055 : -.011)); this.nuv = persegue(this.nuv, .3 + .7 * this.chuvaAlvo, .12, dt);
    this.rajada += dt; const f = .75 + .35 * Math.sin(this.rajada * .23) + .3 * Math.sin(this.rajada * .61 + 1) + this.chuva * 1.1; U.uVento.value.set(Math.cos(.5 + .3 * Math.sin(this.rajada * .05)), Math.sin(.5 + .3 * Math.sin(this.rajada * .05)), Math.max(.2, f));
    this.relamp = Math.max(0, this.relamp - dt * 3.2); if (this.chuva > .55) { this.proxRelamp -= dt; if (this.proxRelamp < 0) { this.proxRelamp = entre(6, 18); this.relamp = 1; J.som && J.som.trovao(entre(.6, 2.6)); } }
    U.uRelampago.value = this.relamp * (Math.random() < .3 ? .35 : 1) * this.relamp;
  },
  atualiza(dt, ja) {
    if (this.ligaCiclo) this.hora = (this.hora + dt / 560) % 1; this.clima(dt);
    let i = 0; while (i < MOMENTOS.length - 2 && MOMENTOS[i + 1].h <= this.hora) i++; const a = MOMENTOS[i], b = MOMENTOS[i + 1], t = suave(a.h, b.h, this.hora), m = (x, y) => x + (y - x) * t, c = (o, x, y, k = 1) => o.setRGB(m(x[0], y[0]) * k, m(x[1], y[1]) * k, m(x[2], y[2]) * k);
    const nub = suave(.35, 1, this.nuv), el = m(a.el, b.el) * Math.PI / 180, az = -.34, u = this.u, noite = m(a.noite, b.noite), cz = 1 - nub * .42;
    c(u.uTopo.value, a.topo, b.topo, cz); c(u.uHor.value, a.hor, b.hor, 1 - nub * .5); c(u.uHalo.value, a.halo, b.halo, 1 - nub * .7); u.uNuv.value = nub; U.uNoite.value = noite;
    for (const q of [u.uTopo.value, u.uHor.value]) { const l = q.r * .3 + q.g * .5 + q.b * .2; q.lerp(new THREE.Color(l * .95, l, l * 1.06), nub * .7); }
    u.uSolDir.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)); c(U.uSolCor.value, a.luz, b.luz, m(a.i, b.i) * (1 - nub * .72)); u.uSolCor.value.copy(U.uSolCor.value);
    if (el > -.05) U.uSolDir.value.copy(u.uSolDir.value).setY(Math.max(.07, u.uSolDir.value.y)).normalize(); else U.uSolDir.value.copy(u.uLuaDir.value);
    c(U.uNevoaCor.value, a.nev, b.nev, 1 - nub * .42); { const q = U.uNevoaCor.value, l = q.r * .3 + q.g * .5 + q.b * .2; q.lerp(new THREE.Color(l * .96, l, l * 1.05), nub * .6); q.r += this.relamp * .05; q.g += this.relamp * .06; q.b += this.relamp * .085; }
    c(U.uCeuCor.value, a.topo, b.topo, cz); U.uCeuCor.value.lerp(U.uNevoaCor.value, .5);
    U.uNevoaDen.value = m(a.den, b.den) * (1 + nub * .5); this.ev = m(a.ev, b.ev) * (1 + nub * .5 * (1 - noite)); this.noite = noite; U.uFogoG.value = Math.pow(this.ev, -.8);
    this.sol.color.copy(U.uSolCor.value); this.sol.intensity = 1; this.tEnv = (this.tEnv || 0) + dt; if (ja || this.tEnv > 4) this.amb();
  },
  // enquadra a sombra direcional no que a câmera vê
  sombra(foco, meio) {
    const s = this.sol, c = s.shadow.camera, d = U.uSolDir.value; if (Math.abs(c.right - meio) > meio * .12) { c.left = c.bottom = -meio; c.right = c.top = meio; c.updateProjectionMatrix(); }
    const tx = 2 * c.right / J.q.sombra, X = new THREE.Vector3(0, 1, 0).cross(d).normalize(), Y = new THREE.Vector3().crossVectors(d, X), px = Math.round(foco.dot(X) / tx) * tx, py = Math.round(foco.dot(Y) / tx) * tx, pz = foco.dot(d);
    s.target.position.set(0, 0, 0).addScaledVector(X, px).addScaledVector(Y, py).addScaledVector(d, pz); s.position.copy(s.target.position).addScaledVector(d, 260); s.shadow.radius = 519 * .035 / tx; s.shadow.normalBias = .035 + tx * .9;
  },
};
