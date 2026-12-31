// Légendes d'Éther — Expédition 3D (forêt d'Émeraude)
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {TEX,makeTextures,Particles,FX} from './fx3d.js?v=5';
import {BIOMES,makeProp,v3} from './biomes.js?v=8';
import {VFX} from './vfx.js?v=7';
import {installRoots,PAL as RPAL} from './roots.js?v=1';

const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const rnd=(a,b)=>a+Math.random()*(b-a);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const C=h=>new THREE.Color(h);
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// bruit lisse 2D
const hash=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
function noise(x,y){const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,ux=fx*fx*(3-2*fx),uy=fy*fy*(3-2*fy);
 const a=hash(ix,iy),b=hash(ix+1,iy),c=hash(ix,iy+1),d=hash(ix+1,iy+1);return a+(b-a)*ux+(c-a)*uy+(a-b-c+d)*ux*uy}

/* ======================= TERRAIN ======================= */
const px=z=>3.2*Math.sin(z*.055)+1.4*Math.sin(z*.13+1);
const PACE=.85;/* rythme de base des combats (1 = ancien rythme) ; même valeur dans index.html */
const ARENA={z:170,r:9};/* chemin doublé (déc. 2026) : arène du boss au bout d'un parcours de 192 m */
const POND={x:0,z:33,r:6.5};POND.x=px(33)-14;
function clearing(x,z){const dz=z-ARENA.z,dx=x-px(ARENA.z);return Math.max(0,1-Math.hypot(dx,dz)/ARENA.r)}
let TWH=null,HFLAT=0;const torches=[];// étage de la Tour : sol plat dans la salle ronde
function H(x,z){if(TWH){const dd=Math.hypot(x-TWH.x,z-TWH.z);if(dd<TWH.r)return TWH.y}const d=Math.abs(x-px(z));const cl=clearing(x,z);
 const bank=THREE.MathUtils.smoothstep(d,5.5+cl*7,17+cl*6)*(2.4+1.8*noise(x*.07,z*.07));
 let h=(bank+(noise(x*.35,z*.35)-.5)*.22+(noise(x*.9,z*.9)-.5)*.06)*(1-HFLAT);
 if(POND.lvl===undefined)return h;
 const pd=Math.hypot(x-POND.x,z-POND.z);if(pd<POND.r+2.5){const t=THREE.MathUtils.smoothstep(POND.r+2.5-pd,0,3);const tg=POND.lvl-.15-1.1*Math.max(0,1-pd/POND.r);h=h+(Math.min(h,tg)-h)*t}return h}
{let m=1e9;for(let i=0;i<48;i++){const a=i/48*Math.PI*2;m=Math.min(m,H(POND.x+Math.cos(a)*(POND.r+.3),POND.z+Math.sin(a)*(POND.r+.3)))}POND.lvl=m-.18}

/* ======================= DONNÉES ======================= */
const HERO3D={
 baldo:{char:'hero/baldo_m_char.json',gltfClips:{idle:'Combat_Stance',walk:'walk',run:'run',atk:'Right_Hand_Sword_Slash',combo:'Weapon_Combo',ult:'Sword_Judgment',pick:'Male_Bend_Over_Pick_Up',hit:'BeHit_FlyUp_inplace',die:'dying_backwards'},weapon:'sword',hand:'Right',scale:1,inHandAlways:true},
 mira:{char:'hero/mira_char.json',pack:'hero/mira_anims.json',map:{idle:'Axe_Breathe_and_Look_Around',walk:'Walking_Woman',run:'Running',atk:'mage_soell_cast',ult:'mage_soell_cast_3',pick:'Female_Bend_Over_Pick_Up_Inspect',hit:'BeHit_FlyUp',die:'dying_backwards',win:'victory'},weapon:'staff',hand:'Right',scale:.8},
 kairos:{glb:'hero/kairos.json',clipMap:{idle:'Combat_Stance',walk:'Walking',run:'Running',atk:'Right_Hand_Sword_Slash',combo:'Double_Combo_Attack',ult:'Triple_Combo_Attack',dodge:'Quick_Step_and_Spin_Dodge',pick:'Male_Bend_Over_Pick_Up',die:'dying_backwards',win:'Victory_Fist_Pump'},weapon:'dagger',dual:true,hand:'Right',scale:1,inHandAlways:true},
 gorvak:{glb:'hero/gorvak.json',clipMap:{idle:'Combat_Stance',walk:'Walking',run:'Running',atk:'Right_Hand_Sword_Slash',combo:'Weapon_Combo',ult:'Sword_Judgment',dodge:'Stand_Dodge',pick:'Male_Bend_Over_Pick_Up',die:'dying_backwards',win:'Victory_Fist_Pump'},weapon:'sword',hand:'Right',scale:1,inHandAlways:true},
 aelys:{glb:'hero/aelys.json',clipMap:{idle:'Combat_Stance',walk:'Walking',run:'Running',atk:'mage_soell_cast',combo:'mage_soell_cast_2',ult:'Charged_Spell_Cast',dodge:'Stand_Dodge',pick:'Female_Bend_Over_Pick_Up_Inspect',die:'dying_backwards',win:'victory'},weapon:'staff',hand:'Right',scale:.95,inHandAlways:true},
 lyra:{glb:'hero/lyra.json',clipMap:{idle:'Combat_Stance',walk:'Walking',run:'Running',atk:'mage_soell_cast',combo:'mage_soell_cast_2',ult:'Joyful_Dance_with_Hand_Sway',dodge:'Stand_Dodge',pick:'Female_Bend_Over_Pick_Up_Inspect',die:'dying_backwards',win:'victory'},weapon:'staff',hand:'Right',scale:.95,inHandAlways:true},
 zula:{glb:'hero/zula.json',clipMap:{'idle':'Combat_Stance','walk':'Walking','run':'Running','atk':'mage_soell_cast','combo':'mage_soell_cast_2','ult':'Charged_Spell_Cast','dodge':'Stand_Dodge','pick':'Female_Bend_Over_Pick_Up_Inspect','die':'dying_backwards','win':'victory'},weapon:'staff',hand:'Right',scale:.95,inHandAlways:true},
 brunhild:{glb:'hero/brunhild.json',clipMap:{'idle':'Combat_Stance','walk':'Walking','run':'Running','atk':'Right_Hand_Sword_Slash','combo':'Weapon_Combo','ult':'Sword_Judgment','dodge':'Stand_Dodge','pick':'Female_Bend_Over_Pick_Up_Inspect','die':'dying_backwards','win':'victory'},weapon:'sword',hand:'Right',scale:.95,inHandAlways:true},
 cael:{glb:'hero/cael.json',clipMap:{'idle':'Combat_Stance','walk':'Walking','run':'Running','atk':'Right_Hand_Sword_Slash','combo':'Weapon_Combo','ult':'Sword_Judgment','dodge':'Stand_Dodge','pick':'Male_Bend_Over_Pick_Up','die':'dying_backwards','win':'Victory_Fist_Pump'},weapon:'sword',hand:'Right',scale:1,inHandAlways:true},
 seraphine:{glb:'hero/seraphine.json',clipMap:{'idle':'Combat_Stance','walk':'Walking','run':'Running','atk':'mage_soell_cast','combo':'mage_soell_cast_2','ult':'Charged_Spell_Cast','dodge':'Stand_Dodge','pick':'Female_Bend_Over_Pick_Up_Inspect','die':'dying_backwards','win':'victory'},weapon:'staff',hand:'Right',scale:.95,inHandAlways:true},
 ophaniel:{glb:'hero/ophaniel.json?v=3',clipMap:{'idle':'Combat_Stance','walk':'Walking','run':'Running','atk':'mage_soell_cast','combo':'mage_soell_cast_2','ult':'Charged_Spell_Cast','dodge':'Stand_Dodge','pick':'Female_Bend_Over_Pick_Up_Inspect','die':'dying_backwards','win':'victory'},weapon:'staff',hand:'Right',scale:.95,inHandAlways:true,wings:.78,wingZ:.2,wingCol:[0xffffff,0xa39a88],wingTex:'wing_ophaniel.webp',sun:true,lift:.08},
 kharuun:{glb:'hero/kharuun.json',clipMap:{'idle':'Combat_Stance','walk':'Walking','run':'Running','atk':'mage_soell_cast','combo':'mage_soell_cast_2','ult':'Victory_Cheer','dodge':'Stand_Dodge','pick':'Male_Bend_Over_Pick_Up','die':'dying_backwards','win':'Victory_Fist_Pump'},weapon:'staff',hand:'Right',scale:1.08,inHandAlways:true},
 aria:{glb:'hero/aria.json',clipMap:{'idle':'Combat_Stance','walk':'Walking','run':'Running','atk':'mage_soell_cast','combo':'mage_soell_cast_2','ult':'Charged_Spell_Cast','dodge':'Stand_Dodge','pick':'Female_Bend_Over_Pick_Up_Inspect','die':'dying_backwards','win':'victory'},weapon:'harp',wings:.72,lift:.13,hand:'Left',scale:.95,inHandAlways:true},
 dara:{glb:'hero/dara.json',clipMap:{'idle':'Combat_Stance','walk':'Walking','run':'Running','atk':'Right_Hand_Sword_Slash','combo':'Weapon_Combo','ult':'Sword_Judgment','dodge':'Stand_Dodge','pick':'Female_Bend_Over_Pick_Up_Inspect','die':'dying_backwards','win':'victory'},weapon:'sword',shield:.86,lift:.13,hand:'Right',scale:.95,inHandAlways:true},
 ronce:{glb:'hero/ronce.json',clipMap:{'idle':'Combat_Stance','walk':'Walking','run':'Running','atk':'Archery_Shot','combo':'Archery_Shot_2','ult':'Archery_Shot_3','dodge':'Roll_Dodge','pick':'Male_Bend_Over_Pick_Up','die':'dying_backwards','win':'Victory_Fist_Pump'},weapon:'bow',hand:'Left',scale:1,inHandAlways:false},
 nyra:{glb:'hero/nyra.json',clipMap:{'idle':'Combat_Stance','walk':'Walking','run':'Running','atk':'Archery_Shot','combo':'Archery_Shot_2','ult':'Archery_Shot_3','dodge':'Roll_Dodge','pick':'Female_Bend_Over_Pick_Up_Inspect','die':'dying_backwards','win':'victory'},weapon:'bow',hand:'Left',scale:.95,inHandAlways:false},
 lysandre:{glb:'hero/lysandre.json',clipMap:{'idle':'Combat_Stance','walk':'Walking','run':'Running','atk':'mage_soell_cast','combo':'mage_soell_cast_2','ult':'Charged_Spell_Cast','dodge':'Stand_Dodge','pick':'Female_Bend_Over_Pick_Up_Inspect','die':'dying_backwards','win':'victory'},weapon:'staff',hand:'Right',scale:.95,inHandAlways:true},
 durgan:{glb:'hero/durgan.json',clipMap:{'idle':'Combat_Stance','walk':'Walking','run':'Running','atk':'mage_soell_cast','combo':'mage_soell_cast_2','ult':'Charged_Spell_Cast','dodge':'Stand_Dodge','pick':'Male_Bend_Over_Pick_Up','die':'dying_backwards','win':'Victory_Fist_Pump'},weapon:'staff',hand:'Right',scale:.82,inHandAlways:true},
 velka:{glb:'hero/velka.json',clipMap:{'idle':'Combat_Stance','walk':'Walking','run':'Running','atk':'Right_Hand_Sword_Slash','combo':'Double_Combo_Attack','ult':'Triple_Combo_Attack','dodge':'Stand_Dodge','pick':'Female_Bend_Over_Pick_Up_Inspect','die':'dying_backwards','win':'victory'},weapon:'dagger',dual:true,hand:'Right',scale:1,inHandAlways:true},
 fenn:{char:'hero/fenn_char.json',pack:'hero/fenn_anims.json',map:{idle:'Axe_Breathe_and_Look_Around',walk:'Walking',run:'Running',atk:'Archery_Shot_2',ult:'Archery_Shot_2',pick:'Male_Bend_Over_Pick_Up',hit:'BeHit_FlyUp',die:'dying_backwards',win:'victory'},weapon:'bow',hand:'Left',scale:1}};
const MON3D={
 plant:{file:'mon/plant.json',scale:1.05,name:'Mandragore',clips:{idle:'Axe_Breathe_and_Look_Around',walk:'Sneaky_Walk',run:'Running',atk:'Punch_Combo',die:'dying_backwards'},atkTs:1.7,hitAt:.35,radius:.55},
 golem:{file:'mon/golem.json',scale:1.25,name:'Golem moussu',clips:{idle:'Axe_Breathe_and_Look_Around',walk:'boss:Slow_Orc_Walk',run:'Running',atk:'boss:Heavy_Hammer_Swing',die:'boss:Fall_Dead_from_Abdominal_Injury'},atkTs:1.1,hitAt:.55,radius:.75},
 beast:{file:'mon/beast.json',scale:1.25,name:'Loup des bois',proc:true,radius:.7},
 boss:{file:'mon/boss.json',scale:2.7,name:'Sylvarion, le Chêne-Roi',clips:{idle:'Long_Breathe_and_Look_Around',walk:'Slow_Orc_Walk',run:'Running',atk:'Heavy_Hammer_Swing',roar:'Shouting_Angrily',die:'Fall_Dead_from_Abdominal_Injury'},atkTs:.9,hitAt:.6,radius:1.6}};
const TYPEMAP={slime:'slime',plant:'plant',beast:'beast',spirit:'spirit',golem:'golem'};const PROC=new Set(['slime','spirit']);
const MELEE=new Set(['guerrier','gardien','assassin']);
const ELC={feu:0xff7a2a,eau:0x3ab8ff,nature:0x6dff7a,lumiere:0xffe27a,ombre:0xb06bff};
const ELADV={feu:'nature',nature:'eau',eau:'feu'};
function elemMult(a,b){if(ELADV[a]===b)return 1.3;if((a==='lumiere'&&b==='ombre')||(a==='ombre'&&b==='lumiere'))return 1.3;if(ELADV[b]===a)return .75;return 1}

/* ======================= ARMES (prise réaliste) ======================= */
const MAT={steel:new THREE.MeshStandardMaterial({color:0xdfe6ee,metalness:.95,roughness:.2}),bronze:new THREE.MeshStandardMaterial({color:0xb08a3e,metalness:.85,roughness:.35}),
 leather:new THREE.MeshStandardMaterial({color:0x4a2c18,roughness:.8}),wood:new THREE.MeshStandardMaterial({color:0x6b3f1f,roughness:.7}),gold:new THREE.MeshStandardMaterial({color:0xd8b04a,metalness:.9,roughness:.3})};
const glowMat=c=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false});
/* bouclier : contour relevé sur l'illustration, plaque bombée, soleil et cadre en relief, dos de cuir */
const SHIELD_P=[0.0,0.491,0.031,0.468,0.059,0.447,0.085,0.429,0.11,0.412,0.135,0.397,0.159,0.385,0.185,0.375,0.212,0.367,0.242,0.362,0.268,0.349,0.285,0.326,0.304,0.304,0.325,0.285,0.348,0.267,0.354,0.236,0.343,0.198,0.336,0.166,0.332,0.138,0.329,0.112,0.327,0.088,0.325,0.065,0.322,0.042,0.321,0.021,0.319,0.0,0.317,-0.021,0.315,-0.042,0.314,-0.062,0.313,-0.084,0.312,-0.106,0.306,-0.127,0.299,-0.147,0.291,-0.168,0.281,-0.188,0.273,-0.209,0.262,-0.23,0.251,-0.251,0.239,-0.273,0.226,-0.294,0.211,-0.316,0.193,-0.334,0.171,-0.346,0.152,-0.366,0.132,-0.389,0.11,-0.412,0.087,-0.436,0.061,-0.461,0.032,-0.487,0.0,-0.509,-0.032,-0.486,-0.061,-0.461,-0.087,-0.436,-0.11,-0.412,-0.132,-0.388,-0.152,-0.366,-0.171,-0.346,-0.193,-0.334,-0.211,-0.316,-0.225,-0.293,-0.238,-0.272,-0.25,-0.25,-0.262,-0.23,-0.272,-0.208,-0.281,-0.188,-0.29,-0.167,-0.298,-0.147,-0.306,-0.127,-0.312,-0.106,-0.312,-0.084,-0.312,-0.062,-0.315,-0.041,-0.317,-0.021,-0.318,-0.0,-0.32,0.021,-0.322,0.042,-0.324,0.064,-0.326,0.087,-0.329,0.112,-0.331,0.137,-0.336,0.166,-0.342,0.198,-0.353,0.236,-0.347,0.266,-0.324,0.284,-0.304,0.304,-0.285,0.326,-0.268,0.349,-0.242,0.361,-0.212,0.367,-0.185,0.375,-0.159,0.385,-0.135,0.397,-0.11,0.412,-0.085,0.428,-0.059,0.446,-0.031,0.468];
let _shTex=null;
function mkShield(h=.86){const g=new THREE.Group(),n=SHIELD_P.length/2,R=[0,.16,.3,.33,.45,.6,.74,.8,.86,.97,1],pos=[],uv=[],ix=[];
 const zf=(x,y,t)=>.13-.42*x*x-.10*y*y+(t<.31?.022:0)+(t>.79&&t<.99?.016:0);
 R.forEach(t=>{for(let i=0;i<n;i++){const x=SHIELD_P[i*2]*t,y=SHIELD_P[i*2+1]*t;pos.push(x*h,y*h,zf(x,y,t)*h);uv.push(0.5000+x*1.3714,0.5087+y*0.9896)}});
 for(let r=0;r<R.length-1;r++)for(let i=0;i<n;i++){const k=(i+1)%n,a=r*n+i,b=r*n+k,c=a+n,d=b+n;ix.push(a,c,b,b,c,d)}
 const mk=(p,q,i)=>{const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(p,3));if(q)G.setAttribute('uv',new THREE.Float32BufferAttribute(q,2));G.setIndex(i);G.computeVertexNormals();return G};
 const T=_shTex||(_shTex=new THREE.TextureLoader().load(SHIELD_URL));T.colorSpace=THREE.SRGBColorSpace;T.anisotropy=4;
 const F=new THREE.Mesh(mk(pos,uv,ix),new THREE.MeshStandardMaterial({map:T,bumpMap:T,bumpScale:1.4,metalness:.35,roughness:.42,emissiveMap:T,emissive:0x6a4a28,emissiveIntensity:.35,side:THREE.DoubleSide}));g.add(F);
 // dos et tranche
 const bp=[],bi=[];for(const [t,dz] of [[1,0],[1,-.035],[.5,-.03],[0,-.03]])for(let i=0;i<n;i++){const x=SHIELD_P[i*2]*t,y=SHIELD_P[i*2+1]*t;bp.push(x*h,y*h,(zf(x,y,1)+dz)*h)}
 for(let r=0;r<3;r++)for(let i=0;i<n;i++){const k=(i+1)%n,a=r*n+i,b=r*n+k,c=a+n,d=b+n;bi.push(a,c,b,b,c,d)}
 const E=new THREE.MeshStandardMaterial({color:0x8a6426,metalness:.7,roughness:.4,side:THREE.DoubleSide}),K=new THREE.MeshStandardMaterial({color:0x8a5c36,emissive:0x2a180c,roughness:.85,side:THREE.DoubleSide});
 g.add(new THREE.Mesh(mk(bp,null,bi.slice(0,n*6)),E),new THREE.Mesh(mk(bp,null,bi.slice(n*6)),K));return g}
let SHIELD_URL='x3d/tex/shield_dara.jpg';
/* ailes d'ange souples : la découpe peinte se courbe le long de son envergure (épaule → pointe), le bout suit avec retard,
   les plumes du bord frémissent et l'inertie du corps plie l'aile ; piloté par wingTick */
const _tx={};const cutTex=n=>{if(!_tx[n]){const t=_tx[n]=new THREE.TextureLoader().load('x3d/tex/'+n);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4}return _tx[n]};
const WING_GL=`uniform float uB,uD,uA,uP,uL,uT,uW;
vec3 aile(vec3 p,out vec3 N){
 vec2 d=vec2(.62,.785),n=vec2(.785,-.62);float a=dot(p.xy,d),b=dot(p.xy,n),L=1.31*uW,ph=0.,th=0.,t=0.;vec3 q=vec3(0.);vec2 D=d,E=n;
 if(a<0.){q=vec3(a*d,0.);}else{float ds=a/10.;for(int i=0;i<10;i++){t=(float(i)+.5)*ds/L;
  ph=uD*t*(.55+.75*t);th=uB*(.25+t)+uA*t*1.5*sin(uP-2.3*t)+uL*t*t;D=d*cos(ph)+n*sin(ph);q+=ds*vec3(D*cos(th),-sin(th));}}
 E=n*cos(ph)-d*sin(ph);float e=b/uW,lag=uA*.55*sin(uP-2.3*t-1.1)*(.25+t);
 float fr=.012*(.3+t)*smoothstep(.02,.5,abs(e))*sin(uT*5.2+e*13.+t*17.);
 float dz=-(uB*.55*e*abs(e)+lag*e)*uW-fr*uW;q+=vec3(E*b,dz);
 float sl=-(uB*1.1*abs(e)+lag);N=normalize(cross(vec3(E,sl),vec3(D*cos(th),-sin(th))));return q+N*p.z;}
`;
function mkWing(w=.8,col=[0xffffff,0x8a93a0],tx='wing_aria.webp'){const h=w*1118/768,out=new THREE.Group(),piv=new THREE.Group(),U={uB:{value:.3},uD:{value:.6},uA:{value:0},uP:{value:0},uL:{value:0},uT:{value:0},uW:{value:w}};out.add(piv);
 const patch=(m,nrm)=>{m.onBeforeCompile=q=>{Object.assign(q.uniforms,U);q.vertexShader=WING_GL+q.vertexShader.replace('#include <begin_vertex>','vec3 aN;vec3 transformed=aile(position,aN);');if(nrm)q.vertexShader=q.vertexShader.replace('#include <beginnormal_vertex>','vec3 objectNormal;aile(position,objectNormal);')};m.customProgramCacheKey=()=>nrm?'aile2':'aile2o';return m};
 for(const [k,dz] of [[1,0],[.94,-.022]]){const g=new THREE.PlaneGeometry(w*k,h*k,16,24);g.translate((.5-.03)*w*k,(.5-.18)*h*k,dz);
  const me=new THREE.Mesh(g,patch(new THREE.MeshStandardMaterial({map:cutTex(tx),alphaTest:.45,side:THREE.DoubleSide,roughness:.85,color:col[0],emissiveMap:cutTex(tx),emissive:col[1],emissiveIntensity:.42}),true));
  me.customDepthMaterial=patch(new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:cutTex(tx),alphaTest:.45,side:THREE.DoubleSide}),false);me.frustumCulled=false;piv.add(me)}
 out.userData={piv,U};return out}
/* réglages par action : orientation (yaw, roll), rythme, amplitude, cambrure, retombée des plumes */
const WING_K={idle:[.62,-.42,1.35,.13,.42,.95],run:[.95,-.5,5.2,.2,.62,1.15],walk:[.85,-.48,3,.15,.5,1.05],atk:[.4,-.1,4.4,.3,.3,.6],combo:[.35,-.08,4.8,.34,.3,.55],ult:[.16,.1,5.4,.62,.2,.35],win:[.22,.02,3.1,.42,.25,.45],die:[.1,-.55,.01,0,.75,1.5]};
function wingTick(u,T,dt){const W=u.wings,K=WING_K[u.curK]||WING_K.idle,t=W.t||(W.t=WING_K.idle.slice()),f=1-Math.exp(-dt*4.5);for(let i=0;i<6;i++)t[i]+=(K[i]-t[i])*f;
 W.p+=dt*t[2];W.c=(W.c||0)+dt;
 // inertie : un départ, un arrêt ou un demi-tour plient les ailes, puis elles reviennent en ressort
 const P=u.pos,ry=u.root.rotation.y;if(W.o&&dt>0){const v=Math.min(6,Math.hypot(P.x-W.o[0],P.z-W.o[2])/dt),vy=(P.y-W.o[1])/dt;let dr=ry-W.o[3];dr=Math.atan2(Math.sin(dr),Math.cos(dr))/dt;W.v=(W.v||0)+(v-(W.v||0))*Math.min(1,dt*8);const h=Math.min(dt,.05);
  const go=Math.max(-.6,Math.min(.7,W.v*.09+vy*.12)),sw=Math.max(-.5,Math.min(.5,dr*.06));W.l1=W.l1||[0,0,0,0];const q=W.l1;q[1]+=((go-q[0])*70-q[1]*7)*h;q[0]+=q[1]*h;q[3]+=((sw-q[2])*70-q[3]*7)*h;q[2]+=q[3]*h}
 W.o=[P.x,P.y,P.z,ry];const q=W.l1||[0,0,0,0];
 // battement : descente vive, remontée plus lente avec l'aile qui se replie
 const ph=W.p+.38*Math.sin(W.p),s=Math.sin(ph),up=Math.max(0,Math.cos(ph)),br=.05*Math.sin(W.c*.9);
 W.l.forEach((w,i)=>{const g=w.userData,U=g.U,sd=i?-1:1,o=i?.18:0;
  g.piv.rotation.set(-.12*t[3]*Math.cos(ph),t[0]-s*t[3]*.8+br*.6,t[1]+s*t[3]*.75+br);
  U.uP.value=ph-.7+o;U.uA.value=t[3]*1.25+.05;U.uB.value=t[4]+br;U.uD.value=t[5]+up*t[3]*1.1+br*1.6;U.uL.value=q[0]+q[2]*sd;U.uT.value=W.c+o*4})}
/* harpe : couches découpées empilées pour donner de l'épaisseur ; même usage qu'un bâton de sort */
const HARP_P=[[0.084,0.994,0.066,0.988,0.047,0.967,0.022,0.928,0.009,0.892,0.009,0.861,0.053,0.795,0.041,0.766,0.05,0.727,0.037,0.698,0.013,0.666,0.009,0.609,0.022,0.591,0.022,0.555,0.031,0.514,0.053,0.463,0.066,0.448,0.056,0.412,0.084,0.395,0.1,0.369,0.097,0.336,0.069,0.267,0.072,0.238,0.091,0.208,0.1,0.167,0.091,0.133,0.059,0.1,0.053,0.08,0.091,0.059,0.113,0.053,0.194,0.052,0.219,0.062,0.219,0.083,0.234,0.092,0.291,0.098,0.338,0.098,0.381,0.091,0.397,0.083,0.397,0.07,0.406,0.064,0.428,0.059,0.438,0.061,0.45,0.07,0.487,0.056,0.494,0.044,0.484,0.025,0.509,0.011,0.6,0.005,0.719,0.011,0.762,0.022,0.769,0.039,0.819,0.058,0.841,0.075,0.909,0.084,0.969,0.088,0.984,0.092,0.978,0.111,0.953,0.123,0.925,0.127,0.903,0.134,0.878,0.156,0.878,0.177,0.931,0.242,0.953,0.283,0.972,0.344,0.975,0.38,0.966,0.48,0.947,0.528,0.909,0.591,0.887,0.614,0.887,0.622,0.869,0.637,0.863,0.667,0.884,0.675,0.884,0.681,0.875,0.688,0.878,0.705,0.906,0.734,0.916,0.753,0.919,0.8,0.906,0.825,0.878,0.848,0.828,0.869,0.756,0.883,0.7,0.881,0.678,0.902,0.653,0.912,0.628,0.917,0.613,0.912,0.613,0.906,0.631,0.892,0.634,0.881,0.628,0.87,0.597,0.842,0.553,0.822,0.553,0.814,0.566,0.805,0.556,0.795,0.522,0.787,0.456,0.781,0.391,0.781,0.344,0.787,0.309,0.797,0.278,0.82,0.287,0.833,0.322,0.844,0.322,0.85,0.309,0.856,0.284,0.861,0.247,0.861,0.203,0.85,0.191,0.855,0.191,0.886,0.156,0.939,0.119,0.98,0.097,0.992],[0.256,0.691,0.334,0.666,0.381,0.658,0.459,0.652,0.506,0.653,0.559,0.661,0.616,0.68,0.65,0.672,0.7,0.67,0.75,0.641,0.762,0.625,0.759,0.619,0.744,0.613,0.741,0.581,0.778,0.566,0.812,0.537,0.841,0.483,0.85,0.43,0.847,0.378,0.825,0.323,0.803,0.297,0.744,0.253,0.731,0.255,0.681,0.283,0.681,0.287,0.616,0.319,0.537,0.363,0.537,0.369,0.525,0.372,0.487,0.397,0.463,0.406,0.444,0.425,0.431,0.428,0.397,0.445,0.394,0.453,0.366,0.464,0.347,0.488,0.281,0.533,0.253,0.569,0.231,0.617,0.234,0.666,0.247,0.686]];
function mkHarp(h=.56){const w=h*467/934,g=new THREE.Group(),T=cutTex('harp_aria.webp'),th=.055,X=u=>(u-.5-.36)*w,Y=v=>(v-.5)*h+.02;
 for(const z of [1,-1]){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:T,alphaTest:.5,side:THREE.DoubleSide,metalness:.25,roughness:.45,emissiveMap:T,emissive:0x9a7440,emissiveIntensity:.8}));m.position.set(X(.5),.02,z*th/2);g.add(m)}
 const p=[],ix=[];for(const c of HARP_P){const n=c.length/2;for(let i=0;i<n;i++){const k=(i+1)%n,b=p.length/3,x0=X(c[i*2]),y0=Y(c[i*2+1]),x1=X(c[k*2]),y1=Y(c[k*2+1]);p.push(x0,y0,-th/2,x1,y1,-th/2,x0,y0,th/2,x1,y1,th/2);ix.push(b,b+1,b+2,b+2,b+1,b+3)}}
 {const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(p,3));G.setIndex(ix);G.computeVertexNormals();g.add(new THREE.Mesh(G,new THREE.MeshStandardMaterial({color:0x9a6a2c,emissive:0x2c1b0a,metalness:.35,roughness:.5,side:THREE.DoubleSide})))}
 const cr=new THREE.Object3D();cr.position.set(-w*.45,h*.2,0);g.add(cr);const gl=new THREE.Mesh(new THREE.SphereGeometry(.16,16,12),glowMat(0xffe9a8));gl.position.copy(cr.position);g.add(gl);g.userData={glow:gl,seg:[-h*.45,h*.5],crystal:cr};return g}
function mkSword(){const g=new THREE.Group(),Lb=.66;
 const blade=new THREE.Mesh(new THREE.BoxGeometry(.045,Lb,.006),MAT.steel);blade.position.y=Lb/2+.075;g.add(blade);
 const tip=new THREE.Mesh(new THREE.ConeGeometry(.032,.07,4),MAT.steel);tip.scale.z=.2;tip.position.y=Lb+.11;g.add(tip);
 const gd=new THREE.Mesh(new THREE.BoxGeometry(.17,.022,.03),MAT.bronze);gd.position.y=.065;g.add(gd);
 g.add(new THREE.Mesh(new THREE.CylinderGeometry(.016,.016,.12,10),MAT.leather));
 const pm=new THREE.Mesh(new THREE.SphereGeometry(.024,12,8),MAT.bronze);pm.position.y=-.065;g.add(pm);
 const gl=new THREE.Mesh(new THREE.BoxGeometry(.08,Lb,.03),glowMat(0x6fe3ff));gl.position.y=Lb/2+.075;g.add(gl);g.userData={glow:gl,seg:[.08,.76]};return g}
function mkDagger(){const g=new THREE.Group(),Lb=.34;const bm=new THREE.MeshStandardMaterial({color:0xcfd4e8,metalness:.95,roughness:.18,emissive:0x2a1040,emissiveIntensity:.4});
 const blade=new THREE.Mesh(new THREE.BoxGeometry(.05,Lb,.006),bm);blade.position.y=Lb/2+.06;g.add(blade);const tip=new THREE.Mesh(new THREE.ConeGeometry(.035,.09,4),bm);tip.scale.z=.18;tip.position.y=Lb+.1;g.add(tip);
 const gd=new THREE.Mesh(new THREE.BoxGeometry(.13,.02,.03),new THREE.MeshStandardMaterial({color:0x2a2030,metalness:.8,roughness:.3}));gd.position.y=.05;g.add(gd);g.add(new THREE.Mesh(new THREE.CylinderGeometry(.015,.015,.1,10),MAT.leather));
 const gl=new THREE.Mesh(new THREE.BoxGeometry(.08,Lb,.03),glowMat(0xb06bff));gl.position.y=Lb/2+.06;g.add(gl);g.userData={glow:gl,seg:[.06,.44]};return g}
function mkStaff(){const g=new THREE.Group();
 const sh=new THREE.Mesh(new THREE.CylinderGeometry(.016,.02,1.45,10),MAT.wood);sh.position.y=-.05;g.add(sh);
 const cap=new THREE.Mesh(new THREE.CylinderGeometry(.03,.02,.08,10),MAT.gold);cap.position.y=.66;g.add(cap);
 for(let i=0;i<3;i++){const p=new THREE.Mesh(new THREE.TorusGeometry(.06,.008,6,16,Math.PI*.9),MAT.gold);p.position.y=.74;p.rotation.set(0,i*Math.PI*2/3,Math.PI/2);g.add(p)}
 const cr=new THREE.Mesh(new THREE.OctahedronGeometry(.05),new THREE.MeshStandardMaterial({color:0x6fe8ff,emissive:0x2aa8d8,emissiveIntensity:1.4,roughness:.1}));cr.scale.y=1.8;cr.position.y=.8;g.add(cr);
 const gl=new THREE.Mesh(new THREE.SphereGeometry(.13,16,12),glowMat(0x7ff0ff));gl.position.y=.8;g.add(gl);g.userData={glow:gl,seg:[-.72,.88],crystal:cr};return g}
/* bâton-soleil : hampe dorée, étoile à 8 rayons et cœur lumineux */
function mkSunStaff(){const g=new THREE.Group(),G=new THREE.MeshStandardMaterial({color:0xe0a83c,metalness:.75,roughness:.3,emissive:0x5a3606,emissiveIntensity:.7}),W=new THREE.MeshStandardMaterial({color:0x6a4320,roughness:.6}),A=(geo,m,y=0)=>{const o=new THREE.Mesh(geo,m);o.position.y=y;g.add(o);return o};
 A(new THREE.CylinderGeometry(.015,.018,1.42,10),W,-.06);for(const y of [-.76,-.3,.08,.5])A(new THREE.CylinderGeometry(.023,.023,.035,10),G,y);A(new THREE.ConeGeometry(.02,.1,8),G,-.83).rotation.x=Math.PI;A(new THREE.CylinderGeometry(.034,.017,.12,10),G,.6);
 const s=new THREE.Group();s.position.y=.8;g.add(s);const P=(geo,m)=>{const o=new THREE.Mesh(geo,m);s.add(o);return o};P(new THREE.TorusGeometry(.085,.014,8,28),G);P(new THREE.TorusGeometry(.055,.007,6,24),G);
 for(let i=0;i<8;i++){const L=i%2?.085:.15,c=P(new THREE.ConeGeometry(i%2?.018:.025,L,4),G),a=i*Math.PI/4;c.scale.z=.5;c.position.set(Math.sin(a)*(.09+L/2),Math.cos(a)*(.09+L/2),0);c.rotation.z=-a}
 const cr=A(new THREE.OctahedronGeometry(.042),new THREE.MeshStandardMaterial({color:0xfff0b0,emissive:0xffb52e,emissiveIntensity:1.6,roughness:.1}),.8);const gl=A(new THREE.SphereGeometry(.15,16,12),glowMat(0xffd98a),.8);g.userData={glow:gl,seg:[-.76,.98],crystal:cr};return g}
function mkBow(){const g=new THREE.Group();const R0=.5,a=1.0;
 const arc=new THREE.Mesh(new THREE.TorusGeometry(R0,.014,8,40,a*2),MAT.wood);arc.rotation.z=Math.PI-a;arc.position.x=R0-.06;g.add(arc);
 g.add(new THREE.Mesh(new THREE.CylinderGeometry(.022,.022,.11,8),MAT.leather));
 const ty=R0*Math.sin(a),tx=R0-.06-R0*Math.cos(a);
 const str=new THREE.Mesh(new THREE.CylinderGeometry(.002,.002,ty*2,4),new THREE.MeshBasicMaterial({color:0xe8e0c8}));str.position.x=tx;g.add(str);
 const gl=new THREE.Mesh(new THREE.TorusGeometry(R0,.04,8,40,a*2),glowMat(0xff8a3a));gl.rotation.copy(arc.rotation);gl.position.copy(arc.position);g.add(gl);
 g.userData={glow:gl,seg:[-ty,ty],str,tips:[V(tx,ty,0),V(tx,-ty,0)]};return g}
function mkQuiver(){const g=new THREE.Group();g.add(new THREE.Mesh(new THREE.CylinderGeometry(.05,.04,.42,12),MAT.leather));
 for(let i=0;i<5;i++){const s=new THREE.Mesh(new THREE.CylinderGeometry(.004,.004,.2,4),MAT.wood);s.position.set((i%3-1)*.018,.29,(i>2?.012:-.012));g.add(s);const f=new THREE.Mesh(new THREE.BoxGeometry(.004,.05,.025),new THREE.MeshStandardMaterial({color:0xc0392b}));f.position.set(s.position.x,.37,s.position.z);g.add(f)}return g}

function b64u8(s){const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
function clipFromPack(name,p){const q=new Int16Array(b64u8(p.q).buffer);const N=p.n;const times=new Float32Array(N);for(let f=0;f<N;f++)times[f]=f*p.d/(N-1);
 const tracks=p.b.map((bn,r)=>{const v=new Float32Array(N*4);for(let i=0;i<N*4;i++)v[i]=q[r*N*4+i]/32767;return new THREE.QuaternionKeyframeTrack(bn+'.quaternion',times,v)});
 if(p.h){const h=new Float32Array(b64u8(p.h).buffer);tracks.push(new THREE.VectorKeyframeTrack('mixamorigHips.position',times,h))}
 return new THREE.AnimationClip(name,p.d,tracks)}
function stripRoot(clip,dropPos){clip.tracks=clip.tracks.filter(t=>!(dropPos&&/Hips\.position/.test(t.name)));clip.tracks.forEach(t=>{if(/Hips\.position/.test(t.name)){const v=t.values,x0=v[0],z0=v[2];for(let j=0;j<v.length;j+=3){v[j]=x0;v[j+2]=z0}}});return clip}

function toFloat(g){const o=new THREE.BufferGeometry();if(g.index)o.setIndex(Array.from(g.index.array));for(const k in g.attributes){const a=g.attributes[k],n=a.itemSize,c=a.count,f=new Float32Array(c*n);for(let i=0;i<c;i++)for(let j=0;j<n;j++)f[i*n+j]=j===0?a.getX(i):j===1?a.getY(i):j===2?a.getZ(i):a.getW(i);o.setAttribute(k,new THREE.BufferAttribute(f,n))}return o}
/* ======================= MOTEUR ======================= */
export async function startExpedition3D(cfg){
 const RG=cfg.stage.region||'foret',TW=!!cfg.stage.towerRoom;let BIO=BIOMES[RG]||BIOMES.foret;TWH=null;HFLAT=BIO.flat||0;torches.length=0;
 if(TW){const o=JSON.parse(JSON.stringify(BIO));Object.assign(o.sky,{top:[.025,.02,.05],mid:[.05,.035,.09],hor:[.09,.06,.14],m1:[.04,.03,.07],m2a:[.03,.02,.05],m2b:[.04,.03,.07],below:[.03,.02,.05],sun:[.5,.4,.8],cloud:[.08,.06,.12],cshade:[.04,.03,.07],clouds:0,mount:0,sea:0});
  o.fog=[0x0b0716,16,36];o.light={hs:0xc0b0ff,hg:0x2a2234,hi:.75,sc:0xffdcb8,si:1.15,fc:0x8a78ff,fi:.35,exp:1.05};Object.assign(o.ground,{g0:[.12,.11,.13],g1:[.17,.16,.19],gy:[.19,.17,.2],d0:[.2,.19,.22],d1:[.26,.25,.28],de:[.15,.14,.17]});
  Object.assign(o.blades,{lawn:0,tall:0,edge:0});o.flowers={n:0,cols:[0xffffff]};o.slabs=0;o.ferns=0;o.trees={n:0,tint:null};o.bush={n:0,tint:null};o.rocks={n:0,tint:null};o.mush={n:0,em:0};o.logs=0;o.arches=[];o.props=[];o.qn=null;o.crack=null;
  o.shafts={n:0,col:0xb0a0ff};o.amb=[{k:'fly',n:50,c:[.75,.65,1]}];BIO=o;const cx=px(ARENA.z);TWH={x:cx,z:ARENA.z,r:13.2,y:H(cx,ARENA.z)}}const TM=t=>(RG==='foret'&&t==='slime')?'golem':(TYPEMAP[t]||'plant');
 const base=cfg.base||'x3d/';
 const root=cfg.root;root.innerHTML='';root.classList.add('x3d');
 injectCSS();
 const ui=document.createElement('div');ui.className='x3-ui';
 ui.innerHTML=`<div class="x3-load"><div class="x3-lt">${cfg.stage.title||'Expédition'}</div><div class="x3-lb"><i></i></div><div class="x3-lm">Chargement : ${BIO.name}…</div></div>
 <div class="x3-top"><div class="x3-title"></div><div class="x3-wave"></div><div class="x3-sp"></div><button class="x3-auto">AUTO</button><button class="x3-spd">×1</button><button class="x3-quit">✕</button></div>
 <div class="x3-boss" hidden><b></b><div class="x3-bb"><i></i></div></div>
 <div class="x3-huds"></div><div class="x3-banner"></div><div class="x3-flash"></div>
 <div class="x3-jz"><div class="x3-joy"><i></i></div></div>
 <div class="x3-bar"></div>`;
 root.appendChild(ui);
 const $=s=>ui.querySelector(s);
 const R=new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance'});
 const DPR=Math.min(cfg.dpr||devicePixelRatio,2);R.setPixelRatio(DPR);
 R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.outputColorSpace=THREE.SRGBColorSpace;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.0;
 root.prepend(R.domElement);R.domElement.className='x3-cv';
 const scene=new THREE.Scene();
 const cam=new THREE.PerspectiveCamera(50,1,.1,400);
 const composer=new EffectComposer(R);composer.addPass(new RenderPass(scene,cam));
 const bloom=new UnrealBloomPass(new THREE.Vector2(256,256),.7,.5,1.35);composer.addPass(bloom);composer.addPass(new OutputPass());
 // étalonnage « anime » : couleurs fraîches et saturées, ombres bleutées, hautes lumières chaudes
 const grade=new ShaderPass({uniforms:{tDiffuse:{value:null}},vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D tDiffuse;varying vec2 vUv;void main(){vec3 c=texture2D(tDiffuse,vUv).rgb;float l=dot(c,vec3(.299,.587,.114));
   c=mix(vec3(l),c,${(BIO.sat||1.25).toFixed(2)});c+=vec3(.0,.02,.05)*pow(1.-l,3.);c=mix(c,c*vec3(1.05,1.02,.95),smoothstep(.55,1.,l));
   c=(c-.5)*1.05+.5+.012;vec2 q=vUv-.5;c*=1.-.22*dot(q,q);gl_FragColor=vec4(clamp(c,0.,1.),1.);}`});composer.addPass(grade);
 function resize(){const w=root.clientWidth||innerWidth,h=root.clientHeight||innerHeight;R.setSize(w,h);composer.setSize(w,h);bloom.resolution.set(w/2,h/2);cam.aspect=w/h;cam.fov=w/h<.75?55:45;cam.updateProjectionMatrix()}
 resize();addEventListener('resize',resize);

 /* ----- chargement ----- */
 makeTextures();
 const L=new GLTFLoader();L.setMeshoptDecoder(MeshoptDecoder);
 const heroesCfg=cfg.heroes.slice(0,4);
 const needMon=new Set();for(const w of cfg.stage.waves)for(const m of w)needMon.add(m.boss?BIO.boss.type:TM(m.type));if(needMon.has('golem'))needMon.add('boss');for(const k of [...needMon])if(PROC.has(k))needMon.delete(k);
 const jobs=[];let done=0;const bar=$('.x3-lb i');
 const job=(p)=>{jobs.push(p);p.then(()=>{done++;bar.style.width=(done/jobs.length*100).toFixed(0)+'%'});return p};
 const texL=new THREE.TextureLoader();
 const loadTex=u=>job(new Promise(ok=>texL.load(base+u,t=>{t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;ok(t)},undefined,()=>ok(null))));
 const loadG=u=>job(L.loadAsync(base+u));
 const getJ=u=>job(fetch(base+u).then(r=>r.json()));
 const A={};
 const pGrass=loadTex('tex/grass.jpg'),pDirt=loadTex('tex/dirt.jpg');const pPaint=BIO.painted?['grass','dirt','moss','stone'].map(k=>loadTex('tex/'+BIO.painted+'_'+k+'.jpg')):null;
 const ENV=['treeA','treeB','rocks','bush','mush','log','arch','chest'];const pEnv=ENV.map(n=>loadG('env/'+n+'.json'));
 const KKN=BIO.kk||[];const pKK=KKN.map(n=>loadG('kk/'+n+'.glb'));const KK={};
 const QN=BIO.qn?[...new Set([...(BIO.qn.trees||[]),...(BIO.qn.bush||[]),...(BIO.qn.fl||[])].map(t=>t[0]))]:[];const pQN=QN.map(n=>loadG('env/qn/'+n+'.json'));
 const pMon={};for(const m of needMon)pMon[m]=loadG(MON3D[m].file);
 const pHero=heroesCfg.map(h=>{const d=HERO3D[h.id];if(!d)return Promise.resolve(null);
  const pc=loadG(d.glb||d.char);const pa=d.glb?Promise.resolve(null):d.pack?getJ(d.pack):Promise.all(Object.values(d.gltfClips).map(n=>loadG('hero/baldo_m_'+n+'.json')));return Promise.all([pc,pa])});
 const pArt=heroesCfg.map(h=>HERO3D[h.id]?Promise.resolve(null):job(new Promise(ok=>texL.load(h.art,t=>{t.colorSpace=THREE.SRGBColorSpace;ok(t)},undefined,()=>ok(null)))));
 let grassT,dirtT,paintT=null,envG,monG={},heroG,artT;
 try{[grassT,dirtT]=await Promise.all([pGrass,pDirt]);if(pKK.length){const r=await Promise.all(pKK);KKN.forEach((n,i)=>{if(r[i])KK[n]=r[i].scene})}if(pPaint)paintT=await Promise.all(pPaint);envG=await Promise.all(pEnv);for(const k in pMon)monG[k]=await pMon[k];heroG=await Promise.all(pHero);artT=await Promise.all(pArt);const qnG=await Promise.all(pQN);QN.forEach((n,i)=>A['qn_'+n]=qnG[i])}
 catch(e){console.error(e);$('.x3-lm').textContent='Impossible de charger la 3D.';throw e}
 ENV.forEach((n,i)=>A[n]=envG[i]);

 /* ----- monde ----- */
 const LEN=192;
 scene.fog=new THREE.Fog(BIO.fog[0],BIO.fog[1],BIO.fog[2]);R.toneMappingExposure=BIO.light.exp||1;
 // ciel
 const sky=new THREE.Mesh(new THREE.SphereGeometry(300,48,24),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{t:{value:0}},
  vertexShader:`varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform float t;varying vec3 vP;
   float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   float n1(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),u.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),u.x),u.y);}
   float fb(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n1(p);p=p*2.03+17.;a*=.5;}return v;}
   void main(){vec3 d=normalize(vP);float h=d.y;
    vec3 top=${v3(BIO.sky.top)},mid=${v3(BIO.sky.mid)},hor=${v3(BIO.sky.hor)};
    vec3 c=h>0.?mix(hor,mix(mid,top,smoothstep(.25,.9,h)),smoothstep(0.,.3,h)):hor;
    // soleil
    vec3 sd=normalize(vec3(-.45,.62,.62));float sa=max(0.,dot(d,sd));c+=${v3(BIO.sky.sun)}*(pow(sa,300.)*1.5+pow(sa,12.)*.18);
    // nuages cotonneux
    if(h>.02){vec2 uv=d.xz/(h+.12)*1.1+vec2(t*.006,0.);float cl=fb(uv);float m=smoothstep(.5,.72,cl)*smoothstep(.02,.2,h)*${(+BIO.sky.clouds).toFixed(2)};
     float sh=smoothstep(.45,.85,fb(uv+vec2(.07,.05)));vec3 cc=mix(${v3(BIO.sky.cloud)},${v3(BIO.sky.cshade)},sh*.7);c=mix(c,cc,m*.95);}
    // montagnes lointaines dans la brume (deux plans)
    float a=atan(d.z,d.x);
    float m1=.035+.09*fb(vec2(a*2.2,1.3))+.03*fb(vec2(a*9.,4.));float m2=.01+.06*fb(vec2(a*3.4+5.,7.))+.02*fb(vec2(a*14.,2.));
    if(${BIO.sky.mount?'true':'false'}&&h<m1)c=mix(${v3(BIO.sky.m1)},hor,.35);
    if(${BIO.sky.mount?'true':'false'}&&h<m2){vec3 mc=mix(${v3(BIO.sky.m2a)},${v3(BIO.sky.m2b)},smoothstep(-.02,m2,h));c=mix(mc,hor,.25);}
    if(h<.0)c=mix(c,${v3(BIO.sky.below)},smoothstep(0.,-.05,h));
    if(${BIO.sky.sea?'true':'false'}&&h<.06){vec2 su=d.xz/(abs(h)+.08)*.9+vec2(t*.01,0.);float sc=fb(su);vec3 sea=mix(vec3(.78,.82,.92),vec3(1.),smoothstep(.35,.7,sc));c=mix(c,sea,smoothstep(.06,-.02,h));}
    gl_FragColor=vec4(c,1.);}`}));
 scene.add(sky);
 const hemi=new THREE.HemisphereLight(BIO.light.hs,BIO.light.hg,BIO.light.hi);scene.add(hemi);
 const sun=new THREE.DirectionalLight(BIO.light.sc,BIO.light.si);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-22,right:22,top:22,bottom:-22,near:1,far:120});sun.shadow.bias=-.0005;sun.shadow.normalBias=.03;scene.add(sun,sun.target);
 const fill=new THREE.DirectionalLight(BIO.light.fc,BIO.light.fi);fill.position.set(20,15,-30);scene.add(fill);
 // sol
 const gw=90,gl=LEN+54,gseg=[150,Math.round((LEN+54)*1.67)];const gg=new THREE.PlaneGeometry(gw,gl,gseg[0],gseg[1]);gg.rotateX(-Math.PI/2);gg.translate(0,0,LEN/2);
 {const p=gg.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,H(p.getX(i),p.getZ(i)));gg.computeVertexNormals()}
 const gmat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.95,metalness:0});
 gmat.onBeforeCompile=s=>{s.uniforms.tG={value:grassT};if(paintT){s.uniforms.pG={value:paintT[0]};s.uniforms.pD={value:paintT[1]};s.uniforms.pM={value:paintT[2]};s.uniforms.pS={value:paintT[3]}}s.uniforms.tD={value:dirtT};s.uniforms.arena={value:V(px(ARENA.z),ARENA.z,ARENA.r)};
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
 varying vec3 vW;uniform sampler2D tG;uniform sampler2D tD;uniform vec3 arena;${paintT?'uniform sampler2D pG;uniform sampler2D pD;uniform sampler2D pM;uniform sampler2D pS;':''}
 float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float n2(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),u.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),u.x),u.y);}
 float pxz(float z){return 3.2*sin(z*.055)+1.4*sin(z*.13+1.);}`).replace('#include <map_fragment>',`
 vec2 uv=vW.xz*.16;vec3 gt=texture2D(tG,uv).rgb;vec3 g2=texture2D(tG,vec2(uv.y,-uv.x)*.43+.31).rgb;float gl=dot(mix(gt,g2,.5),vec3(.33));
 float nn=n2(vW.xz*.07),nb=n2(vW.xz*.18+5.),nm=n2(vW.xz*.9),nf=n2(vW.xz*3.1);
 // prairie : vert frais, grandes taches plus claires et jaunies, creux plus sombres et bleutés
 vec3 g=mix(${v3(BIO.ground.g0)},${v3(BIO.ground.g1)},smoothstep(.2,.8,nn));
 g=mix(g,${v3(BIO.ground.gy)},smoothstep(.58,.78,nb)*.7);
 g*=mix(.86,1.1,smoothstep(.2,.6,gl));
 // chemin : terre battue claire et chaude, centre usé plus pâle
 vec2 du=vW.xz*.28;float d1=dot(texture2D(tD,du).rgb,vec3(.33)),d2=dot(texture2D(tD,vec2(-du.y,du.x)*.61+.17).rgb,vec3(.33));float dl=mix(d1,d2,smoothstep(.35,.65,n2(vW.xz*.22+3.)));
 float pathD=abs(vW.x-pxz(vW.z));float dist=pathD+(nm-.5)*1.1+(nf-.5)*.35;float m=1.-smoothstep(1.5,2.05,dist);
 float ar=length(vW.xz-arena.xy);m=max(m,1.-smoothstep(arena.z*.6,arena.z*.85,ar+(nm-.5)*1.8+(nf-.5)*.5));
 float ctr=1.-smoothstep(0.,1.3,pathD);
 vec3 d=mix(${v3(BIO.ground.d0)},${v3(BIO.ground.d1)},ctr*.8+.2*n2(vW.xz*.5));
 d*=mix(.84,1.04,smoothstep(.12,.42,dl));float cobE=0.;
 ${BIO.cobble?`{vec2 cp=vec2(vW.x*2.3,vW.z*2.0);cp.y+=mod(floor(cp.x),2.)*.5;vec2 ce=floor(cp);float F1=9.,F2=9.;vec2 idc=ce;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 c=ce+vec2(float(i),float(j));vec2 o=vec2(h2(c),h2(c+7.3))*.6+.2;float q=length(cp-c-o);if(q<F1){F2=F1;F1=q;idc=c;}else if(q<F2){F2=q;}}
  float ed=smoothstep(.03,.17,F2-F1);float tn=h2(idc*1.7+3.1);vec3 stn=mix(vec3(.38,.35,.32),vec3(.66,.6,.52),tn)*mix(.86,1.06,n2(vW.xz*4.));stn*=.78+.22*smoothstep(0.,.5,.72-F1);
  d=mix(vec3(.15,.13,.11),stn,ed);cobE=ed*(.6+.4*smoothstep(0.,.6,.75-F1));}`:''}
 float edgeD=smoothstep(.9,1.9,dist);d=mix(d,${v3(BIO.ground.de)},edgeD*.45);
 float wet=smoothstep(.66,.8,n2(vW.xz*.35+11.))*(1.-edgeD);d*=1.-wet*.18;
 ${paintT?`/* sol peint à la main : herbe + sous-bois moussu, chemin de terre avec passages dallés */
 {vec2 pu=vW.xz*.085;vec3 pg=texture2D(pG,pu).rgb,pg2=texture2D(pG,vec2(pu.y,-pu.x)*.71+.37).rgb,pm=texture2D(pM,vW.xz*.075+.21).rgb;
  vec3 G=mix(pg,pg2,smoothstep(.35,.65,nb));G=mix(G,pm,smoothstep(.5,.72,nn)*.75);G*=mix(.9,1.08,smoothstep(.3,.7,nf));
  g=G*${v3(BIO.paintTint||[1,1,1])};
  vec3 D=mix(texture2D(pD,vW.xz*.19).rgb,texture2D(pD,vec2(-vW.z,vW.x)*.13+.5).rgb,.5);D=mix(D,vec3(dot(D,vec3(.33))),.35)*${v3(BIO.dirtTint||[.8,.74,.66])};
  float st=smoothstep(.42,.55,n2(vW.xz*.09+9.));vec3 Ds=texture2D(pS,vW.xz*.3).rgb;
  d=mix(D,Ds,st*smoothstep(1.6,.6,pathD));d=mix(d,G*.8,smoothstep(.75,1.,m<1.?1.-m:0.)*.0);}`:''}
 vec3 col=mix(g,d,m);
 // liseré d'herbe plus sombre au contact du chemin
 col*=1.-.16*smoothstep(.4,.0,abs(m-.45))*(1.-m);
 col*=mix(.88,1.04,smoothstep(-1.,2.,vW.y));
 float bH=mix(gl*.4+nf*.15,${BIO.cobble?'cobE*1.4':'dl*1.2'},m);
 gWet=wet*m;
 diffuseColor.rgb*=col;
 gCr=${BIO.crack?'1.':'0.'}*(1.-smoothstep(0.,.045,abs(n2(vW.xz*.21)-.5)))*smoothstep(.25,.6,n2(vW.xz*.05+7.))*(1.-m*.7);`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 {vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 R1=cross(sy,normal),R2=cross(normal,sx);float det=dot(sx,R1);vec2 dh=vec2(dFdx(bH),dFdy(bH))*.3;normal=normalize(abs(det)*normal-sign(det)*(dh.x*R1+dh.y*R2));}`).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 roughnessFactor=mix(roughnessFactor,.45,gWet);`).replace('void main() {','void main() {\n float gWet=0.;float gCr=0.;').replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\n totalEmissiveRadiance+=${v3(BIO.crack||[0,0,0])}*gCr*(.75+.25*sin(vW.x*.7+vW.z*.5));`)};
 const ground=new THREE.Mesh(gg,gmat);ground.receiveShadow=true;scene.add(ground);
 // eau (étang)
 const water=new THREE.Mesh(new THREE.CircleGeometry(POND.r+.6,48),new THREE.ShaderMaterial({transparent:true,uniforms:{t:{value:0}},fog:false,
  vertexShader:`varying vec2 vP;varying vec3 vW;void main(){vP=position.xy;vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
  fragmentShader:`uniform float t;varying vec2 vP;varying vec3 vW;void main(){float r=length(vP);float w=sin(vW.x*2.3+t*1.3)*.5+sin(vW.z*3.1-t*1.7)*.5+sin((vW.x+vW.z)*5.+t*2.6)*.25;
   vec3 deep=${v3(BIO.water.deep)},sh=${v3(BIO.water.sh)};vec3 c=mix(sh,deep,smoothstep(1.,${POND.r.toFixed(1)},${POND.r.toFixed(1)}-r))+w*.03;c=mix(c,${v3(BIO.water.hl)},pow(max(0.,w*.5+.5),10.)*.3);
   float foam=smoothstep(${(POND.r-.15).toFixed(2)},${(POND.r+.25).toFixed(2)},r+w*.1)*smoothstep(${(POND.r+.6).toFixed(2)},${(POND.r+.35).toFixed(2)},r);c=mix(c,${v3(BIO.water.foam)},foam*.7);
   float a=${(+BIO.water.a).toFixed(2)}*smoothstep(${(POND.r+.6).toFixed(1)},${(POND.r-.4).toFixed(1)},r);gl_FragColor=vec4(c,a);}`}));
 water.rotation.x=-Math.PI/2;water.position.set(POND.x,POND.lvl,POND.z);scene.add(water);

 // ----- fougères (placées plus bas) -----
 // ----- découpe du décor qui masque l'équipe -----
 const CUT={cam:{value:V()},tgt:{value:V()},r:{value:3.2}};
 function cutaway(m){if(m.userData.cut)return;m.userData.cut=1;m.onBeforeCompile=s=>{Object.assign(s.uniforms,{cCam:CUT.cam,cTgt:CUT.tgt,cR:CUT.r});
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vCW;').replace('#include <project_vertex>','vec4 cwp=vec4(transformed,1.);\n#ifdef USE_INSTANCING\ncwp=instanceMatrix*cwp;\n#endif\nvCW=(modelMatrix*cwp).xyz;\n#include <project_vertex>');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vCW;uniform vec3 cCam;uniform vec3 cTgt;uniform float cR;').replace('void main() {',`void main() {
   {vec3 d=cTgt-cCam;float t=dot(vCW-cCam,d)/dot(d,d);if(t>0.&&t<.985){float pr=length(vCW-(cCam+d*t));float R=cR*(.2+.8*t)+.4;
    float dith=fract(dot(floor(gl_FragCoord.xy),vec2(.5,.25))+.125);float k=smoothstep(R,R-1.2,pr);if(k>dith*0.999+.0005)discard;}}`)};m.customProgramCacheKey=()=>'cut'}
 // ----- végétation (instanciée) -----
 const rng=mulberry(7);
 function prep(gltf,shadow=true){let mesh=null;gltf.scene.updateMatrixWorld(true);gltf.scene.traverse(o=>{if(o.isMesh&&!mesh)mesh=o});const geo=toFloat(mesh.geometry);geo.applyMatrix4(mesh.matrixWorld);geo.computeBoundingBox();const bb=geo.boundingBox;geo.translate(-(bb.min.x+bb.max.x)/2,-bb.min.y,-(bb.min.z+bb.max.z)/2);geo.computeBoundingBox();
  const m=mesh.material;m.roughness=Math.max(.6,m.roughness??.8);m.metalness=0;cutaway(m);return {geo,mat:m,h:geo.boundingBox.max.y}}
 function leafy(mat0,o){const m=mat0.clone();m.userData={};cutaway(m);const prev=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{prev(s,r);s.uniforms.uLeafMix={value:o.mix??.85};s.uniforms.uBright={value:o.bright??1};
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aLeaf;varying vec3 vLeaf;').replace('#include <begin_vertex>','#include <begin_vertex>\nvLeaf=aLeaf;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vLeaf;uniform float uLeafMix;uniform float uBright;').replace('#include <map_fragment>',`#include <map_fragment>
   {vec3 c=diffuseColor.rgb;float lf=smoothstep(-.01,.04,c.g-max(c.r,c.b)*.95);float lum=dot(c,vec3(.3,.59,.11));vec3 bark=c*vec3(1.35,1.12,.88);diffuseColor.rgb=mix(bark,vLeaf*(lum*3.4+.09),lf*uLeafMix)*uBright;}`)};
  m.customProgramCacheKey=()=>'cutleaf';return m}
 function scatter(name,list,shadow=true,opt){if(!list.length)return;let {geo,mat,h}=prep(A[name]);if(opt&&opt.pal){mat=leafy(mat,opt);geo=geo.clone();const a=new Float32Array(list.length*3),c=new THREE.Color();list.forEach((p,i)=>{c.set(opt.pal[Math.floor(rng()*opt.pal.length)]);c.offsetHSL((rng()-.5)*.04,0,(rng()-.5)*.08);a.set([c.r,c.g,c.b],i*3)});geo.setAttribute('aLeaf',new THREE.InstancedBufferAttribute(a,3))}const im=new THREE.InstancedMesh(geo,mat,list.length);im.castShadow=shadow;im.receiveShadow=true;const M=new THREE.Matrix4(),Q=new THREE.Quaternion();
  list.forEach((p,i)=>{const s=p.h/h;Q.setFromEuler(new THREE.Euler(p.tx||0,p.ry,p.tz||0));M.compose(V(p.x,H(p.x,p.z)-(p.sink||.05)*p.h,p.z),Q,V(s*(p.sx||1),s*(p.sy||1),s*(p.sz||p.sx||1)));im.setMatrixAt(i,M)});im.instanceMatrix.needsUpdate=true;scene.add(im);return im}
 // modèles du pack « Ultimate Stylized Nature » (Quaternius, CC0) : un maillage, plusieurs matériaux (écorce / feuillage)
 const qnPrep={};function scatterQ(name,list,shadow=true){if(!list.length||!A['qn_'+name])return;let P=qnPrep[name];if(!P){const parts=[];const sc=A['qn_'+name].scene;sc.updateMatrixWorld(true);sc.traverse(o=>{if(o.isMesh){const g=o.geometry.clone();g.applyMatrix4(o.matrixWorld);const m=o.material;m.metalness=0;m.roughness=.9;if(m.map)m.map.anisotropy=4;if(m.alphaTest>0)m.side=THREE.DoubleSide;cutaway(m);parts.push({g,m})}});let h=0;parts.forEach(q=>{q.g.computeBoundingBox();h=Math.max(h,q.g.boundingBox.max.y)});P=qnPrep[name]={parts,h}}
  const M=new THREE.Matrix4(),Q=new THREE.Quaternion();const mats=list.map(p=>{const s=p.h/P.h;Q.setFromEuler(new THREE.Euler(0,p.ry,0));return new THREE.Matrix4().compose(V(p.x,H(p.x,p.z)-(p.sink||.04)*p.h,p.z),Q.clone(),V(s,s,s))});
  for(const q of P.parts){const im=new THREE.InstancedMesh(q.g,q.m,list.length);im.castShadow=shadow;im.receiveShadow=true;mats.forEach((m,i)=>im.setMatrixAt(i,m));im.instanceMatrix.needsUpdate=true;scene.add(im)}}
 const qnSplit=(list,types)=>{const out=types.map(()=>[]);const tot=types.reduce((a,t)=>a+(t[1]||1),0);list.forEach(p=>{let x=rng()*tot,k=0;for(;k<types.length-1;k++){x-=types[k][1]||1;if(x<0)break}out[k].push(Object.assign({},p,{h:p.h*(types[k][2]||1)}))});types.forEach((t,k)=>scatterQ(t[0],out[k]))};
 const okSpot=(x,z,minD)=>{const d=Math.abs(x-px(z));if(d<minD)return false;if(Math.hypot(x-POND.x,z-POND.z)<POND.r+1.2)return false;if(clearing(x,z)>.15&&minD<9)return false;return true};
 const trees=[],trees2=[],bushes=[],rocks=[],mush=[],logs=[];
 for(let z=-24;z<LEN+30;z+=1.9){for(const side of [-1,1]){for(let k=0;k<Math.round(3*BIO.trees.n);k++){const d=rnd(8,14)+(BIO.treeOff||0)+k*(BIO.trees.n>1?4:6),x=px(z)+side*d+rnd(-1,1);if(!okSpot(x,z,7))continue;const big=d>16;(rng()<.55?trees:trees2).push({x,z:z+rnd(-1,1),ry:rng()*6.3,h:(big?rnd(10,14):rnd(7,10.5))*(BIO.trees.hs||1)})}}}
 // broussailles irrégulières : 2 ou 3 buissons écrasés et mêlés, à moitié enfoncés
 for(let i=0;i<75*BIO.bush.n;i++){const z=rnd(-15,LEN+22),side=Math.random()<.5?-1:1,d=rnd(4,12),x0=px(z)+side*d;if(!okSpot(x0,z,3.8))continue;const n=2+(Math.random()<.5?1:0);
  for(let k=0;k<n;k++){const x=x0+rnd(-.9,.9),zz=z+rnd(-.9,.9);bushes.push({x,z:zz,ry:rng()*6.3,h:rnd(.7,1.5),sx:rnd(1.1,1.9),sy:rnd(.55,.95),sz:rnd(.8,1.5),tx:rnd(-.25,.25),tz:rnd(-.25,.25),sink:rnd(.3,.45)})}}
 for(let i=0;i<34*BIO.rocks.n;i++){const z=rnd(-15,LEN+22),side=Math.random()<.5?-1:1,d=rnd(3.4,16),x=px(z)+side*d;if(okSpot(x,z,3.2))rocks.push({x,z,ry:rng()*6.3,h:rnd(.6,1.8)*(BIO.rocks.n>1.5&&d>7?rnd(1.5,3):1),sink:.15})}
 for(let i=0;i<28*BIO.mush.n;i++){const z=rnd(-10,LEN+20),side=Math.random()<.5?-1:1,d=rnd(3.2,9),x=px(z)+side*d;if(okSpot(x,z,3.1))mush.push({x,z,ry:rng()*6.3,h:rnd(.9,2.2)})}
 for(let i=0;i<10*BIO.logs;i++){const z=rnd(-5,LEN+15),side=Math.random()<.5?-1:1,d=rnd(4.5,11),x=px(z)+side*d;if(okSpot(x,z,4.2))logs.push({x,z,ry:rng()*6.3,h:rnd(.8,1.1),sx:1,sink:.2})}
 // autour de l'étang
 for(let i=0;i<9;i++){const a=i/9*Math.PI*2;rocks.push({x:POND.x+Math.cos(a)*(POND.r+.8),z:POND.z+Math.sin(a)*(POND.r+.8),ry:a,h:rnd(.5,1.2),sink:.25})}
 // couronne d'arbres autour de l'arène
 for(let i=0;i<(TW?0:16);i++){const a=i/16*Math.PI*2,r=ARENA.r+rnd(3,6);const x=px(ARENA.z)+Math.cos(a)*r,z=ARENA.z+Math.sin(a)*r;if(Math.abs(x-px(z))>4){if(BIO.trees.n>0)trees.push({x,z,ry:a,h:rnd(11,15)*(BIO.trees.hs||1)});else rocks.push({x,z,ry:a,h:rnd(2,4.5),sink:.2})}}
 const tint=(im,c)=>{if(im&&c!=null)im.material.color.set(c)};
   if(BIO.qn&&BIO.qn.trees){qnSplit(trees.concat(trees2),BIO.qn.trees)}else if(BIO.trees.proc){
    // arbres « peints » façon Genshin : tronc clair et fin, houppiers ronds en dégradé vert tendre / fleuris
    const colG=(g,lo,hi,h0,h1)=>{const p=g.attributes.position,c=new Float32Array(p.count*3),A=C(lo),B=C(hi),t=new THREE.Color();for(let i=0;i<p.count;i++){const k=Math.min(1,Math.max(0,(p.getY(i)-h0)/(h1-h0)));t.copy(A).lerp(B,k*k*.9+.1*Math.random());c.set([t.r,t.g,t.b],i*3)}g.setAttribute('color',new THREE.BufferAttribute(c,3));return g};
    const strip=g=>{const n=g.index?g.toNonIndexed():g;for(const k of Object.keys(n.attributes))if(!['position','normal'].includes(k))n.deleteAttribute(k);return n};
    const mkTree=(lo,hi,blobs,seed)=>{const r=mulberry(seed),parts=[];
     const tr=new THREE.CylinderGeometry(.16,.3,3.2,7,3);tr.translate(0,1.6,0);const tp=tr.attributes.position;for(let i=0;i<tp.count;i++){const y=tp.getY(i);tp.setX(i,tp.getX(i)+Math.sin(y*1.3)*.12)}tr.computeVertexNormals();parts.push(colG(strip(tr),0x8a6442,0xc8a27a,0,3.2));
     for(let i=0;i<blobs;i++){const R=i===0?1.7:1.05+r()*.55;const g=new THREE.SphereGeometry(R,18,12);const a=r()*6.28,d=i===0?0:.9+r()*.5;g.scale(1,.82,1);g.translate(Math.cos(a)*d,3.5+(i===0?.6:r()*1.4-.2),Math.sin(a)*d);
      const gp=g.attributes.position;for(let j=0;j<gp.count;j++){const n=1+(Math.sin(gp.getX(j)*3.1+seed)*Math.cos(gp.getZ(j)*2.7)*.07);gp.setXYZ(j,gp.getX(j)*n,gp.getY(j)*n,gp.getZ(j)*n)}g.computeVertexNormals();parts.push(colG(strip(g),lo,hi,2.2,5.6))}
     const m=mergeGeometries(parts);m.computeBoundingBox();return m};
    const V3=BIO.trees.proc;const geos=V3.map((v,i)=>mkTree(v[0],v[1],v[2]||5,11+i*7));
    const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,metalness:0});mat.emissive=C(0xffffff);mat.emissiveIntensity=0;cutaway(mat);
    const all=trees.concat(trees2),buckets=geos.map(()=>[]);all.forEach(p=>{let x=rng(),acc=0,k=0;for(;k<V3.length-1;k++){acc+=V3[k][3]||1/V3.length;if(x<acc)break}buckets[k].push(p)});
    buckets.forEach((list,k)=>{if(!list.length)return;const geo=geos[k],h=geo.boundingBox.max.y;const im=new THREE.InstancedMesh(geo,mat,list.length);im.castShadow=true;im.receiveShadow=true;const M=new THREE.Matrix4(),Q=new THREE.Quaternion();
     list.forEach((p,i)=>{const sc=p.h/h,w=sc*(.85+rng()*.35);Q.setFromEuler(new THREE.Euler(0,p.ry,0));M.compose(V(p.x,H(p.x,p.z)-.1,p.z),Q,V(w,sc,w));im.setMatrixAt(i,M)});im.instanceMatrix.needsUpdate=true;scene.add(im)})
   }else{tint(scatter('treeA',trees,true,BIO.trees.pal?BIO.trees:null),BIO.trees.tint);tint(scatter('treeB',trees2,true,BIO.trees.pal?BIO.trees:null),BIO.trees.tint);}
   if(BIO.qn&&BIO.qn.bush){qnSplit(bushes.filter((_,i)=>i%2===0).map(b=>({x:b.x,z:b.z,ry:b.ry,h:rnd(.9,1.5),sink:.05})),BIO.qn.bush);if(BIO.qn.fl){const fl=[];for(let i=0;i<70;i++){const z=rnd(-15,LEN+22),side=Math.random()<.5?-1:1,x=px(z)+side*rnd(2.6,9);if(okSpot(x,z,2.4))fl.push({x,z,ry:rng()*6.3,h:rnd(.45,.8),sink:.02})}qnSplit(fl,BIO.qn.fl)}}else tint(scatter('bush',bushes,true,BIO.bush.pal?BIO.bush:null),BIO.bush.tint);tint(scatter('rocks',rocks),BIO.rocks.tint);tint(scatter('log',logs),BIO.trees.tint);
 const mushIM=scatter('mush',mush,false);if(mushIM){mushIM.material=mushIM.material.clone();mushIM.material.emissive=C(BIO.mush.em||0x6a3cff);mushIM.material.emissiveIntensity=.45;mushIM.material.emissiveMap=mushIM.material.map}
 // arches de ruines
 const arches=[];{const {geo,mat,h}=prep(A.arch);if(BIO.archTint!=null)mat.color.set(BIO.archTint);for(const z of BIO.arches){const m=new THREE.Mesh(geo,mat);const s=6.3/h;m.scale.set(s*1.25,s,s);const x=px(z);m.position.set(x,H(x,z)-.15,z);m.rotation.y=Math.atan2(px(z+1)-x,1)+Math.PI/2*0;m.castShadow=m.receiveShadow=true;scene.add(m);arches.push(m)}}
 // salle ronde de la Tour de l'Infini
 if(TW){const cx=TWH.x,cz=TWH.z,y0=TWH.y,R=12.6,room=new THREE.Group();room.position.set(cx,y0,cz);scene.add(room);
  const ctex=(w,h,draw,rx=1,ry=1)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=4;return t};
  // dallage peint : anneaux de pierre chaude, joints creusés, médaillon central incrusté d'or
  const FS=2048,bumpC=document.createElement('canvas');bumpC.width=bumpC.height=FS;const bg=bumpC.getContext('2d');bg.fillStyle='#000';bg.fillRect(0,0,FS,FS);
  const floorT=ctex(FS,FS,(g,w,h)=>{const c=w/2,U=c/13.2;g.fillStyle='#17120e';g.fillRect(0,0,w,h);
   const slab=(r0,r1,a0,a1,hu,sa,li)=>{const path=(q,e)=>{q.beginPath();q.arc(c,c,(r1-e)*U,a0+e/r1,a1-e/r1);q.arc(c,c,(r0+e)*U,a1-e/Math.max(.6,r0),a0+e/Math.max(.6,r0),true);q.closePath()};
    const am=(a0+a1)/2,rm=(r0+r1)/2,x=c+Math.cos(am)*rm*U,y=c+Math.sin(am)*rm*U,sz=(r1-r0)*U;
    path(g,.035);g.save();g.clip();const G=g.createLinearGradient(x-sz*.6,y-sz*.6,x+sz*.6,y+sz*.6);G.addColorStop(0,`hsl(${hu},${sa}%,${li+7}%)`);G.addColorStop(.55,`hsl(${hu},${sa}%,${li}%)`);G.addColorStop(1,`hsl(${hu-6},${sa+3}%,${li-8}%)`);g.fillStyle=G;g.fillRect(x-sz*2.4,y-sz*2.4,sz*4.8,sz*4.8);
    for(let i=0;i<9;i++){const px1=x+rnd(-1,1)*sz*.9,py1=y+rnd(-1,1)*sz*.9,rr=rnd(.15,.5)*sz,q=g.createRadialGradient(px1,py1,0,px1,py1,rr);const lt=Math.random()<.5;q.addColorStop(0,lt?'rgba(255,226,180,.10)':'rgba(20,10,4,.15)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(px1-rr,py1-rr,rr*2,rr*2)}
    if(Math.random()<.16){g.strokeStyle='rgba(16,9,4,.55)';g.lineWidth=2.2;g.beginPath();let qx=x+rnd(-.6,.6)*sz,qy=y-sz*.6;g.moveTo(qx,qy);for(let i=0;i<6;i++){qx+=rnd(-.16,.16)*sz;qy+=sz*.22;g.lineTo(qx,qy)}g.stroke()}
    g.restore();g.lineWidth=3;g.strokeStyle='rgba(255,224,176,.13)';path(g,.06);g.stroke();
    path(bg,.03);bg.fillStyle='#777';bg.fill();path(bg,.075);bg.fillStyle='#ccc';bg.fill()};
   let r=3.6;const W=[1.15,1.3,1.35,1.4,1.45,1.5,1.6];W.forEach((d,k)=>{const n=Math.round((r+d/2)*6.283/(d*1.35)),o=k*.37;for(let i=0;i<n;i++)slab(r,r+d,o+i/n*6.283,o+(i+1)/n*6.283,30+rnd(-5,6),14+rnd(-3,5),(k===2?27:37)+rnd(-4,5));r+=d});
   // médaillon : rosace de marbre et étoile dorée
   for(let i=0;i<24;i++)slab(2.75,3.45,i/24*6.283,(i+1)/24*6.283,i%2?30:18,i%2?16:24,i%2?46:26);
   const disc=(R0,c0,c1)=>{const q=g.createRadialGradient(c,c,0,c,c,R0*U);q.addColorStop(0,c0);q.addColorStop(1,c1);g.fillStyle=q;g.beginPath();g.arc(c,c,R0*U,0,6.283);g.fill()};
   disc(2.7,'#6d5a45','#4a3a2c');bg.fillStyle='#aaa';bg.beginPath();bg.arc(c,c,2.7*U,0,6.283);bg.fill();
   const star=(n,R1,R2,o,A,B)=>{for(let i=0;i<n;i++)for(const sd of [-1,1]){const a=o+i/n*6.283,b=a+sd*Math.PI/n;g.beginPath();g.moveTo(c,c);g.lineTo(c+Math.cos(a)*R1*U,c+Math.sin(a)*R1*U);g.lineTo(c+Math.cos(b)*R2*U,c+Math.sin(b)*R2*U);g.closePath();g.fillStyle=sd<0?A:B;g.fill();g.strokeStyle='#2a1c10';g.lineWidth=2;g.stroke()}};
   star(8,2.05,.95,Math.PI/8,'#8b6b48','#5f452e');star(8,2.5,.8,0,'#e2bd6c','#a57a35');disc(.55,'#f3d892','#b98a3e');g.strokeStyle='#2a1c10';g.lineWidth=3;g.beginPath();g.arc(c,c,.55*U,0,6.283);g.stroke();
   for(const [rr,lw] of [[2.72,9],[3.52,11],[7.38,8],[8.83,8]]){for(const [q,cl,l2] of [[g,'#3a2712',lw+6],[g,'#d3a855',lw],[g,'rgba(255,236,184,.7)',lw*.28],[bg,'#fff',lw]]){q.strokeStyle=cl;q.lineWidth=l2;q.beginPath();q.arc(c,c,rr*U,0,6.283);q.stroke()}}
   // usure et ombre douce vers les murs
   const v=g.createRadialGradient(c,c,8.5*U,c,c,13.2*U);v.addColorStop(0,'rgba(10,6,3,0)');v.addColorStop(1,'rgba(10,6,3,.5)');g.fillStyle=v;g.fillRect(0,0,w,h)});floorT.anisotropy=8;
  const bumpT=new THREE.CanvasTexture(bumpC);bumpT.anisotropy=4;
  const floor=new THREE.Mesh(new THREE.CylinderGeometry(R+.6,R+.6,.6,80),new THREE.MeshStandardMaterial({color:0x2a231c,roughness:.9}));floor.position.y=-.32;room.add(floor);
  const top=new THREE.Mesh(new THREE.CircleGeometry(R+.6,96),new THREE.MeshStandardMaterial({map:floorT,bumpMap:bumpT,bumpScale:2.2,roughness:.68,metalness:.08}));top.rotation.x=-Math.PI/2;top.position.y=.01;top.receiveShadow=true;room.add(top);
  const warm=new THREE.PointLight(0xffd9a0,26,17,1.5);warm.position.set(0,6.5,0);room.add(warm);room.userData.keep=1;
  const brickT=ctex(512,256,(g,w,h)=>{g.fillStyle='#24202c';g.fillRect(0,0,w,h);const bh=32,bw=64;for(let y=0;y<h;y+=bh)for(let x=-(y/bh%2)*bw/2;x<w;x+=bw){const l=22+Math.random()*12;g.fillStyle=`hsl(${250+Math.random()*25},10%,${l}%)`;g.fillRect(x+2,y+2,bw-4,bh-4)}},10,3);
  const wall=new THREE.Mesh(new THREE.CylinderGeometry(R+1.2,R+1.2,10,72,1,true),new THREE.MeshStandardMaterial({map:brickT,roughness:.95,side:THREE.BackSide}));wall.position.y=5;room.add(wall);
  const stoneM=new THREE.MeshStandardMaterial({color:0x4a4456,roughness:.8}),goldM=new THREE.MeshStandardMaterial({color:0xc9a24f,roughness:.35,metalness:.8});
  const glassM=new THREE.MeshBasicMaterial({color:new THREE.Color(BIO.runes||0x8a78ff).lerp(new THREE.Color(0x8a78ff),.5),transparent:true,opacity:.85});
  const banC=[0x6a2a8a,0x2a4a9a,0x8a2a3a];const N=16;
  for(let i=0;i<N;i++){const a=i/N*6.283,x=Math.sin(a)*(R+.7),z=Math.cos(a)*(R+.7);
   const pil=new THREE.Mesh(new THREE.BoxGeometry(1.1,10,1.1),stoneM);pil.position.set(x,5,z);pil.rotation.y=a;pil.castShadow=true;room.add(pil);
   const cap=new THREE.Mesh(new THREE.BoxGeometry(1.4,.35,1.4),goldM);cap.position.set(x,.2,z);cap.rotation.y=a;room.add(cap);
   const a2=(i+.5)/N*6.283,wx=Math.sin(a2)*(R+1.12),wz=Math.cos(a2)*(R+1.12);
   const win=new THREE.Mesh(new THREE.PlaneGeometry(1.5,3.2),glassM);win.position.set(wx,5.4,wz);win.lookAt(0,5.4,0);room.add(win);
   const arch=new THREE.Mesh(new THREE.CircleGeometry(.75,16,0,Math.PI),glassM);arch.position.set(wx,7,wz);arch.lookAt(0,7,0);room.add(arch);
   if(i%2===0){const ban=new THREE.Mesh(new THREE.PlaneGeometry(1.1,2.6),new THREE.MeshStandardMaterial({color:banC[(i/2)%3],roughness:.9,side:THREE.DoubleSide}));const bx=Math.sin(a2)*(R+1.0),bz=Math.cos(a2)*(R+1.0);ban.position.set(bx,2.1,bz);ban.lookAt(0,2.1,0);room.add(ban);
    const rod=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,1.3,6),goldM);rod.rotation.z=Math.PI/2;rod.position.set(bx,3.45,bz);rod.lookAt(0,3.45,0);rod.rotateY(Math.PI/2);room.add(rod)}
   if(i%4===2){const t=new THREE.Group();t.position.set(Math.sin(a)*(R+.05),2.6,Math.cos(a)*(R+.05));const st=new THREE.Mesh(new THREE.CylinderGeometry(.07,.05,.6,8),goldM);t.add(st);
    const fl=new THREE.Sprite(new THREE.SpriteMaterial({map:TEX.soft,color:0xffb050,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));fl.scale.setScalar(1.3);fl.position.y=.55;t.add(fl);t.userData.fl=fl;room.add(t);torches.push(t);
    const pl=new THREE.PointLight(0xffa850,14,13,1.6);pl.position.set(Math.sin(a)*(R-1),3.2,Math.cos(a)*(R-1));room.add(pl)}}
  const ring=new THREE.Mesh(new THREE.TorusGeometry(R+1.1,.25,8,96),goldM);ring.rotation.x=Math.PI/2;ring.position.y=9.8;room.add(ring);
  const ring2=new THREE.Mesh(new THREE.TorusGeometry(R+.95,.12,6,96),goldM);ring2.rotation.x=Math.PI/2;ring2.position.y=.05;room.add(ring2);
 }
 // cercle de runes dans l'arène
 const arenaRunes=new THREE.Mesh(new THREE.PlaneGeometry(ARENA.r*1.4,ARENA.r*1.4),new THREE.MeshBasicMaterial({map:TEX.runes,color:BIO.runes,transparent:true,opacity:.18,depthWrite:false,blending:THREE.AdditiveBlending}));arenaRunes.rotation.x=-Math.PI/2;arenaRunes.position.set(px(ARENA.z),H(px(ARENA.z),ARENA.z)+.06,ARENA.z);scene.add(arenaRunes);arenaRunes.userData.outside=1;
 // coffre
 const chestZ=LEN-4;let chest,chestLid=null,chestIn=null,chestOpenT=-1;{const {geo,mat,h}=prep(A.chest);mat.side=THREE.DoubleSide;const zb=geo.boundingBox.min.z,cut=.55*h;
  // couvercle séparé (au-dessus de la jointure) qui pivote sur la charnière arrière
  const part=lid=>{const p=geo.attributes.position,ix=geo.index?geo.index.array:[...Array(p.count).keys()],k=[];for(let t=0;t<ix.length;t+=3){const cy=(p.getY(ix[t])+p.getY(ix[t+1])+p.getY(ix[t+2]))/3;if((cy>cut)===lid)k.push(ix[t],ix[t+1],ix[t+2])}const g=geo.clone();g.clearGroups();g.setIndex(k);return g};
  chest=new THREE.Group();const base=new THREE.Mesh(part(false),mat);base.castShadow=true;chest.add(base);
  chestLid=new THREE.Group();chestLid.position.set(0,cut,zb);const lm=new THREE.Mesh(part(true),mat);lm.position.set(0,-cut,-zb);lm.castShadow=true;chestLid.add(lm);chest.add(chestLid);
  chestIn=new THREE.Mesh(new THREE.PlaneGeometry(geo.boundingBox.max.x*1.6,-zb*1.5),new THREE.MeshBasicMaterial({color:0xffe08a,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));chestIn.rotation.x=-Math.PI/2;chestIn.position.y=cut*.9;chest.add(chestIn);
  /* trésor visible à l'ouverture : vrai monticule de pièces d'or, gemmes taillées à moitié enfouies, gobelet et collier */
  {const W=geo.boundingBox.max.x*1.55,D=-zb*1.4,hh=h,base=cut*.78,MH=hh*.3;const mound=(x,z)=>{const d=Math.min(1,Math.hypot(x/(W/2),z/(D/2)));return base+MH*Math.pow(1-d*d,.8)};
   const gold=new THREE.MeshStandardMaterial({color:0xd89a28,metalness:.85,roughness:.38});
   const body=new THREE.Mesh(new THREE.SphereGeometry(1,24,12,0,Math.PI*2,0,Math.PI/2),new THREE.MeshStandardMaterial({color:0x9a6a18,metalness:.7,roughness:.5}));body.scale.set(W*.5,MH*.96,D*.5);body.position.set(0,base,zb*.05);chest.add(body);
   const coin=new THREE.CylinderGeometry(hh*.05,hh*.05,hh*.011,16);const N=420;const im=new THREE.InstancedMesh(coin,gold,N);const o=new THREE.Object3D();
   for(let i=0;i<N;i++){const a=Math.random()*6.283,r=Math.sqrt(Math.random());const x=Math.cos(a)*r*W*.5,z=Math.sin(a)*r*D*.5;o.position.set(x,mound(x,z)+Math.random()*hh*.012,z+zb*.05);o.rotation.set((Math.random()-.5)*.9,Math.random()*6,(Math.random()-.5)*.9);o.updateMatrix();im.setMatrixAt(i,o.matrix)}
   chest.add(im);const gc=[0xe0103a,0x1a6aff,0x18c85a,0x9a2aff,0xffffff,0xff8a10];
   /* gemmes taillées : brillant (couronne + pavillon à facettes), ovale, émeraude ; cœur lumineux et éclat scintillant */
   const gemCut=(kind,r)=>{let pts;if(kind===0)pts=[[0,-.9],[1,0],[.92,.12],[.55,.32],[0,.32]];else if(kind===1)pts=[[0,-.7],[.7,-.25],[1,0],[.85,.22],[.45,.34],[0,.34]];else pts=[[0,-.5],[.95,-.1],[1,0],[1,.1],[.7,.3],[0,.3]];
    const g=new THREE.LatheGeometry(pts.map(([x,y])=>new THREE.Vector2(x*r,y*r)),kind===2?4:8);if(kind===1)g.scale(1,1,.72);if(kind===2)g.scale(1.25,1,.8);return g.toNonIndexed()};
   const spk=new THREE.SpriteMaterial({map:TEX.soft,color:0xffffff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.55});
   for(let i=0;i<12;i++){const c=new THREE.Color(gc[i%6]);const kind=i%3,r=hh*(.07+Math.random()*.03);const geo2=gemCut(kind,r);geo2.computeVertexNormals();
    const mat=new THREE.MeshPhysicalMaterial({color:c,metalness:.05,roughness:.02,clearcoat:1,clearcoatRoughness:0,specularIntensity:1,specularColor:new THREE.Color(1,1,1),sheen:.5,sheenColor:c.clone().lerp(new THREE.Color(1,1,1),.5),emissive:c,emissiveIntensity:.12,flatShading:true});
    const g=new THREE.Group();const shell=new THREE.Mesh(geo2,mat);const core=new THREE.Mesh(new THREE.OctahedronGeometry(r*.35,0),new THREE.MeshBasicMaterial({color:c.clone().lerp(new THREE.Color(1,1,1),.4),transparent:true,opacity:.85}));core.position.y=-r*.15;g.add(core,shell);
    if(i%2===0){const sp=new THREE.Sprite(spk);sp.scale.setScalar(r*1.1);sp.position.set(r*.3,r*.4,0);g.add(sp)}
    const a=Math.random()*6.283,rr=Math.sqrt(Math.random())*.8;const x=Math.cos(a)*rr*W*.5,z=Math.sin(a)*rr*D*.5;g.position.set(x,mound(x,z)+r*.45,z+zb*.05);g.rotation.set((Math.random()-.5)*.5,Math.random()*6,(Math.random()-.5)*.5);chest.add(g)}
   const gob=new THREE.Group();const lat=[];for(const [r,y] of [[.01,0],[.06,0],[.06,.012],[.012,.02],[.012,.09],[.035,.1],[.075,.17],[.08,.2]])lat.push(new THREE.Vector2(r*hh,y*hh));const cupG=new THREE.LatheGeometry(lat,20);const cup=new THREE.Mesh(cupG,gold);gob.add(cup);
   for(let k=0;k<3;k++){const gem=new THREE.Mesh(new THREE.OctahedronGeometry(hh*.014,0),new THREE.MeshStandardMaterial({color:0xe0103a,emissive:0xe0103a,emissiveIntensity:.6}));const a=k/3*6.283;gem.position.set(Math.cos(a)*hh*.072,hh*.15,Math.sin(a)*hh*.072);gob.add(gem)}
   gob.position.set(W*.2,mound(W*.2,-D*.12)-hh*.02,-D*.12+zb*.05);gob.rotation.z=.12;chest.add(gob);
   const neck=new THREE.Mesh(new THREE.TorusGeometry(hh*.11,hh*.008,6,40),gold);neck.rotation.x=Math.PI/2-.35;neck.position.set(-W*.22,mound(-W*.22,D*.1)+hh*.01,D*.1+zb*.05);chest.add(neck);
   chestIn.material.color.set(0xffc860)}
  const s=1.0/h;chest.scale.setScalar(s);const x=px(chestZ);chest.position.set(x,H(x,chestZ),chestZ);chest.rotation.y=Math.PI;scene.add(chest);chest.visible=false}
 // herbe animée : touffes de brins courbes, plus denses au bord du chemin
 const grassU={t:{value:0}};
 {function tuft(nb,hMin,hMax,spread){const P=[],Ht=[],Sd=[];for(let b=0;b<nb;b++){const a=Math.random()*6.283,r=Math.sqrt(Math.random())*spread,bx=Math.cos(a)*r,bz=Math.sin(a)*r,w=.022+Math.random()*.022,hh=rnd(hMin,hMax);
    const ry=Math.random()*Math.PI*2,c=Math.cos(ry),sn=Math.sin(ry);const bend=rnd(.15,.45)*hh,seed=Math.random();const SEG=4;const row=[];
    for(let k=0;k<=SEG;k++){const t=k/SEG,ww=w*(1-t*.92),off=bend*t*t;row.push([[-ww,t*hh,off],[ww,t*hh,off]])}
    const put=([lx,ly,lz],t)=>{P.push(bx+lx*c+lz*sn,ly,bz-lx*sn+lz*c);Ht.push(t);Sd.push(seed)};
    for(let k=0;k<SEG;k++){const A0=row[k][0],A1=row[k][1],B0=row[k+1][0],B1=row[k+1][1],t0=k/SEG,t1=(k+1)/SEG;put(A0,t0);put(A1,t0);put(B0,t1);put(A1,t0);put(B1,t1);put(B0,t1)}}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(new Array(P.length).fill(0).map((_,i)=>i%3===1?1:0),3));
   g.setAttribute('ht',new THREE.Float32BufferAttribute(Ht,1));g.setAttribute('sd',new THREE.Float32BufferAttribute(Sd,1));return g}
  const gm=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.85,side:THREE.DoubleSide});
  gm.onBeforeCompile=s=>{s.uniforms.t=grassU.t;s.uniforms.tz=CUT.tgt;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float ht;attribute float sd;uniform float t;varying float vH;varying float vS;varying vec3 vIP;')
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    vH=ht;vS=sd;vec3 ip=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz;vIP=ip;
    float gust=sin(t*.6+ip.x*.05+ip.z*.08)*.5+.5;float wv=sin(t*1.9+ip.x*.4+ip.z*.25+sd*3.)*(.5+gust)+.35*sin(t*3.3+ip.z*.9+sd*6.);
    float k=ht*ht;transformed.x+=wv*.09*k;transformed.z+=(wv*.05+gust*.06)*k;transformed.y-=abs(wv)*.02*k;`);
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vH;varying float vS;varying vec3 vIP;\nfloat gh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\nfloat gn(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),u.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),u.x),u.y);}')
    .replace('#include <color_fragment>',`#include <color_fragment>
     float v=fract(sin(dot(vIP.xz,vec2(12.9898,78.233)))*43758.5);float pv=fract(vS*7.31+v);
     float nn=gn(vIP.xz*.07),nb=gn(vIP.xz*.18+5.);
     vec3 base=mix(${v3(BIO.blades.b0)},${v3(BIO.blades.b1)},smoothstep(.2,.8,nn));
     vec3 mid=mix(${v3(BIO.blades.m0)},${v3(BIO.blades.m1)},smoothstep(.2,.8,nn));
     vec3 tip=mix(${v3(BIO.blades.t0)},${v3(BIO.blades.t1)},pv);tip=mix(tip,${v3(BIO.blades.ty)},smoothstep(.58,.78,nb)*.65);mid=mix(mid,(${v3(BIO.blades.m1)}+${v3(BIO.blades.ty)})*.5,smoothstep(.58,.78,nb)*.5);
     if(pv>.93)tip=${v3(BIO.blades.tf)};
     vec3 gc=vH<.45?mix(base,mid,vH/.45):mix(mid,tip,(vH-.45)/.55);diffuseColor.rgb=gc;`)
    .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);')
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\n totalEmissiveRadiance+=${v3(BIO.blades.em)}*vH*vH;`)};
  gm.customProgramCacheKey=()=>'grass3';
  const M=new THREE.Matrix4();const okG=(x,z)=>Math.hypot(x-POND.x,z-POND.z)>POND.r+.5&&clearing(x,z)<.42;
  function plant(geo,list){const im=new THREE.InstancedMesh(geo,gm,list.length);list.forEach(([x,z,sc],i)=>{M.makeRotationY(Math.random()*6.3);M.scale(V(sc,sc*rnd(.85,1.2),sc));M.setPosition(x,H(x,z)-.04,z);im.setMatrixAt(i,M)});im.receiveShadow=true;scene.add(im);return im}
  // gazon dense et court
  const lawn=[];for(let i=0;i<12000*BIO.blades.lawn;i++){const z=rnd(-18,LEN+24),side=Math.random()<.5?-1:1,d=Math.pow(Math.random(),1.35)*15+2.3,x=px(z)+side*d;if(okG(x,z))lawn.push([x,z,rnd(.8,1.25)])}
  if(lawn.length)plant(tuft(10,.18,.42,.28),lawn);
  // hautes herbes en bordure du chemin et en touffes
  const tall=[];for(let i=0;i<3200*BIO.blades.tall;i++){const z=rnd(-18,LEN+24),side=Math.random()<.5?-1:1,d=Math.random()<.55?rnd(2.1,3.4):rnd(3.4,13),x=px(z)+side*d;if(okG(x,z))tall.push([x,z,rnd(.85,1.3)])}
  if(tall.length)plant(tuft(9,.5,.95,.22),tall);
  // touffes qui débordent sur le chemin
  const edge=[];for(let i=0;i<700*BIO.blades.edge;i++){const z=rnd(-18,LEN+24),side=Math.random()<.5?-1:1,d=rnd(1.5,2.3),x=px(z)+side*d;if(okG(x,z))edge.push([x,z,rnd(.6,1)])}
  if(edge.length)plant(tuft(8,.15,.35,.2),edge);
  // fleurs des champs
  const NFL=(lawn.length&&tall.length)?BIO.flowers.n:0;const fl=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.05,0),new THREE.MeshStandardMaterial({color:0xffffff,emissive:0x111111,roughness:.6}),Math.max(1,NFL));const cols=BIO.flowers.cols;fl.count=NFL;
  for(let i=0;i<NFL;i++){const [x,z]=(i%3?lawn:tall)[(Math.random()*(i%3?lawn:tall).length)|0];const xx=x+rnd(-.3,.3),zz=z+rnd(-.3,.3);M.makeScale(1,.55,1);M.setPosition(xx,H(xx,zz)+rnd(.28,.55),zz);fl.setMatrixAt(i,M);fl.setColorAt(i,C(cols[i%5]))}scene.add(fl);
  // cailloux et galets sur le chemin
  const pg=new THREE.DodecahedronGeometry(.1,0);const pm=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.85});const NP=650;const peb=new THREE.InstancedMesh(pg,pm,NP);
  for(let i=0;i<NP;i++){const z=rnd(-14,LEN+18);const ed=Math.random()<.6;const x=px(z)+(ed?(Math.random()<.5?-1:1)*rnd(1.3,2.3):rnd(-1.6,1.6));const sc=ed?rnd(.5,2.2):rnd(.35,.9);
   M.compose(V(x,H(x,z)+.01,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(0,3),rnd(0,6),rnd(0,3))),V(sc*rnd(.9,1.4),sc*rnd(.4,.7),sc));peb.setMatrixAt(i,M);const g=rnd(.38,.55);peb.setColorAt(i,new THREE.Color(g*BIO.pebble[0],g*BIO.pebble[1],g*BIO.pebble[2]))}
  peb.castShadow=true;peb.receiveShadow=true;scene.add(peb);
  // dalles plates à moitié enfouies dans le chemin, comme une vieille route
  {const sg=new THREE.CylinderGeometry(1,1,.12,7,1);const NS=BIO.slabs;const sl=new THREE.InstancedMesh(sg,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.9}),NS);let k=0;
   for(let z=-12;z<LEN+16&&k<NS;z+=rnd(1.4,3.4)){if(Math.abs(z-ARENA.z)<ARENA.r-1)continue;const x=px(z)+rnd(-.9,.9),r=rnd(.28,.5);M.compose(V(x,H(x,z)-.03,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(-.06,.06),rnd(0,6),rnd(-.06,.06))),V(r*rnd(1,1.5),1,r));sl.setMatrixAt(k,M);const g=rnd(.26,.36);sl.setColorAt(k,new THREE.Color(g*BIO.slab[0],g*BIO.slab[1],g*BIO.slab[2]));k++}
   sl.count=k;sl.receiveShadow=true;scene.add(sl)}
  // fougères sauvages : frondes arquées en éventail
  const fc=document.createElement('canvas');fc.width=64;fc.height=256;const fx2=fc.getContext('2d');fx2.strokeStyle='#4a6a1a';fx2.lineWidth=3;fx2.beginPath();fx2.moveTo(32,256);fx2.lineTo(32,4);fx2.stroke();
  for(let y=246;y>8;y-=7){const t=1-y/256,w=26*Math.sin(Math.min(1,t*1.15)*Math.PI)*(1-t*.35)+3;for(const sd of [-1,1]){const gr=fx2.createLinearGradient(32,y,32+sd*w,y-6);gr.addColorStop(0,'#2f5a14');gr.addColorStop(1,'#8fbf3a');fx2.fillStyle=gr;fx2.beginPath();fx2.ellipse(32+sd*w/2,y-3,w/2,3.2,sd*-.25,0,Math.PI*2);fx2.fill()}}
  const ft=new THREE.CanvasTexture(fc);ft.colorSpace=THREE.SRGBColorSpace;
  const FP=[],FU=[],FH=[];const nf=8;for(let f=0;f<nf;f++){const a=f/nf*Math.PI*2+rnd(-.3,.3),L=rnd(.75,1.25),lift=rnd(.7,1.1),SEG=6,W=.2;const dir=V(Math.cos(a),0,Math.sin(a)),side=V(-dir.z,0,dir.x);const roll=rnd(-.4,.4);
   const pt=(t,u)=>{const fw=L*t,y=L*lift*(.95*t-.8*t*t);const p=dir.clone().multiplyScalar(fw*.95).add(V(0,y,0)).addScaledVector(side,u*W);p.y+=u*roll*W;return p};
   for(let k=0;k<SEG;k++){const t0=k/SEG,t1=(k+1)/SEG;const q=[[pt(t0,-1),0,t0],[pt(t0,1),1,t0],[pt(t1,-1),0,t1],[pt(t1,1),1,t1]];for(const i of [0,1,2,1,3,2]){const [p,u,t]=q[i];FP.push(p.x,p.y,p.z);FU.push(u,t);FH.push(t)}}}
  const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.Float32BufferAttribute(FP,3));fg.setAttribute('uv',new THREE.Float32BufferAttribute(FU,2));fg.setAttribute('ht',new THREE.Float32BufferAttribute(FH,1));fg.setAttribute('normal',new THREE.Float32BufferAttribute(FP.map((_,i)=>i%3===1?1:0),3));
  const fm=new THREE.MeshStandardMaterial({map:ft,alphaTest:.45,side:THREE.DoubleSide,roughness:.8});
  fm.onBeforeCompile=sh=>{sh.uniforms.t=grassU.t;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float ht;uniform float t;varying float vFh;').replace('#include <begin_vertex>',`#include <begin_vertex>\nvFh=ht;vec3 ip=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz;float wv=sin(t*1.4+ip.x*.3+ip.z*.2);transformed.x+=wv*.05*ht;transformed.y+=sin(t*2.2+ip.z)*.03*ht;`);
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vFh;').replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);').replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb*=mix(.45,1.05,vFh);')};
  fm.customProgramCacheKey=()=>'fern';
  const ferns=[];for(let i=0;i<420*BIO.ferns;i++){const z=rnd(-16,LEN+22),side=Math.random()<.5?-1:1,d=Math.random()<.45?rnd(2.4,4.5):rnd(4.5,14),x=px(z)+side*d;if(okG(x,z)&&Math.abs(x-px(z))>2.3)ferns.push([x,z])}
  // autour des arbres aussi
  for(const tr of trees.concat(trees2))if(Math.random()<.5*Math.min(1,BIO.ferns)){const a=Math.random()*6.3,r=rnd(1,2.2);const x=tr.x+Math.cos(a)*r,z=tr.z+Math.sin(a)*r;if(okG(x,z)&&Math.abs(x-px(z))>2.5)ferns.push([x,z])}
  const fim=new THREE.InstancedMesh(fg,fm,Math.max(1,ferns.length));fim.count=ferns.length;ferns.forEach(([x,z],i)=>{const sc=rnd(.7,1.5);M.compose(V(x,H(x,z)-.05,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(-.12,.12),rnd(0,6.3),rnd(-.12,.12))),V(sc,sc*rnd(.8,1.15),sc));fim.setMatrixAt(i,M);fim.setColorAt(i,new THREE.Color().setHSL(rnd(BIO.fernHue[0],BIO.fernHue[1]),rnd(.45,.65),rnd(.42,.55)))});
  fim.receiveShadow=true;fim.castShadow=true;scene.add(fim)}
 // rayons de lumière
 const shafts=[];for(let i=0;i<BIO.shafts.n;i++){const z=rnd(0,LEN),x=px(z)+rnd(-9,9);const m=new THREE.Mesh(new THREE.PlaneGeometry(rnd(2,4),22),new THREE.MeshBasicMaterial({map:TEX.beam,color:BIO.shafts.col,transparent:true,opacity:.11,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false}));m.position.set(x,H(x,z)+9,z);m.rotation.set(0,rnd(-.6,.6),.35);m.userData.ph=Math.random()*6;scene.add(m);shafts.push(m)}
 // particules
 const preFx=new Set(scene.children);
 const P=new Particles(scene,4500,TEX.soft);const PS=new Particles(scene,1500,TEX.spark);const PP=new Particles(scene,800,TEX.petal);
 const fx=new FX(scene,P,(x,z)=>H(x,z));installRoots(fx,P);
 const rootBind=(t,life)=>fx.roots(t,{life,r:Math.max(.38,Math.min(1.9,(t.radius||.5)*.84)),h:headPos(t).y-t.pos.y-.2,n:t.boss?9:6,leaves:t.boss?22:17});
 /* effets de sorts haute intensité : ils s'ajoutent automatiquement aux impacts, colonnes, marques et ondes existants */
 const vfx=new VFX(scene,cam,(x,z)=>H(x,z));
 {const g0=fx.glow.bind(fx),p0=fx.pillar.bind(fx),d0=fx.decal.bind(fx),r0=fx.ring.bind(fx);
  fx.glow=(p,c,s,l)=>{const r=g0(p,c,s,l);if(fx.soft)return r;try{if(s>=3.5)vfx.blast(p,c,Math.min(1.5,s/5.5));else if(s>=1.6)vfx.sparks(p,8,{col:c,sp0:3,sp1:8,inten:1.6,w:.04,l0:.18,l1:.4})}catch(e){}return r};
  fx.pillar=(p,c,h=6,rr=.6,l=1)=>{const r=p0(p,c,h,rr,l);if(fx.soft)return r;try{const cc=new THREE.Color(c);if(rr<.75){for(let i=0;i<4;i++)vfx.later(i*.12,()=>vfx.sparks(p.clone().add(new THREE.Vector3((Math.random()-.5),.2,(Math.random()-.5))),7,{col:cc,sp0:1.5,sp1:4,up:true,g:-4,drag:.6,inten:1.6,l0:.6,l1:1.1,w:.05}))}else vfx.column(p,{c0:cc.clone().lerp(new THREE.Color(1,1,1),.75),c1:cc,c2:cc.clone().multiplyScalar(.3),r:rr*1.1,h:h*1.6,life:l*1.15,inten:.22,freq:1.8,spd:3})}catch(e){}return r};
  const isShadow=c=>{const h={};new THREE.Color(c).getHSL(h);return h.h>.7&&h.h<.86&&h.s>.4};
  fx.decal=(p,c,sz,l,tex,spin,fi)=>{if(isShadow(c))return null;const r=d0(p,c,sz,l,tex,spin,fi);if(fx.soft)return r;try{if(sz>=5)vfx.scorch(p,{size:sz*.9,glow:c,burn:0x120a06,life:Math.max(3,l*2),inten:1.4})}catch(e){}return r};
  fx.ring=(p,c,a,b,l,y)=>{if(isShadow(c))return null;const r=r0(p,c,a,b,l,y);if(fx.soft)return r;try{if(b>=4)vfx.shock(p,{color:c,r1:b*1.1,life:Math.max(.4,l||.5),inten:1.1})}catch(e){}return r}}
 const fxObjs=new Set(scene.children.filter(o=>!preFx.has(o)));
 // soins et boucliers : lumière tamisée (couleurs atténuées, sans explosion ni marque au sol)
 const SOFT=(f,k=.3)=>{const m0=fx.mat,g1=fx.glow;fx.soft=true;fx.mat=function(t,c,o,sd){return m0.call(fx,t,new THREE.Color(c).multiplyScalar(k),o,sd)};fx.glow=(p,c,sz,l)=>g1(p,new THREE.Color(c).multiplyScalar(k),sz*.6,l);try{f()}finally{fx.soft=false;fx.mat=m0;fx.glow=g1}};
 const softShield=(u,c,life)=>vfx.shield('b'+u.idx,()=>u.alive&&u.shield>0?chestPos(u):(vfx.fadeShield('b'+u.idx),chestPos(u)),c,life,1.2*(u.scale||1));
 // lucioles & feuilles (permanentes)
 const amb=[];for(const A0 of BIO.amb)for(let i=0;i<A0.n;i++){const z=rnd(-10,LEN+20),x=px(z)+rnd(-12,12);amb.push({x,z,y:H(x,z)+rnd(.4,3),ph:Math.random()*9,kind:A0.k,c:A0.c||[1,1,1],up:A0.up||0})}
 /* décors propres à la région */
 const props=[];buildProps();
 function buildProps(){const glowM=c=>new THREE.SpriteMaterial({map:TEX.soft,color:c,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.55,fog:false});
  /* registre d'occupation : aucun décor ne doit en traverser un autre */
  const occ=[];for(const L of [trees,trees2])for(const t of L)occ.push([t.x,t.z,1.3]);for(const L of [bushes,rocks,logs,mush])for(const t of L)if(t&&t.x!=null)occ.push([t.x,t.z,.9]);
  const free=(x,z,r)=>occ.every(o=>Math.hypot(o[0]-x,o[1]-z)>o[2]+r),reg=(x,z,r)=>{occ.push([x,z,r]);return true};
  /* objets du pack KayKit (CC0) : même échelle pour tout le kit */
  const KS=BIO.kkScale||5.5;const kk=(n,sc=1)=>{const src=KK[n];if(!src)return null;if(!n.startsWith('building'))sc*=n.startsWith('fence')?.45:.6;const m=src.clone(true);m.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});m.scale.setScalar(KS*sc);const w=new THREE.Group();w.add(m);w.userData.h=new THREE.Box3().setFromObject(m).max.y;return w};
  const pickW=l=>{let t=Math.random()*l.reduce((a,b)=>a+b[1],0);for(const e of l){t-=e[1];if(t<=0)return e}return l[0]};
  const put=(g,x,z,ry,sink=0)=>{g.position.set(x,H(x,z)-sink,z);g.rotation.y=ry;scene.add(g);props.push(g);if(g.userData.glow){const sp=new THREE.Sprite(glowM(g.userData.glow.col));sp.scale.setScalar(1.6);sp.position.copy(g.userData.glow.pos);g.add(sp)}return g};
  for(const P00 of BIO.props){const P0={...P00,n:Math.round(P00.n*LEN/96)};const k=P0.k;
   if(k==='lantern'){for(let i=0;i<P0.n;i++){const z=-8+i*(LEN+14)/P0.n+rnd(-.5,.5),side=i%2?1:-1,x=px(z)+side*2.9;if(clearing(x,z)>.5||!free(x,z,.8))continue;reg(x,z,.8);put(makeProp('lantern'),x,z,side>0?Math.PI:0)}}
   else if(k==='skyl'){for(let i=0;i<P0.n;i++){const z=rnd(-5,LEN+20),x=px(z)+rnd(-14,14);const g=put(makeProp('skyl'),x,z,0);g.position.y+=rnd(6,14);g.userData.y0=g.position.y;g.userData.ph=Math.random()*6}}
   else if(k==='fence'){for(let i=0;i<P0.n;i++){const z=-10+i*(LEN+14)/P0.n,side=i%2?1:-1,x=px(z)+side*rnd(4.6,5.2);if(clearing(x,z)>.3)continue;const dz=1,ang=Math.atan2(px(z+dz)-px(z),dz);put(makeProp('fence'),x,z,ang+Math.PI/2,0)}}
   else if(k==='street'&&BIO.kk){/* mobilier KayKit : piles de tonneaux et caisses, brouettes, bois, tentes, clôtures */
     const mkPile=()=>{const g=new THREE.Group();const items=['barrel','barrel','crate_A_big','crate_B_big','crate_long_A','sack','crate_open','crate_A_small'];const slots=[[0,0],[.75,0],[0,.75],[.75,.75],[.37,-.72]];const nI=2+(Math.random()*3|0);
       for(let i=0;i<nI;i++){const it=kk(items[(Math.random()*items.length)|0]);if(!it)continue;it.position.set(slots[i][0]-.37,0,slots[i][1]-.37);it.rotation.y=Math.random()*6.3;g.add(it)}
       if(Math.random()<.4){const t=kk(Math.random()<.5?'crate_A_small':'sack');if(t){t.position.set(-.37,.72,-.37);g.add(t)}}return g};
     const mkPallet=()=>{const g=kk('pallet')||new THREE.Group();for(let i=0;i<3;i++){const sk=kk('sack');if(sk){sk.position.set((i-1)*.5,.35,(Math.random()-.5)*.4);sk.rotation.y=Math.random()*3;g.add(sk)}}return g};
     const KD=[['tree',10,1.2],['pile',30,1.5],['wheelbarrow',8,1.1],['lumber',8,1.4],['pallet',8,1],['tent',6,1.3],['fence',10,1.2],['bucket',6,.45],['flag',4,.4]];let n=0,last='';
     for(let t=0;t<900&&n<P0.n;t++){const e=pickW(KD);if(e[0]===last&&e[0]!=='pile')continue;const z=rnd(-12,LEN+16),side=Math.random()<.5?-1:1,r=e[2],x=px(z)+side*rnd(2.9+r*.6,5+r*.5);
      if(!okSpot(x,z,2.6)||clearing(x,z)>.2||!free(x,z,r))continue;let g=null;
      if(e[0]==='tree')g=kk(Math.random()<.5?'tree_single_A':'tree_single_B',rnd(.9,1.25));else if(e[0]==='pile')g=mkPile();else if(e[0]==='wheelbarrow')g=kk('wheelbarrow');else if(e[0]==='lumber')g=kk('resource_lumber');else if(e[0]==='pallet')g=mkPallet();else if(e[0]==='tent')g=kk('tent');
      else if(e[0]==='fence'){g=new THREE.Group();const seg=kk('fence_wood_straight');const seg2=kk(Math.random()<.4?'fence_wood_straight_gate':'fence_wood_straight');if(seg&&seg2){seg.position.x=-.45;seg2.position.x=.45;g.add(seg,seg2)}}
      else if(e[0]==='bucket')g=kk(Math.random()<.5?'bucket_water':'bucket_empty');else if(e[0]==='stone')g=kk('resource_stone');else if(e[0]==='flag')g=kk(Math.random()<.5?'flag_red':'flag_blue');
      if(!g)continue;reg(x,z,r);last=e[0];const dz=1,ang=Math.atan2(px(z+dz)-px(z),dz);put(g,x,z,ang+(side<0?Math.PI/2:-Math.PI/2)+(e[0]==='fence'?0:rnd(-.5,.5)),0);n++}}
   else if(k==='street'){let n=0;const R0={barrels:.95,crates:.95,planter:.6,stall:1.8,well:1.5,cart:1.8,hay:1.1,hayroll:1.4,bench:.9,sign:.45,woodpile:1.5};
     const kinds=BIO.streetKinds||['barrels','crates','planter','stall','cart','hay','bench','woodpile','sign','barrels','planter','crates','stall','hay','well'];let wells=0,last='';
     for(let t=0;t<900&&n<P0.n;t++){const z=rnd(-12,LEN+16),side=Math.random()<.5?-1:1;let kk=kinds[(Math.random()*kinds.length)|0];if(kk===last)continue;if(kk==='well'){if(wells>=2)continue}
      const r=R0[kk]||1,x=px(z)+side*(kk==='stall'||kk==='cart'||kk==='well'?rnd(3.8,4.8):rnd(3.2,5.2));if(!okSpot(x,z,2.6)||clearing(x,z)>.2||!free(x,z,r))continue;
      if(kk==='well')wells++;reg(x,z,r);last=kk;const dz=1,ang=Math.atan2(px(z+dz)-px(z),dz);put(makeProp(kk,{seed:t*31+7}),x,z,ang+(side<0?Math.PI/2:-Math.PI/2)+rnd(-.2,.2),0);n++}}
   else if(k==='house'&&BIO.kk){/* village : vrais bâtiments variés, alignés de part et d'autre de la rue, porte vers la rue */
     const T=[['home_A',30,2.6],['home_B',26,3.1],['tavern',8,3.9],['blacksmith',8,3.8],['market',8,4.6],['lumbermill',5,4],['church',3,3.6],['well',6,1.9]],cols=['red','blue','yellow','green'],cnt={};let n=0;
     for(const side of [-1,1]){let z=-14+rnd(0,2);while(z<LEN+18&&n<P0.n){let e=pickW(T);if(e[0]==='church'&&cnt.church)e=T[0];if((cnt[e[0]]||0)>=(e[0].startsWith('home')?99:2))e=T[(Math.random()*2)|0];
       const r=e[2];let x=0,zc=0,ok1=false,ok2=false;for(let tr=0;tr<10&&!(ok1&&ok2);tr++){zc=z+r+(tr?rnd(-1.5,1.5):0);x=px(zc)+side*(r+3.9+tr*.7+rnd(0,.8));ok1=okSpot(x,zc,4.2);ok2=free(x,zc,r)}if(ok1&&ok2){const bn='building_'+e[0]+'_'+cols[(Math.random()*4)|0],g=kk(bn);if(g){reg(x,zc,r);const dz=1,ang=Math.atan2(px(zc+dz)-px(zc),dz);put(g,x,zc,ang+(side<0?Math.PI/2:-Math.PI/2)+rnd(-.05,.05),.02);cnt[e[0]]=(cnt[e[0]]||0)+1;n++}}
       z+=2*r+rnd(.6,2.6)+(Math.random()<.15?rnd(3,6):0)}}}
   else if(k==='house'&&P0.near){/* quelques jolies maisons à colombages, espacées, porte vers la rue */let n=0;const hz=[];for(let t=0;t<600&&n<P0.n;t++){const z=rnd(-8,LEN+12),side=Math.random()<.5?-1:1,d=rnd(8,9.6),x=px(z)+side*d;
     if(hz.some(q=>Math.abs(q-z)<11)||!okSpot(x,z,5.5)||!free(x,z,3.6))continue;hz.push(z);reg(x,z,3.6);const dz=1,ang=Math.atan2(px(z+dz)-px(z),dz);put(makeProp('house',{seed:n*131+t*7+11,fancy:1}),x,z,ang+(side<0?Math.PI/2:-Math.PI/2)+rnd(-.05,.05),.1);n++}}
   else if(k==='house'&&P0.far){/* maisons du village au loin, derrière les champs, dans la brume dorée */let n=0;for(let t=0;t<500&&n<P0.n;t++){const z=rnd(-10,LEN+20),side=Math.random()<.5?-1:1,d=rnd(24,34),x=px(z)+side*d;if(!free(x,z,3.4))continue;reg(x,z,3.4);put(makeProp('house',{seed:n*131+t*7+11,fancy:1}),x,z,(side<0?Math.PI/2:-Math.PI/2)+rnd(-.3,.3),.1);n++}}
   else if(k==='fields'){/* champs de blé dorés, bordés d'une clôture côté chemin */const st=new THREE.CylinderGeometry(.016,.022,1,4);st.translate(0,.5,0);const hd=new THREE.SphereGeometry(.06,6,4);hd.scale(1,3,1);hd.translate(0,1.05,0);
     const geo=mergeGeometries([st.toNonIndexed(),hd.toNonIndexed()]);const mat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.85});const M=[],C=[];const tmp=new THREE.Object3D(),col=new THREE.Color();let n=0;
     for(let t=0;t<300&&n<P0.n;t++){const z0=rnd(-10,LEN+14),side=Math.random()<.5?-1:1,d0=rnd(5.6,7),W=rnd(7,11),D=rnd(8,13);const zc=z0+W/2,xc=px(zc)+side*(d0+D/2);
      if(clearing(xc,zc)>.05||!free(xc,zc,Math.max(W,D)*.5))continue;let ok=true;for(let a=0;a<=W;a+=2.5)if(!okSpot(px(z0+a)+side*d0,z0+a,4.5))ok=false;if(!ok)continue;
      for(let a=-W/2;a<=W/2;a+=2.2)for(let b=-D/2;b<=D/2;b+=2.2)reg(xc+side*b,zc+a,1.2);
      const N=Math.round(W*D*20);for(let i=0;i<N;i++){const zz=z0+Math.random()*W,dd=d0+Math.random()*D,xx=px(zz)+side*dd;tmp.position.set(xx,H(xx,zz)-.05,zz);tmp.rotation.set((Math.random()-.5)*.25,Math.random()*6,(Math.random()-.5)*.25);const sc=rnd(.85,1.25);tmp.scale.set(1,sc,1);tmp.updateMatrix();M.push(tmp.matrix.clone());C.push(col.setHSL(rnd(.11,.14),rnd(.7,.85),rnd(.55,.7)).clone())}
      for(let a=.9;a<W;a+=1.95){const zz=z0+a,xx=px(zz)+side*(d0-.5);const dz=1,ang=Math.atan2(px(zz+dz)-px(zz),dz);put(makeProp('fence'),xx,zz,ang+Math.PI/2,0)}n++}
     if(M.length){const im=new THREE.InstancedMesh(geo,mat,M.length);M.forEach((m,i)=>{im.setMatrixAt(i,m);im.setColorAt(i,C[i])});im.castShadow=true;im.receiveShadow=true;scene.add(im)}}
   else if(k==='house'){let n=0;window.__vHouses=[];for(const side of [-1,1]){let z=-15+rnd(0,3);while(z<LEN+18&&n<P0.n){const row=Math.random()<.22?2:1;/* parfois une maison en retrait, en 2e rangée */
     for(let rw=0;rw<row;rw++){const d=rw?rnd(13.5,15.5):rnd(7.2,8.2),x=px(z)+side*d,sc=rnd(.9,1.15);const r=3.1*sc;
      if(okSpot(x,z,5.5)&&free(x,z,r)){reg(x,z,r);const dz=1,ang=Math.atan2(px(z+dz)-px(z),dz);const ry=ang+(side<0?Math.PI/2:-Math.PI/2)+rnd(-.06,.06);const g=put(makeProp('house',{seed:n*131+Math.abs((z*7)|0)+11}),x,z,ry,.1);g.scale.setScalar(sc);window.__vHouses.push({x,z,ry,side,sc,front:!rw});n++}}
     z+=rnd(6.2,8.5)+(Math.random()<.18?rnd(4,7):0)}}}
   else if(k==='pillar'){for(let i=0;i<P0.n/2;i++){const z=-6+i*(LEN+10)/(P0.n/2);if(Math.abs(z-ARENA.z)<ARENA.r+1)continue;for(const side of [-1,1]){const x=px(z)+side*3.4;put(makeProp('pillar'),x,z,0,.05)}}
    for(let i=0;i<10;i++){const a=i/10*Math.PI*2;const x=px(ARENA.z)+Math.cos(a)*(ARENA.r+1.5),z=ARENA.z+Math.sin(a)*(ARENA.r+1.5);if(Math.abs(x-px(z))>3)put(makeProp('pillar'),x,z,0,.05)}}
   else if(k==='palm'&&P0.oasis){for(let i=0;i<P0.n;i++){const a=i/P0.n*6.28+rnd(-.2,.2),r=POND.r+rnd(1.2,3.2);put(makeProp('palm'),POND.x+Math.cos(a)*r,POND.z+Math.sin(a)*r,Math.random()*6)}}
   else if(k==='vine'){const T0=trees.concat(trees2);for(let i=0;i<P0.n&&T0.length;i++){const tr=T0[(Math.random()*T0.length)|0];const g=makeProp('vine');const a=Math.random()*6.3;const x=tr.x+Math.cos(a)*rnd(1,2.5),z=tr.z+Math.sin(a)*rnd(1,2.5);if(Math.abs(x-px(z))<3)continue;put(g,x,z,0);g.position.y+=Math.max(0,tr.h*.75-g.userData.h)}}
   else{const near={crystal:[3.6,14],palm:[4.5,15],cactus:[3.5,16],obelisk:[6,13],spike:[4,15],shell:[1.6,2.6]}[k]||[4,14];let n=0;for(let t=0;t<P0.n*6&&n<P0.n;t++){const z=rnd(-15,LEN+20),side=Math.random()<.5?-1:1,x=px(z)+side*rnd(near[0],near[1]);if(!okSpot(x,z,k==='shell'?1.4:3.3))continue;const g=makeProp(k,{col:P0.col});const sc=k==='crystal'?rnd(.7,1.6):k==='spike'?rnd(.8,1.5):1;g.scale.setScalar(sc);put(g,x,z,Math.random()*6.3,k==='shell'?-.02:.08);n++}}}}

 /* Tour : le terrain extérieur traversait le dallage : on masque tout ce qui n'est pas la salle */
 if(TW)for(const o of scene.children)if(!o.isLight&&!o.isPoints&&!o.userData.keep&&!fxObjs.has(o)&&!(o.material&&o.material.side===THREE.BackSide))o.visible=false;
 /* ----- unités ----- */
 const units=[];const huds=$('.x3-huds');
 function mkHud(u){const d=document.createElement('div');d.className='x3-hp '+(u.side==='h'?'h':'m')+(u.boss?' boss':'');d.innerHTML='<i class="sh"></i><i class="v"></i>';huds.appendChild(d);u.hud=d;u.hudV=d.querySelector('.v');u.hudS=d.querySelector('.sh')}
 function animSetup(u,obj,clips){u.mixer=new THREE.AnimationMixer(obj);u.acts={};for(const k in clips){if(!clips[k])continue;u.acts[k]=u.mixer.clipAction(clips[k])}}
 function play(u,k,o={}){const a=u.acts&&u.acts[k];if(!a)return 0;if(u.curK===k&&!o.restart)return a.getClip().duration/(a.timeScale||1);a.reset();a.timeScale=o.ts||1;a.setLoop(o.once?THREE.LoopOnce:THREE.LoopRepeat);a.clampWhenFinished=!!o.once;a.play();
  if(u.cur&&u.cur!==a)a.crossFadeFrom(u.cur,o.fade??.18,false);u.cur=a;u.curK=k;return a.getClip().duration/a.timeScale}
 // héros 3D
 function setupHero3D(u,d,gltf,anim){const m=gltf.scene;u.bones={};m.traverse(o=>{if(o.isMesh&&d.lift&&!o.material._lf){/* cuir et métal moins noirs : moins de métal, léger rebond de lumière */const q=o.material;q._lf=1;q.metalness*=.3;q.emissive=new THREE.Color(1,1,1).multiplyScalar(d.lift);q.emissiveMap=q.map;q.emissiveIntensity=1;q.needsUpdate=true}if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false}if(o.isMesh&&d.backTint&&!o.material._bt){/* trous du maillage : la face intérieure prend la couleur du tissu */const mt=o.material,c=d.backTint;mt._bt=1;mt.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n if(!gl_FrontFacing) diffuseColor.rgb=mix(diffuseColor.rgb,vec3('+c.join(',')+'),.95);')};mt.customProgramCacheKey=()=>'bt'+c.join('_');mt.needsUpdate=true}if(o.isBone)u.bones[o.name]=o});
  const B=n=>u.bones['mixamorig'+n];u.B=B;u.root.add(m);u.root.scale.setScalar(d.scale);u.scale=d.scale;u.root.updateMatrixWorld(true);
  const S=d.hand,sg=S==='Right'?1:-1;u.fistQ={};
  const curl=(n,ax,a)=>{const b=B(n);if(!b)return;const Pq=new THREE.Quaternion();b.parent.getWorldQuaternion(Pq);const Qw=new THREE.Quaternion().setFromAxisAngle(ax,a);b.quaternion.copy(Pq.clone().invert().multiply(Qw).multiply(Pq).multiply(b.quaternion));b.updateMatrixWorld(true);u.fistQ[b.name]=b.quaternion.clone()};
  curl(S+'HandMiddle1',V(0,0,1),1.35*sg);curl(S+'HandMiddle2',V(0,0,1),1.3*sg);curl(S+'HandMiddle3',V(0,0,1),1.0*sg);curl(S+'HandThumb1',V(1,0,0),.35);curl(S+'HandThumb2',V(0,0,1),.55*sg);curl(S+'HandThumb3',V(0,0,1),.35*sg);
  const w=d.weapon==='sword'?mkSword():d.weapon==='dagger'?mkDagger():d.weapon==='harp'?mkHarp():d.weapon==='staff'?(d.sun?mkSunStaff():mkStaff()):mkBow();w.traverse(o=>o.castShadow=true);u.w=w;
  const h=B(S+'Hand'),m1=B(S+'HandMiddle1'),t1=B(S+'HandThumb1');
  const hp=V().setFromMatrixPosition(h.matrixWorld),mp=V().setFromMatrixPosition(m1.matrixWorld),tp=V().setFromMatrixPosition(t1.matrixWorld);
  const fing=mp.clone().sub(hp).normalize(),palmN=V(0,-1,0);const thumbSide=V().crossVectors(fing,palmN).normalize();if(thumbSide.dot(tp.clone().sub(hp))<0)thumbSide.negate();
  const axis=d.weapon==='bow'?thumbSide.clone():thumbSide.clone().addScaledVector(fing,-.18).addScaledVector(palmN,-.4).normalize();
  const grip=hp.clone().addScaledVector(fing,.075*d.scale).addScaledVector(palmN,.03*d.scale);const Hq=new THREE.Quaternion();h.getWorldQuaternion(Hq);
  const Dq=new THREE.Quaternion().setFromUnitVectors(V(0,1,0),axis);const want=fing.clone().sub(axis.clone().multiplyScalar(fing.dot(axis))).normalize();const xNow=V(1,0,0).applyQuaternion(Dq);
  let ang=Math.atan2(V().crossVectors(xNow,want).dot(axis),xNow.dot(want));if(d.weapon==='bow')ang+=Math.PI;Dq.premultiply(new THREE.Quaternion().setFromAxisAngle(axis,ang));
  u.handT={p:h.worldToLocal(grip.clone()),q:Hq.clone().invert().multiply(Dq)};h.add(w);w.position.copy(u.handT.p);w.quaternion.copy(u.handT.q);
  if(d.dual){const S2='Left',s2=-1;curl(S2+'HandMiddle1',V(0,0,1),1.35*s2);curl(S2+'HandMiddle2',V(0,0,1),1.3*s2);curl(S2+'HandMiddle3',V(0,0,1),1.0*s2);curl(S2+'HandThumb1',V(1,0,0),.35);curl(S2+'HandThumb2',V(0,0,1),.55*s2);curl(S2+'HandThumb3',V(0,0,1),.35*s2);
   const w2=mkDagger();w2.traverse(o=>o.castShadow=true);const h2=B(S2+'Hand'),m2=B(S2+'HandMiddle1'),t2=B(S2+'HandThumb1');if(h2&&m2&&t2){const hp2=V().setFromMatrixPosition(h2.matrixWorld),mp2=V().setFromMatrixPosition(m2.matrixWorld),tp2=V().setFromMatrixPosition(t2.matrixWorld);
    const f2=mp2.clone().sub(hp2).normalize();let ts2=V().crossVectors(f2,palmN).normalize();if(ts2.dot(tp2.clone().sub(hp2))<0)ts2.negate();const ax2=ts2.clone().addScaledVector(f2,-.18).addScaledVector(palmN,-.4).normalize();
    const g2=hp2.clone().addScaledVector(f2,.075*d.scale).addScaledVector(palmN,.03*d.scale);const Hq2=new THREE.Quaternion();h2.getWorldQuaternion(Hq2);const D2=new THREE.Quaternion().setFromUnitVectors(V(0,1,0),ax2);
    const want2=f2.clone().sub(ax2.clone().multiplyScalar(f2.dot(ax2))).normalize();const xn2=V(1,0,0).applyQuaternion(D2);D2.premultiply(new THREE.Quaternion().setFromAxisAngle(ax2,Math.atan2(V().crossVectors(xn2,want2).dot(ax2),xn2.dot(want2))));
    h2.add(w2);w2.position.copy(h2.worldToLocal(g2.clone()));w2.quaternion.copy(Hq2.clone().invert().multiply(D2));u.w2=w2}}
  if(d.wings){const s2=B('Spine2'),p=V().setFromMatrixPosition(s2.matrixWorld),Q=new THREE.Quaternion();s2.getWorldQuaternion(Q);Q.invert();u.wings={l:[],y:.6,r:-.38,a:.07,p:Math.random()*6};
   for(const sd of [1,-1]){const w=mkWing(d.wings,d.wingCol,d.wingTex);w.traverse(o=>o.castShadow=true);s2.add(w);w.position.copy(s2.worldToLocal(V(p.x+sd*.045*d.scale,p.y+.1*d.scale,p.z-(d.wingZ||.13)*d.scale)));w.quaternion.copy(Q);w.scale.x=sd;u.wings.l.push(w)}}
  if(d.shield){/* sanglé à l'avant-bras gauche : face vers le dos de la main, pointe vers le bas une fois le coude plié */
   curl('LeftHandMiddle1',V(0,0,1),-1.2);curl('LeftHandMiddle2',V(0,0,1),-1.1);const sh=mkShield(d.shield);sh.traverse(o=>o.castShadow=true);const fa=B('LeftForeArm'),lh=B('LeftHand'),fp=V().setFromMatrixPosition(fa.matrixWorld),hp3=V().setFromMatrixPosition(lh.matrixWorld);
   const fd=hp3.clone().sub(fp).normalize(),nn=V(0,1,0).addScaledVector(fd,-fd.y).normalize(),upv=V().crossVectors(fd,nn).normalize();
   const Mx=new THREE.Matrix4().makeBasis(V().crossVectors(upv,nn),upv,nn),Fq=new THREE.Quaternion();fa.getWorldQuaternion(Fq);
   fa.add(sh);sh.position.copy(fa.worldToLocal(fp.clone().lerp(hp3,.62).addScaledVector(nn,.03*d.scale).addScaledVector(upv,-.09*d.scale)));sh.quaternion.copy(Fq.invert().multiply(new THREE.Quaternion().setFromRotationMatrix(Mx)));u.shd=sh}
  const sp=B('Spine2');const Sq=new THREE.Quaternion();sp.getWorldQuaternion(Sq);
  const dir=d.weapon==='bow'?V(-.75,-1,0).normalize():d.weapon==='staff'?V(.35,-1,0).normalize():V(.5,-1,0).normalize();const Bq=new THREE.Quaternion().setFromUnitVectors(V(0,1,0),dir);
  const zNow=V(0,0,1).applyQuaternion(Bq);const a2=Math.atan2(V().crossVectors(zNow,V(0,0,1)).dot(dir),zNow.dot(V(0,0,1)));Bq.premultiply(new THREE.Quaternion().setFromAxisAngle(dir,a2));
  const spP=V().setFromMatrixPosition(sp.matrixWorld);const sc=d.scale;
  const backPos=d.weapon==='staff'?V(spP.x-.05*sc,spP.y,spP.z-.19*sc):d.weapon==='bow'?V(spP.x+.02*sc,spP.y-.02*sc,spP.z-.24*sc):V(spP.x-.17*sc,spP.y+.26*sc,spP.z-.2*sc);
  u.backT={p:sp.worldToLocal(backPos),q:Sq.clone().invert().multiply(Bq)};
  if(d.weapon==='bow'){const qv=mkQuiver();qv.traverse(o=>o.castShadow=true);sp.add(qv);qv.position.copy(sp.worldToLocal(V(spP.x-.12*sc,spP.y+.02*sc,spP.z-.17*sc)));qv.quaternion.copy(Sq.clone().invert().multiply(new THREE.Quaternion().setFromAxisAngle(V(0,0,1),-.35)))}
  // animations
  const clips={};if(d.glb){for(const k in d.clipMap){const c=gltf.animations.find(a=>a.name===d.clipMap[k]);if(c)clips[k]=stripRoot(c.clone())}}else if(d.pack){for(const k in d.map){const p=anim[d.map[k]];if(p)clips[k]=stripRoot(clipFromPack(k,p))}}else Object.keys(d.gltfClips).forEach((k,j)=>{clips[k]=stripRoot(anim[j].animations[0])});
  animSetup(u,m,clips);u.weaponKind=d.weapon==='harp'?'staff':d.weapon;u.inHandAlways=d.inHandAlways}
 function hold(u,inHand){if(!u.w)return;const par=inHand?u.B((HERO3D[u.id]).hand+'Hand'):u.B('Spine2'),T=inHand?u.handT:u.backT;if(u.w.parent!==par)par.add(u.w);u.w.position.copy(T.p);u.w.quaternion.copy(T.q);u.inHand=inHand}
 const SEGS=[['LeftUpLeg','LeftLeg',.085],['LeftLeg','LeftFoot',.07],['RightUpLeg','RightLeg',.085],['RightLeg','RightFoot',.07],['Hips','Spine2',.14],['Spine2','Head',.09]];
 const CAND=[];for(const ax of [[1,0,0],[0,0,1]])for(const a of [.25,-.25,.5,-.5,.8,-.8,1.1,-1.1])CAND.push(new THREE.Quaternion().setFromAxisAngle(V(...ax),a));
 const _p=V(),_a=V(),_b=V(),_ab=V();
 function avoid(u,dt){if(!u.inHand||!u.w)return;const B=u.B;u.root.updateMatrixWorld(true);
  const seg=SEGS.map(([a,b,r])=>[V().setFromMatrixPosition(B(a).matrixWorld),V().setFromMatrixPosition(B(b).matrixWorld),r*u.scale]);const [s0,s1]=u.w.userData.seg;
  const clear=()=>{let md=9;for(let i=0;i<=8;i++){_p.set(0,s0+(s1-s0)*i/8,0).applyMatrix4(u.w.matrixWorld);for(const [a,b,r] of seg){_ab.subVectors(b,a);const t=clamp(_ab.dot(_b.subVectors(_p,a))/_ab.lengthSq(),0,1);md=Math.min(md,_p.distanceTo(_a.copy(a).addScaledVector(_ab,t))-r)}}return md};
  u.w.quaternion.copy(u.handT.q);u.w.updateMatrixWorld(true);let target=new THREE.Quaternion();
  if(clear()<.02){let best=-9;for(const c of CAND){u.w.quaternion.copy(u.handT.q).multiply(c);u.w.updateMatrixWorld(true);const d=clear();if(d>.02){target=c;break}if(d>best){best=d;target=c}}}
  u.avoidQ=u.avoidQ||new THREE.Quaternion();u.avoidQ.slerp(target,Math.min(1,dt*25));u.w.quaternion.copy(u.handT.q).multiply(u.avoidQ)}
 // héros en 2D (illustration debout dans la 3D)
 function setupBillboard(u,tex){if(!tex){const c=document.createElement('canvas');c.width=64;c.height=128;const g=c.getContext('2d');g.fillStyle='#ffffffcc';g.beginPath();g.arc(32,22,14,0,7);g.fill();g.fillRect(16,38,32,80);tex=new THREE.CanvasTexture(c)}const img=tex.image;const asp=img?img.width/img.height:.6;const h=1.85,w=h*asp;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:tex,transparent:true,alphaTest:.35,side:THREE.DoubleSide,roughness:.9}));m.geometry.translate(0,h/2,0);m.castShadow=true;
  const pivot=new THREE.Group();pivot.add(m);u.root.add(pivot);u.bill=pivot;u.billMesh=m;u.scale=1}

 const heroUnits=[];
 // formation : corps-à-corps devant
 // formation choisie par le joueur : première ligne devant, arrière-garde derrière (sinon : corps-à-corps devant)
 const isFront=h=>h.front!=null?!!h.front:MELEE.has(h.cls);
 const order=heroesCfg.map((h,i)=>i).sort((a,b)=>(isFront(heroesCfg[b])?1:0)-(isFront(heroesCfg[a])?1:0));
 const nF=order.filter(i=>isFront(heroesCfg[i])).length,nB=order.length-nF;
 const SLOTS=order.map((idx,k)=>k<nF?[(k-(nF-1)/2)*1.7,0]:[((k-nF)-(nB-1)/2)*1.7,nF?-2.9:0]);
 order.forEach((idx,slot)=>{const h=heroesCfg[idx];const u={front:isFront(h),side:'h',id:h.id,name:h.name,cls:h.cls,el:h.el,maxHp:h.hp,hp:h.hp0!=null?Math.max(1,Math.round(h.hp*h.hp0)):h.hp,atk:h.atk,def:h.def,spd:h.spd||100,alive:true,shield:0,slot:SLOTS[slot],root:new THREE.Group(),idx,face:h.face,
  radius:.45,range:MELEE.has(h.cls)?1.6:6.5,atkT:0,busy:0,cd:[0,0,0],kills:0,scale:1,ifx:h.ifx||[],sp:new Set(h.sp||[]),critB:h.critB||0,ultB:h.ultB||0,acnt:0,phx:(h.sp||[]).includes('phoenix')?1:0};
  u.pos=u.root.position;scene.add(u.root);
  const g=heroG[idx];if(g){setupHero3D(u,HERO3D[h.id],g[0],g[1]);u.kind='skel'}else{setupBillboard(u,artT[idx]);u.kind='bill'}
  u.skills=skillsFor(u);u.cd=u.skills.map((s,i)=>i===0?0:s.cd*(i===1?.5:1)*0);
  const z=(TW?ARENA.z-5.5:-6)+u.slot[1];u.pos.set(px(z)+u.slot[0],H(px(z),z),z);mkHud(u);units.push(u);heroUnits.push(u)});
 {const ang=heroUnits.some(u=>u.sp.has('angel'));for(const u of heroUnits){if(ang)u.save1=true;if(u.sp.has('wavesh'))u.shield=u.maxHp*.15}}
 // monstres
 const monTpl={};for(const k in monG){const g=monG[k];g.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false}});monTpl[k]=g}
 const ELB={feu:0xff6a2a,eau:0x3ac8ff,nature:0x5aff6a,lumiere:0xffe07a,ombre:0xa060ff};
 function mkBlob(type,el,boss){const col=type==='spirit'&&boss&&BIO.boss.col?BIO.boss.col:ELB[el]||0x8fffd0;const g=new THREE.Group();const body=new THREE.Group();g.add(body);
  if(type==='slime'){const m=new THREE.MeshPhysicalMaterial({color:col,roughness:.15,metalness:0,transmission:.25,thickness:.6,transparent:true,opacity:.86,emissive:C(col).multiplyScalar(.18),clearcoat:1,clearcoatRoughness:.1});
   const b=new THREE.Mesh(new THREE.SphereGeometry(.55,28,20),m);b.scale.set(1,.78,1);b.position.y=.43;b.castShadow=true;body.add(b);
   const core=new THREE.Mesh(new THREE.SphereGeometry(.16,12,10),new THREE.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:1.6}));core.position.set(.05,.38,-.05);body.add(core);
   const eyeM=new THREE.MeshStandardMaterial({color:0x101018,roughness:.2});const hiM=new THREE.MeshBasicMaterial({color:0xffffff});
   for(const sx of [-1,1]){const e=new THREE.Mesh(new THREE.SphereGeometry(.075,10,8),eyeM);e.scale.y=1.3;e.position.set(sx*.17,.55,.47);body.add(e);const h=new THREE.Mesh(new THREE.SphereGeometry(.025,6,6),hiM);h.position.set(sx*.17+.02,.58,.535);body.add(h)}
   g.userData={h:.9,body}}
  else{const core=new THREE.Mesh(new THREE.SphereGeometry(.3,18,14),new THREE.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:2.2,roughness:.3}));body.add(core);
   const shell=new THREE.Mesh(new THREE.SphereGeometry(.52,20,16),new THREE.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:.5,transparent:true,opacity:.28,depthWrite:false,roughness:.2}));body.add(shell);
   const rings=[];for(let i=0;i<2;i++){const r=new THREE.Mesh(new THREE.TorusGeometry(.62+i*.14,.018,6,40),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.7,blending:THREE.AdditiveBlending,depthWrite:false}));r.rotation.x=Math.PI/2+(i?.5:-.4);body.add(r);rings.push(r)}
   const eyeM=new THREE.MeshBasicMaterial({color:0xffffff});for(const sx of [-1,1]){const e=new THREE.Mesh(new THREE.SphereGeometry(.06,8,6),eyeM);e.scale.set(1,.55,.6);e.position.set(sx*.12,.06,.29);body.add(e)}
   if(boss&&RG==='village'){const lan=new THREE.Mesh(new THREE.CylinderGeometry(.36,.28,.7,12,1,true),new THREE.MeshStandardMaterial({color:0xc03020,emissive:0xff5020,emissiveIntensity:.8,side:THREE.DoubleSide,transparent:true,opacity:.75}));body.add(lan);for(const y of [.38,-.38]){const c=new THREE.Mesh(new THREE.CylinderGeometry(.3,.3,.06,12),new THREE.MeshStandardMaterial({color:0x2a2018,metalness:.6}));c.position.y=y;body.add(c)}}
   body.position.y=1.1;g.userData={h:1.6,body,rings,col}}
  return g}
 function spawnMonster(type,boss,pos,stats){
  if(PROC.has(type)){const obj=mkBlob(type,stats.el,boss);const sc=boss?(BIO.boss.scale||2.5):type==='spirit'?1:1.15;obj.scale.setScalar(sc);
   const u={side:'m',type,boss,name:boss?(cfg.stage.bossName||'Gardien'):type==='spirit'?'Esprit':'Slime',maxHp:stats.hp,hp:stats.hp,atk:stats.atk,def:stats.def,spd:stats.spd,alive:false,dormant:true,shield:0,root:new THREE.Group(),radius:(type==='spirit'?.5:.6)*sc,range:type==='spirit'?(boss?6:5):(.6*sc+1.1),atkT:0,busy:0,scale:sc,el:stats.el||'nature',spCount:0,flash:0,kind:'blob',ph:Math.random()*6,mode:'idle',lunge:0};
   u.pos=u.root.position;u.root.add(obj);u.obj=obj;u.mats=[];obj.traverse(o=>{if(o.isMesh&&o.material.emissive){u.mats.push(o.material)}});u.mats.forEach(m=>m.userData.be=m.emissive.clone());u.hH=obj.userData.h*sc;u.ranged=type==='spirit';
   u.pos.copy(pos);u.pos.y=H(pos.x,pos.z);u.root.rotation.y=Math.PI;scene.add(u.root);mkHud(u);u.hud.style.display='none';units.push(u);return u}
  const def=MON3D[type];const g=monTpl[type];const obj=SkeletonUtils.clone(g.scene);
  const tnt=boss?(BIO.boss.tint??null):(BIO.mon[type]??null),bem=boss?(BIO.boss.em??null):null;
  obj.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.emissive=o.material.emissive||C(0);if(tnt!=null){const rc=C(tnt);o.material.onBeforeCompile=sh=>{sh.uniforms.rcol={value:rc};sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 rcol;').replace('#include <map_fragment>','#include <map_fragment>\n{float l=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(diffuseColor.rgb,rcol*(l*1.9+.03),.9);}')};o.material.customProgramCacheKey=()=>'rc'}if(bem!=null)o.material.emissive.set(bem);o.material.userData.be=o.material.emissive.clone()}});
  const bsc=boss&&type!=='boss'?(BIO.boss.scale||2.4):1;const u={side:'m',type,boss,name:boss?(cfg.stage.bossName||MON3D.boss.name):def.name,maxHp:stats.hp,hp:stats.hp,atk:stats.atk,def:stats.def,spd:stats.spd,alive:false,dormant:true,shield:0,root:new THREE.Group(),radius:def.radius*bsc,range:boss?3.4+(bsc>1?def.radius*bsc*.5:0):(def.radius+1.2),atkT:0,busy:0,scale:def.scale*bsc,el:stats.el||'nature',spCount:0,flash:0};
  u.pos=u.root.position;u.root.add(obj);obj.scale.setScalar(def.scale*bsc);u.obj=obj;u.mats=[];obj.traverse(o=>{if(o.isMesh)u.mats.push(o.material)});
  if(def.proc){u.kind='beast';setupBeast(u,obj)}else{u.kind='skel';const clips={};for(const k in def.clips){let n=def.clips[k],src=g,drop=false;if(n.startsWith('boss:')){src=monTpl.boss;n=n.slice(5);drop=true}const c=src.animations.find(a=>a.name===n);if(c)clips[k]=stripRoot(c.clone(),drop)}animSetup(u,obj,clips);play(u,'idle');u.mixer.update(Math.random()*3)}
  {obj.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(obj);u.hH=Math.max(.8,bb.max.y-Math.min(0,bb.min.y))}
  u.pos.copy(pos);u.pos.y=H(pos.x,pos.z);u.root.rotation.y=Math.PI;scene.add(u.root);mkHud(u);u.hud.style.display='none';units.push(u);return u}
 // slime et esprit : animation procédurale
 function blobPose(u,dt){const b=u.obj.userData.body;u.ph+=dt*(u.mode==='run'?9:3);
  if(u.mode==='dead'){u.deadT=(u.deadT||0)+dt;const k=Math.min(1,u.deadT/.5);b.scale.set(1+k*.6,Math.max(.05,1-k),1+k*.6);if(u.type==='spirit'){b.scale.setScalar(Math.max(.01,1-k));b.position.y=1.1+k*.8}return}
  if(u.type==='slime'){const s=Math.sin(u.ph);const hop=u.mode==='run'?Math.max(0,s)*.35:Math.max(0,s)*.04;b.position.y=hop;const sq=u.mode==='run'?(s<0?1+s*.25:1+.12*s):1+.05*s;b.scale.set(1/Math.sqrt(sq),sq,1/Math.sqrt(sq));
   if(u.lunge>0){const k=Math.sin((1-u.lunge)*Math.PI);b.position.z=.7*k;b.position.y+=.35*k;u.lunge=Math.max(0,u.lunge-dt*2.6)}else b.position.z=0}
  else{b.position.y=1.1+Math.sin(u.ph*.7)*.18;const rg=u.obj.userData.rings;if(rg){rg[0].rotation.z+=dt*2;rg[1].rotation.z-=dt*1.4}if(Math.random()<.5){const p=V(u.pos.x,u.pos.y+b.position.y*u.scale,u.pos.z);const c=C(u.obj.userData.col);P.emit({x:p.x+rnd(-.2,.2)*u.scale,y:p.y,z:p.z+rnd(-.2,.2)*u.scale,vx:rnd(-.2,.2),vy:rnd(.2,.8),vz:rnd(-.2,.2),life:rnd(.4,.8),s0:.25*u.scale,s1:0,r:c.r,gc:c.g,b:c.b,a0:.8})}
   if(u.lunge>0){const k=Math.sin((1-u.lunge)*Math.PI);b.scale.setScalar(1+.25*k);u.lunge=Math.max(0,u.lunge-dt*2.6)}else b.scale.setScalar(1)}}
 // loup : animation procédurale (trot, morsure, chute)
 function setupBeast(u,obj){const bones={};obj.traverse(o=>{if(o.isBone)bones[o.name]=o});u.bb=bones;obj.updateMatrixWorld(true);
  const head=V().setFromMatrixPosition(bones.head.matrixWorld),hips=V().setFromMatrixPosition(bones.hips.matrixWorld);u.beastFlip=head.z<hips.z;if(u.beastFlip)obj.rotation.y=Math.PI;
  const minY=new THREE.Box3().setFromObject(obj).min.y;obj.position.y=-minY;u.order=[];obj.traverse(o=>{if(o.isBone)u.order.push(o)});u.rest={};for(const b of u.order)u.rest[b.name]=b.quaternion.clone();u.ph=Math.random()*6;u.mode='idle';u.lunge=0}
 const _q=new THREE.Quaternion(),_q2=new THREE.Quaternion(),_ax=V();
 function beastPose(u,dt){const b=u.bb,obj=u.obj;for(const bn of u.order)bn.quaternion.copy(u.rest[bn.name]);
  const moving=u.mode==='run',sp=moving?11:2.2;u.ph+=dt*sp;const s=Math.sin(u.ph),c=Math.cos(u.ph);obj.updateMatrixWorld(true);
  const side=V(1,0,0).applyQuaternion(obj.getWorldQuaternion(_q2)),up=V(0,1,0);
  const rot=(bone,axis,a)=>{if(!bone||!a)return;const Pq=new THREE.Quaternion();bone.parent.getWorldQuaternion(Pq);_q.setFromAxisAngle(axis,a);bone.quaternion.copy(Pq.clone().invert().multiply(_q).multiply(Pq).multiply(bone.quaternion));bone.updateMatrixWorld(true)};
  if(u.mode==='dead'){u.deadT=(u.deadT||0)+dt;const k=Math.min(1,u.deadT/.6);obj.rotation.z=k*1.4*(u.beastFlip?-1:1);obj.position.y=obj.position.y*0+(-new THREE.Box3().min.y||0)*0;return}
  const A=moving?.55:.06,f=u.beastFlip?-1:1;
  rot(b.spine_03,side,(moving?.06*Math.sin(u.ph*2):.02*s)*f);rot(b.neck1,side,(moving?.12*Math.sin(u.ph*2):.05*Math.sin(u.ph*.5))*f);
  rot(b.frontUprL,side,A*s*f);rot(b.frontUprR,side,-A*s*f);rot(b.rearLegL_01,side,-A*s*f);rot(b.rearLegR_01,side,A*s*f);
  rot(b.frontLwrL,side,-Math.max(0,c)*A*.9*f);rot(b.frontLwrR,side,-Math.max(0,-c)*A*.9*f);rot(b.rearLwrL,side,Math.max(0,-c)*A*.8*f);rot(b.rearLwrR,side,Math.max(0,c)*A*.8*f);
  rot(b.tail_01,up,.35*Math.sin(u.ph*(moving?1:.8)));rot(b.tail2,up,.25*Math.sin(u.ph*(moving?1:.8)-.6));
  if(u.lunge>0){const k=Math.sin((1-u.lunge)*Math.PI);rot(b.neck1,side,-.5*k*f);rot(b.head,side,.4*k*f);rot(b.jaw,side,.6*k*f);u.lunge=Math.max(0,u.lunge-dt*2.4);obj.position.z=(u.beastFlip?-1:1)*0+0;u.obj.position.z=.55*k}else u.obj.position.z=0;
  u.obj.position.y=(u.obj.userData.y0??(u.obj.userData.y0=u.obj.position.y))+(moving?Math.abs(Math.sin(u.ph))*.08:0)}

 /* ----- vagues ----- */
 const waves=cfg.stage.waves;const nW=waves.length;const waveZ=TW?waves.map(()=>ARENA.z+2.6):(()=>{const hb=waves.length&&waves[nW-1].some(m=>m.boss),nn=hb?nW-1:nW,zEnd=hb?ARENA.z-26:LEN-28;return waves.map((w,i)=>hb&&i===nW-1?ARENA.z:nn<=1?34:18+i*(zEnd-18)/(nn-1))})();
 const waveMons=waves.map((w,i)=>{const z0=waveZ[i];const n=w.length;return w.map((m,j)=>{const type=m.boss?BIO.boss.type:TM(m.type);const off=n===1?0:(j/(n-1)-.5)*Math.min(6,n*2.2);const z=z0+(m.boss?3:Math.abs(off)*.35+rnd(0,1.2));const x=px(z)+off;
   return spawnMonster(type,!!m.boss,V(x,0,z),Object.assign({el:m.el},m.boss?cfg.monBoss:cfg.mon))})});
 for(const u of units){u.spd0=u.spd;if(RG==='lagon'&&!(u.side==='h'&&u.el==='eau')){u.spd*=.75;u.spd0=u.spd;u.mvK=.8}}let windT=6;
 let waveI=0,state='travel',T=0,speed=cfg.spd||1,auto=cfg.auto!==false,ended=false,kills=0,goldFx=0;
 const bossU=units.find(u=>u.boss);

 /* ----- interface ----- */
 $('.x3-title').textContent=cfg.stage.title||'';
 const setWave=()=>{$('.x3-wave').textContent=state==='chest'||waveI>=nW?'✔ Zone nettoyée':(waves[waveI].some(m=>m.boss)?'👑 Boss':`Vague ${waveI+1}/${nW}`)};setWave();
 const bA=$('.x3-auto'),bS=$('.x3-spd');const upd=()=>{bA.classList.toggle('on',auto);bS.textContent='×'+speed};upd();
 bA.onclick=()=>{auto=!auto;upd();cfg.onPref&&cfg.onPref({auto,spd:speed})};bS.onclick=()=>{speed=speed===1?2:speed===2?3:1;upd();cfg.onPref&&cfg.onPref({auto,spd:speed})};
 $('.x3-quit').onclick=()=>{if(ended)return;if(confirm('Quitter l\'expédition ?'))finish(false,true)};
 const barEl=$('.x3-bar');
 {const jz=$('.x3-jz'),jb=$('.x3-joy'),jk=jb.querySelector('i');let pid=null,ox=0,oy=0;const R=48;
  const home=()=>{jb.style.left='';jb.style.top='';jb.classList.remove('act');jk.style.transform=''};
  jz.addEventListener('pointerdown',e=>{if(pid!==null)return;pid=e.pointerId;jz.setPointerCapture(pid);const r=jz.getBoundingClientRect();ox=e.clientX;oy=e.clientY;jb.style.left=(ox-r.left)+'px';jb.style.top=(oy-r.top)+'px';jb.classList.add('act');e.preventDefault()});
  jz.addEventListener('pointermove',e=>{if(e.pointerId!==pid)return;let dx=e.clientX-ox,dy=e.clientY-oy;const L=Math.hypot(dx,dy);if(L>R){dx*=R/L;dy*=R/L}jk.style.transform=`translate(${dx}px,${dy}px)`;joy.x=dx/R;joy.y=-dy/R;joy.on=true});
  const up=e=>{if(e.pointerId!==pid)return;pid=null;joy.on=false;joy.x=joy.y=0;home()};jz.addEventListener('pointerup',up);jz.addEventListener('pointercancel',up);
  const K={};const kupd=()=>{const x=(K.ArrowRight||K.KeyD?1:0)-(K.ArrowLeft||K.KeyA||K.KeyQ?1:0),y=(K.ArrowUp||K.KeyW||K.KeyZ?1:0)-(K.ArrowDown||K.KeyS?1:0);if(pid!==null)return;joy.x=x;joy.y=y;joy.on=!!(x||y);const L=Math.hypot(x,y)||1;jk.style.transform=joy.on?`translate(${x/L*R}px,${-y/L*R}px)`:'';jb.classList.toggle('act',joy.on)};
  const kd=e=>{if(/Arrow|Key[WASDZQ]/.test(e.code)){K[e.code]=1;kupd()}},ku=e=>{K[e.code]=0;kupd()};addEventListener('keydown',kd);addEventListener('keyup',ku);jz._off=()=>{removeEventListener('keydown',kd);removeEventListener('keyup',ku)}}
 heroUnits.slice().sort((a,b)=>a.idx-b.idx).forEach(u=>{const d=document.createElement('div');d.className='x3-hc';d.style.setProperty('--ec','#'+C(ELC[u.el]||0xffffff).getHexString());
  d.innerHTML=`<div class="x3-face">${u.face||''}</div><div class="x3-hinfo"><b>${u.name}</b><div class="x3-hbar"><i></i></div></div><div class="x3-sk">${u.skills.map((s,i)=>`<button class="x3-btn ${i===2?'ult':''}" data-i="${i}" title="${s.name==='Ultime'?'':s.name}"><span class="ic">${s.icon}</span><span class="cdv"></span><span class="cdt"></span></button>`).join('')}</div>`;
  d.querySelectorAll('.x3-btn').forEach(b=>b.onclick=e=>{e.stopPropagation();tryCast(u,+b.dataset.i,true)});u.card=d;u.cardBar=d.querySelector('.x3-hbar i');u.btns=[...d.querySelectorAll('.x3-btn')];barEl.appendChild(d)});
 function banner(txt,col){const b=$('.x3-banner');b.textContent=txt;b.style.setProperty('--bc',col||'#ffd27a');b.classList.remove('on');void b.offsetWidth;b.classList.add('on')}
 const proj=V();function screen(p){proj.copy(p).project(cam);return [(proj.x*.5+.5)*root.clientWidth,(-proj.y*.5+.5)*root.clientHeight,proj.z<1]}
 function floatTxt(p,txt,cls){const [x,y,ok]=screen(p);if(!ok)return;const d=document.createElement('div');d.className='x3-ft '+(cls||'');d.textContent=txt;d.style.left=x+'px';d.style.top=y+'px';huds.appendChild(d);setTimeout(()=>d.remove(),1100)}

 /* ----- combat ----- */
 const timers=[];const later=(s,f)=>timers.push({t:T+s,f});
 const alive=s=>units.filter(u=>u.side===s&&u.alive);
 const headPos=u=>V(u.pos.x,u.pos.y+(u.side==='h'?1.85*u.scale:(u.hH?u.hH+.25:(u.boss?4.6:u.type==='beast'?1.5:2.0*u.scale/1.1))),u.pos.z);
 const chestPos=u=>V(u.pos.x,u.pos.y+(u.side==='h'?1.1*u.scale:(u.hH?u.hH*.58:(u.boss?2.8:1.0*u.scale))),u.pos.z);
 const SX=(k,...a)=>{try{window.SFX&&window.SFX[k]&&window.SFX[k](...a)}catch(e){}};
 function dmg(a,t,mult,o={}){if(!t.alive)return 0;if(a.side==='h'&&a.el==='ombre'&&!o.dot){try{const tp=chestPos(t);const ch=a._chain&&T-a._chain.t<.25&&a._chain.u!==t&&a._chain.u.alive;const fromP=ch?chestPos(a._chain.u):chestPos(a).add(V(0,.25,0));vfx.later(ch?.06:0,()=>vfx.lightning(fromP,tp,0xb45cff,{branches:ch?2:3}));a._chain={t:T,u:t}}catch(e){}}const em=elemMult(a.el,t.el);const crit=o.crit??Math.random()<(a.side==='h'?.12+(a.critB||0):.06);if(a.sp){if(a.castU>T&&a.ultB)mult*=1+a.ultB;if(a.sp.has('exec')&&t.hp/t.maxHp<.3)mult*=1.5}let v=a.atk*a.atk/(a.atk+t.def)*mult*em*rnd(.92,1.08);if(crit)v*=1.6;if(a.buffT>T)v*=1.25;v=Math.max(1,Math.round(v));
  if(t.shield>0){const ab=Math.min(t.shield,v);t.shield-=ab;v-=ab;if(ab>0&&v===0){floatTxt(headPos(t),'Bloqué','sh');return 0}}
  if(RG==='jungle'&&t.alive&&!o.nproc&&Math.random()<.2&&!(t.psn&&t.psn.until>T)){t.psn={until:T+3,v:t.maxHp*.025,next:T+.5,src:a}}
  if(RG==='faille'&&a.alive&&a!==t){a.hp=Math.min(a.maxHp,a.hp+v*.15)}
  if(a.side==='h')STA(a).d+=Math.min(v,Math.max(0,t.hp));if(t.side==='h')STA(t).t+=Math.min(v,Math.max(0,t.hp));t.hp-=v;if(a.side==='h'){if(o.snd!==0)(MELEE.has(a.cls)?SX('sword',crit):SX('impact',a.el,crit))}else SX('hurt');floatTxt(headPos(t),(crit?'💥':em>1?'▲':em<1?'▼':'')+v,crit?'crit':em>1?'adv':em<1?'mal':t.side==='h'?'hurt':'');
  if(t.side==='m'){t.flash=1;}else{t.hitFlash=1}
  if(t.hp<=0&&t.phx){t.phx=0;t.hp=Math.round(t.maxHp*.4);fx.pillar(t.pos,C(0xff8a3a),8,1,1.4);P.burst(chestPos(t),60,{cols:[C(0xffd070),C(0xff6a1a)],sp0:2,sp1:6,up:true,g:-2,l0:.6,l1:1.2,s0:.2,s1:.45});floatTxt(headPos(t),'🔥 Renaissance !','heal')}
  if(t.hp<=0&&t.save1){t.save1=false;t.hp=1;fx.pillar(t.pos,C(0xfff3a8),6,.8,1);floatTxt(headPos(t),'🪽 Sauvé !','heal')}
  if(t.hp<=0){t.hp=0;die(t,a)}
  if(a.sp&&a.side==='h'&&a.sp.has('drain')&&a.alive)a.hp=Math.min(a.maxHp,a.hp+v*.1);
  if(t.sp&&t.sp.has('thorns')&&a.side==='m'&&a.alive&&!o.nproc)dmg(t,a,.15*v/Math.max(1,t.atk*t.atk/(t.atk+a.def)),{nproc:1});
  if(a.sp&&a.side==='h'&&!o.nproc&&!(a.castT>T)&&t.side==='m')talProc(a,t,crit);
  if(a.side==='h'&&!o.nproc&&a.ifx&&a.ifx.length&&a.castT>T&&t.side==='m')procFx(a,t);
  return v}
 // ----- effets d'équipement (déclenchés par les compétences) -----
 function procFx(a,t){t.fxCd=t.fxCd||{};for(const f of a.ifx){const l=f.lv;if((t.fxCd[f.k]||0)>T&&f.k!=='shadow')continue;t.fxCd[f.k]=T+.8;
  ({chain:'zap',burn:'cast',aqua:'cast',entangle:'cast',shadow:'cast'})[f.k]&&SX(f.k==='chain'?'zap':'cast',{burn:'feu',aqua:'eau',entangle:'nature',shadow:'ombre'}[f.k]);
  if(f.k==='chain'){let from=t;const hit=new Set([t]);for(let k=0;k<1+l;k++){let b=null,bd=7;for(const e of alive('m')){if(e.dormant||hit.has(e))continue;const d=dist(from,e);if(d<bd){bd=d;b=e}}if(!b)break;hit.add(b);const src=from;later(.08+k*.1,()=>{if(!b.alive)return;fx.bolt(chestPos(src),chestPos(b),C(0xa8e4ff),40,()=>{fx.glow(chestPos(b),C(0xbfeeff),2.2,.25);PS.burst(chestPos(b),10,{col:C(0xd8f4ff),sp0:2,sp1:5,l0:.15,l1:.3,s0:.1,s1:.2});dmg(a,b,.3+.1*l,{nproc:1})},'spark',.18)});from=b}}
  if(f.k==='entangle'&&t.alive){t.rootT=Math.max(t.rootT||0,T+1+.5*l);if(rootBind(t,1+.5*l))floatTxt(headPos(t),'🌿 Enchevêtré','heal')}
  if(f.k==='aqua'&&t.alive){t.slowT=Math.max(t.slowT||0,T+2+l);fx.bubble(t,C(0x4fc8ff),(2+l)/speed);floatTxt(headPos(t),'💧 Prison aqueuse','')}
  if(f.k==='burn'&&t.alive){t.burn={until:T+3+l,v:a.atk*.25*l,src:a,next:T+.5};try{vfx.burnOn(()=>t.alive?chestPos(t):null,3+l,.7*(t.scale||1))}catch(e){}floatTxt(headPos(t),'🔥 Brûlure','crit')}
  if(f.k==='shadow'&&t.alive){later(.12,()=>{if(!t.alive)return;fx.glow(chestPos(t),C(0x8a3dff),2.6,.35);P.burst(chestPos(t),18,{col:C(0x9a5aff),sp0:1,sp1:3.5,l0:.3,l1:.6,s0:.15,s1:.35,g:-1});dmg(a,t,(.35+.25*l)/Math.max(.2,a.atk/(a.atk+t.def)),{nproc:1})})}}}
 // ----- compétences spéciales des arbres de talents -----
 function talProc(a,t,crit){const S2=a.sp;a.acnt++;
  if(S2.has('ignite')&&t.alive&&Math.random()<.2){t.burn={until:T+3,v:a.atk*.3,src:a,next:T+.5};try{vfx.burnOn(()=>t.alive?chestPos(t):null,3,.65*(t.scale||1))}catch(e){}}
  if(S2.has('tide')&&t.alive&&Math.random()<.2){t.slowT=T+2.5;fx.bubble(t,C(0x8fe0ff),2.5/speed)}
  if(S2.has('roots')&&t.alive&&Math.random()<.15){t.rootT=T+1.2;rootBind(t,1.2)}
  if(S2.has('bite')&&t.alive&&Math.random()<.25)later(.12,()=>{if(!t.alive)return;fx.glow(chestPos(t),C(0x8a3dff),2.4,.3);dmg(a,t,.5/Math.max(.2,a.atk/(a.atk+t.def)),{nproc:1})});
  if(S2.has('twin')&&t.alive&&Math.random()<.25)later(.22,()=>{if(!t.alive)return;fx.slash(V(t.pos.x,t.pos.y+.9,t.pos.z),a.root.rotation.y+.6,C(0xb07aff),2,.25);dmg(a,t,1,{nproc:1});floatTxt(headPos(a),'👥','')});
  if(S2.has('judge')&&crit&&t.alive)later(.1,()=>{if(!t.alive)return;fx.pillar(t.pos,C(0xfff3a8),7,.6,.8);dmg(a,t,.6,{nproc:1})});
  if(S2.has('meteor')&&a.acnt%4===0&&t.alive){const p=t.pos.clone();fx.decal(p,C(0xff8a3a),3.5,1,TEX.runes,1);vfx.meteor(V(p.x,p.y+.3,p.z),.8,{onHit:()=>{for(const e of alive('m'))if(e.pos.distanceTo(p)<2.6)dmg(a,e,1.5,{nproc:1})}})}
  if(S2.has('bless')&&a.acnt%3===0){const lo=lowest();if(lo){heal(lo,lo.maxHp*.05,a)}}
  if(S2.has('wrath')&&a.acnt%5===0){fx.brambles(a.pos,3.2,20,1.2,RPAL.nature);fx.ring(a.pos,C(0x6dff7a),.5,6,.6);for(const e of near(a,4.5))dmg(a,e,.8,{nproc:1})}}
 function talUlt(u){const S2=u.sp;if(!S2||!S2.size)return;u.castU=T+3.5;
  if(S2.has('wavesh')){u.shield=(u.shield||0)+u.maxHp*.15;softShield(u,0x9fdcff,4/speed)}
  if(S2.has('bloom'))later(.8,()=>{for(const h of alive('h')){heal(h,h.maxHp*.1,u)}});
  if(S2.has('tidal'))later(1,()=>{const c=centroid(alive('m').filter(m=>!m.dormant));fx.ring(c,C(0x4fc8ff),1,10,1);fx.ring(c,C(0xffffff),.5,6,.7);fx.shake=Math.max(fx.shake,.8);P.burst(V(c.x,c.y+.3,c.z),90,{col:C(0x7fe6ff),sp0:3,sp1:9,up:true,g:7,l0:.6,l1:1.2,s0:.15,s1:.4});for(const e of alive('m'))if(!e.dormant&&e.pos.distanceTo(c)<9)dmg(u,e,1.2,{nproc:1})})}
 function regenFx(a){const f=a.ifx&&a.ifx.find(x=>x.k==='regen');if(!f)return;const l=f.lv;for(const h of alive('h')){h.rgn={until:T+3+l,p:.02*l,next:T+.5};vfx.shield(h,()=>chestPos(h),0xffeec0,2.2,1.15*(h.scale||1))}floatTxt(headPos(a),'✨ Lumière apaisante','heal')}
 function statusTick(){for(const u of units){if(!u.alive)continue;
  if(u.sp&&u.sp.has('spring')&&T>=(u.sprT||0)){u.sprT=T+1;if(u.hp<u.maxHp)u.hp=Math.min(u.maxHp,u.hp+u.maxHp*.03)}
  if(u.burn&&u.burn.until>T&&T>=u.burn.next){u.burn.next+=.5;u.hp-=Math.round(u.burn.v);floatTxt(headPos(u),'🔥'+Math.round(u.burn.v),'adv');if(u.hp<=0){u.hp=0;die(u,u.burn.src);continue}}
  if(u.psn&&u.psn.until>T&&T>=u.psn.next){u.psn.next+=.5;P.burst(chestPos(u),6,{col:C(0x8aff4a),sp0:.4,sp1:1.2,up:true,g:-1,l0:.3,l1:.6,s0:.12,s1:.25});u.hp-=Math.round(u.psn.v);floatTxt(headPos(u),'☠️'+Math.round(u.psn.v),'mal');if(u.hp<=0){u.hp=0;die(u,u.psn.src);continue}}
  if(u.rgn&&u.rgn.until>T&&T>=u.rgn.next){u.rgn.next+=.5;heal(u,u.maxHp*u.rgn.p);PS.burst(chestPos(u),4,{col:C(0xfff3a8),sp0:.3,sp1:1,up:true,g:-1,l0:.4,l1:.7,s0:.1,s1:.2})}}}
 function heal(t,v,src,quiet){if(!t.alive)return;if(RG==='desert')v*=.6;v=Math.round(v);if(!quiet&&src&&src.side==='h'&&v>=t.maxHp*.04){try{vfx.shield(t,()=>chestPos(t),src.cls==='soigneur'||src.el==='lumiere'?0xffe6a0:src.el==='nature'?0x9dffb0:src.el==='eau'?0x8ad8ff:0xfff0c0,3.2,1.15*(t.scale||1))}catch(e){}}const eff=Math.max(0,Math.min(v,t.maxHp-t.hp));t.hp=Math.min(t.maxHp,t.hp+v);if(src&&src.side==='h'&&eff>0)STA(src).h+=eff;floatTxt(headPos(t),'+'+v,'heal')}
 const STA=u=>u.st||(u.st={d:0,t:0,h:0});
 function die(t,a){if(t.side==='m'&&a&&a.sp&&a.sp.has('ashes')){const p=t.pos.clone();later(.15,()=>{vfx.fireExplode(V(p.x,p.y+.7,p.z),.7,{ground:false});for(const e of alive('m'))if(e!==t&&!e.dormant&&e.pos.distanceTo(p)<3.5)dmg(a,e,.8,{nproc:1})})}
  t.alive=false;t.hud.style.display='none';t.side==='m'?SX('mdeath',!!t.boss):SX('hdeath');
  if(t.side==='m'){kills++;if(a)a.kills++;if(t.kind==='beast'||t.kind==='blob'){t.mode='dead'}else play(t,'die',{once:true,fade:.1});
   later(1.3,()=>{fx.glow(chestPos(t),C(0x9fffb0),3,.6);P.burst(chestPos(t),26,{col:C(0x8dffb0),sp0:.5,sp1:2.5,up:true,l0:.6,l1:1.3,s0:.15,s1:.35,g:-.6});dropLoot(t)});
   later(t.boss?3.2:2,()=>{t.sinking=1})}
  else{play(t,'die',{once:true,fade:.1});if(t.kind==='bill'){t.billFall=1}}}
 const loot=[];
 function dropLoot(t){SX('drop');const n=t.boss?14:3+(Math.random()*3|0);const coinG=new THREE.CylinderGeometry(.11,.11,.03,14);const cm=new THREE.MeshStandardMaterial({color:0xffcf4a,metalness:.9,roughness:.25,emissive:0x6a4a00,emissiveIntensity:.6});
  for(let i=0;i<n;i++){const m=new THREE.Mesh(coinG,cm);m.position.copy(chestPos(t));const a=Math.random()*6.3,sp=rnd(1.2,3.2);loot.push({m,v:V(Math.cos(a)*sp,rnd(3,5.5),Math.sin(a)*sp),t:0,st:'fly'});scene.add(m)}
  if(Math.random()<(t.boss?1:.35)){const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.16),new THREE.MeshStandardMaterial({color:0x7fe0ff,emissive:0x2a9fd8,emissiveIntensity:1.3,metalness:.3,roughness:.1}));gem.position.copy(chestPos(t));loot.push({m:gem,v:V(rnd(-1,1),5,rnd(-1,1)),t:0,st:'fly',gem:1});scene.add(gem)}
  fx.pillar(t.pos,C(0xffd27a),5,.35,1.6)}
 function updLoot(dt){for(let i=loot.length-1;i>=0;i--){const l=loot[i];l.t+=dt;const m=l.m;
  if(l.st==='fly'){l.v.y-=14*dt;m.position.addScaledVector(l.v,dt);const gy=H(m.position.x,m.position.z)+.08;if(m.position.y<gy){m.position.y=gy;l.v.multiplyScalar(.35);l.v.y=Math.abs(l.v.y)*.4;if(l.t>.9)l.st='rest'}m.rotation.x+=dt*8;m.rotation.y+=dt*5}
  else if(l.st==='rest'){m.rotation.y+=dt*3;if(l.t>1.6){l.st='col';l.tg=alive('h')[0]}}
  else{const tg=l.tg&&l.tg.alive?l.tg:alive('h')[0];if(!tg){l.st='rest';continue}const p=chestPos(tg);const d=p.clone().sub(m.position);const L=d.length();m.position.addScaledVector(d.normalize(),Math.min(L,dt*(9+l.t*6)));m.rotation.y+=dt*10;
   if(L<.35){scene.remove(m);loot.splice(i,1);PS.burst(p,3,{col:C(l.gem?0x8ff0ff:0xffd96a),sp0:.5,sp1:1.5,l0:.3,l1:.5,s0:.15,s1:.3});goldFx++;l.gem?SX('gem'):SX('coin',goldFx);if(goldFx%3===0)floatTxt(p,l.gem?'💎':'🪙','gold')}}}}

 /* ----- compétences ----- */
 function skillsFor(u){const ec=C(ELC[u.el]||0xffffff);
  if(u.id==='baldo')return [
   {name:'Taille-Torrent',icon:'🌀',cd:6,auto:u=>near(u,3.2).length>0,cast:u=>{hold(u,true);const d=play(u,'combo',{once:true,ts:2.2,restart:true});u.busy=T+Math.min(1.4,d);
     for(const k of [.15,.5,.85])later(k,()=>{if(!u.alive)return;fx.slash(V(u.pos.x,u.pos.y+.9,u.pos.z),u.root.rotation.y+rnd(-.5,.5),C(0x5fd8ff),2.6,.3,rnd(-.3,.3));P.burst(V(u.pos.x,u.pos.y+.6,u.pos.z),16,{col:C(0x7fe6ff),sp0:2,sp1:5,l0:.3,l1:.6,s0:.12,s1:.28,spread:.6});for(const t of near(u,3.2))dmg(u,t,.6)});
     later(.95,()=>{fx.ring(u.pos,C(0x6fe3ff),.5,4,.5)})}},
   {name:'Charge du Fleuve',icon:'🌊',cd:12,auto:u=>alive('m').length>0,cast:u=>{const t=far(u,11)||nearest(u);if(!t)return;hold(u,true);const from=u.pos.clone(),dir=t.pos.clone().sub(from);const L=Math.max(0,dir.length()-1.4);dir.normalize();face(u,t.pos);play(u,'run',{ts:2});u.busy=T+.9;
     let k=0;u.dash={from,dir,L,t:0,dur:.35};later(.36,()=>{if(!u.alive)return;play(u,'atk',{once:true,ts:1.8,restart:true});later(.3,()=>{fx.ring(u.pos,C(0x6fe3ff),.6,5,.6);fx.glow(chestPos(u).addScaledVector(dir,1.2),C(0x8fefff),5,.4);for(let i=0;i<5;i++){const a=i/5*6.28;const pp=u.pos.clone().add(V(Math.cos(a)*1.8,0,Math.sin(a)*1.8));fx.pillar(pp,C(0x46c8ff),3,.3,.7)}
      P.burst(V(u.pos.x,u.pos.y+.3,u.pos.z),50,{col:C(0x7fe6ff),sp0:2,sp1:7,up:true,g:6,l0:.5,l1:1,s0:.15,s1:.35});fx.shake=.5;for(const e of near(u,2.8))dmg(u,e,2.4)})})}},
   {name:'Jugement de la Marée',icon:'⚔️',cd:28,ult:1,auto:u=>near(u,7).length>=2||(bossU&&bossU.alive&&dist(u,bossU)<8),cast:u=>{const t=nearest(u);if(!t)return;hold(u,true);face(u,t.pos);const tp=t.pos.clone();const d=play(u,'ult',{once:true,ts:1.35,restart:true});u.busy=T+Math.min(3.2,d);
     u.w.userData.glow.material.opacity=.9;fx.decal(tp,C(0x6fe3ff),9,2.2,TEX.runes,1.2);later(.4,()=>P.burst(V(u.pos.x,u.pos.y+1.5,u.pos.z),40,{col:C(0x9ff2ff),sp0:.5,sp1:2,up:true,l0:.8,l1:1.4,s0:.1,s1:.3,g:-1}));
     later(.9,()=>fx.giantSword(tp,C(0x56d8ff),1.3,()=>{fx.ring(tp,C(0x8ff0ff),1,9,.9);fx.ring(tp,C(0xffffff),.5,5,.5);fx.glow(V(tp.x,tp.y+1,tp.z),C(0xbff6ff),12,.6);fx.shake=1.2;fx.flash=.6;
      for(let i=0;i<10;i++){const a=i/10*6.28;fx.pillar(tp.clone().add(V(Math.cos(a)*3.5,0,Math.sin(a)*3.5)),C(0x46c8ff),5,.4,1)}P.burst(V(tp.x,tp.y+.5,tp.z),120,{col:C(0x8fefff),sp0:3,sp1:11,up:true,g:9,l0:.6,l1:1.4,s0:.15,s1:.4});
      for(const e of alive('m'))if(e.pos.distanceTo(tp)<5.2)dmg(u,e,4.5,{crit:true})}));later(3,()=>{if(u.w)u.w.userData.glow.material.opacity=0})}}];
  if(u.id==='kairos')return [
   {name:'Lames jumelles',icon:'🗡️',cd:5,auto:u=>near(u,2.6).length>0,cast:u=>{const t=nearest(u);if(!t)return;face(u,t.pos);const d=play(u,'combo',{once:true,ts:1.6,restart:true});u.busy=T+Math.min(1.3,d);
     for(const k of [.25,.6])later(k,()=>{if(!u.alive||!t.alive)return;SX('blade');fx.slash(V(t.pos.x,t.pos.y+.9,t.pos.z),u.root.rotation.y+rnd(-.6,.6),C(0xb06bff),2,.25,rnd(-.4,.4));PS.burst(chestPos(t),14,{col:C(0xd0a0ff),sp0:2,sp1:5,l0:.2,l1:.45,s0:.1,s1:.25});dmg(u,t,1.1)})}},
   {name:"Pas de l'ombre",icon:'🌑',cd:11,auto:u=>alive('m').some(e=>!e.dormant),cast:u=>{const ms=alive('m').filter(e=>!e.dormant);if(!ms.length)return;const t=ms.sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0];
     P.burst(chestPos(u),30,{col:C(0x6a2aa0),sp0:1,sp1:3,l0:.3,l1:.6,s0:.2,s1:.4});const back=t.pos.clone().add(V(Math.sin(t.root.rotation.y)*-1.1,0,Math.cos(t.root.rotation.y)*-1.1));u.pos.x=back.x;u.pos.z=back.z;face(u,t.pos);
     P.burst(chestPos(u),30,{col:C(0x9a5aff),sp0:1,sp1:3,l0:.3,l1:.6,s0:.2,s1:.4});const d=play(u,'dodge',{once:true,ts:1.5,restart:true});u.busy=T+Math.min(1,d);
     later(.35,()=>{if(!t.alive)return;SX('blade');fx.slash(V(t.pos.x,t.pos.y+1,t.pos.z),u.root.rotation.y,C(0x8a3dff),2.6,.3,.5);fx.glow(chestPos(t),C(0xa060ff),3,.35);dmg(u,t,2.4,{crit:true})})}},
   {name:'Danse des mille lames',icon:'⚔️',cd:26,ult:1,auto:u=>near(u,5).length>=2||(bossU&&bossU.alive&&bossU.awake&&dist(u,bossU)<6),cast:u=>{const t=nearest(u);if(!t)return;face(u,t.pos);const d=play(u,'ult',{once:true,ts:1.25,restart:true});u.busy=T+Math.min(2.6,d);
     if(u.w)u.w.userData.glow.material.opacity=.9;if(u.w2)u.w2.userData.glow.material.opacity=.9;fx.decal(u.pos,C(0x8a3dff),8,2.4,TEX.runes,2);
     for(let k=0;k<8;k++)later(.2+k*.22,()=>{if(!u.alive)return;SX('blade');const a=k/8*6.28;fx.slash(V(u.pos.x+Math.cos(a)*1.2,u.pos.y+1,u.pos.z+Math.sin(a)*1.2),a,C(k%2?0xb06bff:0xffffff),3,.3,rnd(-.6,.6));for(const e of near(u,3.4))dmg(u,e,.7,{nproc:1})});
     later(2,()=>{if(!u.alive)return;fx.ring(u.pos,C(0xb06bff),.6,6,.6);fx.glow(chestPos(u),C(0xd0a0ff),8,.5);fx.shake=1;P.burst(chestPos(u),90,{col:C(0xb06bff),sp0:3,sp1:9,l0:.4,l1:1,s0:.15,s1:.4});for(const e of near(u,4.5))dmg(u,e,2.2,{crit:true})});
     later(3,()=>{if(u.w)u.w.userData.glow.material.opacity=0;if(u.w2)u.w2.userData.glow.material.opacity=0})}}];
  if(u.id==='mira')return [
   {name:'Rosée Bienfaisante',icon:'💧',cd:7,auto:u=>lowest()&&lowest().hp/lowest().maxHp<.78,cast:u=>{const t=lowest()||u;hold(u,true);play(u,'atk',{once:true,ts:1.9,restart:true});u.busy=T+1;
     later(.45,()=>{const p=t.pos;for(let i=0;i<24;i++)PP.emit({x:p.x+rnd(-1,1),y:p.y+rnd(3,5),z:p.z+rnd(-1,1),vx:rnd(-.3,.3),vy:-1.6,vz:rnd(-.3,.3),life:rnd(1,1.6),s0:.35,s1:.2,r:.6,gc:1,b:.8,drag:.2});
      P.burst(V(p.x,p.y+.5,p.z),30,{col:C(0xb0ffd8),sp0:.5,sp1:1.8,up:true,g:-1.2,l0:.7,l1:1.2,s0:.1,s1:.3});heal(t,u.atk*2.4,u)})}},
   {name:"Bulle d'Aube",icon:'🫧',cd:14,auto:u=>alive('h').some(h=>h.hp/h.maxHp<.65)||(bossU&&bossU.alive&&bossU.awake),cast:u=>{hold(u,true);play(u,'atk',{once:true,ts:1.6,restart:true});u.busy=T+1.2;
     later(.6,()=>{SOFT(()=>fx.ring(u.pos,C(0xffe9a8),.5,7,.8));for(const h of alive('h')){h.shield=u.atk*2.6;h.shieldT=T+7;softShield(h,0xffe6b0,7/speed);PS.burst(chestPos(h),12,{col:C(0xfff1b0),sp0:1,sp1:2.5,l0:.4,l1:.8,s0:.15,s1:.3})}})}},
   {name:'Floraison Sacrée',icon:'🌸',cd:30,ult:1,auto:u=>{const hs=alive('h');return hs.reduce((s,h)=>s+h.hp/h.maxHp,0)/hs.length<.62||near(u,8).length>=3},cast:u=>{hold(u,true);const d=play(u,'ult',{once:true,ts:1.3,restart:true});u.busy=T+Math.min(2.6,d);
     const c=centroid(alive('h'));u.w.userData.glow.material.opacity=1;
     SOFT(()=>{fx.decal(c,C(0xffa8e0),15,3.2,TEX.flower,.5,.2);fx.decal(c,C(0x9effd0),11,3.2,TEX.runes,-.8,.25)},.38);
     later(.8,()=>{SOFT(()=>{for(let i=0;i<7;i++){const a=i/7*6.28;fx.pillar(c.clone().add(V(Math.cos(a)*5.5,0,Math.sin(a)*5.5)),C(0xffb8ea),9,.45,2.2)}fx.pillar(c,C(0xfff3c8),14,1.6,2.2);},.12);fx.flash=.05});
     for(let k=0;k<6;k++)later(.8+k*.3,()=>{for(let i=0;i<20;i++){const a=Math.random()*6.28,r=rnd(1,7);PP.emit({x:c.x+Math.cos(a)*r,y:c.y+.2,z:c.z+Math.sin(a)*r,vx:0,vy:rnd(1.5,3.5),vz:0,swirl:1.4,cx:c.x,cz:c.z,life:rnd(1.4,2.2),s0:rnd(.3,.5),s1:.1,r:1,gc:rnd(.55,.8),b:.9,drag:.1})}});
     later(1.1,()=>{for(const h of alive('h')){heal(h,u.atk*3.2,u);P.burst(chestPos(h),20,{col:C(0xb8ffd8),sp0:.5,sp1:2,up:true,g:-1,l0:.6,l1:1.1,s0:.12,s1:.3})}for(const e of alive('m'))if(e.pos.distanceTo(c)<7.5)dmg(u,e,2.6)});
     later(3,()=>{if(u.w)u.w.userData.glow.material.opacity=0})}}];
  if(u.id==='fenn')return [
   {name:'Flèche Ardente',icon:'🔥',cd:5,auto:u=>!!nearest(u),cast:u=>{const t=nearest(u);if(!t)return;hold(u,true);u.aimUntil=T+1.6;face(u,t.pos);play(u,'atk',{once:true,ts:3,restart:true});u.busy=T+.9;u.drawUntil=T+.65;
     later(.66,()=>{if(!t.alive||!u.alive)return;const from=chestPos(u).add(V(0,.35,0));vfx.fireball(from,chestPos(t),{size:.17,speed:22,arc:.15,boom:.9,onHit:()=>{for(const e of alive('m'))if(e.pos.distanceTo(t.pos)<2.3)dmg(u,e,1.9)}})})}},
   {name:'Pluie de Braises',icon:'🏹',cd:12,auto:u=>alive('m').length>=2||(bossU&&bossU.alive&&bossU.awake),cast:u=>{const t=nearest(u);if(!t)return;hold(u,true);u.aimUntil=T+1.6;face(u,t.pos);play(u,'atk',{once:true,ts:3,restart:true});u.busy=T+.9;const c=t.pos.clone();
     fx.decal(c,C(0xff8a3a),3.6,1.6,TEX.runes,1);later(.66,()=>{fx.bolt(chestPos(u).add(V(0,.4,0)),V(u.pos.x,u.pos.y+12,u.pos.z+2),C(0xff9a4a),30,null,'arrow',.3)});
     for(let i=0;i<16;i++)later(1+i*.07,()=>{const p=c.clone().add(V(rnd(-3,3),0,rnd(-3,3)));const from=p.clone().add(V(rnd(-1,1),11,-3));vfx.meteor(V(p.x,H(p.x,p.z)+.2,p.z),.5,{dx:from.x-p.x,h:11,dz:-3,ground:i%4===0,onHit:()=>{for(const e of alive('m'))if(e.pos.distanceTo(p)<1.6)dmg(u,e,.55)}})})}},
   {name:'Phénix Embrasé',icon:'🐦‍🔥',cd:28,ult:1,auto:u=>near(u,12).length>=2||(bossU&&bossU.alive&&bossU.awake),cast:u=>{const t=nearest(u);if(!t)return;hold(u,true);u.aimUntil=T+1.6;face(u,t.pos);play(u,'atk',{once:true,ts:1.8,restart:true});u.busy=T+2;u.drawUntil=T+1.1;u.w.userData.glow.material.opacity=.9;
     fx.decal(u.pos,C(0xff8a3a),4,2,TEX.runes,2);for(let k=0;k<8;k++)later(k*.12,()=>P.burst(chestPos(u),8,{cols:[C(0xffc060),C(0xff5010)],sp0:.5,sp1:1.5,up:true,g:-2,l0:.5,l1:.9,s0:.15,s1:.35,spread:.5}));
     later(1.12,()=>{if(!u.alive)return;const dir=t.pos.clone().sub(u.pos).setY(0).normalize();const hit=new Set();fx.flash=.3;
      fx.phoenix(chestPos(u),dir,C(0xff8a30),18,1.4,p=>{if(Math.random()<.7)vfx.flame(p.clone().add(V(rnd(-.9,.9),rnd(-.4,.2),rnd(-.9,.9))),{w:rnd(.6,.9),h:rnd(.9,1.3),life:rnd(.3,.45),inten:.75,buoy:1.5});for(const e of alive('m'))if(!hit.has(e)&&Math.hypot(e.pos.x-p.x,e.pos.z-p.z)<2.6){hit.add(e);dmg(u,e,4.2,{crit:true});vfx.fireExplode(chestPos(e),.7,{ground:false})}})});
     later(3,()=>{if(u.w)u.w.userData.glow.material.opacity=0})}}];
  // héros sans modèle 3D : compétences génériques selon la classe et l'élément
  const melee=MELEE.has(u.cls);
  if(melee){const cc=u.cls==='gardien'?C(0xbfe8ff):ec;return [
   {name:'Frappe',icon:'⚔️',cd:6,auto:u=>{const t=nearest(u);return !!t&&dist(u,t)<10},cast:u=>{const t=nearest(u);if(!t)return;closeIn(u,t,()=>{act3(u,'combo',.7);
     for(const [k,m] of [[.22,1],[.5,1.1]])later(k,()=>{if(!u.alive||!t.alive)return;SX('sword',m>1);fx.slash(V(t.pos.x,t.pos.y+.9,t.pos.z),u.root.rotation.y+rnd(-.4,.4),cc,2.2,.3,rnd(-.4,.4));P.burst(chestPos(t),18,{col:cc,sp0:2,sp1:5,l0:.3,l1:.6,s0:.12,s1:.28});dmg(u,t,m)})})}},
   {name:u.cls==='gardien'?'Coup de bouclier':'Tourbillon',icon:'🌀',cd:12,auto:u=>near(u,2.8).length>=2||(near(u,2.4).length>=1&&alive('m').length===1),cast:u=>{act3(u,u.acts&&u.acts.combo?'combo':'atk',.8);
     for(const k of [.12,.36])later(k,()=>{if(!u.alive)return;SX('swing');fx.ring(u.pos,cc,.4,3.4,.35);fx.slash(V(u.pos.x,u.pos.y+.9,u.pos.z),u.root.rotation.y+k*9,cc,3,.3,0)});
     later(.45,()=>{if(!u.alive)return;let n=0;for(const e of near(u,3)){dmg(u,e,1.25);n++}if(n)SX('sword',true);fx.decal(u.pos,cc,5,1)})}},
   {name:'Ultime',icon:'🌟',cd:28,ult:1,auto:u=>near(u,7).length>=2||(bossU&&bossU.alive&&bossU.awake&&dist(u,bossU)<8),cast:u=>{const t=nearest(u);const go=()=>{act3(u,'ult',1.4);const c=u.pos.clone();
     later(.55,()=>{if(!u.alive)return;SX('sword',true);fx.ring(c,cc,.6,6,.6);fx.decal(c,cc,8,1.6,TEX.runes,1.2);fx.glow(V(c.x,c.y+1,c.z),cc,8,.5);fx.shake=1;P.burst(V(c.x,c.y+.5,c.z),90,{col:cc,sp0:2,sp1:8,up:true,g:6,l0:.5,l1:1.1,s0:.15,s1:.38});
      for(const e of alive('m'))if(e.pos.distanceTo(c)<4.2)dmg(u,e,3.8,{crit:true})})};if(t)closeIn(u,t,go);else go()}}]}
  return [
   {name:u.cls==='soigneur'?'Soin':melee?'Frappe':'Tir chargé',icon:u.cls==='soigneur'?'💚':melee?'⚔️':'✨',cd:6,auto:u=>u.cls==='soigneur'?lowest()&&lowest().hp/lowest().maxHp<.78:!!nearest(u),cast:u=>{act3(u,melee?'combo':'atk',.6);
     if(u.cls==='soigneur'){const t=lowest()||u;later(.3,()=>{heal(t,u.atk*2.2,u)})}else{const t=nearest(u);if(!t)return;later(.25,()=>{if(melee){fx.slash(V(t.pos.x,t.pos.y+.9,t.pos.z),u.root.rotation.y,ec,2.2,.3);P.burst(chestPos(t),24,{col:ec,sp0:2,sp1:5,l0:.3,l1:.6,s0:.15,s1:.3});dmg(u,t,1.9)}else if(u.el==='feu')vfx.fireball(chestPos(u),chestPos(t),{size:.2,speed:18,arc:.3,boom:.7,ground:false,onHit:()=>dmg(u,t,1.9)});else fx.bolt(chestPos(u),chestPos(t),ec,18,()=>{fx.glow(chestPos(t),ec,3,.35);dmg(u,t,1.9)},'orb',.3)})}}},
   {name:u.cls==='barde'?'Hymne':'Onde',icon:u.cls==='barde'?'🎵':'💫',cd:13,auto:u=>alive('m').length>=2,cast:u=>{act3(u,u.acts&&u.acts.combo?'combo':'atk',.8);later(.3,()=>{fx.ring(u.pos,ec,.5,6,.6);fx.decal(u.pos,ec,7,1.4);if(u.cls==='barde'){for(const h of alive('h')){h.buffT=T+8;PS.burst(chestPos(h),10,{col:ec,sp0:1,sp1:2,l0:.5,l1:.9,s0:.2,s1:.35})}}else for(const e of near(u,6))dmg(u,e,1.6)})}},
   {name:'Ultime',icon:'🌟',cd:28,ult:1,auto:u=>alive('m').length>=2||(bossU&&bossU.alive&&bossU.awake),cast:u=>{act3(u,'ult',1.4);const t=nearest(u);const c=t?t.pos.clone():u.pos.clone();fx.decal(c,ec,u.el==='feu'?5:10,2,TEX.runes,1.2);
     later(.8,()=>{if(u.el==='feu'){for(let i=0;i<7;i++)vfx.later(i*.11,()=>{const an=Math.random()*6.28,r=Math.random()*3.2,x=c.x+Math.cos(an)*r,z=c.z+Math.sin(an)*r;vfx.meteor(V(x,H(x,z)+.2,z),.7,{ground:i%3===0})})}else if(u.cls==='soigneur'){SOFT(()=>{fx.pillar(c,ec,10,2,1.6);fx.ring(c,ec,1,8,1)},.22);P.burst(V(c.x,c.y+.5,c.z),40,{col:ec.clone().multiplyScalar(.5),sp0:.5,sp1:2.5,up:true,g:-.6,l0:.8,l1:1.5,s0:.08,s1:.2})}else{fx.pillar(c,ec,14,2,1.4);fx.ring(c,ec,1,8,.8);fx.glow(V(c.x,c.y+1,c.z),ec,10,.6);fx.shake=1;P.burst(V(c.x,c.y+.5,c.z),100,{col:ec,sp0:2,sp1:9,up:true,g:6,l0:.6,l1:1.3,s0:.15,s1:.4})}for(const e of alive('m'))if(e.pos.distanceTo(c)<5.5)dmg(u,e,3.8,{crit:true});if(u.cls==='soigneur')for(const h of alive('h'))heal(h,u.atk*2.5,u)})}}]}
 function bump(u){u.bumpT=.35}
 // le combattant de mêlée fonce au contact avant de frapper
 function closeIn(u,t,cb){const d=dist(u,t)-(t.radius||.5);if(d<=1.4||u.kind!=='skel'){face(u,t.pos);cb();return}const from=u.pos.clone(),dir=t.pos.clone().sub(from);dir.y=0;const L=Math.max(0,dir.length()-(t.radius||.5)-.9);dir.normalize();face(u,t.pos);play(u,'run',{ts:2.2});const dur=Math.min(.6,.12+L/16);u.dash={from,dir,L,t:0,dur};u.busy=T+dur+.08;later(dur+.03,()=>{if(u.alive&&t.alive&&!ended)cb()})}
 // héros 3D sans compétences dédiées : joue sa vraie animation (sinon petit bond de l'illustration)
 function act3(u,k,t){const n=nearest(u);if(u.weaponKind==='bow'&&u.kind==='skel')u.aimUntil=T+Math.max(t,1.8);if(n)face(u,n.pos);if(u.kind==='skel'&&u.acts&&(u.acts[k]||u.acts.atk)){hold(u,true);const kk=u.acts[k]?k:'atk';const d=play(u,kk,{once:true,ts:kk==='ult'?1.3:1.5,restart:true});u.busy=T+Math.max(t,Math.min(2.4,d*.9))}else{bump(u);u.busy=T+t}}
 const dist=(a,b)=>Math.hypot(a.pos.x-b.pos.x,a.pos.z-b.pos.z);
 const near=(u,r)=>alive(u.side==='h'?'m':'h').filter(e=>!e.dormant&&dist(u,e)<r+(e.radius||0));
 // les monstres visent la première ligne tant qu'elle tient (les esprits à distance peuvent viser l'arrière)
 const monTarget=u=>{const fr=alive('h').filter(h=>h.front);if(u.snipe==null)u.snipe=!!u.ranged&&Math.random()<.35;if(!fr.length||u.snipe)return nearest(u);let b=null,bd=1e9;for(const e of fr){const d=dist(u,e);if(d<bd){bd=d;b=e}}return b};
 const nearest=u=>{let b=null,bd=1e9;for(const e of alive(u.side==='h'?'m':'h')){if(e.dormant)continue;const d=dist(u,e);if(d<bd){bd=d;b=e}}return b};
 const far=(u,r)=>{let b=null,bd=-1;for(const e of alive('m')){if(e.dormant)continue;const d=dist(u,e);if(d<r&&d>bd){bd=d;b=e}}return b};
 const lowest=()=>alive('h').sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0];
 // Prêtre : tant qu'il a des alliés, il soigne le plus blessé avant d'attaquer
 const wounded=(u,lim=.97)=>{if(u.cls!=='soigneur'||alive('h').length<2)return null;const t=lowest();return t&&t.hp/t.maxHp<lim?t:null};
 const priestSkill=(u,i)=>{const hs=alive('h'),lo=lowest().hp/lowest().maxHp;if(hs.length<2)return u.skills[i].auto(u);
  if(i===2)return hs.reduce((s,h)=>s+h.hp/h.maxHp,0)/hs.length<.7||lo<.4;if(i===1&&u.id!=='mira'&&lo<.97)return false;if(i===0)return lo<.88;return u.skills[i].auto(u)};
 function basicHeal(u,t){if(t!==u)face(u,t.pos);SX('heal');if(u.kind==='skel'){hold(u,true);play(u,'atk',{once:true,ts:2.1,restart:true})}else bump(u);
  later(.45,()=>{if(!u.alive||!t.alive)return;P.burst(chestPos(t),10,{col:C(0xb8ffd8),sp0:.3,sp1:1.1,up:true,g:-.8,l0:.6,l1:1,s0:.06,s1:.14});heal(t,u.atk*.6,u,true)})}
 // hors combat (marche entre deux vagues, étage gagné) : il soigne en marchant, sans s'arrêter
 const travelHeal=u=>{if((state!=='travel'&&state!=='won')||T<u.atkT)return;const w=wounded(u,.995);if(!w)return;u.atkT=T+128/u.spd;SX('heal');P.burst(chestPos(w),10,{col:C(0xb8ffd8),sp0:.3,sp1:1.1,up:true,g:-.8,l0:.6,l1:1,s0:.06,s1:.14});heal(w,u.atk*.6,u,true)};
 const centroid=a=>{const c=V();a.forEach(u=>c.add(u.pos));return a.length?c.divideScalar(a.length):c};
 // les archers tirent de profil : le bras de l'arc (gauche) vise la cible, le corps pivote d'un quart de tour
 function face(u,p){u.yawT=Math.atan2(p.x-u.pos.x,p.z-u.pos.z)+(u.aimUntil>T?-1.66:0)}
 function tryCast(u,i,manual){if(!u.alive||ended||state!=='fight')return false;if(u.cd[i]>T||u.busy>T)return false;const s=u.skills[i];if(!nearest(u)&&i!==1&&u.cls!=='soigneur')return false;
  u.cd[i]=T+s.cd;u.castT=T+3.5;if(s.ult)SX('ult',u.el,u.cls);else if(u.cls==='soigneur'||/Soin|Rosée/.test(s.name))SX('heal');else if(/Bulle/.test(s.name))SX('shield');else{if(MELEE.has(u.cls))SX('swing');SX('cast',u.el)}if(s.ult)talUlt(u);s.cast(u);regenFx(u);if(s.ult){if(s.name!=='Ultime')banner(s.name,'#'+C(ELC[u.el]).getHexString());slowmo=.5}u.lastCast=T;if(manual&&u.btns)u.btns[i].classList.add('pop');return true}
 let slowmo=0;
 function basicAttack(u,t){if(u.side==='h'&&u.weaponKind==='bow'&&u.kind==='skel')u.aimUntil=T+1.4;face(u,t.pos);if(RG==='faille'&&u.alive){u.hp=Math.max(1,u.hp-Math.round(u.maxHp*.03))}
  if(u.side==='h'){if(u.kind==='skel'){hold(u,true);
    if(u.weaponKind==='sword'||u.weaponKind==='dagger'){SX('swing');play(u,'atk',{once:true,ts:1.7,restart:true});later(.42,()=>{if(!t.alive||!u.alive)return;fx.slash(V(u.pos.x,u.pos.y+1,u.pos.z),u.root.rotation.y,C(0xdff6ff),1.8,.25,rnd(-.4,.4));PS.burst(chestPos(t),10,{col:C(0xfff2c0),sp0:2,sp1:4,l0:.2,l1:.4,s0:.12,s1:.25});dmg(u,t,1)})}
    else if(u.weaponKind==='staff'){SX('cast',u.el);play(u,'atk',{once:true,ts:2.1,restart:true});later(.5,()=>{if(!t.alive||!u.alive)return;const from=u.w.userData.crystal.getWorldPosition(V());if(u.el==='feu'){vfx.fireball(from,chestPos(t),{size:.14,speed:15,arc:.3,boom:.5,ground:false,onHit:()=>dmg(u,t,1)});return}fx.bolt(from,chestPos(t),C(0x8dffd8),14,()=>{fx.glow(chestPos(t),C(0x9fffe0),2,.3);P.burst(chestPos(t),12,{col:C(0x9fffe0),sp0:1,sp1:3,l0:.3,l1:.6,s0:.12,s1:.25});dmg(u,t,1)},'orb',.22)})}
    else{play(u,'atk',{once:true,ts:3,restart:true});u.drawUntil=T+.65;later(.6,()=>SX('bow'));later(.66,()=>{if(!t.alive||!u.alive)return;fx.bolt((u.B&&u.B('LeftHand')?u.B('LeftHand').getWorldPosition(V()):chestPos(u).add(V(0,.35,0))),chestPos(t),C(0xfff0c0),24,()=>{PS.burst(chestPos(t),8,{col:C(0xffe0a0),sp0:1,sp1:3,l0:.2,l1:.4,s0:.1,s1:.2});dmg(u,t,1)},'arrow',.15)})}}
   else{bump(u);MELEE.has(u.cls)?SX('swing'):u.cls==='archer'?SX('bow'):SX('cast',u.el);later(.25,()=>{if(!t.alive)return;if(MELEE.has(u.cls)){fx.slash(V(t.pos.x,t.pos.y+.9,t.pos.z),u.root.rotation.y,C(ELC[u.el]),1.6,.25);dmg(u,t,1)}else if(u.el==='feu')vfx.fireball(chestPos(u),chestPos(t),{size:.13,speed:16,arc:.3,boom:.45,ground:false,onHit:()=>dmg(u,t,1)});else fx.bolt(chestPos(u),chestPos(t),C(ELC[u.el]),16,()=>dmg(u,t,1),'orb',.2)})}
   heal(u,u.maxHp*.02*0)}
  else{// monstre
   if(Math.random()<.3)SX('growl',false);
   if(u.kind==='blob'&&u.ranged){u.lunge=1;later(.2,()=>{if(!u.alive||!t.alive)return;fx.bolt(chestPos(u),chestPos(t),C(u.obj.userData.col),u.boss?16:12,()=>{if(t.alive){dmg(u,t,1);fx.glow(chestPos(t),C(u.obj.userData.col),u.boss?3:1.6,.3)}},'orb',u.boss?.5:.22)})}
   else if(u.kind==='beast'||u.kind==='blob'){u.lunge=1;later(.25,()=>{if(t.alive&&u.alive&&dist(u,t)<u.range+1){dmg(u,t,1);PS.burst(chestPos(t),8,{col:C(0xff6060),sp0:1,sp1:3,l0:.2,l1:.4,s0:.1,s1:.2})}})}
   else{const def=MON3D[u.type];play(u,'atk',{once:true,ts:def.atkTs||1,restart:true});later(def.hitAt||.4,()=>{if(!u.alive)return;
     if(u.boss){u.spCount++;const p=u.pos.clone().add(V(Math.sin(u.root.rotation.y)*2.4,0,Math.cos(u.root.rotation.y)*2.4));fx.ring(p,C(0x9cff6a),.5,4,.5);fx.shake=.6;P.burst(V(p.x,p.y+.2,p.z),30,{col:C(0x8a6a3a),sp0:1,sp1:4,up:true,g:7,l0:.5,l1:.9,s0:.2,s1:.4});for(const h of alive('h'))if(h.pos.distanceTo(p)<2.8)dmg(u,h,1)}
     else if(t.alive&&dist(u,t)<u.range+1.2){dmg(u,t,1);PS.burst(chestPos(t),8,{col:C(0xff8060),sp0:1,sp1:3,l0:.2,l1:.4,s0:.1,s1:.2})}})}
  }
  // règle de la forêt : sève vivifiante
  if(cfg.stage.regen&&u.alive){u.hp=Math.min(u.maxHp,u.hp+u.maxHp*.02)}}
 // attaque spéciale du boss : racines furieuses
 function bossSpecial(u){const hs=alive('h');if(!hs.length)return;SX('roar');const t=hs[(Math.random()*hs.length)|0];const c=t.pos.clone();u.busy=T+2.2;face(u,c);play(u,'roar',{once:true,ts:2.6,restart:true});
  const SP=BIO.boss.sp;u.lunge=1;banner(SP.n,'#ff9ab8');const tel=fx.decal(c,C(0xff3030),7,1.5,TEX.runes,2,.05);
  later(1.4,()=>{if(!u.alive)return;if(SP.thorns)fx.brambles(c,3.2,24,1.5,BIO.boss.tint?RPAL.lianes:RPAL.foret);else if(SP.bolt){for(let i=0;i<5;i++){const p=c.clone().add(V(rnd(-2,2),0,rnd(-2,2)));fx.bolt(V(p.x,p.y+14,p.z),V(p.x,H(p.x,p.z)+.1,p.z),C(SP.c),40,null,'orb',.3);fx.pillar(p,C(SP.c),10,.35,.6)}SX('zap')}
   else{for(let i=0;i<7;i++){const a=i/7*6.28;fx.pillar(c.clone().add(V(Math.cos(a)*2.2,0,Math.sin(a)*2.2)),C(SP.c),5,.45,.9)}fx.pillar(c,C(SP.c2),8,1.2,1);SX('explode')}
   fx.ring(c,C(SP.c),.5,4.5,.6);fx.glow(V(c.x,c.y+1,c.z),C(SP.c),6,.5);fx.shake=1;P.burst(V(c.x,c.y+.3,c.z),60,{cols:[C(SP.c2),C(SP.c)],sp0:2,sp1:7,up:true,g:9,l0:.5,l1:1.1,s0:.2,s1:.45});for(const h of alive('h'))if(h.pos.distanceTo(c)<3.4)dmg(u,h,1.7)});
  later(2.2,()=>play(u,'idle'))}

 /* ----- boucle ----- */
 let camT=TW?V(px(ARENA.z-3),TWH.y,ARENA.z-3):V(px(-4),0,-4),camShake=V();const clock=new THREE.Clock();let raf;
 const camOff=V(0,10.5,-7.8),camOffW=V(0,7.6,-9.2);let camZoom=1;
 function formationPos(u,s){const z=s+u.slot[1];const x=px(z)+u.slot[0]+xoff;return V(x,H(x,z),z)}
 let lead=TW?ARENA.z-5.5:-6,chestDone=false,chestT=0;
 // ----- déplacement libre (joystick / clavier) -----
 const joy={x:0,y:0,on:false,last:-9};let xoff=0;
 const leaderU=()=>heroUnits.find(u=>u.alive&&u.slot===SLOTS[0])||alive('h')[0];
 const joyOn=()=>joy.on&&Math.hypot(joy.x,joy.y)>.15;
 function corridor(u){const c=px(u.pos.z),w=6.4+clearing(u.pos.x,u.pos.z)*4.5;const d=u.pos.x-c;if(Math.abs(d)>w)u.pos.x=c+Math.sign(d)*w;
  u.pos.z=clamp(u.pos.z,-12,chestZ+1.5);if(state==='fight'&&waveI<nW)u.pos.z=Math.min(u.pos.z,waveZ[waveI]+7);u.pos.y=H(u.pos.x,u.pos.z)}
 function steer(u,dt){const m=Math.min(1,Math.hypot(joy.x,joy.y));const dx=-joy.x,dz=joy.y,L=Math.hypot(dx,dz)||1;const sp=5.4*m;
  u.pos.x+=dx/L*sp*dt;u.pos.z+=dz/L*sp*dt;corridor(u);u.yawT=Math.atan2(dx,dz);runAnim(u)}
 function moveTo(u,p,spd,dt){spd*=u.mvK||1;const d=V(p.x-u.pos.x,0,p.z-u.pos.z);const L=d.length();if(L<.05)return 0;const st=Math.min(L,spd*dt);u.pos.x+=d.x/L*st;u.pos.z+=d.z/L*st;u.pos.y=H(u.pos.x,u.pos.z);u.yawT=Math.atan2(d.x,d.z);return L}
 function step(dt){T+=dt;statusTick();
  if(RG==='nuees'&&state==='fight'&&T>windT){windT=T+rnd(6,9);banner('🌬️ Rafale !','#cfe8ff');for(const u of units){if(!u.alive||u.dormant)continue;u.spd=u.spd0*rnd(.7,1.35);u.atkT=T+rnd(0,.6);floatTxt(headPos(u),u.spd>u.spd0?'🌬️ ▲':'🌬️ ▼',u.spd>u.spd0?'adv':'mal')}P.burst(V(camT.x,camT.y+2,camT.z),80,{col:C(0xe8f4ff),sp0:4,sp1:9,l0:.6,l1:1.2,s0:.15,s1:.35,g:0})}
  for(let i=timers.length-1;i>=0;i--)if(timers[i].t<=T){const f=timers[i].f;timers.splice(i,1);try{f()}catch(e){console.error(e)}}
  const hs=alive('h');
  if(!ended&&!hs.length){ended=true;banner('Défaite…','#ff6a6a');later(2.5,()=>finish(false))}
  // état
  const manual=joyOn()&&state!=='chest',Ld=leaderU();if(joyOn())joy.last=T;
  if(state==='travel'&&!ended&&!(TW&&T<1.6)){if(manual&&Ld){lead=Ld.pos.z;xoff=Ld.pos.x-px(Ld.pos.z)-Ld.slot[0]}else if(T-joy.last>1.2){lead=Math.max(lead,Ld?Ld.pos.z-.6:lead)+dt*3.9;xoff*=Math.exp(-dt*.7)}
   const wz=waveI<nW?waveZ[waveI]:chestZ;if(waveI<nW&&lead>wz-(waves[waveI].some(m=>m.boss)?13:10.5)){state='fight';for(const m of waveMons[waveI]){m.dormant=false;m.alive=true;m.hud.style.display=''}if(waves[waveI].some(m=>m.boss))banner('👑 '+MON3D.boss.name,'#ff5a7a');
     if(bossU&&waveMons[waveI].includes(bossU)){bossU.awake=true;SX('roar');SX('music','boss');$('.x3-boss').hidden=false;$('.x3-boss b').textContent=bossU.name;bossU.busy=T+2.5;play(bossU,'roar',{once:true,ts:1.6,restart:true});later(2.4,()=>play(bossU,'idle'));fx.shake=.8;fx.ring(bossU.pos,C(0x7dff9a),1,12,1.2)}
     for(const h of hs){h.cd[0]=Math.min(h.cd[0],T)}setWave()}
   if(waveI>=nW&&lead>chestZ-3.2&&!chestDone){state='chest';chestT=T}}
  if(state==='fight'){const ms=waveMons[waveI].filter(m=>m.alive);if(!ms.length&&!ended){waveI++;setWave();later(.01,()=>{});if(waveI>=nW&&TW){banner('Étage franchi !','#7dffb0');state='won';later(1.2,()=>{for(const h of alive('h'))if(h.acts&&h.acts.win)play(h,'win',{once:true,restart:true});SX('success')});later(3.2,()=>finish(true));return}if(waveI>=nW){banner('Victoire !','#7dffb0');chest.visible=true;fx.pillar(chest.position,C(0xffd27a),12,1.2,3);fx.glow(chest.position.clone().add(V(0,1,0)),C(0xffe08a),6,1)}state='travel';lead=Math.max(lead,Math.min(...hs.map(h=>h.pos.z))+.5);$('.x3-boss').hidden=!(bossU&&bossU.alive)}}
  if(state==='chest'&&!chestDone){const t=T-chestT;if(t>.3&&!chestDone){chestDone=true;const opener=hs[0];chestOpenT=T+(opener?.75:.1);later(opener?.7:.05,()=>SX('chest'));later(opener?1.25:.6,()=>SX('success'));if(opener){const cp=chest.position;face(opener,cp);const d=play(opener,'pick',{once:true,ts:1.6,restart:true});opener.busy=T+3;
     later(1.2,()=>{fx.ring(cp,C(0xffe9a8),.5,7,1);fx.glow(cp.clone().add(V(0,1,0)),C(0xfff0b0),9,1.2);fx.flash=.5;P.burst(cp.clone().add(V(0,.8,0)),120,{cols:[C(0xffd96a),C(0xfff6c8),C(0x8ff0ff)],sp0:2,sp1:7,up:true,g:6,l0:.8,l1:1.6,s0:.15,s1:.4});
      for(let i=0;i<20;i++){const m=new THREE.Mesh(new THREE.CylinderGeometry(.11,.11,.03,14),new THREE.MeshStandardMaterial({color:0xffcf4a,metalness:.9,roughness:.25,emissive:0x6a4a00,emissiveIntensity:.6}));m.position.copy(cp).add(V(0,.9,0));const a=Math.random()*6.3;loot.push({m,v:V(Math.cos(a)*rnd(1,3),rnd(4,7),Math.sin(a)*rnd(1,3)),t:0,st:'fly'});scene.add(m)}
      for(const h of alive('h'))if(h.acts&&h.acts.win)later(.6,()=>play(h,'win',{once:true,restart:true}))});
     later(4.2,()=>finish(true))}else later(1,()=>finish(true))}}
  // déplacement / IA
  for(const u of units){if(!u.alive&&!(u.side==='m'&&!u.dormant))continue;if(u.dormant)continue;if(!u.alive)continue;
   if(u.dash){u.dash.t+=dt;const k=Math.min(1,u.dash.t/u.dash.dur);const p=u.dash.from.clone().addScaledVector(u.dash.dir,u.dash.L*k);u.pos.x=p.x;u.pos.z=p.z;u.pos.y=H(p.x,p.z);P.emit({x:u.pos.x,y:u.pos.y+.3,z:u.pos.z,vx:rnd(-1,1),vy:rnd(.5,2),vz:rnd(-1,1),life:.5,s0:.4,s1:0,r:.4,gc:.85,b:1});if(k>=1)u.dash=null;continue}
   if(u.busy>T)continue
   if(u.side==='h'){
    if(state==='fight'){const t=u.cls==='assassin'?alive('m').filter(e=>!e.dormant).sort((a,b)=>a.hp-b.hp)[0]:nearest(u);
     if(auto)for(let i=2;i>=0;i--){if(u.cd[i]<=T&&T-(u.lastCast||-9)>.8&&(u.cls==='soigneur'?priestSkill(u,i):u.skills[i].auto(u))&&T-(globalCast||-9)>.45){if(tryCast(u,i,false)){globalCast=T;break}}}
     if(u.busy>T)continue;
     if(manual&&u===Ld){steer(u,dt);continue}
     {const w=wounded(u);if(w){if(w!==u&&dist(u,w)>8){moveTo(u,w.pos,4.6,dt);runAnim(u)}else if(T>=u.atkT){u.atkT=T+128/u.spd;basicHeal(u,w)}else if(u.curK!=='atk'||!u.cur||!u.cur.isRunning())idleAnim(u);continue}}
     if(!t){idleAnim(u);continue}const d=dist(u,t)-t.radius;const rng=u.range;
     if(d>rng){moveTo(u,t.pos,4.6,dt);runAnim(u)}else{face(u,t.pos);if(T>=u.atkT){u.atkT=T+128/u.spd;basicAttack(u,t)}else if(u.curK!=='atk'||!u.cur.isRunning())idleAnim(u)}}
    else if(manual&&u===Ld){steer(u,dt);travelHeal(u)}
    else{travelHeal(u);const p=state==='chest'?V(px(chestZ-2.5)+u.slot[0]*1.2,0,chestZ-2.6+u.slot[1]*.6):formationPos(u,lead);const L=moveTo(u,p,5.2,dt);if(L>.25)runAnim(u);else{idleAnim(u);if(state==='travel'&&!u.inHandAlways)hold(u,false);if(state!=='chest')u.yawT=0}}}
   else{// monstres
    if(u.boss&&u.awake&&T>(u.nextSp||(u.nextSp=T+7))){u.nextSp=T+rnd(8,10);bossSpecial(u);continue}
    if(u.rootT>T){idleAnim(u);continue}const slw=u.slowT>T?.45:1;
    const t=monTarget(u);if(!t){idleAnim(u);continue}const d=dist(u,t)-t.radius;
    if(d>u.range){moveTo(u,t.pos,(u.boss?2.2:u.type==='beast'?4.8:3.2)*slw,dt);runAnim(u,true)}else{face(u,t.pos);if(T>=u.atkT){u.atkT=T+(u.boss?2.6:rnd(1.5,2))*100/u.spd/slw;basicAttack(u,t)}else if(u.kind==='beast'||u.kind==='blob')u.mode='idle';else if(!u.cur||u.curK!=='atk'||!u.cur.isRunning())idleAnim(u)}}}
  // séparation
  const al=units.filter(u=>u.alive&&!u.dormant);for(let i=0;i<al.length;i++)for(let j=i+1;j<al.length;j++){const a=al[i],b=al[j];const dx=b.pos.x-a.pos.x,dz=b.pos.z-a.pos.z;const d=Math.hypot(dx,dz)||.01;const min=(a.radius+b.radius)*.95;if(d<min){const k=(min-d)/d*.5;const wa=a.boss?.1:b.boss?.9:.5;a.pos.x-=dx*k*2*wa;a.pos.z-=dz*k*2*wa;b.pos.x+=dx*k*2*(1-wa);b.pos.z+=dz*k*2*(1-wa)}}
  // orientation, anims, effets d'état
  for(const u of units){if(u.dormant)continue;
   if(u.yawT!==undefined&&u.alive){let d=u.yawT-u.root.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));u.root.rotation.y+=d*Math.min(1,dt*10)}
   u.pos.y=H(u.pos.x,u.pos.z);loco(u,dt);
   if(u.mixer)u.mixer.update(dt);if(u.fistQ)for(const n in u.fistQ)u.bones[n].quaternion.copy(u.fistQ[n]);if(u.kind==='skel'&&u.side==='h')avoid(u,dt);
   if(u.kind==='beast')beastPose(u,dt);if(u.kind==='blob')blobPose(u,dt);
   if(u.kind==='bill'){u.bill.rotation.y=Math.atan2(cam.position.x-u.pos.x,cam.position.z-u.pos.z)-u.root.rotation.y;const b=u.bumpT||0;u.bumpT=Math.max(0,b-dt);u.billMesh.position.z=Math.sin(b/.35*Math.PI)*.5;u.billMesh.position.y=Math.abs(Math.sin(T*(u.moving?12:2)))*(u.moving?.08:.02);if(u.billFall){u.billFall=Math.min(1,u.billFall+dt*2);u.bill.rotation.x=-u.billFall*1.4}}
   if(u.side==='m'&&u.mats){u.flash=Math.max(0,(u.flash||0)-dt*5);for(const m of u.mats){const be=m.userData.be;if(be)m.emissive.setRGB(be.r+u.flash*.35,be.g+u.flash*.3,be.b+u.flash*.25);else m.emissive.setRGB(u.flash*.35,u.flash*.3,u.flash*.25)}}
   if(u.sinking){u.sinking+=dt;u.root.position.y-=u.sinking*1.4;if(u.sinking>1.6){scene.remove(u.root);u.sinking=0;u.gone=true}}
   if(u.shieldT&&u.shieldT<T){u.shield=0;u.shieldT=0}}
  updLoot(dt);
  // arcs : corde tendue
  for(const u of heroUnits){if(u.weaponKind==='bow'&&u.alive)bowString(u);if(u.wings)wingTick(u,T,dt)}
  vfx.update(dt);fx.shake=Math.max(fx.shake,vfx.shake);fx.update(dt);P.update(dt);PS.update(dt);PP.update(dt)}
 let globalCast=-9;
 function runAnim(u,mon){if(u.side==='h'&&!u.inHandAlways)hold(u,false)}
 function idleAnim(u){if(u.side==='h'&&!u.inHandAlways&&!(u.drawUntil>T)&&!(u.cur&&ACT.has(u.curK)&&u.cur.isRunning()))hold(u,false)}
 const ACT=new Set(['atk','combo','ult','pick','roar','die','hit','win','dodge']);
 // choisit marche / course / repos selon la vitesse réellement parcourue
 function loco(u,dt){if(!u.alive||u.dormant||dt<=0)return;const v=Math.hypot(u.pos.x-(u.px??u.pos.x),u.pos.z-(u.pz??u.pos.z))/dt;u.px=u.pos.x;u.pz=u.pos.z;
  u.vs=(u.vs||0)+(Math.min(v,12)-(u.vs||0))*Math.min(1,dt*12);const sp=u.vs;u.moving=sp>.35;
  if(u.kind==='beast'||u.kind==='blob'){if(u.mode!=='dead')u.mode=sp>.6?'run':'idle';return}if(u.kind!=='skel'||u.dash)return;
  if(u.cur&&ACT.has(u.curK)&&u.cur.isRunning()&&(u.curK==='die'||sp<.8))return;
  const Hm=u.side==='h'?1.8*u.scale:1.7*u.scale;
  if(sp>.35){const run=u.acts.run&&(sp>Hm*1.05||!u.acts.walk)&&!(u.boss);const k=run?'run':'walk';const ref=run?Hm*2.3:Hm*.85;
   play(u,k,{fade:.22});if(u.cur)u.cur.timeScale=clamp(sp/ref,.7,1.5)}
  else play(u,'idle',{fade:.25})}
 // corde de l'arc tirée jusqu'à la main
 const lineMat=new THREE.LineBasicMaterial({color:0xe8e0c8});
 function bowString(u){const ud=u.w.userData;const drawing=u.inHand&&u.drawUntil>T;if(!u.bowLine){u.bowLine=new THREE.Line(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(9),3)),lineMat);u.bowLine.frustumCulled=false;scene.add(u.bowLine)}
  ud.str.visible=!drawing;u.bowLine.visible=drawing;if(!drawing)return;u.w.updateMatrixWorld(true);const a=ud.tips[0].clone().applyMatrix4(u.w.matrixWorld),c=ud.tips[1].clone().applyMatrix4(u.w.matrixWorld);const hand=V().setFromMatrixPosition(u.B('RightHandMiddle1').matrixWorld);
  const p=u.bowLine.geometry.attributes.position;p.setXYZ(0,a.x,a.y,a.z);p.setXYZ(1,hand.x,hand.y,hand.z);p.setXYZ(2,c.x,c.y,c.z);p.needsUpdate=true}
 function updUI(){const W=root.clientWidth,Hh=root.clientHeight;
  for(const u of units){if(!u.hud||u.gone)continue;if(!u.alive||u.dormant){u.hud.style.display='none';continue}const [x,y,ok]=screen(headPos(u));if(!ok||x<-50||x>W+50||y<-20||y>Hh){u.hud.style.display='none';continue}
   u.hud.style.display='';u.hud.style.transform=`translate(${x.toFixed(0)}px,${y.toFixed(0)}px)`;u.hudV.style.width=(u.hp/u.maxHp*100).toFixed(1)+'%';u.hudS.style.width=(u.shield>0?Math.min(100,u.shield/u.maxHp*100):0).toFixed(1)+'%'}
  if(bossU)$('.x3-bb i').style.width=(bossU.hp/bossU.maxHp*100).toFixed(1)+'%';
  for(const u of heroUnits){u.cardBar.style.width=(u.hp/u.maxHp*100).toFixed(1)+'%';u.card.classList.toggle('dead',!u.alive);
   u.btns.forEach((b,i)=>{const r=Math.max(0,u.cd[i]-T),cd=u.skills[i].cd;b.style.setProperty('--p',(r/cd*360).toFixed(0)+'deg');b.querySelector('.cdt').textContent=r>0?Math.ceil(r/(speed*PACE)):'';b.classList.toggle('ready',r<=0&&u.alive&&state==='fight')})}}
 let uiT=0,frames=0;
 function frame(){if(cfg.manualLoop)return;raf=requestAnimationFrame(frame);const raw=clock.getDelta();let dt=Math.min(.05,raw);if(cfg.fixedDt)dt=cfg.fixedDt;
  // tant que l'écran de chargement est affiché, l'image se prépare mais le temps du combat est arrêté
  if(warm){const n=performance.now();warm.n++;if(raw<.2)warm.ok++;loop(1e-4);
   if(!warm.open&&((warm.n>=6&&warm.ok>=4)||n-warm.t0>8000)){warm.open=n;$('.x3-lm').textContent='Prêt !';$('.x3-load').classList.add('gone')}
   else if(warm.open&&n-warm.open>650){warm=null;banner(cfg.stage.title||'En route !','#ffd27a')}
   return}
  loop(dt)}
 let warm={n:0,ok:0,t0:performance.now(),open:0};
 function loop(rdt,noRender){const sm=slowmo>0?.35:1;slowmo=Math.max(0,slowmo-rdt);const dt=rdt*speed*PACE*sm;step(dt);
  // caméra
  const hs=alive('h');const pts=[];hs.forEach(h=>{pts.push(V(h.pos.x,h.pos.y,h.pos.z),V(h.pos.x,h.pos.y+1.9*h.scale,h.pos.z))});
  if(state==='fight'){const hc=hs.length?centroid(hs):camT;for(const m of units)if(m.side==='m'&&m.alive&&!m.dormant&&dist(m,{pos:hc})<16){pts.push(V(m.pos.x,m.pos.y,m.pos.z),V(m.pos.x,m.pos.y+(m.boss?4.2:1.6),m.pos.z))}}
  if(state==='chest'&&chest)pts.push(chest.position.clone());
  // paysage : la caméra suit le chef d'équipe et ce qui l'entoure de près
  if(cam.aspect>1.2&&state!=='chest'){const Ld=leaderU();if(Ld){const keep=pts.filter(p=>Math.hypot(p.x-Ld.pos.x,p.z-Ld.pos.z)<8.5);pts.length=0;pts.push(...keep)}}
  let tgt;if(pts.length){const bb=new THREE.Box3().setFromPoints(pts);tgt=bb.getCenter(V());tgt.y=bb.min.y}else tgt=camT.clone();
  camT.lerp(V(tgt.x,tgt.y,tgt.z+.6),Math.min(1,rdt*2.5));
  // plus petit recul qui fait entrer tout le monde à l'écran (hors barres d'interface)
  const cO=cam.aspect>1.2?camOffW:camOff;let need=2.1;for(let z=.85;z<=2.1;z+=.08){cam.position.copy(camT).addScaledVector(cO,z);cam.lookAt(camT.x,camT.y+.4,camT.z+(cam.aspect>1.2?1.2:2.6));cam.updateMatrixWorld();let ok=true;
   const wide=cam.aspect>1.2,yLo=wide?-.5:-.62,xLim=wide?.78:.82;for(const p of pts){proj.copy(p).project(cam);if(proj.x<-xLim||proj.x>xLim||proj.y<yLo||proj.y>.78){ok=false;break}}if(ok){need=z;break}}
  if(cam.aspect>1.2)need=Math.min(need,1.25);camZoom+=(need-camZoom)*Math.min(1,rdt*(need>camZoom?3:1.2));const off=(cam.aspect>1.2?camOffW:camOff).clone().multiplyScalar(camZoom);
  const sh=fx.shake;camShake.set(rnd(-1,1)*sh*.25,rnd(-1,1)*sh*.2,rnd(-1,1)*sh*.25);cam.position.copy(camT).add(off).add(camShake);cam.lookAt(camT.x,camT.y+.4,camT.z+(cam.aspect>1.2?1.2:2.6));
  CUT.cam.value.copy(cam.position);CUT.tgt.value.set(camT.x,camT.y+1,camT.z);CUT.r.value=1.8+camZoom*.9;
  sun.position.copy(camT).add(V(-26,42,30));sun.target.position.copy(camT);
  grassU.t.value+=rdt;water.material.uniforms.t.value+=rdt;sky.material.uniforms.t.value+=rdt;sky.position.copy(cam.position);shafts.forEach(s=>s.material.opacity=.06+.05*Math.sin(grassU.t.value*.5+s.userData.ph));arenaRunes.rotation.z+=rdt*.1;
  // lucioles et feuilles
  for(const a of amb){if(Math.abs(a.z-camT.z)>32)continue;const t=grassU.t.value+a.ph;if(a.kind==='fly'){if(Math.random()<.25)P.emit({x:a.x+Math.sin(t*.7)*1.2,y:a.y+Math.sin(t*1.3)*.4,z:a.z+Math.cos(t*.5)*1.2,life:.25,s0:.18,s1:.12,r:a.c[0],gc:a.c[1],b:a.c[2],a0:.9})}
   else if(a.kind==='leaf'){if(Math.random()<.02)PP.emit({x:a.x,y:a.y+3,z:a.z,vx:rnd(-.3,.3),vy:-.6,vz:rnd(-.3,.3),life:4,s0:.18,s1:.18,r:.55,gc:.65,b:.2,drag:.05,a0:.7})}
   else if(a.kind==='ember'){if(Math.random()<.06+.1*a.up)P.emit({x:a.x+rnd(-2,2),y:a.y-rnd(0,1),z:a.z+rnd(-2,2),vx:rnd(-.3,.3)+Math.sin(t)*.2,vy:rnd(.4,1.2)*(.5+a.up),vz:rnd(-.3,.3),life:rnd(1.5,3),s0:.12,s1:.02,r:a.c[0],gc:a.c[1],b:a.c[2],a0:1})}
   else if(a.kind==='dust'){if(Math.random()<.05)P.emit({x:a.x+rnd(-3,3),y:a.y*.5,z:a.z+rnd(-3,3),vx:rnd(.6,1.4),vy:rnd(-.05,.15),vz:rnd(-.2,.2),life:3,s0:.18,s1:.3,r:a.c[0],gc:a.c[1],b:a.c[2],a0:.12})}
   else if(a.kind==='spark'){if(Math.random()<.08)PS.emit({x:a.x+rnd(-2,2),y:a.y+rnd(0,2),z:a.z+rnd(-2,2),vx:0,vy:rnd(.05,.3),vz:0,life:rnd(.6,1.2),s0:.16,s1:.0,r:a.c[0],gc:a.c[1],b:a.c[2],a0:1})}
   else if(a.kind==='bubble'){if(Math.random()<.05)P.emit({x:a.x+rnd(-2,2),y:a.y-1,z:a.z+rnd(-2,2),vx:Math.sin(t*2)*.1,vy:rnd(.3,.7),vz:0,life:rnd(2,4),s0:.1,s1:.18,r:a.c[0],gc:a.c[1],b:a.c[2],a0:.45})}
   else if(a.kind==='ash'){if(Math.random()<.03)PP.emit({x:a.x,y:a.y+4,z:a.z,vx:rnd(-.4,.4),vy:-.5,vz:rnd(-.4,.4),life:5,s0:.12,s1:.12,r:.25,gc:.22,b:.22,drag:.05,a0:.6})}
   else if(a.kind==='feather'){if(Math.random()<.012)PP.emit({x:a.x,y:a.y+5,z:a.z,vx:rnd(-.3,.3),vy:-.35,vz:rnd(-.3,.3),life:7,s0:.2,s1:.2,r:1,gc:1,b:1,drag:.05,a0:.85})}}
  for(const t of torches){const f=t.userData.fl;f.scale.setScalar(1.15+Math.sin(T*13+t.position.x)*.12+Math.sin(T*7.3)*.08)}
  if(chestLid&&chestOpenT>=0&&T>=chestOpenT){const k=Math.min(1,(T-chestOpenT)/.55),e=1-Math.pow(1-k,3),w=T-chestOpenT-.55;chestLid.rotation.x=-1.95*e+(w>0?Math.sin(w*16)*Math.exp(-w*7)*.07:0);chestIn.material.opacity=.12*e;
   if(!chest.userData.burst&&k>.25){chest.userData.burst=1;try{const top=chest.position.clone().add(V(0,.9,0));vfx.flash(top,0xffc040,14,1.6,9);vfx.sparks(top,70,{col:0xffd060,sp0:2,sp1:7,up:true,inten:2.2,l0:.6,l1:1.3,w:.05,g:6});
    const cg=new THREE.CylinderGeometry(.09,.09,.02,12),cm=new THREE.MeshStandardMaterial({color:0xffc43a,metalness:1,roughness:.25,emissive:0x5a3800,emissiveIntensity:.6});vfx.debris(top,22,{geo:cg,mat:cm,up:7,sp:2.6,s0:1,s1:1.3});
    for(let i=0;i<6;i++)vfx.later(.3+i*.25,()=>vfx.sparks(top.clone().add(V(0,-.2,0)),10,{col:0xffe6a0,sp0:.8,sp1:2.2,up:true,g:-1.5,drag:.6,inten:2,l0:.8,l1:1.4,w:.04}))}catch(e){}}}
  for(const g of props)if(g.userData.float){g.position.y=g.userData.y0+Math.sin(grassU.t.value*.6+g.userData.ph)*.4;g.rotation.y+=rdt*.2}
  $('.x3-flash').style.opacity=fx.flash;
  if(!noRender)composer.render();uiT+=rdt;if(uiT>.05){uiT=0;updUI()}frames++}
 // préchauffage
 $('.x3-lm').textContent='Préparation du combat…';
 if(cfg.manualLoop){$('.x3-load').classList.add('gone');banner(cfg.stage.title||'En route !','#ffd27a')}
 if(cfg.debug)window.__x3={cam,scene,composer,R,sun,hemi,camT,loop:(d)=>loop(d),cz:()=>camZoom,hs:()=>alive("h").map(h=>[h.pos.x.toFixed(1),h.pos.z.toFixed(1),h.busy>T]),ms:()=>alive("m").filter(m=>!m.dormant).map(m=>[m.pos.x.toFixed(1),m.pos.z.toFixed(1)])};
 if(!cfg.manualLoop)frame();
 let finished=false;
 function finish(win,quit,lost){if(finished)return;if(ended&&quit&&!lost)return;finished=true;ended=true;cancelAnimationFrame(raf);const info={win,kills,quit:!!quit,lost:!!lost,hp:Object.fromEntries(heroUnits.map(u=>[u.id,u.alive?Math.max(0,u.hp)/u.maxHp:0])),stats:heroUnits.map(u=>({id:u.id,d:Math.round((u.st||{}).d||0),t:Math.round((u.st||{}).t||0),h:Math.round((u.st||{}).h||0),k:u.kills||0,alive:u.alive}))};
  setTimeout(()=>{try{dispose()}catch(e){console.error(e)}try{root.innerHTML='';root.classList.remove('x3d')}catch(e){}cfg.onEnd&&cfg.onEnd(win,info)},quit?0:400)}
 function dispose(){const tr=f=>{try{f()}catch(e){console.error(e)}};
  tr(()=>removeEventListener('resize',resize));tr(()=>{const jz=root.querySelector('.x3-jz');jz&&jz._off&&jz._off()});
  tr(()=>scene.traverse(o=>{if(o.geometry)o.geometry.dispose();const ms=o.material?(Array.isArray(o.material)?o.material:[o.material]):[];for(const m of ms){for(const k in m){const v=m[k];if(v&&v.isTexture)v.dispose()}m.dispose()}}));
  tr(()=>composer.dispose&&composer.dispose());tr(()=>R.dispose());tr(()=>R.forceContextLoss());
  root.innerHTML='';root.classList.remove('x3d')}
 R.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();if(!finished){console.error('WebGL context lost');finish(false,true,true)}},false);
 return {joy:(x,y)=>{joy.x=x;joy.y=y;joy.on=!!(x||y)},manual:()=>{cancelAnimationFrame(raf);cfg.manualLoop=true},step:(n,dt,nr)=>{for(let i=0;i<n;i++)loop(dt,nr||i<n-1)},state:()=>({state,waveI,T:+T.toFixed(1),kills,an:units.filter(u=>!u.dormant&&u.alive).map(u=>(u.id||u.type)+':'+(u.kind==='beast'?u.mode:u.curK)+'@'+(u.vs||0).toFixed(1))}),finish,dbg:{wingTick,cam,scene,THREE,camOff,vfx,fx,rootBind,RPAL,heal:(t,v,a)=>heal(t,v,a),regenFx:a=>regenFx(a),units:()=>units,T:()=>T,heroes:()=>heroUnits,render:()=>composer.render()},cast:(hi,si)=>tryCast(heroUnits.find(u=>u.idx===hi),si,true),setAuto:v=>{auto=v;upd()}}
}

function injectCSS(){if(document.getElementById('x3css'))return;const s=document.createElement('style');s.id='x3css';s.textContent=`
.x3d{position:fixed;inset:0;z-index:60;background:#0b1410;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none;font-family:inherit}
.x3-cv{position:absolute;inset:0;width:100%!important;height:100%!important;display:block}
.x3-ui{position:absolute;inset:0;pointer-events:none;color:#fff}
.x3-ui button{pointer-events:auto;font:inherit}
.x3-load{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 40%,#1d3b2a,#08110c);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;z-index:5;transition:opacity .6s;pointer-events:auto}
.x3-load.gone{opacity:0;pointer-events:none}.x3-lt{font-size:26px;font-weight:900;color:#ffe7a8;text-shadow:0 3px 0 #000;text-align:center;padding:0 20px}
.x3-lb{width:62%;height:10px;border-radius:6px;background:#0006;border:1px solid #ffd27a66;overflow:hidden}.x3-lb i{display:block;height:100%;width:0;background:linear-gradient(90deg,#7dffb0,#ffd27a);transition:width .3s}.x3-lm{font-size:13px;color:#cde;font-weight:700}
.x3-top{position:absolute;left:8px;right:8px;top:calc(8px + env(safe-area-inset-top));display:flex;gap:6px;align-items:center}
.x3-title,.x3-wave{background:#0a1410b0;border:1px solid #ffd27a55;border-radius:14px;padding:6px 10px;font-size:12px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.x3-title{max-width:38%;color:#ffe7a8}.x3-wave{color:#bfffd0}.x3-sp{flex:1}
.x3-top button{background:#0a1410c0;border:1px solid #ffffff40;color:#fff;border-radius:12px;padding:7px 10px;font-weight:900;font-size:12px}
.x3-top .x3-auto.on{background:linear-gradient(#ffd27a,#d99a2a);color:#3a2400;border-color:#ffe9a8;box-shadow:0 0 12px #ffd27a88}
.x3-boss{position:absolute;left:12%;right:12%;top:calc(48px + env(safe-area-inset-top));text-align:center}.x3-boss b{font-size:13px;color:#ffd0dc;text-shadow:0 2px 0 #000}
.x3-bb{height:11px;border-radius:7px;background:#000a;border:1px solid #ff7a9a;overflow:hidden;margin-top:3px}.x3-bb i{display:block;height:100%;width:100%;background:linear-gradient(#ff7a9a,#c2185b);transition:width .2s}
.x3-hp{position:absolute;left:0;top:0;width:46px;height:6px;margin:-14px 0 0 -23px;border-radius:4px;background:#000b;border:1px solid #0008;overflow:hidden}
.x3-hp i{position:absolute;left:0;top:0;bottom:0}.x3-hp .v{background:linear-gradient(#9dff7a,#38b02a);width:100%}.x3-hp.m .v{background:linear-gradient(#ff8a7a,#d02a2a)}.x3-hp .sh{background:#fff3b0;z-index:2;opacity:.9;height:2px;top:auto}
.x3-hp.boss{display:none!important}
.x3-ft{position:absolute;transform:translate(-50%,-50%);font-weight:900;font-size:16px;color:#fff;text-shadow:0 2px 0 #000,0 0 6px #000;animation:x3ft 1.1s ease-out forwards;white-space:nowrap}
.x3-ft.crit{color:#ffd24a;font-size:21px}.x3-ft.adv{color:#ffb36a;font-size:19px}.x3-ft.mal{color:#a9c0ff;font-size:12px}.x3-ft.heal{color:#8dffb0}.x3-ft.hurt{color:#ff8a8a;font-size:14px}.x3-ft.sh{color:#fff3b0;font-size:13px}.x3-ft.gold{font-size:14px}
@keyframes x3ft{0%{opacity:0;margin-top:0;transform:translate(-50%,-50%) scale(.6)}15%{opacity:1;transform:translate(-50%,-50%) scale(1.15)}30%{transform:translate(-50%,-50%) scale(1)}100%{opacity:0;margin-top:-46px}}
.x3-banner{position:absolute;left:14px;right:14px;top:27%;text-align:center;font-size:24px;line-height:1.15;font-weight:900;color:var(--bc);text-shadow:0 3px 0 #000,0 0 22px var(--bc);opacity:0}
.x3-banner.on{animation:x3b 1.8s ease-out}@keyframes x3b{0%{opacity:0;transform:scale(1.6)}12%{opacity:1;transform:scale(1)}75%{opacity:1}100%{opacity:0;transform:translateY(-20px)}}
.x3-flash{position:absolute;inset:0;background:radial-gradient(circle,#fff 0,#fff8 40%,transparent 80%);opacity:0;mix-blend-mode:screen}
.x3-bar{position:absolute;left:4px;right:4px;bottom:calc(6px + env(safe-area-inset-bottom));display:flex;gap:4px;pointer-events:auto}
.x3-hc{flex:1;min-width:0;background:linear-gradient(#0d1a14d8,#08100cf0);border:1px solid var(--ec);border-radius:14px;padding:5px;display:grid;grid-template-columns:38px 1fr;gap:3px 5px;box-shadow:0 0 10px #0008}
.x3-hc.dead{filter:grayscale(1) brightness(.6)}
.x3-face{width:38px;height:38px;border-radius:50%;overflow:hidden;border:2px solid var(--ec);background:#0006}.x3-face svg,.x3-face img{width:100%;height:100%}
.x3-hinfo{min-width:0}.x3-hinfo b{display:block;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.x3-hbar{height:6px;border-radius:4px;background:#000a;overflow:hidden;margin-top:3px}.x3-hbar i{display:block;height:100%;background:linear-gradient(#9dff7a,#38b02a);transition:width .2s}
.x3-sk{grid-column:1/3;display:flex;justify-content:space-between;align-items:center;gap:3px}
.x3-btn{position:relative;width:34px;height:34px;border-radius:50%;border:2px solid #ffffff55;background:radial-gradient(circle at 35% 30%,#ffffff40,var(--ec) 40%,#0008 100%);padding:0;overflow:hidden}
.x3-btn.ult{width:42px;height:42px;border-color:#ffd27a}.x3-btn .ic{font-size:17px;line-height:1;position:relative;z-index:1}.x3-btn.ult .ic{font-size:21px}
.x3-btn .cdv{position:absolute;inset:0;background:conic-gradient(#000c var(--p,0deg),transparent 0);z-index:2;border-radius:50%}
.x3-btn .cdt{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:14px;z-index:3;text-shadow:0 1px 2px #000}
.x3-btn.ready{box-shadow:0 0 10px var(--ec),0 0 2px #fff inset;border-color:#fff}.x3-btn.ult.ready{animation:x3u 1.2s infinite;box-shadow:0 0 16px #ffd27a}
@keyframes x3u{50%{box-shadow:0 0 26px #ffd27a,0 0 8px #fff}}
.x3-btn.pop{animation:x3p .3s}@keyframes x3p{50%{transform:scale(.85)}}

.x3-jz{position:absolute;left:0;bottom:0;width:48%;height:62%;pointer-events:auto;touch-action:none}
.x3-joy{position:absolute;left:78px;top:calc(100% - 150px);width:112px;height:112px;margin:-56px 0 0 -56px;border-radius:50%;background:radial-gradient(circle,#ffffff14 0,#ffffff08 60%,#0000 72%);border:2px solid #ffffff38;box-shadow:0 0 0 6px #00000018 inset;opacity:.55;transition:opacity .2s}
.x3-joy.act{opacity:1}.x3-joy i{position:absolute;left:50%;top:50%;width:50px;height:50px;margin:-25px 0 0 -25px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#fff,#ffe9b0 40%,#d99a2a);box-shadow:0 0 14px #ffd27a99,0 3px 8px #0008}
.x3-joy::after{content:'';position:absolute;inset:-12px;border-radius:50%;border:2px dashed #ffd27a40}
@media (orientation:landscape){
 .x3-jz{width:42%;height:70%}.x3-joy{left:110px;top:calc(100% - 110px)}
 .x3-bar{left:auto;right:calc(6px + env(safe-area-inset-right));width:min(520px,50%)}
 .x3-hc{padding:4px;grid-template-columns:32px 1fr}.x3-face{width:32px;height:32px}.x3-btn{width:30px;height:30px}.x3-btn.ult{width:36px;height:36px}.x3-btn .ic{font-size:15px}.x3-btn.ult .ic{font-size:18px}
 .x3-boss{left:28%;right:28%}.x3-banner{top:20%}
}
@media (orientation:portrait){.x3-jz{height:calc(62% - 100px);bottom:100px}.x3-joy{top:calc(100% - 80px)}}
`;document.head.appendChild(s)}
