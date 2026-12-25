import {clamp,lerp} from './util.js';
// Tüm sesler ve müzik kodla üretilir. Müzik katmanları kombo çarpanına göre açılır.
export class Audio{
 constructor(){this.on=false;this.music=true;this.mood=0;this.sd=(Math.random()*1e9)|0;this.level=0;this.bellN=0;this.bellT=0;}
 start(){if(this.on){this.c.resume();return;}const c=this.c=new(window.AudioContext||window.webkitAudioContext)();this.on=true;this.out=c.createDynamicsCompressor();this.out.threshold.value=-14;this.out.ratio.value=5;this.master=c.createGain();this.master.gain.value=.85;this.master.connect(this.out);this.out.connect(c.destination);
  const n=this.nb=c.createBuffer(1,c.sampleRate*3,c.sampleRate),d=n.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){d[i]=Math.random()*2-1;}
  const loop=(type,f,q)=>{const s=c.createBufferSource();s.buffer=n;s.loop=true;s.playbackRate.value=.8+Math.random()*.4;const fl=c.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=c.createGain();g.gain.value=0;s.connect(fl);fl.connect(g);g.connect(this.master);s.start();return{f:fl.frequency,g:g.gain};};
  this.wind=loop('bandpass',500,.5);this.wind2=loop('highpass',2600,.3);this.roll=loop('bandpass',170,.9);this.grit=loop('bandpass',1500,1.2);this.skid=loop('bandpass',950,2.2);this.boostN=loop('lowpass',320,1);
  this.mg=c.createGain();this.mg.gain.value=MUSIC;this.mf=c.createBiquadFilter();this.mf.type='lowpass';this.mf.frequency.value=18000;this.mg.connect(this.mf);this.mf.connect(this.master);
  this.dl=c.createDelay(1);this.dl.delayTime.value=60/172*.75;const fb=c.createGain();fb.gain.value=.36;const dg=c.createGain();dg.gain.value=.32;this.dl.connect(fb);fb.connect(this.dl);this.dl.connect(dg);dg.connect(this.mg);
  // geniş, kiliseyi andıran yankı ve hayalet koro
  {const L=c.sampleRate*4.2|0,ir=c.createBuffer(2,L,c.sampleRate);for(let ch=0;ch<2;ch++){const q=ir.getChannelData(ch);let lp=0;for(let i=0;i<L;i++){const e=Math.pow(1-i/L,2.6);lp+=((Math.random()*2-1)-lp)*(.55-.42*i/L);q[i]=lp*e;}}
   this.rv=c.createConvolver();this.rv.buffer=ir;this.pg=c.createGain();this.pg.gain.value=1.0;this.rv.connect(this.pg);this.pg.connect(this.master);this.rv2=c.createGain();this.rv2.gain.value=.30*MUSIC;this.rv2.connect(this.rv);this.pd=c.createGain();this.pd.gain.value=.5;this.pd.connect(this.pg);}
  this.step=0;this.next=c.currentTime+.1;}
 choir(f,t,d,p){const c=this.c,g=c.createGain(),v=c.createBiquadFilter(),w=c.createBiquadFilter();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(p,t+d*.35);g.gain.setValueAtTime(p,t+d*.6);g.gain.linearRampToValueAtTime(.0001,t+d);v.type='bandpass';v.frequency.value=720;v.Q.value=.9;w.type='lowpass';w.frequency.value=1900;
  for(const k of[-5,4,9]){const o=c.createOscillator();o.type='sawtooth';o.frequency.value=f;o.detune.value=k;const l=c.createOscillator(),lg=c.createGain();l.frequency.value=4.6+Math.random();lg.gain.value=5;l.connect(lg);lg.connect(o.detune);o.connect(v);o.start(t);l.start(t);o.stop(t+d+.05);l.stop(t+d+.05);}
  v.connect(w);w.connect(g);g.connect(this.rv);g.connect(this.pd);}
 env(g,t,a,p,d){g.setValueAtTime(0.0001,t);g.linearRampToValueAtTime(p,t+a);g.exponentialRampToValueAtTime(.0001,t+a+d);}
 tone(f,t,d,p,type='sine',to=null,f2=null,dst=null){const c=this.c,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);this.env(g.gain,t,.004,p,d);o.connect(g);let l=g;if(to){const q=c.createBiquadFilter();q.type='lowpass';q.frequency.value=to;g.connect(q);l=q;}l.connect(dst||this.master);o.start(t);o.stop(t+d+.05);return l;}
 noise(t,d,p,type,f,q=1,dst=null,f2=null){const c=this.c,s=c.createBufferSource();s.buffer=this.nb;const fl=c.createBiquadFilter();fl.type=type;fl.frequency.setValueAtTime(f,t);if(f2)fl.frequency.exponentialRampToValueAtTime(f2,t+d);fl.Q.value=q;const g=c.createGain();this.env(g.gain,t,.002,p,d);s.connect(fl);fl.connect(g);g.connect(dst||this.master);s.start(t,Math.random()*2);s.stop(t+d+.05);}
 // sürekli sesler
 ride(o){if(!this.on)return;const c=this.c,t=c.currentTime,k=clamp(o.v/42),S=(p,v,q=.06)=>p.setTargetAtTime(v,t,q);const m=o.active?1:.25;
  S(this.wind.g,((.02+.30*k*k))*m*(o.air?1.35:1));S(this.wind.f,lerp(260,1150,k)*(o.air?1.2:1));S(this.wind2.g,.10*k*k*k*m*(o.air?1.6:1));
  const gr=o.air?0:1;S(this.roll.g,.34*k*gr*m,.03);S(this.roll.f,lerp(80,240,k));S(this.grit.g,(o.dirt?.10:.035)*k*gr*m,.03);S(this.grit.f,lerp(900,2400,k));S(this.skid.g,o.drift?.22:0,.04);S(this.boostN.g,o.boost?.8:0,.05);S(this.boostN.f,o.boost?900:200,.15);
  this.level=o.level;this.mood=o.mood||0;S(this.mf.frequency,o.muffle?420:(o.air?2400:18000),o.air?.10:.05);S(this.pg.gain,o.muffle?1.5:o.air?1.45:1.0,.18);
  // boşta gobek tıkırtısı
  this.clk=(this.clk||0)+o.v*o.dt*(o.pedal?0:.9);if(this.clk>1&&!o.pedal&&o.active){this.clk=0;this.noise(t,.012,.05*m,'bandpass',4200+Math.random()*700,6);}
  this.seq();}
 seq(){const c=this.c;if(this.next<c.currentTime-.3)this.next=c.currentTime+.02;const sp=60/172/4;while(this.next<c.currentTime+.12){this.play(this.step,this.next);this.next+=sp;this.step++;}}
 // Besteci: günün her saatinin kendi tonu, akorları ve çalgısı var. 8 ölçülük bölümler (A B C ve sakin D) sırayla gelir,
 // ezgi, bas, arpej ve davul her bölümde yeniden yazılır; aynı bölüm iki kez aynı çalmaz.
 compose(n){const R=()=>{let t=(this.sd=(this.sd+0x6D2B79F5)|0);t=Math.imul(t^(t>>>15),1|t);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;},pk=a=>a[Math.floor(R()*a.length)];
  const M=MOODS[this.mood||0];if(this.pm!==this.mood){this.pm=this.mood;this.sn=0;}const f=FORM[this.sn%FORM.length];this.sn++;const pr=M.p[f],S=this.S={f,M,ch:[],mel:[],k:M.k+(f==='C'&&R()<.35?(R()<.5?5:-5):0)};
  for(let b=0;b<8;b++){const q=pr[Math.floor(b*pr.length/8)];S.ch.push(q);}
  // ezgi: iki ölçülük bir fikir, cevabı, tekrarı ve kapanışı
  const rh=()=>pk([[0,6,12],[0,3,6,12],[0,4,6,10],[2,6,8,14],[0,8],[0,6,8,11,14],[4,6,12],[0,2,4,10],[0,10,12],[6,8,12]]),A=[rh(),rh()],B=[rh(),rh()],sc=M.s;let d=Math.floor(R()*4)+3;const up=R()<.5?1:-1,mv=[0,1,2,3,4,5].map(()=>pk([-2,-1,-1,1,1,2,0,3*up]));
  const deg=x=>{const o=Math.floor(x/sc.length);return sc[x-o*sc.length]+12*o;};
  const near=(x,ch)=>{let bx=x,bd=99;for(let y=x-3;y<=x+3;y++){const pc=((deg(y)%12)+12)%12;if(ch.some(c=>((c%12)+12)%12===pc)&&Math.abs(y-x)<bd){bd=Math.abs(y-x);bx=y;}}return bx;};
  for(let b=0;b<8;b++){const part=[0,1,0,1,2,3,0,4][b],r=part===4?[0]:part>=2?B[part-2]:A[part];let m=0;for(const st of r){if(m===0)d=near(clamp(d,1,11),S.ch[b]);else d=clamp(d+mv[(m+b*(part>1?1:0))%6],0,12);const strong=st%8===0;if(strong)d=near(d,S.ch[b]);S.mel.push([b*16+st,deg(d),(r[m+1]??16)-st]);m++;}}
  if(R()<.22)S.mel=S.mel.filter(e=>e[0]<64); // bazen ezgi yarıda susar
  S.mt=new Map(S.mel.map(e=>[e[0],e]));
  S.bass=pk([[1,0,0,1,0,0,1,0,0,1,0,1,0,0,1,0],[1,0,0,0,0,0,1,0,1,0,0,0,0,0,2,0],[1,0,1,0,0,2,0,0,1,0,0,2,0,0,3,0],[1,0,0,0,0,0,0,0,0,0,1,0,2,0,3,0],[1,0,0,2,0,0,1,0,0,0,3,0,2,0,0,0]]);
  S.arp=pk([[0,1,2,3],[3,2,1,0],[0,2,1,3],[0,3,1,2],[0,1,2,3,2,1],[2,0,3,1,2]]);S.ad=pk([1,2,2,3]);S.ao=pk([12,12,24]);
  S.dr=f==='D'?3:pk([0,0,1,2,4]);S.hat=pk([0,1,2]);S.lead=pk(M.i);S.vo=R()<.5;S.pad=pk(['sawtooth','triangle','sawtooth']);}
 // akorun seslerini bir öncekine en yakın yere dizer
 voice(ch,k,c){const u=[...new Set(ch.map(x=>((x+k)%12+12)%12))];return u.map(p=>{let n=p+12*Math.round((c-p)/12);return n;}).sort((a,b)=>a-b);}
 inst(kind,n,t,d,p,D){const f=mt(n);if(kind==='kalimba'){this.tone(f,t,.7,p,'sine',null,null,D).connect(this.dl);this.tone(f*2.98,t,.16,p*.28,'sine',null,null,D);}
  else if(kind==='flute'){const l=this.tone(f,t,Math.max(.25,d*.11),p*.9,'triangle',2400,null,D);l.connect(this.dl);l.connect(this.rv2);this.noise(t,.09,p*.18,'bandpass',f*2,3,D);}
  else if(kind==='harp'){for(const[k,q]of[[1,1],[2,.35],[3,.14]])this.tone(f*k,t,.9/k,p*q,'triangle',3600,null,D).connect(this.rv2);}
  else if(kind==='box'){this.tone(f*2,t,.9,p*.6,'sine',null,null,D).connect(this.dl);this.tone(f*5.4,t,.10,p*.18,'sine',null,null,D);this.tone(f,t,.4,p*.25,'triangle',null,null,D);}
  else if(kind==='reed'){for(const c of[.997,1.004])this.tone(f*c,t,Math.max(.22,d*.10),p*.42,'square',1500,null,D);}
  else{const l=this.tone(f,t,Math.max(.25,d*.12),p*.6,'sawtooth',1900,null,D);l.connect(this.dl);this.tone(f*1.005,t,.3,p*.35,'sawtooth',1500,null,D);}}
 play(i,t){if(!this.music)return;const L=this.level,b=i%16,B=Math.floor(i/16)%8,D=this.mg;if(i%128===0||!this.S)this.compose(i);const S=this.S,ch=S.ch[B],k=S.k,q=B*16+b,D_=S.f==='D',nw=b===0&&(B===0||S.ch[B-1]!==ch);
  let hold=1;while(B+hold<8&&S.ch[B+hold]===ch)hold++;const T=60/172*4*hold;
  if(nw){const v=this.voice(ch.slice(0,4),k,60);v.forEach((n,x)=>this.pad(mt(n),t+x*.012,T*1.12,.046,S.pad,700+L*150,D));
   if(S.vo&&(B===0||B===4)||D_)v.slice(-2).forEach(n=>this.choir(mt(n),t,T*1.25,.030));}
  const m=S.mt.get(q);if(m&&(L>0||D_||S.f!=='A'||B%4<2))this.inst(S.lead,k+12+m[1]+(S.lead==='box'?0:0),t,m[2],(L>=5?.090:.082)*(b%8===0?1.1:.9),D);
  if(L>=5&&m&&S.lead!=='saw')this.inst('saw',k+m[1],t,m[2],.030,D);
  if(L>=1){const h=S.hat;if(h===0?b%2===0:h===1?b%4===2||b%8===7:b%2===0||b%8===3)this.noise(t,b%8===6&&h===1?.09:.03,(b%4===2?.075:.042),'highpass',8200,.7,D);}
  if(L>=2){const K=[[0,10],[0,7,10],[0,6,8,14],[0],[0,4,8,12]][S.dr],N=[[4,12],[4,12],[4,12],[8],[4,12]][S.dr],fill=B===7&&b>=8&&!D_;
   if(K.includes(b)&&!(fill&&b>8)){this.tone(118,t,.22,.50,'sine',null,42,D);this.noise(t,.02,.09,'highpass',2000,.5,D);}
   if(N.includes(b)||fill&&(b%2===0||b===13||b===15)){const g=fill?.6+.05*(b-8):1;this.noise(t,.15,.24*g,'bandpass',S.dr===4?2600:1900,.6,D);this.tone(fill?260-(b-8)*14:205,t,.10,.18*g,'triangle',null,140,D);}
   if(!D_&&(S.dr===2?[3,11]:[7,9,15]).includes(b))this.noise(t,.05,.05,'bandpass',2300,.8,D);}
  if(L>=3){const z=S.bass[b];if(z){let r=((ch[0]+k)%12+12)%12+36;if(r>45)r-=12;const n=z===1?r:z===2?r+7:r+12;const f=mt(n);this.tone(f,t,.24,.22,'sawtooth',240+80*L,null,D);this.tone(f/(r>40?2:1),t,.26,.24,'sine',null,null,D);}}
  if(L>=4&&!D_&&(S.ad===1||b%2===0)&&!(S.ad===3&&b%8===6)){const v=this.voice(ch,k,62),x=S.arp[Math.floor(b/(S.ad===1?1:2)+B*(S.ad===3?3:0))%S.arp.length];this.tone(mt(v[x%v.length]+S.ao),t,.14,.040,L>=6?'square':'triangle',1500+L*280,null,D).connect(this.dl);}
  if(L>=5&&i%128===0)this.noise(t,1.3,.11,'highpass',5000,.5,D);}
 pad(f,t,d,p,type,cut,D){const c=this.c,g=c.createGain(),w=c.createBiquadFilter();w.type='lowpass';w.frequency.setValueAtTime(cut*.7,t);w.frequency.linearRampToValueAtTime(cut*1.25,t+d*.5);w.frequency.linearRampToValueAtTime(cut*.7,t+d);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(p,t+Math.min(.5,d*.25));g.gain.setValueAtTime(p,t+d*.72);g.gain.linearRampToValueAtTime(.0001,t+d);for(const x of[-6,7]){const o=c.createOscillator();o.type=type;o.frequency.value=f;o.detune.value=x;o.connect(w);o.start(t);o.stop(t+d+.05);}w.connect(g);g.connect(D);}
 // tek seferlik
 bell(){if(!this.on)return;const t=this.c.currentTime;this.bellN=t-this.bellT<1.1?Math.min(this.bellN+1,14):0;this.bellT=t;const M=MOODS[this.mood||0],mn=M.s[2]===3,pt=mn?[0,3,5,7,10]:[0,2,4,7,9],f=mt(M.k+(M.k>62?12:24)+pt[this.bellN%5]+12*Math.floor(this.bellN/5));this.tone(f,t,.5,.13);this.tone(f*2.76,t,.25,.05);this.tone(f*5.4,t,.08,.03);}
 whoosh(p=1){if(!this.on)return;const t=this.c.currentTime;this.noise(t,.35,.35*p,'bandpass',700,1.1,null,2600);}
 near(){if(!this.on)return;const t=this.c.currentTime;this.noise(t,.22,.42,'bandpass',500,1.4,null,3200);this.tone(660,t+.02,.10,.10,'triangle',null,1320);}
 hop(){if(!this.on)return;const t=this.c.currentTime;this.tone(170,t,.16,.22,'triangle',null,420);this.noise(t,.08,.15,'bandpass',900,1);}
 perfect(){if(!this.on)return;const t=this.c.currentTime;[0,4,7,12].forEach((n,i)=>this.tone(660*Math.pow(2,n/12),t+i*.045,.28,.12,'triangle'));}
 land(k){if(!this.on)return;const t=this.c.currentTime;this.tone(110,t,.2,.3+.4*k,'sine',null,38);this.noise(t,.16,.25+.35*k,'lowpass',900,.7);}
 crash(){if(!this.on)return;const t=this.c.currentTime;this.tone(90,t,.6,.8,'sine',null,28);this.noise(t,.5,.8,'lowpass',2400,.6,null,200);for(let i=0;i<7;i++){this.noise(t+.1+i*.09*Math.random()*2,.06,.35,'bandpass',600+Math.random()*2600,3);this.tone(900+Math.random()*1600,t+.1+i*.1,.09,.08,'square');}}
 baa(p=1){if(!this.on)return;const c=this.c,t=c.currentTime,o=c.createOscillator(),g=c.createGain(),l=c.createOscillator(),lg=c.createGain(),f1=c.createBiquadFilter(),f2=c.createBiquadFilter(),b=300+Math.random()*190,d=.45+Math.random()*.35;o.type='sawtooth';o.frequency.setValueAtTime(b*1.08,t);o.frequency.linearRampToValueAtTime(b*.86,t+d);l.frequency.value=13+Math.random()*4;lg.gain.value=b*.07;l.connect(lg);lg.connect(o.frequency);const am=c.createGain();am.gain.value=.65;const al=c.createGain();al.gain.value=.4;l.connect(al);al.connect(am.gain);f1.type='bandpass';f1.frequency.value=820;f1.Q.value=2.2;f2.type='bandpass';f2.frequency.value=1750;f2.Q.value=3;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.42*p,t+.05);g.gain.setValueAtTime(.42*p,t+d*.7);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(am);am.connect(f1);am.connect(f2);f1.connect(g);f2.connect(g);g.connect(this.master);o.start(t);l.start(t);o.stop(t+d);l.stop(t+d);}
 boing(){if(!this.on)return;const t=this.c.currentTime;this.tone(160,t,.45,.35,'triangle',null,760);this.tone(80,t,.2,.4,'sine',null,50);}
 hey(){if(!this.on)return;const c=this.c,t=c.currentTime;for(let i=0;i<2;i++){const o=c.createOscillator(),g=c.createGain(),f=c.createBiquadFilter(),q=t+i*.17,b=190+Math.random()*120;o.type='sawtooth';o.frequency.setValueAtTime(b,q);o.frequency.linearRampToValueAtTime(b*(i?1.35:1.12),q+.13);f.type='bandpass';f.frequency.value=i?1500:900;f.Q.value=1.6;this.env(g.gain,q,.02,.26,.15);o.connect(f);f.connect(g);g.connect(this.master);o.start(q);o.stop(q+.25);}}
 // kilise çanları ve yükselen koro
 toll(n=5){if(!this.on)return;const t=this.c.currentTime;for(let i=0;i<n;i++){const q=t+i*.62+(i%3)*.05,f=[196,247,165,220][i%4];for(const[k,p,d]of[[.5,.10,3.4],[1,.16,2.6],[1.19,.08,2.0],[1.5,.05,1.6],[2,.08,1.4],[2.74,.04,.9],[4.1,.02,.5]]){const l=this.tone(f*k,q,d,p);l.connect(this.rv);}this.noise(q,.03,.08,'bandpass',2600,2);}}
 swell(){if(!this.on)return;const t=this.c.currentTime,m=n=>440*Math.pow(2,(n-69)/12);[50,57,62,66,69,74].forEach((n,i)=>this.choir(m(n),t+i*.16,5.2,.11));}
 gate(){if(!this.on)return;const t=this.c.currentTime;[0,3,7,10,15].forEach((n,i)=>this.tone(293*Math.pow(2,n/12),t+i*.06,.5,.11,'sawtooth',2400));this.noise(t,.8,.2,'highpass',4000,.5);}
 heart(){if(!this.on)return;const t=this.c.currentTime;this.tone(62,t,.13,.5,'sine',null,40);this.tone(58,t+.16,.15,.36,'sine',null,36);}
 reveal(){if(!this.on)return;const t=this.c.currentTime;for(let i=0;i<14;i++)this.tone(220*Math.pow(2,i/7),t+i*.06,.12,.05+.005*i,'square',2500);[0,4,7,12,16].forEach(n=>this.tone(523*Math.pow(2,n/12),t+.92,1.3,.10,'triangle'));this.noise(t+.9,1,.25,'highpass',5000,.5);}
 // dev: inilti, adım, nefes
 moan(p=1){if(!this.on)return;const c=this.c,t=c.currentTime,g=c.createGain(),l=c.createBiquadFilter();l.type='lowpass';l.Q.value=2.5;l.frequency.setValueAtTime(90,t);l.frequency.linearRampToValueAtTime(340,t+1.6);l.frequency.linearRampToValueAtTime(80,t+5.4);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.62*p,t+1.1);g.gain.linearRampToValueAtTime(.45*p,t+3);g.gain.exponentialRampToValueAtTime(.0001,t+6);l.connect(g);g.connect(this.out);if(this.dl)g.connect(this.dl);for(const[f,d]of[[46,0],[46.7,7],[69.5,-5],[31,0]]){const o=c.createOscillator();o.type='sawtooth';o.detune.value=d;o.frequency.setValueAtTime(f*.82,t);o.frequency.linearRampToValueAtTime(f*1.22,t+1.7);o.frequency.linearRampToValueAtTime(f*.66,t+5.8);const q=c.createGain();q.gain.value=.30;o.connect(q);q.connect(l);o.start(t);o.stop(t+6.1);}this.noise(t,5,.16*p,'bandpass',210,.8,null,120);}
 stomp(p=1){if(!this.on)return;const t=this.c.currentTime;this.tone(52,t,1.1,.75*p,'sine',null,21);this.noise(t,.9,.42*p,'lowpass',150,.8,null,50);this.noise(t+.12,1.8,.10*p,'lowpass',520,.6,null,120);}
 breath(p=1){if(!this.on)return;const t=this.c.currentTime;this.noise(t,3.6,.17*p,'bandpass',190,.7,null,430);this.noise(t+5.2,4.6,.21*p,'bandpass',360,.7,null,110);}
 click(){if(!this.on)return;this.tone(520,this.c.currentTime,.06,.10,'triangle');}
}
const mt=n=>440*Math.pow(2,(n-69)/12),MUSIC=.70;
const FORM=['A','B','A','C','D','B','C','A','D','C'];
const MA=[0,2,4,5,7,9,11],LY=[0,2,4,6,7,9,11],MI=[0,2,3,5,7,8,10],DO=[0,2,3,5,7,9,10];
// akorlar: tona göre yarım ses, ilk ses bas
const MOODS=[
 {k:62,s:MA,i:['kalimba','harp','flute'],p:{A:[[0,4,7,14],[7,11,14,17],[9,12,16,19],[5,9,12,16]],B:[[2,5,9,12],[5,9,12,16],[4,7,12,14],[7,12,14,17]],C:[[9,12,16,19],[4,7,11,14],[5,9,12,14],[0,4,7,11],[2,5,9,12],[9,12,16],[10,14,17,21],[7,11,14]],D:[[5,9,12,16],[0,4,7,14]]}},
 {k:65,s:LY,i:['harp','flute','reed'],p:{A:[[0,4,7,11],[2,6,9,12],[9,12,16,19],[7,11,14,18]],B:[[4,7,11,14],[9,12,16,19],[2,6,9,14],[0,4,7,11]],C:[[9,12,16,21],[7,11,14],[0,4,7,11],[2,6,9],[4,7,11],[9,12,16],[2,6,9,12],[7,11,14]],D:[[0,7,11,18],[2,9,12,18]]}},
 {k:57,s:MI,i:['flute','saw','box'],p:{A:[[0,3,7,14],[8,12,15,19],[3,7,10,14],[10,14,17]],B:[[5,8,12,15],[0,3,7,10],[8,12,15,19],[7,11,14,17]],C:[[8,12,15,19],[10,14,17,21],[0,3,7,14],[3,7,10],[5,8,12,19],[8,12,15],[7,10,14,17],[7,11,14]],D:[[8,12,15,19],[5,8,12,15]]}},
 {k:60,s:DO,i:['box','kalimba','saw'],p:{A:[[0,3,7,10],[5,9,12,15],[0,3,7,14],[10,14,17,21]],B:[[3,7,10,14],[10,14,17],[5,9,12,15],[0,3,7,10]],C:[[2,5,9,12],[3,7,10,14],[5,9,12,15],[7,10,14,17],[3,7,10],[2,5,9],[10,14,17,21],[0,3,7,14]],D:[[0,7,10,15],[3,10,14,17]]}},
 {k:64,s:MA,i:['flute','harp','box'],p:{A:[[5,9,12,16],[7,11,14],[4,7,11,14],[9,12,16,19]],B:[[0,4,7,14],[4,7,11],[5,9,12,16],[5,8,12,14]],C:[[2,5,9,12],[7,11,14,17],[0,4,7,11],[9,12,16],[5,9,12,16],[4,7,12],[2,5,9,12],[7,12,14]],D:[[5,9,12,16],[5,8,12,16],[0,7,12,16],[0,4,7,14]]}},
 {k:67,s:MA,i:['reed','kalimba','flute'],p:{A:[[0,4,7],[5,9,12],[7,11,14,17],[0,4,7,14]],B:[[9,12,16],[2,6,9,12],[7,11,14],[4,8,11,14]],C:[[5,9,12,16],[0,4,7],[2,5,9,12],[7,11,14],[4,7,11],[9,12,16],[2,6,9,12],[7,11,14,17]],D:[[0,4,7,11],[5,9,12,19]]}}];
