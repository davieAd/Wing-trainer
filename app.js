const $=s=>document.querySelector(s),cl=(v,a,b)=>Math.min(b,Math.max(a,v)),d2g=d=>Math.pow(10,d/20);
const f2db=f=>f<=.01?-Infinity:f>=.75?(f-.75)/.25*10:-60*Math.pow((.75-f)/.75,.55);
const fdb=d=>d===-Infinity?"-∞":(d>0?"+":"")+d.toFixed(1)+" dB",hz=x=>x>=1000?(x/1000).toFixed(x<10000?2:1)+" kHz":Math.round(x)+" Hz",dB=x=>(x>0?"+":"")+x.toFixed(1)+" dB",pct=v=>Math.round(v*100)+"%";
const SEC=[["Розбір","#4cd0a0",[["Voc ♪",100,"voc"],["Bass ♪",40,"bas"],["Kick ♪",30,"kick"],["Snr/Tom ♪",90,"snr"],["Hats ♪",300,"hat"],["Gtr/Keys ♪",80,"oth"]]],["Барабани","#ff6b6b",[["Kick In",40],["Kick Out",40],["Snare Top",90],["Snare Btm",90],["Hi-Hat",250],["Hi-Tom",80],["Floor Tom",60],["OH L",150],["OH R",150]]],
["Бас","#7be35a",[["Bass",40]]],["Гітари","#4cd0a0",[["A-Git",90],["E-Git",90]]],["Клавіші","#ffb347",[["Piano",60],["Pads",60]]],["Вокал","#c084fc",[["Lead",100],["Voc 2",100]]],["Музика","#6aa8ff",[["Music",20],["Backtrack",20]]]];
const mkeq=()=>[["lowshelf",80],["peaking",200],["peaking",600],["peaking",2000],["peaking",6000],["highshelf",10000]].map(([t,f])=>({t,f,g:0,q:t=="peaking"?1:.7}));
const CH=[];SEC.forEach(([s,col,l])=>l.forEach(([n,lc,stem])=>CH.push({kind:"ch",n,stem,sec:s,col,f:.75,mute:0,solo:0,pan:0,trim:0,lc,lcOn:1,hc:20000,hcOn:0,eqOn:1,eq:mkeq(),cOn:0,th:-18,r:3,at:10,rl:150,mk:0,kn:6,
 sn:[0,1,2,3].map(()=>({f:0,pre:1})),fx:[0,1,2,3].map(()=>({f:0})),l:-60})));
const DCA=[["Drums",["Барабани"],"#ff6b6b"],["Vocals",["Вокал"],"#c084fc"],["Instr",["Бас","Гітари","Клавіші"],"#7be35a"],["Tracks",["Музика"],"#6aa8ff"],["Song",["Розбір"],"#4cd0a0"]].map(([n,secs,col])=>({kind:"dca",n,secs,col,f:.75,mute:0}));
const FT={"Reverb":{h:"Простір. Забагато — вокал «тоне». Predelay відділяє слово від хвоста.",k:[["Decay",.3,6,.1,v=>v.toFixed(1)+" s",0,2],["Predelay",0,120,1,v=>v+" ms",0,20],["Tone",1000,12000,50,hz,1,6000]]},
"Delay":{h:"Повторення звуку. Чверть ноти в мс = 60000 / BPM. Feedback = кількість повторів.",k:[["Time",60,1200,1,v=>v+" ms",0,375],["Feedback",0,.9,.01,pct,0,.35],["Tone",1000,12000,50,hz,1,5000]]},
"Chorus":{h:"Розширює й «потовщує» звук. Добре для гітар і клавіш.",k:[["Rate",.1,5,.1,v=>v.toFixed(1)+" Hz",0,.8],["Depth",1,15,.5,v=>v+" ms",0,6],["Mix",0,1,.01,pct,0,.5]]},
"Drive":{h:"Додає гармоніки й агресію. Для баса та барабанів у малій дозі.",k:[["Drive",0,1,.01,pct,0,.4],["Tone",800,12000,50,hz,1,5000],["Mix",0,1,.01,pct,0,.6]]}};
const FXS=["Reverb","Delay","Chorus","Drive"].map((t,i)=>({kind:"fx",n:"FX"+(i+1),col:["#6aa8ff","#ffd23f","#4cd0a0","#ff6b6b"][i],t,p:FT[t].k.map(x=>x[6]),f:.6,mute:0,l:-60}));
const BUS=[1,2,3,4].map(i=>({kind:"bus",n:"MON "+i,col:"#ffb347",f:.75,mute:0,listen:0,l:-60}));
const MAIN={kind:"main",n:"MAIN",col:"#fff",f:.75,mute:0,l:[-60,-60]},SUB={kind:"sub",n:"SUB",col:"#ccc",f:.5,mute:0,l:-60};
const ALL=[...CH,...DCA,...FXS,...BUS,MAIN,SUB];
let X,M,S,SG,sel=CH[0],filt="Усі",page="song",ctab="eq",eqm="easy",bnd=3,fxi=0,kb=[],src=[],t0=0,off=0,playing=false,loop=false,live=null,taps=[],tr={f:0,sc:0,n:0,bk:null};
const PB=new Float32Array(1024);
function mkIR(sec){const n=Math.max(2000,X.sampleRate*sec|0),b=X.createBuffer(2,n,X.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3)}return b}
function rb(s){clearTimeout(s.tm);s.tm=setTimeout(()=>bf(s),70)}
function bf(s){if(!X)return;(s.nodes||[]).forEach(n=>{try{n.disconnect()}catch(e){}try{n.stop&&n.stop()}catch(e){}});s.in.disconnect();const[p,q,r]=s.p,N=[];let last;const lpf=f=>{const l=X.createBiquadFilter();l.type="lowpass";l.frequency.value=f;return l};
 if(s.t=="Reverb"){const pd=X.createDelay(.5);pd.delayTime.value=q/1000;const cv=X.createConvolver();cv.buffer=mkIR(p);const lp=lpf(r);s.in.connect(pd);pd.connect(cv);cv.connect(lp);last=lp;N.push(pd,cv,lp)}
 else if(s.t=="Delay"){const d=X.createDelay(2);d.delayTime.value=p/1000;const lp=lpf(r),fb=X.createGain();fb.gain.value=q;s.in.connect(d);d.connect(lp);lp.connect(fb);fb.connect(d);last=lp;N.push(d,lp,fb)}
 else if(s.t=="Chorus"){const d=X.createDelay(.1);d.delayTime.value=.02;const o=X.createOscillator();o.frequency.value=p;const dp=X.createGain();dp.gain.value=q/1000;o.connect(dp);dp.connect(d.delayTime);o.start();const w=X.createGain();w.gain.value=r;s.in.connect(d);d.connect(w);last=w;N.push(d,o,dp,w)}
 else{const ws=X.createWaveShaper(),k=1+p*40,cv=new Float32Array(1024);for(let i=0;i<1024;i++){const x=i/512-1;cv[i]=Math.tanh(k*x)/Math.tanh(k)}ws.curve=cv;const lp=lpf(q),w=X.createGain();w.gain.value=r;s.in.connect(ws);ws.connect(lp);lp.connect(w);last=w;N.push(ws,lp,w)}
 last.connect(s.out);s.nodes=N}
function init(){if(X)return;X=new AudioContext();S=X.createGain();M=X.createGain();S.connect(M);M.connect(X.destination);const sp=X.createChannelSplitter(2);M.connect(sp);
 M.an=[0,1].map(i=>{const a=X.createAnalyser();a.fftSize=1024;sp.connect(a,i);return a});
 const lp=X.createBiquadFilter();lp.type="lowpass";lp.frequency.value=120;SG=X.createGain();S.connect(lp);lp.connect(SG);SG.connect(X.destination);SUB.an=X.createAnalyser();SUB.an.fftSize=1024;SG.connect(SUB.an);
 FXS.forEach(s=>{s.in=X.createGain();s.out=X.createGain();s.an=X.createAnalyser();s.an.fftSize=1024;s.out.connect(s.an);s.out.connect(S);bf(s)});
 BUS.forEach(b=>{b.g=X.createGain();b.o=X.createGain();b.an=X.createAnalyser();b.an.fftSize=1024;b.g.connect(b.an);b.g.connect(b.o);b.o.connect(X.destination)});
 CH.forEach(c=>{const o=c.nd={};o.in=X.createGain();o.hp=X.createBiquadFilter();o.hp.type="highpass";o.lp=X.createBiquadFilter();o.lp.type="lowpass";
  o.eq=c.eq.map(b=>{const f=X.createBiquadFilter();f.type=b.t;return f});o.cp=X.createDynamicsCompressor();o.mk=X.createGain();o.fd=X.createGain();o.pn=X.createStereoPanner();
  o.an=X.createAnalyser();o.an.fftSize=1024;o.sp=X.createAnalyser();o.sp.fftSize=4096;o.sp.smoothingTimeConstant=.82;
  [o.in,o.hp,o.lp,...o.eq,o.cp,o.mk,o.fd,o.pn].reduce((a,b)=>(a.connect(b),b));o.eq[5].connect(o.sp);o.pn.connect(o.an);o.pn.connect(S);
  o.fs=FXS.map(s=>{const g=X.createGain();o.pn.connect(g);g.connect(s.in);return g});o.sn=BUS.map(b=>{const g=X.createGain();g.connect(b.g);return g});wire(c)});applyAll()}
function wire(c){c.sn.forEach((s,i)=>{const g=c.nd.sn[i];try{c.nd.mk.disconnect(g)}catch(e){}try{c.nd.pn.disconnect(g)}catch(e){}(s.pre?c.nd.mk:c.nd.pn).connect(g)})}
function apply(c){if(!X||c.kind!="ch")return;const o=c.nd;
 o.in.gain.value=d2g(c.trim);o.hp.frequency.value=c.lcOn?c.lc:10;o.lp.frequency.value=c.hcOn?c.hc:22000;
 c.eq.forEach((b,i)=>{const f=o.eq[i];f.frequency.value=b.f;f.gain.value=c.eqOn?b.g:0;f.Q.value=b.q});
 const k=o.cp;k.threshold.value=c.cOn?c.th:0;k.ratio.value=c.cOn?c.r:1;k.attack.value=c.at/1000;k.release.value=c.rl/1000;k.knee.value=c.kn;o.mk.gain.value=d2g(c.cOn?c.mk:0);o.pn.pan.value=c.pan;
 const dc=DCA.find(d=>d.secs.includes(c.sec)),dg=dc.mute?0:d2g(f2db(dc.f)),any=CH.some(x=>x.solo);
 o.fd.gain.value=c.mute||(any&&!c.solo)?0:d2g(f2db(c.f))*dg;
 c.sn.forEach((s,i)=>o.sn[i].gain.value=s.f?d2g(f2db(s.f)):0);c.fx.forEach((s,i)=>o.fs[i].gain.value=s.f?d2g(f2db(s.f)):0)}
function applyAll(){if(!X)return;CH.forEach(apply);const ls=BUS.some(b=>b.listen);M.gain.value=MAIN.mute||ls?0:d2g(f2db(MAIN.f));SG.gain.value=SUB.mute?0:d2g(f2db(SUB.f));
 BUS.forEach(b=>{b.g.gain.value=b.mute?0:d2g(f2db(b.f));b.o.gain.value=b.listen?1:0});FXS.forEach(s=>s.out.gain.value=s.mute?0:d2g(f2db(s.f)))}
const dur=()=>Math.max(0,...CH.map(c=>c.buf?c.buf.duration:0)),pos=()=>playing?X.currentTime-t0:off;
function play(){init();X.resume();if(playing)return;t0=X.currentTime-off;
 src=CH.filter(c=>c.buf).map(c=>{const s=X.createBufferSource();s.buffer=c.buf;s.loop=loop;s.connect(c.nd.in);s.start(0,off%c.buf.duration);return s});playing=true;ui()}
function kill(){src.forEach(s=>{try{s.stop()}catch(e){}});src=[];playing=false}
function pause(){if(playing){off=X.currentTime-t0;kill()}ui()}function stop(){kill();off=0;ui()}
function ui(){$("#pl").className=playing?"on":"";$("#pa").className=!playing&&off>0?"on":""}
const mus=()=>CH.find(c=>c.n=="Music"),say=t=>{$("#stt").textContent=t};
async function load(c,f){if(!f)return;init();X.resume();try{c.buf=await X.decodeAudioData(await f.arrayBuffer())}catch(e){alert("Не вдалося відкрити файл. Спробуйте mp3, wav або m4a.");return}
 c.fn=f.name;c.el.querySelector(".ld").textContent=f.name;c.el.querySelector(".ld").classList.add("on");if(playing){const p=pos();kill();off=p;play()}select(c);say("Файл у «"+c.n+"»")}
function stopLive(){if(live){live.s.disconnect();live.st.getTracks().forEach(t=>t.stop());live.c.fn="";live.c.el.querySelector(".ld").textContent="＋ файл";live.c.el.querySelector(".ld").classList.remove("on");live=null}}
async function goLive(kind){init();X.resume();const c=sel;try{stopLive();let st;
 if(kind=="mic")st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
 else{st=await navigator.mediaDevices.getDisplayMedia({video:true,audio:{suppressLocalAudioPlayback:true}});st.getVideoTracks().forEach(t=>t.stop());if(!st.getAudioTracks().length){alert("Звук не передано. У вікні вибору оберіть ВКЛАДКУ (YouTube Music або Spotify Web) і увімкніть «Поділитися звуком вкладки».");return}}
 const s=X.createMediaStreamSource(st);s.connect(c.nd.in);live={s,st,c};c.fn=kind=="mic"?"Живий вхід":"Звук вкладки";c.el.querySelector(".ld").textContent=c.fn;c.el.querySelector(".ld").classList.add("on");select(c);say("Живе джерело → «"+c.n+"»");
 if(kind=="mic")alert("Увага: без навушників буде зворотний зв'язок (свист).")}
 catch(e){alert(kind=="mic"?"Немає доступу до входу.":"Звук вкладки працює лише в Chrome/Edge на комп'ютері. На телефоні — лише лінійний вхід (кабель) або файли.")}}
$("#pl").onclick=play;$("#pa").onclick=pause;$("#sp").onclick=stop;
$("#lp").onclick=e=>{loop=!loop;e.target.className=loop?"on":"";src.forEach(s=>s.loop=loop)};
$("#seek").oninput=e=>{const p=e.target.value/1000*dur(),w=playing;kill();off=p;if(w)play()};
$("#zm").oninput=e=>document.documentElement.style.setProperty("--z",e.target.value);
[["v1","v-scr"],["v2","v-both"],["v3","v-fad"]].forEach(([b,c])=>$("#"+b).onclick=()=>{$("#app").className=c;["v1","v2","v3"].forEach(x=>$("#"+x).className=x==b?"on":"");setTimeout(render,50)});
$("#fs").onclick=()=>{const d=document,e=d.documentElement;if(d.fullscreenElement||d.webkitFullscreenElement)(d.exitFullscreen||d.webkitExitFullscreen).call(d);else if(e.requestFullscreen)e.requestFullscreen();else if(e.webkitRequestFullscreen)e.webkitRequestFullscreen();else alert("На iPhone: Поділитись → «На початковий екран» — і додаток відкриється на весь екран.")};
/* ---------- strips ---------- */
function setF(o,f){o.f=cl(f,0,1);o.el.querySelector(".cap").style.top=(1-o.f)*100+"%";o.el.querySelector(".db").textContent=fdb(f2db(o.f));applyAll()}
function paint(c){c.el.classList.toggle("sl",c===sel);c.el.querySelector(".mu").className="mu"+(c.mute?" on":"");
 const s=c.el.querySelector(".so");if(s)s.className="so"+(c.solo?" on":"");const e=c.el.querySelector(".sel");if(e)e.className="sel"+(c===sel?" on":"");const l=c.el.querySelector(".ls");if(l)l.className="ls"+(c.listen?" on":"")}
function strip(c){const k=c.kind,e=document.createElement("div");e.className="st";e.style.setProperty("--c",c.col);c.el=e;
 e.innerHTML=`<div class="nm">${c.n}</div>`+(k=="ch"?`<button class="ld">＋ файл</button><button class="sel">SELECT</button><button class="so">SOLO</button>`:k=="bus"?`<button class="ls">LISTEN</button>`:"")+
 `<div class="fm">${k=="main"?'<div class="mt"><i></i></div><div class="mt"><i></i></div>':k=="dca"?"":'<div class="mt"><i></i></div>'}<div class="fd"><div class="cap"></div></div></div><div class="db"></div><button class="mu">MUTE</button>`;
 const fd=e.querySelector(".fd"),mv=ev=>{const r=fd.getBoundingClientRect();setF(c,1-(ev.clientY-r.top)/r.height)};
 fd.onpointerdown=ev=>{fd.setPointerCapture(ev.pointerId);mv(ev)};fd.onpointermove=ev=>{if(fd.hasPointerCapture(ev.pointerId))mv(ev)};fd.ondblclick=()=>setF(c,.75);
 e.querySelector(".mu").onclick=()=>{c.mute=!c.mute;paint(c);applyAll()};
 if(k=="ch"){const inp=document.createElement("input");inp.type="file";inp.accept="audio/*";inp.hidden=true;e.append(inp);
  e.querySelector(".ld").onclick=()=>inp.click();inp.onchange=()=>{load(c,inp.files[0]);inp.value=""};
  e.querySelector(".sel").onclick=()=>select(c);e.querySelector(".nm").onclick=()=>select(c);
  e.querySelector(".so").onclick=()=>{c.solo=!c.solo;CH.forEach(paint);applyAll()};
  e.ondragover=ev=>ev.preventDefault();e.ondrop=ev=>{ev.preventDefault();load(c,ev.dataTransfer.files[0])}}
 if(k=="fx")e.querySelector(".nm").onclick=()=>{fxi=FXS.indexOf(c);page="fx";render()};
 if(k=="bus")e.querySelector(".ls").onclick=()=>{const v=!c.listen;BUS.forEach(y=>{y.listen=0;paint(y)});c.listen=v?1:0;paint(c);applyAll();say(v?"Слухаєте "+c.n+" (головний мікс вимкнено)":"")};
 c.mi=[...e.querySelectorAll(".mt i")];return e}
/* ---------- helpers ---------- */
function K(l,o,k,mn,mx,st,fmt,lg,cb){const w=document.createElement("label");w.className="k";const r=document.createElement("input");r.type="range";r.min=0;r.max=1;r.step=.001;
 const v=document.createElement("b"),P=x=>lg?Math.log(x/mn)/Math.log(mx/mn):(x-mn)/(mx-mn),V=p=>{let x=lg?mn*Math.pow(mx/mn,p):mn+p*(mx-mn);return st?Math.round(x/st)*st:x};
 w.upd=()=>{r.value=P(o[k]);v.textContent=fmt(o[k])};w.upd();r.oninput=()=>{o[k]=V(+r.value);v.textContent=fmt(o[k]);apply(sel);cb&&cb()};
 const s=document.createElement("span");s.textContent=l;w.append(s,r,v);return w}
function B(l,o,k,cb){const b=document.createElement("button");const s=()=>b.className=o[k]?"on":"";b.textContent=l;s();b.onclick=()=>{o[k]=o[k]?0:1;s();apply(sel);cb&&cb()};return b}
function blk(t,p,...n){const d=document.createElement("div");d.className="blk";d.innerHTML=`<h4>${t}</h4><p>${p}</p>`;d.append(...n);return d}
const mkb=(t,f,on)=>{const b=document.createElement("button");b.textContent=t;b.onclick=f;if(on)b.className="on";return b},rowEl=(...n)=>{const r=document.createElement("div");r.className="row";r.append(...n);return r};
const BN=["L","1","2","3","4","H"];
const ZN=[[60,"Суб-бас: гул, який відчувається тілом. Забагато дає бубніння."],[120,"Бас і удар: вага кіка й баса."],[250,"Низ: теплота. Забагато робить звук «бубнявим»."],[500,"Низька середина: «картонність», каламутність."],[2000,"Середина: тіло і присутність. Забагато звучить «в ніс»."],[5000,"Верхня середина: чіткість, розбірливість слів, атака. Забагато звучить різко."],[10000,"Високі: яскравість, шиплячі «с»."],[1e9,"Найвищі: повітря й блиск."]];
const zone=f=>ZN.find(z=>f<z[0])[1];
const PR={"Кік":{lc:40,e:[[60,3,.9],[300,-4,1.2],[3000,3,1],[8000,0,1]],c:[-18,4,25,80,2,6]},"Снейр":{lc:90,e:[[200,2,1],[500,-3,1.2],[5000,3,1],[10000,1,1]],c:[-16,4,10,100,2,6]},"Том":{lc:60,e:[[100,3,1],[400,-4,1.2],[4000,3,1],[9000,0,1]],c:[-15,3,20,150,1,6]},
"Бас":{lc:40,e:[[80,2,1],[250,-3,1.2],[2000,2,1],[6000,0,1]],c:[-20,4,15,200,3,12]},"Вокал":{lc:100,e:[[250,-2,1],[800,-1,1],[3000,2,1],[12000,2,1]],c:[-20,3,5,120,3,6]},"Гітара/клавіші":{lc:80,e:[[250,-2,1],[600,-1,1],[3000,1.5,1],[8000,0,1]],c:[-15,2.5,10,150,1,6]},"Скинути":{lc:20,e:[[200,0,1],[600,0,1],[2000,0,1],[6000,0,1]],c:[-18,3,10,150,0,6]}};
function preset(n){const p=PR[n],c=sel;c.lc=p.lc;c.lcOn=n!="Скинути"?1:0;c.eq.forEach(b=>b.g=0);p.e.forEach((e,i)=>{const b=c.eq[i+1];b.f=e[0];b.g=e[1];b.q=e[2]});c.eq[0].f=80;c.eq[5].f=10000;[c.th,c.r,c.at,c.rl,c.mk,c.kn]=p.c;c.cOn=n=="Скинути"?0:1;apply(c);render()}
const CM={"Стандарт":[-18,3,10,150,0,6],"Вокал":[-20,3,5,120,3,6],"Кік-удар":[-15,4,30,80,2,6],"Снейр":[-16,4,12,100,2,6],"Бас":[-20,4,15,200,3,12],"Лімітер":[-6,20,1,60,0,0],"М'який":[-24,2,25,250,2,20],"Паралельний":[-30,8,3,80,6,6]};
function cmodel(n){const c=sel;[c.th,c.r,c.at,c.rl,c.mk,c.kn]=CM[n];c.cOn=1;apply(c);render()}
/* ---------- pages ---------- */
const PGS=[["song","ПІСНЯ"],["ch","КАНАЛ"],["fx","ЕФЕКТИ"],["meters","РІВНІ"],["src","ДЖЕРЕЛА"],["lib","СЦЕНИ"],["setup","НАЛАШТ."],["learn","НАВЧАННЯ"]];
const NMS=["Низ","Тепло","Тіло","Чіткість","Яскравість","Повітря"];
function render(){const c=sel;$("#sh").style.background=c.col;$("#sh").innerHTML=`<b>${CH.indexOf(c)+1}</b>${c.n}<small>${c.fn||"без джерела"}</small>`;
 $("#sh").append(mkb("⤢",()=>$("#"+($("#app").className=="v-scr"?"v2":"v1")).click()));
 [...$("#sb").children].forEach(b=>b.className=b.dataset.p==page?"on":"");const P=$("#pg");P.innerHTML="";kb=[];init();
 ({song:pSong,ch:pCh,fx:pFx,meters:pMet,src:pRoute,lib:pLib,setup:pSet,learn:pLearn})[page](P,c)}
const bigb=(t,f)=>{const b=mkb(t,f);b.className="big";return b};
function pSong(P){
 const a=blk("1. Розібрати пісню на інструменти","Оберіть будь-яку пісню. Програма сама розкладе її на вокал, бас, кік, снейр/том, хети/тарілки та гітари/клавіші й розкине по фейдерах. Працює без інтернету.",bigb("Вибрати пісню",()=>$("#fsong").click()));
 a.insertAdjacentHTML("beforeend","<p>Це наближений розбір, а не нейромережа: у доріжках буде трохи «чужого» звуку. Для навчання цього достатньо. Для чистішого результату розбийте пісню зовнішнім сервісом і завантажте готові доріжки (пункт 2).</p>");
 const b=blk("2. Готові доріжки (stems)","Оберіть одразу кілька файлів. Вони розкладуться по каналах за назвою: vocals, bass, drums, kick, snare, hats, guitar, keys, other.",bigb("Вибрати кілька доріжок",()=>$("#fstems").click()));
 const c2=blk("3. YouTube Music, Spotify, мікрофон","Звук іде в канал Music. «Звук вкладки» працює лише в Chrome або Edge на комп'ютері.",bigb("Звук вкладки (YouTube Music, Spotify)",()=>{sel=mus();goLive("tab")}),bigb("Мікрофон або лінійний вхід",()=>{sel=mus();goLive("mic")}));
 const d=blk("Як користуватись","");d.insertAdjacentHTML("beforeend","<p>• Внизу фейдери. Торкніться назви каналу, щоб вибрати його.<br>• Вкладка КАНАЛ: EQ, компресор і сенди вибраного каналу.<br>• Кнопка ⤢ у шапці екрана розгортає екран на весь простір.<br>• Телефон горизонтально: більше місця.</p>");
 P.append(rowEl(a,b,c2,d))}
function pCh(P,c){const t=document.createElement("div");t.className="tabs2";[["input","Вхід"],["eq","EQ"],["comp","Компресор"],["sends","Сенди"]].forEach(([k,n])=>t.append(mkb(n,()=>{ctab=k;render()},ctab==k)));
 const w=document.createElement("div");P.append(t,w);({input:pIn,eq:pEq,comp:pDyn,sends:pSnd})[ctab](w,c)}
function pIn(P,c){const pr=blk("Пресети","Стартові налаштування EQ і компресора. Далі підлаштуйте на слух.");Object.keys(PR).forEach(n=>pr.append(mkb(n,()=>preset(n))));
 const inp=blk("Вхід і фільтри","Low Cut прибирає гул нижче частоти. High Cut прибирає шум вище.",K("Trim",c,"trim",-18,18,.5,dB),B("Low Cut",c,"lcOn"),K("LC",c,"lc",20,400,1,hz,1),B("High Cut",c,"hcOn"),K("HC",c,"hc",2000,20000,10,hz,1));
 const mx=blk("Панорама","Pan ставить звук ліворуч чи праворуч.",K("Pan",c,"pan",-1,1,.02,x=>x==0?"C":(x<0?"L":"R")+Math.round(Math.abs(x)*100)));
 const t=blk("Порядок налаштування","");t.insertAdjacentHTML("beforeend","<p>1. Trim: щоб піки не червоніли.<br>2. Low Cut: приберіть зайвий низ.<br>3. EQ: спершу приберіть погане, потім підкресліть хороше.<br>4. Компресор: вирівняйте гучність.<br>5. Фейдер: баланс з іншими.</p>");P.append(rowEl(pr,inp,mx,t))}
function VS(o,k,mn,mx,cb){const w=document.createElement("div");w.className="vs";const tr=document.createElement("div");tr.className="vt";const cap=document.createElement("div");cap.className="vc";tr.append(cap);w.append(tr);
 const up=()=>cap.style.top=(1-(o[k]-mn)/(mx-mn))*100+"%";up();
 const mv=e=>{const r=tr.getBoundingClientRect();o[k]=Math.round(cl(mx-(e.clientY-r.top)/r.height*(mx-mn),mn,mx)*2)/2;up();cb()};
 tr.onpointerdown=e=>{tr.setPointerCapture(e.pointerId);mv(e)};tr.onpointermove=e=>{if(tr.hasPointerCapture(e.pointerId))mv(e)};tr.ondblclick=()=>{o[k]=0;up();cb()};return w}
function pEq(P,c){const cv=document.createElement("canvas");cv.id="eqc";cv.tabIndex=0;const stk=document.createElement("div");stk.className="stk";stk.append(cv);
 stk.append(rowEl(mkb("Просто",()=>{eqm="easy";render()},eqm=="easy"),mkb("Детально",()=>{eqm="pro";render()},eqm=="pro"),B("EQ увімк. (A/B)",c,"eqOn"),B("Low Cut",c,"lcOn"),B("High Cut",c,"hcOn"),mkb("Скинути",()=>{c.eq.forEach(b=>b.g=0);apply(c);render()})));
 const h=document.createElement("div");h.className="hint";h.id="eh";P.append(stk);
 if(eqm=="easy"){const cols=document.createElement("div");cols.className="eqs";
  c.eq.forEach((b,i)=>{const d=document.createElement("div");d.className="ec";const g=document.createElement("b"),sh=()=>g.textContent=(b.g>0?"+":"")+b.g.toFixed(1);sh();
   const v=VS(b,"g",-12,12,()=>{apply(c);sh();bnd=i;hintEq()});v.querySelector(".vt").addEventListener("pointerdown",()=>{bnd=i;hintEq()});
   const n=document.createElement("span");n.innerHTML=NMS[i]+"<small>"+hz(b.f)+"</small>";d.append(g,v,n);cols.append(d)});P.append(cols,h);hintEq();
  const t=document.createElement("div");t.className="hint";t.textContent="Тягніть повзунок вгору, щоб підсилити ці частоти, вниз, щоб послабити. Подвійний дотик повертає в 0.";P.append(t);return}
 const bh=document.createElement("div");bh.className="tabs2";c.eq.forEach((b,i)=>bh.append(mkb(i==0?"Низ ⌐":i==5?"Верх ¬":"Смуга "+i,()=>{bnd=i;render()},i==bnd)));
 const b=c.eq[bnd],g=K("Gain",b,"g",-15,15,.1,dB,0,hintEq),f=K("Freq",b,"f",20,20000,1,hz,1,hintEq),q=K("Q",b,"q",.3,8,.05,x=>x.toFixed(2),0,hintEq);kb=[g,f,q];P.append(bh,g,f,q,h);hintEq();
 let drag=-1;const xy=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top,r.width,r.height]};
 cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);const[x,y,W,H]=xy(e);let best=1e9;c.eq.forEach((q,i)=>{const d=Math.hypot(Math.log(q.f/20)/Math.log(1e3)*W-x,H/2-q.g/18*H/2-y);if(d<best){best=d;drag=i}});if(best>40)drag=bnd;bnd=drag;kb.forEach(k=>k.upd());mv(e)};
 const mv=e=>{if(drag<0)return;const[x,y,W,H]=xy(e),q=c.eq[drag];q.f=cl(20*Math.pow(1e3,x/W),20,20000);q.g=cl((H/2-y)/(H/2)*18,-15,15);apply(c);if(drag==bnd)kb.forEach(k=>k.upd());hintEq()};
 cv.onpointermove=e=>{if(cv.hasPointerCapture(e.pointerId))mv(e)};cv.onpointerup=()=>{drag=-1;render()}}
function hintEq(){const e=$("#eh");if(e){const b=sel.eq[bnd];e.textContent=`${NMS[bnd]} (${hz(b.f)}): ${zone(b.f)}`}}
function drawEQ(){const cv=$("#eqc");if(!cv||!X)return;const c=sel,dp=devicePixelRatio||1,w=cv.clientWidth,h=cv.clientHeight;if(!w)return;if(cv.width!=Math.round(w*dp)){cv.width=Math.round(w*dp);cv.height=Math.round(h*dp)}
 const g=cv.getContext("2d");g.setTransform(dp,0,0,dp,0,0);g.clearRect(0,0,w,h);const X0=f=>Math.log(f/20)/Math.log(1e3)*w,Y0=d=>h/2-d/18*h/2;
 g.strokeStyle="#262b36";g.fillStyle="#6b7385";g.font="10px sans-serif";[20,50,100,200,500,1e3,2e3,5e3,1e4,2e4].forEach(f=>{g.beginPath();g.moveTo(X0(f),0);g.lineTo(X0(f),h);g.stroke();g.fillText(f>=1e3?f/1e3+"k":f,X0(f)+2,h-3)});
 [-12,-6,0,6,12].forEach(d=>{g.beginPath();g.moveTo(0,Y0(d));g.lineTo(w,Y0(d));g.stroke()});
 const an=c.nd.sp,bins=new Uint8Array(an.frequencyBinCount);an.getByteFrequencyData(bins);const ny=X.sampleRate/2;g.fillStyle="rgba(110,190,255,.6)";
 for(let i=0;i<80;i++){const f1=20*Math.pow(1e3,i/80),f2=20*Math.pow(1e3,(i+1)/80);let a=Math.floor(f1/ny*bins.length),b=Math.max(a+1,Math.ceil(f2/ny*bins.length)),m=0;for(let k=a;k<b;k++)m=Math.max(m,bins[k]);const bh=m/255*h*.85;g.fillRect(X0(f1)+1,h-bh,Math.max(1,X0(f2)-X0(f1)-1),bh)}
 const N=200,fr=new Float32Array(N),m=new Float32Array(N),p=new Float32Array(N),t=new Float32Array(N);for(let i=0;i<N;i++)fr[i]=20*Math.pow(1e3,i/(N-1));
 [c.nd.hp,c.nd.lp,...c.nd.eq].forEach(f=>{f.getFrequencyResponse(fr,m,p);for(let i=0;i<N;i++)t[i]+=20*Math.log10(m[i]||1e-4)});
 g.beginPath();g.moveTo(0,Y0(0));for(let i=0;i<N;i++)g.lineTo(i/(N-1)*w,cl(Y0(t[i]),0,h));g.lineTo(w,Y0(0));g.closePath();g.fillStyle="rgba(214,160,40,.55)";g.fill();
 g.beginPath();for(let i=0;i<N;i++){const y=cl(Y0(t[i]),1,h-1);i?g.lineTo(i/(N-1)*w,y):g.moveTo(0,y)}g.strokeStyle="#ffe066";g.lineWidth=2.5;g.stroke();
 c.eq.forEach((b,i)=>{const x=X0(b.f),y=Y0(b.g);g.strokeStyle="rgba(255,255,255,.35)";g.lineWidth=1;g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();
  g.beginPath();g.arc(x,y,9,0,7);g.fillStyle=i==bnd?"#fff":"rgba(0,0,0,.5)";g.fill();g.strokeStyle="#fff";g.lineWidth=2;g.stroke();g.fillStyle=i==bnd?"#000":"#fff";g.font="bold 10px sans-serif";g.textAlign="center";g.fillText(BN[i],x,y+3.5);g.textAlign="left"})}
function pDyn(P,c){const md=blk("Моделі компресора","Готові налаштування. Звук іде через стандартний компресор браузера, тож моделі міняють параметри, а не характер аналогової схеми.");
 Object.keys(CM).forEach(n=>md.append(mkb(n,()=>cmodel(n))));const cv=document.createElement("canvas");cv.id="tc";cv.style.height="90px";const gr=document.createElement("div");gr.className="gr";gr.innerHTML="<i id='grb'></i>";
 const stk=document.createElement("div");stk.className="stk";stk.append(cv,gr);
 const kn=blk("Параметри","Threshold: з якого рівня стискає. Ratio: наскільки сильно. Attack: як швидко вмикається. Release: як швидко відпускає. Makeup: повертає гучність.",B("Компресор увімк.",c,"cOn",drawTC),
  K("Thresh",c,"th",-50,0,.5,dB,0,drawTC),K("Ratio",c,"r",1,20,.1,x=>x.toFixed(1)+":1",0,drawTC),K("Attack",c,"at",1,100,1,x=>x+" ms"),K("Release",c,"rl",20,600,5,x=>x+" ms"),K("Knee",c,"kn",0,30,1,x=>x+" dB",0,drawTC),K("Makeup",c,"mk",0,12,.5,dB,0,drawTC));
 P.append(stk,rowEl(kn,md));drawTC()}
function drawTC(){const cv=$("#tc");if(!cv)return;const c=sel,dp=devicePixelRatio||1,w=cv.clientWidth,h=cv.clientHeight;cv.width=w*dp;cv.height=h*dp;const g=cv.getContext("2d");g.setTransform(dp,0,0,dp,0,0);
 const X0=d=>(d+60)/60*w,Y0=d=>h-(cl(d,-60,6)+60)/66*h;g.strokeStyle="#2a2f3b";g.beginPath();g.moveTo(X0(-60),Y0(-60));g.lineTo(X0(0),Y0(0));g.stroke();
 g.strokeStyle="#ffb347";g.lineWidth=2.5;g.beginPath();for(let d=-60;d<=0;d++){let o=d;if(c.cOn){const t=c.th,k=c.kn;if(2*(d-t)>k)o=t+(d-t)/c.r;else if(2*Math.abs(d-t)<=k)o=d+(1/c.r-1)*Math.pow(d-t+k/2,2)/(2*k);o+=c.mk}d==-60?g.moveTo(X0(d),Y0(o)):g.lineTo(X0(d),Y0(o))}g.stroke()}
function pSnd(P,c){const sn=blk("Монітори (MON 1–4)","Кожен виконавець чує свій мікс. Pre: сенд не залежить від фейдера. Post: йде за фейдером. Рівень шини змінює фейдер у вкладці MON."),fx=blk("Ефекти (FX 1–4)","Скільки каналу йде в ефект. Результат повертається фейдером у вкладці FX.");
 c.sn.forEach((s,i)=>{const b=mkb("",()=>{s.pre=s.pre?0:1;u();if(X)wire(c)}),u=()=>{b.textContent=s.pre?"PRE":"POST";b.className=s.pre?"on":""};u();const d=document.createElement("div");d.className="sn";d.append(K("MON "+(i+1),s,"f",0,1,.01,x=>fdb(f2db(x))),b);d.firstChild.style.flex="1";sn.append(d)});
 c.fx.forEach((s,i)=>fx.append(K(FXS[i].n+" "+FXS[i].t.slice(0,4),s,"f",0,1,.01,x=>fdb(f2db(x)))));P.append(rowEl(sn,fx))}
const FH=Object.fromEntries(Object.entries(FT).map(([k,v])=>[k,v.h]));
function pFx(P){const s=FXS[fxi],sl=blk("Слоти ефектів","Оберіть слот. Ефект бере звук із сендів каналів (КАНАЛ → Сенди), а повертається у мікс фейдером FX на панелі.");
 FXS.forEach((x,i)=>sl.append(mkb(`${x.n}: ${x.t}`,()=>{fxi=i;render()},i==fxi)));
 const ty=blk("Тип ефекту",FH[s.t]);Object.keys(FT).forEach(t=>ty.append(mkb(t,()=>{s.t=t;s.p=FT[t].k.map(x=>x[6]);bf(s);render()},s.t==t)));
 const pr=blk("Параметри "+s.n,"Рухайте, поки грає музика.");FT[s.t].k.forEach(([l,mn,mx,st,fmt,lg],i)=>pr.append(K(l,s.p,i,mn,mx,st,fmt,lg,()=>rb(s))));
 if(s.t=="Delay")pr.append(mkb("TAP темп",()=>{const n=performance.now();if(taps.length&&n-taps[taps.length-1]>2000)taps=[];taps.push(n);if(taps.length>1){s.p[0]=cl((taps[taps.length-1]-taps[0])/(taps.length-1),60,1200);bf(s);render()}}));
 P.append(rowEl(sl,ty,pr))}
function pMet(P){const cv=document.createElement("canvas");cv.id="mc";cv.style.height="100%";cv.style.minHeight="150px";P.style.padding="4px";P.append(cv)}
function drawMet(){const cv=$("#mc");if(!cv)return;const dp=devicePixelRatio||1,w=cv.clientWidth,h=cv.clientHeight;if(!w)return;cv.width=w*dp;cv.height=h*dp;const g=cv.getContext("2d");g.setTransform(dp,0,0,dp,0,0);
 const G=[["CH",CH,"#6aa8ff"],["FX",FXS,"#4cd0a0"],["MON",BUS,"#ffb347"],["MAIN",[{n:"L",l:MAIN.l[0]},{n:"R",l:MAIN.l[1]},SUB],"#fff"]],cnt=G.reduce((a,x)=>a+x[1].length,0),gap=10,bw=(w-gap*3-4)/cnt;let x=2;
 G.forEach(([t,L,col])=>{g.fillStyle="#9aa";g.font="bold 11px sans-serif";g.fillText(t,x,11);L.forEach((o,i)=>{const v=cl((o.l+60)/60,0,1),bh=v*(h-34);g.fillStyle="#14171d";g.fillRect(x,16,bw-2,h-34);g.fillStyle=o.l>-1?"#ff3b3b":o.l>-8?"#ffd23f":"#3ddc84";g.fillRect(x,16+(h-34)-bh,bw-2,bh);g.fillStyle=col;g.font="9px sans-serif";g.fillText(L==CH?i+1:o.n.replace(/\D/g,"")||o.n,x,h-4);x+=bw});x+=gap})}
function pRoute(P,c){const g=document.createElement("div");g.className="tg";CH.forEach(x=>{const b=document.createElement("button");b.className="tile"+(x===sel?" on":"");b.style.borderTopColor=x.col;b.innerHTML=`<b>${x.n}</b><small>${x.fn?x.fn.slice(0,14):"—"}</small><small>trim ${x.trim} dB</small>`;b.onclick=()=>select(x);g.append(b)});
 const f=document.createElement("input");f.type="file";f.accept="audio/*";f.hidden=true;f.onchange=()=>{load(c,f.files[0])};
 const sr=blk("Джерело для «"+c.n+"»","Кожен канал може отримувати свій файл або живий вхід.",mkb("Файл",()=>f.click()),mkb("Мікрофон / лінійний вхід",()=>goLive("mic")),mkb("Звук вкладки",()=>goLive("tab")),mkb("Очистити",()=>{if(live&&live.c===c)stopLive();c.buf=null;c.fn="";c.el.querySelector(".ld").textContent="＋ файл";c.el.querySelector(".ld").classList.remove("on");if(playing){const p=pos();kill();off=p;play()}render()}),f);
 const yt=blk("YouTube Music і Spotify","Напряму підключити їх не можна: вони не віддають звук програмам.");yt.insertAdjacentHTML("beforeend","<p>На комп'ютері (Chrome або Edge):<br>1. Відкрийте music.youtube.com або open.spotify.com в іншій вкладці.<br>2. Тут оберіть канал (наприклад Music) і натисніть «Звук вкладки».<br>3. Оберіть ту вкладку й увімкніть «Поділитися звуком вкладки».<br><br>На телефоні це не працює. Використайте кабель з виходу телефона у лінійний вхід аудіокарти, або свої файли. Зауваження: захищений звук Spotify може не передаватися.</p>");
 P.append(g,rowEl(sr,yt))}
const LK="wingtrainer_snaps",SK=["trim","lc","lcOn","hc","hcOn","eqOn","eq","cOn","th","r","at","rl","mk","kn","f","mute","pan","sn","fx"],cp=x=>JSON.parse(JSON.stringify(x));
const snap=()=>({ch:CH.map(c=>Object.fromEntries(SK.map(k=>[k,cp(c[k])]))),dca:DCA.map(d=>({f:d.f,mute:d.mute})),fx:FXS.map(s=>({t:s.t,p:s.p.slice(),f:s.f,mute:s.mute})),bus:BUS.map(b=>({f:b.f,mute:b.mute})),main:{f:MAIN.f,mute:MAIN.mute},sub:{f:SUB.f,mute:SUB.mute}});
function restore(o){init();o.ch.forEach((v,i)=>Object.assign(CH[i],cp(v)));o.dca.forEach((v,i)=>Object.assign(DCA[i],v));o.fx.forEach((v,i)=>Object.assign(FXS[i],v));o.bus.forEach((v,i)=>Object.assign(BUS[i],v));Object.assign(MAIN,o.main);Object.assign(SUB,o.sub);CH.forEach(wire);FXS.forEach(bf);ALL.forEach(x=>{setF(x,x.f);paint(x)});render()}
const gl=()=>{try{return JSON.parse(localStorage.getItem(LK)||"{}")}catch(e){return{}}};
function pLib(P){const nm=document.createElement("input");nm.type="text";nm.placeholder="Назва сцени";nm.style.width="100%";const L=gl(),bl=blk("Збережені сцени","Сцена запам'ятовує фейдери, EQ, компресори, сенди й ефекти. Зберігається в браузері цього пристрою.");
 bl.append(nm,mkb("Зберегти",()=>{const n=nm.value.trim()||"Сцена "+(Object.keys(L).length+1);L[n]=snap();try{localStorage.setItem(LK,JSON.stringify(L))}catch(e){alert("Не вдалося зберегти.")}render()}),mkb("Скинути все",()=>{if(confirm("Скинути всі налаштування?"))location.reload()}));
 Object.keys(L).forEach(n=>{const d=document.createElement("div");d.className="sn";d.innerHTML=`<span>${n}</span>`;d.append(mkb("Load",()=>restore(L[n])),mkb("Del",()=>{delete L[n];localStorage.setItem(LK,JSON.stringify(L));render()}));bl.append(d)});P.append(rowEl(bl))}
function pSet(P){const r=document.createElement("input");r.type="range";r.min=30;r.max=100;r.value=parseInt($("#scr").dataset.br||100);r.oninput=()=>{$("#scr").style.filter=`brightness(${r.value}%)`;$("#scr").dataset.br=r.value};
 P.append(rowEl(blk("Екран","Яскравість екрана консолі.",r),blk("Про додаток","WING Trainer: навчальний симулятор у стилі Behringer WING. Усе працює в браузері, без сервера. Оберіть вигляд «Екран», «Обидва» або «Фейдери» у верхньому рядку. Поверніть телефон горизонтально, щоб бачити більше.")))}
const FZ=[["20–60 Hz","Суб-бас: відчувається тілом."],["60–120 Hz","Удар кіка й вага баса."],["120–250 Hz","Теплота. Зайве: бубніння."],["250–500 Hz","Каламутність, «картонність»."],["500 Hz–2 kHz","Тіло інструментів. Зайве: «в ніс»."],["2–5 kHz","Чіткість і слова, атака."],["5–10 kHz","Яскравість. Зайве: різкість і «с»."],["10–20 kHz","Повітря й блиск."]];
function pLearn(P,c){const t=blk("Довідник частот","Натисніть рядок, щоб підсилити цю частоту на вибраному каналі й почути її.");
 const tb=document.createElement("table");tb.className="tbl";FZ.forEach(([a,d],i)=>{const r=document.createElement("tr");r.innerHTML=`<td>${a}</td><td>${d}</td>`;r.style.cursor="pointer";r.onclick=()=>{const hs=[40,90,180,350,1200,3000,7000,14000],b=c.eq[3];b.f=hs[i];b.g=9;b.q=2;c.eqOn=1;apply(c);bnd=3;say("Підсилено "+hz(b.f)+". Скиньте: КАНАЛ → EQ.")};tb.append(r)});t.append(tb);
 const st=document.createElement("div");st.className="hint";st.textContent=`Рахунок: ${tr.sc}/${tr.n}`;
 const e=blk("Тренажер слуху","Програма підсилює одну частоту на вибраному каналі. Ви вгадуєте.");
 e.append(mkb("Нова задача",()=>{if(!tr.bk)tr.bk={...c.eq[3]};const o=[125,250,500,1e3,2e3,4e3,8e3];tr.f=o[Math.floor(Math.random()*o.length)];const b=c.eq[3];b.f=tr.f;b.g=10;b.q=2.5;c.eqOn=1;apply(c);st.textContent="Слухайте… Яка це частота?";play()}),
  mkb("Вимкнути підсилення",()=>{if(tr.bk){Object.assign(c.eq[3],tr.bk);tr.bk=null}c.eq[3].g=0;apply(c);st.textContent="Підсилення вимкнено."}));
 const an=document.createElement("div");[125,250,500,1e3,2e3,4e3,8e3].forEach(f=>an.append(mkb(hz(f),()=>{if(!tr.f)return;tr.n++;const ok=f==tr.f;if(ok)tr.sc++;st.textContent=(ok?"Правильно! ":"Ні, це було "+hz(tr.f)+". ")+`Рахунок: ${tr.sc}/${tr.n}. ${zone(tr.f)}`;tr.f=0})));e.append(an,st);
 const tip=blk("Як вчитися","");tip.insertAdjacentHTML("beforeend","<p>1. Увімкніть знайому пісню й підніміть на EQ вузьку смугу (+8 dB, Q≈2).<br>2. Проведіть її знизу вгору й запам'ятайте, де звук «гудить», «в ніс», «шипить».<br>3. Перемикайте EQ увімк./вимк. (A/B).<br>4. Спершу прибирайте погане, підсилюйте помірно.<br>5. Увімкніть Low Cut і послухайте, що зникає знизу.</p>");P.append(rowEl(e,t,tip))}
/* ---------- розбір пісні та stems ---------- */
let wk=null;
const ov=(on,t,p)=>{$("#ov").style.display=on?"flex":"none";if(t!=null)$("#ovt").textContent=t;if(p!=null)$("#ovb").style.width=p+"%"};
async function separate(file){if(!file)return;init();X.resume();stop();ov(1,"Читаю файл…",3);let b;
 try{let ctx;try{ctx=new AudioContext({sampleRate:32000})}catch(e){ctx=new AudioContext()}b=await ctx.decodeAudioData(await file.arrayBuffer());ctx.close&&ctx.close()}
 catch(e){ov(0);alert("Не вдалося відкрити файл. Спробуйте mp3, wav або m4a.");return}
 const sr=b.sampleRate,n=Math.min(b.length,sr*360),L=b.getChannelData(0).slice(0,n),R=(b.numberOfChannels>1?b.getChannelData(1):b.getChannelData(0)).slice(0,n);
 const m=mus();m.buf=b;m.fn=file.name;m.el.querySelector(".ld").textContent=file.name;m.el.querySelector(".ld").classList.add("on");
 if(wk)wk.terminate();try{wk=new Worker("separator.js")}catch(e){ov(0);alert("Не вдалося запустити розбір.");return}
 wk.onerror=()=>{ov(0);alert("Помилка розбору.")};
 wk.onmessage=e=>{const o=e.data;if(o.p!=null){ov(1,"Розбираю на інструменти… "+Math.round(o.p)+"%",o.p);return}
  const mk=a=>{const ab=X.createBuffer(a.length,a[0].length,sr);a.forEach((x,i)=>ab.copyToChannel(x,i));return ab},S={voc:[o.voc],bas:[o.bas],kick:[o.kick],snr:[o.snr],hat:[o.hat],oth:[o.otL,o.otR]};
  Object.entries(S).forEach(([k,a])=>{const c=CH.find(x=>x.stem==k);c.buf=mk(a);c.fn=file.name;const l=c.el.querySelector(".ld");l.textContent=file.name;l.classList.add("on")});
  wk.terminate();wk=null;m.mute=1;paint(m);applyAll();off=0;ov(0);layer("Розбір");page="ch";ctab="eq";select(CH.find(x=>x.stem=="voc"));say("Готово. Натисніть ▶. Оригінал вимкнено (Music MUTE), увімкніть для порівняння.");
  if(n<b.length)alert("Файл довший за 6 хв: розібрано перші 6 хвилин.")};
 wk.postMessage({L,R,sr},[L.buffer,R.buffer])}
const SM=[["voc",/vocal|vox|voc|sing/i],["bas",/bass/i],["kick",/kick|\bbd\b/i],["hat",/hat|cymbal|overhead|\boh\b/i],["snr",/snare|snr|tom|drum|perc/i],["oth",/other|guitar|gtr|keys|piano|synth|inst|melod|pad/i]];
async function loadStems(fs){init();X.resume();const miss=[];for(const f of fs){const m=SM.find(([k,r])=>r.test(f.name));if(!m){miss.push(f.name);continue}await load(CH.find(c=>c.stem==m[0]),f)}
 layer("Розбір");if(miss.length)alert("Не впізнав за назвою: "+miss.join(", ")+". Додайте до назви vocals, bass, drums, kick, snare, hats, guitar або other.")}
$("#fsong").onchange=e=>{separate(e.target.files[0]);e.target.value=""};$("#fstems").onchange=e=>{loadStems([...e.target.files]);e.target.value=""};
/* ---------- chrome ---------- */
function select(c){sel=c;CH.forEach(paint);render()}
PGS.forEach(([p,n])=>$("#sb").append(Object.assign(mkb(n,()=>{page=p;render()}),{})));[...$("#sb").children].forEach((b,i)=>b.dataset.p=PGS[i][0]);
const LY=["Усі",...SEC.map(s=>s[0]),"DCA","FX","MON"];
function layer(n){filt=n;[...$("#tabs").children].forEach(x=>x.className=x.textContent==n?"on":"");const sp=["DCA","FX","MON"].includes(n);
 CH.forEach(c=>c.el.style.display=!sp&&(n=="Усі"||c.sec==n)?"":"none");DCA.forEach(x=>x.el.style.display=n=="DCA"?"":"none");FXS.forEach(x=>x.el.style.display=n=="FX"?"":"none");BUS.forEach(x=>x.el.style.display=n=="MON"?"":"none")}
LY.forEach(n=>$("#tabs").append(mkb(n,()=>layer(n))));
function bar(i,db){i.style.height=cl((db+60)/60,0,1)*100+"%";i.style.background=db>-1?"#ff3b3b":db>-8?"#ffd23f":"#3ddc84"}
function pk(a){a.getFloatTimeDomainData(PB);let m=0;for(let i=0;i<PB.length;i++){const v=Math.abs(PB[i]);if(v>m)m=v}return 20*Math.log10(m||1e-5)}
const mm=s=>Math.floor(s/60)+":"+String(Math.floor(s%60)).padStart(2,"0");
function tick(){if(X){[...CH,...FXS,...BUS,SUB].forEach(o=>{const a=o.nd?o.nd.an:o.an;if(!a)return;o.l=Math.max(pk(a),o.l-1.2);o.mi[0]&&bar(o.mi[0],o.l)});
  MAIN.l=MAIN.l.map((v,i)=>Math.max(pk(M.an[i]),v-1.2));MAIN.mi.forEach((e,i)=>bar(e,MAIN.l[i]));
  const d=dur(),p=pos();if(playing&&!loop&&d&&p>=d)stop();$("#tm").textContent=mm(Math.min(p,d||0))+" / "+mm(d);if(d&&document.activeElement!==$("#seek"))$("#seek").value=Math.min(1000,(loop?p%d:p)/d*1000);
  if(page=="ch"&&ctab=="eq")drawEQ();if(page=="meters")drawMet();if(page=="ch"&&ctab=="comp"){const gb=$("#grb");if(gb)gb.style.width=cl(-sel.nd.cp.reduction/24,0,1)*100+"%"}}
 requestAnimationFrame(tick)}
CH.forEach(c=>$("#scrl").append(strip(c)));DCA.forEach(d=>$("#scrl").append(strip(d)));FXS.forEach(d=>$("#scrl").append(strip(d)));BUS.forEach(d=>$("#scrl").append(strip(d)));$("#rt").append(strip(MAIN),strip(SUB));
ALL.forEach(x=>{setF(x,x.f);paint(x)});layer("Усі");render();tick();
