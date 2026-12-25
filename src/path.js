import {clamp,lerp,sstep,rng,noise} from './util.js';
export const L=1900,W0=145,RF=230;                 // lattice period, beam half width, arch radius
export const LEN=60000;
export const C0=8600,C1=8900,BOT=9700,FSL=.12; // bulutun başı, sonu, dipteki şehrin kapısı, şehir sokaklarının ortalama eğimi
export const P0=1.84,X0=-.25*L,ZO=(P0-1)*L;
export const SEG=2;                                // samples per metre
const GATE0=620,GATED=860;
export const gateS=i=>GATE0+i*GATED;
// hibrit mod: bisiklet bölümleri arasında uçuşlar (a: uçurum, m0-m1: kaya adası, b: iniş sırtı); sonuncusu bulutun içine
const FL=[640,2600,4560,6520,8480],GH=[330,2120,4080,6040,8000];
// dev: son dağ yaşlı bir yaratığın sırtı. a: omuz başı, b: kuyruk ucu; bisiklet modunda ona uzun bir atlayışla (leap) çıkılır
export const BST={bike:{a:7140,ne:7640,b:9640,end:420,t0:8600},hy:{a:7520,ne:8020,b:8480,end:0,t0:0}},LEAP={a:6900,b:7140,to:7180};
export const RIP={L:760,v:42,A:1.75,W:15}; // nefes dalgası: kuyruktan başa yürür
// baş patikanın altında: ölçeği, yukarı bakışı ve tepe çizgisi (z ileri, y yukarı; beast.js: headGeo'dan ölçüldü)
export const HD={S:200,th:.698,o:72};const CREST=[[.60,.095],[.5,.145],[.4,.190],[.34,.222],[.3,.232],[.2,.285],[.1,.333],[0,.358],[-.1,.361],[-.2,.352]];
export class Path{
 constructor(seed,hy=false){
  this.bst=hy?BST.hy:BST.bike;this.leap=hy?null:LEAP;this.bt=0;this.gaps=[];this.spines=[];
  this.hy=hy;this.flights=hy?FL.map((a,i)=>({i,a,b:a+1000,m0:i<4?a+300:0,m1:i<4?a+690:0})):[];
  this.gateS=hy?i=>i<GH.length?GH[i]:10080+(i-GH.length)*GATED:gateS;
  this.seed=seed;const r=rng(seed),n=LEN*SEG+400;this.n=n;
  const F=()=>new Float32Array(n);
  this.X=new Float64Array(n);this.Y=new Float64Array(n);this.DX=F();this.K=F();this.W=F();this.WL=F();this.WR=F();this.wl=F();this.wr=F();this.kick=F();this.dip=F();this.C=F();this.kf=F();this.cz=F();this.st=F();
  const o=Array.from({length:12},()=>r()*200),p1=r()*6.28,p2=r()*6.28,p3=r()*6.28;
  this.o=o;this.features=[];this.obs=[];this.bells=[];
  const gz=hy&&true?s=>{let d=1e9;if(s<9000){for(const g of GH)d=Math.min(d,Math.abs(s-g));}else{const i=Math.max(0,Math.round((s-10080)/GATED));d=Math.abs(s-10080-i*GATED);}return 1-sstep(38,75,d);}:s=>{const i=Math.round((s-GATE0)/GATED);if(i<0)return 0;return 1-sstep(38,75,Math.abs(s-gateS(i)));}; // gate zone
  this.gz=gz;
  let y=null;const rs=rng(seed*3+11);let sm=0,sn=60,sq=0; // merdivenler
  for(let i=0;i<n;i++){const s=i/SEG,g=gz(s),st=sstep(20,220,s);
   const e=(.25+.95*sstep(.3,.7,noise(s/230+o[0],3)))*(1-g)*(.45+.55*st);
   this.X[i]=X0+42*Math.sin(s/95+p1+1.1*noise(s/260+o[1],7))+10*e*Math.sin(s/30+p2+1.1*noise(s/170+o[2],9))+(1-st)*-10;
   const p=s/L+P0,ref=L*(1.682-p)/2;if(y===null)y=ref;
   if(i===0)this.fz=.55;this.fz+=1/SEG/(150+130*noise(s/400+o[3],1));if(this.fz>=1)this.fz-=1;const fz=this.fz,saw=fz<.07?lerp(.33,.72,sstep(0,.07,fz)):lerp(.72,.33,(fz-.07)/.93);let sl=-lerp(saw,.5,g*.75)-.045*(noise(s/42+o[3],1)-.5);const cz=sstep(BOT-30,BOT-2,s);this.cz[i]=cz;
   if(s>BOT){if(s>BOT+sn){if(sq){sq=0;sn=s-BOT+42+rs()*52;}else if(gz(s)===0&&gz(s+26)===0){sq=1;sn=s-BOT+11+rs()*13;}}sm+=(sq-sm)*.16;this.st[i]=sm;}
   if(s>=BOT&&this.YB===undefined)this.YB=y;if(cz>0)sl=lerp(sl,-(.035+.40*sm),sstep(BOT-26,BOT+12,s));y+=sl/SEG;y+=((s>BOT?this.YB-FSL*(s-BOT):ref)-y)*(s>BOT?.006:.003);this.Y[i]=y;
   const wm=10*(1-sstep(350,800,s));this.WL[i]=lerp(wm+5+16*Math.pow(noise(s/130+o[4],2),1.5)*(1-.4*sstep(2500,9000,s)),17,g);
   this.WR[i]=lerp(wm+5+16*Math.pow(noise(s/120+o[5],4),1.5)*(1-.4*sstep(2500,9000,s)),17,g);
   const a=sstep(.62,.7,noise(s/150+o[6],5))*(1-g)*sstep(180,260,s),b=sstep(.62,.7,noise(s/150+o[7],6))*(1-g)*sstep(180,260,s);
   const cq=1-sstep(BOT-170,BOT-110,s);this.wl[i]=(a>=b?a:0)*cq;this.wr[i]=(b>a?b:0)*cq;if(cz>0){this.WL[i]=lerp(this.WL[i],70,cz);this.WR[i]=lerp(this.WR[i],70,cz);}
   for(const f of this.flights)if((s>f.a-90&&s<f.a+5)||(s>f.b-5&&s<f.b+150)){const q=Math.max(1-sstep(f.b+90,f.b+150,s),s<f.a+5?sstep(f.a-90,f.a-50,s):0);this.wl[i]*=1-q;this.wr[i]*=1-q;}else if(f.m0&&s>f.m0-5&&s<f.m1+5)this.wl[i]=this.wr[i]=0;
  }
  this.sink=0;{const b=this.bst.a,ne=this.bst.ne,Y=this.Y,X=this.X,A=(T,s)=>T[Math.round(s*SEG)];
   // baş ve boyun: yol düzleşir, yüzün tepe çizgisine oturur, boyundan omuza iner
   const strt=(s0,s1,f0,f1,mx)=>{const xa=A(X,s0),k=clamp((A(X,s1)-xa)/(s1-s0),-mx,mx),xm=(xa+A(X,s1))/2,sm=(s0+s1)/2;for(let i=Math.floor((s0-f0)*SEG);i<=(s1+f1)*SEG;i++){const s=i/SEG,q=sstep(s0-f0,s0,s)*(1-sstep(s1,s1+f1,s));X[i]=lerp(X[i],xm+(s-sm)*k,q);}};
   // dar yerlerde keskin viraj olmasın
   const calm=(s0,s1,f)=>{const o=Math.floor((s0-f-90)*SEG),e=Math.ceil((s1+f+90)*SEG);let T=X.slice(o,e);const R=22*SEG;for(let k=0;k<3;k++){const Q=T.slice();let a=0;for(let i=0;i<2*R+1;i++)a+=T[i];for(let i=R;i<T.length-R-1;i++){Q[i]=a/(2*R+1);a+=T[i+R+1]-T[i-R];}T=Q;}for(let i=Math.floor((s0-f)*SEG);i<(s1+f)*SEG;i++){const s=i/SEG;X[i]=lerp(X[i],T[i-o],sstep(s0-f,s0,s)*(1-sstep(s1,s1+f,s)));}};
   strt(b-10,b+160,120,170,.2);calm(b-60,ne+20,70);
   const S=HD.S,c=Math.cos(HD.th),sn=Math.sin(HD.th),hs=b+HD.o,C=CREST.map(([z,y])=>[hs-(z*c-y*sn)*S,(z*sn+y*c)*S]),e=C.at(-1),h0=A(Y,e[0])+36-e[1];this.head={s:hs,y:h0};
   const cr=s=>{let i=0;while(i<C.length-2&&C[i+1][0]<s)i++;const p=C[i],q=C[i+1];return h0+1.2+lerp(p[1],q[1],(s-p[0])/(q[0]-p[0]));};
   const ya=this.leap?A(Y,this.leap.a)+48:0,sa=this.leap?this.leap.a:b-60,yc=cr(b);
   if(this.leap)for(let i=Math.floor(6680*SEG);i<sa*SEG;i++)Y[i]+=48*sstep(6690,sa-6,i/SEG);
   const y0=this.leap?ya:A(Y,sa);for(let i=sa*SEG;i<(ne+2)*SEG;i++){const s=i/SEG;if(s<b)Y[i]=lerp(y0,yc,(s-sa)/(b-sa));else if(s<e[0])Y[i]=cr(s);else{const t=(s-e[0])/(ne-e[0]);Y[i]+=37.5*(1-t)*(1-t)*(1+.9*t);}}
   for(let k=0;k<3;k++){const T=Y.slice(b*SEG-30,(ne+20)*SEG),R=12;for(let i=(b+4)*SEG;i<(ne+4)*SEG;i++){let a=0;for(let j=-R;j<=R;j++)a+=T[i+j-(b*SEG-30)];Y[i]=a/(2*R+1);}}
   if(this.bst.t0){for(let i=8900*SEG;i<9480*SEG;i++){const s=i/SEG;X[i]+=24*Math.sin((s-8940)*.0157)*sstep(8920,9030,s)*(1-sstep(9330,9440,s));}strt(9440,9610,60,60,.2);calm(8930,9630,50);}}
  {const b=this.bst,f=this.leap;for(let i=0;i<n;i++){const s=i/SEG,q=this.bq(s),g=gz(s);{const z=this.slimM(s);if(z>0){this.wl[i]*=1-z;this.wr[i]*=1-z;this.WL[i]=lerp(this.WL[i],24,z);this.WR[i]=lerp(this.WR[i],24,z);}}if(q>0){this.wl[i]*=1-q;this.wr[i]*=1-q;this.WL[i]=lerp(this.WL[i],24+8*noise(s/90,31),q);this.WR[i]=lerp(this.WR[i],24+8*noise(s/90,57),q);}
    if(f&&s>f.a-110&&s<f.b){const k=sstep(f.a-110,f.a-60,s);this.wl[i]*=1-k;this.wr[i]*=1-k;}}}
  // iki duvar arasındaki ani geçişleri yumuşat
  for(const w of[this.wl,this.wr]){for(let k=0;k<2;k++){let a=0;for(let i=0;i<n;i++){a+=(w[i]-a)*.09;w[i]=a;}for(let i=n-1;i>=0;i--){a+=(w[i]-a)*.09;w[i]=a;}}}
  for(let i=1;i<n-1;i++){this.DX[i]=(this.X[i+1]-this.X[i-1])*SEG/2;}this.DX[0]=this.DX[1];this.DX[n-1]=this.DX[n-2];
  for(let i=1;i<n-1;i++){const c=1/Math.sqrt(1+this.DX[i]**2);this.C[i]=c;this.K[i]=(this.DX[i+1]-this.DX[i-1])*SEG/2*c*c*c;}this.C[0]=this.C[1];this.C[n-1]=this.C[n-2];
  for(let i=0;i<n;i++){const s=i/SEG;this.W[i]=.42+.38*noise(s/40+o[8],8)+.85*sstep(.008,.024,Math.abs(this.K[i]))+.85*sstep(.62,.78,noise(s/90+o[9],8))+gz(s)*.8;if(s>BOT-40){const cz=this.cz[i];const wc=lerp(4.3+1.9*noise(s/70+o[8],3)+6*sstep(.66,.76,noise(s/170+o[9],5)),8.6,sstep(0,.8,gz(s)));this.W[i]=lerp(this.W[i],wc,Math.max(cz,sstep(BOT-14,BOT,s)));}}
  this.gaps=this.leap?[{...this.leap,i:7,m0:0}]:this.flights;this.layout(r,gz);this.laySpines();if(this.leap)this._add(this.kick,this.leap.a-10,this.leap.a+3,q=>{const t=clamp((q-(this.leap.a-10))/10);return 1.9*t*t*(1.55-.55*t);});if(hy){for(const f of this.flights)this._add(this.kick,f.a-9,f.a+3,q=>{const t=clamp((q-(f.a-9))/9);return 1.5*t*t*(1.55-.55*t);});}
 }
 at(A,s){const f=clamp(s*SEG,0,this.n-2),i=f|0;return A[i]+(A[i+1]-A[i])*(f-i);}
 layout(r,gz){
  let s=85,last='';const pick=(a)=>a[Math.floor(r()*a.length)];
  while(s<LEN-300){
   const lf=this.leap;if(lf&&s>lf.a-150&&s<this.bst.ne+10){if(s<lf.a-20){this.f_bellrun(s,r);s+=24;}else{for(let q=lf.b+64;q<this.bst.ne-30;q+=74)this.f_bellrun(q,r);s=this.bst.ne+11;}continue;}
   const fz=this.flights.find(f=>s>f.a-105&&s<f.b+80);if(fz){if(s<fz.a-20){this.f_bellrun(s,r);s+=24;}else if(fz.i===3){for(let q=fz.b+90;q<this.bst.ne-30;q+=74)this.f_bellrun(q,r);s=this.bst.ne+11;}else s=fz.b+81;continue;}
   if(gz(s)>0||gz(s+45)>0){ // kapı alanı: temiz
    s+=20;continue;}
   const dif=clamp(s/6000);
   let pool=['kick','kick','roll','sheep','rocks','bellrun','hikers','bellrun'];if(s>450)pool.push('drop','logs','kick','sheep');if(s>1300)pool.push('canyon','canyon','rocks','logs','drop');
   const inC=s>C0-50&&s<C1,inG=s>BOT-130&&s<BOT+70;if(s>C1)pool=pool.filter(q=>q!=='canyon');if(s>BOT){pool=['kick','kick','sheep','rocks','rocks','bellrun','bellrun','hikers','logs','sheep','roll'];}
   if(inC||inG){this.f_bellrun(s,r);this.features.push({t:'bellrun',s});s+=inC?20:40;continue;}
   if(this.flights.some(f=>s>f.a-250&&s<f.a))pool=pool.filter(q=>q!=='canyon'&&q!=='drop'&&q!=='logs');
   if(this.bq(s)>.5||this.slimM(s)>.1||(lf&&s>lf.a-330&&s<lf.a))pool=pool.filter(q=>q!=='canyon'&&q!=='drop');
   if(s<100)pool=['bellrun'];else if(s<200)pool=['kick'];else if(s<300)pool=['sheep'];
   let t=pick(pool);if(t===last)t=pick(pool);last=t;
   if(t==='kick'||t==='canyon'||t==='drop'||t==='roll'){let b=s,bk=9;for(let q=s;q<s+45;q+=3){let k=0;for(let u=-10;u<=22;u+=4)k=Math.max(k,Math.abs(this.at(this.K,q+u)));if(s>BOT)k+=20*Math.max(this.at(this.st,q-9),this.at(this.st,q),this.at(this.st,q+6));if(k<bk&&gz(q+40)===0){bk=k;b=q;}}s=b;}
   this['f_'+t](s,r,dif);this.features.push({t,s});
   s+=({kick:62,roll:58,sheep:48,rocks:46,bellrun:34,hikers:26,drop:66,logs:44,canyon:92})[t]+r()*lerp(38,16,dif)+(s>BOT?12:0);
  }
  for(let i=0;i<54;i++){const sd=i%2?1:-1;this.obs.push({t:'hiker',s:BOT+7+i*1.7+r()*.8,d:sd*(this.at(this.W,BOT+7+i*1.7)-.75-r()*.5),r:.3,h:1.7,ph:r()*6,v:Math.floor(r()*3)});}
  for(const o of this.obs)if(o.s>BOT){o.c=1;if(o.t==='rock')o.d*=1.9;else if(o.t==='sheep'){const w=this.at(this.W,o.s)-.7;o.d=clamp(o.d*.6,-w,w);}}
  this.obs.sort((a,b)=>a.s-b.s);this.bells.sort((a,b)=>a.s-b.s);
 }
 _add(A,s0,s1,f){for(let i=Math.max(0,Math.floor(s0*SEG));i<=s1*SEG&&i<this.n;i++)A[i]+=f(i/SEG);}
 f_kick(s,r,dif){const h=1.15+r()*.7+dif*.5,l=7.5;this._add(this.kick,s-l,s,q=>{const t=(q-(s-l))/l;return h*t*t*(1.55-.55*t);});this._add(this.kf,s-l-1,s+1,()=>1);
  for(let i=0;i<5;i++){const q=s+4+i*4.2;this.bell(q,0,h+1.0+Math.sin((i+.6)/5*Math.PI)*1.5);}
  r();r();r();}
 f_roll(s,r){const n=3+Math.floor(r()*3);this._add(this.kick,s,s+n*10,q=>.42*(1-Math.cos((q-s)/10*Math.PI*2)));for(let i=0;i<n;i++)this.bell(s+5+i*10,0,1.3);}
 f_drop(s,r,dif){const h=1.8+r()*1.6+dif;for(let i=Math.floor(s*SEG);i<(s+110)*SEG&&i<this.n;i++){const q=i/SEG;this.Y[i]-=h*sstep(s,s+.9,q)*(1-sstep(s+28,s+108,q));}for(let i=0;i<3;i++)this.bell(s+4+i*4,0,1.4+.3*i-i*i*.25);}
 f_canyon(s,r,dif){const g=14+r()*5+dif*7,h=1.5;this.f_kick(s,()=>.99,0);this.obs=this.obs.filter(o=>o.s<s-2||o.s>s+40);
  this._add(this.dip,s+.5,s+g+.5,q=>sstep(s+.4,s+2,q)*(1-sstep(s+g-1.6,s+g,q)));this.canyons=(this.canyons||[]);this.canyons.push({s,g});}
 f_sheep(s,r,dif){const n=5+Math.floor(r()*6+dif*4),gap=(r()-.5)*2.4,dir=r()<.5?1:-1;let k=0;for(let i=0;i<n*3&&k<n;i++){const d=(r()-.5)*26;if(Math.abs(d-gap)<1.5-dif*.3)continue;this.obs.push({t:'sheep',s:s+r()*5+d*.25*dir,d,r:.55,h:1.0,ph:r()*6,dir});k++;}
  this.obs.push({t:'sheep',s:s+r()*3,d:gap+1.75,r:.55,h:1,ph:r()*6,dir});this.obs.push({t:'sheep',s:s+r()*3,d:gap-1.75,r:.55,h:1,ph:r()*6,dir});this.bell(s-2,gap,1);this.bell(s+4,gap,1);}
 f_rocks(s,r,dif){const n=2+Math.floor(r()*2+dif*2);let d=(r()<.5?-1:1);for(let i=0;i<n;i++){this.obs.push({t:'rock',s:s+i*lerp(13,10,dif),d:d*(.55+r()*.5),r:.6+r()*.25,h:.8+r()*.4});this.bell(s+i*lerp(13,10,dif),-d*1.0,1);d=-d;}}
 // kütük yalnız uzaktan görülebildiği yere konur: 55 m geriden bakınca önü tümsekle kapanmamalı
 clear(s,back=55){const ty=this.trailY(s)+.45;for(const d of[back,back*.7,back*.45]){const ey=this.trailY(s-d)+1.7;for(let q=3;q<d-1;q+=2.5)if(this.trailY(s-d+q)>ey+(ty-ey)*q/d-.12)return false;}return true;}
 f_logs(s,r){let q=s;while(q<s+42&&!(this.clear(q)&&this.gz(q)===0&&this.at(this.kf,q)===0))q+=3;if(q>=s+42)return;const L1=o=>{this.obs.push({t:'log',s:o,d:0,r:.32,h:.55,wide:3.4});this.bell(o,0,2);};L1(q);if(r()<.4&&this.clear(q+26,40)&&this.gz(q+26)===0&&q+26<s+50)L1(q+26);}
 f_hikers(s,r){const side=r()<.5?-1:1,n=1+Math.floor(r()*3);for(let i=0;i<n;i++)this.obs.push({t:'hiker',s:s+i*1.6,d:side*(1.9+r()*1.4+i*.3),r:.3,h:1.7,ph:r()*6,v:Math.floor(r()*3)});}
 f_bellrun(s,r){const a=(r()-.5)*1.6,n=6;for(let i=0;i<n;i++)this.bell(s+i*3.2,a*Math.sin(i/n*Math.PI),.95);}
 bell(s,d,h){this.bells.push({s,d,h});}
 // sırt dikenleri: patikanın iki yanında iki sıra
 laySpines(){const b=this.bst,r=rng(this.seed*7+77);for(let s=b.ne+34,k=0;s<(b.t0?b.t0+250:b.b-30);s+=17+r()*12,k++){if(this.gz(s)>0)continue;const u=(s-b.a)/(b.b-b.a),h=(10+26*Math.sin(Math.min(1,u*3+.25)*1.57)*(1-.86*u))*(.7+.6*r());const R=h*(.20+.08*r());this.spines.push({s,d:(k%2?1:-1)*(15+R+r()*9),h,r:R,v:k%3,l:.18+r()*.22});}
  // boynun ve kuyruğun iki kenarında küçülen çift dikenler
  const pair=(s0,s1,ds,hf)=>{for(let s=s0;s<s1;s+=ds(s)){if(this.gz(s)>0)continue;for(const e of[-1,1]){const h=hf(s)*(.8+.45*r());this.spines.push({s:s+(r()-.5)*3,d:e*(this.slimH(s)+2.2+h*.16),h,r:h*(.17+.05*r()),v:Math.floor(r()*3),l:.25+r()*.2});}}};
  pair(b.a+168,b.ne-16,()=>25,()=>12);if(b.t0)pair(8880,9640,s=>9+this.tailR(s)*.22,s=>2.2+this.tailR(s)*.27);else pair(9510,9640,()=>13,s=>2.2+this.tailR(s)*.27);this.spines.sort((p,q)=>p.s-q.s);}
 // ince yerler (boyun, kuyruk): m: ne kadar ince, H: patikanın düz yarı genişliği, W: arazinin kesildiği yer
 tailR(s){return this.bst.t0?lerp(84,6.5,Math.pow(clamp((s-8900)/760),.72)):lerp(30,6.5,clamp((s-9480)/180));}
 slimM(s){const b=this.bst;if(s>b.a-30&&s<b.ne)return 1-sstep(b.ne-80,b.ne-8,s);const t=b.t0?8840:9470;return s>t&&s<9690?sstep(t,t+(b.t0?90:8),s)*(1-sstep(9630,9680,s)):0;}
 slimH(s){return s<this.bst.ne+50?7:Math.min(7.5,2.6+this.tailR(s)*.22);}
 slimW(s){const b=this.bst;if(s>b.a-30&&s<b.ne)return 24;if(b.t0&&s>b.t0&&s<9690){const t=clamp((s-b.t0)/320);return Math.min(620*Math.pow(22/620,t)+420*sstep(9636,9680,s),620);}if(!b.t0&&s>9470&&s<9690)return 20+420*sstep(9636,9680,s);return 1e9;}
 bq(s){const b=this.bst;return s<b.a?0:b.end?1-sstep(b.b-330,b.b-60,s):s<=b.b?1:0;}
 // ---- devin hareketi: fizik ile gölgelendirici aynı formülü kullanır (glsl.js: beast)
 bw(s){const b=this.bst;return s<b.a||s>b.b?0:b.end?1-sstep(b.b-b.end,b.b-40,s):1;}
 roll(s){const w=this.bw(s);return w>0?w*.036*Math.sin(this.bt*.3696-s/700):0;}
 rip(s){const w=this.bw(s);if(w<=0)return 0;const u=(s+RIP.v*this.bt)/RIP.L,d=(u-Math.floor(u)-.5)*RIP.L/RIP.W;return w*Math.exp(-d*d);}
 ripAhead(s){const u=(s+RIP.v*this.bt)/RIP.L-.5;return(Math.ceil(u)-u)*RIP.L;}
 B(s,x){const w=this.bw(s);if(w<=0)return 0;const t=this.bt;return(s<this.bst.ne?this.sink:0)+w*(2.7*Math.sin(t*.4833-s/520)+1.7*Math.sin(t*.2167+s/900))+this.roll(s)*clamp(x-X0,-420,420)+RIP.A*this.rip(s);}
 H(s,x){return this.HS(s,x)+(s>=this.bst.a?this.B(s,x):0);}
 // ---- yükseklik fonksiyonu
 HS(s,x){
  const f=clamp(s*SEG,0,this.n-2),i=f|0,t=f-i,g=A=>A[i]+(A[i+1]-A[i])*t;
  const c=g(this.C),d=(x-g(this.X))*c,ad=d<0?-d:d,w=g(this.W);
  let y=g(this.Y);
  if(ad<14){
   y-=.16*(1-sstep(w*.55,w+.55,ad));
   const bk=clamp(g(this.K)*15,-.4,.4);if(bk!==0){const e=clamp(d,-w-.9,w+.9);y+=-bk*e*(1-sstep(w+1.1,w+3.4,ad));}
   const kk=g(this.kick);if(kk!==0){const w2=Math.max(w,1.7);y+=kk*(1-sstep(w2,w2+.9,ad));}}
  const kf=g(this.kf);const u=sstep(w+.3,w+4.5,ad);
  if(u>0)y+=u*(1-kf*.7)*((noise(x/8.5,s/8.5)-.5)*1.1+(ad<60?(noise(x/2.3+40,s/2.3)-.5)*.3:0));
  const L_=d<0,W=g(L_?this.WL:this.WR),wa=g(L_?this.wl:this.wr);
  let WW=W;
  if(wa>.001){const dw=w+2.6+noise(s/5+(L_?9:60),2)*2.2+noise(s/1.7,L_?4:7)*.7;const wh=wa*(13+11*noise(s/38,L_?3:8));y+=wh*(.18*sstep(dw-1.2,dw,ad)+.82*sstep(dw,dw+3.2+noise(s/3,9)*1.5,ad));WW=lerp(W,Math.max(W,dw+13),wa);}
  y-=.0105*Math.min(ad,WW)**2;
  const q=ad-WW;
  const bq=s>=this.bst.a-1?this.bq(s):0;
  if(q>0&&bq>0){const e=(.34+.25*noise(s/80+(L_?31:77),2.5))*(Math.sqrt(q*q+200)-14.14)+.0021*q*q;y-=e*bq;y+=bq*((noise(x/31+5,s/31)-.5)*15*sstep(5,45,q)+(noise(x/110+9,s/110)-.5)*46*sstep(40,220,q));}
  if(q>0&&bq<1){const y0=y;const k=1.05+.75*noise(s/55+(L_?31:77),2.5);y-=k*(Math.sqrt(q*q+30)-5.477);
   const cl=sstep(.45,.6,noise(s/70+(L_?11:150),6.5));y-=cl*(10+16*noise(s/33,1))*sstep(1.5+2.5*noise(s/6,3),5+2.5*noise(s/6,3),q);
   y+=(noise(x/27+5,s/27)-.5)*24*sstep(5,45,q)+(noise(x/95+9,s/95)-.5)*110*sstep(25,190,q);if(bq>0)y=lerp(y,y0,bq);
  }
  const cz=g(this.cz);if(cz>0){let yc=g(this.Y);const kk=g(this.kick);if(kk!==0&&ad<4)yc+=kk*(1-sstep(1.7,2.1,ad));yc+=.10*sstep(w-.75,w-.6,ad)-9*sstep(56,80,ad);y=lerp(y,yc,cz);}
  const dp=g(this.dip);if(dp>0)y-=dp*(34+8*noise(x/4,s/4));
  if(s>=this.bst.a-30&&s<9690){const m=this.slimM(s);if(m>0){const h=this.slimH(s),z=ad-h;if(z>0)y-=m*1.15*(Math.sqrt(z*z+16)-4);}if(ad>this.slimW(s))y-=900;const q0=s<this.bst.ne?this.bst.a:this.bst.t0?0:9480;if(q0&&s<q0+24)y-=4.5*(1-sstep(q0+3,q0+24,s));}
  if(this.gaps.length){const v=this.vd(s,ad,x);if(v>0)y-=v*900;}
  return y;}
 // uçuş boşluğu: sırtlar ve ada sivri burunla biter (0 zemin var, 1 boşluk)
 vd(s,ad,x=0){for(const f of this.gaps){if(s<f.a-620||s>f.b+(f.b===this.bst.a?1120:620))continue;const q=Math.min(600,.85*Math.max(0,ad-4.5))+(ad>5?9*noise(x/7+f.i*9,s/9):0);let o=Math.min(s-(f.a+1-q),(f.b===this.bst.a&&ad>24?this.bst.ne:f.b)+q-s);if(f.m0)o=Math.min(o,Math.max(f.m0+q-s,s-(f.m1-q)));if(o<=0&&f.b===this.bst.a)continue;return o>0?sstep(0,11,o):0;}return 0;}
 voidAt(s,x){const ad=Math.abs(x-this.at(this.X,s))*this.at(this.C,s);return ad>this.slimW(s)-9||this.gaps.length>0&&this.vd(s,ad,x)>.02;}
 // 2: bu köşeye değen kare hiç çizilmez (ince yerlerin kenarı), 1: dört köşesi de böyleyse çizilmez
 cutAt(s,ad,x){const b=this.bst;if(ad>this.slimW(s))return 2;const v=this.vd(s,ad,x);return v>0&&(s>b.a-80&&s<b.ne&&ad<=24||!b.t0&&s>9380&&s<9560)?2:v>.985?1:0;}
 trailY(s){return this.H(s,this.at(this.X,s));}
 floorY(s){return s<BOT?this.YB:this.YB-FSL*(s-BOT);}
 lineY(s){return this.at(this.Y,s);}
}
