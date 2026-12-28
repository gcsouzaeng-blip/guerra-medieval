// Pipeline de imagem: oclusão ambiente, névoa volumétrica, partículas suaves, profundidade de campo, motion blur, bloom e filme.
'use strict';
J.criaPos = function (R, cena, camera) {
  const H = THREE.HalfFloatType, q = J.q, P = J.pos = { ex: 1, foco: 30, faixa: 25, dofForca: 1, mbForca: 1, dano: 0, cinza: 0, raios: .062 };
  const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: H, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o });
  const tri = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))); tri.frustumCulled = false; const S = new THREE.Scene(), C = new THREE.Camera(); S.add(tri);
  const cam = { uPI: { value: new THREE.Matrix4() }, uVPI: { value: new THREE.Matrix4() }, uVPA: { value: new THREE.Matrix4() }, uNF: { value: new THREE.Vector2(.1, 2500) }, uRes: { value: new THREE.Vector2() }, uTan: { value: new THREE.Vector2() } };
  const COM = /* glsl */`precision highp float;in vec2 vU;out vec4 o;uniform sampler2D tD;uniform vec2 uNF,uRes,uTan;uniform mat4 uVPI,uVPA;uniform float uT;
    float lin(float d){return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}float prof(vec2 u){return lin(texture(tD,u).r);}
    vec3 mundo(vec2 u,float d){vec4 p=uVPI*vec4(u*2.-1.,d*2.-1.,1.);return p.xyz/p.w;}float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}\n`;
  const pass = (fs, uni = {}, o = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'out vec2 vU;void main(){vU=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: COM + fs, uniforms: { ...cam, tD: { value: null }, uT: U.uT, ...uni }, depthTest: false, depthWrite: false, blending: THREE.NoBlending, ...o });
  const vai = (m, alvo) => { tri.material = m; R.setRenderTarget(alvo); R.render(S, C); }, v = x => ({ value: x });

  // GTAO reduzido: horizonte em 2 direções, 5 passos por lado
  const mAO = pass(/* glsl */`
    vec3 ve(vec2 u){float z=prof(u);return vec3((u*2.-1.)*uTan*z,-z);}
    void main(){float d0=texture(tD,vU).r;if(d0>=.99999){o=vec4(1.);return;}vec3 p=ve(vU);if(-p.z>260.){o=vec4(1.);return;}vec2 px=1./uRes;
      vec3 r=ve(vU+vec2(px.x,0.))-p,l=p-ve(vU-vec2(px.x,0.)),t=ve(vU+vec2(0.,px.y))-p,b=p-ve(vU-vec2(0.,px.y));vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));vec3 V=normalize(-p);
      float raio=mix(1.5,5.,smoothstep(15.,120.,-p.z));float rp=clamp(raio/(-p.z)/uTan.y*.5,px.y*4.,.16);float j=ign(gl_FragCoord.xy),ac=0.;
      for(int k=0;k<2;k++){float a=(float(k)+j)*1.5707963;vec2 dir=vec2(cos(a)*uTan.y/uTan.x,sin(a));for(int s=-1;s<=1;s+=2){float hz=0.;for(int i=1;i<=5;i++){float f=(float(i)-.5+.5*fract(j*7.))/5.;vec2 u=vU+dir*float(s)*rp*f*f;vec3 q=ve(u)-p;float L=length(q);float c=dot(q/L,n)-.06;hz=max(hz,c*clamp(1.-L/raio,0.,1.)*1.0);}ac+=hz;}}
      o=vec4(clamp(1.-ac*.46,0.,1.));o.a=1.;}`);
  const mBor = pass(`uniform sampler2D tA;uniform vec2 uDir;void main(){float z=prof(vU),s=0.,w=0.;for(int i=-3;i<=3;i++){vec2 u=vU+uDir*float(i)/uRes;float k=exp(-float(i*i)*.12)*exp(-abs(prof(u)-z)*3./(1.+z*.05));s+=texture(tA,u).r*k;w+=k;}o=vec4(s/w);}`, { tA: v(null), uDir: v(new THREE.Vector2()) });

  // névoa volumétrica: marcha pelos raios com sombra do sol, ruído 3D e luzes de fogo
  P.luzesFogo = Array.from({ length: 6 }, () => new THREE.Vector4()); P.coresFogo = Array.from({ length: 6 }, () => new THREE.Vector3());
  const uNev = { uSolDir: U.uSolDir, uSolCor: U.uSolCor, uNevoaCor: U.uNevoaCor, uNevoaDen: U.uNevoaDen, uRuido3: U.uRuido3, uVento: U.uVento, tS: v(null), uSM: v(new THREE.Matrix4()), uCamP: U.uCam, uLF: v(P.luzesFogo), uCF: v(P.coresFogo), uAsa: U.uAsa, uAltura: U.uAltura };
  const mVol = pass(/* glsl */`
    #include <packing>
    uniform vec3 uSolDir,uSolCor,uNevoaCor,uVento,uCamP;uniform float uNevoaDen;uniform mediump sampler3D uRuido3;uniform sampler2D tS;uniform mat4 uSM;uniform vec4 uLF[6];uniform vec3 uCF[6];uniform vec4 uAsa;uniform highp sampler2D uAltura;
    float H(vec2 p){ivec2 i=ivec2(clamp((p/${MUNDO}.+.5)*${NG}.,vec2(0.),vec2(${NG - 1}.)));return texelFetch(uAltura,i,0).r;}
    float dens(vec3 p,float ruido){float y=p.y-3.;float h=exp(-max(y,0.)/9.);float alto=exp(-max(y,0.)/60.)*.10;
      float banco=smoothstep(170.,40.,length((p.xz-vec2(0.,10.))*vec2(.75,1.)))*.95+smoothstep(60.,10.,abs(p.z+92.))*.7;float d=(h*(.42+banco)*smoothstep(.30,.78,ruido)*2.1+alto*(.6+.8*ruido));
      vec3 a=p-uAsa.xyz;d*=mix(1.,smoothstep(3.,16.,length(a*vec3(1.,.6,1.))),clamp(uAsa.w*1.3,0.,.9));return d*.0165*uNevoaDen;}
    void main(){float dz=texture(tD,vU).r;vec3 fim=mundo(vU,dz);vec3 r=fim-uCamP;float L=length(r);r/=L;float ceu=step(.99999,dz);float M=min(L,240.);if(ceu>.5)M=240.;
      if(r.y>.0){float sobe=(95.-uCamP.y)/max(r.y,.001);if(uCamP.y<95.)M=min(M,sobe);}
      const int N=PASSOS;float j=ign(gl_FragCoord.xy+3.);vec3 soma=vec3(0.);float tr=1.;float ant=0.;float mu=dot(r,uSolDir);float g=.62;float hg=(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5)*.0796;float fase=min(hg,.36)*.26+.020;
      for(int i=0;i<N;i++){float f=(float(i)+j)/float(N);float t=M*f*f*.85+M*f*.15;float dt=t-ant;ant=t;vec3 p=uCamP+r*t;
        float ru=texture(uRuido3,p*vec3(.0105,.019,.0105)+vec3(uVento.x,0.,uVento.y)*-uT*.011).r*.68+texture(uRuido3,p*vec3(.034,.05,.034)-vec3(uVento.x,.2,uVento.y)*uT*.03).r*.32;
        float d=dens(p,ru);if(d<1e-5)continue;vec4 sc=uSM*vec4(p,1.);float so=1.;if(all(greaterThan(sc.xyz,vec3(.002)))&&all(lessThan(sc.xyz,vec3(.998))))so=step(sc.z-.0015,unpackRGBAToDepth(texture(tS,sc.xy)));
        vec3 li=uNevoaCor*mix(vec3(.78,.90,1.06),vec3(1.12,1.02,.88),smoothstep(-.25,.95,mu))*(.36+.3*ru)+uSolCor*so*fase;
        for(int k=0;k<6;k++){vec3 q=uLF[k].xyz-p;float d2=dot(q,q);li+=uCF[k]*uLF[k].w/(5.+d2)*.075;}
        float e=exp(-d*dt);soma+=tr*(1.-e)*li;tr*=e;}
      // perspectiva aérea ao longe
      float re=max(0.,(ceu>.5?0.:L)-110.);float altM=max(0.,fim.y-20.);float a=(1.-exp(-re*.00120*(.65+.35*uNevoaDen)*exp(-altM*.0024)));vec3 aer=uNevoaCor*mix(vec3(.66,.80,1.0),vec3(1.24,1.06,.84),smoothstep(-.25,.95,mu))+uSolCor*pow(max(mu,0.),9.)*.03;soma+=tr*a*aer;tr*=1.-a;
      o=vec4(soma,tr);}`.replace('PASSOS', q.vol), uNev);
  mVol.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <packing>', THREE.ShaderChunk.packing); };
  const mVolB = pass(`uniform sampler2D tA;void main(){float z=prof(vU);vec4 s=vec4(0.);float w=0.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 u=vU+vec2(x,y)/uRes;float k=exp(-float(x*x+y*y)*.22)*exp(-abs(prof(u)-z)*1.6/(1.+z*.12));s+=texture(tA,u)*k;w+=k;}o=s/w;}`, { tA: v(null) });
  const mComp = pass(`uniform sampler2D tC,tAO,tV;uniform vec2 uMeia;void main(){vec4 c=texture(tC,vU);float z=prof(vU);
    // ampliação sensível à profundidade
    vec4 vv=vec4(0.);float ao=0.,w=0.;vec2 p=vU*uMeia-.5,b=floor(p),f=p-b;for(int i=0;i<4;i++){vec2 of=vec2(i&1,i>>1);vec2 u=(b+of+.5)/uMeia;float k=(of.x>0.?f.x:1.-f.x)*(of.y>0.?f.y:1.-f.y)*(1./(.02+abs(prof(u)-z)/(1.+z*.1)))+1e-5;vv+=texture(tV,u)*k;ao+=texture(tAO,u).r*k;w+=k;}vv/=w;ao/=w;
    float L=dot(c.rgb,vec3(.3,.6,.1));ao=mix(ao,1.,smoothstep(1.5,6.,L));o=vec4(min(c.rgb,vec3(60.))*ao*vv.a+vv.rgb,1.);}`, { tC: v(null), tAO: v(null), tV: v(null), uMeia: v(new THREE.Vector2()) });
  // profundidade de campo
  const uF = { uFoco: v(30), uFaixa: v(20), uFo: v(1), uPe: v(.8) }, COC = `uniform float uFoco,uFaixa,uFo,uPe;float coc(float z){float lo=clamp((z-uFoco-uFaixa)/(uFaixa*3.5+uFoco*1.4),0.,1.);float pe=clamp((uFoco*.42-z)/(uFoco*.42+.01),0.,1.)*uPe;return max(lo,pe)*uFo;}`;
  const mDof = pass(COC + `uniform sampler2D tC;void main(){float z=prof(vU),c0=coc(z);vec3 s=texture(tC,vU).rgb;float w=1.;float a=uRes.x/uRes.y;float j=ign(gl_FragCoord.xy)*6.283;for(int i=0;i<26;i++){float r=sqrt((float(i)+.5)/26.),t=float(i)*2.399963+j;float R=r*.0115;vec2 u=vU+vec2(cos(t),sin(t)*a)*R;float zz=prof(u),c=coc(zz);float k=smoothstep(r-.12,r+.06,zz<z?c:min(c,max(c0,.0)));vec3 q=min(texture(tC,u).rgb,vec3(12.));s+=q*k;w+=k;}o=vec4(s/w,c0);}`, { tC: v(null), ...uF });
  const mDofC = pass(COC + `uniform sampler2D tC,tB;void main(){vec4 c=texture(tC,vU),b=texture(tB,vU);float k=smoothstep(.04,.30,max(coc(prof(vU)),0.));o=vec4(mix(c.rgb,b.rgb,k),1.);}`, { tC: v(null), tB: v(null), ...uF });
  // motion blur: câmera por reprojeção, dragão por mapa de velocidade
  const mMB = pass(`uniform sampler2D tC,tVe;uniform float uMb;void main(){vec4 ve=vec4(0.);for(int i=0;i<9;i++){vec4 q=texture(tVe,vU+vec2(i%3-1,i/3-1)*vec2(.006,.009));if(q.a>.5&&(ve.a<.5||dot(q.xy,q.xy)>dot(ve.xy,ve.xy)))ve=q;}vec2 vel;float d=texture(tD,vU).r;vec4 pp=uVPA*vec4(mundo(vU,d),1.);vec2 vc=(vU-(pp.xy/pp.w*.5+.5));vel=ve.a>.5?ve.xy:vc*.55;vel*=uMb;float l=length(vel);if(l>.045)vel*=.045/l;if(l<.0008){o=texture(tC,vU);return;}
    float j=ign(gl_FragCoord.xy)-.5;vec3 s=vec3(0.);for(int i=0;i<9;i++){float f=(float(i)+j)/8.-.5;s+=min(texture(tC,vU+vel*f).rgb,vec3(30.));}o=vec4(s/9.,1.);}`, { tC: v(null), tVe: v(null), uMb: v(1) });
  // bloom em pirâmide
  const mBD = pass(`uniform sampler2D tC;uniform vec2 uPx;uniform float uLim;void main(){vec3 s=vec3(0.);float w=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 c=texture(tC,vU+vec2(x,y)*uPx*1.25).rgb;c=min(c,vec3(40.));float k=(2.-abs(float(x)))*(2.-abs(float(y)));if(uLim>0.){float l=max(c.r,max(c.g,c.b));c*=max(0.,l-uLim)/max(l,1e-4);k/=1.+l*.12;}s+=c*k;w+=k;}o=vec4(s/w,1.);}`, { tC: v(null), uPx: v(new THREE.Vector2()), uLim: v(0) });
  const mBU = pass(`uniform sampler2D tC;uniform vec2 uPx;void main(){vec3 s=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)s+=texture(tC,vU+vec2(x,y)*uPx).rgb*(2.-abs(float(x)))*(2.-abs(float(y)));o=vec4(s/16.,1.);}`, { tC: v(null), uPx: v(new THREE.Vector2()) }, { blending: THREE.AdditiveBlending, transparent: true });
  const mFim = pass(/* glsl */`uniform sampler2D tC,tB;uniform float uEx,uDano,uCinza,uChuva;
    vec3 aces(vec3 c){c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c;vec3 a=c*(c+.0245786)-.000090537,b=c*(.983729*c+.4329510)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
    void main(){vec2 q=vU-.5;float r2=dot(q,q);vec2 ab=q*r2*.0045;vec3 c=vec3(texture(tC,vU+ab).r,texture(tC,vU).g,texture(tC,vU-ab).b);c+=texture(tB,vU).rgb*.07;c*=uEx;c*=1.-r2*.78;c=aces(c*1.12);
      // revelação: dessatura tudo menos os vermelhos quentes e o azul dos aliados, contraste alto, sombra fria
      float l=dot(c,vec3(.27,.62,.11));float quente=smoothstep(.02,.32,c.r-max(c.g,c.b)*1.02);float azul=smoothstep(.015,.16,c.b-max(c.r*2.2,c.g*1.45));float sat=mix(.78,1.04,max(quente,azul));sat=mix(sat,.12,uCinza);c=mix(vec3(l),c,sat);c=pow(c,vec3(1./2.2));vec3 s=c*c*(3.-2.*c);c=mix(c,s,.64);c*=mix(vec3(.90,.99,1.09),vec3(1.035,1.,.955),smoothstep(.08,.62,l));
      c=mix(c,vec3(.30,.02,.012)*(.4+c),uDano*smoothstep(.10,.62,r2*1.5)*.9);float gr=fract(sin(dot(gl_FragCoord.xy+fract(uT)*91.,vec2(12.9898,78.233)))*43758.5453);c+=(gr-.5)*.030*(1.-l*.6);o=vec4(c,1.);}`, { tC: v(null), tB: v(null), uEx: v(1), uDano: v(0), uCinza: v(0), uChuva: U.uChuva });

  // raios crepusculares: de cada ponto da tela marcha até o sol e soma o céu que não está tapado por montanha, vela ou asa
  const mRaio = pass(/* glsl */`uniform vec2 uSolT;uniform float uAsp;
    void main(){vec2 d=uSolT-vU;float L=length(d*vec2(uAsp,1.));vec2 st=d/20.*min(1.,.85/max(L,1e-3));float j=ign(gl_FragCoord.xy),s=0.;
      for(int i=0;i<20;i++){vec2 u=vU+st*(float(i)+j);float ceu=step(.99995,texture(tD,u).r)*step(0.,min(u.x,u.y))*step(max(u.x,u.y),1.);vec2 r=(uSolT-u)*vec2(uAsp,1.);s+=ceu*exp(-dot(r,r)*7.)*(1.-float(i)*.025);}
      o=vec4(s/20.);}`, { uSolT: v(new THREE.Vector2()), uAsp: v(1) });
  const mRaioC = pass(`uniform sampler2D tR;uniform vec3 uCor;void main(){vec2 px=1./uRes;float s=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)s+=texture(tR,vU+vec2(x,y)*px*1.5).r*(2.-abs(float(x)))*(2.-abs(float(y)));s/=16.;o=vec4(uCor*s*s*(3.-2.*s),1.);}`, { tR: v(null), uCor: v(new THREE.Color()) }, { blending: THREE.AdditiveBlending, transparent: true });
  const solT = new THREE.Vector4(), frenteC = new THREE.Vector3();
  let W = 0, HH = 0, A = {};
  P.tamanho = (w, h) => {
    if (w === W && h === HH) return; W = w; HH = h; for (const k in A) Array.isArray(A[k]) ? A[k].forEach(x => x.dispose()) : (A[k].depthTexture && A[k].depthTexture.dispose(), A[k].dispose());
    const dt = new THREE.DepthTexture(w, h, THREE.UnsignedIntType), mw = Math.ceil(w / 2), mh = Math.ceil(h / 2);
    A = { cena: rt(w, h, { depthBuffer: true, depthTexture: dt, samples: q.msaa }), a: rt(w, h), b: rt(w, h), ao: rt(mw, mh, { type: THREE.UnsignedByteType, format: THREE.RedFormat }), ao2: rt(mw, mh, { type: THREE.UnsignedByteType, format: THREE.RedFormat }), vol: rt(mw, mh), vol2: rt(mw, mh), raio: rt(mw, mh, { type: THREE.UnsignedByteType, format: THREE.RedFormat }), dof: rt(mw, mh), vel: rt(w / 3, h / 3, { depthBuffer: true, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), bl: [] };
    for (let i = 0, x = mw, y = mh; i < 6 && y > 6; i++, x = Math.ceil(x / 2), y = Math.ceil(y / 2)) A.bl.push(rt(x, y)); P.alvos = A;
  };
  const vpA = new THREE.Matrix4(), vp = new THREE.Matrix4(), branca = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); branca.needsUpdate = true; let primeira = true;
  P.render = (cenaP, cenaV, fVel) => {
    const ro = (m, d) => { m.uniforms.tD.value = d; }, D = A.cena.depthTexture; camera.updateMatrixWorld(); vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); if (primeira) { vpA.copy(vp); primeira = false; }
    cam.uVPA.value.copy(vpA); cam.uVPI.value.copy(vp).invert(); cam.uNF.value.set(camera.near, camera.far); cam.uTan.value.set(Math.tan(camera.fov * Math.PI / 360) * camera.aspect, Math.tan(camera.fov * Math.PI / 360)); P.vpA = vpA;
    R.setRenderTarget(A.cena); R.clear(); R.render(cena, camera);
    const meia = [A.ao.width, A.ao.height]; for (const m of [mAO, mBor, mVol, mVolB, mComp, mDof, mDofC, mMB, mRaio]) ro(m, D);
    cam.uRes.value.set(...meia);
    if (q.ao) { vai(mAO, A.ao); mBor.uniforms.tA.value = A.ao.texture; mBor.uniforms.uDir.value.set(1, 0); vai(mBor, A.ao2); mBor.uniforms.tA.value = A.ao2.texture; mBor.uniforms.uDir.value.set(0, 1); vai(mBor, A.ao); }
    const sh = J.ceu.sol.shadow; uNev.tS.value = sh.map ? sh.map.texture : branca; uNev.uSM.value.copy(sh.matrix); vai(mVol, A.vol); mVolB.uniforms.tA.value = A.vol.texture; vai(mVolB, A.vol2);
    mComp.uniforms.tC.value = A.cena.texture; mComp.uniforms.tAO.value = q.ao ? A.ao.texture : branca; mComp.uniforms.tV.value = A.vol2.texture; mComp.uniforms.uMeia.value.set(...meia); vai(mComp, A.a);
    if (q.raios) { const sd = U.uSolDir.value; camera.getWorldDirection(frenteC); const fr = frenteC.dot(sd), forca = suave(.12, .55, fr) * (1 - .85 * J.ceu.nuv * J.ceu.chuva) * (1 - .6 * U.uNoite.value) * suave(-.02, .06, sd.y);
      if (forca > .01) { solT.set(camera.position.x + sd.x * 900, camera.position.y + sd.y * 900, camera.position.z + sd.z * 900, 1).applyMatrix4(vp); mRaio.uniforms.uSolT.value.set(solT.x / solT.w * .5 + .5, solT.y / solT.w * .5 + .5); mRaio.uniforms.uAsp.value = W / HH; cam.uRes.value.set(...meia); vai(mRaio, A.raio);
        mRaioC.uniforms.tR.value = A.raio.texture; mRaioC.uniforms.uCor.value.copy(U.uSolCor.value).multiplyScalar(P.raios * forca); const ac = R.autoClear; R.autoClear = false; vai(mRaioC, A.a); R.autoClear = ac; } }
    if (cenaP) { const ac = R.autoClear; R.autoClear = false; P.profundidade.value = D; P.resolucao.value.set(W, HH); R.setRenderTarget(A.a); R.render(cenaP, camera); R.autoClear = ac; }
    let x = A.a, y = A.b; const troca = () => { [x, y] = [y, x]; };
    if (q.dof && P.dofForca > .02) { uF.uFoco.value = P.foco; uF.uFaixa.value = P.faixa; uF.uFo.value = P.dofForca; uF.uPe.value = P.dofPerto; cam.uRes.value.set(...meia); mDof.uniforms.tC.value = x.texture; vai(mDof, A.dof); mDofC.uniforms.tC.value = x.texture; mDofC.uniforms.tB.value = A.dof.texture; vai(mDofC, y); troca(); }
    if (q.mb && P.mbForca > .02) { if (fVel) fVel(A.vel, vpA); cam.uRes.value.set(W, HH); mMB.uniforms.tC.value = x.texture; mMB.uniforms.tVe.value = A.vel.texture; mMB.uniforms.uMb.value = P.mbForca; vai(mMB, y); troca(); }
    let f = x; A.bl.forEach((b, i) => { mBD.uniforms.tC.value = f.texture; mBD.uniforms.uPx.value.set(1 / f.width, 1 / f.height); mBD.uniforms.uLim.value = i ? 0 : 1.0 / P.ex; vai(mBD, b); f = b; });
    { const ac = R.autoClear; R.autoClear = false; for (let i = A.bl.length - 1; i > 0; i--) { mBU.uniforms.tC.value = A.bl[i].texture; mBU.uniforms.uPx.value.set(1 / A.bl[i].width, 1 / A.bl[i].height); vai(mBU, A.bl[i - 1]); } R.autoClear = ac; }
    const u = mFim.uniforms; u.tC.value = x.texture; u.tB.value = A.bl[0].texture; u.uEx.value = P.ex; u.uDano.value = P.dano; u.uCinza.value = P.cinza; vai(mFim, null); vpA.copy(vp);
  };
  P.profundidade = v(null); P.resolucao = v(new THREE.Vector2());
};
