// Uniformes globais e o "injetor" que dá sujeira, molhado, queimado e sombras suaves a todos os materiais PBR.
'use strict';
const U = J.uni;
J.iniciaUniformes = function () {
  const v = x => ({ value: x });
  Object.assign(U, {
    uT: v(0), uMolhado: v(0), uChuva: v(0), uNoite: v(0), uVento: v(new THREE.Vector3(1, 0, 1)), uSolDir: v(new THREE.Vector3(0, .3, -1)), uSolCor: v(new THREE.Color(1, 1, 1)), uCeuCor: v(new THREE.Color(.2, .2, .2)), uNevoaCor: v(new THREE.Color(.3, .3, .3)), uNevoaDen: v(.01), uNevoaAlt: v(new THREE.Vector2(0, 14)),
    uAltura: v(null), uAltN: v(null), uSolo: v(null), uMarca: v(null), uDeform: v(null), uRuido: v(null), uRuido3: v(null), uAsa: v(new THREE.Vector4(0, -999, 0, 0)), uCam: v(new THREE.Vector3()), uRelampago: v(0), uFogoG: v(1),
  });
  // PCSS: disco de Vogel com busca de bloqueador; penumbra cresce com a distância ao objeto que faz sombra
  const c = THREE.ShaderChunk.shadowmap_pars_fragment, a = c.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'), b = c.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )', a);
  THREE.ShaderChunk.shadowmap_pars_fragment = c.slice(0, a) + /* glsl */`#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
    vec2 tx=vec2(1.)/shadowMapSize;float ig=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853;
    float bl=0.,nb=0.;for(int i=0;i<6;i++){float r=sqrt((float(i)+.5)/6.)*7.,t=float(i)*2.399963+ig;float d=unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy+vec2(cos(t),sin(t))*r*tx));if(d<shadowCoord.z){bl+=d;nb+=1.;}}
    if(nb>0.){float pen=clamp((shadowCoord.z-bl/nb)*shadowRadius,1.1,9.);shadow=0.;for(int i=0;i<AMOSTRAS_SOMBRA;i++){float r=sqrt((float(i)+.5)/float(AMOSTRAS_SOMBRA))*pen,t=float(i)*2.399963+ig;shadow+=texture2DCompare(shadowMap,shadowCoord.xy+vec2(cos(t),sin(t))*r*tx,shadowCoord.z);}shadow/=float(AMOSTRAS_SOMBRA);}
  `.replace(/AMOSTRAS_SOMBRA/g, J.q.amSombra) + c.slice(b);
};
const LIB_VS = /* glsl */`
#include <common>
varying vec3 vPW;varying vec3 vPR;varying vec3 vNR;uniform float uT,uChuva;uniform vec3 uVento;uniform sampler2D uRuido;
mat3 rX(float a){float c=cos(a),s=sin(a);return mat3(1,0,0,0,c,s,0,-s,c);}mat3 rY(float a){float c=cos(a),s=sin(a);return mat3(c,0,-s,0,1,0,s,0,c);}mat3 rZ(float a){float c=cos(a),s=sin(a);return mat3(c,s,0,-s,c,0,0,0,1);}
vec3 rq(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
`;
const LIB_FS = /* glsl */`
#include <common>
varying vec3 vPW;varying vec3 vPR;varying vec3 vNR;
uniform float uT,uMolhado,uChuva,uNoite,uRelampago,uFogoG;uniform vec3 uVento,uSolDir,uSolCor,uCeuCor,uNevoaCor;uniform sampler2D uRuido;
float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 pesoTri(vec3 n){vec3 w=pow(abs(n),vec3(5.));return w/max(w.x+w.y+w.z,1e-9);}
vec4 tri(sampler2D t,vec3 p,vec3 w){return texture2D(t,p.zy)*w.x+texture2D(t,p.xz)*w.y+texture2D(t,p.xy)*w.z;}
// normal triplanar no espaço de repouso; devolve perturbação do normal
vec3 triN(sampler2D t,vec3 p,vec3 n,vec3 w,float f){vec2 x=(texture2D(t,p.zy).xy*2.-1.)*f,y=(texture2D(t,p.xz).xy*2.-1.)*f,z=(texture2D(t,p.xy).xy*2.-1.)*f;vec3 s=sign(n);return normalize(n+vec3(0.,x.y,x.x)*w.x+vec3(y.x,0.,y.y)*w.y+vec3(z.x,z.y,0.)*w.z);}
vec3 cor2(vec4 c){return c.rgb*c.rgb;}
// chuva: filme de água escurece, alisa e faz a superfície refletir
void molha(inout vec3 a,inout float r,vec3 n,float poro){float e=uMolhado*(.45+.55*clamp(n.y*.5+.65,0.,1.));float m=texture2D(uRuido,vPW.xz*.11+vPW.y*.17).x;e*=smoothstep(.12,.55,m+uMolhado*.5-.15);a*=mix(1.,.5,e*poro);r=mix(r,mix(r*.3+.04,.12,.5),e);}
`;
// opções: vs (deforma 'transformed'/'objectNormal'), fs (define alb, rug, met, nw, emi), etc.
J.material = function (o) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, side: o.side ?? THREE.FrontSide, ...(o.par || {}) }), uni = { ...(o.uni || {}) };
  m.userData.uni = uni; m.onBeforeCompile = s => {
    for (const k in U) s.uniforms[k] = U[k]; for (const k in uni) s.uniforms[k] = uni[k];
    s.vertexShader = s.vertexShader.replace('#include <common>', LIB_VS + (o.vsPars || ''))
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\nvPR=position;vNR=normal;${o.vsNormal || ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${o.vs || ''}`)
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvPW=(modelMatrix*q).xyz;}${o.vsFim || ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', LIB_FS + (o.fsPars || ''))
      .replace('#include <map_fragment>', '').replace('#include <roughnessmap_fragment>', '').replace('#include <metalnessmap_fragment>', '')
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        vec3 nw=inverseTransformDirection(normal,viewMatrix);vec3 Vw=normalize(cameraPosition-vPW);vec3 alb=vec3(.5);float rug=.8,met=0.,oc=1.,oe=1.;vec3 emi=vec3(0.);
        {${o.fs}}
        diffuseColor.rgb=alb;float metalnessFactor=met;normal=normalize((viewMatrix*vec4(nw,0.)).xyz);
        // relevo menor que um pixel vira rugosidade: sem isso o molhado cintila
        vec3 dNx=dFdx(normal),dNy=dFdy(normal);float rq2=clamp(rug,.045,1.);rq2*=rq2;float roughnessFactor=sqrt(sqrt(clamp(rq2*rq2+min(.55*(dot(dNx,dNx)+dot(dNy,dNy)),.30),0.,1.)));`)
      .replace('#include <normal_fragment_maps>', '').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance=emi;')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=oc;reflectedLight.indirectSpecular*=oc*oe;reflectedLight.directDiffuse*=mix(1.,oc,.45);reflectedLight.directSpecular*=mix(1.,oc,.5);' + (o.preen ? `{float fl=max(0.,dot(nw,Vw));vec3 lp=mix(uNevoaCor,uCeuCor,.35)*${o.preen.toFixed(2)}*(.35+.65*fl)*oc;reflectedLight.indirectDiffuse+=alb*(1.-met)*lp;reflectedLight.indirectSpecular+=alb*met*lp*.8;}` : '') + (o.rim ? `{float rm=pow(1.-max(dot(nw,Vw),0.),3.2),contra=.25+.75*pow(max(dot(-Vw,uSolDir),0.),2.);vec3 lr=(uSolCor*.2*contra+uCeuCor*.55)*${o.rim.toFixed(2)}*rm*oc;reflectedLight.indirectSpecular+=lr*(alb*.7+vec3(.05));}` : '') + (o.fsLuz || ''));
  };
  m.customProgramCacheKey = () => o.nome; m.name = o.nome; return m;
};
// material de profundidade com a mesma deformação de vértices (sombras corretas)
J.materialSombra = function (o) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: o.side ?? THREE.FrontSide });
  m.onBeforeCompile = s => {
    for (const k in U) s.uniforms[k] = U[k]; for (const k in o.uni || {}) s.uniforms[k] = o.uni[k];
    s.vertexShader = s.vertexShader.replace('#include <common>', LIB_VS + 'vec3 objectNormal=vec3(0,1,0);' + (o.vsPars || '')).replace('#include <begin_vertex>', `#include <begin_vertex>\nobjectNormal=normal;vPR=position;vNR=normal;${o.vsNormal || ''}${o.vs || ''}`).replace('#include <clipping_planes_vertex>', `#include <clipping_planes_vertex>\nvPW=(modelMatrix*vec4(transformed,1.)).xyz;${o.vsFim || ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', LIB_FS + (o.fsPars || '')).replace('#include <map_fragment>', o.fsRecorte || '');
  };
  m.customProgramCacheKey = () => o.nome + '_s'; return m;
};
J.usa = (malha, o) => { malha.material = J.material(o); if (o.vs || o.fsRecorte) malha.customDepthMaterial = J.materialSombra(o); malha.castShadow = o.sombra !== false; malha.receiveShadow = true; return malha; };
