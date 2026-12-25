import * as THREE from 'three';
import {L,W0,RF,ZO,X0,RIP} from './path.js';
export const U={ // paylaşılan uniform'lar
 uSun:{value:new THREE.Vector3(-.42,.78,-.46).normalize()},uSunCol:{value:new THREE.Color(1,1,1)},uZen:{value:new THREE.Color()},uHor:{value:new THREE.Color()},
 uHazeN:{value:new THREE.Color()},uHazeF:{value:new THREE.Color()},uDeep:{value:new THREE.Color()},uAmbU:{value:new THREE.Color()},uAmbD:{value:new THREE.Color()},uNight:{value:0},uTime:{value:0},
 uNoise:{value:null},uShadow:{value:null},uShMat:{value:new THREE.Matrix4()},uShOn:{value:1},uEye:{value:new THREE.Vector3()},uGround:{value:7000},uHazeK:{value:1/5600},uVis:{value:1},
 uDeck:{value:-4480},uDk:{value:0},uFogW:{value:0},uCloudC:{value:new THREE.Color()},uFl:{value:0},uBst:{value:new THREE.Vector3(-1,0,0)},uBt:{value:0},uBn:{value:new THREE.Vector2(-1,0)},uTl:{value:-1}};
export const COMMON=/*glsl*/`
precision highp float;precision highp sampler2D;
uniform vec3 uCloudC;uniform float uDeck,uDk,uFogW,uFl;uniform vec3 uDeep,uSun,uSunCol,uZen,uHor,uHazeN,uHazeF,uAmbU,uAmbD,uEye;uniform float uNight,uTime,uShOn,uHazeK,uVis;uniform sampler2D uNoise,uShadow;uniform mat4 uShMat;uniform vec3 uBst;uniform float uBt;uniform vec2 uBn;uniform float uTl;
// devin hareketi (path.js: B ile aynı)
float beast(vec3 w){float s=-w.z;if(uBst.x<0.||s<uBst.x||s>uBst.y)return 0.;float k=uBst.z>0.?1.-smoothstep(uBst.y-uBst.z,uBst.y-40.,s):1.;float u=(s+${RIP.v.toFixed(1)}*uBt)/${RIP.L.toFixed(1)};float d=(fract(u)-.5)*${(RIP.L/RIP.W).toFixed(4)};return (s<uBn.x?uBn.y:0.)+k*(2.7*sin(uBt*.4833-s/520.)+1.7*sin(uBt*.2167+s/900.)+.036*sin(uBt*.3696-s/700.)*clamp(w.x-(${X0.toFixed(1)}),-420.,420.)+${RIP.A.toFixed(2)}*exp(-d*d));}
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 haze(vec3 c,vec3 wp){vec3 d=wp-uEye;float l=length(d);float t=exp(-l*uHazeK);float f=smoothstep(400.,5600.,l);vec3 h=mix(uHazeN,uHazeF,f);
 float s=pow(max(dot(d/max(l,1e-3),uSun),0.),6.);h+=uSunCol*s*.035;c=mix(c,c*vec3(.80,.93,1.22),smoothstep(300.,2600.,l)*.8);
 if(uDk>0.){vec4 kn=texture2D(uNoise,wp.xz*.00042+uTime*.0006),k2=texture2D(uNoise,wp.xz*.0021);float bn=kn.r*.65+k2.g*.35;float q=smoothstep(-90.,300.,uDeck-wp.y+(bn-.5)*520.)*uDk;h=mix(h,uCloudC*mix(vec3(.62,.70,.88),vec3(1.16,1.10,1.04),smoothstep(.3,.7,bn)),q);t*=1.-q;}if(uFogW>0.){float q=exp(-l*uFogW);h=mix(uCloudC,h,q);t*=q;}return mix(h,c,t);}
#ifdef FS
float shadowAt(vec3 wp,float bias){vec4 q=uShMat*vec4(wp,1.);vec3 p=q.xyz*.5+.5;if(uShOn<.5||p.x<.01||p.y<.01||p.x>.99||p.y>.99||p.z>1.)return 1.;
 float s=0.;float an=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));for(int i=0;i<9;i++){float r=sqrt((float(i)+.5)/9.)*(2.1/2048.);float q=an+float(i)*2.39996;s+=step(p.z-bias,textureLod(uShadow,p.xy+vec2(cos(q),sin(q))*r,0.).r);}
 vec2 e=smoothstep(vec2(.5),vec2(.42),abs(p.xy-.5));return mix(1.,s/9.,e.x*e.y);}
#endif
vec3 sky(vec3 d){float t=clamp(d.y,0.,1.);return mix(uHor,uZen,pow(t,.55));}
vec3 light(vec3 alb,vec3 n,vec3 v,float rough,float vis,float ao){
 float nl=max(dot(n,uSun),0.);nl=mix(nl,smoothstep(.02,.50,nl)*.88,.55);vec3 amb=mix(uAmbD,uAmbU,n.y*.5+.5)*ao;
 vec3 h=normalize(uSun+v);float nh=max(dot(n,h),0.),nv=max(dot(n,v),0.);float a=rough*rough;float d=a*a/(3.14159*pow(nh*nh*(a*a-1.)+1.,2.)+1e-4);
 float fr=.04+.96*pow(1.-max(dot(h,v),0.),5.);float spec=min(d*fr*.25/(max(nl,nv)*.6+.4),6.);
 vec3 rr=reflect(-v,n);vec3 refl=mix(uAmbD*.6,sky(rr),smoothstep(-.25,.25,rr.y))*(.04+.6*pow(1.-nv,4.))*(1.-rough)*ao;
 return alb*(amb+uSunCol*nl*vis)+uSunCol*spec*nl*vis+refl;}
`;
// kafes gölgesi: köşe başına kısa ışın yürüyüşü
export const LATTICE=/*glsl*/`
#define LYF ${(-2.5*L).toFixed(1)}
float lat(vec3 p){const float L=${L.toFixed(1)},w=${W0.toFixed(1)},r=${RF.toFixed(1)};p.z-=${ZO.toFixed(1)};vec3 q=abs(mod(p+L*.5,L)-L*.5);
 float a=max(q.y,q.z)-w,b=max(q.x,q.z)-w,c=max(q.x,q.y)-w;
 float m=min(a,min(b,c));if(uFl>.5&&p.y<LYF)return b-11.;
 vec2 u=max(vec2(r-a,r-b),0.);float ab=max(r,min(a,b))-length(u);u=max(vec2(r-b,r-c),0.);float bc=max(r,min(b,c))-length(u);u=max(vec2(r-a,r-c),0.);float ac=max(r,min(a,c))-length(u);
 return min(m,min(ab,min(bc,ac)))-11.;}
float latShadow(vec3 p,vec3 s){float t=25.,r=1.;for(int i=0;i<14;i++){float d=lat(p+s*t);r=min(r,.5+7.*d/t);t+=clamp(d,16.,260.);if(r<0.||t>1100.)break;}r=clamp(r,0.,1.);return .17+.83*r*r*(3.-2.*r);}
`;
export function mat(vs,fs,extra={},opt={}){return new THREE.ShaderMaterial({uniforms:{...U,...extra},vertexShader:COMMON+LATTICE+vs,fragmentShader:'#define FS\n'+COMMON+fs,...opt});}
// ortak "katı" malzeme: köşe rengi + pürüzlülük
export function solidMat({tex=0,moving=false,world=true,wind=0,extra={},fur=0,opt={},vfx='',shOnly=false,glow=0,gnd=false}={}){return mat(/*glsl*/`
attribute vec4 aCol;varying vec3 vN,vW,vL;varying vec4 vC;varying float vS;
#ifdef USE_INSTANCING
attribute vec4 aInst;
#endif
void main(){vec3 p=position,n=normal;vec4 inst=vec4(0.);
#ifdef USE_INSTANCING
 mat4 m=modelMatrix*instanceMatrix;inst=aInst;
#else
 mat4 m=modelMatrix;
#endif
 vC=aCol;vL=p;${vfx}
 vec4 w=m*vec4(p,1.);
 ${wind?`{float k=${wind.toFixed(3)}*max(p.y,0.);w.x+=sin(uTime*1.7+w.x*.3+w.z*.23)*k;w.z+=cos(uTime*1.3+w.x*.21)*k*.6;}`:''}
${gnd?' w.y+=beast(w.xyz);':''}
 vW=w.xyz;vN=normalize(mat3(m)*n);vS=${world?'latShadow(w.xyz+vec3(0.,4.,0.),uSun)':'uVis'};gl_Position=projectionMatrix*viewMatrix*w;}`,/*glsl*/`
varying vec3 vN,vW,vL;varying vec4 vC;varying float vS;
void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 v=normalize(${world?'uEye':'cameraPosition'}-vW);vec3 a=vC.rgb*.58;float r=vC.a;float em=step(1.5,r)*(r>2.5?mix(.9,3.4,uNight):mix(.12,1.7,uNight));r=min(r,1.);
 ${tex?`{vec4 t1=texture2D(uNoise,vec2(vW.x+vW.z,vW.y)*vec2(.055,.032)),t2=texture2D(uNoise,vec2(vW.x+vW.z,vW.y*.6)*.21);a*=.80+.26*t1.g+.18*t2.g;a=mix(a,a*vec3(1.12,1.02,.86),smoothstep(.5,.7,t1.r)*.8);}`:''}
 ${fur?`float g=texture2D(uNoise,vL.xz*1.7+vL.y*1.3).b;float g2=texture2D(uNoise,vL.xy*.8+vL.z).g;a*=.72+.5*g*g2+.12;n=normalize(n+(vec3(g,g2,g*g2)-.4)*.45);`:''}
 float vis=vS${world?'*shadowAt(vW+n*.04,.0012)':''};
 vec3 c=light(a,n,v,r,vis,.75+.25*n.y)+vC.rgb*em;${glow?`c+=a*${glow.toFixed(2)};`:''}
 ${world?'c=haze(c,vW);':''}gl_FragColor=vec4(c,${moving?'0.':'1.'});}`,extra,{side:THREE.DoubleSide,...opt});}
export const depthMat=new THREE.ShaderMaterial({vertexShader:`void main(){
#ifdef USE_INSTANCING
 gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
#else
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
#endif
}`,fragmentShader:`void main(){gl_FragColor=vec4(1.);}`,side:THREE.DoubleSide,colorWrite:false});
