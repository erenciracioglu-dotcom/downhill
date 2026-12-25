import * as THREE from 'three';
import {clamp,lerp,sstep,rng,noise,hash2,DEV} from './util.js';
import {mat,solidMat} from './glsl.js';
import {BOT} from './path.js';
const CL=48;
const OFF=(()=>{const a=[0];let x=0;const push=(to,st)=>{while(x<to-1e-6){x+=st;a.push(x);}};push(4.2,.35);push(13,.8);push(42,2.4);push(160,9.8);push(720,50);push(2100,230);return[...a.slice(1).reverse().map(v=>-v),...a];})();
const NC=OFF.length;
const terrMat=(cityOn)=>mat(/*glsl*/`
attribute vec4 aD;varying vec3 vN,vW;varying vec4 vD;varying float vSk;varying float vS;
void main(){vec4 w=modelMatrix*vec4(position,1.);w.y+=beast(w.xyz);vW=w.xyz;vN=normal;vD=aD;vSk=-w.z<uBn.x&&-w.z>=uBst.x&&uBst.x>0.?uBn.y:0.;vS=latShadow(w.xyz+vec3(0.,4.,0.),uSun);gl_Position=projectionMatrix*viewMatrix*w;}`,/*glsl*/`
varying vec3 vN,vW;varying vec4 vD;varying float vSk;varying float vS;
void main(){if(vSk<-60.)discard;vec3 n=normalize(vN);vec3 v=normalize(uEye-vW);float dist=length(uEye-vW);vec2 p=vW.xz;float d=vD.x,w=vD.y,ad=abs(d);
 vec4 n0=texture2D(uNoise,p*.0045),n1=texture2D(uNoise,p*.031),n2=texture2D(uNoise,p*.17),n3=texture2D(uNoise,p*.71);
 float near=1.-smoothstep(12.,70.,dist);
 // toprak maskesi
 float edge=ad-w+(n2.g-.5)*.50+(n3.r-.5)*.12+(n1.g-.5)*.75;
 float dirt=1.-smoothstep(-.10,.20,edge);
 float worn=(1.-smoothstep(0.,3.6*vD.z+.8,ad-w))*vD.z; dirt=max(dirt,smoothstep(.60,.74,n2.g*.7+n3.g*.3+worn*.22-.02)*step(.05,worn));
 // çim
 vec3 g1=vec3(.020,.050,.015),g2=vec3(.060,.112,.028),g3=vec3(.150,.170,.050);
 vec3 grass=mix(g1,g2,smoothstep(.25,.75,n1.r*.55+n0.g*.45));grass=mix(grass,g3,smoothstep(.62,.9,n0.r*.5+n1.g*.5)*.55);
 float blade=mix(.5,n3.b*.6+n3.g*.4,near);grass*=.72+.56*blade;grass*=.74+.52*n2.r;grass=mix(grass,grass*vec3(1.35,1.18,.9),smoothstep(.5,.7,n1.g)*.6);{float bp=texture2D(uNoise,p*vec2(.052,.021)+n0.rg*.4).r;grass=mix(grass,grass*vec3(1.55,1.30,.85),smoothstep(.54,.66,bp)*.75);grass=mix(grass,grass*vec3(.58,.72,.86),smoothstep(.46,.36,bp)*.75);}
 grass*=1.-.38*(1.-smoothstep(.0,.55,abs(edge-.30)))*(1.-dirt);
 // çiçekler
 vec2 fc0=floor(p*1.7),fo=vec2(h21(fc0),h21(fc0+7.7));float fpt=texture2D(uNoise,p*.013+.37).g;float fl=smoothstep(.115,.075,length(fract(p*1.7)-.25-.5*fo)/(.7+.6*fo.x))*step(.78,h21(fc0+3.1)*.42+smoothstep(.42,.72,fpt)*.62);
 // toprak rengi
 vec3 dc=mix(vec3(.21,.100,.043),vec3(.41,.225,.105),n2.r*.65+n3.g*.35);dc=mix(dc,vec3(.47,.31,.18),smoothstep(.45,.8,n1.r)*.6);
 float rut=smoothstep(.32,.05,abs(ad-w*.38));dc*=1.-.22*rut;dc*=.80+.36*n3.b*mix(.7,1.,near);dc*=.88+.22*texture2D(uNoise,p*vec2(1.9,1.9)).g;
 float sr=.03+.15*n3.r*n3.r*n2.g*2.;float st=smoothstep(sr+.03,sr,texture2D(uNoise,p*.33+n2.rg*.02).a)*smoothstep(.40,.62,n2.r)*step(.35,h21(floor(p*2.6)));dc=mix(dc,vec3(.30,.235,.17)*(.5+.8*n3.r),st*.75*near);
 vec3 bn=vec3(n3.g-.5,0.,n3.r-.5)*(.42*near)+vec3(n2.g-.5,0.,n2.r-.5)*.28;
 // kaya
 float ny=n.y;vec3 tw=abs(n);tw/=(tw.x+tw.y+tw.z);
 float zz=vW.y;vec4 rx=texture2D(uNoise,vW.zy*vec2(.045,.028)),rz=texture2D(uNoise,vW.xy*vec2(.045,.028));vec4 rk=mix(rz,rx,tw.x/(tw.x+tw.z+.001));
 vec4 rx2=texture2D(uNoise,vW.zy*.23),rz2=texture2D(uNoise,vW.xy*.23);vec4 rk2=mix(rz2,rx2,tw.x/(tw.x+tw.z+.001));
 float strata=texture2D(uNoise,vec2(zz*.035+rk.r*.12,.3)).g;
 vec3 rock=mix(vec3(.17,.120,.092),vec3(.45,.355,.265),smoothstep(.25,.75,rk.g*.5+strata*.55));rock=mix(rock,rock*vec3(.72,.78,.95),smoothstep(.5,.7,rk.r)*.7);rock*=.70+.42*rk2.g+.2*rk2.r;{float sb=fract(zz*.115+rk.g*1.7+rk2.r*.35);rock*=1.-.30*smoothstep(.72,.90,sb)*(1.-smoothstep(.94,1.,sb));rock=mix(rock,rock*vec3(1.18,.98,.80),smoothstep(.35,.7,texture2D(uNoise,vec2(zz*.012,.7)).g)*.7);}rock*=.62+.42*smoothstep(.0,.10,abs(rk.r-.5+(rk2.g-.5)*.22))*smoothstep(.0,.07,abs(rk2.r-.46));
 float rockM=smoothstep(.70,.52,ny+(n2.r-.5)*.22+(rk2.g-.5)*.12);
 float moss=smoothstep(.55,.75,n1.r*.6+rk.r*.4);rock=mix(rock,grass*1.1,moss*.75*smoothstep(.35,.6,ny+.1));
 // devin derisi: çatlak plakalar, dik yerlerde ve yer yer çimin arasında görünür
 float bs=-vW.z,bk=uBst.x<0.?0.:step(uBst.x-1.,bs)*(uBst.z>0.?1.-smoothstep(uBst.y-uBst.z,uBst.y-60.,bs):step(bs,uBst.y+1.));
 float tl=uTl<0.?0.:smoothstep(uTl,uTl+190.,bs)*(1.-smoothstep(9640.,9685.,bs));bk=max(bk,tl);
 if(bk>0.){vec2 hp=mix(vW.xz,mix(vW.xy,vW.zy,tw.x/(tw.x+tw.z+.001)),smoothstep(.75,.45,ny));vec4 c1=texture2D(uNoise,hp*.0042+n1.rg*.010),c2=texture2D(uNoise,hp*.019+.3);float cr=smoothstep(.62,.86,c1.a),cr2=smoothstep(.60,.84,c2.a);
  vec3 hd=mix(vec3(.085,.088,.070),vec3(.215,.195,.150),smoothstep(.25,.75,c2.g*.6+rk.g*.4));hd*=.78+.44*rk2.g;hd=mix(hd,hd*vec3(.80,1.10,.78),smoothstep(.45,.65,n1.g)*.7);hd*=1.-.52*cr2*(1.-smoothstep(500.,1400.,dist));hd=mix(hd,vec3(.030,.032,.026),cr*.85);
  if(tl>0.){float rg=abs(fract(bs/3.6+(n2.r-.5)*.5+vD.x*vD.x*.0016)-.5),kl=abs(fract(vD.x/2.7+floor(bs/3.6+(n2.r-.5)*.5+vD.x*vD.x*.0016+.5)*.5)-.5);float cs=max(smoothstep(.13,.02,rg),smoothstep(.10,.02,kl)*.8)*(1.-smoothstep(60.,260.,dist)*.6);vec3 th=mix(vec3(.050,.062,.034),vec3(.125,.120,.070),rk2.g*.6+n2.g*.4)*(1.-.72*cs)*(.85+.5*smoothstep(.13,.4,rg));hd=mix(hd,th,tl);}
  rock=mix(rock,hd,bk);float ex=smoothstep(.57,.68,n0.g*.55+n1.r*.45)*smoothstep(4.,10.,ad)*bk;ex=max(ex,tl*smoothstep(-.4,1.1,ad-w-.9+(n1.r-.5)*3.+(rk2.g-.5)*2.));rockM=max(rockM,ex*.94);grass=mix(grass,grass*vec3(.80,.92,.80),bk);}
 // yamaç ormanı
 float far=smoothstep(26.,60.,ad+(n0.r-.5)*40.);float forest=far*smoothstep(.36,.52,n0.g*.6+n1.r*.25+.12)*(1.-rockM*.75);
 vec3 fc=mix(vec3(.010,.034,.012),vec3(.040,.085,.020),n2.g*.6+n3.r*.4);
 vec3 a=mix(grass,rock,rockM);bn=mix(bn,(vec3(rk2.r,rk2.g,rk2.a)-.5)*.85,rockM);
 a=mix(a,fc,forest);
 float dm=dirt*(1.-smoothstep(12.,22.,ad))*(1.-rockM*.6);a=mix(a,dc,dm);
 a=mix(a,(fo.y<.5?vec3(.62,.60,.52):fo.y<.78?vec3(.62,.42,.04):vec3(.50,.20,.34)),fl*(1.-dm)*(1.-rockM)*(1.-forest)*smoothstep(150.,60.,dist)*smoothstep(3.,9.,dist)*.9);
 n=normalize(n+bn*(1.-forest*.5)*clamp(dot(n,uSun)*2.-.25,.08,1.));
${cityOn?/*glsl*/` if(vD.w>.01){ // arnavut kaldırımı
  float al=vW.z;vec2 q=vec2(d/.36,al/.25);float rw=floor(q.y);q.x+=.5*mod(rw,2.)+h11(rw)*.3;vec2 id=floor(q),f=abs(fract(q)-.5);vec2 fw=fwidth(q);float dt=1.-smoothstep(.25,.9,max(fw.x,fw.y));float gr=smoothstep(.36,.46,max(f.x,f.y+.02))*dt;float hs=h21(id);
  vec3 st=mix(vec3(.165,.140,.115),vec3(.30,.255,.200),smoothstep(.3,.7,n1.g*.6+n2.r*.4));st*=mix(1.,.74+.52*hs,dt);st=mix(st,st*vec3(.80,.90,1.08),smoothstep(.45,.65,n0.g+n1.r*.3-.15));
  float mid=smoothstep(.95,.85,ad);vec2 q2=vec2(d/.62,al/.95);q2.x+=.5*mod(floor(q2.y),2.);vec2 f2=abs(fract(q2)-.5);vec3 fs=vec3(.345,.300,.235)*(.84+.3*h21(floor(q2)))*(.9+.2*n2.g);float g2=smoothstep(.45,.485,max(f2.x,f2.y))*dt;st=mix(st,fs,mid);gr=mix(gr,g2,mid);
  st*=1.-.42*gr;st=mix(st,vec3(.075,.120,.035),gr*smoothstep(.45,.65,n1.r)*.7*(1.-mid));
  float cb=smoothstep(w-.78,w-.70,ad);st=mix(st,vec3(.36,.315,.25)*(.85+.25*h11(floor(al/1.1)+3.)),cb);st*=1.-.4*smoothstep(.10,.0,abs(ad-w+.80));
  float sr=clamp(vD.z,0.,1.);if(sr>.02){float y=vW.y/.17;float fy=fract(y),fs2=fwidth(y);float rs=smoothstep(.42,.30,fy)*(1.-smoothstep(.4,1.2,fs2));st=mix(st,mix(vec3(.38,.335,.265),vec3(.15,.13,.115),rs)*(.88+.24*h21(vec2(floor(y),floor(d/.9)))),smoothstep(.1,.5,sr));}
  float pk=smoothstep(.02,.3,-vD.z)*step(ad,2.05);if(pk>0.){float bx=al/.32;float pg=smoothstep(.42,.48,abs(fract(bx)-.5));st=mix(st,mix(vec3(.42,.255,.13),vec3(.30,.17,.085),h11(floor(bx)))*(.85+.3*n3.g)*(1.-.6*pg),pk);}
  st=mix(st,mix(vec3(.17,.15,.12),grass,max(smoothstep(.45,.6,n1.g),smoothstep(-2.,8.,vW.z+9700.))),smoothstep(w+.2,w+2.,ad));
  a=mix(a,st,vD.w);n=normalize(mix(n,normalize(vN),vD.w));}
`:''}
 float vis=vS*shadowAt(vW,.0009);
 float ao=.72+.28*smoothstep(.2,.9,ny);ao*=mix(1.,.55+.6*n2.g,forest);
 // çimde ışık sızması
 float tr=pow(max(dot(-v,uSun),0.),3.)*(1.-dm)*(1.-rockM);
 vec3 c=light(a,n,v,.92,vis,ao)+a*uSunCol*tr*.5*vis;
 gl_FragColor=vec4(haze(c,vW),1.);}`);
const GN=DEV.lo?6500:17000; // kesit başına çim öbeği
export class Terrain{
 constructor(scene,path,models){this.scene=scene;this.path=path;this.models=models;this.mat=terrMat(false);this.matC=terrMat(true);this.chunks=new Map();this.jobs=[];this.dirty=true;
  const idx={};this.idx=idx;for(const rows of[96,24,8]){const I=[];for(let r=0;r<rows;r++)for(let c=0;c<NC-1;c++){const a=r*NC+c,b=a+1,e=a+NC,f=e+1;I.push(a,b,e,b,f,e);}idx[rows]=new THREE.BufferAttribute(new Uint32Array(I),1);}
  this.grass=makeGrass();scene.add(this.grass);
  this.inst={};for(const k of Object.keys(models)){const m=models[k];const g=m.geo;const im=new THREE.InstancedMesh(g,m.mat,m.max);im.count=0;im.frustumCulled=false;const a=new THREE.InstancedBufferAttribute(new Float32Array(m.max*4),4);g.setAttribute('aInst',a);if(m.shadow)im.layers.enable(1);scene.add(im);this.inst[k]=im;}}
 setPath(p){for(const c of this.chunks.values()){this.scene.remove(c.mesh);c.mesh.geometry.dispose();}this.chunks.clear();this.jobs=[];this.path=p;this.dirty=true;}
 lodFor(k,s){const a=k*CL-s;if(a<-CL*2)return 0;return a<70?96:a<330?24:8;}
 update(s,budget){const k0=Math.floor((s-40)/CL),k1=Math.floor((s+2150)/CL);
  for(const[k,c]of this.chunks)if(k<k0||k>k1){this.scene.remove(c.mesh);c.mesh.geometry.dispose();this.chunks.delete(k);this.dirty=true;}
  // iş sırası: yakın önce
  if(!this.job){let best=null,bp=1e9;for(let k=Math.max(k0,-2);k<=k1;k++){const want=this.lodFor(k,s),c=this.chunks.get(k);const have=c?c.rows:0;if(have<want){const pr=(c?300:0)+(k*CL-s)*(have===0?.3:1)-(want===96?500:0);if(pr<bp){bp=pr;best={k,want,scat:!c,grass:want===96};}}}
   if(best)this.job=this.build(best.k,best.want,best.scat,best.grass);}
  const t=performance.now();while(this.job){if(this.job.next().done)this.job=null;if(performance.now()-t>budget)break;if(!this.job)break;}
  if(this.dirty){this.dirty=false;this.rebuild(s);this.lastRe=s;}else if(Math.abs(s-(this.lastRe||0))>18){this.rebuild(s);this.lastRe=s;}
  return !!this.job;}
 loadAll(s){let n=0;do{this.update(s,1e9);n++;}while((this.job||this.missing(s))&&n<400);this.dirty=true;this.update(s,0);}
 missing(s){const k0=Math.floor((s-40)/CL),k1=Math.floor((s+2150)/CL);for(let k=Math.max(k0,-2);k<=k1;k++){const c=this.chunks.get(k);if(!c||c.rows<this.lodFor(k,s))return true;}return false;}
 *build(k,rows,scat,grass){const P=this.path,s0=k*CL,st=CL/rows,R=rows+1;
  const cx=P.at(P.X,Math.max(0,s0)),cy=P.lineY(Math.max(0,s0));
  const Hh=new Float32Array((R+2)*NC),Xx=new Float64Array((R+2)*NC),sc=new Float32Array(R+2);
  for(let r=-1;r<=R;r++){const s=s0+r*st,x0=P.at(P.X,Math.max(s,0));for(let c=0;c<NC;c++){const x=x0+OFF[c];Xx[(r+1)*NC+c]=x;Hh[(r+1)*NC+c]=P.HS(Math.max(s,0),x);}if((r&7)===7)yield;}
  const pos=new Float32Array(R*NC*3),nor=new Float32Array(R*NC*3),aD=new Float32Array(R*NC*4);
  for(let r=0;r<R;r++){const s=s0+r*st,cs=P.at(P.C,Math.max(s,0)),w=P.at(P.W,Math.max(s,0));
   const worn=clamp(sstep(1.2,3,w)*.8+sstep(.012,.024,Math.abs(P.at(P.K,Math.max(s,0))))*.6+P.gz(s)*.1+P.at(P.kf,Math.max(s,0))*.2);
   const cz=P.at(P.cz,Math.max(s,0)),stq=P.at(P.st,Math.max(s,0)),kf=P.at(P.kf,Math.max(s,0));
   for(let c=0;c<NC;c++){const i=(r+1)*NC+c,o=r*NC+c,cl=c>0?c-1:0,cr=c<NC-1?c+1:c;
    // x-yönü türev, sonra z-yönü (kaymış ızgara düzeltmesi)
    const dHx=(Hh[(r+1)*NC+cr]-Hh[(r+1)*NC+cl])/(Xx[(r+1)*NC+cr]-Xx[(r+1)*NC+cl]);
    const dX=(Xx[i+NC]-Xx[i-NC]),dHs=((Hh[i+NC]-Hh[i-NC])-dHx*dX)/(2*st);
    const l=1/Math.sqrt(1+dHx*dHx+dHs*dHs);
    pos[o*3]=Xx[i]-cx;pos[o*3+1]=Hh[i]-cy;pos[o*3+2]=-(s-s0);nor[o*3]=-dHx*l;nor[o*3+1]=l;nor[o*3+2]=dHs*l;
    aD[o*4]=OFF[c]*cs;aD[o*4+1]=w;aD[o*4+2]=cz>.5?(kf>.01?-kf:stq):worn;aD[o*4+3]=cz;}}
  yield;
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('aD',new THREE.BufferAttribute(aD,4));g.setIndex(P.gaps.some(f=>s0+CL>f.a-620&&s0<f.b+1120)||P.slimW(s0)<1e8||P.slimW(s0+CL)<1e8?this.cut(P,s0,st,rows,Xx):this.idx[rows]);g.computeBoundingSphere();
  const m=new THREE.Mesh(g,(k+1)*CL>BOT-40?this.matC:this.mat);m.position.set(cx,cy,-s0);
  const old=this.chunks.get(k);const ch=old||{k};if(old){this.scene.remove(old.mesh);old.mesh.geometry.dispose();}
  ch.mesh=m;ch.rows=rows;this.chunks.set(k,ch);this.scene.add(m);this.dirty=true;
  if(scat){yield;ch.sc=this.scatter(k);this.dirty=true;}
  if(grass&&!ch.grass){const it=this.growGrass(k);let q;while(!(q=it.next()).done)yield;ch.grass=q.value;this.dirty=true;}}
 // boşluğa düşen kareler çizilmez, yalnız uçurum yüzü kalır
 cut(P,s0,st,rows,Xx){const V=new Uint8Array((rows+1)*NC),I=[];for(let r=0;r<=rows;r++){const s=Math.max(0,s0+r*st),x0=P.at(P.X,s),c0=P.at(P.C,s);for(let c=0;c<NC;c++){const x=Xx[(r+1)*NC+c];V[r*NC+c]=P.cutAt(s,Math.abs(x-x0)*c0,x);}}
  for(let r=0;r<rows;r++)for(let c=0;c<NC-1;c++){const a=r*NC+c,b=a+1,e=a+NC,f=e+1;if(V[a]&&V[b]&&V[e]&&V[f]||V[a]>1||V[b]>1||V[e]>1||V[f]>1)continue;I.push(a,b,e,b,f,e);}return new THREE.BufferAttribute(new Uint32Array(I),1);}
 scatter(k){const P=this.path,r=rng(P.seed*131+k*977+5),out={tree:[],pine:[],bush:[],stone:[]};if(k<0||(k+1)*CL>BOT-20)return out;
  const add=(t,s,x,y,sc,ry)=>P.voidAt(s,x)||out[t].push(x,y,-s,sc,ry,r());
  const n=230;for(let i=0;i<n;i++){const s=(k+r())*CL,sd=r()<.5?-1:1;const W=P.at(sd<0?P.WL:P.WR,s),wa=P.at(sd<0?P.wl:P.wr,s);const u=r();const off=W+3+(wa>.2?16:0)+u*u*330;const x=P.at(P.X,s)+sd*off/P.at(P.C,s);
   if(P.gz(s)>0&&off<30)continue;
   const f=noise(x/60+30,s/60)*.65+noise(x/19,s/19)*.35;const thr=off<W+22?.60:off<90?.47:.40;if(f<thr)continue;
   const y=P.HS(s,x),y2=P.HS(s+1.5,x),y3=P.HS(s,x+1.5);const sl=Math.hypot(y2-y,y3-y)/1.5;if(sl>2.6)continue;
   const pine=noise(x/130+70,s/130)>.52;const big=.75+r()*.7;
   if(off<W+14&&r()<.65)add('bush',s,x,y-.15,.7+r()*.9,r()*6.28);else add(pine?'pine':'tree',s,x,y-.3,big*(off>90?1.35:1),r()*6.28);}
  for(let i=0;i<46;i++){const s=(k+r())*CL,w=P.at(P.W,s),sd=r()<.5?-1:1,off=w+.15+Math.pow(r(),2)*3.5;const x=P.at(P.X,s)+sd*off/P.at(P.C,s);add('stone',s,x,P.HS(s,x)-.03,.05+Math.pow(r(),3)*.24,r()*6.28);}
  // duvar dibi ve uçurum kenarı çalıları
  for(let i=0;i<16;i++){const s=(k+r())*CL,sd=r()<.5?-1:1;const W=P.at(sd<0?P.WL:P.WR,s);if(P.gz(s)>0)continue;const off=W+1.5+r()*4;if(off<4)continue;const x=P.at(P.X,s)+sd*off/P.at(P.C,s);if(noise(x/12,s/12)<.5)continue;add('bush',s,x,P.HS(s,x)-.2,.35+r()*.5,r()*6.28);}
  return out;}
 *growGrass(k){const P=this.path,r=rng(P.seed*17+k*31+9),A=[];if(k<0||(k+1)*CL>BOT-6)return new Float32Array(0);const s0=k*CL,x0=P.at(P.X,Math.max(0,s0)),y0=P.lineY(s0);
  for(let i=0;i<GN;i++){const s=(k+r())*CL,w=P.at(P.W,s),sd=r()<.5?-1:1,off=w*.86+Math.pow(r(),1.45)*15;const x=P.at(P.X,s)+sd*off/P.at(P.C,s);
   const pat=noise(x*.9,s*.9);if(off<w+.6&&pat<.55)continue;const tb=P.bst.t0?8890:9390;if(s>tb&&s<9680&&r()<1.15*clamp((s-tb)/190))continue;const y=P.HS(s,x),yy=P.HS(s,x+.5*sd);if(Math.abs(yy-y)>.55||Math.abs(P.HS(s,x-.5*sd)-y)>.55)continue;
   const fl=r()<.018*sstep(.45,.7,noise(x/14,s/14))*2.2?1+(r()<.3?1:0):0;
   A.push(x-x0,y-y0-.02,-(s-s0),(.05+.085*r()*r()+.07*pat)*(fl?1.5:1),r()*6.28,r(),fl,(yy-y)*2*sd);if((i&255)===255)yield;}
  const f=new Float32Array(A);f.o=[x0,y0,-s0];return f;}
 rebuild(s){const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),v=new THREE.Vector3(),sc=new THREE.Vector3();
  const cnt={};for(const k in this.inst)cnt[k]=0;
  const put=(k,x,y,z,sz,ry,h,sy=1)=>{const im=this.inst[k];if(!im||cnt[k]>=im.instanceMatrix.count)return;e.set(0,ry,0);q.setFromEuler(e);v.set(x,y,z);sc.set(sz,sz*sy,sz);m4.compose(v,q,sc);const i=cnt[k]++;m4.toArray(im.instanceMatrix.array,i*16);im.geometry.attributes.aInst.setXYZW(i,h,0,0,0);};
  for(const c of this.chunks.values()){if(!c.sc)continue;const near=c.k*CL-s<96&&!DEV.lo,far=c.k*CL-s,thin=!DEV.lo||far<260?1:far<800?.5:.22;
   for(const t of['tree','pine','bush'])for(let a=c.sc[t],i=0;i<a.length;i+=6)if(thin===1||(a[i+5]*7.13)%1<thin)put(near?t:(t+'L'),a[i],a[i+1],a[i+2],a[i+3],a[i+4],a[i+5],.85+a[i+5]*.4);
   if(c.k*CL-s<140)for(let a=c.sc.stone,i=0;i<a.length;i+=6)put('stone',a[i],a[i+1],a[i+2],a[i+3],a[i+4],a[i+5],.6+a[i+5]*.4);}
  for(const k of['tree','treeL','pine','pineL','bush','bushL','stone']){const im=this.inst[k];if(!im)continue;im.count=cnt[k];im.instanceMatrix.needsUpdate=true;im.geometry.attributes.aInst.needsUpdate=true;}
  // çim
  const g=this.grass.geometry,A=g.attributes.iA,B=g.attributes.iB;let n=0;const o=this.grass.position;o.set(this.path.at(this.path.X,Math.max(0,s)),this.path.lineY(Math.max(0,s)),-s);
  for(const c of this.chunks.values()){const f=c.grass;if(!f||!f.o||c.k*CL-s>72)continue;const dx=f.o[0]-o.x,dy=f.o[1]-o.y,dz=f.o[2]-o.z;for(let i=0;i<f.length&&n<A.count;i+=8,n++){const j=n*4;A.array[j]=f[i]+dx;A.array[j+1]=f[i+1]+dy;A.array[j+2]=f[i+2]+dz;A.array[j+3]=f[i+3];B.array[j]=f[i+4];B.array[j+1]=f[i+5];B.array[j+2]=f[i+6];B.array[j+3]=f[i+7];}}
  g.instanceCount=n;A.needsUpdate=B.needsUpdate=true;}
}
function makeGrass(){const g=new THREE.InstancedBufferGeometry(),P=[],I=[];const r=rng(4);
 for(let b=0;b<(DEV.lo?6:10);b++){const a=r()*6.28,rd=.02+r()*.17,x=Math.cos(a)*rd,z=Math.sin(a)*rd,w=(.0052+r()*.0035)*(DEV.lo?1.9:1),h=.65+r()*.5,ln=(r()-.3)*.55,q=r()*6.28;const o=P.length/4;
  for(const[t,ww]of[[0,1],[.55,.75],[1,0]]){const l=ln*t*t;for(const sd of ww?[-1,1]:[0])P.push(x+Math.cos(q)*w*ww*sd+Math.cos(a)*l*.3,h*t,z+Math.sin(q)*w*ww*sd+Math.sin(a)*l*.3,b);}
  I.push(o,o+1,o+2,o+1,o+3,o+2,o+2,o+3,o+4);}
 g.setAttribute('position',new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Float32Array(P),4),3,0));g.setAttribute('aB',new THREE.InterleavedBufferAttribute(g.attributes.position.data,1,3));g.setIndex(I);
 const N=DEV.lo?26000:64000;for(const k of['iA','iB']){const a=new THREE.InstancedBufferAttribute(new Float32Array(N*4),4);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,a);}g.instanceCount=0;
 const m=new THREE.Mesh(g,mat(/*glsl*/`
attribute vec4 iA,iB;attribute float aB;varying vec3 vC,vW,vN;varying float vS;
void main(){float c=cos(iB.x),s=sin(iB.x);vec3 p=position;float fl=iB.z;float h=iA.w;if(fl>.5&&aB>3.5)h*=.55;
 vec3 q=vec3(c*p.x+s*p.z,p.y*h,-s*p.x+c*p.z);vec4 w0=modelMatrix*vec4(iA.xyz,1.);w0.y+=beast(w0.xyz);float dist=length(w0.xyz-uEye);float k=1.-smoothstep(30.,64.,dist);
 if(fl>.5&&aB<3.5){q=vec3(c*p.x+s*p.z,0.,c*p.z-s*p.x)*.35+vec3((position.y-.5)*.030*c,h*.9+(aB-1.)*.012,(position.y-.5)*.030*s)+vec3(position.x*.0,0.,0.);}q*=k;q.y+=q.x*iB.w;float t=position.y;
 float wd=sin(uTime*2.6+w0.x*.6+w0.z*.45)*.5+sin(uTime*5.1+w0.x*1.7)*.2;q.x+=wd*t*t*h*.35;
 vec4 w=w0+vec4(q,0.);vW=w.xyz;vS=latShadow(w0.xyz+vec3(0.,4.,0.),uSun);
 vec4 n1=texture2D(uNoise,w0.xz*.031),n0=texture2D(uNoise,w0.xz*.0045);
 vec3 g1=vec3(.020,.050,.015),g2=vec3(.060,.112,.028),g3=vec3(.150,.170,.050);vec3 a=mix(g1,g2,smoothstep(.25,.75,n1.r*.55+n0.g*.45));a=mix(a,g3,smoothstep(.62,.9,n0.r*.5+n1.g*.5)*.55);
 a*=(.72+.62*t)*(.85+.35*iB.y);a=mix(a,vec3(.16,.19,.045),step(.90,iB.y)*.5);
 if(fl>.5&&aB<3.5)a=fl>1.5?vec3(.50,.33,.02):vec3(.52,.52,.48);
 vC=a;vN=normalize(vec3(q.x*.8,1.,q.z*.8));gl_Position=projectionMatrix*viewMatrix*w;}`,/*glsl*/`
varying vec3 vC,vW,vN;varying float vS;void main(){vec3 v=normalize(uEye-vW);float vis=vS*shadowAt(vW,.0012);vec3 c=light(vC,normalize(vN),v,.8,vis,.9);
 c+=vC*uSunCol*pow(max(dot(-v,uSun),0.),2.)*.5*vis;gl_FragColor=vec4(haze(c,vW),1.);}`,{},{side:THREE.DoubleSide}));m.frustumCulled=false;return m;}
