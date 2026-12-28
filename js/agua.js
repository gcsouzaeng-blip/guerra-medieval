// Mar do fiorde: reflexo planar da cena, ondas por mapa de normais, Fresnel, absorção por profundidade, espuma na margem e nos cascos.
'use strict';
// luz ondulante que a água projeta no fundo raso e nos cascos
J.CAUSTICA_GLSL = /* glsl */`
float caustica(vec2 p){vec2 a=texture2D(uRuido,p*.105+uT*vec2(.021,.013)).xy,b=texture2D(uRuido,p*.128-uT*vec2(.017,.02)+.37).xy;float c=max(0.,1.-abs(a.x-b.x)*3.6),d=max(0.,1.-abs(a.y-b.y)*3.6);c*=c;c*=c;d*=d;d*=d;return c+d*.65;}
`;
J.criaAgua = function (cena, R) {
  const A = J.agua = { cascos: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 0)), forma: Array.from({ length: 8 }, () => new THREE.Vector4(1, 1, 0, 0)), ativo: J.q.reflexo > 0 };
  const alvo = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true }), cam = new THREE.PerspectiveCamera(), texM = new THREE.Matrix4();
  const uni = { tRefl: { value: alvo.texture }, uRefM: { value: texM }, uRefOn: { value: 0 }, uCasco: { value: A.cascos }, uForma: { value: A.forma } };
  const x0 = XGELO - 4, x1 = MUNDO / 2, z0 = -560, z1 = 420, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([x0, NIVEL, z0, x1, NIVEL, z0, x0, NIVEL, z1, x1, NIVEL, z1], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 2, 1, 1, 2, 3]); g.computeBoundingSphere();
  const m = A.m = new THREE.Mesh(g); J.usa(m, { nome: 'mar', sombra: false, par: { transparent: true }, uni, fsPars: J.ALTURA_GLSL + J.CAUSTICA_GLSL + 'uniform sampler2D tRefl;uniform mat4 uRefM;uniform float uRefOn;uniform vec4 uCasco[8],uForma[8];' + /* glsl */`
    float onda(vec2 p,float perto,float medio){vec2 q=p+(texture2D(uRuido,p*.011+uT*.003).xy-.5)*16.+uVento.xy*uT*.5;float h=sin(dot(q,vec2(.19,.12))+uT*1.05)*.22+sin(dot(q,vec2(-.10,.31))+uT*1.35)*.13*medio+sin(dot(q,vec2(.43,-.27))+uT*1.8)*.07*medio;
      h+=(texture2D(uRuido,p*.045+uT*vec2(.010,.016)).x-.5)*.38*medio+(texture2D(uRuido,p*.17-uT*vec2(.028,.016)).y-.5)*.12*perto;return h;}`, fs: /* glsl */`
    vec2 p=vPW.xz;float fundo=alt(p),prof=max(0.,${NIVEL.toFixed(2)}-fundo),dc=length(cameraPosition-vPW),vento=.6+.4*uVento.z;
    // ondas: marolas dirigidas pelo vento, entortadas por ruído, mais duas escalas de encrespado; a normal sai por diferenças
    float perto=smoothstep(300.,40.,dc),medio=smoothstep(900.,120.,dc),raso=smoothstep(0.,1.6,prof+.3);vec2 e=vec2(.4+dc*.004,0.);
    float h0=onda(p,perto,medio),hx=onda(p+e.xy,perto,medio),hz=onda(p+e.yx,perto,medio);vec2 w4=texture2D(uRuido,p*.9+uT*vec2(.3,.21)).xy-.5;
    vec2 on=vec2(h0-hx,h0-hz)/e.x*vento*raso+w4*uChuva*.5*perto;vec3 n=normalize(vec3(on.x,1.,on.y));
    float fr=.02+.98*pow(1.-max(dot(n,Vw),0.),5.);
    // corpo d'água: verde turvo no raso, chumbo no fundo
    vec3 corpo=mix(vec3(.050,.074,.060),vec3(.006,.013,.018),1.-exp(-prof*.34));corpo+=vec3(.05,.06,.05)*caustica(p)*exp(-prof*.9)*.4;
    // espuma: rebentação na margem e o contorno dos cascos, com esteira atrás de quem navega
    float rn=texture2D(uRuido,p*.31+uT*vec2(.02,.03)).x,rb=texture2D(uRuido,p*.07-uT*.011).y;float esp=smoothstep(1.1,.15,prof+rn*.7-.25*sin(uT*.9+rb*9.))*smoothstep(.02,.12,prof);
    for(int k=0;k<8;k++){vec4 c=uCasco[k];if(c.w<.5)continue;vec2 d=p-c.xy;float cs=cos(c.z),sn=sin(c.z);vec2 l=vec2(d.x*cs-d.y*sn,d.x*sn+d.y*cs);vec4 f=uForma[k];float e=length(l/f.xy);esp=max(esp,smoothstep(1.24,1.02,e+rn*.16)*smoothstep(.7,1.,e)*.85);
      float tr=-l.y-f.y*.8;if(tr>0.){float lg=f.x*(.9+tr*.03);esp=max(esp,smoothstep(lg,lg*.5,abs(l.x))*exp(-tr*.035)*f.z*smoothstep(.35,.65,rn+rb*.4));}}
    esp*=.9;alb=mix(corpo*(1.-fr),vec3(.42,.45,.44),esp);rug=mix(.09+.1*uChuva+.3*(1.-medio),.6,esp);nw=mix(n,vec3(0.,1.,0.),esp*.6);
    if(uRefOn>.5){vec4 rc=uRefM*vec4(vPW,1.);vec2 ru=rc.xy/rc.w+n.xz*vec2(.05,.11);vec3 rf=texture2D(tRefl,clamp(ru,.002,.998)).rgb;emi=min(rf,vec3(24.))*fr*(1.-esp);oe=0.;}
    diffuseColor.a=smoothstep(0.,.5,prof+esp*.2);molha(alb,rug,nw,0.);` });
  m.renderOrder = 4; m.frustumCulled = false; cena.add(m);
  // câmera espelhada no plano da água, com o plano de corte próximo inclinado sobre ele (não desenha o que está submerso)
  const pos = new THREE.Vector3(0, NIVEL, 0), nor = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), alvoP = new THREE.Vector3(), rot = new THREE.Matrix4(), cp = new THREE.Vector3(), plano = new THREE.Plane(), clip = new THREE.Vector4(), q = new THREE.Vector4(), fr = new THREE.Frustum(), mp = new THREE.Matrix4(), caixa = new THREE.Box3(new THREE.Vector3(x0, NIVEL - .5, -340), new THREE.Vector3(x0 + 720, NIVEL + .5, 260));
  cam.layers.set(1);
  A.reflete = camera => {
    uni.uRefOn.value = 0; if (!A.ativo) return; cp.setFromMatrixPosition(camera.matrixWorld); if (cp.y < NIVEL + .3) return;
    fr.setFromProjectionMatrix(mp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); if (!fr.intersectsBox(caixa)) return;
    const s = R.getDrawingBufferSize(new THREE.Vector2()), w = Math.max(64, s.x * J.q.reflexo | 0), h = Math.max(36, s.y * J.q.reflexo | 0); if (alvo.width !== w || alvo.height !== h) alvo.setSize(w, h);
    v.subVectors(pos, cp).reflect(nor).negate().add(pos); rot.extractRotation(camera.matrixWorld); alvoP.set(0, 0, -1).applyMatrix4(rot).add(cp); alvoP.subVectors(pos, alvoP).reflect(nor).negate().add(pos);
    cam.position.copy(v); cam.up.set(0, 1, 0).applyMatrix4(rot).reflect(nor); cam.lookAt(alvoP); cam.near = camera.near; cam.far = camera.far; cam.updateMatrixWorld(); cam.projectionMatrix.copy(camera.projectionMatrix);
    texM.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    plano.setFromNormalAndCoplanarPoint(nor, pos).applyMatrix4(cam.matrixWorldInverse); clip.set(plano.normal.x, plano.normal.y, plano.normal.z, plano.constant); const P = cam.projectionMatrix.elements;
    q.set((Math.sign(clip.x) + P[8]) / P[0], (Math.sign(clip.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); clip.multiplyScalar(2 / clip.dot(q)); P[2] = clip.x; P[6] = clip.y; P[10] = clip.z + 1 - .003; P[14] = clip.w;
    const au = R.shadowMap.needsUpdate, rt = R.getRenderTarget(); R.shadowMap.needsUpdate = false; R.setRenderTarget(alvo); R.clear(); R.render(cena, cam); R.setRenderTarget(rt); R.shadowMap.needsUpdate = au; uni.uRefOn.value = 1;
  };
  // o espelho desenha a camada 1: tudo, menos a própria água e o miúdo (grama, soldados, entulho)
  A.espelha = o => o.traverse(x => { if (!x.userData.semReflexo) x.layers.enable(1); }); m.userData.semReflexo = 1; A.prepara = () => A.espelha(cena);
};
