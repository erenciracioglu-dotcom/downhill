import * as THREE from 'three';
import {rng,col,cap,ell,sdfMesh,paint,merge,rod,tube,noise} from './util.js';
import {solidMat,mat} from './glsl.js';
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const SK=col('#d07c56'),SK2=col('#dd8f6a'),BLK=col('#17181b'),GRY=col('#4b4f55'),SIL=col('#a9adb0'),WHT=col('#d9d2c4'),BLU=col('#1f78c8');
const disc=(r,w,seg,c,rg)=>{const g=new THREE.CylinderGeometry(r,r,w,seg);g.rotateZ(Math.PI/2);return paint(g,c,rg);};
export function wheel(R,tr,knobs=true,spokes=20){const p=[];const t=new THREE.TorusGeometry(R,tr,12,56);t.rotateY(Math.PI/2);p.push(paint(t,col('#1b1a19'),.9));
 const rim=new THREE.TorusGeometry(R-tr*1.05,tr*.42,8,48);rim.rotateY(Math.PI/2);p.push(paint(rim,col('#26282b'),.35));
 if(knobs){const n=58;for(let i=0;i<n;i++)for(const[x,s]of i%2?[[-.35,1],[.35,1]]:[[-.86,.9],[.86,.9],[0,.9]]){const a=i/n*Math.PI*2,rr=R+tr*Math.cos(x*1.15)*1.02;const b=new THREE.BoxGeometry(tr*.42*s,tr*.26,tr*.5);b.translate(tr*x*.92,rr,0);b.rotateX(a);p.push(paint(b,col('#232120'),.95));}}
 for(let i=0;i<spokes;i++){const a=i/spokes*6.283,b=a+(i%2?.35:-.35);p.push(rod([(i%2?1:-1)*.028,Math.cos(b)*.03,Math.sin(b)*.03],[0,Math.cos(a)*(R-tr),Math.sin(a)*(R-tr)],.0016,GRY,.3,4));}
 p.push(disc(.022,.09,14,BLK,.4));const ds=new THREE.TorusGeometry(.075,.012,4,28);ds.rotateY(Math.PI/2);ds.translate(-.045,0,0);p.push(paint(ds,SIL,.25));return merge(p);}
// ---- kokpit: gidon, eller, çatal, ön teker (göz merkezli)
export function cockpit(vis){
 const M=solidMat({world:false}),skin=solidMat({world:false,extra:{}});
 const root=new THREE.Group(),steer=new THREE.Group();root.add(steer);
 const y=0,z=0; // gidon merkezi yerel orijin
 const bar=[];
 bar.push(tube([[-.385,.034,.052],[-.24,.030,.030],[-.13,.022,.010],[-.05,.0,.0],[.05,.0,.0],[.13,.022,.010],[.24,.030,.030],[.385,.034,.052]],.0145,BLK,.32,60,14));
 for(const s of[-1,1]){bar.push(rod([s*.252,.0305,.032],[s*.385,.034,.052],.0178,col('#101113'),.95,16));for(let i=0;i<15;i++){const t=i/14,g=new THREE.TorusGeometry(.0182,.0016,5,16);g.rotateY(Math.PI/2+s*.15);g.translate(s*(.258+t*.12),.0307+t*.0033,.033+t*.018);bar.push(paint(g,col('#0c0d0e'),1));}
  bar.push(rod([s*.385,.034,.052],[s*.39,.034,.0528],.0195,GRY,.3,16));bar.push(rod([s*.244,.030,.030],[s*.254,.0305,.032],.0205,col('#2a2d31'),.3,16));
  // fren: kelepçe, hazne, kol
  bar.push(rod([s*.212,.029,.026],[s*.226,.029,.028],.0215,BLK,.35,16));bar.push(rod([s*.232,.026,-.004],[s*.172,.030,-.014],.0125,BLK,.3,12,.010));bar.push(rod([s*.205,.040,-.006],[s*.180,.041,-.012],.0105,GRY,.35,10));
  bar.push(tube([[s*.215,.018,-.022],[s*.245,.010,-.050],[s*.285,.004,-.058],[s*.318,.004,-.052]],.0052,col('#33373c'),.25,14,8));
  bar.push(rod([s*.196,.012,.022],[s*.180,-.012,.026],.010,BLK,.5,10));bar.push(rod([s*.196,.0,.045],[s*.225,-.006,.050],.0065,GRY,.4,8));}
 // boğaz
 bar.push(rod([0,-.004,.005],[0,-.018,.062],.021,col('#1b1c1f'),.38,18,.0235));bar.push(rod([-.026,0,0],[.026,0,0],.0235,col('#1b1c1f'),.36,18));
 for(const s of[-1,1])for(const v of[-1,1])bar.push(rod([s*.016,v*.014,-.017],[s*.016,v*.014,-.0265],.0036,SIL,.2,8));
 bar.push(rod([0,-.052,.056],[0,.014,.074],.0235,BLK,.35,22));bar.push(rod([0,.014,.074],[0,.019,.0755],.0215,col('#5b6066'),.22,22));bar.push(rod([0,.019,.0755],[0,.0225,.0765],.0062,SIL,.15,10));
 // zil
 bar.push(rod([.078,.012,.004],[.078,.034,.004],.006,GRY,.3,8));const bz=new THREE.SphereGeometry(.0165,18,9,0,6.283,0,1.45);bz.scale(1,.85,1);bz.translate(.080,.032,.004);bar.push(paint(bz,col('#a8772a'),.22),rod([.080,.030,.004],[.106,.027,-.006],.0028,GRY,.3,6));
 // çatal
 const F=(q)=>[0,-.055-q*.93,.055-q*.40]; // çatal ekseni yönü
 bar.push(rod([0,-.052,.056],F(.1),.030,BLK,.4,18));bar.push(rod([-.076,F(.11)[1],F(.11)[2]],[.076,F(.11)[1],F(.11)[2]],.024,col('#1d1f22'),.38,14));
 for(const s of[-1,1]){const a=F(.075),b=F(.30),c=F(.62);bar.push(rod([s*.069,a[1],a[2]],[s*.069,b[1],b[2]],.0175,col('#b98a3a'),.2,14));bar.push(rod([s*.069,b[1],b[2]],[s*.069,c[1],c[2]],.023,col('#202226'),.35,14));bar.push(rod([s*.069,a[1]+.012,a[2]+.005],[s*.069,a[1]-.006,a[2]-.002],.0205,s>0?BLU:col('#30343a'),.25,16));}
 const barM=new THREE.Mesh(merge(bar),M);steer.add(barM);
 // kablolar
 const cb=[];for(const s of[-1,1]){cb.push(tube([[s*.172,.030,-.014],[s*.115,.012,-.082],[s*.035,-.022,-.112],[s*-.02,-.085,-.075],[s*-.02,-.17,-.03]],.0027,BLK,.45,36,6));cb.push(tube([[s*.180,-.004,.02],[s*.10,-.018,-.05],[s*.0,-.040,-.095],[s*-.035,-.12,-.05],[s*-.03,-.2,.03]],.0025,col('#22252a'),.45,36,6));}
 steer.add(new THREE.Mesh(merge(cb),M));
 const fw=new THREE.Mesh(wheel(.345,.031),M);const ax=F(.66);fw.position.set(0,ax[1]-.02,ax[2]-.03);steer.add(fw);
 // gövde (kadro)
 const fr=[];const hT=[0,-.075,.062],hB=[0,-.205,.012];fr.push(rod(hT,hB,.029,WHT,.35,20));
 fr.push(tube([[0,-.115,.052],[0,-.150,.18],[0,-.205,.40],[0,-.26,.62]],.0235,WHT,.33,24,16));fr.push(tube([[0,-.19,.02],[0,-.36,.14],[0,-.62,.34]],.030,WHT,.35,20,16));
 fr.push(tube([[0,-.1265,.10],[0,-.157,.22]],.0239,BLU,.3,8,16));fr.push(tube([[0,-.171,.26],[0,-.182,.30]],.0239,col('#22252a'),.3,6,16));
 root.add(new THREE.Mesh(merge(fr),M));
 // el: SDF
 const K=.012,p=[];const kx=[.283,.305,.327,.348];
 p.push(cap([.337,.058,.115],[.322,.062,.055],.0235,.026,SK,.02));               // el ayası üst
 for(let i=0;i<4;i++)p.push(cap([.324+(i-1.5)*.012,.060,.075],[kx[i],.060-(i===3?.004:0),.022],.0155,.0125,SK,.014));
 for(let i=0;i<4;i++){const x=kx[i],r=[.0108,.0112,.0108,.0096][i];if(i===0){p.push(cap([x,.061,.020],[x-.004,.045,-.022],r+.001,r,SK2,.006));p.push(cap([x-.004,.045,-.022],[x-.002,.018,-.052],r,r-.001,SK2,.004));p.push(cap([x-.002,.018,-.052],[x+.004,-.002,-.046],r-.001,r-.002,SK2,.004));}
  else{p.push(cap([x,.060,.020],[x,.046,-.004],r+.001,r,SK2,.006));p.push(cap([x,.046,-.004],[x,.022,.002],r,r-.0005,SK2,.004));p.push(cap([x,.022,.002],[x-.002,.010,.024],r-.0005,r-.0015,SK2,.004));}}
 p.push(cap([.306,.050,.085],[.272,.030,.066],.0165,.0135,SK,.014));p.push(cap([.272,.030,.066],[.254,.008,.044],.0128,.0110,SK2,.008));p.push(cap([.254,.008,.044],[.256,.000,.018],.0108,.0092,SK2,.005));
 p.push(cap([.337,.056,.118],[.372,.020,.215],.0235,.031,SK,.02));p.push(cap([.372,.020,.215],[.455,-.075,.42],.032,.046,SK,.03));p.push(cap([.455,-.075,.42],[.47,-.06,.62],.046,.05,SK,.03));
 const hg=sdfMesh(p,.0042,{rough:.55,pad:.02,disp:(x,y,z)=>-.0006*Math.sin(x*260)*Math.sin(z*120+y*90)});
 { // eklem kızarıklığı ve damar/kıl tonu
  const c=hg.attributes.aCol,q=hg.attributes.position;for(let i=0;i<c.count;i++){const x=q.getX(i),yy=q.getY(i),zz=q.getZ(i);let k=.9+.25*noise(x*60+9,zz*50+yy*40);let red=0;for(const X of kx){red=Math.max(red,1-Math.hypot(x-X,yy-.068,zz-.02)/.016,1-Math.hypot(x-X,yy-.05,zz+.008)/.013);}c.setXYZ(i,c.getX(i)*k*(1+.12*Math.max(0,red)),c.getY(i)*k*(1-.22*Math.max(0,red)),c.getZ(i)*k*(1-.22*Math.max(0,red)));}}
 const watch=[];{const g=new THREE.TorusGeometry(.029,.0075,8,28);g.scale(1,1,1.6);const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),new THREE.Vector3(.035,-.036,.097).normalize());g.applyQuaternion(q);g.translate(.352,.041,.158);watch.push(paint(g,col('#15171a'),.6));watch.push(rod([.352,.069,.166],[.352,.078,.169],.017,col('#22262c'),.3,20));watch.push(rod([.352,.078,.169],[.352,.0788,.1692],.0145,col('#39d0a8'),.2,20));}
 for(const s of[1,-1]){const h=new THREE.Mesh(hg,skin);h.scale.x=s;steer.add(h);}const wm=new THREE.Mesh(merge(watch),M);wm.scale.x=-1;steer.add(wm);
 return{root,steer,wheel:fw,mat:M};}
// ---- önde giden bisikletçi
export function riderGeo(helm='#2a7fd0',jack='#a3211f',pack='#4a1013'){
 const H=col(helm),J=col(jack),Pk=col(pack),KH=col('#a88d62'),SH=col('#2b2622'),p=[];const k=.05;
 p.push(cap([0,1.0,.34],[0,1.30,-.06],.155,.165,J,.06));p.push(cap([-.16,1.33,-.10],[.16,1.33,-.10],.085,.085,J,.06));
 p.push(ell([0,1.36,.12],[.15,.13,.22],Pk,.03));p.push(ell([0,1.27,.24],[.13,.12,.14],Pk,.03));
 p.push(cap([0,1.36,-.16],[0,1.47,-.25],.055,.06,SK,.03));p.push(ell([0,1.53,-.29],[.10,.125,.125],SK,.02));
 for(const s of[-1,1]){p.push(cap([s*.2,1.32,-.12],[s*.40,1.16,-.20],.062,.05,J,.04));p.push(cap([s*.40,1.16,-.20],[s*.35,1.045,-.42],.046,.036,s<0?SK:SK,.02));p.push(ell([s*.35,1.04,-.44],[.045,.035,.045],col('#22252a'),.01));
  p.push(cap([s*.1,.99,.34],[s*.15,.70,s<0?-.04:.06],.105,.078,KH,.05));const fz=s<0?-.13:.22;p.push(cap([s*.15,.70,s<0?-.04:.06],[s*.13,.44,fz+.04],.056,.04,SK,.03));p.push(cap([s*.13,.40,fz+.05],[s*.13,.365,fz-.10],.045,.038,SH,.02));}
 const body=sdfMesh(p,.022,{rough:.8,disp:(x,y,z)=>.008*Math.sin(x*31+y*23)*Math.sin(z*27+y*19)});
 const hl=new THREE.SphereGeometry(.142,24,12,0,6.283,0,1.75);hl.scale(.88,.95,1.12);hl.rotateX(-.25);hl.translate(0,1.565,-.29);const parts=[body,paint(hl,H,.25)];
 for(let i=-1;i<=1;i++)parts.push(rod([i*.045,1.69-.012*Math.abs(i),-.22],[i*.05,1.62,-.12],.012,BLK,.5,6));
 const D=BLK;parts.push(rod([0,.60,-.40],[0,.86,-.44],.026,WHT,.4),rod([0,.80,-.42],[0,.62,.12],.022,WHT,.35),rod([0,.64,-.40],[0,.34,.05],.026,WHT,.35),rod([0,.34,.05],[0,.72,.22],.020,WHT,.4),rod([0,.72,.22],[0,.84,.27],.015,D,.4));
 for(const s of[-1,1]){parts.push(rod([s*.045,.34,.07],[s*.06,.36,.56],.014,WHT,.4),rod([s*.03,.64,.18],[s*.06,.36,.56],.012,WHT,.4),rod([s*.062,.62,-.42],[s*.062,.36,-.62],.018,D,.35));parts.push(rod([s*.03,.34,.05],[s*.05,.34,s<0?-.12:.22],.010,GRY,.3));}
 parts.push(rod([-.37,1.0,-.42],[.37,1.0,-.42],.015,D,.4),rod([0,.86,-.44],[0,.98,-.43],.018,D,.4));const sd=new THREE.SphereGeometry(.09,12,8);sd.scale(.75,.28,1.5);sd.translate(0,.86,.29);parts.push(paint(sd,D,.6));
 return merge(parts);}
export function sheepGeo(face='#d9cbb4'){const W=col('#d8ccb2'),W2=col('#e6dcc6'),F=col(face),p=[];p.push(ell([0,.62,.05],[.27,.27,.46],W,.06),ell([0,.68,-.18],[.24,.25,.26],W2,.08),ell([0,.66,.32],[.25,.25,.24],W2,.08));
 p.push(cap([0,.76,-.40],[0,.84,-.52],.12,.11,W2,.05));p.push(cap([0,.86,-.54],[0,.76,-.70],.085,.052,F,.03));for(const s of[-1,1]){p.push(cap([s*.07,.88,-.52],[s*.18,.85,-.50],.03,.018,F,.01));for(const z of[-.24,.34])p.push(cap([s*.13,.45,z],[s*.13,.05,z+.01],.045,.034,col('#8d7a60'),.03));}
 return sdfMesh(p,.045,{rough:.95,disp:(x,y,z)=>y>.4&&z>-.5?.028*Math.sin(x*34)*Math.sin(y*37)*Math.sin(z*33):0});}
export function hikerGeo(sh,pa,hat){const S=col(sh),P=col(pa),p=[];p.push(cap([0,.98,0],[0,1.38,0],.15,.17,S,.05),cap([-.15,1.42,0],[.15,1.42,0],.07,.07,S,.05),cap([0,1.46,0],[0,1.56,-.01],.05,.05,SK,.02),ell([0,1.66,-.01],[.095,.125,.11],SK,.02),ell([0,1.72,.015],[.105,.09,.12],col(hat),.01));
 p.push(ell([0,1.22,.17],[.13,.2,.09],col('#38424c'),.02));for(const s of[-1,1]){p.push(cap([s*.08,.95,0],[s*.10,.52,s*.03],.09,.065,P,.04),cap([s*.10,.52,s*.03],[s*.11,.10,0],.058,.042,SK,.02),cap([s*.11,.06,.03],[s*.11,.05,-.12],.045,.04,col('#3a2a1e'),.02));}
 p.push(cap([-.19,1.40,0],[-.30,1.16,-.03],.052,.042,S,.03),cap([-.30,1.16,-.03],[-.27,.94,-.14],.038,.03,SK,.02));
 p.push(cap([.19,1.41,0],[.36,1.58,-.04],.052,.042,S,.03),cap([.36,1.58,-.04],[.32,1.86,-.06],.038,.03,SK,.02),ell([.32,1.91,-.06],[.035,.05,.025],SK,.01));return sdfMesh(p,.026,{rough:.85});}
const leaf=(n,sph,sz,cs,seed,up=.35)=>{const r=rng(seed),P=[],N=[],C=[],I=[];const tot=sph.reduce((a,s)=>a+s[3]*s[3],0);
 for(const s of sph){const m=Math.round(n*s[3]*s[3]/tot);for(let i=0;i<m;i++){const u=r()*2-1,q=r()*6.283,k=Math.sqrt(1-u*u);const d=new THREE.Vector3(k*Math.cos(q),u*.92+up*.1,k*Math.sin(q)).normalize();const rr=s[3]*(.80+.26*r()),c=new THREE.Vector3(s[0],s[1],s[2]).addScaledVector(d,rr);
   const t=new THREE.Vector3(r()-.5,r()-.5,r()-.5).cross(d).normalize(),b=new THREE.Vector3().crossVectors(d,t).addScaledVector(d,(r()-.5)*1.3).normalize();const z=sz*(.6+r()*.8),o=P.length/3;const sh=.55+.55*(d.y*.5+.5)+.25*(r()-.5);const cc=cs[Math.floor(r()*cs.length)];
   const nn=d.clone().addScaledVector(new THREE.Vector3(r()-.5,r()-.5,r()-.5),.7).normalize();
   for(const[a,e]of[[-1,-.35],[-.1,-1],[1,-.2],[.55,.8],[-.6,.9]]){P.push(c.x+(t.x*a+b.x*e)*z,c.y+(t.y*a+b.y*e)*z,c.z+(t.z*a+b.z*e)*z);N.push(nn.x,nn.y,nn.z);C.push(cc[0]*sh,cc[1]*sh,cc[2]*sh,.85);}I.push(o,o+1,o+2,o,o+2,o+3,o,o+3,o+4);}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('aCol',new THREE.Float32BufferAttribute(C,4));g.setIndex(I);return g;};
const pineGeo=(n,sz,seed)=>{const r=rng(seed),P=[],N=[],C=[],I=[];const cs=[col('#1c4a2a'),col('#2b6334'),col('#143a22')];for(let i=0;i<n;i++){const t=Math.pow(r(),1.25),y=1+t*9.4,R=(1-t)*2.35+.12,lay=.72+.28*Math.abs(Math.sin(y*3.6)),q=r()*6.283,d=[Math.cos(q),Math.sin(q)];const rr=R*lay*(.72+.3*r()),z=sz*(.55+.7*(1-t)),o=P.length/3,cc=cs[i%3],sh=.7+.7*r();
  const x=d[0]*rr,zz=d[1]*rr;const L=z*1.7;for(const[a,e,dy]of[[0,.55*L,-.30*L],[-z*.55,-.1*L,.02],[0,-.65*L,.26*L],[z*.55,-.1*L,.02]]){P.push(x+d[0]*e-d[1]*a,y+dy,zz+d[1]*e+d[0]*a);N.push(d[0]*.75+(r()-.5)*.4,.65,d[1]*.75+(r()-.5)*.4);C.push(cc[0]*sh,cc[1]*sh,cc[2]*sh,.9);}I.push(o,o+1,o+2,o,o+2,o+3);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('aCol',new THREE.Float32BufferAttribute(C,4));g.setIndex(I);return merge([g,rod([0,-.4,0],[0,8.5,0],.17,col('#4a3626'),.9,6,.04)]);};
export function rockGeo(seed,c='#a89077',res=4){let g=new THREE.IcosahedronGeometry(1,res);g.deleteAttribute('uv');g.deleteAttribute('normal');g=mergeVertices(g,1e-4);const p=g.attributes.position,r=rng(seed),pl=[];for(let i=0;i<13;i++){const v=new THREE.Vector3(r()-.5,r()-.5,r()-.5).normalize();pl.push([v,.62+r()*.3]);}
 const v=new THREE.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);let k=1;for(const[n,d]of pl){const q=v.dot(n);if(q>0)k=Math.min(k,d/q);}k*=1+.05*(noise(v.x*6+9,v.z*6+v.y*4)-.5);p.setXYZ(i,v.x*k,v.y*k*.8,v.z*k);}
 g.computeVertexNormals();return paint(g,col(c),.9);}
export function scatterModels(gnd=true){
 const G=['#1f5a22','#35762a','#4f9034','#276a2c'].map(col);const wm=()=>solidMat({gnd,wind:.012,vfx:'vC.rgb*=inst.x;'}),sm=()=>solidMat({gnd,vfx:'vC.rgb*=inst.x;'});
 const tr=(n,sz,sd)=>merge([leaf(n,[[0,4.6,0,2.0],[1.3,3.9,.5,1.5],[-1.2,4.0,-.6,1.55],[.3,3.6,-1.3,1.4],[-.4,3.5,1.3,1.4],[.2,6.0,0,1.35]],sz,G,sd),rod([0,-.6,0],[.1,3.8,0],.22,col('#5b4632'),.9,7,.12)]);
 const G2=['#2a6a22','#43882c','#5f9f36','#86a83c'].map(col);
 const bu=(n,sz,sd)=>leaf(n,[[0,.75,0,.95],[.85,.55,.3,.7],[-.75,.5,-.35,.75],[.1,.5,-.85,.65],[-.2,.45,.85,.6]],sz,G2,sd);
 const M=(geo,m,max,shadow=true)=>({geo,mat:m,max,shadow});
 return{tree:M(tr(2100,.215,1),wm(),900),treeL:M(tr(230,.60,2),wm(),7000,false),pine:M(pineGeo(2100,.27,3),wm(),900),pineL:M(pineGeo(230,.72,4),wm(),7000,false),bush:M(bu(1300,.105,5),wm(),700),bushL:M(bu(120,.33,6),wm(),4000,false),stone:M(rockGeo(3,'#c4aa8a',1),sm(),1400,false)};}
export const signMat=map=>mat(/*glsl*/`varying vec2 vU;varying vec3 vW,vN;varying float vS;void main(){vU=uv;vec3 p=position;p.z+=sin(uTime*3.+p.x*1.6)*.05*(1.-uv.y);vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vS=latShadow(w.xyz,uSun);gl_Position=projectionMatrix*viewMatrix*w;}`,/*glsl*/`
uniform sampler2D uMap;varying vec2 vU;varying vec3 vW,vN;varying float vS;void main(){vec4 t=texture2D(uMap,gl_FrontFacing?vU:vec2(1.-vU.x,vU.y));if(t.a<.4)discard;vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 a=t.rgb*t.rgb;vec3 c=light(a,n,normalize(uEye-vW),.8,vS,1.)+a*.55;gl_FragColor=vec4(haze(c,vW),.75);}`,{uMap:{value:map}},{side:THREE.DoubleSide});
export function bellGeo(){const pr=[[.0,.36],[.05,.355],[.10,.33],[.13,.27],[.145,.18],[.17,.08],[.225,.02],[.235,0],[.20,.0]].map(([x,y])=>new THREE.Vector2(x,y-.17));const g=new THREE.LatheGeometry(pr,20);const t=new THREE.TorusGeometry(.055,.016,6,14);t.translate(0,.23,0);const b=new THREE.SphereGeometry(.05,10,8);b.translate(0,-.19,0);const Y=col('#f0b028');return merge([paint(g,Y,.25),paint(t,col('#8a3b1c'),.6),paint(b,col('#c88716'),.3)]);}
export function logGeo(){const p=[rod([-1.7,.24,0],[1.7,.27,0],.27,col('#e9dfc8'),.95,14,.23)];for(const[x,w]of[[-1.45,.10],[-.95,.05],[-.38,.13],[.22,.06],[.7,.11],[1.32,.07]])p.push(rod([x,.245+x*.009,0],[x+w,.246+x*.009,0],.266-x*.011,col('#3b3029'),.95,14,.266-x*.011));for(const x of[-.12,1.0])p.push(rod([x,.25,0],[x+.16,.25,0],.272-x*.011,col('#d8402c'),.8,14,.272-x*.011));for(let i=0;i<4;i++)p.push(rod([-1.2+i*.8,.3,0],[-1.15+i*.8,.62,.18*(i%2?1:-1)],.04,col('#cfc3a8'),.95,6));p.push(rod([-1.72,.24,0],[-1.7,.24,0],.262,col('#c39a68'),.9,14),rod([1.7,.27,0],[1.72,.27,0],.222,col('#c39a68'),.9,14));return merge(p);}
export function gateGeo(){const W=col('#6d4a2c'),p=[];for(const s of[-1,1]){p.push(rod([s*1.95,-1.5,0],[s*1.9,4.7,0],.11,W,.9,8,.085),rod([s*1.95,.15,0],[s*1.3,-.4,.8],.05,W,.9,6));for(let i=0;i<3;i++){const t=new THREE.TorusGeometry(.115,.022,5,12);t.rotateX(1.57);t.translate(s*1.915,2.6+i*.07,0);p.push(paint(t,col('#c9b48a'),.9));}}p.push(rod([-2.35,4.45,0],[2.35,4.45,0],.10,W,.9,8));return merge(p);}
