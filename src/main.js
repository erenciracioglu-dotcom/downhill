import * as THREE from 'three';
import {clamp,lerp,sstep,angd,rng,noise,noiseTexture,DEV} from './util.js';
import {Path,L,W0,RF,LEN,ZO,C0,C1,BOT} from './path.js';
import {Beast} from './beast.js';
import {layFlights,latD,spireR,spireGeo,boneGeo,ringGeo,suitGeo,bikeGeo,wingRig,chuteGeo} from './flight.js';
import {Street,barrelGeo} from './street.js';
import {U,solidMat,depthMat} from './glsl.js';
import {Terrain} from './terrain.js';
import {City} from './city.js';
import {makeSky} from './sky.js';
import {Post} from './post.js';
import {Dust,Birds,motes} from './fx.js';
import {Audio} from './audio.js';
import * as M from './models.js';
import {UI} from './ui.js';
import {t as tt,L as TX,I as LG,setLang,up,missing} from './i18n.js';
import {PERKS,SHOP,MISSIONS,THEMES,TAUNTS} from './data.js';

const Q=new URLSearchParams(location.search);
const FROM=clamp(+Q.get('from')||0,0,40000); // deneme başlangıcı: ?from=8300 (kayıt tutmaz)
const canvas=document.getElementById('c');
const R=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false});
R.autoClear=false;R.outputColorSpace=THREE.LinearSRGBColorSpace;R.info.autoReset=false;
const store={get(k,d){try{const v=localStorage.getItem('downhill.'+k);return v===null?d:JSON.parse(v);}catch{return d;}},set(k,v){try{localStorage.setItem('downhill.'+k,JSON.stringify(v));}catch{}}};
const save=Object.assign({best:0,bestS:0,bells:0,shop:0,runs:0,miss:[0,1,2],prog:{},music:true,fast:0,known:{},mode:'bike',flown:0,charge:false,h:{best:0,bestS:0,bottom:0}},store.get('save',{}));
const persist=()=>store.set('save',save);
if(Q.get('mode'))save.mode=Q.get('mode')==='wingsuit'?'hybrid':'bike';
const rec=()=>save.mode==='hybrid'?save.h:save; // rekorlar modlara göre ayrı
const view=()=>({...save,best:rec().best,bestS:rec().bestS,bottom:rec().bottom});
const mkPath=()=>{const p=new Path(seed,save.mode==='hybrid');if(p.hy)layFlights(p);return p;};
setLang(Q.get('lang')||save.lang||'en');
const ui=new UI();const snd=new Audio();snd.music=save.music;
const nextFrame=()=>new Promise(r=>setTimeout(r,0));

let path,terr,city,sky,post,dust,scene,cam,cockScene,ccam,ck,shRT,shCam;
const daySeed=()=>{const d=new Date();return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();};
let seed=+(Q.get('seed')||0)||daySeed();

// ---------- durum
const G={mode:'load',t:0,ts:1,tsT:1};
const P={}; // oyuncu
const keys={};let pad=null;
const inp={st:0,jump:false,drift:false,boost:false,up:false,down:false,sl:false,sr:false};
const has=i=>save.shop>i;
const perk=k=>G.perks?.[k]||0;

function resetRun(s0=4){for(const f of path.flights){f.gp={};for(const q of f.rings)q.got=0;for(const q of f.spires)q.ps=0;}ui.fly(false,true);for(const k of['b1','b2','b3','leaped','tf','rw','st','br'])G[k]=undefined;Object.assign(P,{fl:null,s:s0,x:path.at(path.X,s0),y:0,vy:0,psi:Math.atan(path.at(path.DX,s0)),phi:0,v:9,steer:0,lean:0,air:false,airT:0,charge:0,tk:{flip:{},spin:{}},flip:0,spin:0,flipV:0,spinV:0,drift:0,driftDir:0,boost:0,inv:0,slope:-.3,bob:0,bobV:0,jw:true,absd:true,jb:0,hold:0,hopT:0,pit:-.35,hopAt:-9,fallT:0,rough:0,yaw:0,flips:0,spins:0,peak:0,ds:0});
 P.phi=P.psi;P.y=path.H(P.s,P.x);
 Object.assign(G,{score:0,chain:0,mult:1,comboT:0,adr:0,helm:2+(has(2)?1:0),bells:0,perks:{},stat:{near:0,air:0,drift:0,sheep:0,flip:0,rival:0,bell:0,gate:0,maxV:0,hop:0,perf:0},gate:0,lipT:-9,oi:0,bi:0,tumble:0,hurt:0,flash:0,rivalN:0,recordHit:false,cl:s0>C0,em:s0>C1,arr:s0>BOT,conf:0,theme:Math.floor(s0/1720),hot:false,slow:0,overT:0,km:0,fly:[],missDone:[],gotPerk:null});
 for(const o of path.obs){o.hit=0;o.pass=0;o.fx=0;}for(const b of path.bells)b.got=0;
 riv.s=P.s+15;riv.v=11;riv.d=0;riv.passed=false;riv.i=0;riv.lean=0;riv.y=path.trailY(riv.s);riv.vy=0;riv.set(0);P.lp=null;G.quake=0;
 placeGate(0);placeRecord();}
// ---------- rakip
const riv={s:0,v:0,d:0,lean:0,i:0,name:'Rüzgâr',set(i){this.i=i;const c=[['#2a7fd0','Rüzgâr'],['#e0b020','Şimşek'],['#e8e4da','Hayalet'],['#2fae62','Çekirge'],['#c43bb0','Kasırga']][i%5];this.name=c[1];this.mesh.children.forEach(m=>{if(m.userData.v!==undefined)m.visible=m.userData.v===i%5;});this.suit.children.forEach(m=>{m.visible=m.userData.v===i%5;});}};

// ---------- kapılar
const gates=[];let recordGate;
function signTex(w=768,h=320){const c=document.createElement('canvas');c.width=w;c.height=h;const t=new THREE.CanvasTexture(c);t.anisotropy=8;return{c,t,x:c.getContext('2d')};}
function drawSign(sg,ico,name,desc,colr){const{c,x,t}=sg,w=c.width,h=c.height;x.clearRect(0,0,w,h);x.fillStyle=colr;x.beginPath();x.moveTo(6,8);x.lineTo(w-6,4);x.lineTo(w-10,h-22);for(let i=0;i<=8;i++)x.lineTo(w-10-(w-20)*i/8,h-22+(i%2?16:0));x.closePath();x.fill();x.strokeStyle='rgba(255,246,225,.92)';x.lineWidth=9;x.stroke();
 x.fillStyle='#fff6e1';x.textAlign='center';x.textBaseline='middle';x.font='150px "Segoe UI Emoji","Noto Color Emoji",sans-serif';if(ico){x.fillText(ico,w*.17,h*.45);}
 const cx=ico?w*.63:w*.5,mw=ico?w*.64:w*.88;let fs=ico?82:118;x.font=`italic 800 ${fs}px Bahnschrift,"Arial Narrow",Impact,sans-serif`;while(x.measureText(name).width>mw&&fs>30){fs-=4;x.font=`italic 800 ${fs}px Bahnschrift,"Arial Narrow",Impact,sans-serif`;}x.fillText(name,cx,h*(desc?.34:.46));
 if(desc){fs=48;x.font=`600 ${fs}px Bahnschrift,"Arial Narrow",sans-serif`;while(x.measureText(desc).width>mw&&fs>20){fs-=2;x.font=`600 ${fs}px Bahnschrift,"Arial Narrow",sans-serif`;}x.globalAlpha=.92;x.fillText(desc,cx,h*.66);x.globalAlpha=1;}t.needsUpdate=true;}
function makeGate(mat){const g=new THREE.Group();const f=new THREE.Mesh(gateG,mat);f.layers.enable(1);const sg=signTex();const p=new THREE.Mesh(new THREE.PlaneGeometry(3.7,1.55,16,4),M.signMat(sg.t));p.position.y=3.72;p.layers.enable(1);g.add(f,p);g.userData={sg,p};scene.add(g);return g;}
let gateG;
function placeGate(i){const s=path.gateS(i);G.gate=i;G.gs=s;const r=rng(seed*7+i*131+save.runs*17);const avail=PERKS.filter(p=>!p.max||perk(p.k)<p.max);const pick=[];while(pick.length<2){const p=avail[Math.floor(r()*avail.length)];if(!pick.includes(p))pick.push(p);}
 const my=PERKS.my;pick.splice(Math.floor(r()*3),0,my);G.gp=pick;
 gates.forEach((g,j)=>{const d=(j-1)*4.9,x=path.at(path.X,s)+d/path.at(path.C,s);g.position.set(x,path.HS(s,x),-s);g.userData.y0=g.position.y;g.rotation.y=-Math.atan(path.at(path.DX,s));g.userData.d=d;});drawGates();}
function drawGates(){gates.forEach((g,j)=>{const p=G.gp[j];drawSign(g.userData.sg,p.i,tt(p.n),tt(p.d),p.c);});}
function lang(){save.lang=LG.lang==='en'?'tr':'en';persist();setLang(save.lang);drawGates();placeRecord();ui.c={};if(G.mode==='over'){const w=ui.lo;ui.over(w,view());}else if(G.mode==='menu')ui.menu(view());}
function placeRecord(){const s=path.gaps.some(f=>rec().bestS>f.a-8&&rec().bestS<f.b+80)?0:rec().bestS;recordGate.visible=s>60;if(s>60){const x=path.at(path.X,s);recordGate.position.set(x,path.H(s,x),-s);recordGate.rotation.y=-Math.atan(path.at(path.DX,s));drawSign(recordGate.userData.sg,'',tt('REKORUN'),Math.round(s)+' m','#a3211f');}}

// ---------- kurulum
const INST={};
function instOf(k,geo,mat,max){const a=new THREE.InstancedBufferAttribute(new Float32Array(max*4),4);for(let i=0;i<max;i++)a.setX(i,1);geo.setAttribute('aInst',a);const m=new THREE.InstancedMesh(geo,mat,max);m.count=0;m.frustumCulled=false;m.layers.enable(1);scene.add(m);INST[k]=m;return m;}
async function boot(){
 ui.load(.04,'Dağ yontuluyor');await nextFrame();
 scene=new THREE.Scene();scene.matrixWorldAutoUpdate=true;cam=new THREE.PerspectiveCamera(64,1,.35,12000);cam.rotation.order='YXZ';
 U.uNoise.value=noiseTexture(512);path=mkPath();await nextFrame();
 ui.load(.16,'Ağaçlar dikiliyor');await nextFrame();const sm=M.scatterModels();
 terr=new Terrain(scene,path,sm);sky=makeSky();scene.add(sky);
 ui.load(.28,'Şehir kafesi örülüyor');await nextFrame();city=new City(scene);street=new Street(scene);
 ui.load(.52,'Koyunlar yıkanıyor');await nextFrame();
 const fur=solidMat({fur:1,vfx:'vC.rgb*=inst.x;'}),sol=solidMat({}),mov=solidMat({moving:true});
 instOf('sheep',M.sheepGeo(),fur,90);instOf('sheepB',M.sheepGeo('#2c2723'),fur,60);
 instOf('hiker0',M.hikerGeo('#d8d2c4','#7f3b34','#c8b27c'),sol,34);instOf('hiker1',M.hikerGeo('#9c2b2b','#2d3640','#1f2326'),sol,34);instOf('hiker2',M.hikerGeo('#e6e2d8','#5b4a7a','#3f7a5a'),sol,34);
 instOf('rock',M.rockGeo(8),sol,60);instOf('barrel',barrelGeo(),sol,40);instOf('log',M.logGeo(),sol,20);instOf('ring',ringGeo(),solidMat({glow:.35}),12);{const rm=solidMat({tex:1});for(let i=0;i<3;i++){instOf('spire'+i,spireGeo(3+i*7),rm,40);instOf('bone'+i,boneGeo(5+i*7),rm,60);}}instOf('bell',M.bellGeo(),solidMat({glow:.10}),110);
 ui.load(.66,'Bisiklet kuruluyor');await nextFrame();
 riv.mesh=new THREE.Group();const cols=[['#2a7fd0','#9a2420','#4a1013'],['#e0b020','#27508f','#1c335c'],['#ece8de','#3a3d42','#24262a'],['#2fae62','#d07a22','#7d4512'],['#c43bb0','#1f8a86','#135451']];cols.forEach((c,i)=>{const m=new THREE.Mesh(M.riderGeo(...c),mov);m.userData.v=i;m.visible=i===0;m.layers.enable(1);riv.mesh.add(m);});
 riv.suit=new THREE.Group();[['#d8392b','#efe9dc'],['#e0b020','#2b5a9a'],['#ece8de','#3a3d42'],['#2fae62','#e6e2d8'],['#c43bb0','#1f8a86']].forEach((c,i)=>{const m=new THREE.Mesh(suitGeo(...c),mov);m.userData.v=i;m.visible=i===0;m.layers.enable(1);riv.suit.add(m);});riv.suit.visible=false;scene.add(riv.suit);
 const wg=M.wheel(.345,.032,true,14);riv.w=[-.62,.56].map(z=>{const w=new THREE.Mesh(wg,mov);w.position.set(0,.36,z);w.layers.enable(1);riv.mesh.add(w);return w;});scene.add(riv.mesh);
 // oyuncunun gölgesi: yalnız gölge katmanında
 me=new THREE.Group();const ms=new THREE.Mesh(riv.mesh.children[0].geometry,mov);ms.layers.set(1);me.add(ms);for(const z of[-.62,.56]){const w=new THREE.Mesh(wg,mov);w.position.set(0,.36,z);w.layers.set(1);me.add(w);}scene.add(me);
 ms2=new THREE.Mesh(riv.suit.children[0].geometry,mov);ms2.layers.set(1);ms2.visible=false;scene.add(ms2);
 lost=new THREE.Group();{const bg=bikeGeo();lost.add(new THREE.Mesh(bg,mov));for(const z of[-.62,.56]){const w=new THREE.Mesh(wg,mov);w.position.set(0,.36,z);lost.add(w);}lost.traverse(o=>o.layers.enable(1));wait=lost.clone();}lost.visible=wait.visible=false;scene.add(lost,wait);chute=new THREE.Mesh(chuteGeo(),mov);chute.visible=false;chute.layers.enable(1);scene.add(chute);
 gateG=M.gateGeo();for(let i=0;i<3;i++)gates.push(makeGate(sol));recordGate=makeGate(sol);
 cockScene=new THREE.Scene();ccam=new THREE.PerspectiveCamera(74,1,.03,8);ck=M.cockpit();holder=new THREE.Group();holder.add(ck.root);wr=wingRig();holder.add(wr.root);cockScene.add(holder);
 dev=new Beast(scene);dust=new Dust(scene);birds=new Birds(scene);mote=motes(scene);post=new Post(R);post.sky=sky;
 shRT=new THREE.WebGLRenderTarget(DEV.lo?1024:2048,DEV.lo?1024:2048,{depthTexture:new THREE.DepthTexture(DEV.lo?1024:2048,DEV.lo?1024:2048,THREE.UnsignedIntType)});shRT.depthTexture.minFilter=shRT.depthTexture.magFilter=THREE.NearestFilter;U.uShadow.value=shRT.depthTexture;shCam=new THREE.OrthographicCamera(-46,46,46,-46,1,340);shCam.layers.set(1);
 ui.load(.78,'Patika açılıyor');await nextFrame();resetRun();terr.loadAll(P.s);applyTheme(0,1);
 ui.load(.94,'Işıklar ayarlanıyor');await nextFrame();resize();G.mode='menu';for(const k in INST)INST[k].count=1;{const w=new THREE.Mesh(new THREE.PlaneGeometry(.001,.001),terr.matC);w.geometry.setAttribute('aD',new THREE.Float32BufferAttribute(new Float32Array(16),4));w.position.y=1e6;w.frustumCulled=false;scene.add(w);street.g.visible=true;R.compile(scene,cam);frameOnce(0.001);scene.remove(w);}G.nextGate=0;await nextFrame();
 ui.load(1,'');ui.menu(view());last=performance.now();if(!Q.has('manual'))requestAnimationFrame(loop);window.__ready=true;if(Q.has('bench'))bench();}
let dev;let ms2,lost,wait,chute,wr;let street,me,holder,birds,mote,last=0;

// ---------- tema (yukarıdan aşağı değişen ışık)
const tmp={};
// ilk beş kat kafesin içinde; bulutun altında kendi ışığıyla dipteki şehir, sonra günün saatleri yine döner
const TH=s=>{const t=Math.floor(s/1720);return t<5?t:(t-5)%5||5;};
// aşağıya yaklaşma: bulut denizi toplanır, içinden geçilir, altından şehir çıkar
const CC=new THREE.Color();
function approach(){const s=P.s,e=cam.position.y,c=post.cl.uniforms,k=sstep(5200,7400,s),fl=s>C0+160,Yc=-4740;
 c.uC1.value.set(lerp(-4300,Yc-e,k),lerp(520,260,k),lerp(2100,1450,k),lerp(.64,.40,k));c.uC2.value.set(2600,560,4200,.60);if(fl){c.uC1.value.set(-9000,10,2100,2);c.uC2.value.set(Math.max(Yc-e,-120),240,1500,.60);}
 U.uDk.value=fl?0:sstep(6000,8000,s);U.uDeck.value=Yc+250;U.uFogW.value=.034*(path.hy?sstep(8480,8585,s):sstep(C0+10,C0+95,s))*(path.hy?1-sstep(8772,8890,s):1-sstep(C1-90,C1+70,s));U.uFl.value=fl?1:0;
 CC.copy(sky.material.uniforms.uCloud.value).multiplyScalar(.52);U.uCloudC.value.copy(CC).add(U.uAmbU.value.clone().multiplyScalar(.12));
 U.uGround.value=fl?Math.max(e-path.floorY(s),12):lerp(7000,e-path.YB,sstep(6800,8600,s));sky.material.uniforms.uCityG.value=fl?1:0;return fl;}
function applyTheme(i,k){const a=THEMES[i%THEMES.length];const C=(u,h,m=1)=>{const c=tmp[h]||(tmp[h]=new THREE.Color(h));u.value.r=lerp(u.value.r,c.r*m,k);u.value.g=lerp(u.value.g,c.g*m,k);u.value.b=lerp(u.value.b,c.b*m,k);};
 C(U.uSunCol,a.sun,a.sunI);C(U.uZen,a.zen);C(U.uHor,a.hor);C(U.uHazeN,a.hn);C(U.uHazeF,a.hf);C(U.uAmbU,a.au,a.auI);C(U.uDeep,a.dp);C(U.uAmbD,a.ad,a.adI);C(sky.material.uniforms.uCloud,a.cl,a.clI);U.uNight.value=lerp(U.uNight.value,a.night,k);
 const v=new THREE.Vector3(...a.dir).normalize();U.uSun.value.lerp(v,k).normalize();post.fin.uniforms.uExp.value=lerp(post.fin.uniforms.uExp.value,a.exp,k);}

// ---------- puanlama
const mults=()=>Math.min(10,1+Math.floor(G.chain/2));
function award(name,pts,adr=0,big=0){G.chain++;const m=mults();if(m>G.mult){ui.multUp(m);}G.mult=m;G.comboT=1;const p=Math.round(pts*m/5)*5;G.score+=p;ui.pop(name,p,big);}
function mission(k,n=1,abs=false){for(const id of save.miss){const m=MISSIONS[id];if(m.k!==k||G.missDone.includes(id))continue;const v=abs?n:(G.stat['m'+id]=(G.stat['m'+id]||0)+n);if(v>=m.n){G.missDone.push(id);G.bells+=m.r;ui.toast('GÖREV TAMAM',m.t,'+'+m.r+' '+tt('çan'));snd.perfect();}}}
function givePerk(p){if(p.k==='my'){const r=Math.random();if(r<.34){sheepRain();ui.perk('🐑','KOYUN YAĞMURU','Hava tahmini tutmadı',p.c);G.score+=1000*G.mult;return;}
  if(r<.6){for(let i=0;i<34;i++)path.bells.push({s:P.s+14+i*2.6,d:Math.sin(i*.55)*1.5,h:1.1+.4*Math.sin(i*.8),x:1});path.bells.sort((a,b)=>a.s-b.s);G.bi=0;ui.perk('🔔','ÇAN SELİ','Topla topla bitmez',p.c);return;}
  const av=PERKS.filter(q=>!q.max||perk(q.k)<q.max);const a=av[Math.floor(Math.random()*av.length)];G.perks[a.k]=(G.perks[a.k]||0)+2;if(a.k==='helmet')G.helm+=2;ui.perk(a.i,tt(a.n)+' ×2','Sürpriz: çift doz',a.c);ui.perks(G.perks);return;}
 G.perks[p.k]=perk(p.k)+1;if(p.k==='helmet')G.helm++;ui.perk(p.i,p.n,p.d,p.c);ui.perks(G.perks);}
function sheepRain(){for(let i=0;i<40;i++){const s=P.s+12+Math.random()*110,d=(Math.random()-.5)*16;G.fly.push({s,x:path.at(path.X,s)+d,y:path.lineY(s)+22+Math.random()*60,vx:(Math.random()-.5)*2,vy:-4,vs:3+Math.random()*8,r:Math.random()*6,w:(Math.random()-.5)*9,b:3,w2:Math.random()*5});}for(let i=0;i<7;i++)setTimeout(()=>snd.baa(.9),i*190);}

// yukarıdan aşağı bütün yolu inen şehir kapısından girer
function arrive(){G.arr=1;G.conf=7;if(!FROM){rec().bottom=(rec().bottom||0)+1;persist();}G.bells+=150;ui.bell(G.bells);G.helm++;ui.helm(G.helm);award('DİBE VARDIN',2500,0,2);ui.toast('DİPTEKİ ŞEHİR','Demek aşağıda bu varmış','+150 '+tt('çan'));ui.perk('🏁','DİBE VARDIN','+1 kask. Yol sokaklarda sürüyor',"#8a3b1c");snd.toll(7);snd.swell();snd.reveal();G.flash=.7;for(let i=0;i<5;i++)setTimeout(()=>{snd.hey();if(i%2)snd.baa(.6);},300+i*420);}
function crash(why,soft=false){if(P.inv>0||G.mode!=='run'||G.tumble>0)return;G.why=why;G.chain=0;G.mult=1;G.comboT=0;G.adr*=.5;G.helm--;G.tumble=G.helm<0?1.25:.9;G.tumble0=G.tumble;G.hurt=1;snd.crash();ui.pop(why,0,3);P.boost=0;P.tr=(Math.random()<.5?-1:1);
 for(let i=0;i<26;i++)dust.emit(P.x+(Math.random()-.5),P.y+.4,-P.s-1,(Math.random()-.5)*7,2+Math.random()*4,-P.v*.5+(Math.random()-.5)*6,.3+Math.random()*.4,1.6,.9+Math.random()*.6,[.62,.42,.25],.55);
 for(let i=0;i<16;i++)dust.emit(P.x,P.y+.6,-P.s-1,(Math.random()-.5)*9,3+Math.random()*5,-P.v*.6+(Math.random()-.5)*8,.025+Math.random()*.05,0,1.3,[.35,.24,.15],1,1,13);
 if(G.helm>=0)ui.helm(G.helm);}
function respawn(){P.lp=null;if(P.fl&&flyRespawn())return;let s=P.s+3;if(path.leap&&s>path.leap.a-34&&s<path.leap.b+34)s=path.leap.b+44;for(const c of path.canyons||[])if(s>c.s-9&&s<c.s+c.g+7)s=c.s+c.g+8;for(const o of path.obs)if(o.t!=='hiker'&&o.s>s-1&&o.s<s+14)o.hit=1;
 Object.assign(P,{s,x:path.at(path.X,s),vy:0,v:18,psi:Math.atan(path.at(path.DX,s)),air:false,airT:0,flip:0,spin:0,flipV:0,spinV:0,drift:0,inv:2.2,steer:0,lean:0,charge:0});P.phi=P.psi;P.y=path.H(s,P.x);G.flash=.4;}
function gameOver(){G.mode='over';G.overT=0;if(FROM){ui.over({score:Math.round(G.score),s:Math.round(P.s),bells:G.bells,nb:false,ns:false,stat:G.stat,why:G.why},view());ui.hud(false);return;}save.runs++;save.bells+=G.bells;const rc=rec(),nb=G.score>rc.best,ns=P.s>rc.bestS;if(nb)rc.best=Math.round(G.score);if(ns)rc.bestS=Math.round(P.s);save.fast=Math.max(save.fast,Math.round(G.stat.maxV*3.6));
 for(const id of G.missDone){const n=Math.max(...save.miss)+1;save.miss[save.miss.indexOf(id)]=n%MISSIONS.length;}persist();
 ui.over({score:Math.round(G.score),s:Math.round(P.s),bells:G.bells,nb,ns,stat:G.stat,why:G.why},view());ui.hud(false);}

// ---------- otomatik pilot (menü + test)
function autopilot(){if(P.fl){const f=P.fl,q=P.s+P.v*.9,g=f.at(q),x=path.at(path.X,q)+g.d/path.at(path.C,q);inp.st=clamp(angd(Math.atan2(x-P.x,P.v*.9),P.phi)*3.2,-1,1);inp.jump=inp.boost=inp.up=inp.down=inp.drift=inp.sl=inp.sr=false;return;}const la=6+P.v*.42,s2=P.s+la;let bd=0,bc=1e9;for(let d=-1.8;d<=1.81;d+=.3){let c=d*d*.35+Math.abs(d-(P.d||0))*.25;for(let i=G.oi;i<path.obs.length;i++){const o=path.obs[i];if(o.s>P.s+48)break;if(o.s<P.s-1||o.hit||o.t==='hiker'||o.t==='log')continue;const q=Math.abs(o.d-d);if(q<1.5)c+=(1.5-q)*9;}if(c<bc){bc=c;bd=d;}}
 if(G.gs-P.s<70&&G.gs>P.s)bd=G.apG??0;
 const tx=path.at(path.X,s2)+bd/path.at(path.C,s2),want=Math.atan2(tx-P.x,la);inp.st=clamp(angd(want,P.phi)*3.4,-1,1);
 inp.jump=false;for(let i=G.oi;i<path.obs.length;i++){const o=path.obs[i];if(o.s>P.s+30)break;if(o.t==='log'&&!o.hit){const t=(o.s-P.s)/P.v;if(t<.62&&t>.24)inp.jump=true;}}
 inp.boost=G.mode==='run'&&!G.hot&&P.v<44&&Math.abs(path.at(path.K,P.s+25))<.01;inp.up=inp.down=inp.sl=inp.sr=inp.drift=false;}
// telefonda destek: şeridini korur, önündeki kayadan uzaklaşır, uçuşta halkaya doğru çeker; parmak sert dönünce karışmaz
function assistD(q){const d0=P.d||0;if(P.fl)return lerp(d0,P.fl.at(q).d,.55);let bd=d0*.86,bc=1e9;for(let k=-4;k<=4;k++){const d=d0*.86+k*.4;let c=Math.abs(k)*.22+Math.max(0,Math.abs(d)-2.2)*.8;for(let i=G.oi;i<path.obs.length;i++){const o=path.obs[i];if(o.s>P.s+44)break;if(o.s<P.s||o.hit||o.t==='hiker'||o.t==='log')continue;const w=Math.abs(o.d-d);if(w<1.35)c+=(1.35-w)*6;}if(c<bc){bc=c;bd=d;}}return bd;}
function readInput(){const k=(...a)=>a.some(c=>keys[c]);let st=(k('KeyD','ArrowRight')?1:0)-(k('KeyA','ArrowLeft')?1:0);inp.jump=k('Space')||touch.jump;inp.drift=k('KeyC','KeyS','ArrowDown');inp.boost=k('ShiftLeft','ShiftRight','KeyF')||touch.boost;inp.up=k('KeyW','ArrowUp');inp.down=k('KeyS','ArrowDown');inp.sl=k('KeyQ');inp.sr=k('KeyE');
 if(DEV.touch){ // sol başparmak: yön, çek: drift/tırman, it: dal/ön takla. Pedal kendiliğinden çevrilir
  const up=touch.y<-.5,dn=touch.y>.52;if(P.air)inp.up=inp.up||up;else inp.up=inp.up||!dn;if(dn){inp.down=true;if(!P.air||P.fl)inp.drift=true;}
  if(touch.st)st=touch.st;if(G.mode==='run'&&!(dn&&!P.air)&&!(P.fl&&F.ch)){const la=6+P.v*.42,q=P.s+la,d=assistD(q),x=path.at(path.X,q)+d/path.at(path.C,q);st=clamp(st+clamp(angd(Math.atan2(x-P.x,la),P.phi)*3.4,-1,1)*.62*(1-Math.min(1,Math.abs(st)*1.1)),-1,1);} // hafif yol tutma
  if(!touch.jump)touch.jh=false;else if(!P.air||P.airT<.3)touch.jh=true;if(touch.jump&&P.air&&!P.fl&&!touch.jh&&(touch.fl||predict()>.66)){inp.down=true;touch.fl=true;}if(!touch.jump)touch.fl=false;}
 const gp=navigator.getGamepads?.()[0];if(gp){const x=gp.axes[0];if(Math.abs(x)>.14)st=clamp(x*1.15,-1,1);const b=i=>gp.buttons[i]?.pressed;if(b(0))inp.jump=true;if(b(1)||gp.buttons[6]?.value>.3)inp.drift=true;if(b(2)||gp.buttons[7]?.value>.3)inp.boost=true;if(P.air){if(gp.axes[1]>.6||b(13))inp.down=true;if(gp.axes[1]<-.6||b(12))inp.up=true;}if(b(4))inp.sl=true;if(b(5))inp.sr=true;if(b(0)||b(9)){if(!pad){pad=true;press('Space');}}else pad=false;}
 inp.st=st;if(G.bot)G.bot(inp,P,G,path);}
const touch={st:0,y:0,jump:false,boost:false};


// ---------- wingsuit (hibrit mod)
const gY=(s)=>{const pa=path;return pa.gaps.some(f=>s>f.a-3&&s<f.b+3)?pa.lineY(s):pa.trailY(s);};
function startFly(f){const g=f.at(P.s);P.fl=f;Object.assign(F,{t:0,gam:Math.atan2(clamp(P.vy,-22,9),Math.max(P.v,12)),bank:0,roll:0,rollD:1,tuck:0,near:99,px:0,rg:f.rings.filter(r=>r.got).length,ch:0,wUp:inp.up,sUp:inp.down||inp.drift,wob:0,eye:1.55,sc:0,low:0,bx:P.x,by:P.y,bs:P.s,bvy:P.vy+1.5,bv:P.v*.8,bt:0,pull:0,guide:g});
 if(riv.s-P.s>36&&!riv.passed){riv.s=P.s+32;riv.was=0;riv.sy=0;}
 P.charge=0;P.air=true;P.airT=0;P.y+=.2;P.v=Math.max(P.v,24);for(const ax of['flip','spin'])P.tk[ax].on=false;P.fl0={flip:P.flip,spin:P.spin};P.drift=0;P.hold=0;
 if(G.mode==='run'){snd.whoosh(1.6);snd.swell();G.flash=.35;ui.fly(save.flown<3);ui.toast(f.i===4?'SON UÇUŞ':'KANATLAR AÇIK',f.i===4?'Bulutun içine':'Boşluğun üstünden karşı sırta','');award('ATLAYIŞ',200,0,1);}}
function endFly(){const f=P.fl;P.fl=null;P.air=false;P.y=path.H(P.s,P.x);P.vy=0;P.v=Math.max(P.v,16);P.slope=-.4;P.flip=P.spin=0;P.steer=0;P.lean=0;P.psi=P.phi=Math.atan(path.at(path.DX,P.s));P.bobV-=3.4;P.jb=0;P.hold=0;P.airT=0;P.inv=Math.max(P.inv,1);snd.land(.7);G.flash=.18;ui.fly(false,true);
 if(G.mode==='run'){const n=f.rings.filter(r=>r.got).length,all=n===f.rings.length;award('KONUŞ',400,0,2);save.flown=(save.flown||0)+1;if(!FROM)persist();if(all){award('BÜTÜN HALKALAR',1000,0,2);G.bells+=60;ui.bell(G.bells);ui.toast('BÜTÜN HALKALAR',n+' / '+n,'+60 '+tt('çan'));snd.perfect();}}
 for(let i=0;i<14;i++)dust.emit(P.x+(Math.random()-.5)*1.5,P.y+.1,-P.s,(Math.random()-.5)*4,.6+Math.random()*1.5,-P.v*.3,.2+Math.random()*.2,1.5,.7+Math.random()*.5,[.68,.47,.28],.42);}
const F={};
function flySim(dt){const pa=path,f=P.fl,run=G.mode==='run';F.t+=dt;P.airT+=dt;P.air=true;const s=P.s,C=pa.at(pa.C,s),thd=Math.atan(pa.at(pa.DX,s));P.d=(P.x-pa.at(pa.X,s))*C;const gd=F.guide=f.at(s);
 for(const ax of['flip','spin'])if(P[ax]){const tg=Math.round(P[ax]/6.2832)*6.2832||0,q=P[ax]>3.1416?6.2832:P[ax]<-3.1416?-6.2832:tg;P[ax]+=clamp(q-P[ax],-9*dt,9*dt);if(Math.abs(P[ax]-q)<.02)P[ax]=0;}
 F.eye+=(.12-F.eye)*Math.min(1,dt*3.2);F.bt+=dt;F.bvy-=13*dt;F.by+=F.bvy*dt;F.bs+=F.bv*dt;
 // tuşlar: uçuşa girerken zaten basılı olan W/S bırakılana kadar sayılmaz
 if(!inp.up)F.wUp=false;if(!inp.down&&!inp.drift)F.sUp=false;const dive=inp.up&&!F.wUp?1:0,climb=(inp.down||inp.drift)&&!F.sUp?1:0;
 const jp=(inp.jump&&!P.jw)||inp.jq;inp.jq=false;P.jw=inp.jump;
 const vcap=62+1.3*(G.mult-1)+3*perk('adre');const tk=run&&inp.boost&&!G.hot&&!F.ch;if(tk&&!P.boosting){snd.whoosh(1.4);G.flash=.25;ui.pulse();}P.boosting=tk;P.boost+=((tk?1:0)-P.boost)*Math.min(1,dt*7);F.tuck+=((tk?1:0)-F.tuck)*Math.min(1,dt*8);
 if(run){const tg=100*Math.pow(clamp((P.v-10)/(vcap-10)),1.45);G.adr=clamp(G.adr+(tg-G.adr)*dt*(tg>G.adr?3.2:1.4)+(tk?7*dt:0),0,100);if(!G.hot&&G.adr>=99){G.adr=100;G.hot=true;}else if(G.hot&&G.adr<78)G.hot=false;}
 // paraşüt: karşı sırta varınca açılır, yola oturtur
 if(F.ch){F.cht+=dt;const ty=pa.trailY(P.s)+1.2;P.v+=(((P.y-ty>18)?15:23)-P.v)*Math.min(1,dt*1.5);F.bank+=(clamp(-P.d*.03,-.3,.3)-F.bank)*Math.min(1,dt*3);P.x+=(pa.at(pa.X,P.s)-P.x)*Math.min(1,dt*1.3);const vy=clamp((gd.y-P.y)*1.3-P.v*.42,-30,2);F.gam+=(Math.atan2(vy,P.v)-F.gam)*Math.min(1,dt*3.5);P.phi+=angd(thd,P.phi)*Math.min(1,dt*3);P.psi=P.phi;const o=P.s;P.s+=Math.cos(P.phi)*P.v*dt;P.ds=P.s-o;P.x+=Math.sin(P.phi)*P.v*dt;P.vy=vy;P.y=Math.max(P.y+vy*dt,pa.H(P.s,P.x)+.9);
  if(P.s>f.b+22&&P.y<pa.H(P.s,P.x)+1.35||P.s>f.b+110)endFly();return;}
 // yükseklik yakıttır
 P.steer+=(inp.st-P.steer)*Math.min(1,dt*(inp.st?6:8));F.bank+=(P.steer*(1.0-.35*F.tuck)-F.bank)*Math.min(1,dt*5.5);
 const a60=f.at(s+55),gs=clamp((a60.y-P.y)/55,-.95,.22),fin=sstep(f.b-330,f.b-200,P.s),over=P.y-gd.y;let tg=dive?-1.02:climb?.20:Math.atan(lerp(-.48,gs,Math.max(DEV.touch?.85:f.i?.5:.7,fin*.95)));if(tk&&!climb)tg-=.14*(1-fin)*(DEV.touch?clamp(over/9):1);if(over>45)tg-=(over-45)*.012;const stall=sstep(33,22,P.v);tg=lerp(tg,-.55,stall);
 const h0=pa.H(P.s,P.x),ahd=pa.H(P.s+P.v*.32,P.x+Math.sin(P.phi)*P.v*.32),onG=P.y-h0<60,ns=onG?clamp((pa.H(P.s+7,P.x)-pa.H(P.s-2,P.x))/9,-2,1):-.48;
 if(onG&&!dive){const cl=P.y+Math.sin(F.gam)*P.v*.32-ahd;if(cl<3)tg=Math.max(tg,Math.atan(ns)+clamp((3-cl)*.17,0,.55));}else if(onG&&dive){const cl=P.y-h0;if(cl<2.2)tg=Math.max(tg,Math.atan(ns)+.02);}
 F.gam+=(clamp(tg,-1.25,.35)-F.gam)*Math.min(1,dt*(dive||climb?2.6:2.1));
 let acc=-14*Math.sin(F.gam)-.00265*P.v*P.v*(tk?.72:1)+(tk?9+3*perk('gas'):0);if(P.v<40)acc+=(40-P.v)*.45*(climb?.3:1);if(acc>0&&(P.v>=vcap||(G.hot&&run)))acc=0;P.v=clamp(P.v+acc*dt,16,72);
 // dönüş
 P.phi+=F.bank*.80*dt;if(Math.abs(inp.st)<.15)P.phi+=angd(thd-clamp((P.d-gd.d)*.012,-.2,.2),P.phi)*Math.min(1,dt*1.5);const far=Math.abs(P.d)-70;if(far>0)P.phi-=Math.sign(P.d)*far*.012*dt;P.phi=clamp(P.phi,-1.1,1.1);P.psi=P.phi;
 // varil
 if(jp&&!F.roll&&F.t>.4){F.roll=.001;F.rollD=Math.sign(inp.st)||(F.rollD=-F.rollD);snd.whoosh(.9);F.rn=F.near;}
 let side=0;if(F.roll>0){F.roll+=dt/.62;F.rn=Math.min(F.rn,F.near);side=F.rollD*15*Math.sin(Math.min(F.roll,1)*3.14)*(inp.st?1:.35);if(F.roll>=1){F.roll=0;if(run){if(F.rn<9)award('KIL PAYI VARİL',260,0,1);else if(G.t-(F.rt||-9)>1.6){award('VARİL DÖNÜŞÜ',90,0);}F.rt=G.t;G.stat.flip++;mission('flip');}}}
 const cg=Math.cos(F.gam),os=P.s,ox=P.x;P.s+=Math.cos(P.phi)*cg*P.v*dt;P.x+=(Math.sin(P.phi)*cg*P.v+side)*dt;P.vy=Math.sin(F.gam)*P.v;P.y+=P.vy*dt;P.ds=P.s-os;P.slope=Math.tan(F.gam);
 // yakınlık ve çarpma
 const h=pa.H(P.s,P.x);let near=P.y-h-.7;const d=(P.x-pa.at(pa.X,P.s))*pa.at(pa.C,P.s);P.d=d;
 if(near<40)for(const q of[-9,-5,5,9])if(pa.H(P.s,P.x+q)>P.y-.8)near=Math.min(near,Math.abs(q)-2);
 const lat=latD(P.x,P.y,-P.s)-10;near=Math.min(near,lat);
 for(const q of f.spires){const ds=q.s-P.s;if(ds>40||ds<-20)continue;if(q.x===undefined){q.x=pa.at(pa.X,q.s)+q.d/pa.at(pa.C,q.s);q.y=pa.H(q.s,q.x);}const R=spireR(q,P.y-q.y);if(R<0)continue;const e=Math.hypot(ds,(q.x-P.x))-R*.92;near=Math.min(near,e);if(e<.45&&run&&P.inv<=0){F.near=0;crash('KAYAYA ÇARPTIN');return;}
  if(!q.ps&&os<q.s&&P.s>=q.s){q.ps=1;const g=Math.hypot(0,q.x-P.x)-R*.92;if(run&&g<14){const tw=f.spires.some(z=>z!==q&&Math.abs(z.s-q.s)<9&&Math.sign(z.d-gd.d)!==Math.sign(q.d-gd.d)&&Math.abs(z.d-q.d)<46);if(tw&&!f.gp?.[Math.round(q.s/12)]){(f.gp??={})[Math.round(q.s/12)]=1;(f.gp)[Math.round(q.s/12)+1]=1;(f.gp)[Math.round(q.s/12)-1]=1;award('YARIKTAN GEÇTİN',320,0,2);snd.near();mission('near');}else if(!tw){award(g<6?'KIL PAYI!':'KAYAYI SIYIRDIN',g<6?180:110,0,g<6?1:0);snd.near();G.stat.near++;mission('near');}}}}
 F.near=near;
 if(f.i===3&&P.s>f.b-150&&G.tumble<=0&&dev.pos&&dev.hit(P.x,P.y,-P.s)&&P.y<pa.lineY(P.s)-4&&run){crash('DEVE ÇARPTIN');return;}
 {const q=pa.trailY(f.b+4)+1-P.y;if(P.s>f.b-7&&P.s<f.b+8&&q>0&&q<18&&Math.abs(d)<26){P.y+=q+.6;F.ch=1;F.cht=0;P.v*=.6;G.hurt=.6;snd.land(1);if(run)award('UCU UCUNA',160,0,1);return;}}
 if(run&&P.inv<=0){if(lat<0){crash('ŞEHRE ÇARPTIN');return;}if(h-P.y>2.6){crash('KAYA DUVARINA ÇARPTIN');return;}if(P.y<gd.y-150){crash('BOŞLUKTA KAYBOLDUN');return;}}
 if(P.y<h+.7){const vn=P.vy-ns*Math.cos(P.phi)*cg*P.v;if(vn<-29&&run&&P.inv<=0){crash('YERE ÇAKILDIN');return;}if(vn<-11&&G.t-(F.bt2||-9)>.8){F.bt2=G.t;P.v*=.80;G.hurt=.5;snd.land(1);if(run)ui.pop('SERT SÜRTTÜN',0,3);}P.y=h+.7;F.gam=Math.max(F.gam,Math.atan(ns)+.05);P.v-=P.v*.22*dt;G.hurt=Math.max(G.hurt,.12);F.wob=1;if(Math.random()<dt*70)dust.emit(P.x+(Math.random()-.5),P.y-.5,-P.s-1.2,(Math.random()-.5)*4,1+Math.random()*2,-P.v*.4,.16+Math.random()*.2,1.4,.7,[.40,.46,.20],.5);}
 F.wob*=Math.exp(-dt*3);
 if(run){if(near<8&&P.v>26){const k=1-near/8;G.score+=(20+80*k)*G.mult*dt;G.comboT=Math.min(1,Math.max(G.comboT,.35)+dt*.8*k);F.px+=dt*(.45+k);if(F.px>1.15){F.px=0;award(near<2.4?'YERE SIFIR':near<4.5?'YALAYARAK UÇUŞ':'ALÇAK UÇUŞ',near<2.4?150:near<4.5?100:55,0,near<2.4?1:0);snd.near();}}else F.px=Math.max(0,F.px-dt*.6);}
 // halkalar
 for(const q of f.rings)if(!q.got&&os<q.s&&P.s>=q.s){const rx=pa.at(pa.X,q.s)+q.d/pa.at(pa.C,q.s),e=Math.hypot((P.x-rx)*pa.at(pa.C,q.s),P.y-q.y);if(e<q.r+(DEV.touch?2.2:.6)){q.got=1;F.rg++;if(run){award(TX('HALKA ','RING ')+F.rg+'/'+f.rings.length,150+50*F.rg,0,1);snd.gate();G.flash=Math.max(G.flash,.16);P.v+=2.5;}}}
 if(P.s>f.b-14&&P.y>pa.trailY(f.b+3)+1){F.ch=1;F.cht=0;snd.whoosh(1.8);snd.land(.4);G.hurt=Math.max(G.hurt,.1);}
 P.lean=F.bank;P.inv=Math.max(0,P.inv-dt);if(run)G.stat.maxV=Math.max(G.stat.maxV,P.v);
}
function flyRespawn(){const f=P.fl;if(P.s>f.b-190){P.fl=null;ui.fly(false,true);P.s=f.b+84;return false;}let s=P.s+16;while(f.spires.some(q=>Math.abs(q.s-s)<16))s+=4;const g=f.at(s);Object.assign(P,{s,x:path.at(path.X,s)+g.d/path.at(path.C,s),y:g.y+3,v:42,vy:-18,phi:Math.atan(path.at(path.DX,s)),inv:2.4,steer:0,lean:0,flip:0,spin:0,boost:0});P.psi=P.phi;Object.assign(F,{gam:-.42,bank:0,roll:0,near:99,ch:0,px:0,eye:.12});G.flash=.4;return true;}
// uçuş kamerası ve kollar
function flyCam(dt,t){const k=clamp(P.v/60),T=t*17,prox=clamp(1-F.near/10),sh=.0025+k*.0045+prox*.004*k+P.boost*.006+G.hurt*.05+(F.wob||0)*.02,pa=path;P.pit+=(F.gam*.80+(F.ch?.10:-.02)-P.pit)*Math.min(1,dt*6);
 const e=F.roll>0?F.roll:0,rl=F.rollD*6.2832*(e*e*(3-2*e));let look=clamp(angd(Math.atan2(pa.at(pa.X,P.s+60)+F.guide.d-P.x,60),P.phi),-.4,.4)*.22;P.yaw+=(look-P.yaw)*Math.min(1,dt*3);
 cam.position.set(P.x,P.y+F.eye+N(T*.8,7)*.02*k,-P.s);return[P.pit+N(T,9)*sh,-P.phi-P.yaw+N(T*.9,3)*sh,-F.bank*.62-rl+N(T*.7,5)*sh];}
function flyRig(dt,t){const on=!!P.fl;wr.root.visible=on;if(!on){if(chute)chute.visible=false;return;}const q=sstep(0,.75,F.t),c=ck.root;if(F.t<1.1){c.visible=true;c.position.y-=F.t*F.t*2.6;c.position.z+=F.t*F.t*.5;c.rotation.x+=F.t*.9;}else c.visible=false;
 const k=clamp(P.v/60),T=t*17,cu=F.ch?sstep(0,.5,F.cht):0;for(const a of wr.arms){const sd=a.s,b=F.bank*sd,fl=N(T*1.1,sd*9)*.006*(.4+k);a.g.position.set(sd*(-.05*F.tuck+.02*b)+fl*.4,-.04-(1-q)*.5+b*.05+fl-F.tuck*.10+cu*.30,F.tuck*.16-cu*.10);a.g.rotation.set(cu*.42+fl,sd*(.05-F.tuck*.25),sd*(.03+F.tuck*.12)-F.bank*.10);a.m.visible=cu<.4;a.m.scale.y=1+.012*Math.sin(t*38+sd)*k;}
 chute.visible=F.ch>0;if(F.ch){const o=sstep(0,.45,F.cht);chute.position.set(P.x,P.y+.3,-P.s);chute.rotation.set(-.12+.05*Math.sin(t*2),-P.phi,-F.bank*.6,'YXZ');chute.scale.set(.25+.75*o,.4+.6*o,.3+.7*o);}}
// ---------- fizik
function lipAward(){if(G.t-(G.lipT??-9)<2)return;G.lipT=G.t;award('TAM KENARDAN',80,8);}
function startTrick(ax,dir,rem){const K=P.tk[ax];K.on=true;K.dir=dir;K.sp=clamp(6.2832/Math.max(.3,Math.min(rem-.14,.85)),7.4,14);snd.whoosh(.7);}
function trickDone(ax,dir){if(ax==='flip'){P.flips++;P.flipDir=dir;ui.air(tt(dir>0?'TERS TAKLA':'ÖN TAKLA')+(P.flips>1?' ×'+P.flips:''));}else{P.spins++;ui.air(P.spins*360+'°');}snd.whoosh(.9);G.stat.flip++;mission('flip');}
// ---------- kuyruk: son düzlükte bisikleti şehrin kapısına doğru fırlatır
function tailFlick(){G.tf=1;const sl=(path.lineY(P.s+4)-path.lineY(P.s-4))/8;P.air=true;P.airT=0;P.abT=-9;P.jh=inp.jump;P.hold=0;P.noAir=false;P.coy=false;P.drift=0;P.y+=.12;P.vy=sl*P.v+8.2;P.tk={flip:{held:0},spin:{held:0}};P.pred=predict();G.quake=1.3;snd.stomp(1.1);snd.moan(.7);snd.whoosh(1.4);award('KUYRUK FİSKESİ',900,0,2);ui.say(riv.name,'Bizi şehre fırlattı!');}
// ---------- deve atlayış: hız ne olursa olsun yerçekimi, omuza konacak şekilde ayarlanır; yalnız yarım kalan takla düşürür
const leapT=()=>(path.leap.to-P.s)/Math.max(10,P.v*Math.cos(P.phi));
function startLeap(){const pa=path,f=pa.leap;P.lp={g:9,t:0,d:P.d,v:clamp(P.v+5,45,56)};const sl=(pa.lineY(f.a-2)-pa.lineY(f.a-60))/58;P.vy=Math.max(P.vy,sl*P.v+11);P.airT=0;if(G.mode!=='run')return;G.leaped=1;snd.whoosh(1.8);snd.swell();snd.moan(1);dev.roar=3.4;G.flash=.4;ui.toast('ATLA','Aşağıda gördüğün bir dağ değil','');award('UÇURUM',300,0,1);}
function leapG(dt){const L=P.lp,T=leapT();L.t+=dt;P.v+=(L.v-P.v)*Math.min(1,dt*3);const th=Math.atan(path.at(path.DX,P.s)),k=Math.min(1,dt*4.5);P.phi+=(th+inp.st*.07-P.phi)*k;P.psi+=(th+inp.st*.16-P.psi)*k;L.d=clamp(L.d+inp.st*4.5*dt,-2.2,2.2);const x=path.at(path.X,P.s)+L.d/path.at(path.C,P.s);P.x+=(x-P.x)*Math.min(1,dt*4.5);if(T>.45){const y=path.H(path.leap.to,path.at(path.X,path.leap.to))-path.sink-.3;L.g=clamp(2*(P.vy*T-(y-P.y))/(T*T),-3,26);}return L.g;}
function landBeast(){G.quake=1.2;snd.stomp(1);snd.moan(.6);G.flash=.35;G.hurt=Math.max(G.hurt,.2);award('DEVİN SIRTINA KONDUN',2500,0,2);ui.toast('DEVİN SIRTI','Uyandırmamaya çalış','');for(let i=0;i<34;i++)dust.emit(P.x+(Math.random()-.5)*3,P.y+.1,-P.s,(Math.random()-.5)*11,1+Math.random()*4,-P.v*.4+(Math.random()-.5)*6,.3+Math.random()*.4,1.8,1+Math.random()*.8,[.55,.46,.30],.5);}
function predict(){if(P.lp)return Math.max(0,leapT());let y=P.y,v=P.vy,s=P.s,x=P.x,t=0;const g=12.2*Math.pow(.86,perk('glide'))*(has(7)?.92:1);while(t<4){t+=.06;v-=g*(v<0?1.08:.92)*.06;y+=v*.06;s+=Math.cos(P.phi)*P.v*.06;x=path.at(path.X,s)+(P.d||0);if(y<path.H(s,x))break;}return t;}
const CHR=1.9,chJ=c=>(3.4+5.6*c)*(1+.3*perk('spring')); // şarjlı zıplama: dolma hızı (1/s), bırakıştaki hız
const JH=4.2; // basış anındaki sıçrama hızı (m/s); basılı tutmak .27 sn boyunca yükseltir
function sim(dt){
 if(P.fl){flySim(dt);return;}
 const jp=(inp.jump&&!P.jw)||inp.jq;inp.jq=false;P.jw=inp.jump;
 const pa=path,run=G.mode==='run';const s=P.s,C=pa.at(pa.C,s),thd=Math.atan(pa.at(pa.DX,s));P.d=(P.x-pa.at(pa.X,s))*C;const w=pa.at(pa.W,s),ad=Math.abs(P.d),onT=ad<w+.35;P.onT=onT;
 P.steer+=(inp.st-P.steer)*Math.min(1,dt*(inp.st?8.5:10));
 const grip=1+.18*perk('grip');
 // hızlanma
 const fm=1+.055*(G.mult-1);const vcap=54+1.3*(G.mult-1)+3*perk('adre'),bst=run&&inp.boost&&!G.hot; // hız tavanı: kombo ve espresso yükseltir
 if(bst&&!P.boosting){snd.whoosh(1.4);G.flash=.35;ui.pulse();}P.boosting=bst;P.boost+=((bst?1:0)-P.boost)*Math.min(1,dt*7);
 if(run){const tg=100*Math.pow(clamp((P.v-10)/(vcap-10)),1.45);G.adr=clamp(G.adr+(tg-G.adr)*dt*(tg>G.adr?3.2:1.4)+(bst?7*dt:0),0,100);if(!G.hot&&G.adr>=99){G.adr=100;G.hot=true;}else if(G.hot&&G.adr<78)G.hot=false;}
 let acc=0;const sl=P.slope;const g=14.5;
 const inC=pa.at(pa.cz,P.s)>.5;if(inC&&!P.air&&P.v<36)acc+=5.6; // şehirde rüzgâr arkadan
 if(!P.air){acc+=-g*sl/Math.sqrt(1+sl*sl);acc-=onT?.35:(perk('grip')?.6:1.5);
  let drag=.0072/(fm*fm)*(has(1)?.93:1);if(inp.up)drag*=.86;if(!onT)drag*=1.3;acc-=drag*P.v*P.v;if(P.v<17)acc+=(17-P.v)*.55;if(inp.up&&P.v<24)acc+=1.6;
  if(inp.drift&&Math.abs(inp.st)<.2&&P.drift<=0)acc-=15;}
 else acc-=.0012*P.v*P.v;
 if(bst)acc+=(17+4*perk('gas')+(has(6)?4:0))*(1-.30*Math.pow(clamp(P.v/vcap),6));
 // rüzgâr altı (draft)
 const rd=riv.s-P.s;if(run&&rd>1.5&&rd<16&&Math.abs(P.x-riv.x)<1.3){acc+=2.6;G.draft=.3;}else G.draft=Math.max(0,(G.draft||0)-dt);
 if(run&&acc>0&&(P.v>=vcap||G.hot))acc=0;
 P.v=clamp(P.v+acc*dt,3,64);
 // yön
 if(!P.air){
  const wantD=run&&inp.drift&&Math.abs(inp.st)>.2&&P.v>11;
  if(wantD&&!P.drift)P.driftDir=Math.sign(inp.st);
  if(wantD){P.drift+=dt*(.6+Math.abs(angd(P.psi,P.phi))*3);}
  else if(P.drift>0){if(P.drift>.55){const q=Math.min(P.drift,3);award(q>1.9?'EFSANE DRİFT':q>1.1?'UZUN DRİFT':'DRİFT',60+110*q,10+8*q);P.v+=2+2.2*q;G.stat.drift+=1;mission('drift');snd.whoosh(.8);G.flash=Math.max(G.flash,.18);}P.drift=0;}
  const tm=lerp(2.15,1.02,clamp(P.v/42))*grip*(wantD?1.62:1);
  P.psi+=P.steer*tm*dt;
  if(Math.abs(inp.st)<.15||!run){const e=angd(thd-clamp(P.d,-4,4)*.035,P.psi);P.psi+=e*Math.min(1,dt*(ad<w+5?1.9:.7));}
  else {const e=angd(thd,P.psi);P.psi+=e*dt*.55;} // hafif yardım
  P.psi=clamp(P.psi,-1.25,1.25);
  P.phi+=angd(P.psi,P.phi)*Math.min(1,dt*(wantD?3.2:13*grip));const slip=Math.abs(angd(P.psi,P.phi));P.v-=slip*P.v*(wantD?.30:.12)*dt;P.slip=slip;
 }else{P.psi+=P.steer*.95*dt;P.psi+=angd(thd,P.psi)*dt*(inp.st?.2:.9);P.phi+=angd(P.psi,P.phi)*Math.min(1,dt*3);P.slip=0;}
 const vx=Math.sin(P.phi)*P.v,vs=Math.cos(P.phi)*P.v,ox=P.x,os=P.s;P.x+=vx*dt;P.s+=vs*dt;P.ds=P.s-os;
 const ux=Math.sin(P.phi),us=Math.cos(P.phi);const h=pa.H(P.s,P.x);const h1=pa.H(P.s+us*.45,P.x+ux*.45),h0=pa.H(P.s-us*.35,P.x-ux*.35);const ns=(h1-h0)/.8;
 // şehirde ev cepheleri
 if(pa.at(pa.cz,P.s)>.5){const c2=pa.at(pa.C,P.s),d2=(P.x-pa.at(pa.X,P.s))*c2,lim=pa.at(pa.W,P.s)-.5,sd=Math.sign(d2);if(Math.abs(d2)>lim){const out=angd(P.phi,Math.atan(pa.at(pa.DX,P.s)))*sd;P.x-=sd*(Math.abs(d2)-lim)/c2;if(out>.50&&P.v>15&&run&&P.inv<=0&&G.tumble<=0)crash('DUVARA TOSLADIN');else if(out>-.05){P.psi+=angd(Math.atan(pa.at(pa.DX,P.s))-sd*.10,P.psi)*Math.min(1,dt*10);P.phi=P.psi;P.v-=P.v*.5*dt;G.scr=(G.scr||0)+dt;if(Math.random()<dt*50)dust.emit(P.x+sd*.45,P.y+.8,-P.s-.6,-sd*2,1+Math.random()*2,-P.v*.6,.03,0,.5,[1,.75,.35],1,1,9);}}}
 // duvar sıyırma
 const sd=Math.sign(P.d)||1;const hw=pa.H(P.s,P.x+sd*.5);if((!P.air||P.y<h+1)&&pa.at(pa.cz,P.s)<.5){const lat=(hw-h)/.5;if(lat>.95&&ad>w+.6){const ang=Math.abs(angd(P.phi,thd));if(ang>.62&&P.v>15&&run&&P.inv<=0){crash('DUVARA TOSLADIN');}
   P.x-=sd*(2.5+Math.abs(vx)*.8)*dt;P.psi+=angd(thd-sd*.12,P.psi)*Math.min(1,dt*9);P.phi=P.psi;P.v-=P.v*.55*dt;G.scr=(G.scr||0)+dt;if(Math.random()<dt*50)dust.emit(P.x+sd*.5,P.y+.8,-P.s-.6,-sd*2,1+Math.random()*2,-P.v*.6,.12,.8,.5,[.8,.68,.52],.5);}}
 if(!P.air){
  // zıplama yükü
  // şarjlı zıplama (menüden açılır): basılıyken yüklenir, bırakınca zıplar
  let hop=0,ch=0;if(save.charge){P.jb=0;if(!inp.jump)P.absd=false;if(inp.jump&&!P.absd){if(P.charge<1&&P.charge+dt*CHR>=1&&run)snd.click();P.charge=Math.min(1,P.charge+dt*CHR);}else if(!inp.jump&&(P.charge>0||jp)){ch=P.charge;P.charge=0;hop=chJ(ch);P.hopT=.24;}}
  else if(jp||P.jb>0){hop=JH*(1+.3*perk('spring'));P.jb=0;P.hold=.27;P.hopT=.24;}
  const vy0=P.slope*P.v; // önceki eğimle kazanılmış düşey hız
  const T=.13,by=P.y+vy0*(dt+T)-.5*13*T*T,hh=pa.H(P.s+us*P.v*T,P.x+ux*P.v*T);
  const lip=pa.at(pa.kick,Math.max(0,P.s-1.2))>.6&&pa.at(pa.kick,P.s)<.4;
  if(hop||by-hh>.24||lip){P.air=true;P.airT=0;P.abT=-9;P.jh=inp.jump;P.noAir=false;P.tk={flip:{held:(inp.down?1:0)-(inp.up?1:0)},spin:{held:(inp.sr?1:0)-(inp.sl?1:0)}};P.coy=!hop;P.vy=lip?Math.max(vy0,P.kickV||0):vy0;if(hop){let k=1;const near=pa.at(pa.kick,P.s)>.55||pa.at(pa.kick,Math.max(0,P.s-3))>.6;if(near){k=1.8-.55*ch;P.perfHop=true;}hop*=k;k=1;{const q=Math.max(2,P.v*.13);P.up=Math.max(ns*P.v,(pa.H(P.s+us*q,P.x+ux*q)-h)/q*P.v);P.vy=Math.max(P.vy,P.up)+hop;}snd.hop();G.stat.hop++;mission('hop');if(near&&run)lipAward();}
   {const ls=(pa.lineY(P.s+3)-pa.lineY(Math.max(0,P.s-3)))/Math.min(6,P.s+3);P.vy=Math.min(P.vy,ls*P.v+4.6+hop*1.05);if(hop)P.vy=Math.max(P.vy,P.up+JH*.95);for(const c of pa.canyons||[])if(c.s>P.s-4&&c.s<P.s+3)P.vy=Math.max(P.vy,ls*P.v+Math.min(9.5,6.2*(c.g+6)/P.v));P.kickV=0;P.pred=predict();}P.y=hop?h+.02:Math.max(P.y+P.vy*dt,h);P.flip=P.spin=P.flipV=P.spinV=0;P.flips=P.spins=0;P.y0=P.y;P.s0=P.s;P.x0=P.x;if(P.drift>.55){award('DRİFTLE UÇUŞ',120,10);}P.drift=0;}
  else{P.kickV=Math.max(ns*P.v,(P.kickV||0)*Math.exp(-dt*9));const dv=(ns-P.slope)*P.v;P.bobV-=clamp(dv,-6,6)*.55;P.slope+=(ns-P.slope)*Math.min(1,dt*30);P.y=h;}
 }
 if(P.air){
  const fresh=P.airT===0;P.airT+=dt;P.hopT=Math.max(0,(P.hopT||0)-dt);
  const cr=save.charge&&P.coy&&P.airT<.45&&P.charge>0;if(cr&&inp.jump)P.charge=Math.min(1,P.charge+dt*CHR);
  if(save.charge?(cr&&!inp.jump||jp):jp){if(P.coy&&P.airT<.45&&(!save.charge||cr)){P.coy=false;{const kk=save.charge?chJ(P.charge)*(1-.2*P.charge):JH*(1+.3*perk('spring')),kl=pa.at(pa.kick,Math.max(0,P.s0-1.2))>.5&&P.airT<.32;const q=Math.max(2,P.v*.13),up=(pa.H(P.s+us*q,P.x+ux*q)-h)/q*P.v;P.vy=Math.max(P.vy+kk*(kl?1.7:1.15)+.6,Math.max(ns*P.v,up)+kk*1.1);}P.hold=save.charge?0:.27;P.charge=0;P.hopT=.24;snd.hop();G.stat.hop++;mission('hop');P.pred=P.airT+predict();if(run&&pa.at(pa.kick,Math.max(0,P.s0-1.2))>.5)lipAward();}else{P.abT=P.airT;P.jb=save.charge?0:.22;P.hopT=.24;}}else P.jb=Math.max(0,(P.jb||0)-dt);
  if(P.hold>0){if(inp.jump){P.vy+=11.5*(1+.3*perk('spring'))*dt;P.hold-=dt;if(P.hold<=0)P.pred=P.airT+predict();}else P.hold=0;}const gr=P.lp?leapG(dt):12.2*Math.pow(.86,perk('glide'))*(has(7)?.92:1)*(P.vy<0?1.08:.92);
  if(!fresh){P.vy-=gr*dt;P.y+=P.vy*dt;}if(!(save.charge&&inp.jump))P.charge=0;
  // havada numara: yalnız havadayken YENİ basılan tuş başlatır, hava yetmiyorsa başlamaz, başlayan kendiliğinden tamamlanır
  if(run){const want={flip:(inp.down?1:0)-(inp.up?1:0),spin:(inp.sr?1:0)-(inp.sl?1:0)};
   for(const ax of['flip','spin']){const w=want[ax],K=P.tk[ax];
    if(w&&w!==K.held&&!K.on){const rem=predict();if(rem>.58)startTrick(ax,w,rem);else if(!P.noAir){P.noAir=true;ui.pop('TAKLAYA HAVA YETMEZ',0,0);}}
    K.held=w;
    if(K.on){const tk=Math.floor(P.airT*20);if(tk!==K.tk){K.tk=tk;K.sp=clamp(Math.max(K.sp,(6.2832-Math.abs(P[ax]))/Math.max(.05,predict()-.07)),0,24);}P[ax]+=K.dir*K.sp*dt;if(Math.abs(P[ax])>=6.2832){P[ax]=0;K.on=false;trickDone(ax,K.dir);if(w===K.dir){const rem=predict();if(rem>.66)startTrick(ax,w,rem);}}}}}
  if(P.y<=h&&!fresh){ // iniş
   const lp=P.lp;P.lp=null;P.air=false;P.y=h;P.hold=0;const lsl=(pa.lineY(P.s+3)-pa.lineY(Math.max(0,P.s-3)))/Math.min(6,P.s+3),sn=clamp(ns,lsl-.7,lsl+.7);const vn=P.vy-sn*P.v;const soft=-9.2-(has(5)?2.6:0);for(const ax of['flip','spin']){const K=P.tk[ax];if(K.on&&Math.abs(P[ax])>4.6){P[ax]=0;trickDone(ax,K.dir);}K.on=false;}const wr=x=>Math.abs(x-Math.round(x/6.2832)*6.2832),fe=wr(P.flip),qe=wr(P.spin);P.slope=sn;
   P.bobV+=clamp(vn,-14,0)*.42;snd.land(clamp(-vn/12));
   const big=P.airT>.45,abs=big&&P.airT-(P.abT??-9)<.30;P.abT=-9;if(abs)P.bobV*=.4;if(big)P.jb=0;const nd=big?12:3;for(let i=0;i<nd;i++)dust.emit(P.x+(Math.random()-.5)*.5,P.y+.1,-P.s+.2,(Math.random()-.5)*4,.6+Math.random()*1.5,-P.v*.35+(Math.random()-.5)*3,.18+Math.random()*.2,1.5,.6+Math.random()*.5,onT?[.68,.47,.28]:[.22,.30,.10],.42);
   if(run){if(fe>1.6||qe>1.9)crash(fe>1.6?'KAFA ÜSTÜ İNİŞ':'YAN İNİŞ');else if(vn<-19-(has(5)?5:0)&&!abs&&!lp){P.v*=.84;G.hurt=.32;ui.pop('SERT İNİŞ',0,3);}
    else{const pts=Math.round(Math.min(P.airT,3.5)**2*120)+P.flips*320+P.spins*260;if(P.airT>.55||P.flips+P.spins){const perf=abs&&fe<.6&&qe<.7;const nm=[];if(P.flips)nm.push(tt(P.flipDir>0?'TERS TAKLA':'ÖN TAKLA')+(P.flips>1?' ×'+P.flips:''));if(P.spins)nm.push(P.spins*360+'°');if(!nm.length)nm.push(P.airT>1.5?'DEV UÇUŞ':P.airT>1?'UÇUŞ':'ZIPLAYIŞ');G.stat.air=Math.max(G.stat.air,P.airT);mission('air',P.airT,true);
      award(nm.join(' + '),pts*(perf?1.6:1),6+P.airT*9+(P.flips+P.spins)*14,P.flips+P.spins?2:1);if(perf){ui.pop('KUSURSUZ İNİŞ',0,1);snd.perfect();P.v+=2.4+Math.min(P.airT,2)*1.4;G.flash=.25;G.stat.perf++;mission('perf');}}
     if(lp)landBeast();if(vn<soft&&!abs){P.v*=.95;}}}
   P.flip=P.spin=P.flipV=P.spinV=0;P.airT=0;}
 }
 if(pa.leap&&!P.lp&&P.air&&G.tumble<=0&&P.s>pa.leap.a-30&&P.s<pa.leap.b-20&&pa.voidAt(P.s,P.x))startLeap();
 {const rl=pa.roll(P.s);if(rl&&!P.air){P.x-=rl*34*dt;}}
 if(pa.hy&&G.tumble<=0)for(const f of pa.flights)if(P.s>f.a-60&&P.s<f.a+60&&pa.voidAt(P.s,P.x)){startFly(f);return;}
 // uçurum / kanyon
 const ly=pa.lineY(P.s)+pa.B(P.s,P.x);if(!P.lp&&(P.y<ly-13||(ad>70))){if(run&&G.tumble<=0){P.inv=0;crash(pa.at(pa.dip,P.s)>.2?'KANYONA DÜŞTÜN':'UÇURUMDAN DÜŞTÜN');}else if(G.mode==='menu')respawn();}
 P.lean+=(clamp(P.steer*(.32+P.v*.012)*(P.drift>0?1.35:1),-.95,.95)-P.lean)*Math.min(1,dt*8);
 P.inv=Math.max(0,P.inv-dt);if(run)G.stat.maxV=Math.max(G.stat.maxV,P.v);
}
function world(dt){ // engeller, çanlar, kapılar, rakip
 const run=G.mode==='run',pa=path;
 while(G.oi<pa.obs.length&&pa.obs[G.oi].s<P.s-16)G.oi++;while(G.bi<pa.bells.length&&pa.bells[G.bi].s<P.s-8)G.bi++;
 for(let i=G.oi;i<pa.obs.length;i++){const o=pa.obs[i];if(o.s>P.s+8)break;if(o.hit)continue;const ox=pa.at(pa.X,o.s)+(o.d+(o.fx||0))/pa.at(pa.C,o.s),oy=(o.y??(o.y=pa.HS(o.s,ox)))+pa.B(o.s,ox);const ds=o.s-P.s,dx=ox-P.x;
  if(o.t==='hiker'){if(ds<9&&Math.abs(dx)<2.4&&!o.jmp){o.jmp=1e-3;o.jd=Math.sign(o.d)||1;}if(!o.pass&&ds<0){o.pass=1;if(run&&Math.abs(dx)<2.6){award('AFFEDERSİN!',45,6);snd.hey();}}continue;}
  if(run&&P.inv<=0&&G.tumble<=0){const hit=o.t==='log'?(Math.abs(ds)<.40&&Math.abs(dx)<1.9&&P.y<oy+.36&&!(P.hopT>0)):(Math.hypot(ds*.9,dx)<o.r+(DEV.touch?.17:.30)&&P.y<oy+o.h*.82);
   if(hit){if(o.t==='sheep'){o.hit=1;G.fly.push({s:o.s,x:ox,y:oy+.4,vx:-dx*2+(Math.random()-.5)*4+Math.sign(dx||1)*3,vy:7+Math.random()*5,vs:P.v*.95+4,r:0,w:(Math.random()-.5)*16,b:2,w2:Math.random()*6});snd.baa();snd.boing();
      if(perk('ram')){award('KOÇ BAŞI!',160,14,1);G.stat.sheep++;mission('ram');}else{ui.pop('MEEE!',0,3);P.v*=.62;if(!has(3)){G.chain=0;G.mult=1;}G.hurt=.45;P.bobV+=3;}}
     else if(o.t==='rock'&&perk('ram')>1){o.hit=1;award('KAYA KIRAN!',220,14,1);for(let k=0;k<18;k++)dust.emit(ox,oy+.4,-o.s,(Math.random()-.5)*8,3+Math.random()*5,-P.v+(Math.random()-.5)*8,.05+Math.random()*.1,0,1.2,[.6,.5,.4],1,1,13);snd.land(1);}
     else{o.hit=1;crash(o.t==='log'?'KÜTÜĞE TAKILDIN':o.c?'FIÇIYA ÇARPTIN':'KAYAYA ÇARPTIN');}continue;}}
  if(!o.pass&&ds<-.2){o.pass=1;if(!run||G.tumble>0)continue;const a=Math.abs(dx);
   if(o.t==='log'){if(P.y>oy+.2||P.hopT>0){award('KÜTÜK ATLADI',70,8);}}
   else if(P.air&&a<o.r+.7&&P.y>oy+o.h*.8){award(o.t==='sheep'?'KOYUN ATLADI':o.c?'FIÇI ATLADI':'KAYA ATLADI',90,9);if(o.t==='sheep'){G.stat.sheep++;mission('sheep');}}
   else if(a<o.r+1.15){const k=a<o.r+.62;award(k?'KIL PAYI!':'YAKIN GEÇİŞ',k?110:55,k?13:7,k?1:0);snd.near();if(o.t==='sheep'&&Math.random()<.6)snd.baa(.7);G.stat.near++;mission('near');if(k&&perk('eye')){G.slow=.28;}}}}
 const mr=.95+1.5*perk('magnet')+(P.fl?2.4:0);for(let i=G.bi;i<pa.bells.length;i++){const b=pa.bells[i];if(b.s>P.s+3+mr)break;if(b.got)continue;const bx=pa.at(pa.X,b.s)+b.d/pa.at(pa.C,b.s);b.y??=pa.HS(b.s,bx);const by=b.y+pa.B(b.s,bx);const dx=bx-P.x,dy=by+b.h-(P.y+.9),ds=b.s-P.s;
  if(ds*ds*.6+dx*dx+dy*dy*.55<mr*mr){b.got=1;if(run){const n=(1+perk('double'))*(1);G.bf=(G.bf||0)+n*(has(4)?1.25:1);const k=Math.floor(G.bf);G.bf-=k;G.bells+=k;G.stat.bell+=k;G.score+=10*G.mult;if(G.comboT>0)G.comboT=Math.min(1,G.comboT+.15);snd.bell();ui.bell(G.bells);mission('bell',k);for(let q=0;q<5;q++)dust.emit(bx,by+b.h,-b.s,(Math.random()-.5)*3,(Math.random())*3,-P.v*.8+(Math.random()-.5)*3,.03,0,.4,[1,.75,.2],1,2,4);}}}
 // kapı
 if(P.s>G.gs){if(run){let hit=null;gates.forEach((g,j)=>{if(Math.abs(P.d-g.userData.d)<2.1)hit=j;});if(hit!==null&&P.y<gates[hit].position.y+10){givePerk(G.gp[hit]);snd.gate();G.flash=.25;G.stat.gate++;mission('gate');G.comboT=1;}else ui.pop('KAPIYI KAÇIRDIN',0,3);}G.nextGate=G.gate+1;G.gs=1e9;}
 if(G.nextGate&&P.s>path.gateS(G.nextGate-1)+12){const n=G.nextGate;G.nextGate=0;placeGate(n);}
 if(run&&!G.recordHit&&rec().bestS>60&&P.s>rec().bestS){G.recordHit=true;ui.toast('YENİ REKOR','Buradan sonrası hiç görülmedi','');snd.reveal();G.flash=.8;award('REKOR',500,40,2);}
 const th=Math.floor(P.s/1720);if(th!==G.theme){G.theme=th;if(run&&th!==5)ui.toast(THEMES[TH(P.s)].n,TX('Kat ','Level ')+(th+1),'');}
 if(run&&P.s>C0-(pa.hy?90:0)&&!G.cl){G.cl=1;ui.toast('BULUTUN İÇİ','Çanları izle','');snd.swell();}
 if(run&&P.s>C1+30&&!G.em){G.em=1;ui.toast('AŞAĞIDA BİR ŞEY VAR','Hem de çok büyük','');snd.swell();snd.toll(3);}
 if(run&&P.s>BOT&&!G.arr)arrive();
 if(G.conf>0){G.conf-=dt;for(let i=0;i<(Math.random()<dt*90?2:0);i++){const c=[[1,.25,.2],[1,.8,.2],[.25,.75,.65],[1,1,.9],[.4,.55,1]][Math.floor(Math.random()*5)];dust.emit(P.x+(Math.random()-.5)*12,P.y+5+Math.random()*5,-P.s-8-Math.random()*22,(Math.random()-.5)*2,-.5,(Math.random()-.5)*2,.05+Math.random()*.04,0,3,c,1,1,1.6);}}
 const km=Math.floor(P.s/1000);if(run&&km>G.km){G.km=km;ui.pop(km+' KM',0,2);}
 // hikers kaçışı
 // rakip
 {const lead=riv.s-P.s;const rf=pa.hy&&pa.flights.find(f=>riv.s>f.a-4&&riv.s<f.b+72);const base=clamp(P.v*.965+(lead<22?1.0:lead>120?-6:-1.2),9,pa.hy&&(P.fl||rf)?60:40);riv.v+=((riv.passed?Math.min(P.v*.8,18):base)-riv.v)*Math.min(1,dt*.9);const cs=pa.at(pa.C,riv.s);if(rf&&P.fl){const ps=P.ds/Math.max(dt,1e-4);riv.v=riv.passed?40:lead>17?Math.max(18,ps-clamp((lead-17)*.4,0,18)):lerp(riv.v,45,Math.min(1,dt*2));riv.s+=riv.v*dt;}else riv.s+=riv.v*cs*(rf?.92:1)*dt;const k=pa.at(pa.K,riv.s+4);const td=clamp(-k*14,-.7,.7)+Math.sin(riv.s*.05)*.25;let av=0;for(let i=G.oi;i<pa.obs.length;i++){const o=pa.obs[i];if(o.s>riv.s+20)break;if(o.s<riv.s-1||o.t==='hiker'||o.t==='log')continue;const q=o.d-(riv.d);if(Math.abs(q)<1.3)av=-Math.sign(q||1)*1.5+o.d;}riv.d+=((av||td)-riv.d)*Math.min(1,dt*3.2);
  riv.x=pa.at(pa.X,riv.s)+riv.d/pa.at(pa.C,riv.s);const h=pa.H(riv.s,riv.x),dip=pa.at(pa.dip,riv.s)>.02;riv.fl=!!rf;const lf=pa.leap;if(lf&&riv.s>lf.a-1&&riv.s<lf.to){const u=(riv.s-lf.a)/(lf.to-lf.a),ya=pa.lineY(lf.a),yb=pa.H(lf.to,pa.at(pa.X,lf.to))-pa.sink,y=lerp(ya,yb,u)+4*30*u*(1-u);riv.vy=(y-riv.y)/Math.max(dt,1e-3);riv.y=y;riv.air=true;riv.pv=0;}else if(rf){const g=rf.at(riv.s),q=Math.min(sstep(rf.a,rf.a+90,riv.s),1-sstep(rf.b-20,rf.b+60,riv.s)),ox=riv.x,gx=pa.at(pa.X,riv.s)+(g.d+(3.4*Math.sin(riv.s*.021+riv.i)-2.2)*q)/pa.at(pa.C,riv.s);riv.fx=riv.was?gx:ox;riv.x=lerp(ox,gx,riv.was?1:q);if(q>.99)riv.was=1;let ny=g.y+(.6+1.4*Math.sin(riv.s*.03))*q;if(P.fl&&!F.ch&&lead<60&&lead>-4){const w=1-sstep(26,60,lead);riv.sy=lerp(riv.sy??0,clamp(P.y-lead*.47-2.4-ny,-7,14)*w*q,Math.min(1,dt*2.5));}else riv.sy=lerp(riv.sy||0,0,Math.min(1,dt*2));ny+=riv.sy;riv.vy=(ny-riv.y)/Math.max(dt,1e-3);riv.y=Math.max(ny,h+1.2);riv.air=true;riv.pv=0;}else if(riv.air||dip){riv.was=0;riv.vy-=13*dt;riv.y+=riv.vy*dt;riv.air=true;if(dip&&riv.y<pa.lineY(riv.s)+.4){riv.y=pa.lineY(riv.s)+.4;riv.vy=0;}if(!dip&&riv.y<=h){riv.y=h;riv.air=false;}}else{const vy=(h-(riv.y))/Math.max(dt,1e-3);const f=pa.H(riv.s+riv.v*.12,riv.x);if(riv.y+(riv.pv||0)*.12-.1-f>.3){riv.air=true;riv.vy=Math.min(riv.pv||0,(pa.lineY(riv.s+1)-pa.lineY(riv.s))*riv.v+5.2);}else{riv.pv=lerp(riv.pv||0,vy,.3);riv.y=h;}}
  riv.lean+=(clamp(k*26,-.75,.75)-riv.lean)*Math.min(1,dt*6);
  if(!riv.air&&!rf&&Math.random()<dt*(riv.s>BOT?.10:1)*(18+riv.v*1.6+Math.abs(k)*900))dust.emit(riv.x+(Math.random()-.5)*.3,riv.y+.12,-riv.s+.7,-k*40+(Math.random()-.5)*1.4,.5+Math.random()*1.1,-riv.v*.35,.14+Math.random()*.16,1.1+Math.abs(k)*20,.7+Math.random()*.7,[.70,.50,.31],.30+Math.min(.3,Math.abs(k)*12));
  if(run&&!riv.passed&&P.s>riv.s+1.2){riv.passed=true;riv.pt=0;award(TX(up(riv.name)+' GEÇİLDİ','PASSED '+up(tt(riv.name))),400,30,2);G.stat.rival++;mission('rival');ui.say(riv.name,TAUNTS[Math.floor(Math.random()*TAUNTS.length)]);snd.near();}
  if(riv.passed){riv.pt+=dt;if(P.s-riv.s>45||riv.pt>7){riv.passed=false;riv.set(riv.i+1);riv.s=P.s+150;riv.d=0;riv.v=P.v*.9;riv.y=gY(riv.s);riv.air=false;riv.pv=0;}}
  if(lead>230)riv.s=P.s+200;}
 for(const f of G.fly){f.vy-=15*dt;f.s+=f.vs*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.r+=f.w*dt;const h=pa.H(f.s,f.x);if(f.y<h+.2&&f.vy<0){f.y=h+.2;if(f.b-->0){f.vy=-f.vy*.55+1.5;f.vs*=.75;if(Math.abs(f.s-P.s)<30)snd.boing();}else{f.dead=1;}}}G.fly=G.fly.filter(f=>!f.dead&&f.s>P.s-20);
 // dev: adımları, nefesi ve rakibin fark edişi
 {const b=pa.bst,q=sstep(b.a-3300,b.a-300,P.s)*(1-sstep(b.b-100,b.b+500,P.s));G.quake=Math.max(0,(G.quake||0)-dt*1.1);if(run&&q>.02){const st=Math.floor(pa.bt/7.85);if(st!==G.st){G.st=st;snd.stomp(q);G.quake=Math.max(G.quake,q*.8);}const br=Math.floor(pa.bt*.4833/6.2832);if(br!==G.br){G.br=br;snd.breath(q);}
   if(b.end&&!G.tf&&P.s>b.b-215&&P.s<b.b-120&&!P.air&&G.tumble<=0)tailFlick();
   if(!G.b1&&P.s>b.a-2450){G.b1=1;ui.say(riv.name,'O tepe az önce kıpırdadı mı?');}if(!G.b2&&P.s>b.a-1500){G.b2=1;snd.moan(.55);ui.say(riv.name,'Bu bir dağ değil. Bu bir dağ değil!');}if(!G.b3&&P.s>b.a-640){G.b3=1;snd.moan(.8);G.quake=1;ui.toast('DEV','Seni gördü','');}
   if(pa.rip(P.s)>.45&&P.air&&P.airT<.16&&!P.lp&&!P.fl&&G.t-(G.rw||-9)>3){G.rw=G.t;award('NEFES DALGASI',240,0,2);P.vy+=1.6;P.pred=P.airT+predict();snd.whoosh(1.1);}}}
 // kombo süresi
 if(run){if(G.comboT>0){G.comboT-=dt/(4.7*(1+.35*perk('combo'))*(has(0)?1.2:1))*(P.air?.35:P.drift>0?.4:1);if(G.comboT<=0){G.comboT=0;if(G.mult>1)ui.lost();G.chain=0;G.mult=1;}}
  G.score+=P.ds*(.6+P.v*.03)*G.mult;mission('dist',P.s,true);mission('speed',P.v*3.6,true);mission('mult',G.mult,true);}
}
// tekerlek tozu
function wheelDust(dt){if(P.air)return;const n=(P.s>BOT?.12:1)*(P.drift>0?85:0)+(P.onT?P.v*.55:P.v*.25)+(P.boost>.5?50:0);let k=n*dt+(P.dq||0);while(k>1){k--;const sd=P.drift>0?-Math.sign(P.steer):0;const c=P.onT?[.70,.49,.29]:[.24,.31,.10];if(P.boost>.5&&Math.random()<.4)dust.emit(P.x+(Math.random()-.5)*2.4,P.y+.3+Math.random()*1.8,-P.s-6-Math.random()*8,0,0,0,.016,0,.4,has(8)?[[1,.3,.3],[.3,1,.5],[.4,.6,1],[1,.9,.3]][Math.floor(Math.random()*4)]:[1,.8,.45],1,2,0);
  else dust.emit(P.x+Math.sin(P.psi)*.9+(Math.random()-.5)*.35+sd*.3,P.y+.08,-P.s-.8,sd*(3+Math.random()*4)+(Math.random()-.5),.4+Math.random()*1.3,-P.v*(P.drift>0?.62:.45),.07+Math.random()*.1,1.3,.35+Math.random()*.4,c,P.drift>0?.5:.16);
  if(P.drift>0&&Math.random()<.5)dust.emit(P.x+sd*.3,P.y+.1,-P.s-.9,sd*(4+Math.random()*5),1.5+Math.random()*3,-P.v*.7,.014+Math.random()*.02,0,.8,[.42,.29,.18],1,1,13);}P.dq=k;}

// ---------- görüntü nesneleri
const m4=new THREE.Matrix4(),q4=new THREE.Quaternion(),e4=new THREE.Euler(0,0,0,'YXZ'),v4=new THREE.Vector3(),s4=new THREE.Vector3();
function put(k,x,y,z,rx,ry,rz,sx,sy=sx,sz=sx){const im=INST[k];if(im.count>=im.instanceMatrix.count)return;e4.set(rx,ry,rz);q4.setFromEuler(e4);v4.set(x,y,z);s4.set(sx,sy,sz);m4.compose(v4,q4,s4);im.setMatrixAt(im.count++,m4);}
function place(t,dt){const pa=path;for(const k in INST)INST[k].count=0;
 for(let i=G.oi;i<pa.obs.length;i++){const o=pa.obs[i];if(o.s>P.s+420)break;if(o.hit&&o.t!=='log')continue;let d=o.d+(o.fx||0);const x=pa.at(pa.X,o.s)+d/pa.at(pa.C,o.s);const y=(o.t==='sheep'?(o.y=pa.HS(o.s,x)):(o.y??(o.y=pa.HS(o.s,x))))+pa.B(o.s,x);const th=-Math.atan(pa.at(pa.DX,o.s));
  if(o.t==='sheep'){const near=o.s-P.s<16&&o.s>P.s;if(has(3)&&o.s-P.s<26&&o.s>P.s-2)o.fx=(o.fx||0)+Math.sign(o.d||1)*dt*2.2;else if(near&&Math.abs(o.d)>1)o.fx=clamp((o.fx||0)+Math.sign(o.d)*dt*1.1,-1.2,1.2);const wk=t*3+o.ph;put(o.ph>4.9?'sheepB':'sheep',x,y+Math.abs(Math.sin(wk*(near?3:1)))*(near?.10:.025),-o.s,Math.sin(wk)*.04,th+1.57*o.dir+Math.sin(o.ph*7)*.7,0,1.02+.14*Math.sin(o.ph*5));}
  else if(o.t==='rock'&&o.c)put('barrel',x,y+.5,-o.s,0,o.s,0,1);
  else if(o.t==='rock')put('rock',x,y+.12,-o.s,o.s,o.s*3,0,o.r*1.12,o.h*.95,o.r*1.05);
  else if(o.t==='log')put('log',x,y,-o.s,0,th+.06,0,1);
  else{let jy=0,jx=0;if(o.jmp){o.jmp=Math.min(1,o.jmp+dt*1.7);jx=o.jd*o.jmp*1.7;jy=Math.sin(o.jmp*Math.PI)*.7;}const jm=o.jmp&&o.jmp<1?Math.sin(t*30)*.2:0;const x2=x+jx,y2=o.jmp?pa.H(o.s,x2):y;put('hiker'+o.v,x2,y2+jy+Math.abs(Math.sin(t*4+o.ph))*.05,-o.s,0,th+3.14+(o.d>0?.9:-.9)+Math.sin(t*2+o.ph)*.15,jm+Math.sin(t*5+o.ph)*.04,.95+.12*Math.sin(o.ph*3));}}
 for(const f of G.fly)put(f.w2>4?'sheepB':'sheep',f.x,f.y,-f.s,f.r,f.w2,f.r*.6,1);
 for(let i=G.bi;i<pa.bells.length;i++){const b=pa.bells[i];if(b.s>P.s+(pa.hy?420:230))break;if(b.got)continue;const x=pa.at(pa.X,b.s)+b.d/pa.at(pa.C,b.s);b.y??=pa.HS(b.s,x);put('bell',x,b.y+pa.B(b.s,x)+b.h+Math.sin(t*3+b.s)*.05,-b.s,0,t*3+b.s*.3,Math.sin(t*6+b.s)*.22,1.15);}
 for(const f of pa.flights){if(P.s<f.a-1500||P.s>f.b+60)continue;for(const q of f.spires){if(q.s<P.s-70)continue;q.x??=pa.at(pa.X,q.s)+q.d/pa.at(pa.C,q.s);q.y??=pa.H(q.s,q.x);put('spire'+q.v,q.x,q.y-14,-q.s,0,q.s,0,q.r,q.h+14,q.r);}
  for(const q of f.rings){if(q.got||q.s<P.s-5||q.s>P.s+900)continue;put('ring',pa.at(pa.X,q.s)+q.d/pa.at(pa.C,q.s),q.y,-q.s,0,-Math.atan(pa.at(pa.DX,q.s)),t*.35,q.r+.02*Math.sin(t*3));}}
 for(const q of pa.spines){if(q.s<P.s-40)continue;if(q.s>P.s+900)break;q.x??=pa.at(pa.X,q.s)+q.d/pa.at(pa.C,q.s);q.y??=pa.HS(q.s,q.x);put('bone'+q.v,q.x,q.y+pa.B(q.s,q.x)-q.h*.25,-q.s,-q.l,q.s,-Math.sign(q.d)*q.l*.8,q.r,q.h*1.25,q.r*.62);}
 for(const g of[...gates,recordGate])if(g.userData.y0!==undefined)g.position.y=g.userData.y0+pa.B(-g.position.z,g.position.x);
 U.uBst.value.set(pa.bst.a,pa.bst.b,pa.bst.end);U.uBt.value=pa.bt;U.uBn.value.set(pa.bst.ne,pa.sink);U.uTl.value=pa.bst.t0?8890:9390;
 for(const k in INST)INST[k].instanceMatrix.needsUpdate=true;
 const rm=riv.mesh;rm.position.set(riv.x,riv.y,-riv.s);const sl=(pa.H(riv.s+.6,pa.at(pa.X,riv.s+.6))-pa.H(riv.s-.6,pa.at(pa.X,riv.s-.6)))/1.2;riv.p=lerp(riv.p||0,riv.air?riv.vy/Math.max(riv.v,8):Math.atan(sl),.18);rm.rotation.set(riv.p,-Math.atan(pa.at(pa.DX,riv.s+2)),-riv.lean,'YXZ');for(const w of riv.w)w.rotation.x-=riv.v*dt/.37;
 {const fl=!!riv.fl&&pa.hy;rm.visible=!fl;riv.suit.visible=fl;if(fl){const hd=Math.atan(pa.at(pa.DX,riv.s+6)),bk=clamp((riv.x-(riv.lx??riv.x))/Math.max(dt,.004)*.03-hd*.6,-.7,.7);riv.sb=lerp(riv.sb||0,bk,.06);riv.suit.position.set(riv.x,riv.y,-riv.s);riv.suit.rotation.set(-.74+.03*Math.sin(t*9),-hd,-riv.sb+.04*Math.sin(t*2.3),'YXZ');const sc=1.45;riv.suit.scale.set(sc,sc,sc);}riv.lx=riv.x;}
 {const f=P.fl;me.visible=!f;ms2.visible=!!f&&!F.ch;if(f){ms2.position.set(P.x,P.y,-P.s);ms2.rotation.set(F.gam,-P.phi,-F.bank,'YXZ');lost.visible=F.bt<4;lost.position.set(F.bx+Math.sin(P.phi)*F.bt*9,F.by-1.2,-F.bs);lost.rotation.set(F.bt*2.1,-P.phi+F.bt*.7,F.bt*1.3,'YXZ');}else lost.visible=false;}
 {const f=pa.flights.find(f=>P.s>f.a&&P.s<f.b+76);wait.visible=!!f&&(!!P.fl);if(f){const s=f.b+34,x=pa.at(pa.X,s);wait.position.set(x,pa.H(s,x),-s);wait.rotation.set(-.42,-Math.atan(pa.at(pa.DX,s)),.10,'YXZ');if(P.s>s-1)wait.visible=false;}}
 me.position.set(P.x,P.y,-P.s);me.rotation.set(Math.atan(P.slope)+P.flip,-P.psi-P.spin,-P.lean*.8,'YXZ');
}
// ---------- kamera
const N=(t,o)=>(noise(t+o,o*3.7)-.5)*2;
function camera(dt,t){
 P.bobV+=(-P.bob*150-P.bobV*15)*dt;P.bob=clamp(P.bob+P.bobV*dt,-.34,.22);
 const pa=path,ah=10+P.v*.35;const tp=P.air?Math.atan(clamp(P.vy/Math.max(P.v,8),-.9,.45))*.55-.16:Math.atan((gY(P.s+ah)-gY(P.s+1))/(ah-1))*.55+Math.atan(P.slope)*.35;P.pit+=(clamp(tp,-.75,.1)-P.pit)*Math.min(1,dt*5);
 const k=clamp(P.v/45);const rgh=(P.air?0:(P.onT?.6:1.25))*k;const T=t*17;
 const sh=rgh*.011+P.boost*.007+G.hurt*.05+(G.quake||0)*.030;
 const look=clamp(angd(Math.atan2(pa.at(pa.X,P.s+12+P.v*.5)-P.x,12+P.v*.5),P.phi),-.5,.5)*.34;P.yaw+=(look-P.yaw)*Math.min(1,dt*4);
 let ry=-(P.phi*.55+P.psi*.45)-P.yaw+N(T*.9,3)*sh,rx=P.pit-.135+N(T,9)*sh*1.1+P.bob*.10,rz=-P.lean*.40+N(T*.7,5)*sh+Math.atan(pa.roll(P.s))*(P.air?0:1);
 const ey=1.70+P.bob*.75-P.charge*.16-P.boost*.10;
 cam.position.set(P.x-Math.sin(P.lean)*-.35,P.y+ey+N(T*1.3,7)*rgh*.016,-P.s);
 if(P.fl)[rx,ry,rz]=flyCam(dt,t);
 if(G.tumble>0){const q=1-G.tumble/G.tumble0;const e=1-(1-q)*(1-q);rx+=P.tr*e*(G.helm<0?7.5:6.28);rz+=P.tr*e*2.2*Math.sin(q*3.14);cam.position.y+=Math.sin(q*3.14)*1.4-(G.helm<0?e*.9:0);const h=pa.H(P.s,P.x)+.4;if(!P.fl&&cam.position.y<h&&P.y>h-3)cam.position.y=h;}
 cam.quaternion.setFromEuler(e4.set(rx,ry-P.spin,rz));if(P.flip)cam.quaternion.multiply(q4.setFromAxisAngle(v4.set(1,0,0),P.flip));
 const asp=cam.aspect;const base=asp<1?84:asp<1.4?70:62;const fv=P.fl?base+6+15*clamp((P.v-20)/42)+9*P.boost:base+17*k*k+15*P.boost-P.charge*3;P.fov=lerp(P.fov||fv,fv,Math.min(1,dt*6));cam.fov=P.fov;cam.updateProjectionMatrix();cam.updateMatrixWorld();
 // kokpit
 holder.quaternion.copy(cam.quaternion);ccam.quaternion.copy(cam.quaternion);ccam.updateMatrixWorld();
 const c=ck;const up=asp<1?.06:0;c.root.position.set(N(T*.5,13)*.004*rgh-P.lean*.03,-.415+up+.02-P.bob*.30+P.charge*.05+N(T*1.1,17)*.007*rgh+(P.air?-.03:0),-.66-P.boost*.02);c.root.rotation.set(.13-P.bob*.35+(P.air?.10:0),0,-P.lean*.22+N(T,21)*.006*rgh);
 c.steer.rotation.set(0,-P.steer*.20-angd(P.psi,P.phi)*.5+N(T*.8,23)*.012*rgh,0);c.wheel.rotation.x-=P.v*dt/.375;holder.visible=!(G.tumble>0&&G.helm<0&&G.tumble<1.2);c.visible=true;flyRig(dt,t);
}
const latJS=(x,y,z)=>{if(U.uFl.value&&y<-2.5*L)return Math.max(Math.abs(((x+L*.5)%L+L)%L-L*.5),Math.abs(((z-ZO+L*.5)%L+L)%L-L*.5))-W0-14;const m=v=>Math.abs(((v+L*.5)%L+L)%L-L*.5);const X=m(x),Y=m(y),Z=m(z-ZO);const a=Math.max(Y,Z)-W0,b=Math.max(X,Z)-W0,c=Math.max(X,Y)-W0;return Math.min(a,b,c)-14;};
function sunVis(){const s=U.uSun.value;let t=25,r=1;for(let i=0;i<14;i++){const d=latJS(P.x+s.x*t,P.y+4+s.y*t,-P.s+s.z*t);r=Math.min(r,.5+7*d/t);t+=clamp(d,16,260);if(r<0||t>1100)break;}return sstep(0,1,r);}

let scale=1,W=0,Hh=0;
function resize(){W=innerWidth;Hh=innerHeight;const d=Math.min(devicePixelRatio||1,DEV.lo?1.5:2)*(Q.has('scale')?+Q.get('scale'):scale);const w=Math.max(2,Math.round(W*d)),h=Math.max(2,Math.round(Hh*d));R.setPixelRatio(1);R.setSize(w,h,false);canvas.style.width=W+'px';canvas.style.height=Hh+'px';cam.aspect=ccam.aspect=W/Hh;ccam.fov=W/Hh<1?84:70;ccam.updateProjectionMatrix();post.size(w,h);}
addEventListener('resize',()=>{if(post)resize();});
let pcd=0,pbad=0,fT=0,fN=0,fMin=1,fps=0;
let pLast=0,pStuck=0,pLock=0; // küçültmek işe yaramıyorsa (30 kare sınırı, pil tasarrufu) çözünürlüğü boşuna düşürme
function perf(dt){if(dt>(DEV.lo?.6:.1))return;pLock-=dt;fT+=dt;fN++;fMin=Math.min(fMin,dt);if(fT>1.4){const a=fT/fN;fps=1/a;const hi=fMin<.0085;let ns=scale;pcd-=fT;if(a>1/55||(hi&&a>1/68&&scale>.8)){if(++pbad>1&&pLock<=0){if(DEV.lo&&pLast&&a>pLast*.95&&++pStuck>1){ns=Math.min(1,scale/.757);pLock=90;pStuck=0;pLast=0;}else{if(pLast&&a<=pLast*.95)pStuck=0;pLast=a;ns=Math.max(.5,scale*(DEV.lo&&a>1/30?.75:.87));}pcd=14;pbad=0;}}else{pbad=0;if(a<1/112&&scale<1&&pcd<0){ns=Math.min(1,scale*1.12);pcd=8;}}if(ns!==scale){scale=ns;city.q=(ns<.8?.62:1)*(DEV.lo?.55:1);city.lf=0;resize();}fT=0;fN=0;fMin=1;}}

function render(dt){
 const now=G.t;U.uTime.value=now;U.uEye.value.copy(cam.position);U.uVis.value=lerp(U.uVis.value,sunVis(),Math.min(1,dt*10+.02));
 // gölge haritası
 const sn=U.uSun.value;const fx=P.x+Math.sin(P.phi)*26,fz=-P.s-Math.cos(P.phi)*26,fy=P.y-7;shCam.position.set(fx+sn.x*170,fy+sn.y*170,fz+sn.z*170);shCam.lookAt(fx,fy,fz);shCam.updateMatrixWorld();U.uShMat.value.multiplyMatrices(shCam.projectionMatrix,shCam.matrixWorldInverse);
 scene.overrideMaterial=depthMat;R.setRenderTarget(shRT);R.clear();const bY=path.B(P.s,P.x);for(const k in terr.inst)terr.inst[k].position.y=bY;dev.root.visible=false;const hv=dev.hull?.visible;if(dev.hull)dev.hull.visible=false;R.render(scene,shCam);for(const k in terr.inst)terr.inst[k].position.y=0;dev.update(dt,P,path,now,cam.position);scene.overrideMaterial=null;
 const fl=approach();city.update(cam,path,fl);street.update(path,P.s);sky.material.uniforms.uInvVP.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse.clone().setPosition(0,0,0)).invert();
 const f=post.fin.uniforms;f.uSpd.value=clamp((P.v-10)/40);f.uBoost.value=P.boost;f.uHurt.value=G.hurt;f.uFlash.value=G.flash;f.uGray.value=G.mode==='over'?Math.min(.75,G.overT*.5):(G.tumble>0&&G.helm<0?.5:0);
 post.render(scene,cam,cockScene,ccam,G.tumble>0?.6:1,now);}
function step(rdt){
 let dt=Math.min(rdt,.05);
 if(G.mode==='menu'||Q.has('auto')){autopilot();if(G.bot)G.bot(inp,P,G,path);}else readInput();
 if(G.mode==='menu')applyTheme(0,1);else applyTheme(TH(P.s),1-Math.exp(-dt*.7));
 let tt=1;if(G.slow>0){G.slow-=dt;tt=.38;}if(G.tumble>0)tt=G.helm<0?.55:.8;if(G.mode==='pause')tt=0;if(G.mode==='over')tt=.0;G.ts+=(tt-G.ts)*Math.min(1,dt*14);if(G.mode==='pause')G.ts=0;const d=dt*G.ts;G.t+=d;
 if(G.mode==='menu'||G.mode==='run'){let r=d;while(r>1e-6){const h=Math.min(r,1/120);r-=h;path.bt=G.t-r;{const lp=path.leap?path.leap.a:path.bst.a-520,k=clamp((P.s-lp-118)/75);path.sink=k<=0?-9000:-55*(1-k)*(1-k);}if(G.tumble>0){G.tumble-=h;P.v*=Math.exp(-h*1.6);if(P.y>path.H(P.s,P.x)+.05){P.vy=(P.air?P.vy:0)-13*h;P.y+=P.vy*h;}P.s+=Math.cos(P.phi)*P.v*h*.6;P.x+=Math.sin(P.phi)*P.v*h*.6;if(G.tumble<=0){G.tumble=0;if(G.helm<0){gameOver();break;}respawn();}}else sim(h);world(h);if(G.mode==='over')break;}wheelDust(d);}
 if(G.mode==='over'){G.overT+=dt;}
 G.hurt=Math.max(0,G.hurt-dt*1.5);G.flash=Math.max(0,G.flash-dt*2.2);
 place(G.t,d);if(G.mode!=='over'&&G.mode!=='pause'){camera(d,G.t);}
 dust.update(d,cam.position);birds.update(G.t,cam.position,P.s,path);mote.material.uniforms.uAmt.value=1.15-.75*clamp((P.v-14)/30);
 const hush=path.bst.a-900<P.s&&P.s<path.bst.b-150&&!P.lp;const lv=G.mode==='run'?Math.min(hush?1:6,[0,1,2,3,4,4,5,5,6,6,6][G.mult]+(P.boost>.5?1:0)+(G.mult===1&&P.s>200?1:0)):0;
 snd.ride({v:P.v,air:P.air,dirt:P.onT,drift:P.drift>0,boost:P.boosting,dt:d||.004,mood:TH(P.s),pedal:inp.up,level:lv,active:G.mode==='run'&&G.tumble<=0,muffle:G.mode==='over'||G.mode==='pause'||G.tumble>0});
 if(P.boosting){G.hb=(G.hb||0)-dt;if(G.hb<0){snd.heart();G.hb=.46;}}
 if(G.mode==='run')ui.tick({v:P.v*3.6,score:G.score,mult:G.mult,comboT:G.comboT,adr:G.adr,s:P.s,bells:G.bells,helm:Math.max(0,G.helm),best:rec().bestS,boost:P.boost,drift:P.drift,charge:P.charge,air:P.air&&!P.fl?P.airT:0,wv:pa_wave(),lf:path.leap&&P.s>path.leap.a-420&&P.s<path.leap.a?path.leap.a-P.s:0,fl:P.fl?{t:F.t,near:F.near,lo:F.guide.y-P.y,ch:F.ch,to:P.fl.b-P.s,n:P.fl.i}:null,pred:P.air?P.pred-P.airT:0,flipped:P.flips+P.spins,draft:G.draft,hot:G.hot,gate:G.gs-P.s,lead:riv.passed?0:riv.s-P.s,riv:riv.name,fps:Q.has('fps')?Math.round(fps)+' fps · '+Math.round(scale*100)+'%':''});
}
const pa_wave=()=>{if(path.bw(P.s)<.4||P.air)return 0;const d=path.ripAhead(P.s);return d<120?d:0;};
function frameOnce(dt){step(dt);terr.update(P.s,1e9);render(dt||.016);}
const TM={a:[],b:[],c:[]};
function loop(n){requestAnimationFrame(loop);const dt=(n-last)/1000;last=n;if(dt<=0)return;const t0=performance.now();step(dt);const t1=performance.now();if(G.mode!=='over')terr.update(P.s,2);const t2=performance.now();R.info.reset();render(Math.min(dt,.05));if(TM.on){TM.a.push(t1-t0);TM.b.push(t2-t1);TM.c.push(performance.now()-t2);}perf(dt);}
// ---------- akış
function start(){snd.start();const s=terr;resetRun();if(!terr.chunks.get(0)||terr.chunks.get(0).rows!==96){terr.loadAll(P.s);}terr.dirty=true;G.mode='run';G.ts=1;P.v=12;if(FROM){__g.jump(FROM);G.theme=Math.floor(FROM/1720);applyTheme(TH(P.s),1);P.v=20;}ui.hud(true);ui.helm(G.helm);ui.perks({});ui.bell(0);ui.hideAll();G.flash=.3;if(save.runs<2)ui.help(true);post.hist.length=0;}
function press(c){if(c==='KeyL'&&G.mode!=='run'&&G.mode!=='load'&&!ui.revealing){lang();return;}if(c==='KeyM'){snd.music=save.music=!snd.music;persist();ui.pop(snd.music?'MÜZİK AÇIK':'MÜZİK KAPALI',0,0);return;}
 if(c==='Space'&&G.mode==='run')inp.jq=true;
 if(G.mode==='menu'&&(c==='Digit1'||c==='Digit2')){setMode(c==='Digit1'?'bike':'hybrid');return;}
 if(G.mode==='menu'&&c==='KeyJ'){chg();return;}
 if(G.mode==='menu'&&(c==='Space'||c==='Enter')){start();return;}
 if(G.mode==='over'&&G.overT>.45&&(c==='Space'||c==='Enter'||c==='KeyR')){if(ui.revealing)return;start();return;}
 if(G.mode==='over'&&c==='KeyB')buy();
 if(G.mode==='run'&&c==='KeyR'){start();return;}
 if(G.mode==='run'&&G.tumble>0&&G.helm<0&&G.tumble<.9&&(c==='Space'||c==='Enter')){G.tumble=0;gameOver();return;}
 if((c==='Escape'||c==='KeyP')&&(G.mode==='run'||G.mode==='pause')){G.mode=G.mode==='run'?'pause':'run';ui.pause(G.mode==='pause');}
 if((G.mode==='menu'||G.mode==='over')&&c==='KeyN')newMountain();}
function buy(){const it=SHOP[save.shop];if(!it||save.bells<it.c||ui.revealing)return;save.bells-=it.c;save.shop++;persist();snd.start();snd.reveal();ui.reveal(it,()=>ui.shop(view()),save.bells);}
async function newMountain(){seed=Math.floor(Math.random()*1e9);ui.load(.3,'Yeni dağ yontuluyor');await nextFrame();await nextFrame();path=mkPath();terr.setPath(path);save.bestS=0;save.h.bestS=0;persist();resetRun();terr.loadAll(P.s);street.last=-1e9;G.mode='menu';ui.load(1,'');ui.menu(view());}
async function setMode(m){if(m===save.mode||ui.revealing)return;save.mode=m;persist();ui.load(.4,'Yol değişiyor');await nextFrame();await nextFrame();path=mkPath();terr.setPath(path);resetRun();terr.loadAll(P.s);street.last=-1e9;G.mode='menu';ui.load(1,'');ui.menu(view());}
function chg(){save.charge=!save.charge;persist();ui.menu(view());}
function toMenu(){if(ui.revealing)return;resetRun();terr.loadAll(P.s);terr.dirty=true;street.last=-1e9;G.mode='menu';ui.hud(false);ui.menu(view());}
addEventListener('keydown',e=>{if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(e.code)||e.ctrlKey&&['KeyS','KeyD'].includes(e.code))e.preventDefault();if(e.repeat)return;keys[e.code]=true;press(e.code);});
addEventListener('keyup',e=>{keys[e.code]=false;});addEventListener('blur',()=>{for(const k in keys)keys[k]=false;if(G.mode==='run'&&!Q.has('auto')){G.mode='pause';ui.pause(true);}});
ui.on={chg,mode:setMode,menu:toMenu,lang,start:()=>{full();press('Space');},buy,again:()=>{if(!ui.revealing){full();start();}},newm:newMountain,resume:()=>press('Escape'),music:()=>press('KeyM')};
// dokunmatik: solda parmağın değdiği yerde beliren çubuk, sağda zıpla ve atak
if(DEV.touch)document.body.classList.add('touch');
{const RD=52,T={},st={id:null,ox:0,oy:0},el=id=>document.getElementById(id),S=el('stick'),K=el('knob');
 const upd=()=>{touch.jump=touch.boost=false;for(const i in T){if(T[i]==='jump')touch.jump=true;if(T[i]==='boost')touch.boost=true;}el('tjump').classList.toggle('on',touch.jump);el('tboost').classList.toggle('on',touch.boost);};
 const move=(x,y)=>{let dx=x-st.ox,dy=y-st.oy;const l=Math.hypot(dx,dy);if(l>RD*1.2){const k=(l-RD*1.2)/l;st.ox+=dx*k;st.oy+=dy*k;dx=x-st.ox;dy=y-st.oy;}const a=clamp(dx/RD,-1,1),m=Math.abs(a);touch.st=m<.07?0:Math.sign(a)*Math.pow(m,1.35);touch.y=clamp(dy/RD,-1,1);S.style.transform=`translate(${st.ox}px,${st.oy}px)`;K.style.transform=`translate(${clamp(dx,-RD,RD)}px,${clamp(dy,-RD,RD)}px)`;};
 const off=id=>{if(id===st.id){st.id=null;touch.st=touch.y=0;S.classList.remove('on');}delete T[id];upd();};
 canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&!Q.has('touch'))return;if(!DEV.touch){DEV.touch=true;document.body.classList.add('touch');}if(G.mode!=='run')return;
  if(e.clientX<innerWidth*.52&&st.id===null){st.id=e.pointerId;st.ox=e.clientX;st.oy=e.clientY;S.classList.add('on');move(e.clientX,e.clientY);}else{T[e.pointerId]='jump';upd();}});
 addEventListener('pointermove',e=>{if(e.pointerId===st.id){const q=e.getCoalescedEvents?.().at(-1)||e;move(q.clientX,q.clientY);}});for(const n of['pointerup','pointercancel'])addEventListener(n,e=>off(e.pointerId));
 for(const z of['jump','boost'])el('t'+z).addEventListener('pointerdown',e=>{e.preventDefault();T[e.pointerId]=z;upd();});
 el('tpause').addEventListener('click',()=>press('Escape'));canvas.addEventListener('contextmenu',e=>e.preventDefault());
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&G.mode==='run'&&!Q.has('auto')){G.mode='pause';ui.pause(true);}});}
function full(){if(DEV.touch&&!document.fullscreenElement)document.documentElement.requestFullscreen?.({navigationUI:'hide'})?.catch?.(()=>{});}
async function bench(){const post=(n,b)=>fetch('/post?'+n,{method:'POST',body:b});const S=(Q.get('bench')||'').split(',').filter(Boolean).map(Number);start();ui.hideAll();const wait=ms=>new Promise(r=>setTimeout(r,ms));const gl=R.getContext(),ex=gl.getExtension('WEBGL_debug_renderer_info');const log=[{gpu:ex?gl.getParameter(ex.UNMASKED_RENDERER_WEBGL):'?',w:canvas.width,h:canvas.height}];
 for(const s of S){__g.jump(s);G.tumble=0;G.helm=9;await wait(1500);TM.a=[];TM.b=[];TM.c=[];TM.on=1;const t=[];let l=performance.now();await new Promise(r=>{const f=n=>{t.push(performance.now()-l);l=performance.now();if(t.length<(s===S[0]?1500:260))requestAnimationFrame(f);else r();};requestAnimationFrame(f);});t.sort((a,b)=>a-b);R.info.reset();step(.004);render(.004);const u=canvas.toDataURL('image/jpeg',.9);log.push({s:Math.round(P.s),v:Math.round(P.v*3.6),med:+t[t.length>>1].toFixed(2),p95:+t[t.length*.95|0].toFixed(2),p99:+t[t.length*.99|0].toFixed(2),max:+t[t.length-1].toFixed(1),tri:R.info.render.triangles,cpu:['a','b','c'].map(k=>{const q=TM[k].slice().sort((x,y)=>x-y);return[q[q.length>>1],q[q.length*.99|0],q[q.length-1]].map(v=>+v.toFixed(1));}),over20:t.filter(v=>v>20).length,scale,mult:G.mult,score:Math.round(G.score),helm:G.helm,why:G.why});await post('shot_'+s+'.jpg',await(await fetch(u)).blob());}
 await post('log.json',JSON.stringify(log));}
window.__g={get dev(){return dev;},touch,DEV,snd,F,startFly,view,setMode,reseed(s){seed=s;path=mkPath();save.bestS=save.h.bestS=0;resetRun();},setPath(){terr.setPath(path);},missing,lang,predict,G,P,save,U,get path(){return path;},get terr(){return terr;},get city(){return city;},get post(){return post;},R,riv,step,render,frameOnce,start,inp,keys,get fps(){return fps;},get scale(){return scale;},cam:()=>cam,ck:()=>ck,applyTheme,placeGate,givePerk,crash,ui,resetRun,sim(n,dt=1/60){for(let i=0;i<n;i++)step(dt);return[Math.round(P.s),G.mode,G.helm];},run(n,dt=.033){for(let i=0;i<n;i++){step(dt);terr.update(P.s,1e9);}R.info.reset();render(dt);},jump(s){for(const f of path.gaps)if(s>f.a-40&&s<f.b+80)s=f.a-40;P.fl=null;P.s=s;P.x=path.at(path.X,s);P.y=path.H(s,P.x);P.psi=P.phi=Math.atan(path.at(path.DX,s));P.air=false;P.v=22;G.oi=0;G.bi=0;riv.s=s+16;riv.air=false;riv.y=path.trailY(riv.s);riv.pv=0;terr.loadAll(s);street.last=-1e9;G.cl=s>C0;G.em=s>C1+30;G.arr=s>BOT;let i=0;while(path.gateS(i)<s)i++;placeGate(i);}};
boot().catch(e=>{console.error(e);ui.fail(e);});
