import * as THREE from 'three';
import {mat} from './glsl.js';
// gökyüzü + çok aşağıdaki yeryüzü + bulutlar, tek tam ekran geçişte
export function makeSky(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
 const m=new THREE.Mesh(g,mat(/*glsl*/`uniform mat4 uInvVP;varying vec3 vR;void main(){vec4 a=uInvVP*vec4(position.xy,1.,1.);vR=a.xyz/a.w;gl_Position=vec4(position.xy,.9999,1.);}`,/*glsl*/`
varying vec3 vR;uniform float uGround;uniform vec3 uCloud;uniform sampler2D uClTex;uniform vec2 uRes;uniform float uCityG;
float cn(vec2 p){return texture2D(uNoise,p).r*.62+texture2D(uNoise,p*3.7+.3).g*.38;}
void main(){vec3 rd=normalize(vR);vec3 c;
 if(rd.y<-.004){float t=uGround/-rd.y;vec2 p=uEye.xz+rd.xz*t;
  float px=t/900.;
  vec4 a=texture2D(uNoise,p*.0000215),b=texture2D(uNoise,p*.00013),e=texture2D(uNoise,p*.0009);
  // tarlalar: eğik ızgara hücreleri
  vec2 q=p/380.+(vec2(b.r,b.g)-.5)*1.6;float rot=floor(a.g*5.)*.6;q=mat2(cos(rot),-sin(rot),sin(rot),cos(rot))*q;q.x*=1.6;vec2 id=floor(q);float hv=h21(id);vec2 ff=abs(fract(q)-.5);float hedge=smoothstep(.40,.49,max(ff.x,ff.y));
  vec3 f=mix(vec3(.022,.085,.022),vec3(.085,.185,.040),hv);f=mix(f,vec3(.20,.19,.07),step(.90,hv));f=mix(f,vec3(.008,.022,.007),hedge*.7*(1.-smoothstep(9.,30.,px)));
  f=mix(f,vec3(.008,.036,.016),smoothstep(.50,.60,a.r*.55+b.r*.45));
  f=mix(f,vec3(.19,.175,.16)*(.5+e.b),smoothstep(.71,.80,b.g*.7+a.a*.3)*.8);
  if(uCityG>0.){vec2 cq=p/38.;float rr=h21(floor(cq)),r2=h21(floor(p/vec2(210.,170.)));vec3 ct=rr<.34?vec3(.30,.10,.055):rr<.62?vec3(.17,.185,.21):vec3(.40,.35,.27);ct*=.6+.7*h21(floor(cq)+9.);ct=mix(ct,vec3(.06,.12,.04),step(.86,r2)*.7);ct=mix(ct,vec3(.25,.21,.18),smoothstep(2.,8.,px)*.8);f=mix(f,ct,uCityG);}
  float riv=abs(a.g-.5+(b.r-.5)*.10);f=mix(f,vec3(.03,.075,.12),smoothstep(.016,.007,riv)*(1.-uCityG*.6));
  f*=.8+.4*e.g;
  float cs=cn((p+uSun.xz/uSun.y*-1100.+vec2(uTime*6.,0.))/2500.)-.66;f*=1.-.5*clamp(cs*8.,0.,1.);
  c=f*(uAmbU*1.0+uSunCol*uSun.y*.9);
  c+=uNight*vec3(1.,.6,.25)*.5*step(.93,e.b)*smoothstep(.5,.75,b.g);
  float l=t;float tr=exp(-l*mix(.000072,.00019,uCityG));vec3 hz=mix(mix(uDeep*.62,uDeep,smoothstep(6000.,22000.,l)),uHazeF,uCityG);c=mix(hz,c,tr);c=mix(c,uHor,smoothstep(16000.,120000.,l)*.85);
  vec4 k=texture2D(uClTex,gl_FragCoord.xy/uRes);c=c*(1.-k.a)+k.rgb;
 }else{c=mix(uHor,uZen,pow(clamp(rd.y,0.,1.),.5));float s=max(dot(rd,uSun),0.);c+=uSunCol*(pow(s,900.)*6.+pow(s,12.)*.10);
  c+=uNight*step(.9972,h21(floor(rd.xz/(rd.y+.3)*260.)))*vec3(.8,.9,1.)*.7*smoothstep(.0,.4,rd.y);
  vec4 k=texture2D(uClTex,gl_FragCoord.xy/uRes);c=c*(1.-k.a)+k.rgb;}
 c=mix(uCloudC,c,exp(-uFogW*500.));gl_FragColor=vec4(c,1.);}`,{uCityG:{value:0},uInvVP:{value:new THREE.Matrix4()},uCloud:{value:new THREE.Color(1,1,1)},uClTex:{value:null},uRes:{value:new THREE.Vector2(1,1)}},{depthWrite:false,depthTest:false}));
 m.frustumCulled=false;m.renderOrder=-1000;return m;}

export const CLOUD=/*glsl*/`
varying vec2 vUv;uniform mat4 uInvVP;uniform vec3 uCloud;uniform vec4 uC1,uC2;
float n3(vec3 p){float z=p.y*6.;float i=floor(z),f=z-i;f=f*f*(3.-2.*f);vec2 o=vec2(.137,.291);vec4 a=textureLod(uNoise,p.xz+o*i,0.),b=textureLod(uNoise,p.xz+o*(i+1.),0.);return mix(a.r,b.r,f);}
float dens(vec3 q,float k,float cov){cov+=(textureLod(uNoise,mat2(.8,.6,-.6,.8)*q.xz*.047,0.).r-.47)*.55;float b=textureLod(uNoise,q.xz*.6,0.).r*.58+n3(q*2.1)*.42;float s=b-cov-.20*k*k-.10*pow(1.-min(k*5.,1.),2.);if(s<-.07)return 0.;s+=(n3(q*7.3+.31)-.5)*.15+(n3(q*17.+.7)-.5)*.055;return clamp(s*13.,0.,1.);}
vec4 slab(vec3 rd,float h0,float th,float sc,float cov){float a=h0/rd.y,b=(h0+th)/rd.y;float t0=min(a,b),t1=max(a,b);if(t1<0.||t0>42000.)return vec4(0.);t0=max(t0,0.);float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 vec3 S=vec3(0.);float T=1.;const int N=30;float dt=(t1-t0)/float(N);vec3 w=vec3(uTime*7.,0.,uTime*3.);
 for(int i=0;i<N;i++){float t=t0+(float(i)+j)*dt;vec3 p=rd*t;float k=clamp((p.y-h0)/th,0.,1.);vec3 q=(vec3(uEye.x,0.,uEye.z)+p+w)/sc;q.y=k*.35;float d=dens(q,k,cov);if(d<=.01)continue;
  float s=dens(q+vec3(uSun.x,uSun.y*.5,uSun.z)*(120./sc),min(k+.24,1.),cov);float l=exp(-s*1.9)*(.55+.45*k);vec3 c=mix(uHazeF*.62+uAmbU*.12,uCloud,l);float e=1.-exp(-d*dt*.0085);S+=T*e*c;T*=1.-e;if(T<.02)break;}
 float f=1.-smoothstep(12000.,38000.,t0);return vec4(S,1.-T)*f;}
void main(){vec4 a=uInvVP*vec4(vUv*2.-1.,1.,1.);vec3 rd=normalize(a.xyz/a.w);vec4 k=rd.y<0.?slab(rd,uC1.x,uC1.y,uC1.z,uC1.w):slab(rd,uC2.x,uC2.y,uC2.z,uC2.w);gl_FragColor=k;}`;
