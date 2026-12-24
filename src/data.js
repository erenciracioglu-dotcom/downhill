export const PERKS=[
 {k:'spring',i:'🦘',n:'KANGURU YAYI',d:'Zıplama +%30',c:'#2f6b3a',max:4},
 {k:'glide',i:'🦅',n:'KARTAL PELERİN',d:'Havada daha uzun kal',c:'#23618f',max:4},
 {k:'adre',i:'☕',n:'DUBLE ESPRESSO',d:'Adrenalin +%40',c:'#6b3f22',max:4},
 {k:'grip',i:'🐐',n:'KEÇİ LASTİĞİ',d:'Dönüş +%18, çim yavaşlatmaz',c:'#5b6b2a',max:3},
 {k:'magnet',i:'🧲',n:'ÇAN MIKNATISI',d:'Çanlar sana uçar',c:'#8a2a3c',max:3},
 {k:'helmet',i:'⛑️',n:'YEDEK KASK',d:'+1 düşme hakkı',c:'#a3421f'},
 {k:'ram',i:'🐏',n:'KOÇ BAŞI',d:'Koyunları uçur, puan al',c:'#4b3a78',max:2},
 {k:'gas',i:'🚀',n:'ROKET GAZ',d:'Atak gücü +%25',c:'#93401a',max:3},
 {k:'combo',i:'🫁',n:'UZUN NEFES',d:'Kombo +%35 uzun sürer',c:'#1f6f74',max:3},
 {k:'double',i:'🔔',n:'ÇİFT ÇAN',d:'Her çan +1',c:'#8f6a14',max:3},
 {k:'eye',i:'👁️',n:'KARTAL GÖZÜ',d:'Kıl payında zaman yavaşlar',c:'#3d4b57',max:1}];
PERKS.my={k:'my',i:'❓',n:'GİZEMLİ KAPI',d:'cesaretin varsa',c:'#22252c'};
export const SHOP=[
 {c:30,i:'🧤',n:'Yün Eldiven',d:'Kombo süresi kalıcı olarak +%20. Büyükannenin eseri.'},
 {c:70,i:'⛓️',n:'Yağlı Zincir',d:'Rüzgâr direnci -%7. Artık gıcırdamıyor.'},
 {c:120,i:'🪖',n:'Çift Kask',d:'Her inişe +1 kaskla başla. Biri düşerse öbürü var.'},
 {c:190,i:'📯',n:'Çoban Düdüğü',d:'Koyunlar yolundan kaçışır, çarpsan bile kombon bozulmaz.'},
 {c:280,i:'🏅',n:'Altın Zil',d:'Topladığın çanlar %25 bereketlenir.'},
 {c:390,i:'🐐',n:'Keçi Süspansiyonu',d:'Sert inişleri yutar. Süspansiyon meeliyor, normaldir.'},
 {c:520,i:'🧨',n:'Roket Sele',d:'Atak gücü kalıcı artar. Oturmak önerilmez.'},
 {c:680,i:'🦸',n:'Süper Pelerin',d:'Havada kalma süresi uzar. Kadraja girmiyor ama orada.'},
 {c:860,i:'🎉',n:'Konfeti Egzozu',d:'Atak yaparken konfeti saçarsın. Hiçbir işe yaramaz. Şahane.'}];
export const MISSIONS=[
 {k:'near',n:5,t:'Tek inişte 5 yakın geçiş',r:15},{k:'dist',n:800,t:'800 metreye ulaş',r:15},{k:'flip',n:1,t:'Bir takla ya da 360 at',r:20},
 {k:'rival',n:1,t:'Öndeki bisikletçiyi geç',r:20},{k:'drift',n:4,t:'4 drift yap',r:20},{k:'bell',n:40,t:'Tek inişte 40 çan topla',r:20},
 {k:'gate',n:2,t:'2 kapıdan geç',r:25},{k:'speed',n:120,t:'120 km/s hızı gör',r:25},{k:'sheep',n:3,t:'3 koyunun üstünden atla',r:30},
 {k:'mult',n:5,t:'×5 çarpana çık',r:30},{k:'perf',n:3,t:'3 kusursuz iniş',r:30},{k:'dist',n:1800,t:'1800 metreye ulaş',r:35},
 {k:'flip',n:5,t:'Tek inişte 5 takla/360',r:40},{k:'air',n:1.6,t:'1,6 saniye havada kal',r:35},{k:'rival',n:3,t:'Tek inişte 3 bisikletçi geç',r:45},
 {k:'speed',n:160,t:'160 km/s hızı gör',r:50},{k:'ram',n:6,t:'Koç Başı ile 6 koyun uçur',r:45},{k:'mult',n:8,t:'×8 çarpana çık',r:55},{k:'dist',n:3500,t:'3500 metreye ulaş',r:70},{k:'mult',n:10,t:'×10 çarpana çık',r:90}];
export const TAUNTS=['Hey! O benim çizgimdi!','Frenlerin var mı senin?!','Şansın yaver gitti!','Koyunlara selam söyle!','Annen biliyor mu bunu?','Dur, ayakkabım çözüldü!','Aşağıda görüşürüz!','Deli misin sen?!'];
const D=[-.60,.78,-.10];
export const THEMES=[
 {n:'ÖĞLE GÜNEŞİ',sun:'#fff0d8',sunI:3.3,zen:'#1f5fb0',hor:'#7aa5cc',hn:'#42597a',hf:'#5b83ab',au:'#86a4cc',auI:1.12,ad:'#6a6f66',adI:.42,cl:'#ffffff',clI:1.25,night:0,dir:D,exp:.64},
 {n:'ALTIN SAAT',sun:'#ffb766',sunI:3.4,zen:'#3a68a8',hor:'#f1c08d',hn:'#7d6a72',hf:'#dba985',au:'#8f9cc0',auI:.62,ad:'#6d5a50',adI:.42,cl:'#ffd9b0',clI:1.6,night:.12,dir:[-.72,.50,.30],exp:.68},
 {n:'ALACAKARANLIK',sun:'#ffab84',sunI:1.5,zen:'#22356f',hor:'#d98d8e',hn:'#4a4a74',hf:'#9a6f86',au:'#8289c4',auI:.85,ad:'#4e3f5c',adI:.5,cl:'#ff9f98',clI:1.0,night:.65,dir:[-.76,.42,.25],exp:.95},
 {n:'GECE ŞEHRİ',sun:'#9fbcff',sunI:.95,zen:'#050b22',hor:'#1d3560',hn:'#14223f',hf:'#24406e',au:'#4b67a8',auI:.42,ad:'#5a4636',adI:.42,cl:'#6d83b5',clI:.5,night:1,dir:[-.45,.80,.25],exp:1.35},
 {n:'ŞAFAK',sun:'#ffc9a6',sunI:2.3,zen:'#3d6fb4',hor:'#ffd3c0',hn:'#6d7ca3',hf:'#c3a9bd',au:'#93a8d6',auI:.7,ad:'#6a6470',adI:.45,cl:'#ffe6dc',clI:1.4,night:.25,dir:[-.65,.58,-.30],exp:.72}];
