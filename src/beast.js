import * as THREE from 'three';
import {rng,col,cap,ell,sdfMesh,noise,sstep,lerp,clamp,DEV} from './util.js';
import {mat,U} from './glsl.js';
import {HD,C0,BOT} from './path.js';
import {scatterModels} from './models.js';
// Dağın kendisi olan yaratık. Sırtı patikanın zeminidir (path.js); burada başı, boynu, bacakları ve uzaktan görünen gövdesi var.
export const S=HD.S; // başın boyu (m)
const skin=(disp)=>mat(/*glsl*/`attribute vec3 aL,aLn;attribute vec4 aCol;attribute float aTr;varying float vTr;varying vec3 vN,vW,vL,vLn;varying vec4 vC;varying float vS;
void main(){vec4 w=modelMatrix*vec4(position,1.);${disp?'vec3 wb=w.xyz;wb.z=-clamp(-w.z,uBn.x+1.,uBst.y-1.);w.y+=beast(wb)*(uBst.z>0.?1.:1.-smoothstep(uBst.y,uBst.y+420.,-w.z));':''}vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vL=aL;vLn=aLn;vC=aCol;vTr=aTr;vS=latShadow(w.xyz+vec3(0.,6.,0.),uSun);gl_Position=projectionMatrix*viewMatrix*w;}`,/*glsl*/`
varying float vTr;varying vec3 vN,vW,vL,vLn;varying vec4 vC;varying float vS;
vec4 tri(vec3 p,vec3 w,float k){float a=k*171.;mat2 m=mat2(cos(a),sin(a),-sin(a),cos(a))*k;return texture2D(uNoise,m*p.zy)*w.x+texture2D(uNoise,m*p.xz)*w.y+texture2D(uNoise,m*p.xy)*w.z;}
void main(){vec3 n=normalize(vN);vec3 v=normalize(uEye-vW);float dist=length(uEye-vW);vec3 tw=pow(abs(normalize(vLn)),vec3(3.));tw/=tw.x+tw.y+tw.z;
 vec4 a0=tri(vL,tw,.0031),a1=tri(vL+(a0.rgb-.5)*12.,tw,.0117);vec4 a2=mix(tri(vL+(a1.gbr-.5)*2.5,tw,.057),vec4(.5),smoothstep(500.,2600.,dist)*.85),a3=tri(vL,tw,.37);vec4 a4=tri(vL,tw,1.9);float n4=1.-smoothstep(12.,90.,dist);float nr=1.-smoothstep(60.,420.,dist);
 float cr=smoothstep(.60,.86,a0.a+(a1.g-.5)*.16),cr2=smoothstep(.58,.84,a1.a+(a2.g-.5)*.2);
 vec3 hd=mix(vec3(.082,.085,.068),vec3(.225,.202,.155),smoothstep(.25,.75,a1.g*.55+a2.g*.45))*vC.rgb;hd*=.72+.5*a2.g;hd*=mix(1.,.74+.5*a3.g,nr);hd=mix(hd,hd*vec3(.78,1.10,.76),smoothstep(.45,.65,a1.r)*.7);
 hd*=1.-.55*cr2*(1.-smoothstep(700.,2200.,dist));hd=mix(hd,vec3(.026,.028,.022),cr*.85);
 // sırtı ve başı toprak tutmuş: üste bakan yerler çayır ve orman
 float up=smoothstep(.30,.62,n.y+(a1.r-.5)*.5+(a0.g-.5)*.35)*vC.a;vec3 g=mix(vec3(.022,.054,.016),vec3(.085,.135,.036),smoothstep(.25,.75,a1.r*.5+a2.g*.5));g=mix(g,vec3(.150,.170,.050),smoothstep(.6,.85,a0.r*.6+a2.r*.4)*.6);g=mix(g,vec3(.016,.046,.014)*(.6+.9*a3.g),smoothstep(.44,.58,a0.r*.4+a1.g*.6)*.85);g*=.7+.6*mix(.5,a3.b,nr);g*=mix(1.,.45+1.1*a4.g,n4);hd*=mix(1.,.6+.8*a4.g,n4);g=mix(g,vec3(.075,.150,.024)*(.55+.9*a4.b),n4*.55);
 vec3 a=mix(hd,g,up);if(vTr<90.&&uBn.y<-6.){float te=abs(vTr)-1.5+(a2.g-.5)*2.6+(a3.g-.5)*1.4;a=mix(a,vec3(.42,.245,.105)*(.75+.5*a3.g),smoothstep(.7,-.4,te)*smoothstep(-6.,-26.,uBn.y));}float drip=smoothstep(.55,.75,texture2D(uNoise,vec2(vL.x+vL.z,vL.y*.12)*.03).g)*smoothstep(-.35,.2,n.y)*(1.-up)*vC.a;a=mix(a,vec3(.05,.085,.03),drip*.7);
 vec3 bn=(vec3(a2.r,a2.g,a2.a)-.5)*.75+(vec3(a3.r,a3.g,a3.a)-.5)*.5*nr-vec3(0.,cr*.3,0.);n=normalize(n+bn);
 vec3 c=light(a,n,v,.9,vS,(.62+.38*smoothstep(-.6,.5,n.y))*(1.-.35*cr2));gl_FragColor=vec4(haze(c,vW),1.);}`,{},{side:THREE.DoubleSide});
const withL=(g,k,tr)=>{{const p=g.attributes.position,a=new Float32Array(p.count);for(let i=0;i<p.count;i++)a[i]=tr&&p.getY(i)>.02+Math.max(0,-p.getZ(i))*.1&&g.attributes.normal.getY(i)>.2?p.getX(i)*k:99;g.setAttribute('aTr',new THREE.BufferAttribute(a,1));}const p=g.attributes.position,a=new Float32Array(p.count*3);for(let i=0;i<a.length;i++)a[i]=p.array[i]*k;g.setAttribute('aL',new THREE.BufferAttribute(a,3));g.setAttribute('aLn',new THREE.BufferAttribute(g.attributes.normal.array.slice(),3));return g;};
const EY=[.262,.118,.150],ER=.072;
export function headGeo(){const H=col('#fff6e6'),D=col('#b9b2a2'),B=col('#e9dcc0');H.k=D.k=1;const M=(q,r)=>{q.rough=r;return q;};
 const p=[ell([0,.10,-.12],[.300,.250,.40],H,.12),ell([0,.02,.20],[.240,.190,.34],H,.12),cap([0,-.02,.28],[0,-.055,.52],.165,.105,H,.12),cap([0,.10,.10],[0,.045,.50],.085,.050,H,.09),ell([0,-.09,-.30],[.25,.24,.26],H,.12)];
 for(const s of[-1,1]){p.push(cap([s*.115,.235,.34],[s*.285,.255,.02],.050,.075,H,.06),cap([s*.285,.255,.02],[s*.33,.225,-.26],.075,.060,H,.07),cap([s*.21,-.02,.30],[s*.30,-.03,.02],.055,.085,H,.07),cap([s*.115,.05,.50],[s*.10,.02,.56],.040,.030,D,.04));
  // kırık, kaya gibi boynuzlar
  p.push(M(cap([s*.235,.29,-.22],[s*.40,.43,-.42],.070,.050,B,.05),.35),M(cap([s*.40,.43,-.42],[s*.46,.62,-.50],.050,.026,B,.02),.35),M(cap([s*.17,.33,-.10],[s*.235,.46,-.17],.045,.022,B,.03),.35),M(cap([s*.30,.18,-.44],[s*.47,.20,-.62],.055,.028,B,.03),.35));}
 for(let i=0;i<4;i++)for(const s of[-1,1])p.push(M(cap([s*(.135+.012*i),.27-i*.03,-.06-i*.11],[s*(.175+.02*i),.355+.025*(i%2)-i*.03,-.12-i*.11],.040,.013,B,.03),.35));
 const g=sdfMesh(p,DEV.lo?.019:.0135,{rough:1,pad:.05,disp:(x,y,z)=>{const ax=Math.abs(x);let d=0;const r=Math.hypot((ax-EY[0]-.045)*.8,(y-EY[1])*1.15,z-EY[2]);d+=.085*Math.exp(-r*r/.0052);
  d+=.020*Math.exp(-Math.pow((y+.115+.10*(z-.3))/.016,2))*sstep(.06,.2,z);const nz=Math.hypot(ax-.052,y-.028,z-.615);d+=.05*Math.exp(-nz*nz/.0007);
  return d+.013*Math.exp(-ax*ax/.0026)*sstep(-.05,.02,y)+.030*(noise(x*6+9+z*3,y*6+z*5)-.5)+.013*(noise(x*17+z*9,y*17+z*13)-.5)+.012*Math.sin(z*46+3*noise(x*5,y*5))*sstep(.0,.3,z)*sstep(.10,.2,y);}});
 return withL(g,S,1);}
function jawGeo(){const H=col('#d9d0bd'),V=col('#7c8a5c'),r=rng(31),p=[cap([0,-.235,-.16],[0,-.215,.44],.150,.085,H,.10),cap([-.13,-.22,-.16],[-.05,-.20,.40],.085,.050,H,.08),cap([.13,-.22,-.16],[.05,-.20,.40],.085,.050,H,.08)];
 // sarkan kökler, sakal gibi
 for(let i=0;i<26;i++){const x=(r()-.5)*.30,z=-.14+r()*.56,l=.07+r()*.20,q={...cap([x,-.27,z],[x+(r()-.5)*.05,-.29-l,z-.03-r()*.05],.0135,.004,V,.012)};q.rough=.25;p.push(q);}
 return withL(sdfMesh(p,DEV.lo?.016:.0115,{rough:.3,pad:.04,disp:(x,y,z)=>.018*(noise(x*8+z*4,y*8+z*6)-.5)}),S);}
const eyeMat=()=>mat(/*glsl*/`varying vec3 vP,vW,vN;void main(){vP=normalize(position);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,/*glsl*/`
uniform vec3 uLook;uniform float uGlow;varying vec3 vP,vW,vN;void main(){vec3 n=normalize(vN),v=normalize(uEye-vW);vec3 L=normalize(uLook),R=normalize(cross(vec3(0.,1.,0.),L)),T=cross(L,R);vec3 q=normalize(vP);vec2 e=vec2(dot(q,R),dot(q,T));float r=length(e),f=step(0.,dot(q,L));
 float an=atan(e.y,e.x);float fb=texture2D(uNoise,vec2(an*.95,r*.35)).g,f2=texture2D(uNoise,vec2(an*2.2,r*.9)).b;float ir=smoothstep(.60,.56,r)*f;
 vec3 c=mix(vec3(.10,.075,.05),vec3(.20,.16,.10),texture2D(uNoise,q.xy*.8).g);vec3 i=mix(vec3(.95,.55,.10),vec3(.30,.36,.06),smoothstep(.18,.56,r+(fb-.5)*.22));i*=.55+.95*fb*f2+.35*f2;i=mix(i,vec3(1.,.80,.28),smoothstep(.30,.22,r)*.6);c=mix(c,i,ir);c*=1.-.75*smoothstep(.05,.0,abs(r-.585))*f;
 float pu=smoothstep(.055,.035,abs(e.y)-.030+.9*e.x*e.x*.35)*smoothstep(.40,.34,abs(e.x))*f;c=mix(c,vec3(.004),pu);
 vec3 h=normalize(uSun+v);float sp=pow(max(dot(n,h),0.),260.)*3.+pow(max(dot(reflect(-v,n),normalize(vec3(.3,.8,.5))),0.),60.)*.35;vec3 l=light(c,n,v,.25,uVis,.8)+c*uGlow*(.35+.65*ir)+uSunCol*sp*.5;gl_FragColor=vec4(haze(l,vW),1.);}`,{uLook:{value:new THREE.Vector3(0,0,1)},uGlow:{value:.5}});
// yarıçapı R olan gövde, eğim ne olursa olsun çizginin altında kalsın
const under=(P,s,R,m)=>{let y=1e9;for(let i=-4;i<=4;i++){const t=i*.24*R;y=Math.min(y,P.lineY(s+t)-Math.sqrt(Math.max(0,R*R-t*t)));}return y-R*.05-m;};
class Tube{constructor(m,nu,nv){this.nu=nu;this.nv=nv;const n=(nu+1)*(nv+1),g=this.g=new THREE.BufferGeometry();for(const[k,s]of[['position',3],['normal',3],['aL',3],['aLn',3],['aTr',1],['aCol',4]]){const a=new THREE.BufferAttribute(new Float32Array(n*s),s);if(k!=='aCol')a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,a);}const I=[];for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*(nv+1)+j,b=a+1,c=a+nv+1,d=c+1;I.push(a,c,b,b,c,d);}g.setIndex(I);this.m=new THREE.Mesh(g,m);this.m.frustumCulled=false;this.T=new THREE.Vector3();this.N=new THREE.Vector3();this.B=new THREE.Vector3();this.p=new THREE.Vector3();}
 // p0..p3 Bezier; rad(u,q) yarıçap; moss: üst yüz toprak tutar mı
 set(p0,p1,p2,p3,rad,moss,seed){this.path((u,p,T)=>{const v=1-u,a=v*v*v,b=3*v*v*u,c=3*v*u*u,d=u*u*u,e=3*v*v,f=6*v*u,h=3*u*u;p.set(p0.x*a+p1.x*b+p2.x*c+p3.x*d,p0.y*a+p1.y*b+p2.y*c+p3.y*d,p0.z*a+p1.z*b+p2.z*c+p3.z*d);T.set((p1.x-p0.x)*e+(p2.x-p1.x)*f+(p3.x-p2.x)*h,(p1.y-p0.y)*e+(p2.y-p1.y)*f+(p3.y-p2.y)*h,(p1.z-p0.z)*e+(p2.z-p1.z)*f+(p3.z-p2.z)*h);},rad,moss,seed);}
 path(at,rad,moss,seed,big=.16,fine=.09,mf=null){const{nu,nv,g,T,N,B,p}=this,P=g.attributes.position.array,Q=g.attributes.normal.array,A=g.attributes.aL.array,An=g.attributes.aLn.array,Tr=g.attributes.aTr.array,C=g.attributes.aCol.array;let len=0,px=0,py=0,pz=0;
  for(let i=0;i<=nu;i++){const u=i/nu;at(u,p,T);T.normalize();
   if(i)len+=Math.hypot(p.x-px,p.y-py,p.z-pz);px=p.x;py=p.y;pz=p.z;B.set(1,0,0).addScaledVector(T,-T.x).normalize();N.crossVectors(T,B).normalize();
   for(let j=0;j<=nv;j++){const q=(j%nv)/nv*6.2832,cq=Math.cos(q),sq=Math.sin(q),r=rad(u,q)*(1+big*(noise(cq*1.8+seed+4,sq*1.8+u*7+4)-.5)+fine*(noise(cq*5+seed+9,sq*5+u*24+9)-.5)),k=i*(nv+1)+j;const nx=B.x*cq+N.x*sq,ny=B.y*cq+N.y*sq,nz=B.z*cq+N.z*sq;P[k*3]=p.x+nx*r;P[k*3+1]=p.y+ny*r;P[k*3+2]=p.z+nz*r;Q[k*3]=nx;Q[k*3+1]=ny;Q[k*3+2]=nz;A[k*3]=cq*75;A[k*3+1]=sq*75;A[k*3+2]=len+seed*131;An[k*3]=cq;An[k*3+1]=sq;An[k*3+2]=0;C[k*4]=C[k*4+1]=C[k*4+2]=1;C[k*4+3]=mf?mf(u):moss;Tr[k]=big<.12&&sq>.6?cq*r:99;}}
  for(const k of['position','normal','aL','aLn','aTr','aCol'])g.attributes[k].needsUpdate=true;}}
const v3=(x,y,z)=>new THREE.Vector3(x,y,z);
export class Beast{
 constructor(scene){this.scene=scene;const m=this.sk=skin(false);this.root=new THREE.Group();scene.add(this.root);
  this.head=new THREE.Group();const hg=headGeo();this.head.add(new THREE.Mesh(hg,m));this.jaw=new THREE.Mesh(jawGeo(),m);this.jp=new THREE.Group();this.jp.position.set(0,-.12,-.22);this.jaw.position.set(0,.12,.22);this.jp.add(this.jaw);this.head.add(this.jp);
  this.eyes=[];for(const s of[1,-1]){const g=new THREE.Group();g.position.set(s*EY[0],EY[1],EY[2]);g.rotation.y=s*.98;const em=eyeMat(),e=new THREE.Mesh(new THREE.SphereGeometry(ER,40,28),em);g.add(e);const lid=(up)=>{const q=new THREE.SphereGeometry(ER*1.09,30,12,0,6.2832,0,1.5708);if(!up)q.rotateX(3.1416);const c=new Float32Array(q.attributes.position.count*4).fill(1);for(let i=3;i<c.length;i+=4)c[i]=.25;q.setAttribute('aCol',new THREE.BufferAttribute(c,4));withL(q,S);const w=new THREE.Mesh(q,m);g.add(w);return w;};const U_=lid(true),D_=lid(false);this.eyes.push({g,e,em,U:U_,D:D_,s});this.head.add(g);}
  this.head.scale.setScalar(S);this.root.add(this.head);
  // başın üstündeki orman
  {const SM=scatterModels(false),r=rng(8),pos=hg.attributes.position,nor=hg.attributes.normal,L=[];for(let i=0;i<9000&&L.length<150;i++){const k=Math.floor(r()*pos.count);if(nor.getY(k)<.80||pos.getY(k)<.10||Math.abs(pos.getX(k))<.085)continue;L.push(k);}
   for(const[t,f]of[['treeL',0],['pineL',1]]){const g=SM[t].geo.clone(),n=L.filter((_,i)=>i%2===f),im=new THREE.InstancedMesh(g,SM[t].mat,n.length);const q=new THREE.Quaternion(),e=new THREE.Euler(),M4=new THREE.Matrix4(),a=new Float32Array(n.length*4);n.forEach((k,i)=>{e.set(0,r()*6.28,0);q.setFromEuler(e);const z=(.9+r()*.9)/S;M4.compose(v3(pos.getX(k),pos.getY(k)-.004,pos.getZ(k)),q,v3(z,z,z));im.setMatrixAt(i,M4);a[i*4]=.75+r()*.5;});g.setAttribute('aInst',new THREE.InstancedBufferAttribute(a,4));im.frustumCulled=false;this.head.add(im);}}
  this.neck=new Tube(m,DEV.lo?26:46,DEV.lo?18:30);this.root.add(this.neck.m);this.legs=[0,1,2,3].map(()=>{const t=new Tube(m,18,DEV.lo?12:20);this.root.add(t.m);return t;});
  this.hm=skin(true);this.hull=null;this.pos=v3(0,0,0);this.dir=v3(0,0,1);this.eyeL=v3(0,0,1);this.open=1;this.jo=0;this.roar=0;this.blink=4;this.root.visible=false;}
 uy(P,s,R){const c=this.uc??=new Map(),k=Math.round(s*4);let y=c.get(k);if(y===undefined)c.set(k,y=under(P,s,R,2.5));return y;}
 build(P){this.path=P;this.uc=null;if(this.hull){this.scene.remove(this.hull,this.tail.m);this.hull.geometry.dispose();this.tail.g.dispose();}const b=P.bst,s0=b.ne+4,s1=b.t0?9000:b.b-6,DS=[-640,-470,-340,-240,-165,-110,-70,-40,-15,15,40,70,110,165,240,340,470,640],nr=Math.ceil((s1-s0)/28),rows=[];
  // profil, atlayış boşlukları yokmuş gibi okunur; böylece gövde arazinin kesik kenarına oturur
  const gp=P.gaps,flat=(s,x)=>{P.gaps=[];const h=P.HS(s,x);P.gaps=gp;return h;};
  const row=(s,dy,ds=0,kx=1,c=0)=>{const x0=P.at(P.X,s),l=P.lineY(s);if(b.t0)kx*=clamp(P.slimW(s)/620,.12,1)**.8;return DS.map(d=>{const v=Math.max(c,P.vd(s,Math.abs(d),x0+d)),h=flat(s,x0+d)-l;return[x0+d*kx,l+lerp(Math.min(-14,h)-16,h-1.2,v)+dy,-(s+ds),v];});};
  // göğüs: aşağı doğru şişip geri çekilir
  rows.push(row(s0,-1080,170,.45,1),row(s0,-670,60,.7,1),row(s0,-390,-25,.92,1),row(s0,-210,-72,1,1),row(s0,-105,-70,1,1),row(s0,-52,-57,1,1),row(s0,-22,-40,1,1),row(s0,-7,-26,1,1),row(s0,-1,-14,1,1),row(s0,0,-3,1,1));for(let i=0;i<=nr;i++)rows.push(row(lerp(s0,s1,i/nr),0));if(!b.end)rows.push(row(s1,0,4,1,1),row(s1,-1,16,1,1),row(s1,-10,32,1,1),row(s1,-50,52,1,1),row(s1,-170,50,1,1),row(s1,-700,-90,.7,1));
  const N=DS.length,p=[],I=[],C=[];rows.forEach(r=>r.forEach(q=>{p.push(q[0]+(noise(q[1]/40,q[2]/40)-.5)*22,q[1]+(noise(q[0]/50,q[2]/50)-.5)*16*(1-.92*q[3]*(q[1]>P.lineY(-q[2])-60?1:0)),q[2]+(noise(q[0]/60,q[1]/45)-.5)*30*(1-.9*q[3]*(q[1]>P.lineY(-q[2])-60?1:0))+(noise(q[0]/150+3,q[1]/130)-.5)*90*(q[1]<P.lineY(s0)-110?1:0));C.push(1,1,1,.9);}));for(let i=0;i<rows.length-1;i++)for(let j=0;j<N-1;j++){const a=i*N+j;I.push(a,a+1,a+N,a+1,a+N+1,a+N);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('aCol',new THREE.Float32BufferAttribute(C,4));g.setIndex(I);g.computeVertexNormals();if(g.attributes.normal.getY(N*8+9)<0){const n=g.attributes.normal.array;for(let i=0;i<n.length;i++)n[i]=-n[i];}withL(g,1);
  // kuyruk: gövdeden şehrin kapısına (hibritte uçuşun altından kıvrılıp yeniden çıkar)
  {const q0=b.t0?8860:b.b-60,q1=9688,tl=this.tail=new Tube(this.hm,DEV.lo?70:130,DEV.lo?14:22),R=s=>b.t0?P.tailR(s):s<9490?lerp(120,31,sstep(b.b-60,9480,s)):P.tailR(s),c=s=>{let y=under(P,s,R(s),1);if(!b.t0&&s<9500){const k=sstep(b.b-60,b.b+140,s)*(1-sstep(9340,9490,s));y-=k*190;}return y;},xx=s=>P.at(P.X,s)+(b.t0?0:-70*Math.sin(clamp((s-b.b)/1000)*3.14));
   tl.path((u,p,T)=>{const s=lerp(q0,q1,u);p.set(xx(s),c(s),-s);T.set(xx(s+3)-xx(s-3),c(s+3)-c(s-3),-6);},u=>R(lerp(q0,q1,u))*(u>.985?Math.sqrt(Math.max(.02,(1-u)/.015)):1),.85,21,.10,.07,u=>lerp(.85,.12,sstep(b.t0?0:.6,b.t0?.45:.9,u)));this.scene.add(tl.m);}
  this.hull=new THREE.Mesh(g,this.hm);this.hull.frustumCulled=false;this.scene.add(this.hull);this.snap=true;}
 // P: oyuncu, path: yol, t: zaman; eye: kamera. Uzakken baş havada salınır; yaklaşınca yolun önüne iner ve patikanın altına oturur (dock)
 update(dt,P,path,t,eye){if(path!==this.path)this.build(path);const b=path.bst,on=P.s>b.a-5200&&P.s<b.b+500;this.root.visible=this.hull.visible=on;this.tail.m.visible=P.s>C0-600&&P.s<BOT+500;if(!on){this.snap=true;return;}
  const lp=path.leap?path.leap.a:b.a-520,X=s=>path.at(path.X,s),k0=sstep(lp-1500,lp-300,P.s),k=sstep(lp-190,lp+118,P.s),hd=path.head,v=this.v??={w:v3(),h:v3(),up:v3(),far:v3(),fd:v3(),dd:v3(),o:v3(0,0,0),M:new THREE.Matrix4(),q:new THREE.Quaternion(),q2:new THREE.Quaternion(),l:v3(),c:v3()};
  // uzak duruş
  v.far.set(X(b.ne)-95+75*Math.sin(t*.19),path.lineY(b.a)+250+36*Math.sin(t*.147+1),-(b.a+165)+50*Math.sin(t*.113+2));if(k0>0){const m=v.m??=v3();m.set(X(b.a)-18+26*Math.sin(t*.19),(path.leap?path.lineY(lp)+72:path.lineY(b.a)+190)+14*Math.sin(t*.147+1),-(b.a+95)+18*Math.sin(t*.113+2));v.far.lerp(m,k0);}v.w.copy(eye).sub(v.far).normalize();
  v.fd.set(.35*Math.sin(t*.10+.6)+.2,-.05+.08*Math.sin(t*.17),1).normalize().lerp(v.w,sstep(b.a-3000,b.a-1300,P.s)*.92).normalize();if(v.fd.z<.25)v.fd.z=.25;v.fd.y=clamp(v.fd.y,-.5,.4);v.fd.normalize();
  // yola oturmuş duruş: yüz yukarı, gelene bakar
  const hx=X(hd.s),dx=path.at(path.DX,hd.s),ro=path.roll(hd.s),ds=v3(hx,hd.y+path.B(hd.s,hx)-(hd.s<b.ne?path.sink:0),-hd.s);v.dd.set(-dx*Math.cos(HD.th),Math.sin(HD.th)*Math.hypot(1,dx),Math.cos(HD.th)).normalize();
  this.pos.copy(v.far).lerp(ds,k);v.up.set(.10*Math.sin(t*.21),1,0);v.M.lookAt(v.fd,v.o,v.up);v.q.setFromRotationMatrix(v.M);v.up.set(-ro,1,0);v.M.lookAt(v.dd,v.o,v.up);v.q2.setFromRotationMatrix(v.M);v.q.slerp(v.q2,k);if(this.snap||k>.999)this.head.quaternion.copy(v.q);else this.head.quaternion.slerp(v.q,1-Math.exp(-dt*(1+6*k)));
  this.head.position.copy(this.pos);this.dir.set(0,0,1).applyQuaternion(this.head.quaternion);
  this.roar=Math.max(0,this.roar-dt);const jo=this.roar>0?.50*Math.sin(Math.min(1,this.roar/3.2)*3.14):.03+.025*Math.sin(t*.48);this.jo+=(jo-this.jo)*Math.min(1,dt*2.4);this.jp.rotation.x=this.jo;
  this.blink-=dt;if(this.blink<-.9)this.blink=7+Math.random()*9;const bl=this.blink<0?Math.sin(-this.blink/.9*3.14):0,wake=sstep(b.a-900,b.a-330,P.s),op=lerp(.34,1,wake)*(1-bl);this.open+=(op-this.open)*Math.min(1,dt*(this.blink<0?14:.8));
  this.head.updateMatrixWorld();for(const e of this.eyes){e.U.rotation.x=-lerp(1.45,.42,this.open);e.D.rotation.x=lerp(1.45,.62,this.open);e.g.getWorldQuaternion(v.q);e.g.getWorldPosition(v.c);v.l.copy(eye).sub(v.c).normalize().applyQuaternion(v.q.invert());v.l.z=Math.max(v.l.z,.55);v.l.normalize();e.em.uniforms.uLook.value.lerp(v.l,this.snap?1:Math.min(1,dt*5)).normalize();e.em.uniforms.uGlow.value=.40+.5*U.uNight.value;}
  // boyun: havadayken eğri, oturunca patikanın tam altında
  const ne=b.ne,sB=s=>path.B(s,X(s))-(s<ne?path.sink:0),p0=v3(X(ne+80),path.lineY(ne+80)-100+sB(ne+80),-ne-80),p3=v3().copy(this.pos).addScaledVector(this.dir,-S*.36);p3.y-=14;const p1=v3(p0.x-70,p0.y+190,p0.z+120),p2=v3().copy(p3).addScaledVector(this.dir,-150);p2.y-=10;
  const R=u=>lerp(94,54,Math.pow(u,.8)),c0=1.1,s0=ne+80,s1=b.a+132,dk=(u,o)=>{const s=lerp(s0,s1,u),x=X(s);return o.set(x,this.uy(path,s,R(u))+sB(s),-s);},A=v.a??=v3(),D=v.b??=v3(),E=v.e??=v3();
  this.neck.path((u,p,T)=>{const w=1-u,a=w*w*w,q=3*w*w*u,c=3*w*u*u,d=u*u*u,e=3*w*w,f=6*w*u,h=3*u*u;p.set(p0.x*a+p1.x*q+p2.x*c+p3.x*d,p0.y*a+p1.y*q+p2.y*c+p3.y*d,p0.z*a+p1.z*q+p2.z*c+p3.z*d);T.set((p1.x-p0.x)*e+(p2.x-p1.x)*f+(p3.x-p2.x)*h,(p1.y-p0.y)*e+(p2.y-p1.y)*f+(p3.y-p2.y)*h,(p1.z-p0.z)*e+(p2.z-p1.z)*f+(p3.z-p2.z)*h).normalize();
   if(k>0){dk(u,A);dk(Math.max(0,u-.02),D);dk(Math.min(1,u+.02),E);E.sub(D).normalize();p.lerp(A,k);T.lerp(E,k);}},(u,a)=>R(u)*(1+.10*Math.exp(-(((a-1.5708)*(a-1.5708)-.45)**2)/.05)*(.4+.6*Math.sin(u*70))),1,3,.10,.07);
  // bacaklar
  const LS=[[ne+190,-1,0],[ne+215,1,3.1],[b.t0?ne+800:ne+390,-1,2.2],[b.t0?ne+830:ne+410,1,5.2]];LS.forEach(([s,sd,ph],i)=>{const c=t*.24+ph,st=Math.sin(c),lift=Math.max(0,Math.cos(c)),x=X(s),y=path.lineY(s)+sB(s),z=-s;const k0=v3(x+sd*120,y-270,z),k1=v3(x+sd*(330+20*lift),y-250+30*lift,z+60*st),k2=v3(x+sd*(310+30*lift),y-600+60*lift,z+130*st),k3=v3(x+sd*(255+20*lift),y-1250+120*lift,z+190*st);this.legs[i].set(k0,k1,k2,k3,u=>lerp(100,58,sstep(0,.45,u))+14*sstep(.6,1,u),.8,11+i*5);});
  this.snap=false;}
 // uçarken başa çarpma
 hit(x,y,z){const p=this.hp??=v3();p.set(x,y,z);this.head.worldToLocal(p);const f=(cx,cy,cz,a,b,c)=>((p.x-cx)/a)**2+((p.y-cy)/b)**2+((p.z-cz)/c)**2<1;return f(0,.08,-.12,.27,.22,.36)||f(0,0,.24,.21,.15,.32);}
}
