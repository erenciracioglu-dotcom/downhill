import * as THREE from 'three';
import {rng,clamp} from './util.js';
import {L,W0,RF,ZO} from './path.js';
import {mat} from './glsl.js';
// Bir kafes düğümü = 6 yarım kol + 12 kemer. Her yüzü bina kaplı. 24 dönüşle çeşitlenir.
const FOOT=RF;
function nodeGeo(seed,lod){
 const r=rng(seed),P=[],N=[],A=[],B=[],SN=[],I=[];
 const v=(p,n,u,h,id,t,H,sn)=>{P.push(p[0],p[1],p[2]);N.push(n[0]*127,n[1]*127,n[2]*127,0);A.push(u,h);B.push(id,t,H);SN.push(sn[0]*127,sn[1]*127,sn[2]*127,0);return P.length/3-1;};
 const add=(a,b,s)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s];const nrm=a=>{const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l];};
 const cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const quad=(a,b,c,d,n,us,hs,id,t,H,sn)=>{const i=v(a,n,us[0],hs[0],id,t,H,sn);v(b,n,us[1],hs[1],id,t,H,sn);v(c,n,us[2],hs[2],id,t,H,sn);v(d,n,us[3],hs[3],id,t,H,sn);I.push(i,i+1,i+2,i,i+2,i+3);};
 // bina: merkez c, eksenler X,Z (birim), yukarı Y; yarım boy a,b; yükseklik h
 const box=(c,X,Y,Z,a,b,h,id,t,y0=-3,topT=null)=>{const cn=[[-a,-b],[a,-b],[a,b],[-a,b]].map(([x,z])=>add(add(c,X,x),Z,z));const lo=cn.map(q=>add(q,Y,y0)),hi=cn.map(q=>add(q,Y,h));
  const ns=[add([0,0,0],Z,-1),X,Z,add([0,0,0],X,-1)],ln=[a*2,b*2,a*2,b*2];
  for(let i=0;i<4;i++){const j=(i+1)&3;quad(lo[i],lo[j],hi[j],hi[i],ns[i],[0,ln[i],ln[i],0],[y0,y0,h,h],id,t,h,Y);}
  if(topT!==null)quad(hi[0],hi[1],hi[2],hi[3],Y,[0,a*2,a*2,0],[0,0,b*2,b*2],id,topT,h,Y);return hi;};
 const gable=(c,X,Y,Z,a,b,h,rh,id,t)=>{const ov=.6,A2=a+ov*.3,B2=b+ov;const e=[[-A2,-B2],[A2,-B2],[A2,B2],[-A2,B2]].map(([x,z])=>add(add(add(c,X,x),Z,z),Y,h));const r0=add(add(c,X,-A2),Y,h+rh),r1=add(add(c,X,A2),Y,h+rh);
  const sl=Math.hypot(B2,rh);const n1=nrm(add(add([0,0,0],Y,B2),Z,-rh)),n2=nrm(add(add([0,0,0],Y,B2),Z,rh));
  quad(e[0],e[1],r1,r0,n1,[0,a*2,a*2,0],[0,0,sl,sl],id,t,h,Y);quad(e[2],e[3],r0,r1,n2,[0,a*2,a*2,0],[0,0,sl,sl],id,t,h,Y);
  let i=v(e[1],X,0,h,id,0,h+rh,Y);v(e[2],X,b*2,h,id,0,h+rh,Y);v(r1,X,b,h+rh,id,0,h+rh,Y);I.push(i,i+1,i+2);
  const nx=add([0,0,0],X,-1);i=v(e[3],nx,0,h,id,0,h+rh,Y);v(e[0],nx,b*2,h,id,0,h+rh,Y);v(r0,nx,b,h+rh,id,0,h+rh,Y);I.push(i,i+1,i+2);};
 const spire=(c,X,Y,Z,a,h0,h1,id,t,k=4)=>{const tip=add(c,Y,h1);for(let i=0;i<k;i++){const q=(i/k)*6.2832+.785,w=((i+1)/k)*6.2832+.785,s=a*1.414;const p=add(add(add(c,X,Math.cos(q)*s),Z,Math.sin(q)*s),Y,h0),p2=add(add(add(c,X,Math.cos(w)*s),Z,Math.sin(w)*s),Y,h0);const m=(q+w)/2;const n=nrm(add(add(add([0,0,0],X,Math.cos(m)),Z,Math.sin(m)),Y,.3));const j=v(p,n,0,0,id,t,h0,Y);v(p2,n,a*2,0,id,t,h0,Y);v(tip,n,a,h1-h0,id,t,h0,Y);I.push(j,j+1,j+2);}};
 const dome=(c,X,Y,Z,a,h0,id,t)=>{const K=10,R=5;let pr=null;for(let j=0;j<=R;j++){const f=j/R*1.5708,row=[];for(let i=0;i<=K;i++){const q=i/K*6.2832;const n=nrm(add(add(add([0,0,0],X,Math.cos(q)*Math.cos(f)),Z,Math.sin(q)*Math.cos(f)),Y,Math.sin(f)));row.push(v(add(add(c,Y,h0),n,a),n,q*a,f*a,id,t,h0,Y));}
   if(pr)for(let i=0;i<K;i++)I.push(pr[i],pr[i+1],row[i+1],pr[i],row[i+1],row[i]);pr=row;}spire(add(c,Y,h0+a*.9),X,Y,Z,a*.09,0,a*.8,id,2);};
 let hk=1;const building=(c,X,Y,Z,a,b)=>{const id=r(),q=r();if(r()<.45&&a>b*.62&&a<b*1.7){const t=X;X=Z;Z=[-t[0],-t[1],-t[2]];const u=a;a=b;b=u;}
  if(lod===2){const h=(5+r()*r()*14)*hk;if(q<.12)box(c,X,Y,Z,a,b,2,id,4,-3,2.5);else{box(c,X,Y,Z,a,b,h,id,0,-3,null);r()<.5?gable(c,X,Y,Z,a,b,h,b*.45,id,11):0;if(r()<.5)box(add(add(c,X,(r()-.5)*a),Z,(r()-.5)*b),X,Y,Z,a*.3,b*.3,h+4+r()*12,id*.5,0,h-1,11);quad(...[[-a,-b],[a,-b],[a,b],[-a,b]].map(([x,z])=>add(add(add(c,X,x),Z,z),Y,h)),Y,[0,a*2,a*2,0],[0,0,b*2,b*2],id,11,h,Y);}
   if(q>.955)spire(c,X,Y,Z,Math.min(a,b)*.4,h,h+11,id,1);return;}
  if(q<.10){ // bahçe
   const K=lod?2:5;box(c,X,Y,Z,a,b,.8,id,5,-3,5);for(let i=0;i<K;i++){const s=2.4+r()*2.6;const p=add(add(c,X,(r()-.5)*a*1.4),Z,(r()-.5)*b*1.4);const m=lod?4:6;spire(p,X,Y,Z,s*.75,s*1.1,s*2.6,id*.7+r()*.3,5,m);spire(add(p,Y,s*2.2),X,[-Y[0],-Y[1],-Y[2]],Z,s*.75,s*1.1,s*1.9,id,5,m);}return;}
  let h=(6+r()*9)*hk+(r()<.10?7:0);
  if(q>.982){ // katedral / kubbe
   h=15+r()*6;box(c,X,Y,Z,a*1.02,b,h,id,3,-3,1);if(r()<.5){const R=Math.min(a,b)*.72;box(c,X,Y,Z,R*.8,R*.8,h+7,id,3,h-1,1);dome(c,X,Y,Z,R,h+7,id,4);}else{gable(c,X,Y,Z,a,b,h,b*1.1,id,2);for(const s of[-1,1]){const p=add(add(c,X,a*.82),Z,s*b*.75);box(p,X,Y,Z,1.9,1.9,h+13,id,3,-3,null);spire(p,X,Y,Z,2.1,h+13,h+23+r()*6,id,2);}}return;}
  if(q>.95){ // kule
   const w=Math.min(a,b)*.55;h=14+r()*13;box(c,X,Y,Z,a,b,h*.4,id,0,-3,1);box(c,X,Y,Z,w,w,h,id,3,h*.4-1,null);spire(c,X,Y,Z,w*1.15,h,h+8+r()*9,id,r()<.5?2:4,r()<.5?4:8);return;}
  box(c,X,Y,Z,a,b,h,id,0);
  const t=(r()<.62?1:2)+(lod?10:0);if(r()<.86)gable(c,X,Y,Z,a,b,h,b*(.45+r()*.5),id,t);else{quad(...[[-a,-b],[a,-b],[a,b],[-a,b]].map(([x,z])=>add(add(add(c,X,x),Z,z),Y,h)),Y,[0,a*2,a*2,0],[0,0,b*2,b*2],id,r()<.5?5:t,h,Y);}
  if(!lod){const ch=1+Math.floor(r()*2);for(let i=0;i<ch;i++){const p=add(add(c,X,(r()-.5)*a*1.5),Z,(r()-.5)*b*.7);box(p,X,Y,Z,.55,.75,h+b*.7+1.2+r(),id,6,h,6);}
   if(r()<.45){const n=2+Math.floor(r()*2);for(let i=0;i<n;i++){const p=add(add(c,X,((i+.5)/n-.5)*a*1.7),Z,b*.62*(r()<.5?1:-1));box(p,X,Y,Z,.9,1.1,h+b*.33+1.4,id,0,h,t);}}}
 };
 const W=[9.5,12,21][lod],D=[8.6,10,15.5][lod],ST=[3,3,4][lod];
 const rows=(uLen,vLen,F,inside)=>{ // F(u,v)->{p,Y,X,Z}; yüzey mahallelere bölünür, her birinin yönü ve boyu farklı
  const nu=Math.max(1,Math.round(uLen/(W*4.6))),nv=Math.max(1,Math.round(vLen/(W*4.4))),bu=uLen/nu,bv=vLen/nv;
  for(let I0=0;I0<nu;I0++)for(let J0=0;J0<nv;J0++){const sw=r()<.5,hf=.72+r()*.62+(r()<.13?.75:0),mg=ST*.5+(r()<.3?ST*.5:0),cu=(I0+.5)*bu,cv=-vLen/2+(J0+.5)*bv;const A_=(sw?bv:bu)-mg*2,B_=(sw?bu:bv)-mg*2;
   const nr=Math.max(1,Math.round(B_/((D+ST*.55)*(.85+r()*.4)))),rd=B_/nr;hk=hf;
   for(let j=0;j<nr;j++){const b=-B_/2+(j+.5)*rd;let a=-A_/2-r()*2;while(a<A_/2-3){let w=W*(.5+r()*.85);if(a+w>A_/2)w=A_/2-a;const ca=a+w/2;a+=w+(r()<.12?ST:.12);if(w<4||r()<.03)continue;const u=cu+(sw?b:ca),v2=cv+(sw?ca:b);if(inside&&!inside(u,v2))continue;const f=F(u,v2);
     if(sw)building(f.p,f.Z,f.Y,[-f.X[0],-f.X[1],-f.X[2]],w/2-.04,rd/2-ST*.26-r()*r()*1.2);else building(f.p,f.X,f.Y,f.Z,w/2-.04,rd/2-ST*.26-r()*r()*1.2);}}}};
 const slab=(nu,nv,F)=>{let pr=null;for(let i=0;i<=nu;i++){const row=[];for(let j=0;j<=nv;j++){const f=F(i/nu,j/nv);if(!f){row.push(-1);continue;}row.push(v(f.p,f.Y,f.u,f.v,.5,7,0,f.Y));}if(pr)for(let j=0;j<nv;j++){const a=pr[j],b=pr[j+1],c=row[j+1],d=row[j];if(a>=0&&b>=0&&c>=0&&d>=0)I.push(a,b,c,a,c,d);}pr=row;}};
 const ax=[[1,0,0],[0,1,0],[0,0,1]],mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
 const d0=W0+RF,len=L/2-d0;
 for(let a=0;a<3;a++)for(const sa of[-1,1])for(let k=1;k<3;k++){const b=(a+k)%3,c=3-a-b;for(const sb of[-1,1]){ // düz yüz: kol a, normal ±b, yan c
   const X=mul(ax[a],sa),Y=mul(ax[b],sb),Z=ax[c];const F=(u,t)=>({p:add(add(add([0,0,0],X,d0+u),Y,W0),Z,t),X,Y,Z});rows(len,W0*2,F);
   slab(1,1,(i,j)=>({p:F(i*len,(j-.5)*W0*2).p,Y,u:i*len,v:j*W0*2}));}}
 for(let a=0;a<3;a++){const b=(a+1)%3,c=(a+2)%3;for(const sa of[-1,1])for(const sb of[-1,1]){const A_=mul(ax[a],sa),B_=mul(ax[b],sb),Z=ax[c];const C=add(mul(A_,d0),B_,d0),arc=RF*1.5708;
   const F=(u,t)=>{const q=u/RF,cs=Math.cos(q),sn=Math.sin(q);const Y=add(mul(A_,cs),B_,sn),X=add(mul(A_,-sn),B_,cs);return{p:add(add(C,Y,-RF),Z,t),X,Y,Z};};
   // iç yüz: normal, yüzeyden kemer merkezine doğru
   rows(arc,W0*2,F);slab(lod?6:14,1,(i,j)=>{const f=F(i*arc,(j-.5)*W0*2);return{p:f.p,Y:f.Y,u:i*arc,v:j*W0*2};});
   for(const sc of[-1,1]){const Y=mul(Z,sc);const G=(u,t)=>({p:add(add(add([0,0,0],A_,W0+u),B_,W0+RF/2+t),Y,W0),X:A_,Y,Z:B_});
    rows(RF,RF,G,(u,t)=>Math.hypot(RF-u,RF/2-t)>RF+8);
    const K=lod?6:12;let pr=null;for(let i=0;i<=K;i++){const q=i/K*1.5708;const p1=add(add(add(C,A_,-RF*Math.cos(q)),B_,-RF*Math.sin(q)),Y,W0);const p0=add(add(add([0,0,0],A_,W0),B_,W0),Y,W0);const i1=v(p1,Y,q*60,0,.5,7,0,Y),i0=v(p0,Y,0,40,.5,7,0,Y);if(pr)I.push(pr[0],pr[1],i1);pr=[i0,i1];}}
  }}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(N),4,true));g.setAttribute('aUV',new THREE.Float32BufferAttribute(A,2));g.setAttribute('aB',new THREE.Float32BufferAttribute(B,3));g.setAttribute('aSN',new THREE.BufferAttribute(new Int8Array(SN),4,true));g.setIndex(I);return g;}
const cityMat=()=>mat(/*glsl*/`
attribute vec2 aUV;attribute vec3 aB;attribute vec4 aSN;varying vec3 vN,vW,vS;varying vec2 vU;varying vec3 vB;varying float vSh;
void main(){mat4 m=modelMatrix*instanceMatrix;vec4 w=m*vec4(position,1.);vW=w.xyz;vN=mat3(m)*normal.xyz;vS=mat3(m)*aSN.xyz;vU=aUV;vB=vec3(fract(aB.x+instanceMatrix[3].x*.0013+instanceMatrix[3].z*.0017),aB.yz);
 vSh=latShadow(w.xyz+vS*30.,uSun);gl_Position=projectionMatrix*viewMatrix*w;}`,/*glsl*/`
varying vec3 vN,vW,vS;varying vec2 vU;varying vec3 vB;varying float vSh;
void main(){vec3 n=normalize(vN),v=normalize(uEye-vW);if(dot(n,v)<0.)n=-n;float id=vB.x,t=vB.y,H=vB.z;float h1=h11(id*91.7),h2=h11(id*57.3+3.),h3=h11(id*33.1+7.);
 vec2 u=vU;float dist=length(uEye-vW);float ld=step(9.,t);t-=ld*10.;vec3 a;float em=0.,rough=.85;float ao=1.;vec4 nz=texture2D(uNoise,u*.021+vec2(h1,h2));vec4 nf=texture2D(uNoise,u*.11+h3);float farw=smoothstep(350.,1200.,dist);
 if(t<.5||(t>2.5&&t<3.5)){ // cephe
  float goth=step(2.5,t);
  vec3 p0=vec3(.37,.30,.215),p1=vec3(.42,.38,.31),p2=vec3(.27,.255,.23),p3=vec3(.32,.19,.135),p4=vec3(.20,.195,.19);
  a=h1<.3?p0:h1<.58?p1:h1<.76?p2:h1<.9?p3:p4;a*=.75+.45*h2;if(goth>.5)a=mix(vec3(.31,.27,.21),vec3(.24,.235,.22),h2);
  a*=.72+.5*nz.g;a*=mix(1.,.6,smoothstep(.55,.8,nz.r)*.6);
  float fh=mix(3.4,6.,goth),wx=mix(2.3+h3*1.1,3.2,goth);vec2 c=vec2(u.x/wx,u.y/fh);vec2 f=fract(c);vec2 fw=fwidth(c)*1.2;
  float det=1.-smoothstep(.35,1.1,max(fw.x,fw.y));
  float ww=.24+.05*h2;float dx=abs(f.x-.5),dy=abs(f.y-.52);float wh=.33;
  float win=(1.-smoothstep(ww-fw.x*.5,ww+fw.x*.5,dx))*(1.-smoothstep(wh-fw.y*.5,wh+fw.y*.5,dy));
  float fr=(1.-smoothstep(ww+.07-fw.x*.5,ww+.07+fw.x*.5,dx))*(1.-smoothstep(wh+.06-fw.y*.5,wh+.06+fw.y*.5,dy))-win;
  float mull=smoothstep(.035+fw.x*.5,.035-fw.x*.5,dx);
  float led=smoothstep(.90-fw.y*.5,.90+fw.y*.5,f.y);
  float hs=h21(floor(c)+id*100.);
  vec3 wc=mix(vec3(.035,.045,.06),vec3(.10,.13,.16),hs);wc=mix(wc,a*.9,mull*.7);
  float ok=step(0.,u.y)*step(u.y,H-1.2);
  vec3 b=mix(a,a*1.35,fr);b=mix(b,a*1.25,led*.8);b*=1.-.35*smoothstep(.80-fw.y,.89,f.y)*(1.-led);b=mix(b,wc,win);
  a=mix(mix(a,wc,.27),b,det);a=mix(a*.9,a,ok);rough=mix(.85,.35,win*det);
  float lit=step(mix(.985,.70,uNight),hs);em=win*lit*ok*mix(.55,2.4,uNight)*mix(.35,1.,det);
  em+=(1.-det)*mix(.0,.10,uNight)*step(.62,hs);
  ao*=smoothstep(-4.,H*.7+3.,u.y)*.72+.28;a*=mix(.75,1.,smoothstep(0.,3.,u.y));
  float grn=smoothstep(.62,.75,nz.r)*step(.55,h2);a=mix(a,vec3(.024,.042,.011)*(.6+nf.g),grn*.8);
 }else if(t<2.2){ // çatı
  vec3 r1=mix(vec3(.25,.070,.030),vec3(.27,.125,.065),h1),r2=mix(vec3(.080,.078,.078),vec3(.155,.140,.125),h1);a=t<1.5?mix(r1,vec3(.17,.115,.080),step(.5,h2)*.85):r2;
  float fw=fwidth(u.y);float ti=sin(u.y*9.)*.5+.5;a*=mix(1.,.72+.4*ti,1.-smoothstep(.12,.4,fw));if(ld>.5){vec2 q=u/vec2(5.2+2.*h1,4.6);float r2=h21(floor(q)+id*77.),r3=h21(floor(q)+id*31.+5.);vec2 ff=abs(fract(q)-.5);vec3 wl=mix(vec3(.50,.46,.40),vec3(.30,.29,.28),r3);a=mix(a*(.7+.8*r3),wl,step(.42,r2));a=mix(a,vec3(.022,.036,.010),step(.88,r2));a*=mix(1.,.38,smoothstep(.38,.47,max(ff.x,ff.y)));em=step(1.-.13*uNight-.004,r3)*mix(.3,.62,uNight)*.5*step(.55,r2);}a*=.65+.6*nf.g;a=mix(a,vec3(.032,.047,.014),smoothstep(.6,.8,nz.r)*.6);
 }else if(t<3.)a=vec3(.02,.036,.009);
 else if(t<4.5){a=mix(vec3(.07,.135,.11),vec3(.10,.115,.145),step(.5,h1));a*=.7+.5*nf.g;rough=.5;}
 else if(t<5.5){a=mix(vec3(.010,.021,.005),vec3(.034,.054,.012),nf.g*.7+h1*.3);}
 else if(t<6.5){a=vec3(.18,.10,.07)*(.6+.6*h2);}
 else{ // sokak
  a=mix(vec3(.06,.06,.056),vec3(.11,.10,.085),nz.g);a=mix(a,vec3(.022,.04,.01),smoothstep(.5,.62,nz.r));ao=.45;em=smoothstep(.62,.8,nf.g)*uNight*.35;}
 a=mix(a,vec3(dot(a,vec3(.33)))*vec3(1.04,1.,.96)*1.25,farw*.22);ao=mix(ao,ao*.6+.4,farw*.6);vec3 sn=normalize(vS);float open=smoothstep(-.12,.2,dot(sn,uSun));
 vec3 c=light(a,n,v,rough,vSh*open,ao);
 c+=a*uSunCol*.045*ao*max(-sn.y,0.); // yerden seken ışık
 c+=em*mix(.62,1.5,uNight)*mix(vec3(1.,.86,.62),mix(vec3(1.,.62,.25),vec3(.75,.85,1.),step(.82,h3)),.6);
 float fa=1.-smoothstep(2300.,3700.,dist);gl_FragColor=vec4(haze(c,vW),fa);}`,{},{side:THREE.DoubleSide,transparent:true,depthWrite:true,blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor});
export class City{
 constructor(scene){this.mat=cityMat();this.im=[];const R=[];
  const cube=[];for(const x of[0,1,2])for(const s of[1,-1])for(let q=0;q<4;q++){const u=new THREE.Vector3();u.setComponent(x,s);const w=new THREE.Vector3();w.setComponent((x+1)%3,1);const w2=new THREE.Vector3().crossVectors(u,w);const f=w.clone().multiplyScalar([1,0,-1,0][q]).add(w2.clone().multiplyScalar([0,1,0,-1][q]));cube.push(new THREE.Matrix4().makeBasis(u,f,new THREE.Vector3().crossVectors(u,f)));}
  this.rot=cube;
  for(let l=0;l<3;l++){for(let vr=0;vr<2;vr++){const g=nodeGeo(11+vr*7+l,l);const m=new THREE.InstancedMesh(g,this.mat,l===2?420:160);m.count=0;m.frustumCulled=false;m.renderOrder=-l;scene.add(m);this.im.push(m);}}
  this.fr=new THREE.Frustum();this.pm=new THREE.Matrix4();this.sp=new THREE.Sphere(new THREE.Vector3(),L*.62);this.q=1;}
 update(cam){const e=cam.position;this.pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);this.fr.setFromProjectionMatrix(this.pm);
  const R=4,cx=Math.round(e.x/L),cy=Math.round(e.y/L),cz=Math.round((e.z-ZO)/L),n=[0,0,0,0,0,0];const m=new THREE.Matrix4();
  const todo=[];for(let i=-R;i<=R;i++)for(let j=-R;j<=3;j++)for(let k=-R;k<=R;k++){const X=(cx+i)*L,Y=(cy+j)*L,Z=(cz+k)*L+ZO;this.sp.center.set(X,Y,Z);const dx=Math.abs(e.x-X),dy=Math.abs(e.y-Y),dz=Math.abs(e.z-Z),D=Math.hypot(dx,dy,dz);if(D>L*3.35||!this.fr.intersectsSphere(this.sp))continue;
   // artı-şekle uzaklık
   const q=(a,b,c)=>Math.hypot(Math.max(a-L/2,0),Math.max(b-W0,0),Math.max(c-W0,0));const d=Math.min(q(dx,dy,dz),q(dy,dx,dz),q(dz,dx,dy));
   const l=d<360*this.q?0:d<1000*this.q?1:2;const h=((cx+i)*73856093^(cy+j)*19349663^(cz+k)*83492791)>>>0;const b=l*2+(h>>>5)%2;todo.push([D,b,h%24,X,Y,Z]);}
  todo.sort((p,q)=>q[0]-p[0]);for(const[,b,h,X,Y,Z]of todo){const im=this.im[b];if(n[b]>=im.instanceMatrix.count)continue;m.copy(this.rot[h]);m.setPosition(X,Y,Z);im.setMatrixAt(n[b]++,m);}
  this.im.forEach((im,i)=>{im.count=n[i];im.visible=n[i]>0;im.instanceMatrix.needsUpdate=true;});}
}
