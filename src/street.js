import * as THREE from 'three';
import {rng,col,merge,rod,paint,clamp} from './util.js';
import {solidMat} from './glsl.js';
import {BOT} from './path.js';
// Dipteki şehrin sokakları: patikanın iki yanına dizilen evler, fenerler, bayraklar, köprü evler
const B=()=>{const P=[],N=[],C=[],I=[];const o={P,N,C,I,
 q(a,b,c,d,k,r=.85){const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=Math.hypot(...n)||1;n=n.map(x=>x/l);const i=P.length/3;for(const p of[a,b,c,d]){P.push(...p);N.push(...n);C.push(...k,r);}I.push(i,i+1,i+2,i,i+2,i+3);},
 b(x0,x1,y0,y1,z0,z1,k,r=.85,g=.82){const lo=k.map(v=>v*g);const f=(a,b,c,d,ka,kb)=>{const i=P.length/3;o.q(a,b,c,d,k,r);for(const[j,kk]of[[0,ka],[1,ka],[2,kb],[3,kb]])for(let m=0;m<3;m++)C[(i+j)*4+m]=kk[m];};
  f([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],lo,k);f([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],lo,k);f([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],lo,k);f([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],lo,k);o.q([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],k,r);o.q([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],lo,r);},
 geo(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('aCol',new THREE.Float32BufferAttribute(C,4));g.setIndex(I);return g;}};return o;};
const WALL=['#ead9b4','#e2bd86','#d9a086','#c9d2c0','#e8e0cc','#b8c6d4','#dcb7a0','#d8cf9e'].map(col),ROOF=['#a8432c','#8d3a2b','#b85a34','#4f6478','#5d6e62','#7b4a35'].map(col),TIM=col('#5a3b26'),TRIM=['#f3ead4','#7c5234','#e6dcc2'].map(col),SHUT=['#3f7f78','#a8432c','#46618f','#5f8a48','#8a6a2e'].map(col),STONE=col('#a99c86'),GL=col('#3b5266'),LIT=col('#ffcf7a'),IRON=col('#24272b'),GRN=col('#4f8a36');
// ev: genişlik 8 (x), derinlik 9 (-z), ön yüz +z; ön cephe z=0
export function house(seed,far=false){const r=rng(seed),b=B(),pk=a=>a[Math.floor(r()*a.length)];const W=4,D=9,fl=2+Math.floor(r()*2.4)+(far?1:0),h0=3.5,h=3.05,wl=pk(WALL),rf=pk(ROOF),tr=pk(TRIM),sh=pk(SHUT),jet=r()<.45?.45:0,tim=r()<.5,gf=r()<.42,shop=r()<.42,H=h0+h*(fl-1);
 b.b(-W+.03,W-.03,-4,h0,-D,0,tim?STONE.map(v=>v*1.05):wl);b.b(-W+.03,W-.03,h0,H,-D,jet,wl);
 if(jet){b.b(-W+.03,W-.03,h0-.18,h0+.06,-.1,jet+.08,TIM);for(let i=0;i<4;i++){const x=-3.4+i*2.27;b.b(x-.12,x+.12,h0-.7,h0-.15,-.05,jet*.8,TIM);}}else b.b(-W,W,h0-.12,h0+.12,-.1,.12,tr);
 const Z=jet;if(tim&&!far){for(let f=1;f<fl;f++){const y=h0+h*(f-1);b.b(-W,W,y-.02,y+.17,Z-.1,Z+.07,TIM);for(const x of[-3.9,-1.34,1.34,3.9])b.b(x-.09,x+.09,y,y+h,Z-.1,Z+.06,TIM);
   for(const s of[-1,1]){const x0=s*3.8,x1=s*1.45;b.q([x0-.1,y+.15,Z+.05],[x0+.12,y+.15,Z+.05],[x1+.12,y+h*.5,Z+.05],[x1-.1,y+h*.5,Z+.05],TIM);}}}
 // pencereler
 const win=(x,y,w,hh,z,lit,s)=>{b.b(x-w-.1,x+w+.1,y-.1,y+hh+.12,z-.05,z+.07,tr);b.q([x-w,y,z+.085],[x+w,y,z+.085],[x+w,y+hh,z+.085],[x-w,y+hh,z+.085],lit?LIT:GL,lit?2:.25);if(far)return;b.b(x-.035,x+.035,y,y+hh,z+.05,z+.11,tr);b.b(x-w,x+w,y+hh*.55-.03,y+hh*.55+.03,z+.05,z+.11,tr);
  if(s){for(const q of[-1,1])b.b(x+q*(w+.36)-.24,x+q*(w+.36)+.24,y-.04,y+hh+.05,z,z+.1,sh);}
  if(r()<.4){b.b(x-w-.05,x+w+.05,y-.36,y-.1,z,z+.34,TIM);for(let i=0;i<5;i++){const fx=x-w+.1+i*w*.45,c=[col('#e2503a'),col('#f2c14a'),col('#e88ab0')][Math.floor(r()*3)];b.b(fx-.1,fx+.1,y-.12,y+.12+r()*.1,z+.08,z+.3,i%2?GRN:c);}}};
 const n=gf&&r()<.4?2:3;for(let f=1;f<fl;f++)for(let i=0;i<n;i++)win(n===3?-2.62+i*2.62:-1.6+i*3.2,h0+h*(f-1)+.95,.46,1.3,Z,r()<.33,n===2||r()<.5);
 // zemin kat
 const dx=shop?2.6:(r()<.5?-2.2:2.2);b.b(dx-.72,dx+.72,-.2,2.65,-.1,.10,tr);b.b(dx-.55,dx+.55,-.2,2.35,-.05,.14,sh);b.b(dx-.9,dx+.9,-.4,.10,-.1,.42,STONE);
 if(!far){b.b(dx+.95,dx+1.12,2.0,2.42,.1,.3,LIT,3);b.b(dx+.92,dx+1.15,2.42,2.5,.07,.33,IRON);}
 if(shop){b.b(-3.4,1.4,.75,2.55,-.05,.08,tr);b.q([-3.2,.95,.1],[1.2,.95,.1],[1.2,2.4,.1],[-3.2,2.4,.1],r()<.6?LIT:GL,r()<.6?2:.25);const a1=pk(SHUT),a2=TRIM[0];for(let i=0;i<8;i++){const x0=-3.6+i*.65;b.q([x0,2.35,1.35],[x0+.65,2.35,1.35],[x0+.65,3.0,.08],[x0,3.0,.08],i%2?a1:a2);b.q([x0,2.1,1.36],[x0+.65,2.1,1.36],[x0+.65,2.36,1.36],[x0,2.36,1.36],i%2?a1:a2);}
  if(!far)for(let i=0;i<4;i++){const x=-3+i*1.05;b.b(x-.4,x+.4,-.1,.5,.25,.95,TIM.map(v=>v*1.6));for(let j=0;j<4;j++)b.b(x-.34+j*.18,x-.2+j*.18,.45,.66,.35,.85,[col('#d8452e'),col('#e8a531'),GRN,col('#d97f2c')][(i+j)%4]);}}
 else win(-dx*.55,.95,.5,1.25,0,r()<.3,r()<.6);
 // yan pencereler yok (bitişik düzen); çatı
 const ov=.55,E=H,k2=rf.map(v=>v*.78),strip=(a,c,d,e)=>{const m=6;for(let i=0;i<m;i++){const t0=i/m,t1=(i+1)/m,L=(p,q,t)=>p.map((v,j)=>v+(q[j]-v)*t);b.q(L(a,e,t0),L(c,d,t0),L(c,d,t1),L(a,e,t1),i%2?rf:k2,.9);}};
 if(gf){const rh=3.4+r()*1.8;strip([-W-ov,E-.35,-D-.2],[-W-ov,E-.35,Z+ov],[0,E+rh,Z+ov],[0,E+rh,-D-.2]);strip([W+ov,E-.35,Z+ov],[W+ov,E-.35,-D-.2],[0,E+rh,-D-.2],[0,E+rh,Z+ov]);
  b.q([-W,E,Z],[W,E,Z],[.02,E+rh-.35,Z],[-.02,E+rh-.35,Z],wl);b.q([W,E,-D],[-W,E,-D],[-.02,E+rh-.35,-D],[.02,E+rh-.35,-D],wl);win(0,E+.35,.45,1.15,Z,r()<.4,false);for(const s of[-1,1])b.q([s*(W+ov),E-.6,Z+ov+.02],[s*(W+ov),E-.3,Z+ov+.02],[0,E+rh+.05,Z+ov+.02],[0,E+rh-.28,Z+ov+.02],TIM);}
 else{const rh=2.6+r()*1.8,m=(-D+Z)/2;strip([-W-.12,E-.3,Z+ov],[W+.12,E-.3,Z+ov],[W+.12,E+rh,m],[-W-.12,E+rh,m]);strip([W+.12,E-.3,-D-ov],[-W-.12,E-.3,-D-ov],[-W-.12,E+rh,m],[W+.12,E+rh,m]);for(const s of[-1,1])b.q([s*(W-.02),E-.1,Z],[s*(W-.02),E-.1,-D],[s*(W-.02),E+rh-.15,m-.02],[s*(W-.02),E+rh-.15,m+.02],wl);
  if(!far&&r()<.65){const x=(r()-.5)*3;b.b(x-.75,x+.75,E+.35,E+1.75,m,Z-.4,wl);win(x,E+.6,.36,.85,Z-.4,r()<.5,false);b.q([x-.95,E+1.65,Z-.1],[x,E+2.35,Z-.1],[x,E+2.35,m],[x-.95,E+1.65,m],rf);b.q([x,E+2.35,Z-.1],[x+.95,E+1.65,Z-.1],[x+.95,E+1.65,m],[x,E+2.35,m],rf);}}
 const cx=(r()-.5)*4;b.b(cx-.4,cx+.4,E,E+4.6+r(),-D*.62-.4,-D*.62+.4,STONE);if(!far)b.b(cx-.5,cx+.5,E+4.6,E+4.8,-D*.62-.5,-D*.62+.5,TIM);
 if(!far&&r()<.45){b.b(3.1,3.2,3.0,3.1,0,1.2,IRON);b.b(3.11,3.19,2.1,2.95,.35,1.1,sh);b.b(3.09,3.21,2.35,2.7,.55,.9,LIT.map(v=>v*.8));}
 return b.geo();}
const lamp=()=>{const g=[rod([0,-.4,0],[0,4.1,0],.055,IRON,.5,8,.04),rod([0,-.3,0],[0,.35,0],.12,IRON,.5,8,.07),rod([0,3.95,0],[0,3.95,.75],.03,IRON,.5,6)];const b=B();b.b(-.15,.15,3.3,3.72,.60,.90,LIT,3);b.b(-.19,.19,3.72,3.82,.56,.94,IRON);b.b(-.19,.19,3.24,3.30,.56,.94,IRON);g.push(b.geo());return merge(g);};
// ip: x yönünde 1 birim, ölçekle gerilir; bayraklar ya da çamaşırlar
const bunting=(k)=>{const b=B(),n=k?9:17,cs=k?['#f1ebdc','#c9d9e6','#e6b7a5','#f1ebdc','#a8c0a0']:['#d8452e','#f2c14a','#3f7f78','#f1ebdc','#46618f'];const y=t=>-1.1*(1-(2*t-1)**2);for(let i=0;i<24;i++){const a=i/24,c=(i+1)/24;b.q([a-.5,y(a)-.015,0],[c-.5,y(c)-.015,0],[c-.5,y(c)+.02,0],[a-.5,y(a)+.02,0],IRON);}
 for(let i=0;i<n;i++){const t=(i+.5)/n,w=.36/n,c=col(cs[i%cs.length]);if(k){const h=.7+.5*((i*7)%3)/2;b.q([t-.5-w,y(t)-h,.02],[t-.5+w,y(t)-h,.02],[t-.5+w,y(t),0],[t-.5-w,y(t),0],c);}else b.q([t-.5-.001,y(t)-.62,.02],[t-.5+.001,y(t)-.62,.02],[t-.5+w,y(t),0],[t-.5-w,y(t),0],c);}return b.geo();};
const pot=()=>{const b=B();b.b(-.42,.42,-.2,.55,-.42,.42,col('#b06a42'));const g=[b.geo()];for(const[y,s]of[[.5,.62],[1.15,.52],[1.75,.38]]){const c=new THREE.ConeGeometry(s,1.15,7);c.translate(0,y+.55,0);g.push(paint(c,GRN.map(v=>v*(.8+y*.15)),.9));}return merge(g);};
export const barrelGeo=()=>{const W=col('#8a5a34'),g=[];for(const[a,b,r,q]of[[-.5,-.2,.36,.43],[-.2,.25,.43,.43],[.25,.55,.43,.36]])g.push(rod([0,a,0],[0,b,0],r,W,.85,14,q));for(const y of[-.3,.33])g.push(rod([0,y,0],[0,y+.09,0],.44,col('#3a3d40'),.4,14,.44));g.push(rod([0,.55,0],[0,.57,0],.35,col('#a97646'),.9,14,.35));return merge(g);};
// köprü ev: açıklık x yönünde 1 birim (sokak genişliği), ölçeklenmez parçalar yok
const bridge=()=>{const b=B(),w=WALL[1],K=12,S=STONE,z0=-3.2,z1=3.2;for(let i=0;i<K;i++){const t0=i/K,t1=(i+1)/K,y=t=>4.6+2.0*Math.sqrt(Math.max(0,1-(2*t-1)**2)),x0=t0-.5,x1=t1-.5;for(const[z,f]of[[z1,1],[z0,-1]]){const q=[[x0,y(t0),z],[x1,y(t1),z],[x1,7.4,z],[x0,7.4,z]];if(f<0)q.reverse();b.q(...q,i%2?S:S.map(v=>v*.9));}b.q([x0,y(t0),z0],[x1,y(t1),z0],[x1,y(t1),z1],[x0,y(t0),z1],S.map(v=>v*.7));}
 b.b(-.5,.5,7.4,10.6,z0,z1,w);b.b(-.5,.5,7.3,7.55,z0-.15,z1+.15,TIM);for(const z of[z1,z0-.06])for(let i=0;i<5;i++){const x=-.4+i*.2;b.b(x-.045,x+.045,8.2,9.7,z,z+.06,TRIM[0]);b.q([x-.035,8.3,z+.075],[x+.035,8.3,z+.075],[x+.035,9.6,z+.075],[x-.035,9.6,z+.075],i%2?LIT:GL,i%2?2:.25);b.q([x+.035,8.3,z-.015],[x-.035,8.3,z-.015],[x-.035,9.6,z-.015],[x+.035,9.6,z-.015],i%2?LIT:GL,i%2?2:.25);}
 const rf=ROOF[0];b.q([-.52,10.4,z1+.6],[.52,10.4,z1+.6],[.52,13,0],[-.52,13,0],rf);b.q([.52,10.4,z0-.6],[-.52,10.4,z0-.6],[-.52,13,0],[.52,13,0],rf.map(v=>v*.85));return b.geo();};
export function cityGate(){const b=B(),S=col('#c9bda2'),S2=col('#a99c86'),K=16,Rx=6.6,y0=5.2;const g=[];
 for(const s of[-1,1]){b.b(s*10-3.4,s*10+3.4,-14,17,-3.6,3.6,S);b.b(s*10-3.8,s*10+3.8,16.6,18,-4,4,S2);for(let i=0;i<4;i++)for(const z of[-3.6,2.8])b.b(s*10-3.6+i*2,s*10-2.5+i*2,18,19.2,z,z+.8,S);
  for(let f=0;f<3;f++)b.q([s*10-.55,4+f*4,3.65],[s*10+.55,4+f*4,3.65],[s*10+.55,6.1+f*4,3.65],[s*10-.55,6.1+f*4,3.65],LIT,2);
  const c=new THREE.ConeGeometry(4.6,9,8);c.translate(s*10,22.6,0);g.push(paint(c,ROOF[3],.8));g.push(rod([s*10,27,0],[s*10,31,0],.07,IRON,.5,6));b.q([s*10,30.8,0],[s*10+2.4,30.4,.2],[s*10+2.4,29.6,.2],[s*10,29.4,0],col('#d8452e'));}
 for(let i=0;i<K;i++){const a=i/K*Math.PI,c=(i+1)/K*Math.PI,x0=-Rx*Math.cos(a),x1=-Rx*Math.cos(c),h0=y0+Rx*.85*Math.sin(a),h1=y0+Rx*.85*Math.sin(c);const k=i%2?S:S2;b.q([x0,h0,2.6],[x1,h1,2.6],[x1,15.4,2.6],[x0,15.4,2.6],k);b.q([x1,h1,-2.6],[x0,h0,-2.6],[x0,15.4,-2.6],[x1,15.4,-2.6],k);b.q([x0,h0,-2.6],[x1,h1,-2.6],[x1,h1,2.6],[x0,h0,2.6],S2.map(v=>v*.7));}
 b.b(-6.6,6.6,15.2,16.4,-3,3,S2);for(const s of[-1,1]){const x0=s>0?13.4:-92,x1=s>0?92:-13.4;b.b(x0,x1,-60,10,-1.6,1.6,S);b.b(x0,x1,9.6,10.4,-2.1,2.1,S2);for(let x=x0+1;x<x1-1;x+=2.2)b.b(x,x+1.2,10.4,11.5,1.3,2.1,S);}for(let i=0;i<7;i++)for(const z of[-2.9,2.2])b.b(-6.2+i*1.95,-5.1+i*1.95,16.4,17.5,z,z+.7,S);g.push(b.geo());return merge(g);}
const CH=24,NH=9,NF=5;
export class Street{
 constructor(scene){this.g=new THREE.Group();scene.add(this.g);this.im={};this.last=-1e9;this.m=new THREE.Matrix4();this.q=new THREE.Quaternion();this.e=new THREE.Euler(0,0,0,'YXZ');this.v=new THREE.Vector3();this.s=new THREE.Vector3();
  const mt=solidMat({tex:1,vfx:'vC.rgb*=inst.x;'}),fm=solidMat({vfx:'vC.rgb*=inst.x;p.z+=sin(uTime*2.2+p.x*30.+instanceMatrix[3].z)*.16*max(-p.y,0.);'});
  const add=(k,g,max,m=mt,sh=true)=>{const im=new THREE.InstancedMesh(g,m,max);g.setAttribute('aInst',new THREE.InstancedBufferAttribute(new Float32Array(max*4),4));im.count=0;im.frustumCulled=false;if(sh)im.layers.enable(1);this.g.add(im);this.im[k]=im;};
  for(let i=0;i<NH;i++)add('h'+i,house(100+i*7),40);for(let i=0;i<NF;i++)add('f'+i,house(500+i*13,true),110,mt,false);
  add('lamp',lamp(),50);add('flag',bunting(0),16,fm);add('wash',bunting(1),16,fm);add('pot',pot(),60);add('bridge',bridge(),6);add('gate',cityGate(),1);}
 put(k,x,y,z,ry,sx,sy,sz,t=1){const im=this.im[k];if(im.count>=im.instanceMatrix.count)return;this.e.set(0,ry,0);this.q.setFromEuler(this.e);this.m.compose(this.v.set(x,y,z),this.q,this.s.set(sx,sy,sz));const i=im.count++;this.m.toArray(im.instanceMatrix.array,i*16);im.geometry.attributes.aInst.setX(i,t);}
 update(P,s,force){const on=s>BOT-1500;this.g.visible=on;if(!on||(!force&&Math.abs(s-this.last)<10&&this.path===P))return;this.last=s;this.path=P;for(const k in this.im)this.im[k].count=0;
  {const x=P.at(P.X,BOT);this.put('gate',x,P.HS(BOT,x)-.1,-BOT,-Math.atan(P.at(P.DX,BOT)),1,1,1);}
  const k0=Math.max(0,Math.floor((s-BOT-40)/CH)),k1=Math.floor((s+430-BOT)/CH);
  for(let k=k0;k<=k1;k++){const r=rng(P.seed*97+k*7919+3),S0=BOT+5+k*CH;
   for(const sd of[-1,1]){let q=0;const ws=[r()+.75,r()+.75,r()+.75],t=ws[0]+ws[1]+ws[2];for(let i=0;i<3;i++){const w=ws[i]/t*CH,a=S0+q,m=a+w/2;q+=w;const wd=Math.max(P.at(P.W,a),P.at(P.W,m),P.at(P.W,a+w));const c=P.at(P.C,m),th=Math.atan(P.at(P.DX,m)),n=Math.floor(r()*NH),tint=.88+r()*.24,hs=.9+r()*.28;
     const X=d=>P.at(P.X,m)+d*Math.cos(th),Z=d=>-m+d*Math.sin(th),y=Math.min(P.lineY(a),P.lineY(a+w))+.12;const ry=-sd*Math.PI/2-th;
     if(r()>.05)this.put('h'+n,X(sd*(wd+.15)),y,Z(sd*(wd+.15)),ry,w/8+.004,hs,1,tint);else this.put('pot',X(sd*(wd+.6)),y,Z(sd*(wd+.6)),0,1.6,1.8,1.6,1);
     for(const[o,hh]of[[13.5,1.15],[27,1.35],[41,1.5]]){if(m-s>o*9+120)continue;const dd=sd*(wd+o+r()*2.5);this.put('f'+Math.floor(r()*NF),X(dd),y-.4,Z(dd),ry+(r()<.3?Math.PI/2:0),w/8*(.95+r()*.15),hh*(.85+r()*.35),1,.85+r()*.25);}
     if(r()<.30&&wd-P.at(P.W,m)<1.2)this.put('pot',X(sd*(P.at(P.W,m)-.02)),y,Z(sd*(P.at(P.W,m)-.02)),r()*3,.75,.8,.75,1);}}
   const at=(k,m,sd,o,sx,sy,sz,yy=0,ry=0)=>{const th=Math.atan(P.at(P.DX,m)),d=sd*(P.at(P.W,m)+o);this.put(k,P.at(P.X,m)+d*Math.cos(th),P.lineY(m)+yy,-m+d*Math.sin(th),ry-th,sx,sy,sz);};
   const sL=k%2?1:-1;at('lamp',S0+6,sL,-.18,1,1,1,0,-sL*Math.PI/2);at('lamp',S0+18,-sL,-.18,1,1,1,0,sL*Math.PI/2);
   const w=P.at(P.W,S0+12);if(r()<.42)at('flag',S0+12,0,-w,w*2+.6,1,1,7.6);else if(r()<.35)at('wash',S0+9,0,-w,w*2+.6,1,1,7.0);
   if(k%9===5&&w<8&&!P.features.some(f=>(f.t==='kick'||f.t==='roll')&&f.s>S0-60&&f.s<S0+20))at('bridge',S0+20,0,-w,(Math.max(w,P.at(P.W,S0+17),P.at(P.W,S0+23))+.6)*2,1,1);}
  for(const k in this.im){const im=this.im[k];im.visible=im.count>0;if(im.count){im.instanceMatrix.needsUpdate=true;im.geometry.attributes.aInst.needsUpdate=true;}}}
}
