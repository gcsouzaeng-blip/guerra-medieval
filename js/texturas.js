// Texturas procedurais geradas na GPU ao carregar: cor + altura, e normal + rugosidade + oclusão.
'use strict';
const RUIDO_GLSL = /* glsl */`
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float gn(vec2 p,float per){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
 #define GG(o) dot(normalize(h2(mod(i+o,per))*2.-1.+1e-4),f-o)
 return mix(mix(GG(vec2(0,0)),GG(vec2(1,0)),u.x),mix(GG(vec2(0,1)),GG(vec2(1,1)),u.x),u.y)*1.41;}
float fb(vec2 p,float per,int o){float s=0.,a=.5;for(int i=0;i<o;i++){s+=a*gn(p,per);p=p*2.+vec2(17.,31.);per*=2.;a*=.5;}return s;}
float cr(vec2 p,float per,int o){float s=0.,a=.5;for(int i=0;i<o;i++){float n=1.-abs(gn(p,per));s+=a*n*n;p=p*2.+vec2(5.,9.);per*=2.;a*=.5;}return s;}
vec4 vo(vec2 p,float per,float jit){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;vec2 id=vec2(0);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(x,y),c=mod(i+o,per);vec2 r=o+mix(vec2(.5),h2(c),jit)-f;float d=dot(r,r);if(d<a){b=a;a=d;id=c;}else if(d<b)b=d;}return vec4(sqrt(a),sqrt(b),id);}
float sm(float a,float b,float x){return smoothstep(a,b,x);}
`;
const SUPERFICIES = {
  escama: { n: 1024, f: 7, c: /* glsl */`
    // fileiras sobrepostas de escamas com quilha, tamanhos variados
    float H=-1.;vec2 best=vec2(0);vec2 loc=vec2(0);
    for(int pass=0;pass<1;pass++){vec2 g=u*vec2(14.,18.);g+=.16*vec2(gn(u*7.,7.),gn(u*7.+3.,7.));
     for(int j=2;j>=-1;j--){float fy=floor(g.y)+float(j);for(int i=-1;i<=1;i++){float off=mod(fy,2.)*.5;vec2 c=vec2(floor(g.x-off)+float(i)+off+.5,fy);vec2 id=vec2(mod(c.x,14.),mod(c.y,18.));
      vec2 r=h2(id*3.1+7.);vec2 d=(g-c-vec2((r.x-.5)*.14,.35+(r.y-.5)*.1));d.x/=.62+r.x*.08;d.y/=1.05;float e=length(vec2(d.x,d.y*(d.y<0.?1.25:.82)));
      float h=.42*sqrt(max(0.,1.-e*e))+(.35+.55*(-d.y))*.42*step(e,1.)+.1*exp(-abs(d.x)*9.)*(1.-e);if(e<1.&&h>H){H=h;best=id;loc=d;}}}}
    float rr=h1(best+11.);h=max(H,0.)+.045*fb(u*40.,40.,4)+.03*cr(u*24.,24.,3)*(.4+rr);
    float borda=sm(.55,.98,length(loc));col=mix(vec3(.30,.030,.018),vec3(.17,.014,.012),rr);col=mix(col,vec3(.40,.085,.045),sm(.2,.9,1.-length(loc))*.35*rr);col=mix(col,vec3(.05,.012,.01),borda*.8);
    col*=.8+.5*fb(u*9.,9.,4);r=mix(.36,.62,borda)+.16*fb(u*30.,30.,3);` },
  alvenaria: { n: 1024, f: 9, c: /* glsl */`
    // pedras irregulares em fiadas, argamassa funda, musgo e escorridos
    float L=8.;vec2 g=u*vec2(5.,L);g+=.05*vec2(gn(u*10.,10.),gn(u*10.+5.,10.));float fy=floor(g.y),fl=mod(fy,L);float wob=h1(vec2(fl,3.))*.9;g.x+=wob+step(1.,mod(fl,2.))*.5;
    float ix=floor(g.x);float jl=(h1(vec2(mod(ix,5.),fl))-.5)*.42,jr=(h1(vec2(mod(ix+1.,5.),fl))-.5)*.42;float x=g.x-ix;float id=ix;if(x<jl){id=ix-1.;}else if(x>1.+jr){id=ix+1.;}
    float a0=id+(h1(vec2(mod(id,5.),fl))-.5)*.42,a1=id+1.+(h1(vec2(mod(id+1.,5.),fl))-.5)*.42;vec2 q=vec2((g.x-a0)/(a1-a0),fract(g.y));vec2 s=vec2(mod(id,5.),fl);
    vec2 e=min(q,1.-q)*vec2((a1-a0)*1.6,1.);float dd=min(e.x,e.y)+.02*fb(u*30.,30.,3);float m=sm(.02,.085,dd);float bev=sm(.02,.24,dd);
    float rr=h1(s+3.),gr=fb(u*22.,22.,5),pit=cr(u*34.,34.,3);h=m*(.42+.28*bev+.16*rr+.12*gr-.07*pit)+(1.-m)*(.12+.05*fb(u*60.,60.,3));
    vec3 A=mix(vec3(.23,.215,.19),vec3(.15,.145,.14),rr);A=mix(A,vec3(.27,.235,.185),step(.8,h1(s+9.)));A*=.82+.65*gr;col=mix(vec3(.12,.11,.098)*(.8+.5*gr),A,m);
    float mu=sm(.05,.4,fb(u*5.,5.,5)+.1-.2*m);col=mix(col,vec3(.065,.075,.035),mu*.45);col*=1.-.45*sm(.1,.5,fb(vec2(u.x*26.,u.y*3.),26.,4)+.04)*.8;r=.86-.12*gr+.08*(1.-m);` },
  entulho: { n: 512, f: 8, c: /* glsl */`
    vec4 v=vo(u*7.,7.,.95),w=vo(u*17.+3.,17.,.95);float a=sm(.0,.3,v.y-v.x),b=sm(0.,.28,w.y-w.x);h=.55*a*(.5+.5*h1(v.zw))+.28*b*(.4+.6*h1(w.zw+4.))+.2*fb(u*20.,20.,4);
    col=mix(vec3(.12,.108,.09),mix(vec3(.24,.22,.19),vec3(.17,.16,.15),h1(v.zw+2.)),a)*(.75+.7*fb(u*14.,14.,4)+.2*b);r=.93;` },
  lama: { n: 1024, f: 6, c: /* glsl */`
    float a=fb(u*6.,6.,6),b=cr(u*9.+a*.6,9.,4);vec4 v=vo(u*34.,34.,.9);float pe=sm(.34,.12,v.x)*step(.72,h1(v.zw));vec4 t=vo(u*13.,13.,1.);float to=sm(0.,.4,t.y-t.x);
    h=.42+.3*a+.18*b+.14*to*(.4+.6*h1(t.zw))+.12*pe;col=mix(vec3(.060,.045,.031),vec3(.135,.103,.072),sm(-.35,.5,a+.25*to-.1));col=mix(col,vec3(.19,.175,.155)*(.6+.6*h1(v.zw+2.)),pe);
    float pal=sm(.93,1.,1.-abs(gn(u*vec2(60.,23.)+3.*gn(u*5.,5.),1e3*0.+60.)))*sm(.0,.4,fb(u*8.+4.,8.,3));col=mix(col,vec3(.24,.195,.11),pal*.55);r=.72-.22*sm(.3,-.3,a)+.12*b;` },
  relva: { n: 1024, f: 3, c: /* glsl */`
    float a=fb(u*7.,7.,5);float s=0.,tint=0.;for(int k=0;k<5;k++){float an=float(k)*1.256+.3;vec2 d=vec2(cos(an),sin(an));vec2 w=vec2(gn(u*6.+float(k),6.),gn(u*6.+float(k)*3.+7.,6.))*.1;vec2 p=(u+w);float n=1.-abs(gn(p*vec2(50.,50.)*vec2(1.)+float(k)*13.,50.));float st=pow(n,7.)*sm(-.3,.3,gn(p*vec2(18.)+float(k)*5.,18.)+.1*dot(d,d));if(st>s){s=st*(.4+.6*h1(vec2(float(k),3.)));tint=h1(vec2(float(k),floor(n*5.)));}}
    h=.35+.25*a+.4*s;col=mix(vec3(.075,.058,.036),mix(vec3(.21,.175,.095),vec3(.145,.135,.07),tint),sm(.12,.6,s+.25*a));col*=.8+.5*fb(u*20.,20.,3);r=.9;` },
  rocha: { n: 1024, f: 10, c: /* glsl */`
    float w=fb(u*4.,4.,4);float a=cr(u*vec2(4.,4.)+w*.8,4.,6),b=fb(u*16.,16.,5);vec4 v=vo(u*6.+w*.5,6.,1.);float fr=sm(.0,.09,v.y-v.x);h=.62*a+.22*b+.22*fr*(.4+.6*h1(v.zw));
    col=mix(vec3(.085,.082,.08),vec3(.215,.205,.19),sm(.25,.95,a+.4*b));col=mix(col,vec3(.19,.15,.105),sm(.1,.5,fb(u*5.+7.,5.,4))*.55);col=mix(col*.55,col,fr);r=.88;` },
  metal: { n: 512, f: 2.2, c: /* glsl */`
    // cor = cor da ferrugem/aço; altura = máscara de ferrugem
    float a=fb(u*5.,5.,6),b=cr(u*11.,11.,4);float f=sm(-.02,.42,a+.35*(b-.4));float ri=pow(1.-abs(gn(u*vec2(9.,70.),70.)),24.)+pow(1.-abs(gn(u.yx*vec2(8.,55.)+9.,55.)),28.);vec4 am=vo(u*9.,9.,1.);
    h=.5+.16*f*fb(u*40.,40.,3)+.05*sm(.5,.0,am.x)-.1*ri*(1.-f);col=mix(vec3(.36,.355,.345)*(.75+.4*b),mix(vec3(.155,.062,.026),vec3(.07,.032,.02),sm(-.3,.4,fb(u*18.,18.,3))),f);r=mix(.34+.16*a,.86,f);ex=f;` },
  madeira: { n: 512, f: 5, c: /* glsl */`
    float t=floor(u.x*5.);float lx=fract(u.x*5.);float w=fb(vec2(u.x*9.+t*3.,u.y*2.),1e3,4);float v=.5+.5*sin((u.x*5.+w*.55+t*7.)*26.);float gr=fb(vec2(u.x*90.,u.y*4.),1e3,3);float j=sm(0.,.04,min(lx,1.-lx));vec4 k=vo(vec2(u.x*5.,u.y*3.)+t*5.,1e3,1.);float no=sm(.2,.05,k.x);
    h=j*(.5+.14*v+.2*gr)+.05;col=mix(vec3(.075,.052,.034),vec3(.165,.122,.082),.5*v+.5*gr+.2)*(.75+.5*h1(vec2(t,2.)));col=mix(col,vec3(.03,.02,.014),no*.8+.6*(1.-j));r=.84-.1*gr;` },
  membrana: { n: 1024, f: 3, c: /* glsl */`
    // altura = nervura; ex = espessura
    float w=fb(u*5.,5.,4);vec4 a=vo(u*5.+w*.55,5.,.95),b=vo(u*13.+w*.9,13.,.95),c=vo(u*34.,34.,.9);float va=sm(.10,.0,a.y-a.x),vb=sm(.10,.0,b.y-b.x),vc=sm(.16,0.,c.y-c.x);
    float n=max(va,max(vb*.6,vc*.28));h=.4+.45*n+.1*fb(u*30.,30.,3);ex=clamp(.28+.5*n+.35*fb(u*4.+3.,4.,4),0.,1.);col=mix(vec3(.23,.055,.036),vec3(.10,.020,.016),n);col*=.75+.55*fb(u*8.,8.,4)+.1*vc;r=.5+.18*fb(u*20.,20.,3);` },
  gelo: { n: 1024, f: 3, c: /* glsl */`
    float w=fb(u*4.,4.,5);vec4 a=vo(u*4.+w*.45,4.,1.),b=vo(u*10.+w*.7+2.,10.,1.);float fa=sm(.035,.0,a.y-a.x),fb1=sm(.022,.0,b.y-b.x)*.6;float bo=sm(.16,.05,vo(u*30.,30.,1.).x)*sm(.0,.3,fb(u*6.+4.,6.,3));
    h=.6+.06*w-.35*max(fa,fb1);col=mix(vec3(.17,.215,.235),vec3(.36,.41,.43),sm(-.3,.45,w));col=mix(col,vec3(.62,.66,.67),max(fa,fb1)*.7+bo*.5);r=.16+.35*sm(.0,.4,fb(u*7.+9.,7.,5))+.3*fa;` },
  ramo: { n: 512, f: 1, alfa: 1, c: /* glsl */`
    // ramo de pinheiro; ex = recorte
    vec2 p=u-vec2(.5,0.);float A=0.,L=0.;float ea=sm(.012,.004,abs(p.x))*step(p.y,.95);for(int i=0;i<22;i++){float y=.04+float(i)*.041;for(int s=0;s<2;s++){float sg=s==0?-1.:1.;float cp=.44*(1.-y*.92)+.03;vec2 o=vec2(0.,y);vec2 d=normalize(vec2(sg,.62));vec2 q=p-o;float t=dot(q,d);float n=abs(dot(q,vec2(-d.y,d.x)));if(t>0.&&t<cp){float ag=.024*sm(cp,cp*.6,t)+.004;float se=.5+.5*sin(t*330.+sg*n*190.);float m=step(n,ag*(.42+.58*se));if(m>A){A=m;L=.4+.6*se*(t/cp);}}}}
    A=max(A,ea);h=.5*A;ex=A;col=mix(vec3(.028,.036,.022),vec3(.075,.088,.05),L)*(.8+.5*fb(u*12.,12.,3));r=.86;` },
};
J.criaTexturas = function (R) {
  const T = J.tex = {}, tri = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)));
  tri.frustumCulled = false; const S = new THREE.Scene(), C = new THREE.Camera(); S.add(tri);
  const vs = 'out vec2 vU;void main(){vU=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', aniso = Math.min(8, R.capabilities.getMaxAnisotropy());
  const passo = (alvo, frag, uni = {}, extra = {}) => { const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vs, fragmentShader: 'precision highp float;in vec2 vU;' + frag, uniforms: uni, depthTest: false, depthWrite: false, blending: THREE.NoBlending, ...extra }); tri.material = m; R.setRenderTarget(alvo); R.render(S, C); R.setRenderTarget(null); m.dispose(); };
  J.passoCheio = passo;
  const alvo8 = (n, o = {}) => { const t = new THREE.WebGLRenderTarget(n, n, { depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, ...o }); t.texture.anisotropy = aniso; return t; };
  const lista = Object.entries(SUPERFICIES), fila = lista.map(([nome, s]) => () => {
    const n = J.q && J.q.nome === 'baixa' ? s.n / 2 : s.n, meio = new THREE.WebGLRenderTarget(n, n, { count: 2, type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    passo(meio, RUIDO_GLSL + `layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;void main(){vec2 u=vU;vec3 col=vec3(.5);float h=0.,r=.8,ex=0.;${s.c} o0=vec4(max(col,0.),h);o1=vec4(clamp(r,0.,1.),clamp(ex,0.,1.),0.,1.);}`);
    const a = alvo8(n), b = alvo8(n), px = { a: { value: meio.textures[0] }, b: { value: meio.textures[1] }, e: { value: 1 / n }, f: { value: s.f * n / 512 } };
    passo(a, `out vec4 o;uniform sampler2D a,b;void main(){vec4 c=texture(a,vU);o=vec4(sqrt(clamp(c.rgb,0.,1.)),${s.alfa ? 'texture(b,vU).g' : 'clamp(c.a,0.,1.)'});}`, px);
    passo(b, `out vec4 o;uniform sampler2D a,b;uniform float e,f;float H(vec2 d){return texture(a,vU+d*e).a;}void main(){float c=H(vec2(0));vec2 g=vec2(H(vec2(1,0))-H(vec2(-1,0)),H(vec2(0,1))-H(vec2(0,-1)))*f;vec3 n=normalize(vec3(-g,1.));float m=0.;for(int i=0;i<12;i++){float t=float(i)*2.4,r=sqrt(float(i)+.5)*3.2;m+=max(0.,H(vec2(cos(t),sin(t))*r)-c);}vec4 x=texture(b,vU);o=vec4(n.xy*.5+.5,x.r,${['metal', 'membrana'].includes(nome) ? 'x.g' : 'clamp(1.-m*.42,0.,1.)'});}`, px);
    meio.dispose(); T[nome] = a.texture; T[nome + 'N'] = b.texture;
  });
  fila.push(() => { const t = alvo8(256); passo(t, RUIDO_GLSL + 'out vec4 o;void main(){vec2 u=vU;o=vec4(fb(u*8.,8.,5),fb(u*8.+11.,8.,5),gn(u*32.,32.)*.7,h1(floor(u*256.)))*vec4(.9,.9,.7,1.)+vec4(.5,.5,.5,0.);}'); T.ruido = t.texture; });
  fila.push(() => {
    const N = 48, d = new Uint8Array(N ** 3), r = semente(9), G = [6, 12, 24].map(p => { const a = new Float32Array(p ** 3); for (let i = 0; i < a.length; i++) a[i] = r(); return a; });
    const am = (g, p, x, y, z) => { x *= p / N; y *= p / N; z *= p / N; const X = x | 0, Y = y | 0, Z = z | 0, s = t => t * t * (3 - 2 * t), u = s(x - X), v = s(y - Y), w = s(z - Z), q = (a, b, c) => g[(X + a) % p + p * ((Y + b) % p + p * ((Z + c) % p))]; return mistura(mistura(mistura(q(0, 0, 0), q(1, 0, 0), u), mistura(q(0, 1, 0), q(1, 1, 0), u), v), mistura(mistura(q(0, 0, 1), q(1, 0, 1), u), mistura(q(0, 1, 1), q(1, 1, 1), u), v), w); };
    let i = 0; for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) d[i++] = prende((am(G[0], 6, x, y, z) * .56 + am(G[1], 12, x, y, z) * .29 + am(G[2], 24, x, y, z) * .15 - .5) * 1.5 + .5) * 255;
    const t = new THREE.Data3DTexture(d, N, N, N); t.format = THREE.RedFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; T.ruido3 = t;
  });
  return fila;
};
