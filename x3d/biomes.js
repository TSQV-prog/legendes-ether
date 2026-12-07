// Légendes d'Éther — biomes 3D : une ambiance par région (ciel, lumière, sol, eau, décor, particules)
import * as THREE from 'three';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const v3=a=>`vec3(${a.map(x=>(+x).toFixed(3)).join(',')})`;

/* Les couleurs « [r,g,b] » sont injectées telles quelles dans les shaders (espace linéaire). */
const FORET={
 name:'forêt',
 sky:{top:[.16,.44,.86],mid:[.42,.68,.95],hor:[.84,.92,.98],m1:[.55,.7,.86],m2a:[.36,.56,.62],m2b:[.5,.68,.8],below:[.62,.78,.82],sun:[1,.9,.7],cloud:[1,1,1],cshade:[.72,.8,.92],clouds:1,mount:1,sea:0},
 fog:[0xa8cde6,30,105],
 light:{hs:0xb8d6ff,hg:0x58743a,hi:1.25,sc:0xfff0d2,si:2.55,fc:0x9fc6ff,fi:.55,exp:1},
 ground:{g0:[.08,.24,.06],g1:[.22,.46,.08],gy:[.42,.55,.1],d0:[.42,.27,.13],d1:[.6,.43,.24],de:[.34,.29,.15]},
 water:{deep:[.008,.07,.16],sh:[.05,.3,.3],foam:[.8,.9,.95],hl:[.6,.8,.9],a:.88},
 blades:{b0:[.05,.17,.05],b1:[.1,.26,.06],m0:[.14,.38,.07],m1:[.26,.52,.08],t0:[.4,.66,.1],t1:[.56,.76,.14],ty:[.86,.84,.38],tf:[.9,.86,.5],em:[.08,.11,.02],lawn:1,tall:1,edge:1},
 flowers:{n:1500,cols:[0xffffff,0xfff27a,0xffffff,0xc9b2ff,0x9fd8ff]},
 pebble:[1.02,1,.92],slab:[1,.95,.86],slabs:60,ferns:1,fernHue:[.22,.28],
 trees:{n:1,tint:null},bush:{n:1,tint:null},rocks:{n:1,tint:null},mush:{n:1,em:0x6a3cff},logs:1,arches:[10],archTint:null,
 shafts:{n:10,col:0xfff0c8},amb:[{k:'fly',n:135,c:[.75,1,.35]},{k:'leaf',n:45}],runes:0x7dffb0,
 props:[],crack:null,
 mon:{},boss:{type:'boss',scale:1,sp:{n:'🌿 Racines furieuses',c:0x3aff6a,c2:0x7a5a2a,thorns:1}}};

const mk=o=>{const b=JSON.parse(JSON.stringify(FORET));for(const k in o){if(o[k]&&typeof o[k]==='object'&&!Array.isArray(o[k])&&b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k]))Object.assign(b[k],o[k]);else b[k]=o[k]}return b};

export const BIOMES={
 foret:FORET,
 // Village des Lanternes : fin d'après-midi dorée, ruelles pavées, lanternes et maisons à colombages
 village:mk({name:'village',
  sky:{top:[.14,.22,.55],mid:[.62,.5,.62],hor:[1,.74,.5],m1:[.62,.5,.58],m2a:[.38,.32,.42],m2b:[.6,.46,.5],below:[.8,.6,.5],sun:[1,.7,.4],cloud:[1,.86,.74],cshade:[.72,.52,.6]},
  fog:[0xe0a888,26,100],
  light:{hs:0xffd0a8,hg:0x6a5030,hi:1.15,sc:0xffc890,si:2.4,fc:0xa898ff,fi:.5,exp:1},
  ground:{g0:[.14,.24,.06],g1:[.34,.46,.12],gy:[.62,.5,.16],d0:[.34,.32,.3],d1:[.5,.47,.42],de:[.32,.28,.24]},
  water:{deep:[.02,.08,.12],sh:[.1,.32,.3],foam:[1,.9,.8],hl:[1,.8,.55],a:.9},
  blades:{b0:[.06,.15,.04],b1:[.12,.22,.05],m0:[.2,.34,.07],m1:[.36,.46,.1],t0:[.6,.6,.18],t1:[.78,.66,.22],ty:[.95,.7,.3],tf:[1,.85,.5],em:[.12,.08,.02],lawn:.8,tall:.6,edge:.6},
  flowers:{n:1100,cols:[0xffb070,0xfff27a,0xff8aa8,0xffffff,0xffd0e0]},
  pebble:[.95,.92,.9],slab:[1.25,1.2,1.12],slabs:300,ferns:.4,fernHue:[.12,.2],
  treeOff:8,trees:{n:.6,tint:0xffb070},bush:{n:.9,tint:0xc8d080},rocks:{n:.4,tint:null},mush:{n:0,em:0},logs:.2,arches:[10,40],archTint:0xffd8b0,
  shafts:{n:10,col:0xffc890},amb:[{k:'ember',n:70,c:[1,.7,.3],up:.25},{k:'leaf',n:40}],runes:0xffc860,
  props:[{k:'lantern',n:26},{k:'house',n:30},{k:'fence',n:40},{k:'skyl',n:22}],
  mon:{golem:0xd8c0a0,beast:0xc89070,plant:0xd0b080},
  boss:{type:'spirit',scale:2.6,col:0xffa040,sp:{n:'🏮 Pluie de lanternes',c:0xffa040,c2:0xffe0a0}}}),
 // Jungle Murmurante : moiteur, brume verte, végétation dense, champignons luminescents
 jungle:mk({name:'jungle',
  sky:{top:[.12,.36,.4],mid:[.36,.6,.52],hor:[.7,.84,.72],m1:[.4,.6,.5],m2a:[.12,.32,.22],m2b:[.3,.5,.4],below:[.4,.6,.5],sun:[1,.95,.75],cloud:[.92,1,.95],cshade:[.6,.74,.68]},
  fog:[0x6f9a7a,16,78],
  light:{hs:0xa8e0c0,hg:0x2a4a20,hi:1.2,sc:0xfff0c0,si:2.1,fc:0x80e0c0,fi:.5,exp:1},
  ground:{g0:[.03,.13,.04],g1:[.09,.3,.07],gy:[.2,.4,.08],d0:[.22,.15,.09],d1:[.34,.24,.13],de:[.16,.15,.08]},
  water:{deep:[.01,.06,.04],sh:[.06,.22,.12],foam:[.6,.85,.7],hl:[.5,.9,.7],a:.92},
  blades:{b0:[.02,.1,.03],b1:[.05,.18,.04],m0:[.08,.3,.06],m1:[.16,.44,.08],t0:[.26,.6,.1],t1:[.38,.7,.14],ty:[.5,.8,.3],tf:[.9,.5,.9],em:[.03,.1,.04],lawn:1.1,tall:1.6,edge:1.3},
  flowers:{n:1300,cols:[0xff60c0,0xb070ff,0xff9040,0x60ffd0,0xffffff]},
  pebble:[.8,.85,.75],slab:[.7,.8,.7],slabs:25,ferns:2.2,fernHue:[.25,.34],
  trees:{n:1.7,tint:0x9ad890},bush:{n:1.6,tint:0x80c080},rocks:{n:.8,tint:0x90b090},mush:{n:3,em:0xb04dff},logs:1.6,arches:[22],archTint:0x8aa888,
  shafts:{n:16,col:0xd8ffc0},amb:[{k:'fly',n:150,c:[.4,1,.6]},{k:'fly',n:70,c:[.8,.4,1]},{k:'leaf',n:40}],runes:0xb06bff,
  props:[{k:'palm',n:24},{k:'vine',n:40}],
  mon:{golem:0x80a070,beast:0x506048,plant:0x90a0ff},
  boss:{type:'boss',scale:1,tint:0xa070c0,sp:{n:'🐍 Étreinte des lianes',c:0xb04dff,c2:0x2a5a20,thorns:1}}}),
 // Désert d'Ambre : grand soleil, dunes, ruines de grès, cactus, oasis
 desert:mk({name:'désert',
  sky:{top:[.2,.46,.86],mid:[.55,.72,.92],hor:[1,.88,.7],m1:[.92,.72,.52],m2a:[.78,.52,.32],m2b:[.9,.68,.46],below:[.95,.8,.6],sun:[1,.92,.75],cloud:[1,.98,.94],cshade:[.86,.82,.8],clouds:.35},
  fog:[0xf0d6a8,30,140],
  light:{hs:0xffe8c8,hg:0xa07040,hi:1.1,sc:0xfff0d0,si:3.1,fc:0xa8c8ff,fi:.45,exp:1.02},
  ground:{g0:[.62,.44,.24],g1:[.82,.63,.38],gy:[.9,.72,.42],d0:[.52,.37,.22],d1:[.66,.5,.32],de:[.6,.42,.24]},
  water:{deep:[.0,.18,.26],sh:[.1,.6,.55],foam:[1,.98,.9],hl:[.8,1,1],a:.92},
  blades:{b0:[.3,.24,.1],b1:[.4,.32,.14],m0:[.52,.44,.2],m1:[.62,.52,.24],t0:[.76,.66,.36],t1:[.86,.74,.42],ty:[.95,.85,.55],tf:[.95,.85,.55],em:[.06,.05,.02],lawn:.05,tall:.12,edge:.1},
  flowers:{n:120,cols:[0xff6040,0xffd040,0xff90b0,0xffffff,0xffa040]},
  pebble:[1.25,1.02,.8],slab:[1.4,1.15,.85],slabs:40,ferns:0,fernHue:[.1,.14],
  trees:{n:0,tint:null},bush:{n:.25,tint:0xc8b070},rocks:{n:2.4,tint:0xe8a060},mush:{n:0,em:0},logs:0,arches:[12,30,48,62],archTint:0xf0b070,
  shafts:{n:0,col:0xffffff},amb:[{k:'dust',n:60,c:[.9,.62,.32]}],runes:0xff9a40,
  props:[{k:'cactus',n:40},{k:'palm',n:12,oasis:1},{k:'obelisk',n:6}],
  mon:{golem:0xffc078,beast:0xe0b080,plant:0xc0d070},
  boss:{type:'golem',scale:2.3,tint:0xffb060,em:0x502000,sp:{n:'🏜️ Tempête de sable',c:0xffb040,c2:0xc09050}}}),
 // Lagon de Cristal : sable blanc, eau turquoise, palmiers et cristaux
 lagon:mk({name:'lagon',
  sky:{top:[.06,.4,.9],mid:[.3,.7,1],hor:[.8,.96,1],m1:[.5,.8,.9],m2a:[.2,.5,.45],m2b:[.4,.7,.7],below:[.3,.8,.85],sun:[1,.95,.85],cloud:[1,1,1],cshade:[.7,.85,.95]},
  fog:[0xa6e0f0,30,110],
  light:{hs:0xc0f0ff,hg:0x80a080,hi:1.15,sc:0xfff6e0,si:2.4,fc:0x80d8ff,fi:.6,exp:1},
  ground:{g0:[.5,.46,.34],g1:[.66,.6,.45],gy:[.24,.46,.2],d0:[.44,.4,.3],d1:[.58,.54,.42],de:[.4,.48,.34]},
  water:{deep:[.0,.2,.36],sh:[.1,.75,.75],foam:[1,1,1],hl:[.8,1,1],a:.9,big:1},
  blades:{b0:[.08,.24,.1],b1:[.14,.34,.12],m0:[.2,.48,.16],m1:[.3,.6,.2],t0:[.5,.8,.3],t1:[.62,.86,.36],ty:[.8,.95,.6],tf:[1,1,1],em:[.06,.1,.06],lawn:.3,tall:.35,edge:.3},
  flowers:{n:500,cols:[0xff80c0,0xffffff,0xffe060,0x80ffff,0xff9060]},
  pebble:[1.3,1.25,1.2],slab:[1.2,1.3,1.35],slabs:30,ferns:.3,fernHue:[.28,.36],
  trees:{n:0,tint:null},bush:{n:.8,tint:0x90e0a0},rocks:{n:1,tint:0x90c0d8},mush:{n:0,em:0},logs:.2,arches:[],archTint:null,
  shafts:{n:6,col:0xc0ffff},amb:[{k:'bubble',n:90,c:[.6,1,1]},{k:'spark',n:60,c:[.7,1,1]}],runes:0x5fd0ff,
  props:[{k:'palm',n:34},{k:'crystal',n:30,col:0x5ff0ff},{k:'shell',n:30}],
  mon:{golem:0x80d0ff,beast:0x70c0d0,plant:0x80ffe0},
  boss:{type:'beast',scale:2.8,tint:0x40a0c0,em:0x003040,sp:{n:'🌊 Raz-de-marée',c:0x5fd0ff,c2:0xc0ffff}}}),
 // Citadelle des Nuées : marbre blanc au-dessus d'une mer de nuages, colonnes et or
 nuees:mk({name:'nuées',
  sky:{top:[.1,.3,.78],mid:[.45,.66,.98],hor:[.96,.97,1],m1:[.9,.92,.98],m2a:[.8,.84,.95],m2b:[.92,.94,1],below:[.98,.98,1],sun:[1,.95,.8],cloud:[1,1,1],cshade:[.78,.82,.95],mount:0,sea:1},
  fog:[0xe8eef8,30,120],
  light:{hs:0xf0f4ff,hg:0xb0a890,hi:1.35,sc:0xfff4dc,si:2.6,fc:0xc0d8ff,fi:.6,exp:1},
  ground:{g0:[.6,.64,.6],g1:[.78,.82,.76],gy:[.46,.62,.34],d0:[.72,.7,.66],d1:[.9,.88,.84],de:[.7,.66,.55]},
  water:{deep:[.3,.5,.8],sh:[.7,.85,1],foam:[1,1,1],hl:[1,1,1],a:.75},
  blades:{b0:[.16,.3,.14],b1:[.24,.4,.18],m0:[.34,.54,.24],m1:[.46,.66,.3],t0:[.7,.86,.5],t1:[.82,.92,.6],ty:[1,.96,.8],tf:[1,1,1],em:[.1,.12,.08],lawn:.35,tall:.25,edge:.3},
  flowers:{n:700,cols:[0xffffff,0xfff0a0,0xffd8f0,0xd0e8ff,0xffffff]},
  pebble:[1.4,1.4,1.45],slab:[1.6,1.55,1.45],slabs:160,ferns:0,fernHue:[.2,.3],
  trees:{n:0,tint:null},bush:{n:.5,tint:0xe0f0d0},rocks:{n:.6,tint:0xe0e4f0},mush:{n:0,em:0},logs:0,arches:[10,28,46,62],archTint:0xffffff,
  shafts:{n:14,col:0xfff4d0},amb:[{k:'spark',n:110,c:[1,.9,.5]},{k:'feather',n:40}],runes:0xffe27a,
  props:[{k:'pillar',n:40},{k:'crystal',n:16,col:0xffe080}],
  mon:{golem:0xf0f0ff,beast:0xe0e8ff,plant:0xfff0c0},
  boss:{type:'spirit',scale:3,col:0x6f8cff,sp:{n:'⚡ Colère des tempêtes',c:0x9fdcff,c2:0xffffff,bolt:1}}}),
 // Faille Écarlate : obsidienne, ciel de braise, lave dans les fissures
 faille:mk({name:'faille',
  sky:{top:[.12,.02,.03],mid:[.42,.08,.05],hor:[.95,.35,.12],m1:[.3,.07,.05],m2a:[.08,.02,.02],m2b:[.2,.05,.04],below:[.3,.06,.03],sun:[1,.5,.2],cloud:[.5,.18,.12],cshade:[.2,.05,.05],clouds:.8},
  fog:[0x6a2416,22,95],
  light:{hs:0xffa080,hg:0x502018,hi:1.5,sc:0xffa070,si:2.7,fc:0xff6040,fi:.6,exp:1.15},
  ground:{g0:[.1,.07,.07],g1:[.2,.13,.11],gy:[.3,.12,.06],d0:[.24,.17,.13],d1:[.34,.24,.18],de:[.16,.11,.09]},
  water:{deep:[1.1,.22,.02],sh:[1.5,.5,.06],foam:[.7,.14,.03],hl:[1.6,1,.3],a:1,lava:1},
  blades:{b0:[.04,.03,.03],b1:[.07,.05,.04],m0:[.12,.07,.05],m1:[.18,.1,.06],t0:[.3,.14,.06],t1:[.4,.18,.08],ty:[.6,.25,.08],tf:[1,.4,.1],em:[.15,.03,0],lawn:.08,tall:.12,edge:.1},
  flowers:{n:200,cols:[0xff4020,0xff8020,0xffd040,0xff2040,0xff6020]},
  pebble:[.35,.3,.3],slab:[.45,.35,.32],slabs:40,ferns:0,fernHue:[.0,.05],
  trees:{n:.5,tint:0x281812},bush:{n:.2,tint:0x401818},rocks:{n:2.2,tint:0x4a3434},mush:{n:0,em:0},logs:.6,arches:[24,52],archTint:0x5a3030,
  shafts:{n:0,col:0xff6030},amb:[{k:'ember',n:200,c:[1,.45,.1],up:1},{k:'ash',n:60}],runes:0xff3030,
  props:[{k:'crystal',n:40,col:0xff3a20},{k:'spike',n:30}],crack:[1.6,.34,.04],
  mon:{golem:0x504040,beast:0x3a2020,plant:0x803030},
  boss:{type:'beast',scale:3.1,tint:0x301010,em:0x601000,sp:{n:'🔥 Souffle de la Faille',c:0xff5020,c2:0xffc040}}})
};

/* ---------- décors procéduraux ---------- */
const std=(c,o={})=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.8},o));
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
let _palmLeaf=null;
function palmLeafTex(){return _palmLeaf||(_palmLeaf=canvasTex(64,256,(g,w,h)=>{g.strokeStyle='#5a6a20';g.lineWidth=3;g.beginPath();g.moveTo(32,h);g.lineTo(32,0);g.stroke();
 for(let y=h-6;y>4;y-=6){const t=1-y/h,L=26*Math.sin(Math.min(1,t*1.2)*Math.PI*.9)+4;for(const s of [-1,1]){const gr=g.createLinearGradient(32,y,32+s*L,y-10);gr.addColorStop(0,'#2f6a1a');gr.addColorStop(1,'#9fd04a');g.strokeStyle=gr;g.lineWidth=3.2;g.beginPath();g.moveTo(32,y);g.quadraticCurveTo(32+s*L*.5,y-3,32+s*L,y-11);g.stroke()}}}))}
export function makeProp(kind,o={}){const g=new THREE.Group();const rnd=(a,b)=>a+Math.random()*(b-a);
 if(kind==='lantern'){const wood=std(0x4a2c18);const pole=new THREE.Mesh(new THREE.CylinderGeometry(.06,.08,2.8,8),wood);pole.position.y=1.4;g.add(pole);
  const arm=new THREE.Mesh(new THREE.BoxGeometry(.7,.06,.06),wood);arm.position.set(.32,2.7,0);g.add(arm);
  const col=[0xff7a30,0xffb040,0xff5050][(Math.random()*3)|0];
  const lan=new THREE.Mesh(new THREE.SphereGeometry(.24,14,10),std(col,{emissive:col,emissiveIntensity:2.2,roughness:.5}));lan.scale.y=1.3;lan.position.set(.6,2.35,0);g.add(lan);
  for(const y of [2.66,2.04]){const cap=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,.05,10),std(0x222018));cap.position.set(.6,y,0);g.add(cap)}
  g.userData.glow={pos:V(.6,2.35,0),col};g.userData.h=2.8}
 else if(kind==='skyl'){const col=0xffa040;const lan=new THREE.Mesh(new THREE.CylinderGeometry(.22,.16,.42,10),std(col,{emissive:col,emissiveIntensity:2.6}));g.add(lan);g.userData.float=1}
 else if(kind==='house'){const w=rnd(2.6,3.6),d=rnd(2.4,3.2),h=rnd(2,2.6);const wall=std([0xf0e0c0,0xe8d8b8,0xf4e8d0][(Math.random()*3)|0],{roughness:.95});const beam=std(0x4a2c18);
  const body=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),wall);body.position.y=h/2;g.add(body);
  for(const x of [-w/2,w/2])for(const z of [-d/2,d/2]){const b=new THREE.Mesh(new THREE.BoxGeometry(.14,h,.14),beam);b.position.set(x,h/2,z);g.add(b)}
  const hb=new THREE.Mesh(new THREE.BoxGeometry(w+.1,.14,d+.1),beam);hb.position.y=h*.55;g.add(hb);
  const roofC=[0x9a3a28,0x7a2e22,0x5a4a8a][(Math.random()*3)|0];const roof=new THREE.Mesh(new THREE.ConeGeometry(Math.hypot(w,d)*.62,h*.85,4),std(roofC,{roughness:.7}));roof.rotation.y=Math.PI/4;roof.scale.set(w/Math.hypot(w,d)*1.42,1,d/Math.hypot(w,d)*1.42);roof.position.y=h+h*.42;g.add(roof);
  const winM=std(0xffc070,{emissive:0xffa040,emissiveIntensity:1.8});for(const s of [-1,1]){const wd=new THREE.Mesh(new THREE.PlaneGeometry(.5,.6),winM);wd.position.set(s*w*.25,h*.68,d/2+.01);g.add(wd);const wb=wd.clone();wb.position.z=-d/2-.01;wb.rotation.y=Math.PI;g.add(wb)}
  const door=new THREE.Mesh(new THREE.PlaneGeometry(.7,1.2),std(0x3a2414));door.position.set(0,.6,d/2+.012);g.add(door);
  const ch=new THREE.Mesh(new THREE.BoxGeometry(.4,1.2,.4),std(0x6a5a50));ch.position.set(w*.25,h+h*.55,0);g.add(ch);g.userData.h=h*2}
 else if(kind==='cactus'){const m=std(0x4f7a3a,{roughness:.7});const H=rnd(1.4,3.2);const tr=new THREE.Mesh(new THREE.CapsuleGeometry(.22,H,6,10),m);tr.position.y=H/2+.1;g.add(tr);
  const na=Math.random()<.3?0:Math.random()<.5?1:2;for(let i=0;i<na;i++){const s=i?-1:1,y=rnd(H*.35,H*.65),L=rnd(.5,.9);const a1=new THREE.Mesh(new THREE.CapsuleGeometry(.14,.4,4,8),m);a1.rotation.z=s*Math.PI/2;a1.position.set(s*.35,y,0);g.add(a1);const a2=new THREE.Mesh(new THREE.CapsuleGeometry(.14,L,4,8),m);a2.position.set(s*.58,y+L/2,0);g.add(a2)}
  if(Math.random()<.4){const fl=new THREE.Mesh(new THREE.SphereGeometry(.1,8,6),std(0xff5a8a,{emissive:0x401020}));fl.position.y=H+.35;g.add(fl)}g.userData.h=H}
 else if(kind==='palm'){const trunkM=std(0x8a6a44,{roughness:.9});const H=rnd(4.5,7);const lean=rnd(.1,.35),dir=Math.random()*6.28;const N=7;let p=V(),top;
  for(let i=0;i<N;i++){const t=i/N,t1=(i+1)/N;const a=V(Math.cos(dir)*lean*H*t*t,H*t,Math.sin(dir)*lean*H*t*t),b=V(Math.cos(dir)*lean*H*t1*t1,H*t1,Math.sin(dir)*lean*H*t1*t1);
   const seg=new THREE.Mesh(new THREE.CylinderGeometry(.17-.06*t1,.2-.06*t,a.distanceTo(b)+.05,8),trunkM);seg.position.copy(a).add(b).multiplyScalar(.5);seg.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize());g.add(seg);top=b}
  const lm=new THREE.MeshStandardMaterial({map:palmLeafTex(),alphaTest:.4,side:THREE.DoubleSide,roughness:.75});
  for(let i=0;i<9;i++){const a=i/9*6.28+rnd(-.2,.2),L=rnd(2.2,3),SEG=6,W=.55;const P=[],U=[];const d=V(Math.cos(a),0,Math.sin(a)),sd=V(-d.z,0,d.x);
   const pt=(t,u)=>d.clone().multiplyScalar(L*t).add(V(0,L*(.35*t-.75*t*t),0)).addScaledVector(sd,u*W*(1-t*.6));
   for(let k=0;k<SEG;k++){const t0=k/SEG,t1=(k+1)/SEG;const q=[[pt(t0,-1),0,t0],[pt(t0,1),1,t0],[pt(t1,-1),0,t1],[pt(t1,1),1,t1]];for(const j of [0,1,2,1,3,2]){const [pp,u,t]=q[j];P.push(pp.x,pp.y,pp.z);U.push(u,t)}}
   const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));geo.computeVertexNormals();
   const leaf=new THREE.Mesh(geo,lm);leaf.position.copy(top);leaf.castShadow=true;g.add(leaf)}
  for(let i=0;i<3;i++){const c=new THREE.Mesh(new THREE.SphereGeometry(.15,8,6),std(0x5a3a1a));c.position.copy(top).add(V(rnd(-.2,.2),-.2,rnd(-.2,.2)));g.add(c)}g.userData.h=H}
 else if(kind==='crystal'){const col=o.col||0x5ff0ff;const m=new THREE.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:.9,roughness:.12,metalness:.1,transparent:true,opacity:.88});
  const n=3+(Math.random()*4|0);for(let i=0;i<n;i++){const h=rnd(.8,2.4)*(i?0.7:1);const c=new THREE.Mesh(new THREE.OctahedronGeometry(.3,0),m);c.scale.set(rnd(.6,1),h/.6,rnd(.6,1));c.position.set(rnd(-.4,.4),h*.35,rnd(-.4,.4));c.rotation.set(rnd(-.4,.4),rnd(0,6),rnd(-.4,.4));g.add(c)}
  g.userData.glow={pos:V(0,.8,0),col};g.userData.h=2}
 else if(kind==='pillar'){const mar=std(0xf4f2ee,{roughness:.45});const gold=std(0xd8b04a,{metalness:.85,roughness:.3});const broken=Math.random()<.35;const H=broken?rnd(1.5,3.5):rnd(4.5,6.5);
  const base=new THREE.Mesh(new THREE.BoxGeometry(1.1,.3,1.1),mar);base.position.y=.15;g.add(base);
  const sh=new THREE.Mesh(new THREE.CylinderGeometry(.36,.42,H,16),mar);sh.position.y=.3+H/2;g.add(sh);
  for(let i=0;i<8;i++){const a=i/8*6.28;const f=new THREE.Mesh(new THREE.BoxGeometry(.05,H*.94,.05),std(0xdcd8d0));f.position.set(Math.cos(a)*.39,.3+H/2,Math.sin(a)*.39);g.add(f)}
  if(!broken){const cap=new THREE.Mesh(new THREE.BoxGeometry(1,.3,1),gold);cap.position.y=.3+H+.15;g.add(cap)}g.userData.h=H}
 else if(kind==='obelisk'){const m=std(0xd8a060,{roughness:.85});const H=rnd(5,8);const b=new THREE.Mesh(new THREE.CylinderGeometry(.35,.6,H,4),m);b.rotation.y=Math.PI/4;b.position.y=H/2;g.add(b);
  const t=new THREE.Mesh(new THREE.ConeGeometry(.42,.8,4),std(0xffd060,{metalness:.8,roughness:.3,emissive:0x402000}));t.rotation.y=Math.PI/4;t.position.y=H+.4;g.add(t);g.userData.h=H}
 else if(kind==='spike'){const m=std(0x1a1014,{roughness:.35,metalness:.2,emissive:0x300804});const n=2+(Math.random()*3|0);for(let i=0;i<n;i++){const H=rnd(1.5,4.5);const c=new THREE.Mesh(new THREE.ConeGeometry(rnd(.25,.5),H,5),m);c.position.set(rnd(-.6,.6),H/2-.2,rnd(-.6,.6));c.rotation.set(rnd(-.35,.35),rnd(0,6),rnd(-.35,.35));g.add(c)}g.userData.h=3}
 else if(kind==='fence'){const w=std(0x6a4426,{roughness:.9});for(const x of [-1,0,1]){const p=new THREE.Mesh(new THREE.BoxGeometry(.12,.9,.12),w);p.position.set(x*.9,.45,0);g.add(p)}for(const y of [.35,.7]){const r=new THREE.Mesh(new THREE.BoxGeometry(1.95,.08,.06),w);r.position.y=y;g.add(r)}g.userData.h=.9}
 else if(kind==='shell'){const m=std([0xffe0d0,0xffc0c8,0xf0f0ff][(Math.random()*3)|0],{roughness:.4});const s=new THREE.Mesh(new THREE.SphereGeometry(.18,10,6,0,6.28,0,1.6),m);s.scale.set(1,.5,1.2);g.add(s);g.userData.h=.2}
 else if(kind==='vine'){const m=std(0x2f5a1a,{roughness:.8});const H=rnd(4,8);const v=new THREE.Mesh(new THREE.CylinderGeometry(.04,.05,H,5),m);v.position.y=H/2;g.add(v);
  for(let i=0;i<7;i++){const l=new THREE.Mesh(new THREE.SphereGeometry(.16,6,4),std(0x3a8a2a));l.scale.set(1,.4,.7);l.position.set(rnd(-.12,.12),rnd(.3,H),rnd(-.12,.12));g.add(l)}g.userData.h=H;g.userData.hang=1}
 g.traverse(m=>{if(m.isMesh){m.castShadow=kind!=='skyl'&&kind!=='shell';m.receiveShadow=true}});return g}

// Forêt d'Émeraude façon Genshin : prairie vert tendre lumineuse, arbres ronds peints (verts, jeunes pousses, cerisiers), fleurs partout
Object.assign(BIOMES.foret.trees,{n:.45,hs:1});
// arbres, buissons et fleurs du pack « Ultimate Stylized Nature » de Quaternius (CC0) : [modèle, poids, échelle de hauteur]
BIOMES.foret.qn={trees:[['PineTree_1',3,1.05],['PineTree_3',2,.95],['NormalTree_5',2,.8],['NormalTree_3',2,.85],['MapleTree_4',1,.8]],bush:[['Bush_Flowers',2,1],['Bush_Large_Flowers',1,1.3]],fl:[['Flower_3_Clump',1,1],['Flower_4_Clump',1,1]]};
Object.assign(BIOMES.foret.bush,{n:1.1,bright:1.35,mix:.95,pal:[0x7fd65a,0x95e06a,0x6cc85a,0xa8e878,0x7fd65a,0x8ee070]});
Object.assign(BIOMES.foret.flowers,{n:3200,cols:[0xffffff,0xfff27a,0xffb0d8,0xb8d8ff,0xffffff,0xffd36a,0xff8fa8]});
Object.assign(BIOMES.foret.ground,{g0:[.16,.42,.1],g1:[.36,.66,.16],gy:[.62,.78,.22]});
Object.assign(BIOMES.foret.blades,{b0:[.1,.3,.06],b1:[.18,.44,.08],m0:[.26,.56,.1],m1:[.4,.7,.14],t0:[.56,.82,.2],t1:[.7,.9,.3],ty:[.92,.92,.5],tf:[.96,.94,.6]});
Object.assign(BIOMES.foret.mush,{n:.35});
BIOMES.foret.fog=[0xbfe0f4,38,130];
Object.assign(BIOMES.foret.light,{hs:0xcfe6ff,hg:0x7aa04a,hi:1.45,sc:0xfff2d8,si:2.7});
