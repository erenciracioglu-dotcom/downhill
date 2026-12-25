import {clamp,lerp} from './util.js';
// Tüm sesler ve müzik kodla üretilir. Müzik katmanları kombo çarpanına göre açılır.
export class Audio{
 constructor(){this.on=false;this.music=true;this.level=0;this.bellN=0;this.bellT=0;}
 start(){if(this.on){this.c.resume();return;}const c=this.c=new(window.AudioContext||window.webkitAudioContext)();this.on=true;this.out=c.createDynamicsCompressor();this.out.threshold.value=-14;this.out.ratio.value=5;this.master=c.createGain();this.master.gain.value=.85;this.master.connect(this.out);this.out.connect(c.destination);
  const n=this.nb=c.createBuffer(1,c.sampleRate*3,c.sampleRate),d=n.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){d[i]=Math.random()*2-1;}
  const loop=(type,f,q)=>{const s=c.createBufferSource();s.buffer=n;s.loop=true;s.playbackRate.value=.8+Math.random()*.4;const fl=c.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=c.createGain();g.gain.value=0;s.connect(fl);fl.connect(g);g.connect(this.master);s.start();return{f:fl.frequency,g:g.gain};};
  this.wind=loop('bandpass',500,.5);this.wind2=loop('highpass',2600,.3);this.roll=loop('bandpass',170,.9);this.grit=loop('bandpass',1500,1.2);this.skid=loop('bandpass',950,2.2);this.boostN=loop('lowpass',320,1);
  this.mg=c.createGain();this.mg.gain.value=1.0;this.mf=c.createBiquadFilter();this.mf.type='lowpass';this.mf.frequency.value=18000;this.mg.connect(this.mf);this.mf.connect(this.master);
  this.dl=c.createDelay(1);this.dl.delayTime.value=60/172*.75;const fb=c.createGain();fb.gain.value=.36;const dg=c.createGain();dg.gain.value=.32;this.dl.connect(fb);fb.connect(this.dl);this.dl.connect(dg);dg.connect(this.mg);
  // geniş, kiliseyi andıran yankı ve hayalet koro
  {const L=c.sampleRate*4.2|0,ir=c.createBuffer(2,L,c.sampleRate);for(let ch=0;ch<2;ch++){const q=ir.getChannelData(ch);let lp=0;for(let i=0;i<L;i++){const e=Math.pow(1-i/L,2.6);lp+=((Math.random()*2-1)-lp)*(.55-.42*i/L);q[i]=lp*e;}}
   this.rv=c.createConvolver();this.rv.buffer=ir;this.pg=c.createGain();this.pg.gain.value=1.0;this.rv.connect(this.pg);this.pg.connect(this.master);this.pd=c.createGain();this.pd.gain.value=.5;this.pd.connect(this.pg);}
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
  this.level=o.level;S(this.mf.frequency,o.muffle?420:(o.air?1500:18000),o.air?.10:.05);S(this.pg.gain,o.muffle?1.5:o.air?1.9:1.0,.18);
  // boşta gobek tıkırtısı
  this.clk=(this.clk||0)+o.v*o.dt*(o.pedal?0:.9);if(this.clk>1&&!o.pedal&&o.active){this.clk=0;this.noise(t,.012,.05*m,'bandpass',4200+Math.random()*700,6);}
  this.seq();}
 seq(){const c=this.c;if(this.next<c.currentTime-.3)this.next=c.currentTime+.02;const sp=60/172/4;while(this.next<c.currentTime+.12){this.play(this.step,this.next);this.next+=sp;this.step=(this.step+1)%256;}}
 play(i,t){if(!this.music)return;const L=this.level,b=i%16,bar=Math.floor(i/16),D=this.mg;const root=[38,38,34,36,38,38,41,36][bar%8],mt=n=>440*Math.pow(2,(n-69)/12);
  if(i%32===0){const T=60/172*8.6;for(const n of[0,7,12,14+((bar>>1)%2)*2])this.choir(mt(root+12+n),t,T,.12);if(i%64===0)this.choir(mt(root+36+[7,10,12,14][(bar>>2)%4]),t+T*.3,T*1.2,.07);}
  if(L>=0&&i%32===0){for(const n of[12,19,22,26])this.tone(mt(root+n),t,sp4(4.2),.035,'sawtooth',620+L*160,null,D);}
  if(L>=1){if(b%2===0)this.noise(t,.03,b%4===2?.10:.055,'highpass',8200,.7,D);}
  if(L>=2){if(b===0||b===10||(bar%4===3&&b===6)){this.tone(120,t,.22,.62,'sine',null,42,D);this.noise(t,.02,.12,'highpass',2000,.5,D);}if(b===4||b===12){this.noise(t,.16,.32,'bandpass',1900,.6,D);this.tone(210,t,.10,.24,'triangle',null,140,D);}if(b===7||b===9||b===15)this.noise(t,.05,.07,'bandpass',2200,.8,D);}
  if(L>=3){const pat=[1,0,0,1,0,0,1,0,0,1,0,1,0,0,1,0];if(pat[b]){const f=mt(root+(b===11?12:0));const l=this.tone(f,t,.24,.30,'sawtooth',260+90*L+(b%4)*70,null,D);this.tone(f/2,t,.24,.28,'sine',null,null,D);}}
  if(L>=4){const sc=[0,3,7,10,12,15,19,22];const k=[0,2,4,7,5,4,2,1,3,5,7,6,4,2,5,3][(i*(bar%2?3:1))%16];if(b%2===0||L>=6){const l=this.tone(mt(root+24+sc[k%8]),t,.13,.075,'square',1500+L*320,null,D);l.connect(this.dl);}}
  if(L>=5&&b%8===0){const m=[24,26,29,31,34,31,29,26][Math.floor(i/8)%8];const l=this.tone(mt(38+m+12),t,.5,.07,'sawtooth',3200,null,D);l.connect(this.dl);}
  if(L>=5&&i%64===0)this.noise(t,1.2,.16,'highpass',5000,.5,D);}
 // tek seferlik
 bell(){if(!this.on)return;const t=this.c.currentTime;this.bellN=t-this.bellT<1.1?Math.min(this.bellN+1,14):0;this.bellT=t;const sc=[0,2,4,7,9,12,14,16,19,21,24,26,28,31,33],f=880*Math.pow(2,sc[this.bellN]/12);this.tone(f,t,.5,.13);this.tone(f*2.76,t,.25,.05);this.tone(f*5.4,t,.08,.03);}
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
 click(){if(!this.on)return;this.tone(520,this.c.currentTime,.06,.10,'triangle');}
}
function sp4(beats){return 60/172*beats;}
