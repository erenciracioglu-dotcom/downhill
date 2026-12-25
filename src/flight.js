import * as THREE from 'three';
import {rng,col,cap,ell,sdfMesh,paint,merge,rod,noise,sstep,lerp,clamp} from './util.js';
import {solidMat} from './glsl.js';
import {L,W0,RF,ZO,BOT} from './path.js';
// Hibrit mod: sırt uçurumda biter, kanatlar açılır; kaya adasının üstünden sıyrılıp karşı sırta konulur
export function layFlights(P){
 for(const f of P.flights){const r=rng(P.seed*13+f.i*577+5);f.rings=[];f.spires=[];const nd=[],T=s=>P.HS(s,P.at(P.X,s)),y0=P.lineY(f.a)+2.4;const N=(s,d,y,ring)=>{nd.push({s,d,y});if(ring)f.rings.push({s,d,y,r:ring});};
  nd.push({s:f.a-6,d:0,y:T(f.a-6)+1.2});const sd=r()<.5?-1:1;
  if(f.m0){ const top=T(f.m0+14),k=(y0-top-11)/(f.m0+14-f.a);
   N(f.a+125,sd*13,y0-k*125,8.5);N(f.a+240,-sd*9,y0-k*240,8);
   const q=[[70,-sd*3,7],[165,sd*8,8.5],[265,-sd*7,8.5]];q.forEach(([o,d,h],i)=>{const s=f.m0+o,x=P.at(P.X,s)+d/P.at(P.C,s);const y=Math.max(P.HS(s,x),T(s))+h;N(s,d,y,i?7:0);
     if(i)for(const e of[-1,1]){const R=9+r()*5;f.spires.push({s:s+(r()-.5)*5,d:d+e*(R+11.5+r()*2),h:46+r()*48,r:R,v:Math.floor(r()*3)});}});
   N(f.m1-18,0,T(f.m1-18)+9);
   for(let i=0;i<7;i++){const s=f.m0+45+i*46+r()*18,e=i%2?1:-1,R=7+r()*8;f.spires.push({s,d:e*(34+r()*34+R),h:38+r()*66,r:R,v:Math.floor(r()*3)});}
   const a=nd.at(-1),yb=T(f.b+75)+1.4,g=t=>lerp(a.y,yb,t),W=f.b+75-a.s;N(a.s+W*.34,-sd*16,g(.34)+3,8.5);N(a.s+W*.66,sd*12,g(.66)+4,8.5);
  }else{ // bulutun içinden dipteki şehrin üstüne
   const yb=T(f.b+75)+1.4,W=f.b+75-f.a;for(let i=1;i<7;i++){const t=i/7.4;N(f.a+W*t,(i%2?sd:-sd)*(8+i*2.2),lerp(y0,yb,t)+4*Math.sin(t*3.14),i<4?8:9);}}
  nd.push({s:f.b-4,d:0,y:T(f.b+4)+10},{s:f.b+75,d:0,y:T(f.b+75)+1.4},{s:f.b+320,d:0,y:T(f.b+320)+1.4});f.nd=nd;
  f.at=s=>{let i=0;while(i<nd.length-2&&nd[i+1].s<s)i++;const a=nd[i],b=nd[i+1],t=clamp((s-a.s)/(b.s-a.s)),e=t*t*(3-2*t);return{d:lerp(a.d,b.d,e),y:lerp(a.y,b.y,t)};};
  // çanlar halkaların arasında yolu çizer
  for(let s=f.a+22;s<f.b+30;s+=f.m0?11:9){if(f.rings.some(q=>Math.abs(q.s-s)<9))continue;const g=Math.floor((s-f.a)/66)%3;if(f.m0&&g===2)continue;const q=f.at(s);P.bells.push({s,d:q.d,h:0,y:q.y,f:1});}
 }
 P.bells.sort((a,b)=>a.s-b.s);}
// kafese uzaklık: kirişler, sütunlar ve aralarındaki kemerler
export function latD(x,y,z){const m=v=>Math.abs(((v+L*.5)%L+L)%L-L*.5),X=m(x)-W0,Y=m(y)-W0,Z=m(z-ZO)-W0;let d=Math.min(Math.max(Y,Z),Math.max(X,Z),Math.max(X,Y));
 for(const[a,b,c]of[[X,Y,Z],[X,Z,Y],[Y,Z,X]])if(a<RF&&b<RF&&a>-W0&&b>-W0){const e=RF-Math.hypot(RF-Math.max(a,0),RF-Math.max(b,0));d=Math.min(d,Math.max(e,c));}return d;}
const prof=t=>1.10-.40*Math.pow(t,2.4)-.10*sstep(0,.12,t);
export const spireR=(q,y)=>{const t=(y+14)/(q.h+14);return t>.97||t<0?-9:q.r*prof(t);};
export function spireGeo(seed){const r=rng(seed),A=84,B=30,HA=6.5,P=[],C=[],I=[],o=r()*90;const c1=col('#f1ecdf'),c2=col('#8f989a'),c3=col('#5f8a3a'),c4=col('#c9b793');const ridge=(x,y)=>1-Math.abs(noise(x,y)*2-1);
 for(let j=0;j<=B;j++)for(let i=0;i<=A;i++){const t=j/B,q=(i%A)/A*6.2832,cx=Math.cos(q),cz=Math.sin(q);
  const big=noise(cx*1.5+o,cz*1.5+o),fl=ridge(cx*5+o,cz*5+t*.5+3),fine=ridge(cx*14+o+t*.6,cz*14+t*.9);
  let R=prof(t)*(.80+.26*big+.13*fl+.05*fine)*(1+.07*(noise(cx*4+o,t*14+cz*4)-.5));if(j===B)R*=.12;
  const top=.70+.30*Math.pow(ridge(cx*1.7+o+5,cz*1.7+9),1.1)+.10*(noise(cx*9+o,cz*9)-.5);const y=t*lerp(1,top,sstep(.45,1,t));
  P.push(cx*R,y,cz*R);const k=clamp(.10+fl*.62+fine*.38+.35*(noise(cx*11+3,t*22)-.5)),g=sstep(.17,.10,t+.05*big)*.85,w=.5*sstep(.55,.75,noise(cx*3+o+20,t*5+cz*3));for(let m=0;m<3;m++)C.push(lerp(lerp(lerp(c2[m],c1[m],k),c4[m],w),c3[m],g));C.push(.92);}
 for(let j=0;j<B;j++)for(let i=0;i<A;i++){const a=j*(A+1)+i,b=a+1,c=a+A+1,d=c+1;I.push(a,c,b,b,c,d);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('aCol',new THREE.Float32BufferAttribute(C,4));g.setIndex(I);g.scale(1,HA,1);g.computeVertexNormals();g.scale(1,1/HA,1);
 // ölçek boyda ~6,5 kat: normaller buna göre önceden düzeltilir
 {const n=g.attributes.normal;for(let j=0;j<=B;j++){const a=j*(A+1),b=a+A;for(const f of['X','Y','Z']){const v=(n['get'+f](a)+n['get'+f](b))/2;n['set'+f](a,v);n['set'+f](b,v);}}for(let i=0;i<n.count;i++)n.setY(i,n.getY(i)/HA);}return g;}
// devin sırt dikeni: geriye yatık, yosunlu, koyu
export function boneGeo(seed){const g=spireGeo(seed),p=g.attributes.position,c=g.attributes.aCol;for(let i=0;i<p.count;i++){const t=p.getY(i),m=clamp(1.15-t*1.5+(noise(p.getX(i)*3+seed,t*9)-.5)*.9);p.setZ(i,p.getZ(i)-1.7*t*t);const k=.42+.40*t,q=[c.getX(i)*k*.95,c.getY(i)*k*.86,c.getZ(i)*k*.70];const mo=[.045,.085,.022];c.setXYZW(i,lerp(q[0],mo[0],m),lerp(q[1],mo[1],m),lerp(q[2],mo[2],m),.95);}return g;}
export function ringGeo(){const p=[],n=24;for(let i=0;i<n;i++){const g=new THREE.TorusGeometry(1,.062,10,4,6.2832/n);g.rotateZ(i/n*6.2832);p.push(paint(g,i%4<2?col('#e8402f'):col('#fff3dc'),.5));}return merge(p);}
// uçan kişi (rakip ve gölge): ileri = -z
export function suitGeo(c1='#d43a2c',c2='#efe9dc'){const R=col(c1),W=col(c2),K=col('#1c1f26'),p=[];p.push(cap([0,0,.30],[0,.03,-.32],.15,.19,R,.05),cap([-.17,.03,-.30],[.17,.03,-.30],.085,.085,R,.05),cap([0,.03,.05],[0,.0,.62],.13,.09,W,.05));
 for(const s of[-1,1]){p.push(cap([s*.2,.04,-.32],[s*.62,.06,-.34],.07,.055,R,.04),cap([s*.62,.06,-.34],[s*.95,.09,-.30],.052,.042,R,.03),ell([s*1.02,.09,-.31],[.065,.045,.06],K,.02),cap([s*.10,0,.35],[s*.24,-.02,1.02],.095,.06,R,.04),ell([s*.26,-.02,1.12],[.06,.055,.10],K,.02));}
 p.push(ell([0,.10,.02],[.15,.10,.24],K,.03));const body=sdfMesh(p,.026,{rough:.75});const hl=new THREE.SphereGeometry(.135,20,12);hl.scale(.92,.95,1.12);hl.translate(0,.12,-.56);
 const m=[],T=(a,b,c,k)=>{for(const f of[0,1]){const g=new THREE.BufferGeometry(),q=f?[a,c,b]:[a,b,c];const u=new THREE.Vector3(...q[1]).sub(new THREE.Vector3(...q[0])),v=new THREE.Vector3(...q[2]).sub(new THREE.Vector3(...q[0])),n=u.cross(v).normalize();g.setAttribute('position',new THREE.Float32BufferAttribute(q.flat(),3));g.setAttribute('normal',new THREE.Float32BufferAttribute([n.x,n.y,n.z,n.x,n.y,n.z,n.x,n.y,n.z],3));m.push(paint(g,k,.7));}};
 for(const s of[-1,1]){T([s*.12,.02,-.30],[s*1.0,.08,-.29],[s*.13,-.02,.42],R);T([s*1.0,.08,-.29],[s*.52,.02,.16],[s*.13,-.02,.42],W);T([s*.12,-.02,.38],[s*.24,-.02,1.05],[0,-.03,.55],R);}
 return merge([body,paint(hl,K,.25),...m]);}
export function bikeGeo(){const p=[],D=col('#17181b'),W=col('#d9d2c4'),G=col('#4b4f55');p.push(rod([0,.60,-.40],[0,.86,-.44],.026,W,.4),rod([0,.80,-.42],[0,.62,.12],.022,W,.35),rod([0,.64,-.40],[0,.34,.05],.026,W,.35),rod([0,.34,.05],[0,.72,.22],.020,W,.4),rod([0,.72,.22],[0,.84,.27],.015,D,.4));
 for(const s of[-1,1])p.push(rod([s*.045,.34,.07],[s*.06,.36,.56],.014,W,.4),rod([s*.03,.64,.18],[s*.06,.36,.56],.012,W,.4),rod([s*.062,.62,-.42],[s*.062,.36,-.62],.018,D,.35),rod([s*.03,.34,.05],[s*.05,.34,s<0?-.12:.22],.010,G,.3));
 p.push(rod([-.37,1.0,-.42],[.37,1.0,-.42],.015,D,.4),rod([0,.86,-.44],[0,.98,-.43],.018,D,.4));const sd=new THREE.SphereGeometry(.09,12,8);sd.scale(.75,.28,1.5);sd.translate(0,.86,.29);p.push(paint(sd,D,.6));return merge(p);}
export function chuteGeo(){const p=[],P=[],N=[],C=[],I=[],n=18,m=5,A=col('#d8392b'),B=col('#f3ead6');const at=(u,v)=>{const a=(u-.5)*2.0;return[Math.sin(a)*4.6,3.1+Math.cos(a)*3.0+.45*Math.sin(v*3.14),(v-.35)*2.6-.9];};for(let i=0;i<n;i++)for(let j=0;j<m;j++){const o=P.length/3,k=(i>>1)%2?A:B;for(const[a,b]of[[0,0],[1,0],[0,1],[1,1]]){const q=at((i+a)/n,(j+b)/m);P.push(q[0],q[1]+(i%2===a?.0:.0)+.12*Math.sin((i+a)*3.14),q[2]);const s=(i+a)/n-.5;N.push(Math.sin(s*2),Math.cos(s*2),.1);C.push(k[0],k[1],k[2],.8);}I.push(o,o+1,o+2,o+1,o+3,o+2);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('aCol',new THREE.Float32BufferAttribute(C,4));g.setIndex(I);p.push(g);for(const s of[-1,1])for(let i=0;i<5;i++)for(const v of[.05,.75]){p.push(rod([s*.34,.30,-.85],at(.5+s*(.08+i*.10),v),.012,col('#e9e4d8'),.6,4));}return merge(p);}
// birinci şahıs: eldivenler, kollar, kol altındaki kanat
export function wingRig(){const M=solidMat({world:false}),root=new THREE.Group(),R=col('#d8362a'),K=col('#1d2129'),W=col('#eef0f2');
 const one=(p,res,rough)=>sdfMesh(p,res,{rough,pad:.02});const wr=[.500,-.262,-.660],fi=[.448,-.205,-.775];
 const dir=new THREE.Vector3(fi[0]-wr[0],fi[1]-wr[1],fi[2]-wr[2]).normalize(),up=new THREE.Vector3(-.10,.93,.36).addScaledVector(dir,-new THREE.Vector3(-.10,.93,.36).dot(dir)).normalize(),sd=new THREE.Vector3().crossVectors(dir,up);
 const at=(a,b,c)=>[wr[0]+dir.x*a+up.x*b+sd.x*c,wr[1]+dir.y*a+up.y*b+sd.y*c,wr[2]+dir.z*a+up.z*b+sd.z*c];
 const f=[cap(at(-.01,0,0),at(.055,.004,0),.034,.036,K,.02)],kn=[];for(let i=0;i<4;i++){const c=(i-1.5)*.0245;f.push(cap(at(.05,.012,c*.9),at(.112,.014,c),.019,.0185,K,.010),cap(at(.118,.010,c),at(.121,-.026,c),.0175,.0165,K,.006),cap(at(.116,-.034,c),at(.080,-.040,c),.0160,.0150,K,.006));
  kn.push(cap(at(.018,.026,c*.86),at(.098,.0245,c*1.0),.0165,.0160,R,.005));}
 f.push(cap(at(.03,-.018,-.040),at(.085,-.030,-.052),.0195,.0165,K,.012),cap(at(.085,-.030,-.052),at(.112,-.040,-.022),.0160,.0140,K,.008));
 const cuff=(()=>{const g=new THREE.TorusGeometry(.043,.0105,12,30);g.scale(1,1,1.7);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),dir));const c=at(-.026,0,0);g.translate(...c);return paint(g,W,.75);})();
 const el=[.655,-.470,-.420],mx=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t)),q0=at(-.03,0,0),q1=mx(q0,el,.46);
 const wob=(x,y,z)=>-.0028*Math.sin((x*.6-y-z)*88)*Math.sin(x*40+1);
 const dark=sdfMesh([cap(q0,q1,.047,.058,K,.0)],.006,{rough:.8,pad:.02,disp:wob}),red=sdfMesh([cap(q1,el,.060,.074,R,.02),cap(el,[.90,-.80,-.10],.074,.09,R,.02)],.008,{rough:.72,pad:.02,disp:wob});
 const arm=merge([one(f,.0042,.42),one(kn,.0040,.6),cuff,dark,red]);
 // kol altındaki kumaş: iç kenarı siyah şerit
 const mem=()=>{const P=[],C=[],I=[],nx=14,ny=16,A=mx(q0,q1,.30),B=[.92,-.84,-.06],D=[.350,-.640,-.600],E=[.46,-1.05,-.10];for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const u=i/nx,v=j/ny,a=mx(A,D,v),b=mx(B,E,v),p=mx(a,b,u);p[1]-=.030*Math.sin(u*3.14)*(.5+.5*Math.sin(v*3.14))+.006*Math.sin(v*15+u*3);P.push(...p);const k=u<.13?K:R,sh=.86+.18*Math.sin(v*15+u*3+.8);C.push(k[0]*sh,k[1]*sh,k[2]*sh,.8);}
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1;I.push(a,b,c,b,d,c);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('aCol',new THREE.Float32BufferAttribute(C,4));g.setIndex(I);g.computeVertexNormals();return g;};
 const mg=mem(),arms=[];for(const s of[1,-1]){const g=new THREE.Group();const a=new THREE.Mesh(arm,M),m=new THREE.Mesh(mg,M);g.add(a,m);g.scale.x=s;root.add(g);arms.push({g,m,s});}root.visible=false;return{root,arms};}
