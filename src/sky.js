import * as THREE from 'three';
import {mat} from './glsl.js';
// gökyüzü + çok aşağıdaki yeryüzü + bulutlar, tek tam ekran geçişte
export function makeSky(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
 const m=new THREE.Mesh(g,mat(/*glsl*/`uniform mat4 uInvVP;varying vec3 vR;void main(){vec4 a=uInvVP*vec4(position.xy,1.,1.);vR=a.xyz/a.w;gl_Position=vec4(position.xy,1.,1.);}`,/*glsl*/`
varying vec3 vR;uniform float uGround;uniform vec3 uCloud;
float cn(vec2 p){return texture2D(uNoise,p).r*.62+texture2D(uNoise,p*3.7+.3).g*.38;}
vec4 clouds(vec3 rd,float h,float sc,float cov){ // h: göze göre katman yüksekliği
 float t0=h/rd.y;if(t0<0.||t0>42000.)return vec4(0.);vec4 acc=vec4(0.);vec2 sd=uSun.xz/uSun.y*150.;
 float jt=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));for(int i=0;i<16;i++){float k=(float(i)+jt)/16.;float hh=h+k*330.*(h<0.?1.:1.);float t=hh/rd.y;if(t<0.)break;vec2 p=(uEye.xz+rd.xz*t+vec2(uTime*6.,0.))/sc;
  float d=cn(p)-cov-k*k*.15-.02*(1.-smoothstep(0.,.2,k));if(d>0.){float a=clamp(d*10.,0.,1.);float d2=cn(p+sd/sc)-cov;float l=clamp(1.-d2*3.2,0.,1.);vec3 c=mix(uCloud*.52+uHazeF*.25,uCloud,clamp(l*.55+k*.75,0.,1.));acc.rgb+=(1.-acc.a)*a*c*.62;acc.a+=(1.-acc.a)*a*.62;}}
 acc*=1.-smoothstep(9000.,34000.,t0);return acc;}
void main(){vec3 rd=normalize(vR);vec3 c;
 if(rd.y<-.004){float t=uGround/-rd.y;vec2 p=uEye.xz+rd.xz*t;
  float px=t/900.;
  vec4 a=texture2D(uNoise,p*.0000215),b=texture2D(uNoise,p*.00013),e=texture2D(uNoise,p*.0009);
  // tarlalar: eğik ızgara hücreleri
  vec2 q=p/420.+(vec2(b.r,b.g)-.5)*1.6;float rot=floor(a.g*5.)*.6;q=mat2(cos(rot),-sin(rot),sin(rot),cos(rot))*q;q.x*=1.6;vec2 id=floor(q);float hv=h21(id);vec2 ff=abs(fract(q)-.5);float hedge=smoothstep(.40,.49,max(ff.x,ff.y));
  vec3 f=mix(vec3(.018,.044,.010),vec3(.062,.092,.022),hv);f=mix(f,vec3(.15,.13,.05),step(.88,hv));f=mix(f,vec3(.008,.022,.007),hedge*.7*(1.-smoothstep(6.,24.,px)));
  f=mix(f,vec3(.007,.019,.007),smoothstep(.50,.60,a.r*.55+b.r*.45));
  f=mix(f,vec3(.19,.175,.16)*(.5+e.b),smoothstep(.71,.80,b.g*.7+a.a*.3)*.8);
  float riv=abs(a.g-.5+(b.r-.5)*.10);f=mix(f,vec3(.03,.075,.12),smoothstep(.012,.006,riv));
  f*=.8+.4*e.g;
  float cs=cn((p+uSun.xz/uSun.y*-1100.+vec2(uTime*6.,0.))/4200.)-.635;f*=1.-.5*clamp(cs*8.,0.,1.);
  c=f*(uAmbU*1.0+uSunCol*uSun.y*.9);
  c+=uNight*vec3(1.,.6,.25)*.5*step(.93,e.b)*smoothstep(.5,.75,b.g);
  float l=t;float tr=exp(-l*.000135);vec3 hz=mix(uHazeN,uHazeF,smoothstep(1500.,14000.,l));c=mix(hz*1.05,c,tr);c=mix(c,uHor,smoothstep(9000.,60000.,l));
  vec4 k=clouds(rd,-1150.,4200.,.635);c=c*(1.-k.a)+k.rgb;
 }else{c=mix(uHor,uZen,pow(clamp(rd.y,0.,1.),.5));float s=max(dot(rd,uSun),0.);c+=uSunCol*(pow(s,900.)*6.+pow(s,12.)*.10);
  c+=uNight*step(.9972,h21(floor(rd.xz/(rd.y+.3)*260.)))*vec3(.8,.9,1.)*.7*smoothstep(.0,.4,rd.y);
  vec4 k=clouds(rd,2300.,6800.,.585);c=c*(1.-k.a)+k.rgb;}
 gl_FragColor=vec4(c,1.);}`,{uInvVP:{value:new THREE.Matrix4()},uCloud:{value:new THREE.Color(1,1,1)}},{depthWrite:false,depthTest:true,depthFunc:THREE.LessEqualDepth}));
 m.frustumCulled=false;m.renderOrder=1000;return m;}
