// Légendes d'Éther — biomes 3D : une ambiance par région (ciel, lumière, sol, eau, décor, particules)
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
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
 pebble:[1.02,1,.92],slab:[1,.95,.86],slabs:60,ferns:1,fernHue:[.22,.28],painted:null,paintTint:[1,1,1],
 trees:{n:1,tint:null},bush:{n:1,tint:null},rocks:{n:1,tint:null},mush:{n:1,em:0x6a3cff},logs:1,arches:[10],archTint:null,
 shafts:{n:10,col:0xfff0c8},amb:[{k:'fly',n:135,c:[.75,1,.35]},{k:'leaf',n:45}],runes:0x7dffb0,
 props:[],crack:null,
 mon:{},boss:{type:'boss',scale:1,sp:{n:'🌿 Racines furieuses',c:0x3aff6a,c2:0x7a5a2a,thorns:1}}};

const mk=o=>{const b=JSON.parse(JSON.stringify(FORET));for(const k in o){if(o[k]&&typeof o[k]==='object'&&!Array.isArray(o[k])&&b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k]))Object.assign(b[k],o[k]);else b[k]=o[k]}return b};

/* essai déc. 2026 : la forêt reçoit un sol peint à la main */
const FORET2=mk({painted:'foret',paintTint:[.92,1,.9],dirtTint:[.78,.7,.6],slabs:0,sat:1.08,
 blades:{b0:[.03,.11,.04],b1:[.06,.17,.05],m0:[.09,.25,.06],m1:[.16,.36,.07],t0:[.2,.4,.08],t1:[.28,.48,.1],ty:[.42,.52,.16],tf:[.55,.58,.28],em:[.02,.04,.01],lawn:0,tall:0,edge:1},
 trees:{n:1,tint:null}});
export const BIOMES={
 foret:FORET2,
 // Village des Lanternes : fin d'après-midi dorée, ruelles pavées, lanternes et maisons à colombages
 village:mk({name:'village',flat:.92,painted:'village',paintTint:[.6,.74,.54],dirtTint:[.92,.88,.84],sat:1.05,
  sky:{top:[.14,.22,.55],mid:[.62,.5,.62],hor:[1,.74,.5],m1:[.62,.5,.58],m2a:[.38,.32,.42],m2b:[.6,.46,.5],below:[.8,.6,.5],sun:[1,.7,.4],cloud:[1,.86,.74],cshade:[.72,.52,.6]},
  fog:[0xe0a888,26,100],
  light:{hs:0xffd0a8,hg:0x6a5030,hi:1.15,sc:0xffc890,si:2.4,fc:0xa898ff,fi:.5,exp:1},
  ground:{g0:[.2,.17,.12],g1:[.3,.26,.19],gy:[.22,.28,.1],d0:[.36,.34,.31],d1:[.52,.49,.44],de:[.26,.23,.19]},cobble:0,
  water:{deep:[.02,.08,.12],sh:[.1,.32,.3],foam:[1,.9,.8],hl:[1,.8,.55],a:.9},
  blades:{b0:[.06,.15,.04],b1:[.12,.22,.05],m0:[.2,.34,.07],m1:[.36,.46,.1],t0:[.6,.6,.18],t1:[.78,.66,.22],ty:[.95,.7,.3],tf:[1,.85,.5],em:[.12,.08,.02],lawn:.12,tall:.04,edge:.22},
  flowers:{n:140,cols:[0xffb070,0xfff27a,0xff8aa8,0xffffff,0xffd0e0]},
  pebble:[.95,.92,.9],slab:[1.25,1.2,1.12],slabs:0,ferns:0,fernHue:[.12,.2],
  treeOff:7,trees:{n:.55,tint:null},bush:{n:0,tint:0x9ab070},rocks:{n:.15,tint:null},mush:{n:0,em:0},logs:0,arches:[],archTint:0xffd8b0,
  shafts:{n:10,col:0xffc890},amb:[{k:'ember',n:70,c:[1,.7,.3],up:.25},{k:'leaf',n:12}],runes:0xffc860,
  props:[{k:'lantern',n:26},{k:'house',n:9,near:1},{k:'fields',n:16},{k:'house',n:8,far:1},{k:'skyl',n:22},{k:'street',n:24}],streetKinds:['cart','woodpile','sign','bench','well','planter'],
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
export function makeProp(kind,o={}){if(['barrels','crates','well','stall','planter','cart','hay','hayroll','bench','sign','woodpile'].includes(kind))return makeStreet(kind,o.seed??((Math.random()*1e5)|0));const g=new THREE.Group();const rnd=(a,b)=>a+Math.random()*(b-a);
 if(kind==='lantern'){const wood=std(0x4a2c18);const pole=new THREE.Mesh(new THREE.CylinderGeometry(.06,.08,2.8,8),wood);pole.position.y=1.4;g.add(pole);
  const arm=new THREE.Mesh(new THREE.BoxGeometry(.7,.06,.06),wood);arm.position.set(.32,2.7,0);g.add(arm);
  const col=[0xff7a30,0xffb040,0xff5050][(Math.random()*3)|0];
  const lan=new THREE.Mesh(new THREE.SphereGeometry(.24,14,10),std(col,{emissive:col,emissiveIntensity:2.2,roughness:.5}));lan.scale.y=1.3;lan.position.set(.6,2.35,0);g.add(lan);
  for(const y of [2.66,2.04]){const cap=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,.05,10),std(0x222018));cap.position.set(.6,y,0);g.add(cap)}
  g.userData.glow={pos:V(.6,2.35,0),col};g.userData.h=2.8}
 else if(kind==='skyl'){const col=0xffa040;const lan=new THREE.Mesh(new THREE.CylinderGeometry(.22,.16,.42,10),std(col,{emissive:col,emissiveIntensity:2.6}));g.add(lan);g.userData.float=1}
 else if(kind==='house'){const hg=makeHouse(o.seed??((Math.random()*1e6)|0),o.fancy);while(hg.children.length)g.add(hg.children[0]);g.userData=hg.userData}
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
BIOMES.village.qn={trees:[['NormalTree_3',3,.75],['NormalTree_5',3,.7],['MapleTree_4',2,.7],['PineTree_1',1,.9]],bush:[['Bush_Flowers',2,1],['Bush_Large_Flowers',1,1.2]],fl:[['Flower_3_Clump',1,1],['Flower_4_Clump',1,1]]};
BIOMES.foret.qn={trees:[['PineTree_1',3,1.05],['PineTree_3',2,.95],['NormalTree_5',2,.8],['NormalTree_3',2,.85],['MapleTree_4',1,.8]],bush:[['Bush_Flowers',2,1],['Bush_Large_Flowers',1,1.3]],fl:[['Flower_3_Clump',1,1],['Flower_4_Clump',1,1]]};
Object.assign(BIOMES.foret.bush,{n:1.1,bright:1.35,mix:.95,pal:[0x7fd65a,0x95e06a,0x6cc85a,0xa8e878,0x7fd65a,0x8ee070]});
Object.assign(BIOMES.foret.flowers,{n:3200,cols:[0xffffff,0xfff27a,0xffb0d8,0xb8d8ff,0xffffff,0xffd36a,0xff8fa8]});
Object.assign(BIOMES.foret.ground,{g0:[.16,.42,.1],g1:[.36,.66,.16],gy:[.62,.78,.22]});
Object.assign(BIOMES.foret.blades,{b0:[.1,.3,.06],b1:[.18,.44,.08],m0:[.26,.56,.1],m1:[.4,.7,.14],t0:[.56,.82,.2],t1:[.7,.9,.3],ty:[.92,.92,.5],tf:[.96,.94,.6]});
Object.assign(BIOMES.foret.mush,{n:.35});
BIOMES.foret.fog=[0xbfe0f4,38,130];
Object.assign(BIOMES.foret.light,{hs:0xcfe6ff,hg:0x7aa04a,hi:1.45,sc:0xfff2d8,si:2.7});

/* ---------- maisons anciennes et variées (Village des Lanternes) ---------- */
const _tx={};
function texOnce(k,w,h,draw){if(_tx[k])return _tx[k];const t=canvasTex(w,h,draw);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return _tx[k]=t}
function grime(g,w,h){const gr=g.createLinearGradient(0,h,0,h*.55);gr.addColorStop(0,'rgba(40,28,16,.42)');gr.addColorStop(1,'rgba(40,28,16,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);
 for(let i=0;i<260;i++){g.fillStyle=`rgba(${60+Math.random()*40|0},${45+Math.random()*30|0},${30|0},${Math.random()*.08})`;const r=4+Math.random()*26;g.beginPath();g.arc(Math.random()*w,Math.random()*h,r,0,6.3);g.fill()}}
const plasterTex=i=>texOnce('pl'+i,256,256,(g,w,h)=>{const cols=['#e9dcc0','#e4cf9e','#ead2c4','#dfe0d6','#e8c9a0'];g.fillStyle=cols[i%cols.length];g.fillRect(0,0,w,h);
 for(let k=0;k<1800;k++){g.fillStyle=`rgba(${Math.random()<.5?255:90},${Math.random()<.5?240:70},${Math.random()<.5?210:50},${Math.random()*.06})`;g.fillRect(Math.random()*w,Math.random()*h,2+Math.random()*6,2+Math.random()*6)}grime(g,w,h)});
const stoneTex=i=>texOnce('st'+i,256,256,(g,w,h)=>{g.fillStyle='#4a4038';g.fillRect(0,0,w,h);let y=0;while(y<h){const rh=14+Math.random()*12;let x=-Math.random()*20;while(x<w){const rw=20+Math.random()*30;const l=i?40+Math.random()*18:46+Math.random()*16;g.fillStyle=`hsl(${28+Math.random()*16},${10+Math.random()*12}%,${l}%)`;
  g.beginPath();g.roundRect(x+2,y+2,rw-4,rh-4,5);g.fill();g.fillStyle='rgba(255,255,255,.06)';g.fillRect(x+4,y+3,rw-10,2);x+=rw}y+=rh}grime(g,w,h)});
const roofTex=i=>texOnce('rf'+i,256,256,(g,w,h)=>{const pal=[[14,55,30],[18,50,26],[210,12,32],[24,30,22]][i%4];g.fillStyle=`hsl(${pal[0]},${pal[1]}%,${pal[2]-12}%)`;g.fillRect(0,0,w,h);
 const th=i===3;for(let y=0;y<h;y+=th?6:16){for(let x=(y/16%2)*12-12;x<w;x+=th?3:24){if(th){g.strokeStyle=`hsla(${36+Math.random()*10},${40}%,${30+Math.random()*25}%,.8)`;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.random()*4-2,y+10);g.stroke();continue}
  g.fillStyle=`hsl(${pal[0]+Math.random()*8-4},${pal[1]+Math.random()*10-5}%,${pal[2]+Math.random()*14-7}%)`;g.beginPath();g.moveTo(x,y);g.lineTo(x+22,y);g.lineTo(x+22,y+12);g.quadraticCurveTo(x+11,y+18,x,y+12);g.closePath();g.fill();
  g.fillStyle='rgba(0,0,0,.25)';g.fillRect(x,y+12,22,2);if(Math.random()<.06){g.fillStyle='rgba(70,110,40,.5)';g.fillRect(x+2,y+4,10,8)}}}});
const winTex=()=>texOnce('win',64,64,(g,w,h)=>{g.fillStyle='#2a1a0e';g.fillRect(0,0,w,h);const gr=g.createRadialGradient(32,36,4,32,36,34);gr.addColorStop(0,'#ffe2a0');gr.addColorStop(1,'#d07a28');g.fillStyle=gr;g.fillRect(6,6,52,52);
 g.strokeStyle='#2a1a0e';g.lineWidth=3;for(const x of [22,42]){g.beginPath();g.moveTo(x,6);g.lineTo(x,58);g.stroke()}g.beginPath();g.moveTo(6,32);g.lineTo(58,32);g.stroke();g.lineWidth=1;g.strokeStyle='rgba(40,26,14,.6)';for(let k=-64;k<64;k+=8){g.beginPath();g.moveTo(k,0);g.lineTo(k+64,64);g.stroke();g.beginPath();g.moveTo(k+64,0);g.lineTo(k,64);g.stroke()}});
function uvBox(geo,w,h,d,s){const uv=geo.attributes.uv,n=geo.attributes.normal;for(let i=0;i<uv.count;i++){const nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i));const fw=nx>.5?d:w,fh=ny>.5?d:h;uv.setXY(i,uv.getX(i)*fw/s,uv.getY(i)*fh/s)}return geo}
export function makeHouse(seed,fancy){let a=seed*9301+49297;const R=()=>(a=(a*9301+49297)%233280)/233280;const rr=(x,y)=>x+R()*(y-x);const pick=l=>l[(R()*l.length)|0];
 const parts={};const add=(key,mat,geo,x,y,z,rx=0,ry=0,rz=0)=>{geo.rotateX(rx);geo.rotateY(ry);geo.rotateZ(rz);geo.translate(x,y,z);(parts[key]||(parts[key]={mat,geos:[]})).geos.push(geo)};
 const type=fancy?pick(['colombage','colombage','haute']):pick(['colombage','colombage','pierre','haute','echoppe']);const w=type==='haute'?rr(2.4,3):rr(3.2,4.6),d=rr(2.8,3.6),f1=type==='pierre'?rr(2.3,2.8):rr(2,2.4),floors=type==='pierre'?0:type==='haute'?2:(fancy||R()<.6?1:0),fh=rr(1.7,2.1),jet=type==='pierre'?0:rr(.18,.32);
 const pi=(seed*7)%5,si=(seed%2),ri=type==='pierre'&&R()<.45?3:pick(fancy?[0,1,2,2,3,0]:[0,1,2,0,1]);
 const M={stone:std(0xffffff,{map:(()=>{const t=stoneTex(si).clone();t.needsUpdate=true;return t})(),roughness:.95}),plaster:std(0xffffff,{map:plasterTex(pi),roughness:.95}),beam:std(pick([0x3a2414,0x4a2c18,0x2e1c10]),{roughness:.9}),
  roof:std(0xffffff,{map:roofTex(ri),roughness:.85}),wood:std(0x5a3a22,{roughness:.85}),win:std(0xffffff,{map:winTex(),emissive:0xffb050,emissiveMap:winTex(),emissiveIntensity:1.6}),iron:std(0x2a2826,{roughness:.6,metalness:.6}),flower:std(0xffffff,{vertexColors:false,color:pick([0xd8405a,0xf0a030,0xc060c0,0xf06070])})};
 M.shut=std(pick([0x2f5d4a,0x2d4f7a,0x7a2e2a,0x5a6a3a,0x3a5a6a]),{roughness:.85});M.ivy=std(0x2f5a24,{roughness:.95,vertexColors:false});M.rose=std(0xd04a6a,{roughness:.8});M.tile=std(0x8a5a3a,{roughness:.9});
 // rez-de-chaussée en pierre
 add('stone',M.stone,uvBox(new THREE.BoxGeometry(w,f1,d),w,f1,d,1.4),0,f1/2,0);
 const plinth=new THREE.BoxGeometry(w+.12,.3,d+.12);add('stone',M.stone,uvBox(plinth,w+.12,.3,d+.12,1.4),0,.15,0);
 // étages à colombages en encorbellement (légèrement de guingois : maison ancienne)
 let y=f1,W=w,D=d;const lean=rr(-.025,.025);
 for(let k=0;k<floors;k++){W+=jet*2*.6;D+=jet*2;const body=new THREE.BoxGeometry(W,fh,D);add('plaster',M.plaster,uvBox(body,W,fh,D,2.2),0,y+fh/2,0,0,0,lean*(k+1));
  add('beam',M.beam,new THREE.BoxGeometry(W+.16,.16,D+.16),0,y+.06,0);add('beam',M.beam,new THREE.BoxGeometry(W+.12,.12,D+.12),0,y+fh-.04,0);
  for(const sz of [-1,1]){const n=Math.max(2,Math.round(W/.85));for(let i=0;i<=n;i++){const x=-W/2+i*W/n;add('beam',M.beam,new THREE.BoxGeometry(.13,fh,.1),x,y+fh/2,sz*(D/2+.02));
    if(i<n&&R()<.55){const L=Math.hypot(W/n,fh*.9);const br=new THREE.BoxGeometry(.1,L,.08);add('beam',M.beam,br,x+W/n/2,y+fh/2,sz*(D/2+.03),0,0,(R()<.5?1:-1)*Math.atan2(W/n,fh*.9))}}}
  for(const sx of [-1,1]){const n=Math.max(2,Math.round(D/.85));for(let i=0;i<=n;i++){const z=-D/2+i*D/n;add('beam',M.beam,new THREE.BoxGeometry(.1,fh,.13),sx*(W/2+.02),y+fh/2,z)}}
  // corbeaux sous l'encorbellement
  for(let i=0;i<5;i++){const x=-W/2+.3+i*(W-.6)/4;for(const sz of [-1,1])add('beam',M.beam,new THREE.BoxGeometry(.12,.28,jet+.15),x,y-.1,sz*(D/2-jet*.5),sz*.5)}
  y+=fh}
 if(floors===0)y=f1;
 // toit à deux pans, pignons
 const pitch=rr(.62,.95),over=.35,run=D/2+over,rise=run*Math.tan(pitch),slope=Math.hypot(run,rise);
 for(const sz of [-1,1]){const g=new THREE.BoxGeometry(W+.6,.14,slope);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*(W+.6)/1.6,uv.getY(i)*slope/1.6);add('roof',M.roof,g,0,y+rise/2-.05,sz*(run/2-over/2+.02),sz*pitch)}
 add('beam',M.beam,new THREE.BoxGeometry(W+.7,.14,.18),0,y+rise-.02,0);
 const gab=new THREE.Shape();gab.moveTo(-D/2,0);gab.lineTo(D/2,0);gab.lineTo(0,(D/2)*Math.tan(pitch));gab.closePath();
 for(const sx of [-1,1]){const g=new THREE.ShapeGeometry(gab);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/2.2,uv.getY(i)/2.2);add(floors?'plaster':'stone',floors?M.plaster:M.stone,g,sx*(W/2+.005),y,0,0,sx*Math.PI/2);
  if(floors){add('beam',M.beam,new THREE.BoxGeometry(.1,(D/2)*Math.tan(pitch)*.9,.12),sx*(W/2+.03),y+(D/2)*Math.tan(pitch)*.45,0)}}
 // cheminée(s) en pierre
 const nc=R()<.35?2:1;for(let c=0;c<nc;c++){const cx=(c?-1:1)*W*rr(.18,.34),ch=rise+rr(.6,1.2);add('stone',M.stone,uvBox(new THREE.BoxGeometry(.5,ch,.5),.5,ch,.5,1.4),cx,y+ch/2,rr(-.2,.2));add('stone',M.stone,new THREE.BoxGeometry(.62,.12,.62),cx,y+ch,0)}
 // lucarne
 if(R()<.4&&rise>1.6){const dz=D/4;add('roof',M.roof,new THREE.BoxGeometry(.9,.1,.9),0,y+rise*.55+.45,dz+.15,.5);add('plaster',M.plaster,new THREE.BoxGeometry(.8,.7,.6),0,y+rise*.5,dz);add('win',M.win,new THREE.PlaneGeometry(.45,.45),0,y+rise*.5,dz+.31)}
 // fenêtres à petits carreaux, volets, jardinières
 const facade=(z0,face)=>{const s=face;const winRow=(yy,ww,dd,n)=>{for(let i=0;i<n;i++){const x=-ww/2+(i+.5)*ww/n+rr(-.12,.12);if(Math.abs(x)<.55&&yy<f1)continue;add('win',M.win,new THREE.PlaneGeometry(.52,.62),x,yy,s*(dd/2+.035),0,s<0?Math.PI:0);
    add('beam',M.beam,new THREE.BoxGeometry(.66,.08,.1),x,yy-.35,s*(dd/2+.06));add('beam',M.beam,new THREE.BoxGeometry(.66,.07,.08),x,yy+.35,s*(dd/2+.05));
    if(R()<(fancy?.9:.6))for(const sh of [-1,1])add(fancy?'shut':'wood',fancy?M.shut:M.wood,new THREE.BoxGeometry(.28,.64,.04),x+sh*.42,yy,s*(dd/2+.05),0,sh*s*.5);
    if(R()<(fancy?.75:.45)){add('wood',M.wood,new THREE.BoxGeometry(.62,.14,.18),x,yy-.42,s*(dd/2+.12));for(let f=0;f<4;f++){const g=new THREE.SphereGeometry(.07,6,5);add('flower',M.flower,g,x-.22+f*.15,yy-.32,s*(dd/2+.14))}}}};
  winRow(f1*.62,w,d,type==='echoppe'?1:2);let yy=f1+fh*.55,WW=w,DD=d;for(let k=0;k<floors;k++){WW+=jet*1.2;DD+=jet*2;winRow(yy,WW,DD,Math.max(2,Math.round(WW/1.3)));yy+=fh}};
 facade(0,1);facade(0,-1);
 // porte en arc, marche, lanterne, enseigne
 const door=new THREE.BoxGeometry(.85,1.5,.08);add('wood',M.wood,door,0,.85,d/2+.04);add('stone',M.stone,new THREE.BoxGeometry(1.15,.12,.5),0,.06,d/2+.25);
 add('stone',M.stone,new THREE.TorusGeometry(.48,.08,5,10,Math.PI),0,1.58,d/2+.06);add('iron',M.iron,new THREE.SphereGeometry(.05,6,5),.28,.85,d/2+.1);
 if(type==='echoppe'||R()<.35){add('iron',M.iron,new THREE.BoxGeometry(.05,.05,.7),.85,f1-.3,d/2+.35);add('wood',M.wood,new THREE.BoxGeometry(.04,.5,.6),.85,f1-.62,d/2+.4)}
 if(type==='echoppe'){const aw=new THREE.BoxGeometry(w*.9,.06,1.1);add('flower',std(pick([0xb03030,0x2a6a9a,0x8a6a20]),{roughness:.9}),aw,0,f1*.82,d/2+.5,-.35)}
 add('win',M.win,new THREE.BoxGeometry(.16,.24,.16),.38,1.5,d/2+.25);add('iron',M.iron,new THREE.BoxGeometry(.04,.04,.3),.38,1.66,d/2+.12);

 if(fancy){/* auvent de porte en tuiles, banc, lierre et rosier grimpant, tonneau de pluie */
  add('tile',M.tile,new THREE.BoxGeometry(1.4,.07,.8),0,1.92,d/2+.42,.35);for(const sx of [-1,1])add('beam',M.beam,new THREE.BoxGeometry(.08,.6,.08),sx*.6,1.65,d/2+.62,-.6);
  if(R()<.7){add('wood',M.wood,new THREE.BoxGeometry(1,.08,.32),-w/2+.75,.42,d/2+.3);for(const bx of [-.4,.4])add('wood',M.wood,new THREE.BoxGeometry(.08,.4,.28),-w/2+.75+bx,.2,d/2+.3)}
  const cx=pick([-1,1])*(w/2+.04);for(let i=0;i<22;i++){const yy=rr(.2,f1+(floors?fh*.8:0)),zz=rr(-d/2+.2,d/2-.2)*.9;const gg=new THREE.IcosahedronGeometry(rr(.16,.3),0);add('ivy',M.ivy,gg,cx,yy*(1-Math.abs(zz)/d*.6),zz)}
  for(let i=0;i<6;i++){add('rose',M.rose,new THREE.IcosahedronGeometry(.07,0),cx+Math.sign(cx)*.12,rr(.4,f1),rr(-d/2+.3,d/2-.3)*.8)}
  if(R()<.6){const bx=w/2-.45;add('wood',M.wood,new THREE.CylinderGeometry(.3,.27,.75,10),bx,.38,d/2+.35);add('iron',M.iron,new THREE.TorusGeometry(.3,.025,4,12),bx,.6,d/2+.35,Math.PI/2)}}
 const g=new THREE.Group();for(const k in parts){const p=parts[k];const geo=mergeGeometries(p.geos.map(x=>x.index?x.toNonIndexed():x),false);const m=new THREE.Mesh(geo,p.mat);m.castShadow=k!=='win'&&k!=='flower';m.receiveShadow=true;g.add(m)}
 g.userData.h=y+rise;g.userData.glow={col:0xffb060,pos:V(.38,1.5,d/2+.25)};return g}

/* ---------- mobilier de rue (village) ---------- */
const woodTex=()=>texOnce('wd',128,128,(g,w,h)=>{g.fillStyle='#6a4426';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=2){g.fillStyle=`rgba(${30+Math.random()*30|0},${18+Math.random()*16|0},8,${.15+Math.random()*.25})`;g.fillRect(0,y,w,1+Math.random()*1.5)}for(let x=0;x<w;x+=32){g.fillStyle='rgba(20,10,4,.7)';g.fillRect(x,0,2,h)}});
const awnTex=c=>texOnce('aw'+c,64,64,(g,w,h)=>{for(let x=0;x<w;x+=16){g.fillStyle=x%32?'#f0e6d0':c;g.fillRect(x,0,16,h)}grime(g,w,h)});
export function makeStreet(kind,seed=1){let a=seed*7919+13;const R=()=>(a=(a*9301+49297)%233280)/233280;const g=new THREE.Group();const wd=std(0xffffff,{map:woodTex(),roughness:.9}),iron=std(0x2a2826,{roughness:.5,metalness:.6});
 const st=std(0xffffff,{map:stoneTex(0),roughness:.95});
 if(kind==='barrels'){const n=2+(R()*2|0);for(let i=0;i<n;i++){const b=new THREE.Mesh(new THREE.CylinderGeometry(.34,.3,.8,12),wd);b.position.set(i*.62-.3,.4,R()*.3);b.castShadow=true;g.add(b);for(const y of [.15,.65]){const r=new THREE.Mesh(new THREE.TorusGeometry(.33,.025,4,14),iron);r.rotation.x=Math.PI/2;r.position.set(b.position.x,y,b.position.z);g.add(r)}}g.userData.h=.8}
 else if(kind==='crates'){const n=2+(R()*3|0);for(let i=0;i<n;i++){const s=.55+R()*.2;const c=new THREE.Mesh(new THREE.BoxGeometry(s,s,s),wd);const top=i>=2;c.position.set(top?(i-2)*.4:i*.7-.35,top?s*1.5:s/2,top?0:R()*.2);c.rotation.y=R()*.6;c.castShadow=true;g.add(c)}g.userData.h=1.2}
 else if(kind==='well'){const ring=new THREE.Mesh(new THREE.CylinderGeometry(.95,1.05,.85,16,1,true),st);ring.position.y=.42;ring.material.side=THREE.DoubleSide;g.add(ring);const rim=new THREE.Mesh(new THREE.TorusGeometry(1,.12,6,18),st);rim.rotation.x=Math.PI/2;rim.position.y=.86;g.add(rim);
  const water=new THREE.Mesh(new THREE.CircleGeometry(.92,16),std(0x1a3a4a,{roughness:.1,metalness:.3}));water.rotation.x=-Math.PI/2;water.position.y=.5;g.add(water);
  for(const s of [-1,1]){const p=new THREE.Mesh(new THREE.BoxGeometry(.14,2.1,.14),wd);p.position.set(s*.9,1.05,0);g.add(p)}const roof=new THREE.Mesh(new THREE.ConeGeometry(1.5,.9,4),std(0xffffff,{map:roofTex(0)}));roof.rotation.y=Math.PI/4;roof.position.y=2.45;roof.scale.set(1,1,.8);g.add(roof);
  const axle=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,1.8,6),wd);axle.rotation.z=Math.PI/2;axle.position.y=1.7;g.add(axle);const bk=new THREE.Mesh(new THREE.CylinderGeometry(.16,.13,.26,8),wd);bk.position.y=1.25;g.add(bk);g.traverse(o=>{if(o.isMesh)o.castShadow=true});g.userData.h=2.9}
 else if(kind==='stall'){const c=['#a83030','#2a6a9a','#8a6a20','#3a7a3a','#7a3a8a','#c06a20','#3a5a8a'][(R()*7)|0];const t=new THREE.Mesh(new THREE.BoxGeometry(2.2,.12,1),wd);t.position.y=.9;g.add(t);for(const x of [-1,1])for(const z of [-.42,.42]){const l=new THREE.Mesh(new THREE.BoxGeometry(.1,.9,.1),wd);l.position.set(x*1.02,.45,z);g.add(l)}
  for(const x of [-1,1]){const p=new THREE.Mesh(new THREE.BoxGeometry(.09,2.2,.09),wd);p.position.set(x*1.05,1.1,-.5);g.add(p)}const aw=new THREE.Mesh(new THREE.PlaneGeometry(2.4,1.4),std(0xffffff,{map:awnTex(c),side:THREE.DoubleSide,roughness:.9}));aw.position.set(0,2.05,.05);aw.rotation.x=-1.05;g.add(aw);
  const goods=[0xd04a2a,0xe0b030,0x7aa030,0xc07030];for(let i=0;i<7;i++){const f=new THREE.Mesh(i%2?new THREE.SphereGeometry(.12,8,6):new THREE.BoxGeometry(.3,.18,.24),std(goods[i%4]));f.position.set(-.85+i*.28,1.04,(R()-.5)*.4);g.add(f)}
  const bas=new THREE.Mesh(new THREE.CylinderGeometry(.28,.22,.36,10),wd);bas.position.set(1.35,.18,.4);g.add(bas);g.traverse(o=>{if(o.isMesh)o.castShadow=true});g.userData.h=2.2}
 else if(kind==='planter'){const p=new THREE.Mesh(new THREE.CylinderGeometry(.42,.32,.5,10),std(0xffffff,{map:stoneTex(1)}));p.position.y=.25;p.castShadow=true;g.add(p);
  if(R()<.5){const bush=new THREE.Mesh(new THREE.SphereGeometry(.5,10,8),std(0x3a6a2a,{roughness:.9}));bush.position.y=.85;bush.scale.y=1.25;g.add(bush)}else{const fc=[0xd8405a,0xf0a030,0xc060c0,0xffffff][(R()*4)|0];for(let i=0;i<9;i++){const l=new THREE.Mesh(new THREE.SphereGeometry(.12,6,5),std(i%3?0x3f7a2a:fc));const a2=i/9*6.28;l.position.set(Math.cos(a2)*.22,.58+(i%3)*.06,Math.sin(a2)*.22);g.add(l)}}g.userData.h=1}

 else if(kind==='cart'){/* charrette à deux roues, chargée de sacs ou de tonneaux */const bed=new THREE.Mesh(new THREE.BoxGeometry(1.3,.12,2),wd);bed.position.y=.75;g.add(bed);
  for(const x of [-.62,.62]){const sd=new THREE.Mesh(new THREE.BoxGeometry(.08,.38,2),wd);sd.position.set(x,.95,0);g.add(sd)}const bk=new THREE.Mesh(new THREE.BoxGeometry(1.3,.38,.08),wd);bk.position.set(0,.95,-.98);g.add(bk);
  for(const x of [-.78,.78]){const w=new THREE.Mesh(new THREE.TorusGeometry(.5,.07,6,16),wd);w.rotation.y=Math.PI/2;w.position.set(x,.5,.15);g.add(w);for(let k=0;k<4;k++){const sp=new THREE.Mesh(new THREE.BoxGeometry(.04,.95,.04),wd);sp.rotation.x=k*Math.PI/4;sp.position.set(x,.5,.15);g.add(sp)}}
  for(const x of [-.25,.25]){const sh=new THREE.Mesh(new THREE.BoxGeometry(.07,.07,1.6),wd);sh.position.set(x,.62,1.7);sh.rotation.x=.28;g.add(sh)}
  const load=R()<.5;for(let k=0;k<(load?3:4);k++){const m=load?new THREE.Mesh(new THREE.CylinderGeometry(.24,.22,.55,10),wd):new THREE.Mesh(new THREE.SphereGeometry(.3,8,6),std([0xc8b48a,0xb8a070,0xd8c8a0][k%3],{roughness:1}));
   if(!load)m.scale.y=.7;m.position.set((k%2-.5)*.5,1.08,(k-1.5)*.42);if(load)m.rotation.z=Math.PI/2;g.add(m)}g.traverse(o=>{if(o.isMesh)o.castShadow=true});g.rotation.y=0;g.userData.h=1.4}
 else if(kind==='hay'){const hm=std(0xd8b048,{roughness:1});const n=1+(R()*3|0);for(let k=0;k<n;k++){const b=new THREE.Mesh(new THREE.BoxGeometry(1.1,.55,.6),hm);b.position.set((k%2)*.15-.07,.28+(k>1?.55:0),(k%2?.62:0)-(k>1?.3:0));b.rotation.y=(R()-.5)*.3;b.castShadow=true;g.add(b);
   for(const x of [-.3,.3]){const c=new THREE.Mesh(new THREE.BoxGeometry(.03,.57,.62),std(0x8a6a30));c.position.copy(b.position);c.position.x+=x;c.rotation.copy(b.rotation);g.add(c)}}
  if(R()<.6){const pf=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,1.5,5),wd);pf.position.set(.7,.7,0);pf.rotation.z=.35;g.add(pf)}g.userData.h=1}
 else if(kind==='hayroll'){/* balle ronde de foin, couchée, spirale visible sur les faces */const tx=texOnce('hayr',128,128,(c,w,h)=>{c.fillStyle='#c9a046';c.fillRect(0,0,w,h);for(let i=0;i<900;i++){c.strokeStyle=`rgba(${120+Math.random()*120|0},${90+Math.random()*80|0},${30+Math.random()*30|0},.5)`;c.lineWidth=1;const x=Math.random()*w,y=Math.random()*h;c.beginPath();c.moveTo(x,y);c.lineTo(x+(Math.random()-.5)*6,y+6+Math.random()*10);c.stroke()}});
  const fx=texOnce('hayf',128,128,(c,w,h)=>{c.fillStyle='#b8903c';c.fillRect(0,0,w,h);c.strokeStyle='rgba(90,60,20,.55)';c.lineWidth=2;c.beginPath();for(let a=0;a<36;a+=.1){const r=a*1.7;c.lineTo(64+Math.cos(a)*r,64+Math.sin(a)*r)}c.stroke();for(let i=0;i<300;i++){c.fillStyle=`rgba(230,200,110,.35)`;c.fillRect(Math.random()*w,Math.random()*h,2,2)}});
  const n=1+(R()<.45?1:0)+(R()<.2?1:0);for(let k=0;k<n;k++){const r=.5+R()*.07;const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,1.15,20,1),[std(0xffffff,{map:tx,roughness:1}),std(0xffffff,{map:fx,roughness:1}),std(0xffffff,{map:fx,roughness:1})]);
   m.rotation.z=Math.PI/2;m.rotation.y=(R()-.5)*.6;m.position.set(k===2?.0:(k-.5)*1.35*(n>1?1:0),r+(k===2?r*1.55:0),k===2?0:(R()-.5)*.3);m.castShadow=true;m.receiveShadow=true;g.add(m)}g.userData.h=1.4}
 else if(kind==='bench'){const st2=R()<.5;const top=new THREE.Mesh(new THREE.BoxGeometry(1.5,.1,.42),st2?st:wd);top.position.y=.45;g.add(top);for(const x of [-.6,.6]){const l=new THREE.Mesh(new THREE.BoxGeometry(.12,.45,.38),st2?st:wd);l.position.set(x,.22,0);g.add(l)}
  if(!st2){const bk=new THREE.Mesh(new THREE.BoxGeometry(1.5,.38,.07),wd);bk.position.set(0,.72,-.2);g.add(bk)}g.traverse(o=>{if(o.isMesh)o.castShadow=true});g.userData.h=.8}
 else if(kind==='sign'){const p=new THREE.Mesh(new THREE.CylinderGeometry(.06,.07,2,6),wd);p.position.y=1;g.add(p);for(let k=0;k<2+(R()*2|0);k++){const b=new THREE.Mesh(new THREE.BoxGeometry(.9,.2,.05),wd);b.position.set(.3*(k%2?-1:1),1.65-k*.3,0);b.rotation.y=(R()-.5)*.8;b.rotation.z=(R()-.5)*.1;g.add(b)}
  g.traverse(o=>{if(o.isMesh)o.castShadow=true});g.userData.h=2}
 else if(kind==='woodpile'){const lm=std(0x7a5030,{roughness:.9}),cm=std(0xd8b080);for(let r=0;r<3;r++)for(let k=0;k<4-r;k++){const l=new THREE.Mesh(new THREE.CylinderGeometry(.15,.15,1.2,8),lm);l.rotation.x=Math.PI/2;l.position.set((k-(3-r)/2)*.3,.15+r*.26,0);g.add(l);
   const e=new THREE.Mesh(new THREE.CircleGeometry(.14,8),cm);e.position.set(l.position.x,l.position.y,.61);g.add(e)}
  const blk=new THREE.Mesh(new THREE.CylinderGeometry(.3,.33,.45,10),lm);blk.position.set(1.1,.22,.2);g.add(blk);const ax=new THREE.Mesh(new THREE.BoxGeometry(.05,.6,.05),wd);ax.position.set(1.1,.6,.2);ax.rotation.z=.4;g.add(ax);g.traverse(o=>{if(o.isMesh)o.castShadow=true});g.userData.h=1}
 return g}
