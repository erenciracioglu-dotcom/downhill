import * as THREE from 'three';
import {U,COMMON,LATTICE} from './glsl.js';
import {CLOUD} from './sky.js';
const VS=`varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;
const mk=(fs,u)=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:'precision highp float;varying vec2 vUv;'+fs,uniforms:u,depthTest:false,depthWrite:false});
export class Post{
 constructor(r){this.r=r;this.sc=new THREE.Scene();this.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));this.q=new THREE.Mesh(g);this.q.frustumCulled=false;this.sc.add(this.q);
  this.hist=[];
  this.mb=mk(/*glsl*/`uniform sampler2D tC,tD;uniform mat4 uM;uniform float uK;uniform vec2 uR;uniform sampler2D tV;uniform vec2 uVP;uniform vec2 uNF;float lin(float d){return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}
vec4 vol(float d0){float a=lin(d0);vec4 s=vec4(0.);float w=0.;for(int i=0;i<4;i++){vec2 o=(vec2(float(i%2),float(i/2))-.5)*uVP;vec2 u=vUv+o;float b=lin(textureLod(tD,u,0.).r);float k=1./(.004+abs(a-b)/(a+b));s+=textureLod(tV,u,0.)*k;w+=k;}return s/w;}
void main(){vec4 c0=texture2D(tC,vUv);float d=texture2D(tD,vUv).r;vec4 p=uM*vec4(vUv*2.-1.,d*2.-1.,1.);vec2 pv=p.xy/p.w*.5+.5;vec2 vel=(vUv-pv)*uK*mix(1.,.22,smoothstep(120.,900.,lin(d)));float l=length(vel*vec2(uR.x/uR.y,1.));float mx=.11;if(l>mx)vel*=mx/l;
 if(c0.a<.5||l<.0008){vec4 v0=vol(d);gl_FragColor=vec4(c0.rgb*v0.a+v0.rgb,1.);return;}
 float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec3 s=c0.rgb;float w=1.;const int N=14;
 for(int i=0;i<N;i++){float t=(float(i)+j)/float(N)-.5;vec2 u=vUv-vel*t;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)continue;vec4 c=texture2D(tC,u);float k=step(.5,c.a);s+=min(c.rgb,vec3(6.))*k;w+=k;}
 vec4 v0=vol(d);gl_FragColor=vec4(s/w*v0.a+v0.rgb,1.);}`,{tV:{value:null},uVP:{value:new THREE.Vector2()},uNF:{value:new THREE.Vector2(.35,12000)},tC:{value:null},tD:{value:null},uM:{value:new THREE.Matrix4()},uK:{value:1},uR:{value:new THREE.Vector2()}});
  // hacimsel ışık ve sis (çeyrek çözünürlük): kafesin gölgesinden geçen güneş huzmeleri
  this.vo=new THREE.ShaderMaterial({vertexShader:VS,uniforms:{...U,tD:{value:null},uInv:{value:new THREE.Matrix4()},uFog:{value:1},uMist:{value:1}},depthTest:false,depthWrite:false,fragmentShader:COMMON+LATTICE+`
varying vec2 vUv;uniform sampler2D tD;uniform mat4 uInv;uniform float uFog,uMist;
float ls(vec3 p){float t=20.,r=1.;for(int i=0;i<9;i++){float d=lat(p+uSun*t);r=min(r,.5+9.*d/t);t+=clamp(d,20.,300.);if(r<0.||t>1100.)break;}return clamp(r,0.,1.);}
float mist(vec3 p){vec2 w=vec2(uTime*2.2,uTime*1.1);float a=textureLod(uNoise,(p.xz+w+p.y*.55)*.00125,0.).r,b=textureLod(uNoise,(p.xz-w*1.7+vec2(p.y*.8,-p.y*.6))*.0052,1.).g,c=textureLod(uNoise,(p.zx+w*2.3+p.y*1.3)*.017,1.).g;float n=a*.55+b*.32+c*.13;return smoothstep(.60,.80,n);}
void main(){float d=textureLod(tD,vUv,0.).r;vec4 q=uInv*vec4(vUv*2.-1.,min(d,.99999)*2.-1.,1.);vec3 r=q.xyz/q.w;float D=min(length(r),d>.99998?2600.:2600.);vec3 rd=normalize(r);
 float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec3 S=vec3(0.);float T=1.;float mu=dot(rd,uSun);float ph=.42+.9*pow(max(mu*.5+.5,0.),4.)+1.3*pow(max(mu,0.),14.);
 const int N=22;float pt=0.;for(int i=0;i<N;i++){float f=(float(i)+j)/float(N);float t=2600.*f*f;if(t>D)break;float dt=min(2600.*2.*f/float(N),D-pt);pt=t;vec3 p=uEye+rd*t;
  float nr=smoothstep(12.,120.,t);float m=mist(p)*uMist*nr;float dn=(.000012*uFog+m*.00036);float v=ls(p);vec3 L=uSunCol*v*ph*.46+(uHor*.40+uHazeF*.35);float e=exp(-dn*dt);S+=T*(1.-e)*L;T*=e;}
 gl_FragColor=vec4(S,T);}`});
  this.dn=mk(`uniform sampler2D tC;uniform vec2 uP;uniform float uTh;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i%2)*2.-1.,float(i/2)*2.-1.);c+=min(texture2D(tC,vUv+o*uP).rgb,vec3(8.));}c*=.25;float l=max(c.r,max(c.g,c.b));c*=smoothstep(uTh,uTh+.9,l);gl_FragColor=vec4(c,1.);}`,{tC:{value:null},uP:{value:new THREE.Vector2()},uTh:{value:.85}});
  this.bl=mk(`uniform sampler2D tC;uniform vec2 uP;void main(){vec3 c=texture2D(tC,vUv).rgb*.227;c+=(texture2D(tC,vUv+uP*1.385).rgb+texture2D(tC,vUv-uP*1.385).rgb)*.316;c+=(texture2D(tC,vUv+uP*3.23).rgb+texture2D(tC,vUv-uP*3.23).rgb)*.0702;gl_FragColor=vec4(c,1.);}`,{tC:{value:null},uP:{value:new THREE.Vector2()}});
  this.cl=new THREE.ShaderMaterial({vertexShader:VS,uniforms:{...U,uInvVP:{value:null},uCloud:{value:null},uC1:{value:new THREE.Vector4(-4300,520,2100,.64)},uC2:{value:new THREE.Vector4(2600,560,4200,.60)}},depthTest:false,depthWrite:false,fragmentShader:COMMON+CLOUD});
  this.bv=mk(`uniform sampler2D tC;uniform vec2 uP;void main(){gl_FragColor=texture2D(tC,vUv)*.30+(texture2D(tC,vUv+uP)+texture2D(tC,vUv-uP))*.24+(texture2D(tC,vUv+uP*2.)+texture2D(tC,vUv-uP*2.))*.11;}`,{tC:{value:null},uP:{value:new THREE.Vector2()}});
  this.fin=mk(/*glsl*/`uniform sampler2D tC,tB,tK;uniform vec2 uR,uC;uniform float uT,uSpd,uBoost,uHurt,uFlash,uExp,uSat,uGray;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 tone(vec3 x){x*=uExp;return clamp((x*(2.35*x+.055))/(x*(2.20*x+.62)+.11),0.,1.);}
void main(){vec2 u=vUv,q=(u-uC);float asp=uR.x/uR.y;vec2 qa=q*vec2(asp,1.);float r=length(qa);
 float ca=(.0003+.007*uBoost+.0015*uSpd)*r*r;vec3 c;
 if(uBoost>.02||uSpd>.55){float z=(.06*uBoost+.018*max(uSpd-.55,0.))*r;c=vec3(0.);float w=0.;float j=h(gl_FragCoord.xy+uT);for(int i=0;i<7;i++){float k=(float(i)+j)/7.;vec2 v=u-q*z*k;c+=vec3(texture2D(tC,v+q*ca).r,texture2D(tC,v).g,texture2D(tC,v-q*ca).b);w+=1.;}c/=w;}
 else c=vec3(texture2D(tC,u+q*ca).r,texture2D(tC,u).g,texture2D(tC,u-q*ca).b);
 c+=texture2D(tB,u).rgb*(.42+.3*uBoost);
 // hız çizgileri
 float an=atan(qa.y,qa.x);float sp=max(uSpd-.78,0.)*.8+uBoost*.85;if(sp>.01){float a=an*46.;float id=floor(a);float rn=h(vec2(id,floor(uT*14.+h(vec2(id,1.))*9.)));float ln=smoothstep(.5,.0,abs(fract(a)-.5))*step(.90,rn);float rr=fract(rn*17.+uT*3.2);c+=vec3(.75,.88,1.)*ln*smoothstep(.42,.95,r)*smoothstep(.35,.0,abs(r-.45-rr*.8))*.30*sp;}
 vec4 k=texture2D(tK,u);c=c*(1.-k.a)+k.rgb;
 c=mix(c,vec3(dot(c,vec3(.3,.59,.11)))*vec3(1.12,.9,.86),uGray);
 c=tone(c);float g=dot(c,vec3(.299,.587,.114));c=mix(vec3(g),c,uSat);c=mix(c,c*c*(3.-2.*c),.22);
 c*=1.-(.20+.20*uSpd)*smoothstep(.60,1.3,r);
 c=mix(c,vec3(.75,.05,.02),uHurt*smoothstep(.25,1.,r)*.75);c+=vec3(1.,.93,.72)*uFlash*(.25+.75*smoothstep(.2,1.,r))*.24;
 c=pow(max(c,0.),vec3(1./2.2));c+=(h(gl_FragCoord.xy+fract(uT)*91.)-.5)*.008;gl_FragColor=vec4(c,1.);}`,{tC:{value:null},tB:{value:null},tK:{value:null},uR:{value:new THREE.Vector2()},uC:{value:new THREE.Vector2(.5,.55)},uT:{value:0},uSpd:{value:0},uBoost:{value:0},uHurt:{value:0},uFlash:{value:0},uExp:{value:1},uSat:{value:1.12},uGray:{value:0}});
  // boya: fırça yönü görüntünün kenarlarını izleyen Kuwahara süzgeci
  this.ku=mk(/*glsl*/`uniform sampler2D tC;uniform vec2 uR;uniform float uS;vec3 E(vec3 c){return sqrt(c/(1.+c));}vec3 Q(vec2 u){return E(clamp(textureLod(tC,u,0.).rgb,vec3(0.),vec3(40.)));}float lm(vec3 c){return dot(c,vec3(.3,.59,.11));}
void main(){vec2 px=1./uR;vec4 c0=textureLod(tC,vUv,0.);vec2 e=px*uS*1.1;float a=lm(Q(vUv+e*vec2(-1.,-1.))),b=lm(Q(vUv+e*vec2(1.,-1.))),c=lm(Q(vUv+e*vec2(-1.,1.))),d=lm(Q(vUv+e*vec2(1.,1.)));vec2 g=vec2(b+d-a-c,c+d-a-b);float gl=length(g);
 vec2 fl=vec2(cos(vUv.x*7.+vUv.y*5.),sin(vUv.x*4.-vUv.y*9.));vec2 t=normalize(mix(fl*.02,vec2(-g.y,g.x),smoothstep(.0,.06,gl))+1e-5);
 vec2 U=t*px*uS*1.55,V=vec2(-t.y,t.x)*px*uS*.80;vec3 S=vec3(0.);float W=0.;
 for(int q=0;q<4;q++){vec2 s=vec2(q%2==0?-1.:1.,q<2?-1.:1.);vec3 m=vec3(0.),v=vec3(0.);for(int i=0;i<3;i++)for(int j=0;j<3;j++){vec3 k=Q(vUv+U*s.x*(float(i)+.15)+V*s.y*(float(j)+.15));m+=k;v+=k*k;}m/=9.;v=abs(v/9.-m*m);float w=1./(1e-5+pow((v.r+v.g+v.b)*60.,3.));S+=m*w;W+=w;}
 vec3 r=S/W;r*=r;r=r/max(1.-r,vec3(.02));r=mix(r,max(c0.rgb,vec3(0.)),max(.35*(1.-step(.3,c0.a)),smoothstep(.12,.05,abs(c0.a-.75))));gl_FragColor=vec4(r,c0.a);}`,{tC:{value:null},uR:{value:new THREE.Vector2()},uS:{value:1}});
  this.paint=1;this.w=0;}
 size(w,h){if(w===this.w&&h===this.h)return;this.w=w;this.h=h;for(const k of['A','P','B','K','b1','b2','V','V2','C'])this[k]&&(this[k].depthTexture&&this[k].depthTexture.dispose(),this[k].dispose());
  const o={type:THREE.HalfFloatType,magFilter:THREE.LinearFilter,minFilter:THREE.LinearFilter,generateMipmaps:false};
  this.A=new THREE.WebGLRenderTarget(w,h,{...o,samples:4,depthTexture:new THREE.DepthTexture(w,h,THREE.UnsignedIntType)});this.B=new THREE.WebGLRenderTarget(w,h,{...o,depthBuffer:false});this.P=new THREE.WebGLRenderTarget(w,h,{...o,depthBuffer:false});this.K=new THREE.WebGLRenderTarget(w,h,{...o,samples:4});
  const a=w>>2,b=h>>2;this.V=new THREE.WebGLRenderTarget(a,b,{...o,depthBuffer:false});this.C=new THREE.WebGLRenderTarget(w>>1,h>>1,{...o,depthBuffer:false});this.V2=new THREE.WebGLRenderTarget(a,b,{...o,depthBuffer:false});this.mb.uniforms.uVP.value.set(4/w,4/h);this.b1=new THREE.WebGLRenderTarget(a,b,{...o,depthBuffer:false});this.b2=new THREE.WebGLRenderTarget(a,b,{...o,depthBuffer:false});this.fin.uniforms.uR.value.set(w,h);this.mb.uniforms.uR.value.set(w,h);}
 pass(m,t){this.q.material=m;this.r.setRenderTarget(t);this.r.render(this.sc,this.cam);}
 render(scene,cam,cock,ccam,blur,now){const r=this.r;
  if(this.sky){const s=this.sky.material.uniforms,c=this.cl.uniforms;c.uInvVP.value=s.uInvVP.value;c.uCloud.value=s.uCloud.value;this.pass(this.cl,this.C);s.uClTex.value=this.C.texture;s.uRes.value.set(this.w,this.h);}
  r.setClearColor(0,1);r.setRenderTarget(this.A);r.clear();r.render(scene,cam);
  r.setClearColor(0,0);r.setRenderTarget(this.K);r.clear();if(cock)r.render(cock,ccam);
  // sabit "enstantane" süresi: kare hızından bağımsız hareket bulanıklığı
  const VP=new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);const H=this.hist;H.push({t:now,m:VP});while(H.length>2&&now-H[1].t>.014)H.shift();const pr=H[0],dt=Math.max(now-pr.t,1e-4);
  const u=this.mb.uniforms;u.uM.value.copy(VP).invert().premultiply(pr.m);u.uK.value=dt>.12?0:Math.min(.0145/dt,3)*blur;let src=this.A;if(this.paint){const k=this.ku.uniforms;k.tC.value=this.A.texture;k.uR.value.set(this.w,this.h);k.uS.value=this.paint*Math.max(.8,Math.min(this.h,1600)/1000);this.pass(this.ku,this.P);src=this.P;}u.tC.value=src.texture;u.tD.value=this.A.depthTexture;
  {const vu=this.vo.uniforms;vu.tD.value=this.A.depthTexture;vu.uInv.value.multiplyMatrices(cam.projectionMatrix,new THREE.Matrix4().copy(cam.matrixWorldInverse).setPosition(0,0,0)).invert();this.pass(this.vo,this.V);const bu=this.bv.uniforms;bu.tC.value=this.V.texture;bu.uP.value.set(4/this.w,0);this.pass(this.bv,this.V2);this.bv.uniforms.tC.value=this.V2.texture;this.bv.uniforms.uP.value.set(0,4/this.h);this.pass(this.bv,this.V);u.tV.value=this.V.texture;}
  this.pass(this.mb,this.B);
  this.dn.uniforms.tC.value=this.B.texture;this.dn.uniforms.uP.value.set(1/this.w,1/this.h);this.pass(this.dn,this.b1);
  for(let i=0;i<2;i++){const s=1+i*1.6;this.bl.uniforms.tC.value=this.b1.texture;this.bl.uniforms.uP.value.set(s*4/this.w,0);this.pass(this.bl,this.b2);this.bl.uniforms.tC.value=this.b2.texture;this.bl.uniforms.uP.value.set(0,s*4/this.h);this.pass(this.bl,this.b1);}
  const f=this.fin.uniforms;f.tC.value=this.B.texture;f.tB.value=this.b1.texture;f.tK.value=this.K.texture;f.uT.value=now%100;this.pass(this.fin,null);}
}
