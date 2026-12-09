// Légendes d'Éther — sons : vrais enregistrements ElevenLabs (dossier snd/) avec synthèse Web Audio en secours, et musiques synthétisées.
(function(){
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC){window.SFX=new Proxy({},{get:()=>()=>{}});return}
 let ctx=null,master,sfxBus,musBus,rev,noiseBuf,started=false;
 const pref=(()=>{try{return JSON.parse(localStorage.getItem('ether_audio')||'{}')}catch(e){return{}}})();
 const V={sfx:pref.sfx??.8,mus:pref.mus??.45,on:pref.on??true};
 function savePref(){try{localStorage.setItem('ether_audio',JSON.stringify(V))}catch(e){}}
 function init(){if(ctx)return;ctx=new AC();master=ctx.createGain();master.gain.value=V.on?1:0;master.connect(ctx.destination);
  const comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;comp.connect(master);
  sfxBus=ctx.createGain();sfxBus.gain.value=V.sfx;sfxBus.connect(comp);musBus=ctx.createGain();musBus.gain.value=V.mus*1.9;musBus.connect(comp);
  // réverbération (réponse impulsionnelle synthétique)
  rev=ctx.createConvolver();const L=ctx.sampleRate*2.6,ir=ctx.createBuffer(2,L,ctx.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<L;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/L,2.6)}rev.buffer=ir;
  const rg=ctx.createGain();rg.gain.value=.35;rev.connect(rg);rg.connect(comp);
  noiseBuf=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);const nd=noiseBuf.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1}
 function unlock(){init();smpLoad();if(ctx.state==='suspended')ctx.resume();if(!started){started=true;if(pendingMusic)music(pendingMusic)}}
 ['pointerdown','keydown','touchstart'].forEach(e=>addEventListener(e,unlock,{passive:true,capture:true}));
 const now=()=>ctx.currentTime;
 const last={};function thr(k,ms){if(!ctx||ctx.state!=='running')return false;const t=performance.now();if(last[k]&&t-last[k]<ms)return false;last[k]=t;return true}
 // ---- briques ----
 function out(node,wet=.25,bus){const g=ctx.createGain();g.gain.value=1;node.connect(g);g.connect(bus||sfxBus);if(wet>0){const w=ctx.createGain();w.gain.value=wet;node.connect(w);w.connect(rev)}return g}
 function tone(f,dur,{type='sine',vol=.3,a=.005,d=null,f2=null,t=0,wet=.2,det=0,bus}={}){const o=ctx.createOscillator(),g=ctx.createGain(),t0=now()+t;o.type=type;o.frequency.setValueAtTime(f,t0);if(det)o.detune.value=det;if(f2)o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t0+dur);
  g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol,t0+a);g.gain.exponentialRampToValueAtTime(.0008,t0+(d??dur));o.connect(g);out(g,wet,bus);o.start(t0);o.stop(t0+(d??dur)+.05)}
 function noise(dur,{vol=.3,a=.005,type='bandpass',f=1200,f2=null,q=1,t=0,wet=.2,bus}={}){const s=ctx.createBufferSource(),fl=ctx.createBiquadFilter(),g=ctx.createGain(),t0=now()+t;s.buffer=noiseBuf;s.loop=true;fl.type=type;fl.frequency.setValueAtTime(f,t0);if(f2)fl.frequency.exponentialRampToValueAtTime(Math.max(30,f2),t0+dur);fl.Q.value=q;
  g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol,t0+a);g.gain.exponentialRampToValueAtTime(.0008,t0+dur);s.connect(fl);fl.connect(g);out(g,wet,bus);s.start(t0,Math.random());s.stop(t0+dur+.05)}
 const bell=(f,t=0,vol=.18,dur=1.4)=>{[1,2.76,5.4,8.93].forEach((m,i)=>tone(f*m,dur/(1+i*.6),{vol:vol/(1+i*1.4),t,wet:.45}))};
 const R=(a,b)=>a+Math.random()*(b-a);
 // ---- sons d'interface ----
 const S={
  click(){if(!thr('click',60))return;tone(1600,.05,{type:'triangle',vol:.08,wet:0});tone(2400,.04,{type:'sine',vol:.04,t:.01,wet:0})},
  tab(){if(!thr('tab',80))return;tone(660,.12,{type:'triangle',vol:.09,wet:.15});tone(990,.14,{type:'sine',vol:.06,t:.04,wet:.2})},
  coin(i=0){if(!thr('coin'+(i%3),30))return;const t=i*.07;tone(1318,.09,{type:'square',vol:.05,t,wet:.15});tone(1975,.25,{type:'square',vol:.045,t:t+.07,wet:.25})},
  coins(n=5){for(let i=0;i<Math.min(n,10);i++)setTimeout(()=>S.coin(i),i*70)},
  gem(){if(!thr('gem',60))return;bell(1760,0,.08,.6);bell(2637,.08,.06,.6)},
  equip(){if(!thr('equip',80))return;noise(.12,{f:3000,q:2,vol:.12,wet:.1});tone(520,.15,{type:'triangle',vol:.1,t:.03});tone(780,.2,{type:'triangle',vol:.08,t:.08})},
  talent(){[523,659,784,1046].forEach((f,i)=>tone(f,.4,{type:'triangle',vol:.08,t:i*.06,wet:.4}));bell(2093,.25,.07)},
  levelUp(){if(!thr('lvl',400))return;[392,523,659,784,1046].forEach((f,i)=>tone(f,.35,{type:'square',vol:.04,t:i*.07,wet:.35}));bell(1568,.35,.08)},
  ascend(){[262,330,392,523,659,784,1046].forEach((f,i)=>{tone(f,1.6,{type:'sawtooth',vol:.025,t:i*.09,wet:.5});tone(f*2,1.2,{type:'sine',vol:.03,t:i*.09,wet:.5})});noise(2,{type:'highpass',f:4000,vol:.05,a:.8,wet:.6});bell(2093,.7,.12,2)},
  victory(){[523,659,784].forEach((f,i)=>tone(f,.25,{type:'square',vol:.05,t:i*.12,wet:.3}));[523,659,784,1046].forEach(f=>tone(f,1.4,{type:'sawtooth',vol:.03,t:.38,wet:.5}));bell(2093,.4,.08,1.6)},
  defeat(){[392,349,311,262].forEach((f,i)=>tone(f,.5,{type:'triangle',vol:.09,t:i*.22,wet:.5}));tone(131,1.6,{type:'sawtooth',vol:.04,t:.9,wet:.5})},
  chest(){noise(.4,{type:'lowpass',f:500,vol:.2,wet:.2});tone(110,.3,{type:'square',vol:.06});setTimeout(()=>{[784,988,1175,1568].forEach((f,i)=>bell(f,i*.08,.08,1.2));S.coins(8)},300)},
  // ---- combat ----
  swing(){if(!thr('swing',50))return;noise(.18,{f:R(2500,3500),f2:600,q:1.2,vol:.18,wet:.05})},
  sword(crit){if(!thr('sword',45))return;noise(.16,{f:3200,f2:900,q:1,vol:.16,wet:.05});tone(R(1900,2300),.35,{type:'square',vol:crit?.06:.035,t:.06,wet:.3});tone(R(2800,3200),.25,{type:'sine',vol:.04,t:.06,wet:.3});tone(90,.15,{type:'sine',vol:crit?.35:.22,t:.05,f2:50,wet:0})},
  blade(){if(!thr('blade',40))return;noise(.1,{f:5000,f2:1500,q:2,vol:.14,wet:.05});tone(R(2400,2800),.18,{type:'sine',vol:.04,t:.03,wet:.2})},
  bow(){if(!thr('bow',50))return;tone(R(180,220),.25,{type:'sawtooth',vol:.06,f2:120,wet:.1});noise(.25,{f:2500,f2:5000,q:3,vol:.08,t:.02,wet:.05})},
  arrowHit(){if(!thr('ahit',40))return;noise(.08,{type:'lowpass',f:900,vol:.25,wet:.05});tone(160,.08,{type:'sine',vol:.15,f2:80,wet:0})},
  hit(crit){if(!thr('hit',35))return;noise(.12,{type:'lowpass',f:crit?1400:900,vol:crit?.35:.22,wet:.08});tone(crit?70:95,.18,{type:'sine',vol:crit?.4:.25,f2:40,wet:0});if(crit){tone(2600,.3,{type:'square',vol:.035,t:.02,wet:.3})}},
  hurt(){if(!thr('hurt',60))return;tone(R(140,170),.18,{type:'sawtooth',vol:.06,f2:90,wet:.05});noise(.1,{type:'lowpass',f:700,vol:.15,wet:0})},
  cast(el){if(!thr('cast'+el,60))return;({feu:()=>{noise(.45,{type:'bandpass',f:600,f2:2400,q:.8,vol:.2,wet:.2});for(let i=0;i<5;i++)noise(.04,{type:'highpass',f:3000,vol:.08,t:R(.05,.4),wet:0})},
   eau:()=>{noise(.5,{type:'bandpass',f:1800,f2:500,q:2,vol:.16,wet:.3});for(let i=0;i<4;i++)tone(R(500,900),.08,{type:'sine',vol:.06,f2:R(1200,1800),t:i*.07,wet:.3})},
   nature:()=>{for(let i=0;i<6;i++)noise(.07,{type:'highpass',f:R(3000,6000),vol:.07,t:i*.05,wet:.2});tone(180,.4,{type:'triangle',vol:.05,f2:260,wet:.3})},
   lumiere:()=>{[1568,2093,2637,3136].forEach((f,i)=>tone(f,.6,{type:'sine',vol:.05,t:i*.05,wet:.6}))},
   ombre:()=>{tone(110,.6,{type:'sawtooth',vol:.05,f2:55,wet:.4});noise(.6,{type:'lowpass',f:300,f2:1200,vol:.14,a:.4,wet:.4});tone(117,.6,{type:'sawtooth',vol:.04,f2:58,wet:.4})}}[el]||(()=>tone(880,.3,{type:'triangle',vol:.06,wet:.4})))()},
  impact(el,crit){if(!thr('imp'+el,45))return;({feu:()=>{noise(.35,{type:'lowpass',f:1400,f2:200,vol:crit?.4:.28,wet:.2});tone(60,.3,{type:'sine',vol:.35,f2:35,wet:0})},
   eau:()=>{noise(.35,{type:'bandpass',f:900,f2:300,q:1.5,vol:.28,wet:.3});tone(R(300,400),.15,{type:'sine',vol:.08,f2:900,wet:.2})},
   nature:()=>{noise(.2,{type:'lowpass',f:1100,vol:.25,wet:.1});tone(140,.2,{type:'triangle',vol:.12,f2:70,wet:.1})},
   lumiere:()=>{bell(R(1300,1700),0,.07,.7);noise(.15,{type:'highpass',f:5000,vol:.1,wet:.3})},
   ombre:()=>{noise(.3,{type:'lowpass',f:500,f2:150,vol:.3,wet:.3});tone(80,.3,{type:'sawtooth',vol:.06,f2:40,wet:.2})}}[el]||(()=>S.hit(crit)))();if(crit)tone(2600,.25,{type:'square',vol:.03,wet:.3})},
  zap(){if(!thr('zap',50))return;const o=ctx.createOscillator(),g=ctx.createGain(),lfo=ctx.createOscillator(),lg=ctx.createGain(),t0=now();o.type='sawtooth';o.frequency.value=220;lfo.frequency.value=55;lg.gain.value=600;lfo.connect(lg);lg.connect(o.frequency);g.gain.setValueAtTime(.08,t0);g.gain.exponentialRampToValueAtTime(.001,t0+.35);o.connect(g);out(g,.2);o.start();lfo.start();o.stop(t0+.4);lfo.stop(t0+.4);noise(.3,{type:'highpass',f:2500,vol:.14,wet:.2})},
  heal(){if(!thr('heal',200))return;[784,988,1175,1568].forEach((f,i)=>tone(f,.6,{type:'sine',vol:.05,t:i*.06,wet:.6}));noise(.6,{type:'highpass',f:6000,vol:.04,a:.2,wet:.5})},
  shield(){if(!thr('shield',150))return;tone(220,.8,{type:'triangle',vol:.08,a:.05,wet:.5});tone(330,.8,{type:'sine',vol:.06,a:.08,wet:.5});bell(1320,.05,.05,.8)},
  ult(el){const base={feu:110,eau:130,nature:98,lumiere:147,ombre:82}[el]||110;noise(1.1,{type:'bandpass',f:300,f2:3000,q:.7,vol:.12,a:.9,wet:.4});tone(base,1.1,{type:'sawtooth',vol:.05,f2:base*4,a:.9,wet:.4});
   setTimeout(()=>{if(!ctx)return;tone(45,.8,{type:'sine',vol:.5,f2:28,wet:.1});noise(.9,{type:'lowpass',f:1500,f2:120,vol:.35,wet:.4});[1,1.5,2].forEach((m,i)=>tone(base*2*m,1,{type:'square',vol:.025,t:i*.04,wet:.5}))},950)},
  explode(){if(!thr('boom',80))return;tone(50,.7,{type:'sine',vol:.5,f2:25,wet:.1});noise(.9,{type:'lowpass',f:1800,f2:100,vol:.4,wet:.4})},
  growl(big){if(!thr('growl',big?500:250))return;const f=big?55:R(85,120);tone(f,big?1.1:.5,{type:'sawtooth',vol:big?.1:.06,f2:f*.7,a:.08,wet:.3});tone(f*1.03,big?1.1:.5,{type:'sawtooth',vol:big?.08:.05,f2:f*.68,a:.08,wet:.3});noise(big?1.1:.45,{type:'lowpass',f:big?600:900,vol:big?.2:.12,a:.08,wet:.3})},
  roar(){S.growl(true);setTimeout(()=>noise(1.2,{type:'bandpass',f:400,f2:180,q:.8,vol:.25,a:.1,wet:.5}),120)},
  mdeath(boss){if(!thr('mdeath',120))return;tone(boss?150:320,boss?1.4:.5,{type:'triangle',vol:.08,f2:boss?40:90,wet:.4});noise(boss?1.2:.4,{type:'lowpass',f:800,f2:150,vol:.12,wet:.4})},
  hdeath(){tone(330,.9,{type:'triangle',vol:.08,f2:110,wet:.5})},
  // ---- invocation ----
  summonCharge(r){init();noise(1.6,{type:'bandpass',f:200,f2:4000,q:1.2,vol:.14,a:1.3,wet:.5});tone(110,1.6,{type:'sawtooth',vol:.04,f2:880,a:1.3,wet:.5});if(r==='L'||r==='E')tone(55,1.6,{type:'sine',vol:.25,a:1.2,wet:.2})},
  summonBoom(r){tone(42,1,{type:'sine',vol:.55,f2:25,wet:.2});noise(1.3,{type:'lowpass',f:2600,f2:120,vol:.35,wet:.6});noise(1.5,{type:'highpass',f:5000,vol:.06,a:.05,wet:.7})},
  summonReveal(r){const ch={R:[392,494,587],SR:[440,554,659],E:[523,659,784,988],L:[523,659,784,1046,1318],C:[587,740,880,1175,1480]}[r]||[440,554,659];
   ch.forEach((f,i)=>{tone(f,2.2,{type:'sawtooth',vol:.02,t:i*.05,a:.05,wet:.6});tone(f,2.4,{type:'sine',vol:.05,t:i*.05,wet:.6})});ch.forEach((f,i)=>bell(f*2,.15+i*.09,.07,1.8));
   if(r==='L'||r==='C'){[1,2,3,4,5,6].forEach(i=>bell(1046*Math.pow(1.122,i),.6+i*.08,.06,1.4));tone(65,2,{type:'sine',vol:.3,wet:.2})}},
  loot(div){[0,1,2,3,4].forEach(i=>bell((div?1046:880)*Math.pow(1.26,i),i*.1,.09,1.6));setTimeout(()=>{if(!ctx)return;(div?[523,659,784,1046]:[440,554,659,880]).forEach(f=>tone(f,2,{type:'sawtooth',vol:.025,a:.1,wet:.6}))},450)},
  drop(){if(!thr('drop',80))return;bell(1975,0,.05,.5);bell(2637,.06,.04,.5)},
 };
 // ===== sons de compétences « réalistes » (couches de bruit filtré, distorsion, sous-graves, réverbération) =====
 let brownBuf=null,distC=null,bigRev=null;
 function fxInit(){if(brownBuf)return;const n=ctx.sampleRate*3;brownBuf=ctx.createBuffer(1,n,ctx.sampleRate);const d=brownBuf.getChannelData(0);let l=0;for(let i=0;i<n;i++){l=(l+.02*(Math.random()*2-1))/1.02;d[i]=l*3.5}
  distC=new Float32Array(1024);for(let i=0;i<1024;i++){const x=i/511.5-1;distC[i]=Math.tanh(x*3.2)}
  bigRev=ctx.createConvolver();const L=ctx.sampleRate*3.4,ir=ctx.createBuffer(2,L,ctx.sampleRate);for(let c=0;c<2;c++){const q=ir.getChannelData(c);for(let i=0;i<L;i++)q[i]=(Math.random()*2-1)*Math.pow(1-i/L,3.2)*(i<ctx.sampleRate*.012?.2:1)}bigRev.buffer=ir;const g=ctx.createGain();g.gain.value=.5;bigRev.connect(g);g.connect(sfxBus)}
 // source de bruit (blanc ou brun) -> filtre -> [distorsion] -> enveloppe -> sortie
 function nz({dur=.5,t=0,vol=.3,a=.005,hold=0,rel=null,brown=false,type='lowpass',f=1000,f2=null,fc=null,q=.8,drive=0,wet=.2,big=0,pan=0}={}){fxInit();const t0=now()+t,src=ctx.createBufferSource(),fl=ctx.createBiquadFilter(),g=ctx.createGain();
  src.buffer=brown?brownBuf:noiseBuf;src.loop=true;src.playbackRate.value=R(.9,1.1);fl.type=type;fl.Q.value=q;fl.frequency.setValueAtTime(f,t0);if(f2)fl.frequency.exponentialRampToValueAtTime(Math.max(30,f2),t0+(fc??dur));
  let node=fl;src.connect(fl);if(drive){const ws=ctx.createWaveShaper();ws.curve=distC;const pre=ctx.createGain();pre.gain.value=drive;fl.connect(pre);pre.connect(ws);node=ws}
  const r=rel??Math.max(.02,dur-a-hold);g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol,t0+a);g.gain.setValueAtTime(vol,t0+a+hold);g.gain.exponentialRampToValueAtTime(.0006,t0+a+hold+r);node.connect(g);
  let o=g;if(pan&&ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=pan;g.connect(p);o=p}
  out(o,wet);if(big){const w=ctx.createGain();w.gain.value=big;o.connect(w);w.connect(bigRev)}src.start(t0,Math.random()*2);src.stop(t0+a+hold+r+.05)}
 // coup sourd (sous-grave qui chute) légèrement saturé
 function thump(t=0,vol=.6,f=70,f2=32,dur=.45,big=.15){fxInit();const t0=now()+t,o=ctx.createOscillator(),g=ctx.createGain(),ws=ctx.createWaveShaper();ws.curve=distC;o.type='sine';o.frequency.setValueAtTime(f,t0);o.frequency.exponentialRampToValueAtTime(f2,t0+dur*.8);
  g.gain.setValueAtTime(vol,t0);g.gain.exponentialRampToValueAtTime(.0006,t0+dur);o.connect(ws);ws.connect(g);out(g,0);if(big){const w=ctx.createGain();w.gain.value=big;g.connect(w);w.connect(bigRev)}o.start(t0);o.stop(t0+dur+.05)}
 // crépitements (petits clics aléatoires)
 function crackle(dur=.8,t=0,density=22,vol=.12,f=2500){const n=Math.round(dur*density);for(let i=0;i<n;i++){const tt=t+Math.random()*dur;nz({dur:R(.008,.03),t:tt,vol:vol*R(.4,1),a:.001,type:'bandpass',f:R(f*.6,f*1.8),q:R(.8,3),wet:.08,pan:R(-.6,.6)})}}
 // bulles d'eau (sinus à glissando montant très rapide)
 function bubble(t=0,vol=.08){const t0=now()+t,o=ctx.createOscillator(),g=ctx.createGain(),f=R(350,900);o.type='sine';o.frequency.setValueAtTime(f,t0);o.frequency.exponentialRampToValueAtTime(f*R(2.2,3.2),t0+.05);g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol,t0+.004);g.gain.exponentialRampToValueAtTime(.0006,t0+.07);o.connect(g);out(g,.25);o.start(t0);o.stop(t0+.09)}
 // arc électrique : dent de scie dont la fréquence saute au hasard, saturée
 function arc(dur=.4,t=0,vol=.09,base=110){fxInit();const t0=now()+t,o=ctx.createOscillator(),g=ctx.createGain(),ws=ctx.createWaveShaper(),hp=ctx.createBiquadFilter();ws.curve=distC;hp.type='highpass';hp.frequency.value=180;o.type='sawtooth';
  for(let x=0;x<dur;x+=R(.012,.035))o.frequency.setValueAtTime(base*R(.6,3.5),t0+x);
  g.gain.setValueAtTime(0,t0);for(let x=0;x<dur;x+=R(.02,.06))g.gain.setValueAtTime(vol*R(.3,1),t0+x);g.gain.exponentialRampToValueAtTime(.0006,t0+dur+.05);
  const pre=ctx.createGain();pre.gain.value=4;o.connect(pre);pre.connect(ws);ws.connect(hp);hp.connect(g);out(g,.3);o.start(t0);o.stop(t0+dur+.1);
  crackle(dur,t,60,vol*1.4,5000)}
 // coup de tonnerre : craquement sec + grondement qui roule
 function thunder(t=0,vol=.5){nz({dur:.12,t,vol,a:.001,type:'highpass',f:1800,drive:3,wet:.2,big:.6});nz({dur:.25,t:t+.01,vol:vol*.8,a:.002,type:'bandpass',f:3200,f2:600,q:.7,drive:2,wet:.3,big:.5});
  nz({dur:2.4,t:t+.05,vol:vol*.9,a:.08,brown:true,type:'lowpass',f:500,f2:90,fc:2.2,q:.7,drive:1.5,wet:.3,big:.6});for(let i=0;i<4;i++)nz({dur:R(.4,.8),t:t+R(.3,1.4),vol:vol*R(.2,.45),a:.05,brown:true,type:'lowpass',f:300,q:.7,wet:.3,big:.4,pan:R(-.7,.7)})}
 // souffle (mouvement d'air)
 function whoosh(t=0,dur=.5,vol=.18,f=400,f2=2600,brown=false){nz({dur,t,vol,a:dur*.55,rel:dur*.45,brown,type:'bandpass',f,f2,fc:dur*.6,q:.9,wet:.25})}
 const FXEL={
  feu:{cast(){whoosh(0,.55,.22,250,1800,true);nz({dur:.7,t:.05,vol:.2,a:.15,brown:true,type:'lowpass',f:700,f2:1400,q:.6,drive:2.2,wet:.2});crackle(.8,.05,26,.11,2200)},
   hit(c){nz({dur:.9,vol:c?.55:.42,a:.004,brown:true,type:'lowpass',f:3500,f2:160,fc:.6,q:.6,drive:2.5,wet:.25,big:.35});thump(0,c?.75:.6,75,30,.5);crackle(1,.05,30,.13,2000);nz({dur:.6,t:.03,vol:.12,a:.01,type:'highpass',f:4000,wet:.2})}},
  eau:{cast(){whoosh(0,.5,.16,600,2200);nz({dur:.8,t:.05,vol:.16,a:.25,type:'bandpass',f:900,f2:1800,q:1.2,wet:.35});for(let i=0;i<7;i++)bubble(R(.05,.6),.06)},
   hit(c){nz({dur:.12,vol:c?.5:.4,a:.002,type:'bandpass',f:1600,q:.6,wet:.2});nz({dur:1.1,t:.02,vol:c?.36:.28,a:.01,type:'lowpass',f:4000,f2:500,fc:.9,q:.5,wet:.4,big:.3});thump(0,.35,90,45,.25,0);for(let i=0;i<12;i++)bubble(R(.05,.7),R(.04,.08));nz({dur:.9,t:.25,vol:.08,a:.05,type:'highpass',f:5000,wet:.3})}},
  nature:{cast(){for(let i=0;i<8;i++)nz({dur:R(.08,.18),t:i*.055+R(0,.03),vol:R(.06,.12),a:.01,type:'bandpass',f:R(2500,6500),q:R(.6,1.5),wet:.15,pan:R(-.5,.5)});nz({dur:.6,t:.05,vol:.12,a:.2,brown:true,type:'bandpass',f:180,f2:320,q:2.5,drive:1.5,wet:.2})},
   hit(c){thump(0,c?.6:.48,85,40,.35);nz({dur:.35,vol:c?.42:.34,a:.002,brown:true,type:'lowpass',f:1600,f2:300,q:.7,drive:2,wet:.15});crackle(.25,.01,70,.14,1400);for(let i=0;i<5;i++)nz({dur:.12,t:R(.05,.3),vol:.06,a:.01,type:'highpass',f:R(3000,6000),wet:.2})}},
  lumiere:{cast(){arc(.35,0,.06,140);nz({dur:.7,vol:.1,a:.3,type:'highpass',f:3500,f2:7000,wet:.5});[1046,1568,2093].forEach((f,i)=>tone(f,.9,{type:'sine',vol:.025,t:i*.05,wet:.6,det:R(-8,8)}))},
   hit(c){thunder(0,c?.42:.3);arc(.25,0,.07,180);thump(0,.4,80,35,.4,.2)}},
  ombre:{cast(){nz({dur:.8,vol:.18,a:.6,rel:.2,brown:true,type:'lowpass',f:200,f2:900,fc:.7,q:1.4,drive:1.8,wet:.4});tone(55,.9,{type:'sawtooth',vol:.04,a:.4,f2:45,wet:.4});tone(58,.9,{type:'sawtooth',vol:.035,a:.4,f2:46,wet:.4});whoosh(.1,.6,.1,1200,300)},
   hit(c){nz({dur:.5,vol:.3,a:.35,rel:.15,brown:true,type:'lowpass',f:300,f2:1800,fc:.45,q:1,drive:2,wet:.3});thump(.38,c?.75:.6,60,26,.7,.3);nz({dur:1,t:.38,vol:c?.4:.3,a:.003,brown:true,type:'lowpass',f:1200,f2:120,q:.6,drive:2.4,wet:.35,big:.4})}}};
 Object.assign(S,{
  cast(el){if(!thr('s_cast'+el,80))return;(FXEL[el]||FXEL.lumiere).cast()},
  impact(el,crit){if(!thr('s_imp'+el,60))return;const e=FXEL[el];if(e)e.hit(crit);else S.hit(crit);if(crit)nz({dur:.3,vol:.1,a:.001,type:'highpass',f:6000,wet:.4})},
  zap(){if(!thr('s_zap',60))return;arc(.45,0,.09,100);thump(.02,.3,120,50,.2,0)},
  explode(){if(!thr('s_boom',90))return;thump(0,.85,65,24,.9,.4);nz({dur:1.6,vol:.5,a:.003,brown:true,type:'lowpass',f:4000,f2:110,fc:1.2,q:.6,drive:2.8,wet:.3,big:.5});crackle(1.2,.1,24,.12,1800)},
  heal(){if(!thr('s_heal',220))return;nz({dur:1.2,vol:.08,a:.5,type:'bandpass',f:2000,f2:5000,q:1.2,wet:.6});[523,784,1046,1318].forEach((f,i)=>{tone(f,1.4,{type:'sine',vol:.035,a:.25,t:i*.03,wet:.7,det:R(-6,6)});tone(f*1.005,1.4,{type:'sine',vol:.025,a:.3,t:i*.03,wet:.7})});for(let i=0;i<10;i++)tone(R(2500,5000),.25,{type:'sine',vol:.012,t:R(.1,.9),wet:.6})},
  shield(){if(!thr('s_shield',150))return;thump(0,.35,110,70,.3,0);[180,271,423].forEach((f,i)=>tone(f,1.1,{type:'triangle',vol:.05/(i+1),a:.02,wet:.5,det:R(-5,5)}));nz({dur:.9,vol:.07,a:.1,type:'bandpass',f:1200,f2:600,q:6,wet:.5})},
  ult(el){const e=FXEL[el]||FXEL.lumiere;fxInit();
   // montée en puissance
   nz({dur:1,vol:.16,a:.9,rel:.08,type:'bandpass',f:200,f2:3200,fc:.95,q:.8,wet:.4,big:.2});nz({dur:1,vol:.14,a:.85,rel:.1,brown:true,type:'lowpass',f:120,f2:900,fc:.95,q:1,drive:2,wet:.3});
   if(el==='lumiere')arc(.9,.05,.05,90);else if(el==='feu')crackle(.9,0,30,.08,2000);else if(el==='eau')for(let i=0;i<10;i++)bubble(R(.1,.9),.05);
   setTimeout(()=>{if(!ctx)return;thump(0,.9,55,22,1.1,.5);e.hit(true);nz({dur:2,t:.05,vol:.22,a:.01,brown:true,type:'lowpass',f:900,f2:80,fc:1.8,q:.6,wet:.4,big:.6})},950)},
 });
 // ---- musique procédurale ----
 const THEMES={
  havre:{bpm:72,root:57,prog:[[0,4,7],[7,11,14],[9,12,16],[5,9,12]],arp:true,pad:'triangle',drum:0,bass:true},
  map:{bpm:84,root:55,prog:[[0,4,7],[5,9,12],[2,5,9],[7,11,14]],arp:true,pad:'triangle',drum:0,bass:true},
  menu:{bpm:70,root:60,prog:[[0,4,7,11],[5,9,12,16],[9,12,16,19],[7,11,14,17]],arp:false,pad:'sine',drum:0,bass:true},
  battle:{bpm:118,root:57,prog:[[0,3,7],[8,12,15],[3,7,10],[10,14,17]],arp:true,pad:'sawtooth',drum:1,bass:true},
  boss:{bpm:132,root:52,prog:[[0,3,7],[1,5,8],[0,3,7],[10,13,17]],arp:true,pad:'sawtooth',drum:2,bass:true}};
 let cur=null,pendingMusic=null,timer=null,step=0,nextT=0,musGain=null;
 const mtof=m=>440*Math.pow(2,(m-69)/12);
 function music(name){pendingMusic=name;if(!ctx||!started)return;if(cur===name)return;cur=name;
  if(musGain){const g=musGain;g.gain.setTargetAtTime(0,now(),.6);setTimeout(()=>g.disconnect(),3000)}
  clearInterval(timer);if(!name||!THEMES[name])return;musGain=ctx.createGain();musGain.gain.value=0;musGain.gain.setTargetAtTime(1,now(),1.2);musGain.connect(musBus);
  const th=THEMES[name];step=0;nextT=now()+.1;const spb=60/th.bpm/2;// croches
  timer=setInterval(()=>{while(nextT<now()+.3){sched(th,step,nextT,spb);step++;nextT+=spb}},60)}
 function mtone(f,t,dur,{type='sine',vol=.05,a=.02,wet=.4}={}){const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+a);g.gain.exponentialRampToValueAtTime(.0006,t+dur);
  const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=type==='sawtooth'?1400:3000;o.connect(lp);lp.connect(g);g.connect(musGain);const w=ctx.createGain();w.gain.value=wet;g.connect(w);w.connect(rev);o.start(t);o.stop(t+dur+.05)}
 function sched(th,s,t,spb){const bar=Math.floor(s/8)%th.prog.length,ch=th.prog[bar],st=s%8;
  if(st===0){ch.forEach(n=>{mtone(mtof(th.root+n),t,spb*8.5,{type:th.pad,vol:th.pad==='sawtooth'?.018:.035,a:spb*2,wet:.6});mtone(mtof(th.root+n)*1.003,t,spb*8.5,{type:'sine',vol:.02,a:spb*2,wet:.6})});
   if(th.bass)mtone(mtof(th.root+ch[0]-12),t,spb*7,{type:'triangle',vol:.07,a:.02,wet:.1})}
  if(th.bass&&th.drum&&st===4)mtone(mtof(th.root+ch[0]-12),t,spb*3,{type:'triangle',vol:.06,wet:.1});
  if(th.arp&&(th.drum||st%2===0)){const n=ch[(st+Math.floor(st/3))%ch.length]+12*(st%4===3?1:0);mtone(mtof(th.root+12+n),t,spb*(th.drum?1.4:3),{type:'triangle',vol:th.drum?.025:.03,a:.005,wet:.5})}
  if(th.drum){if(st===0||st===4||(th.drum===2&&st===6)){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(110,t);o.frequency.exponentialRampToValueAtTime(40,t+.15);g.gain.setValueAtTime(.22,t);g.gain.exponentialRampToValueAtTime(.001,t+.25);o.connect(g);g.connect(musGain);o.start(t);o.stop(t+.3)}
   if(st===2||st===6){const s2=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s2.buffer=noiseBuf;f.type='highpass';f.frequency.value=6000;g.gain.setValueAtTime(.05,t);g.gain.exponentialRampToValueAtTime(.001,t+.06);s2.connect(f);f.connect(g);g.connect(musGain);s2.start(t,Math.random());s2.stop(t+.08)}
   if(th.drum===2&&st===4){const s2=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s2.buffer=noiseBuf;f.type='bandpass';f.frequency.value=1800;g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.001,t+.15);s2.connect(f);f.connect(g);g.connect(musGain);s2.start(t,Math.random());s2.stop(t+.18)}}}

 // ---- vrais enregistrements (ElevenLabs) : priorité aux fichiers snd/, la synthèse reste en secours ----
 const SMP={ult_guerrier:1,ult_gardien:1,ult_mage:1,ult_archer:1,ult_assassin:1,ult_soigneur:1,ult_barde:1,ult_invocateur:1,
  swing:4,sword:4,sword_crit:4,blade:4,bow:4,arrow_hit:4,hit:4,zap:4,explode:4,heal:4,shield:4,growl:4,roar:4,mdeath:4,mdeath_boss:4,hdeath:4,
  chest_open:4,success:1,cast_feu:4,cast_eau:4,cast_nature:4,cast_lumiere:4,cast_ombre:4,imp_feu:4,imp_eau:4,imp_nature:4,imp_lumiere:4,imp_ombre:4};
 const BUF={};let smpLoading=false;
 function smpLoad(){if(smpLoading||!ctx)return;smpLoading=true;
  for(const k in SMP){const n=SMP[k];BUF[k]=[];for(let i=1;i<=n;i++){const f=n>1?`snd/${k}_${i}.mp3`:`snd/${k}.mp3`;
   fetch(f).then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(ab=>new Promise((ok,ko)=>ctx.decodeAudioData(ab,ok,ko))).then(b=>BUF[k].push(b)).catch(()=>{})}}}
 const lastV={};
 function smp(k,{vol=1,rate=0,wet=.12}={}){const L=BUF[k];if(!L||!L.length)return false;
  let i=Math.floor(Math.random()*L.length);if(L.length>1&&i===lastV[k])i=(i+1)%L.length;lastV[k]=i;
  const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=L[i];s.playbackRate.value=1+(rate?R(-rate,rate):0);g.gain.value=vol;s.connect(g);out(g,wet);s.start();return true}
 const syn={...S};
 const ELK=el=>({feu:1,eau:1,nature:1,lumiere:1,ombre:1}[el]?el:'lumiere');
 Object.assign(S,{
  swing(){if(!thr('s_swing',50))return;smp('swing',{vol:.7,rate:.06})||syn.swing()},
  sword(crit){if(!thr('s_sword',45))return;smp(crit?'sword_crit':'sword',{vol:crit?1:.8,rate:.05})||syn.sword(crit)},
  blade(){if(!thr('s_blade',45))return;smp('blade',{vol:.8,rate:.06})||syn.blade()},
  bow(){if(!thr('s_bow',50))return;smp('bow',{vol:.75,rate:.05})||syn.bow()},
  arrowHit(){if(!thr('s_arrowHit',45))return;smp('arrow_hit',{vol:.75,rate:.06})||syn.arrowHit()},
  hit(crit){if(!thr('s_hit',35))return;smp('hit',{vol:crit?1:.75,rate:.07})||syn.hit(crit)},
  cast(el){if(!thr('s_cast'+el,80))return;smp('cast_'+ELK(el),{vol:.75,rate:.05})||syn.cast(el)},
  impact(el,crit){if(!thr('s_imp'+el,60))return;smp('imp_'+ELK(el),{vol:crit?1:.8,rate:.06})||syn.impact(el,crit)},
  zap(){if(!thr('s_zap',60))return;smp('zap',{vol:.85,rate:.05})||syn.zap()},
  explode(){if(!thr('s_explode',90))return;smp('explode',{vol:.9,rate:.05,wet:.2})||syn.explode()},
  heal(){if(!thr('s_heal',220))return;smp('heal',{vol:.7,wet:.25})||syn.heal()},
  shield(){if(!thr('s_shield',150))return;smp('shield',{vol:.75,wet:.2})||syn.shield()},
  growl(boss){if(!thr('s_growl',300))return;smp(boss?'roar':'growl',{vol:boss?.8:.6,rate:.08})||syn.growl(boss)},
  roar(){if(!thr('s_roar',800))return;smp('roar',{vol:1,wet:.25})||syn.roar()},
  mdeath(boss){if(!thr('s_mdeath',120))return;smp(boss?'mdeath_boss':'mdeath',{vol:boss?1:.75,rate:boss?0:.06,wet:.2})||syn.mdeath(boss)},
  hdeath(){if(!thr('s_hdeath',150))return;smp('hdeath',{vol:.85})||syn.hdeath()},
  ult(el,cls){if(cls&&smp('ult_'+cls,{vol:1,wet:.2}))return;syn.ult(el)},
  chest(){if(!thr('s_chest',300))return;smp('chest_open',{vol:.9,wet:.15})||syn.chest()},
  success(){if(!thr('s_success',1500))return;smp('success',{vol:.85,wet:.2})||syn.victory()}
 });
 // ---- réglages ----
 S.music=music;
 S.setVol=(k,v)=>{V[k]=v;savePref();if(!ctx)return;if(k==='sfx')sfxBus.gain.value=v;if(k==='mus')musBus.gain.value=v*1.9};
 S.toggle=on=>{V.on=on??!V.on;savePref();if(ctx)master.gain.setTargetAtTime(V.on?1:0,now(),.05);return V.on};
 S.prefs=()=>({...V});
 S.__rec=()=>{init();const d=ctx.createMediaStreamDestination();master.connect(d);return d.stream};
 const wrap={};for(const k in S)wrap[k]=(...a)=>{try{if(k==='music'||k==='setVol'||k==='toggle'||k==='prefs'||k==='__rec')return S[k](...a);if(!ctx||!V.on||ctx.state!=='running')return;return S[k](...a)}catch(e){}};
 window.SFX=wrap;
})();
