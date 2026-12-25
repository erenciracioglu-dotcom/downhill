import * as THREE from 'three';
import {rng,clamp,DEV} from './util.js';
import {L,W0,RF,ZO,BOT,FSL} from './path.js';
import {mat} from './glsl.js';
// Kafes yüzeyi ~96 m'lik mahalle karolarıyla döşenir. Bir kirişin eninde ~25 bina: devasalık hissi buradan gelir.
const D0=W0+RF,LEN_=L/2-D0,NU=Math.max(1,Math.round(LEN_/96)),NV=3,TU=LEN_/NU,TV=W0*2/NV,NARC=4,KINDS=10;
const add=(a,b,s)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s],mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s],nrm=a=>{const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l];};
// ---- yerleşim: her LOD aynı listeden üretilir, geçişte bina zıplamaz
function layout(seed,kind,U_,V_,inside){const r=rng(seed),o=[],ok=(x,z)=>!inside||inside(x,z);
 const B=(x,z,a,b,h,k,rot=0)=>{if(ok(x,z))o.push({x,z,a,b,h,k,rot,id:r(),q:r(),q2:r(),y:0});};
 const hood=.8+r()*.5;
 if(kind===8){ // katedral meydanı
  B(-6,0,27,11,25,'cath');for(let i=0;i<22;i++){const a=i/22*6.283,x=Math.cos(a)*41,z=Math.sin(a)*39;B(x,z,5.5,5,7+r()*7,'h',Math.abs(Math.cos(a))>.7?1:0);}for(let i=0;i<8;i++)B(-30+i*9,(i%2?1:-1)*(20+r()*4),2.6,2.6,5,'tree');return o;}
 if(kind===9){ // saray ve teraslı bahçe
  B(0,-34,43,7,17,'pal');B(0,34,43,7,17,'pal');B(-37,0,6,24,15,'pal');B(12,0,13,13,22,'dome');for(let i=0;i<20;i++)B(-24+r()*62,(r()-.5)*44,2.4+r()*1.4,2.4,5,'tree');for(const x of[-42,42])for(const z of[-33,33])B(x,z,5,5,23+r()*8,'tow');return o;}
 const nr=Math.max(2,Math.round(V_/16.2)),rd=V_/nr;
 for(let j=0;j<nr;j++){const z=-V_/2+(j+.5)*rd,tier=r();let x=-U_/2+r()*2;
  if(r()<.13){for(let i=0;i<U_/7.5;i++)B(-U_/2+4+i*7.5,z+(r()-.5)*5,2.3+r()*1.5,2.3,4.5,'tree');if(r()<.6)B((r()-.5)*U_*.5,z,U_*.2,3,5,'wall');continue;}
  const hr=(9.5+r()*8.5)*hood;
  while(x<U_/2-3){const pal=r()<.09,w=Math.min(pal?24+r()*18:6.5+r()*7,U_/2-x),a=w/2;if(w<4)break;const cx=x+a;x+=w+(r()<.14?2.8:.1);const q=r();
   if(pal)B(cx,z,a,rd*.38,hr*1.15,'pal');else if(q>.972)B(cx,z,Math.min(a,5),5,22+r()*11,'tow');else if(q>.955)B(cx,z,a,rd*.4,hr*1.2,'dome');
   else{const two=r()<.75;if(two){B(cx,z-rd*.225,a,rd*.215,hr*(.75+r()*.6),'h');B(cx,z+rd*.225,a,rd*.215,hr*(.75+r()*.6),'h');}else B(cx,z,a,rd*.42,hr*(.9+r()*.6),'h',r()<.4?1:0);}}}
 return o;}
const U4=96,V_4=TV/4;function build(list,lod,slab){const P=[],N=[],A=[],B=[],SN=[],I=[];
 const v=(p,n,u,h,id,t,H)=>{P.push(p[0],p[1],p[2]);N.push(n[0]*127,n[1]*127,n[2]*127,0);A.push(u,h);B.push(id,t,H);return P.length/3-1;};
 const quad=(a,b,c,d,n,us,hs,id,t,H)=>{const i=v(a,n,us[0],hs[0],id,t,H);v(b,n,us[1],hs[1],id,t,H);v(c,n,us[2],hs[2],id,t,H);v(d,n,us[3],hs[3],id,t,H);I.push(i,i+1,i+2,i,i+2,i+3);};
 const Y=[0,1,0];
 const box=(c,X,Z,a,b,h,id,t,y0=-1,topT=null)=>{const cn=[[-a,-b],[a,-b],[a,b],[-a,b]].map(([x,z])=>add(add(c,X,x),Z,z));const lo=cn.map(q=>add(q,Y,y0)),hi=cn.map(q=>add(q,Y,h));const ns=[mul(Z,-1),X,Z,mul(X,-1)],ln=[a*2,b*2,a*2,b*2];
  for(let i=0;i<4;i++){const j=(i+1)&3;quad(lo[i],lo[j],hi[j],hi[i],ns[i],[0,ln[i],ln[i],0],[y0,y0,h,h],id,t,h);}if(topT!==null)quad(hi[0],hi[1],hi[2],hi[3],Y,[0,a*2,a*2,0],[0,0,b*2,b*2],id,topT,h);};
 const gable=(c,X,Z,a,b,h,rh,id,t,wall=0)=>{const ov=lod<2?.5:0,A2=a+ov*.3,B2=b+ov;const e=[[-A2,-B2],[A2,-B2],[A2,B2],[-A2,B2]].map(([x,z])=>add(add(add(c,X,x),Z,z),Y,h));const r0=add(add(c,X,-A2),Y,h+rh),r1=add(add(c,X,A2),Y,h+rh),sl=Math.hypot(B2,rh);
  quad(e[0],e[1],r1,r0,nrm(add(mul(Y,B2),Z,-rh)),[0,a*2,a*2,0],[0,0,sl,sl],id,t,h);quad(e[2],e[3],r0,r1,nrm(add(mul(Y,B2),Z,rh)),[0,a*2,a*2,0],[0,0,sl,sl],id,t,h);
  let i=v(e[1],X,0,h,id,wall,h+rh);v(e[2],X,b*2,h,id,wall,h+rh);v(r1,X,b,h+rh,id,wall,h+rh);I.push(i,i+1,i+2);const nx=mul(X,-1);i=v(e[3],nx,0,h,id,wall,h+rh);v(e[0],nx,b*2,h,id,wall,h+rh);v(r0,nx,b,h+rh,id,wall,h+rh);I.push(i,i+1,i+2);};
 const spire=(c,X,Z,a,h0,h1,id,t,k=4)=>{const tip=add(c,Y,h1),s=a*1.414;for(let i=0;i<k;i++){const q=(i/k)*6.2832+.785,w=((i+1)/k)*6.2832+.785,m=(q+w)/2;const p=add(add(add(c,X,Math.cos(q)*s),Z,Math.sin(q)*s),Y,h0),p2=add(add(add(c,X,Math.cos(w)*s),Z,Math.sin(w)*s),Y,h0);const n=nrm(add(add(mul(X,Math.cos(m)),Z,Math.sin(m)),Y,.3));const j=v(p,n,0,0,id,t,h0);v(p2,n,a*2,0,id,t,h0);v(tip,n,a,h1-h0,id,t,h0);I.push(j,j+1,j+2);}};
 const dome=(c,X,Z,a,h0,id,t,K=10,R=5)=>{let pr=null;for(let j=0;j<=R;j++){const f=j/R*1.5708,row=[];for(let i=0;i<=K;i++){const q=i/K*6.2832;const n=nrm(add(add(mul(X,Math.cos(q)*Math.cos(f)),Z,Math.sin(q)*Math.cos(f)),Y,Math.sin(f)));row.push(v(add(add(c,Y,h0),n,a),n,q*a,f*a,id,t,h0));}if(pr)for(let i=0;i<K;i++)I.push(pr[i],pr[i+1],row[i+1],pr[i],row[i+1],row[i]);pr=row;}spire(add(c,Y,h0+a*.9),X,Z,a*.09,0,a*.9,id,2);};
 slab(v,I);
 const X0=[1,0,0],Z0=[0,0,1];
 if(lod===5){for(const sg of[-1,1]){const q=list.filter(b=>b.k!=='tree'&&(b.z>0?1:-1)===sg);if(!q.length)continue;let h=0;for(const b of q)h+=b.h;h=h/q.length*(1.15+.25*sg*(q[0].q-.5));const xs=q.map(b=>b.x),x0=Math.min(...xs)-4,x1=Math.max(...xs)+4;box([(x0+x1)/2,0,sg*V_4],X0,Z0,(x1-x0)/2,V_4*.72,h,q[0].id,0,-1,11);}}
 else if(lod===4){const g=[[],[],[],[],[],[]];for(const b of list)if(b.k!=='tree')g[(b.z>0?3:0)+(b.x<-U4/6?0:b.x<U4/6?1:2)].push(b);for(const q of g){if(!q.length)continue;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,h=0;for(const b of q){x0=Math.min(x0,b.x-b.a);x1=Math.max(x1,b.x+b.a);z0=Math.min(z0,b.z-b.b);z1=Math.max(z1,b.z+b.b);h+=b.h;}h=h/q.length*1.2;const c=[(x0+x1)/2,0,(z0+z1)/2];box(c,X0,Z0,(x1-x0)/2,(z1-z0)/2,h,q[0].id,0,-1,11);const t=q.reduce((a,b)=>b.h>a.h?b:a);if(t.h>20)spire([t.x,0,t.z],X0,Z0,5,h,h+22,t.id,2);}}
 else if(lod===3){ // uzak: sıra sıra kütleler
  const g=new Map();for(const b of list){if(b.k==='tree')continue;if(b.k==='tow'||b.k==='cath'||b.k==='dome'){const c=[b.x,0,b.z],w=b.k==='tow'?b.a*.7:b.a;box(c,X0,Z0,w,b.b,b.h,b.id,0,-1,null);spire(c,X0,Z0,b.k==='tow'?w*1.1:b.b*.8,b.h,b.h+(b.k==='tow'?13:18),b.id,2);continue;}
   const key=Math.round(b.z/16.2)+'_'+Math.floor(b.x/24);const e=g.get(key)||g.set(key,{x0:1e9,x1:-1e9,z0:1e9,z1:-1e9,h:0,n:0,id:b.id,q:b.q}).get(key);e.x0=Math.min(e.x0,b.x-b.a);e.x1=Math.max(e.x1,b.x+b.a);e.z0=Math.min(e.z0,b.z-b.b);e.z1=Math.max(e.z1,b.z+b.b);e.h+=b.h;e.n++;}
  for(const e of g.values()){const c=[(e.x0+e.x1)/2,0,(e.z0+e.z1)/2],a=(e.x1-e.x0)/2,b=Math.min((e.z1-e.z0)/2,9),h=e.h/e.n;box(c,X0,Z0,a,b,h,e.id,0,-1,null);gable(c,X0,Z0,a,b,h,b*.6,e.id,11);}
 }else for(const b of list){const c=[b.x,0,b.z],id=b.id;let X=X0,Z=Z0,a=b.a,d=b.b;if(b.rot){X=Z0;Z=[-1,0,0];[a,d]=[d,a];}
  if(b.k==='tree'){if(lod===2){if(b.q<.5)continue;spire(c,X,Z,b.a*1.3,.2,6.5,id,5,3);continue;}const m=lod?5:7,s=b.a;spire([c[0],1.6,c[2]],X,Z,s*.8,s*.95,s*2.3,id,5,m);const p=[c[0],1.6+s*1.9,c[2]];spire(p,X,Z,s*.8,-s*.95,-s*1.9,id,5,m);continue;}
  if(b.k==='wall'){box(c,X,Z,a,d,b.h,id,3,-1,5);continue;}
  if(b.k==='tow'){const w=a*.62;box(c,X,Z,a,d,b.h*.4,id,0,-1,lod<2?1:11);box(c,X,Z,w,w,b.h,id,3,b.h*.4-1,null);if(!lod){box(c,X,Z,w*1.18,w*1.18,b.h+1.2,id,6,b.h-.4,1);}spire(c,X,Z,w*1.12,b.h,b.h+8+b.q*9,id,b.q2<.6?2:4,b.q2<.5||lod?4:8);continue;}
  if(b.k==='cath'){box(c,X,Z,a,d,b.h*.72,id,3,-1,null);gable(c,X,Z,a,d,b.h*.72,d*1.15,id,2,3);box(c,X,Z,d,a*.62,b.h*.68,id,3,-1,null);gable(c,Z,[-X[0],0,-X[2]],a*.62,d,b.h*.68,d*1.05,id,2,3);
   for(const s of[-1,1]){const p=[c[0]+a*.9,0,c[2]+s*d*.8];box(p,X,Z,3.4,3.4,b.h+9,id,3,-1,null);spire(p,X,Z,3.8,b.h+9,b.h+21,id,2,lod?4:8);}const m=[c[0],0,c[2]];box(m,X,Z,5.5,5.5,b.h+8,id,3,b.h*.6,null);spire(m,X,Z,6,b.h+8,b.h+24,id,4,lod?4:8);
   if(!lod)for(let i=0;i<7;i++)for(const s of[-1,1])box([c[0]-a+4+i*7,0,c[2]+s*(d+2)],X,Z,.8,2,b.h*.5,id,3,-1,1);continue;}
  if(b.k==='dome'){const R=Math.min(a,d)*.78;box(c,X,Z,a,d,b.h*.62,id,3,-1,1);box(c,X,Z,R*.86,R*.86,b.h*.86,id,3,b.h*.6,1);if(lod<2)dome(c,X,Z,R,b.h*.86,id,4,lod?7:12,lod?3:5);else spire(c,X,Z,R*.8,b.h*.86,b.h*.86+R*1.3,id,4);continue;}
  if(b.k==='pal'){box(c,X,Z,a,d,b.h,id,8,-1,null);gable(c,X,Z,a,d,b.h,d*.75,id,lod<2?2:12);if(lod<2){const n=lod?3:Math.round(a/5);for(let i=0;i<n;i++){const p=[c[0]+X[0]*((i+.5)/n-.5)*a*2,0,c[2]+X[2]*((i+.5)/n-.5)*a*2];for(const s of[-1,1])box([p[0]+Z[0]*s*d*.62,0,p[2]+Z[2]*s*d*.62],X,Z,1.1,1.2,b.h+d*.32+1.6,id,0,b.h,2);}for(const s of[-1,1]){const p=add(c,X,s*(a-2));box(p,X,Z,2.4,d*1.06,b.h+3,id,3,-1,null);spire(p,X,Z,2.8,b.h+3,b.h+10,id,2);}}continue;}
  const rt=b.q<.5?1:2;if(lod===2){box(c,X,Z,a,d,b.h,id,0,-1,null);gable(c,X,Z,a,d,b.h,d*.8,id,rt);continue;}
  box(c,X,Z,a,d,b.h,id,0,-1,null);const rh=d*(.75+b.q2*.75);gable(c,X,Z,a,d,b.h,rh,id,rt);
  if(!lod){const p=[c[0]+X[0]*(b.q2-.5)*a*1.4,0,c[2]+X[2]*(b.q2-.5)*a*1.4];box(p,X,Z,.5,.6,b.h+rh+1.3,id,6,b.h,6);if(b.q2<.55)box([c[0]+Z[0]*d*.55,0,c[2]+Z[2]*d*.55],X,Z,.8,.9,b.h+rh*.5+1.1,id,0,b.h,rt);if(b.q>.3&&b.q<.42)box([c[0]+Z[0]*(d+.5),0,c[2]+Z[2]*(d+.5)],X,Z,a*.8,.7,b.h*.45+.5,id,6,b.h*.45,5);}
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(N),4,true));g.setAttribute('aUV',new THREE.Float32BufferAttribute(A,2));g.setAttribute('aB',new THREE.Float32BufferAttribute(B,3));g.setIndex(I);return g;}
const flatSlab=(U_,V_)=>(v,I)=>{const a=U_/2+1.5,b=V_/2+.5,n=[0,1,0];const i=v([-a,0,-b],n,0,0,.5,7,0);v([a,0,-b],n,a*2,0,.5,7,0);v([a,0,b],n,a*2,b*2,.5,7,0);v([-a,0,b],n,0,b*2,.5,7,0);I.push(i,i+1,i+2,i,i+2,i+3);
 for(const s of[-1,1]){const m=[0,0,s];const j=v([-a,0,s*b],m,0,8,.5,3,8);v([a,0,s*b],m,a*2,8,.5,3,8);v([a,-9,s*b],m,a*2,-1,.5,3,8);v([-a,-9,s*b],m,0,-1,.5,3,8);I.push(j,j+1,j+2,j,j+2,j+3);}};
// köşe dolgusu: karenin çeyrek daire dışında kalan parçası (yerel orijin: iki kolun iç köşesi)
const webSlab=(v,I)=>{const n=[0,1,0],K=10;let pr=null;for(let i=0;i<=K;i++){const q=i/K*1.5708,i1=v([RF-RF*Math.cos(q),0,RF-RF*Math.sin(q)],n,q*60,0,.5,7,0),i0=v([0,0,0],n,0,40,.5,7,0);if(pr)I.push(pr[0],pr[1],i1);pr=[i0,i1];}};
const cityMat=()=>mat(/*glsl*/`
attribute vec2 aUV;attribute vec3 aB;varying vec3 vN,vW,vS;varying vec2 vU;varying vec3 vB;varying float vSh;
void main(){mat4 m=modelMatrix*instanceMatrix;vec4 w=m*vec4(position,1.);vW=w.xyz;vN=mat3(m)*normal.xyz;vS=m[1].xyz;vU=aUV;vB=vec3(fract(aB.x+dot(instanceMatrix[3].xyz,vec3(.0013,.0021,.0017))),aB.yz);
 vSh=latShadow(w.xyz+vS*30.,uSun);gl_Position=projectionMatrix*viewMatrix*w;}`,/*glsl*/`
varying vec3 vN,vW,vS;varying vec2 vU;varying vec3 vB;varying float vSh;
void main(){float dist=length(uEye-vW);float fa=1.-smoothstep(${(L*3.3).toFixed(1)},${(L*4.3).toFixed(1)},dist);if(fa<=.003)discard;vec3 n=normalize(vN),v=normalize(uEye-vW);if(dot(n,v)<0.)n=-n;float id=vB.x,t=vB.y,H=vB.z;float h1=h11(id*91.7),h2=h11(id*57.3+3.),h3=h11(id*33.1+7.);
 vec2 u=vU;float ld=step(9.,t);t-=ld*10.;float pal=step(7.5,t);if(pal>.5)t=0.;vec3 a;float em=0.,rough=.9,ao=1.;
 vec4 nz=texture2D(uNoise,u*.017+vec2(h1,h2)),nf=texture2D(uNoise,u*vec2(.05,.13)+h3);vec4 nb=texture2D(uNoise,vW.xz*.0011+vW.y*.0013);
 if(t<.5||(t>2.5&&t<3.5)){ // cephe: geniş fırça lekeleri, tepeye doğru ısınan renk
  float goth=max(step(2.5,t),pal);
  a=h1<.30?vec3(.52,.43,.30):h1<.52?vec3(.50,.46,.39):h1<.66?vec3(.47,.31,.19):h1<.78?vec3(.40,.24,.20):h1<.90?vec3(.29,.32,.32):vec3(.36,.38,.28);
  if(goth>.5)a=mix(vec3(.47,.42,.33),vec3(.36,.37,.36),h2);
  a*=.72+.42*h2;a*=.80+.42*nz.g;a=mix(a,a*vec3(.72,.80,.90),smoothstep(.45,.75,nf.r)*.5);
  float fh=mix(3.3,5.2,goth),wx=mix(2.2+h3,2.9,goth);vec2 c=vec2(u.x/wx,u.y/fh),f=fract(c),fw=fwidth(c)*1.2;float det=1.-smoothstep(.40,1.2,max(fw.x,fw.y));
  float ww=.23+.04*h2,dx=abs(f.x-.5),dy=abs(f.y-.50);float arch=goth*.35*smoothstep(.0,.25,dx)*step(.5,f.y);float wh=.33;
  float win=(1.-smoothstep(ww-fw.x*.5,ww+fw.x*.5,dx))*(1.-smoothstep(wh-fw.y*.5,wh+fw.y*.5,dy+arch));
  float fr=(1.-smoothstep(ww+.08-fw.x*.5,ww+.08+fw.x*.5,dx))*(1.-smoothstep(wh+.07-fw.y*.5,wh+.07+fw.y*.5,dy+arch))-win;
  float led=smoothstep(.90-fw.y*.5,.90+fw.y*.5,f.y),hs=h21(floor(c)+id*100.);
  vec3 wc=mix(vec3(.045,.06,.09),vec3(.12,.17,.22),hs);float ok=step(0.,u.y)*step(u.y,H-.8);
  vec3 b=mix(a,a*1.35,fr);b=mix(b,a*1.25,led*.7);b=mix(b,wc,win*.92);a=mix(mix(a,wc,.20),b,det);
  float lit=step(mix(.988,.80,uNight),hs);em=win*lit*ok*mix(.5,1.7,uNight)*mix(.35,1.,det);em+=(1.-det)*mix(.0,.10,uNight)*step(.62,hs);
  float hg=clamp(u.y/max(H,6.),0.,1.);ao*=.42+.58*smoothstep(0.,.9,hg);a*=mix(vec3(.80,.90,1.),vec3(1.10,1.03,.92),hg);
  float grn=smoothstep(.60,.72,nz.r)*step(.5,h3)*(1.-hg*.6);a=mix(a,vec3(.045,.085,.020),grn*.85);
 }else if(t<2.2){ // çatı
  vec3 r1=h2<.55?vec3(.40,.115,.055):h2<.8?vec3(.38,.19,.095):vec3(.25,.105,.085),r2=mix(vec3(.13,.155,.19),vec3(.28,.27,.26),h1);a=t<1.5?r1:r2;a*=.78+.45*h3;
  if(ld>.5){vec2 q=u/vec2(7.5+2.*h1,6.);float a2=h21(floor(q)+id*77.),a3=h21(floor(q)+id*31.+5.);vec2 ff=abs(fract(q)-.5);a=a2<.30?vec3(.36,.12,.065):a2<.55?mix(vec3(.13,.155,.19),vec3(.28,.27,.26),a3):a2<.90?mix(vec3(.52,.47,.38),vec3(.36,.36,.35),a3):vec3(.05,.09,.022);a*=.7+.5*a3;{vec2 fq=fwidth(q);float av=smoothstep(.30,.95,max(fq.x,fq.y));a*=mix(1.,mix(.45,.82,av),smoothstep(.36,.48,max(ff.x,ff.y))*(1.-av)+av);a=mix(a,mix(vec3(.24,.20,.165),vec3(.33,.24,.18),h2)*.95,av*.62);}em=step(.988-.12*uNight,a3)*mix(.2,.62,uNight)*.5;}
  else{float fw=fwidth(u.y);a*=mix(1.,.80+.28*sin(u.y*7.),1.-smoothstep(.15,.5,fw));}
  a*=.80+.40*nf.g;a=mix(a,a*vec3(1.25,1.15,1.),smoothstep(.55,.8,nz.g));a=mix(a,vec3(.06,.10,.025),smoothstep(.66,.8,nz.r)*.6);
 }else if(t<4.5){a=mix(vec3(.12,.27,.22),vec3(.16,.21,.27),step(.5,h1));a*=.75+.45*nf.g;rough=.6;}
 else if(t<5.5){a=mix(vec3(.030,.070,.016),vec3(.085,.150,.030),nf.g*.6+h1*.4);}
 else if(t<6.5){a=vec3(.30,.19,.13)*(.6+.6*h2);}
 else{ // sokak ve bahçe şeritleri
  vec4 ns=texture2D(uNoise,vW.xz*.009+vW.y*.011);a=mix(vec3(.17,.165,.155),vec3(.30,.27,.21),ns.g);a=mix(a,vec3(.050,.095,.024),smoothstep(.46,.56,ns.r));ao=.55;em=smoothstep(.62,.8,nf.g)*uNight*.35;}
 a*=mix(vec3(.88,.95,1.06),vec3(1.10,1.02,.90),smoothstep(.35,.65,nb.r)); // mahalle ölçeğinde renk lekeleri
 float farw=smoothstep(500.,2200.,dist);ao=mix(ao,ao*.55+.45,farw*.7);vec3 sn=normalize(vS);float open=smoothstep(-.10,.16,dot(sn,uSun));
 vec3 c=light(a,n,v,rough,vSh*open,ao);c+=a*uSunCol*vSh*open*farw*(.45-.40*uNight)*(.35+.65*step(.5,h11(id*71.3+t)));c*=mix(1.,.72+.56*h2,farw);
 c+=a*uSunCol*.055*ao*max(-sn.y,0.)*vec3(.9,1.,.75); // çayırdan seken ışık
 c+=em*mix(.62,1.5,uNight)*mix(vec3(1.,.86,.62),mix(vec3(1.,.60,.22),vec3(1.,.82,.55),step(.82,h3)),.6);
 gl_FragColor=vec4(haze(c,vW),fa);}`,{},{side:THREE.DoubleSide,transparent:true,depthWrite:true,blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor});
export class City{
 constructor(scene){this.mat=cityMat();this.im=[];this.q=DEV.lo?.55:1;const bl=l=>DEV.lo?l+1:l; // telefonda her kademe bir kaba model kullanır

  // --- bir düğümün karoları: konum, eksenler, sınıf
  const ax=[[1,0,0],[0,1,0],[0,0,1]],T=[];
  for(let a=0;a<3;a++)for(const sa of[-1,1])for(let k=1;k<3;k++){const b=(a+k)%3,c=3-a-b;for(const sb of[-1,1])for(let i=0;i<NU;i++)for(let j=0;j<NV;j++){const X=mul(ax[a],sa),Y=mul(ax[b],sb),Z=ax[c];T.push({p:add(add(mul(X,D0+(i+.5)*TU),Y,W0),Z,(j-1)*TV),X,Y,Z,w:0});}}
  for(let a=0;a<3;a++){const b=(a+1)%3,c=(a+2)%3;for(const sa of[-1,1])for(const sb of[-1,1]){const A_=mul(ax[a],sa),B_=mul(ax[b],sb),Z=ax[c],C=add(mul(A_,D0),B_,D0);
   for(let i=0;i<NARC;i++){const q=(i+.5)/NARC*1.5708,Y=add(mul(A_,Math.cos(q)),B_,Math.sin(q)),X=add(mul(A_,-Math.sin(q)),B_,Math.cos(q));for(let j=0;j<NV;j++)T.push({p:add(add(C,Y,-RF*Math.cos(.785/NARC)),Z,(j-1)*TV),X,Y,Z,w:0});}
   for(const sc of[-1,1])T.push({p:add(add(mul(A_,W0),B_,W0),mul(Z,sc),W0),X:A_,Y:mul(Z,sc),Z:B_,w:1});}}
  this.nT=T.length;const F=(k,n)=>new Float32Array(n);this.T=T;this.TM=new Float32Array(T.length*16);T.forEach((t,i)=>{const o=i*16;this.TM.set([...t.X,0,...t.Y,0,...t.Z,0,...t.p,1],o);});
  this.TC=new Float32Array(T.length*3);T.forEach((t,i)=>{const c=t.w?add(add(t.p,t.X,RF*.3),t.Z,RF*.3):t.p;this.TC.set(c,i*3);});
  // --- geometriler [lod][tür]; son tür köşe dolgusu
  const cap=[90,420,1500,2600,9000];this.cap=cap;for(let l=0;l<5;l++)for(let k=0;k<=KINDS;k++){let g;if(l>2&&k<KINDS&&k%3){this.im.push(null);continue;}if(k<KINDS)g=build(layout(17+k*31,k,TU,TV),bl(l),flatSlab(TU,TV));else{const ins=(x,z)=>Math.hypot(RF/2-x,RF/2-z)>RF+9&&x>-RF/2+4&&z>-RF/2+4;const li=layout(777,0,RF,RF,ins).map(b=>({...b,x:b.x+RF/2,z:b.z+RF/2,a:Math.min(b.a,8),b:Math.min(b.b,8)}));g=build(li,bl(l),webSlab);}
   const m=new THREE.InstancedMesh(g,this.mat,cap[l]);m.count=0;m.frustumCulled=false;m.renderOrder=-l;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(m);this.im.push(m);}
  // dipteki şehrin zemini: karoların altındaki sokak düzlemi
  {const g=new THREE.PlaneGeometry(1,1,1,24);g.rotateX(-Math.PI/2);this.fu={uYB:{value:0}};this.fm=new THREE.Mesh(g,mat(`uniform float uYB;varying vec3 vW;void main(){vec3 p=vec3(position.x*11000.+uEye.x,0.,position.z*11000.+uEye.z);p.y=uYB-${FSL.toFixed(3)}*max(-p.z-${BOT.toFixed(1)},0.)-5.;vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,`varying vec3 vW;void main(){vec4 a=texture2D(uNoise,vW.xz*.004),b=texture2D(uNoise,vW.xz*.021);vec3 c=mix(vec3(.24,.22,.18),vec3(.38,.33,.25),b.g);c=mix(c,vec3(.060,.125,.030),smoothstep(.48,.58,a.r*.6+b.r*.4));vec3 v=normalize(uEye-vW);gl_FragColor=vec4(haze(light(c,vec3(0.,1.,0.),v,.95,1.,.8),vW),1.);}`,this.fu));this.fm.frustumCulled=false;this.fm.visible=false;this.fm.renderOrder=-8;scene.add(this.fm);}
  this.pm=new THREE.Matrix4();this.lp=new THREE.Vector3(1e9);this.ld=new THREE.Vector3();this.cd=new THREE.Vector3();this.lf=0;this.st=[0,0,0,0];}
 // karo listesi yalnız kamera yeterince hareket edince yenilenir; görüş konisi paylı tutulur
 update(cam,P,floor=false){const e=cam.position;if(floor!==this.fl0||P!==this.P0){this.fl0=floor;this.P0=P;this.lf=0;}this.fm.visible=floor;if(floor)this.fu.uYB.value=P.YB;cam.getWorldDirection(this.cd);if(e.distanceToSquared(this.lp)<64&&this.cd.dot(this.ld)>.9986&&Math.abs(cam.fov-this.lf)<2.5)return;this.lp.copy(e);this.ld.copy(this.cd);this.lf=cam.fov;
  const d=this.cd,th=Math.tan(cam.fov*.00872665)*Math.hypot(1,cam.aspect),cA=Math.cos(Math.min(1.5,Math.atan(th)+.07)),sA=Math.sqrt(1-cA*cA);
  const R=4,cx=Math.round(e.x/L),cy=Math.round(e.y/L),cz=Math.round((e.z-ZO)/L),n=new Int32Array(this.im.length),TM=this.TM,TC=this.TC,nT=this.nT,T=this.T;
  const nodes=[];const cone=(x,y,z,r)=>{const a=x*d.x+y*d.y+z*d.z;if(a<-r)return false;const q=Math.sqrt(Math.max(x*x+y*y+z*z-a*a,0));return q*cA-a*sA<r;};
  for(let i=-R;i<=R;i++)for(let j=-3;j<=3;j++)for(let k=-R;k<=R;k++){const X=(cx+i)*L-e.x,Y=(cy+j)*L-e.y,Z=(cz+k)*L+ZO-e.z,D=Math.hypot(X,Y,Z);if(D>L*4.3||!cone(X,Y,Z,L*.56)||(floor&&Y+e.y<P.YB+300))continue;nodes.push([D,X,Y,Z,((cx+i)*73856093^(cy+j)*19349663^(cz+k)*83492791)>>>0]);}
  nodes.sort((a,b)=>a[0]-b[0]);const l0=430*this.q,l1=1150*this.q,l2=2500*this.q,l3=4300*this.q,KN=KINDS+1;
  for(const[,X,Y,Z,h]of nodes)for(let t=0;t<nT;t++){const o=t*16,c=t*3,x=X+TC[c],y=Y+TC[c+1],z=Z+TC[c+2];const D=Math.sqrt(x*x+y*y+z*z);
   // arkası dönük karo: bina boyu payıyla ele
   if(x*TM[o+4]+y*TM[o+5]+z*TM[o+6]>45+D*.03)continue;if(!cone(x,y,z,T[t].w?170:88))continue;
   let l=D<l0?0:D<l1?1:D<l2?2:D<l3?3:4;let q=(h+Math.imul(t+1,0x9E3779B1))|0;q=Math.imul(q^(q>>>16),0x85EBCA6B);q=Math.imul(q^(q>>>13),0xC2B2AE35);q=(q^(q>>>16))>>>0;const k=T[t].w?KINDS:(q%100<3?8:q%100<8?9:(q>>>8)%8);const K=l=>l>2&&k<KINDS?k-k%3:k;let b=l*KN+K(l);while(l<4&&n[b]>=this.cap[l]){l++;b=l*KN+K(l);}if(n[b]>=this.cap[l])continue;
   const m=this.im[b].instanceMatrix.array,p=n[b]++*16;const f=!T[t].w&&(q>>>20)&1?-1:1; // 180° çevir
   for(let i=0;i<3;i++){m[p+i]=TM[o+i]*f;m[p+4+i]=TM[o+4+i];m[p+8+i]=TM[o+8+i]*f;}m[p+3]=m[p+7]=m[p+11]=0;m[p+12]=X+e.x+TM[o+12];m[p+13]=Y+e.y+TM[o+13];m[p+14]=Z+e.z+TM[o+14];m[p+15]=1;}
  if(floor){const G=96,Rm=4700,emit=(l,k,x,y,z,X,Y_,Z_,D)=>{const K=l>2?k-k%3:k;let b=l*KN+K;while(l<4&&n[b]>=this.cap[l]){l++;b=l*KN+(l>2?k-k%3:k);}if(n[b]>=this.cap[l])return;const m=this.im[b].instanceMatrix.array,p=n[b]++*16;m[p]=X[0];m[p+1]=X[1];m[p+2]=X[2];m[p+3]=0;m[p+4]=Y_[0];m[p+5]=Y_[1];m[p+6]=Y_[2];m[p+7]=0;m[p+8]=Z_[0];m[p+9]=Z_[1];m[p+10]=Z_[2];m[p+11]=0;m[p+12]=x;m[p+13]=y;m[p+14]=z;m[p+15]=1;};
   const lod=D=>D<l0?0:D<l1?1:D<l2?2:D<l3?3:4,hs=(a,b)=>{let q=(Math.imul(a,73856093)^Math.imul(b,19349663))|0;q=Math.imul(q^(q>>>16),0x85EBCA6B);q=Math.imul(q^(q>>>13),0xC2B2AE35);return(q^(q>>>16))>>>0;},md=v=>Math.abs(((v+L*.5)%L+L)%L-L*.5);
   const i0=Math.round(e.x/G),k0=Math.round(e.z/G),N=Math.ceil(Rm/G),t=[];for(let i=-N;i<=N;i++)for(let k=-N;k<=N;k++){const x=(i0+i)*G,z=(k0+k)*G,dx=x-e.x,dz=z-e.z;if(dx*dx+dz*dz>Rm*Rm)continue;const s=-z,y=P.floorY(s),dy=y-e.y;if(!cone(dx,dy+10,dz,84))continue;if(md(x)<W0+34&&md(z-ZO)<W0+34)continue;if(s>BOT-(P.hy?225:420)){const c=Math.abs(x-P.at(P.X,Math.max(0,s)));if(c<(s<BOT-30?118:112)&&s<e.z*-1+455)continue;}t.push([Math.sqrt(dx*dx+dy*dy+dz*dz),x,y-.4,z,hs(i0+i,k0+k)]);}
   t.sort((a,b)=>a[0]-b[0]);const A=[[1,0,0],[0,0,1]],U=[0,1,0];for(const[D,x,y,z,q]of t){const k=q%100<3?8:q%100<8?9:(q>>>8)%8,f=(q>>>20)&1?-1:1,w=(q>>>21)&1,X=A[w].map(v=>v*f),Zz=w?[-f,0,0]:[0,0,f];emit(lod(D),k,x,y,z,X,U,Zz,D);}
   // sütunlar zemine kadar iner
   const jt=Math.ceil((P.YB+300)/L),yt=jt*L-L/2;for(let i=-3;i<=3;i++)for(let k=-3;k<=3;k++){const cxw=(cx+i)*L,czw=(cz+k)*L+ZO;if(Math.hypot(cxw-e.x,czw-e.z)>L*3.2)continue;const fy=P.floorY(-czw)-60;for(let r=0,y=yt-TU/2;y>fy;r++,y-=TU)for(let a=0;a<4;a++){const Y_=[[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]][a],Z_=a<2?[0,0,1]:[1,0,0];for(let j=0;j<NV;j++){const x=cxw+Y_[0]*W0+Z_[0]*(j-1)*TV,z=czw+Y_[2]*W0+Z_[2]*(j-1)*TV,dx=x-e.x,dy=y-e.y,dz=z-e.z,D=Math.hypot(dx,dy,dz);if(dx*Y_[0]+dz*Y_[2]>45||!cone(dx,dy,dz,88))continue;const q=hs(i+cx+r*31+a*7,k+cz+j*13+r);emit(lod(D),q%100<8?9:(q>>>8)%8,x,y,z,[0,-1,0],Y_,Z_,D);}}}
  }
  const w1=!this.w1;this.w1=1;this.im.forEach((im,i)=>{if(!im)return;if(w1&&!n[i])n[i]=1;im.count=n[i];im.visible=n[i]>0;if(n[i]){im.instanceMatrix.clearUpdateRanges();im.instanceMatrix.addUpdateRange(0,n[i]*16);im.instanceMatrix.needsUpdate=true;}});
  this.st=[0,1,2,3,4].map(l=>{let s=0;for(let k=0;k<KN;k++)s+=n[l*KN+k];return s;});}
}
