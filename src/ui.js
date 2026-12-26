import {SHOP,MISSIONS,THEMES} from './data.js';
import {t as tt,L,nf,d1,I} from './i18n.js';
import {DEV} from './util.js';
const $=id=>document.getElementById(id);
export class UI{
 constructor(){this.pops=[];this.c={};this.on={};const h=(id,f)=>$(id).addEventListener('click',e=>{e.stopPropagation();f();e.currentTarget.blur();});
  h('bStart',()=>this.on.start());h('bAgain',()=>this.on.again());h('bBuy',()=>this.on.buy());h('bNew',()=>this.on.newm());h('bNew2',()=>this.on.newm());h('bResume',()=>this.on.resume());h('bMusic',()=>this.on.music());h('bLang',()=>this.on.lang());h('bLang2',()=>this.on.lang());h('bChg',()=>this.on.chg());h('mBike',()=>this.on.mode('bike'));h('mWing',()=>this.on.mode('hybrid'));h('bMenu',()=>this.on.menu());h('bMenu2',()=>this.on.menu());}
 // dokunmatikte aynı yardım iki başparmağa bölünür
 thelp(v,fl){const e=$('thelp');clearTimeout(this.tt);e.hidden=!v;if(v){$('thl').textContent=tt(fl?'Sol başparmak: yatarak dön. İt: dal. Çek: yüksel':'Sol başparmak: dön. Virajda aşağı çek: drift');$('thr').textContent=tt(fl?'VARİL: yana dön. TOPLA: hızlan':document.body.classList.contains('charge')?'ZIPLA: basılı tut, bırakınca zıpla. Havada bir daha: takla':'ZIPLA: basılı tut, daha yüksek. Havada bir daha: takla');this.tt=setTimeout(()=>e.hidden=true,fl?7000:9000);}}
 tbtn(fl){$('tjump').textContent=tt(fl?'VARİL':'ZIPLA');$('tboost').textContent=tt(fl?'TOPLA':'ATAK');}
 fly(v,off){if(DEV.touch){this.tbtn(!off);this.thelp(v,true);return;}const e=$('fhelp');clearTimeout(this.ft);e.hidden=!v;if(v){$('help').hidden=true;this.ft=setTimeout(()=>e.hidden=true,9000);}}
 load(p,t){$('load').hidden=p>=1;$('lbar').style.transform=`scaleX(${p})`;$('lt').textContent=tt(t);}
 fail(e){$('load').hidden=false;$('lt').textContent=L('Açılamadı: ','Could not start: ')+(e&&e.message||e);}
 hideAll(){for(const k of['menu','over','pause'])$(k).hidden=true;$('pops').innerHTML='';}
 hud(v){$('hud').hidden=!v;}
 menu(s){this.hideAll();$('menu').hidden=false;document.body.classList.toggle('charge',!!s.charge);$('bChg').setAttribute('aria-pressed',!!s.charge);$('mBike').classList.toggle('on',s.mode!=='hybrid');$('mWing').classList.toggle('on',s.mode==='hybrid');$('mBest').textContent=s.best?L(`En iyi ${nf(s.best)} puan, ${nf(s.bestS)} m`,`Best ${nf(s.best)} points, ${nf(s.bestS)} m`)+(s.bottom?L(`. Dibi ${nf(s.bottom)} kez gördün`,`. Reached the bottom ${s.bottom>1?nf(s.bottom)+' times':'once'}`):''):tt('İlk inişin. Dağ seni bekliyor.');this.miss($('mMiss'),s,[]);}
 miss(el,s,done){el.innerHTML='';for(const id of s.miss){const m=MISSIONS[id];const li=document.createElement('li');li.innerHTML=`<span></span><b>${m.r} ${tt('çan')}</b>`;li.firstChild.textContent=tt(m.t);if(done.includes(id))li.className='ok';el.append(li);}}
 set(id,v){if(this.c[id]!==v){this.c[id]=v;$(id).textContent=v;}}
 tick(o){{const c=$('chg');c.classList.toggle('on',o.charge>.04);c.classList.toggle('full',o.charge>=1);$('chi').style.transform=`scaleX(${o.charge})`;}this.set('spd',String(Math.round(o.v)));this.set('score',nf(o.score));this.set('dist',nf(o.s)+' m');this.set('mult','×'+o.mult);const m=$('combo');m.classList.toggle('on',o.comboT>0);$('ctime').style.transform=`scaleX(${o.comboT})`;m.style.setProperty('--h',Math.min(1,(o.mult-1)/7));
  $('adr').style.transform=`scaleX(${o.adr/100})`;$('adrw').classList.toggle('hot',o.boost>.4);$('adrw').classList.toggle('full',o.adr>=99);
  $('spdw').style.setProperty('--k',Math.min(1,o.v/170));
  let h='';if(o.fl){const f=o.fl;h=f.ch?'PARAŞÜT':f.lo>28?(DEV.touch?'ÇOK ALÇAKSIN: çubuğu çek':'ÇOK ALÇAKSIN: S ile yüksel'):o.hot?'ADRENALİN TAVANDA':f.near<8?'ALÇAK UÇUŞ':f.to<420?L('KARŞI SIRTA ','NEXT RIDGE IN ')+Math.max(0,Math.round(f.to))+' m':o.lead>4&&o.lead<130?tt(o.riv)+' '+Math.round(o.lead)+L(' m önde',' m ahead'):'';}else if(o.lf>0)h=L('UÇURUM ','CLIFF IN ')+Math.round(o.lf)+L(' m, HIZLAN',' m, GO FASTER');else if(o.wv>0)h=L('NEFES DALGASI: ZIPLA','BREATH WAVE: JUMP');else if(o.drift>0)h=o.drift>1.9?'BIRAK! EFSANE':o.drift>1.1?'DRİFT ++':o.drift>.55?'DRİFT +':'DRİFT';else if(o.air>0&&o.pred>.85&&!o.flipped&&o.air<.6)h=DEV.touch?'TAKLA FIRSATI: ZIPLA':'TAKLA FIRSATI: W ya da S';else if(o.air>.45)h=d1(o.air)+L(' sn havada',' s airborne');else if(o.hot)h='ADRENALİN TAVANDA';else if(o.draft>0)h='RÜZGÂR ALTI';else if(o.gate>0&&o.gate<170)h=L('KAPIYA ','GATE IN ')+Math.round(o.gate)+' m';else if(o.lead>4&&o.lead<130)h=tt(o.riv)+' '+Math.round(o.lead)+L(' m önde',' m ahead');else if(o.best>60&&o.best-o.s>0&&o.best-o.s<260)h=Math.round(o.best-o.s)+L(' m sonra rekorun',' m to your best');this.set('hint',tt(h));
  this.set('fps',o.fps);}
 bell(n){this.set('bells',String(n));const e=$('bellw');e.classList.remove('hit');void e.offsetWidth;e.classList.add('hit');}
 helm(n){$('helm').innerHTML='';for(let i=0;i<Math.max(n,0);i++){const s=document.createElement('i');$('helm').append(s);}$('helm').title=n+L(' kask',' helmets');$('hlast').hidden=n>0;}
 pop(t,p,k){const d=document.createElement('div');d.className='pop k'+k;const a=document.createElement('span');a.textContent=tt(t);d.append(a);if(p){const b=document.createElement('b');b.textContent='+'+nf(p);d.append(b);}const w=$('pops');w.prepend(d);while(w.children.length>3)w.lastChild.remove();setTimeout(()=>d.remove(),k>=2?1700:1250);}
 air(t){this.pop(t,0,1);}
 multUp(m){const e=$('mult');e.classList.remove('go');void e.offsetWidth;e.classList.add('go');}
 lost(){const e=$('combo');e.classList.remove('lost');void e.offsetWidth;e.classList.add('lost');}
 pulse(){const e=$('adrw');e.classList.remove('kick');void e.offsetWidth;e.classList.add('kick');}
 toast(a,b,c){const d=document.createElement('div');d.className='toast';for(const[t,x]of[['b',a],['span',b],['em',c]])if(x){const q=document.createElement(t);q.textContent=tt(x);d.append(q);}$('toasts').append(d);setTimeout(()=>d.remove(),3000);}
 say(n,t){const d=$('say');d.innerHTML='';const b=document.createElement('b');b.textContent=tt(n);d.append(b,' '+tt(t));d.classList.remove('go');void d.offsetWidth;d.classList.add('go');}
 perk(i,n,d,c){const e=$('perk');e.innerHTML='';for(const[t,x]of[['i',i],['b',n],['span',d]]){const q=document.createElement(t);q.textContent=tt(x);e.append(q);}e.style.background=c;e.classList.remove('go');void e.offsetWidth;e.classList.add('go');}
 perks(p){const w=$('perks');w.innerHTML='';import_perks.forEach(k=>{const n=p[k.k];if(n&&k.k!=='helmet'){const s=document.createElement('span');s.textContent=k.i+(n>1?n:'');s.title=tt(k.n);w.append(s);}});}
 help(v){if(DEV.touch){this.tbtn(false);this.thelp(v,false);return;}const e=$('help');e.hidden=!v;clearTimeout(this.ht);this.ht=setTimeout(()=>e.hidden=true,11000);}
 pause(v){$('pause').hidden=!v;}
 over(o,s){this.hideAll();$('over').hidden=false;$('help').hidden=true;$('oWhy').textContent=tt(o.why);$('oScore').textContent=nf(o.score);$('oRec').hidden=!o.nb;const st=o.stat;
  $('oStat').innerHTML='';for(const[a,b]of[['Mesafe',nf(o.s)+' m'+(o.ns?L(' (rekor)',' (record)'):'')],['En yüksek hız',nf(st.maxV*3.6)+' '+tt('km/s')],['En uzun uçuş',d1(st.air)+L(' sn',' s')],['Yakın geçiş',st.near],['Takla ve 360',st.flip],['Toplanan çan',o.bells]]){const r=document.createElement('div');const x=document.createElement('span'),y=document.createElement('b');x.textContent=tt(a);y.textContent=b;r.append(x,y);$('oStat').append(r);}
  this.lo=o;this.miss($('oMiss'),s,[]);const d=s.bestS-o.s;$('oNear').textContent=o.s>9700?tt('Dibe vardın. Şehir hâlâ devam ediyor.'):o.ns?tt('Bu dağda kimse bu kadar inmedi.'):d<250?L(`Rekoruna yalnız ${nf(d)} m kalmıştı.`,`Only ${nf(d)} m short of your record.`):L(`Rekorun ${nf(s.bestS)} m.`,`Your record is ${nf(s.bestS)} m.`);this.shop(s);}
 shop(s){this.revealing=false;const it=SHOP[s.shop],w=$('crate');$('wBells').textContent=nf(s.bells);$('own').textContent=SHOP.slice(0,s.shop).map(x=>x.i).join(' ');
  $('crBox').hidden=false;$('crOpen').hidden=true;w.classList.remove('open','shake');
  if(!it){$('crT').textContent=tt('Atölye boşaldı. Artık efsanesin.');$('crBar').style.transform='scaleX(1)';$('bBuy').hidden=true;return;}
  const k=Math.min(1,s.bells/it.c);$('crBar').style.transform=`scaleX(${k})`;$('crT').textContent=k>=1?tt('Sandık hazır. İçinde ne var?'):L(`Gizemli sandığa ${nf(it.c-s.bells)} çan kaldı`,`${nf(it.c-s.bells)} bells until the mystery crate`);$('bBuy').hidden=k<1;w.classList.toggle('ready',k>=1);}
 reveal(it,done,left=0){this.revealing=true;const w=$('crate');$('bBuy').hidden=true;$('wBells').textContent=nf(left);w.classList.remove('ready');w.classList.add('shake');$('crT').textContent='...';
  setTimeout(()=>{w.classList.remove('shake');w.classList.add('open');$('crBox').hidden=true;$('crOpen').hidden=false;$('crI').textContent=it.i;$('crN').textContent=tt(it.n);$('crD').textContent=tt(it.d);$('crT').textContent=tt('Bisikletine takıldı');this.revealing=false;setTimeout(()=>{if(!$('over').hidden&&!this.revealing)done();},5200);},950);}
}
import {PERKS as import_perks} from './data.js';
