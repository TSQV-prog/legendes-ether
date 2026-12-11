// Légendes d'Éther — système de feu « réaliste » (inspiration ARPG moderne)
// Langues de flammes procédurales (bruit animé, rampe de température corps noir),
// fumée en volutes, braises, boules de feu à traînée, explosions et sol embrasé.
// Tout est dessiné en 2 appels GPU (flammes + fumée) grâce à l'instanciation.
import * as THREE from 'three';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const rnd=(a,b)=>a+Math.random()*(b-a);
const NOISE=`
vec3 h3(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return -1.+2.*fract(sin(p)*43758.5453);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);vec3 u=f*f*(3.-2.*f);
 return mix(mix(mix(dot(h3(i),f),dot(h3(i+vec3(1,0,0)),f-vec3(1,0,0)),u.x),mix(dot(h3(i+vec3(0,1,0)),f-vec3(0,1,0)),dot(h3(i+vec3(1,1,0)),f-vec3(1,1,0)),u.x),u.y),
  mix(mix(dot(h3(i+vec3(0,0,1)),f-vec3(0,0,1)),dot(h3(i+vec3(1,0,1)),f-vec3(1,0,1)),u.x),mix(dot(h3(i+vec3(0,1,1)),f-vec3(0,1,1)),dot(h3(i+vec3(1,1,1)),f-vec3(1,1,1)),u.x),u.y),u.z)*.5+.5;}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<3;i++){s+=a*n3(p);p*=2.07;a*=.5;}return s/.875;}`;
// rampe de température : rouge sombre → orange → jaune → blanc
const RAMP=`vec3 ramp(float T){vec3 c=mix(vec3(.28,.025,.0),vec3(1.,.22,.02),smoothstep(.0,.32,T));c=mix(c,vec3(1.,.55,.1),smoothstep(.28,.58,T));c=mix(c,vec3(1.,.86,.5),smoothstep(.55,.82,T));return mix(c,vec3(1.,.98,.9),smoothstep(.82,1.,T));}`;
const VS=`attribute vec3 iPos;attribute vec3 iDir;attribute vec4 iD;attribute vec2 iE;uniform float yoff;
varying vec2 vUv;varying float vAge;varying float vSeed;varying float vInt;varying float vHot;
void main(){vUv=uv;vAge=iD.z;vSeed=iD.w;vInt=iE.x;vHot=iE.y;vec4 c=viewMatrix*vec4(iPos,1.);
 vec3 d=(viewMatrix*vec4(iDir,0.)).xyz;vec2 up=d.xy;float L=length(up);up=L>1e-4?up/L:vec2(0.,1.);
 float hs=mix(.45,1.,clamp(L/max(length(d),1e-4),0.,1.));vec2 rt=vec2(up.y,-up.x);
 c.xy+=rt*position.x*iD.x+up*(position.y-yoff)*iD.y*hs;gl_Position=projectionMatrix*c;}`;

let TXL=null;function texs(){if(TXL)return TXL;const L=new THREE.TextureLoader();const mk=u=>{const t=L.load(u);t.minFilter=THREE.LinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;t.colorSpace=THREE.NoColorSpace;return t};
 const base=new URL('./tex/',import.meta.url).href;TXL={flame:mk(base+'fx_flame.png?v=2'),boom:mk(base+'fx_boom.png?v=2')};return TXL}
// animation de feu issue d'une simulation de fluide (R = température, G = fumée), lue image par image
function flameMat(kind){return new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,fog:false,side:THREE.DoubleSide,
 uniforms:{time:{value:0},yoff:{value:kind?.36:.04},map:{value:kind?texs().boom:texs().flame}},vertexShader:VS,
 fragmentShader:`uniform float time;uniform sampler2D map;varying vec2 vUv;varying float vAge;varying float vSeed;varying float vInt;varying float vHot;${RAMP}
 vec2 fuv(float fi){float c=mod(fi,8.),r=floor(fi/8.);return vec2((c+clamp(vUv.x,.004,.996))/8.,1.-(r+1.-clamp(vUv.y,.004,.996))/8.);}
 void main(){${kind?`float f=vAge*62.99;float f0=floor(f),f1=min(63.,f0+1.);`:`float f=mod(time*26.+vSeed*64.,64.);float f0=floor(f),f1=mod(f0+1.,64.);`}
  vec2 sm=mix(texture2D(map,fuv(f0)).rg,texture2D(map,fuv(f1)).rg,fract(f));
  float fade=${kind?`1.-smoothstep(.8,1.,vAge)`:`smoothstep(0.,.08,vAge)*(1.-smoothstep(.7,1.,vAge))*smoothstep(0.,.1,vUv.y)`};
  float T=clamp(pow(sm.r,1.35)*.95-${kind?'0.':'smoothstep(.55,1.,vAge)*.4'}+vHot*.1,0.,1.);vec3 fire=ramp(T)*smoothstep(.06,.32,T)*vInt*.55*fade;
  float sa=clamp(sm.g*${kind?'1.6':'.5'},0.,.9)*fade*(1.-smoothstep(.15,.5,T));vec3 sc=vec3(.045,.04,.035);
  if(dot(fire,vec3(1.))<.003&&sa<.004)discard;gl_FragColor=vec4(fire+sc*sa,sa);}`})}
function smokeMat(){return new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.NormalBlending,fog:true,side:THREE.DoubleSide,
 uniforms:{time:{value:0},yoff:{value:.5},...THREE.UniformsLib.fog},vertexShader:VS,
 fragmentShader:`uniform float time;varying vec2 vUv;varying float vAge;varying float vSeed;varying float vInt;varying float vHot;${NOISE}
 void main(){vec2 q=vUv-.5;float r=length(q)*2.;float n=fbm(vec3(q*2.4+vSeed,time*.22+vSeed));
  float d=1.-r+(n-.5)*1.1;float a=smoothstep(0.,.5,d)*vInt*(1.-vAge)*smoothstep(0.,.14,vAge);if(a<.004)discard;
  vec3 col=mix(vec3(.035,.03,.028),vec3(.2,.185,.17),smoothstep(.3,.8,n))*(1.-r*.35);
  col+=vec3(1.,.32,.05)*pow(max(0.,1.-vAge*2.2),2.)*vHot*smoothstep(.2,.9,1.-r)*.9;gl_FragColor=vec4(col,a*.78);}`})}
function headMat(){return new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,
 uniforms:{time:{value:0},seed:{value:Math.random()*30},inten:{value:.6}},
 vertexShader:`varying vec3 vP;varying vec3 vN;varying vec3 vV;void main(){vP=position;vec4 w=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`uniform float time,seed,inten;varying vec3 vP;varying vec3 vN;varying vec3 vV;${NOISE}${RAMP}
 void main(){float fr=abs(dot(normalize(vN),vV));float n=fbm(vP*2.6+vec3(0.,-time*5.,time*1.3)+seed);float n2=fbm(vP*6.+vec3(time*2.,-time*7.,0.)+seed);
  float T=clamp(fr*.85+n*.55+n2*.25-.32,0.,1.);gl_FragColor=vec4(ramp(T)*inten*smoothstep(.0,.25,T),1.);}`})}

let GLOW=null;function glowTex(){if(GLOW)return GLOW;const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');const r=g.createRadialGradient(32,32,0,32,32,32);
 r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.25,'rgba(255,255,255,.55)');r.addColorStop(.6,'rgba(255,255,255,.12)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);GLOW=new THREE.CanvasTexture(c);return GLOW}

class Pool{constructor(scene,mat,cap,order){this.cap=cap;const base=new THREE.PlaneGeometry(1,1);base.translate(0,.5,0);const g=new THREE.InstancedBufferGeometry();g.index=base.index;g.setAttribute('position',base.attributes.position);g.setAttribute('uv',base.attributes.uv);
  this.aP=new THREE.InstancedBufferAttribute(new Float32Array(cap*3),3);this.aDir=new THREE.InstancedBufferAttribute(new Float32Array(cap*3),3);this.aD=new THREE.InstancedBufferAttribute(new Float32Array(cap*4),4);this.aE=new THREE.InstancedBufferAttribute(new Float32Array(cap*2),2);
  for(const a of [this.aP,this.aDir,this.aD,this.aE])a.setUsage(THREE.DynamicDrawUsage);g.setAttribute('iPos',this.aP);g.setAttribute('iDir',this.aDir);g.setAttribute('iD',this.aD);g.setAttribute('iE',this.aE);g.instanceCount=0;
  this.mesh=new THREE.Mesh(g,mat);this.mesh.frustumCulled=false;this.mesh.renderOrder=order;scene.add(this.mesh);this.L=[]}
 add(o){if(this.L.length>=this.cap)this.L.shift();this.L.push(o)}
 update(dt,time){const L=this.L;let k=0;const P=this.aP.array,Dr=this.aDir.array,D=this.aD.array,E=this.aE.array;
  for(let i=L.length-1;i>=0;i--){const f=L[i];f.t+=dt;if(f.t>=f.life){L.splice(i,1);continue}}
  for(const f of L){const u=f.t/f.life;f.v.y+=(f.buoy||0)*dt;if(f.drag)f.v.multiplyScalar(Math.exp(-f.drag*dt));f.p.addScaledVector(f.v,dt);
   if(f.follow){const q=f.follow();if(q)f.p.copy(q).add(f.off)}
   const g=u<.12?.55+.45*u/.12:1;const w=(f.w0+(f.w1-f.w0)*u)*g,h=(f.h0+(f.h1-f.h0)*u)*g;
   P[k*3]=f.p.x;P[k*3+1]=f.p.y;P[k*3+2]=f.p.z;Dr[k*3]=f.dir.x;Dr[k*3+1]=f.dir.y;Dr[k*3+2]=f.dir.z;D[k*4]=w;D[k*4+1]=h;D[k*4+2]=u;D[k*4+3]=f.seed;E[k*2]=f.inten;E[k*2+1]=f.hot||0;k++}
  this.mesh.geometry.instanceCount=k;for(const a of [this.aP,this.aDir,this.aD,this.aE]){a.needsUpdate=true;a.clearUpdateRanges&&a.clearUpdateRanges();a.addUpdateRange&&a.addUpdateRange(0,k*a.itemSize)}
  this.mesh.material.uniforms.time.value=time}}

export function installFire(VFX){const P=VFX.prototype;
 P._fireInit=function(){if(this._fl)return;this._fl=new Pool(this.scene,flameMat(0),500,5);this._bm=new Pool(this.scene,flameMat(1),40,5);this._sm=new Pool(this.scene,smokeMat(),420,2);this._em=[];this._balls=[]};
 /* une langue de flamme */
 P.flame=function(p,o={}){this._fireInit();this._fl.add({p:p.clone(),v:o.v?o.v.clone():V(rnd(-.2,.2),rnd(.6,1.4),rnd(-.2,.2)),dir:o.dir?o.dir.clone().normalize():V(0,1,0),
  w0:o.w??.8,w1:(o.w??.8)*(o.wk??.85),h0:o.h??1.2,h1:(o.h??1.2)*(o.hk??.85),life:o.life??rnd(.45,.75),t:0,seed:Math.random()*60,inten:o.inten??1,buoy:o.buoy??1.2,drag:o.drag??1.2,hot:o.hot||0,follow:o.follow,off:o.off})};
 /* boule d'explosion simulée */
 P.boomBB=function(p,sz,o={}){this._fireInit();this._bm.add({p:p.clone(),v:o.v||V(0,.4,0),dir:V(0,1,0),w0:sz,w1:sz*(o.grow??1.15),h0:sz,h1:sz*(o.grow??1.15),life:o.life??1.6,t:0,seed:0,inten:o.inten??1,buoy:0,drag:0,hot:0})};
 /* une volute de fumée */
 P.smoke=function(p,o={}){this._fireInit();const s=o.s??1;this._sm.add({p:p.clone(),v:o.v?o.v.clone():V(rnd(-.3,.3),rnd(.8,1.6),rnd(-.3,.3)),dir:V(rnd(-.25,.25),1,0),
  w0:s*.8,w1:s*(o.grow??2.6),h0:s*.8,h1:s*(o.grow??2.6),life:o.life??rnd(1.6,2.4),t:0,seed:Math.random()*60,inten:o.a??.75,buoy:.3,drag:.7,hot:o.hot??1})};
 /* lumière dynamique tenue (suivie + vacillante), puisée dans la réserve */
 P.holdLight=function(getPos,color,inten,dur){const free=this.lights.filter(L=>!L.hold);const L=(free.length?free:this.lights).reduce((a,b)=>a.t/a.life>b.t/b.life?a:b);
  L.hold={getPos,inten,until:this.time+dur,t0:this.time,dur};L.l.color.set(color);L.l.distance=12;return L};
 /* foyer qui crache des flammes pendant une durée (sol embrasé, cible en feu) */
 P.emitter=function(o){this._fireInit();this._em.push({acc:0,until:this.time+(o.dur??2),t0:this.time,...o})};

 /* boule de feu : tête bouillonnante, halo, traînée de flammes simulées, fumée, braises, lumière qui suit */
 P.fireball=function(from,to,o={}){this._fireInit();const s=o.size??.32,speed=o.speed??18;const g=new THREE.Group();
  const head=new THREE.Mesh(new THREE.IcosahedronGeometry(s,3),headMat());head.renderOrder=6;g.add(head);
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:0xff6a18,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.2,fog:false}));glow.scale.setScalar(s*3.5);g.add(glow);
  g.position.copy(from);const L=from.distanceTo(to),life=Math.max(.1,L/speed),arc=o.arc??.5;const prev=from.clone(),vel=V();
  {const L=this.holdLight(()=>g.position,0xff8030,o.light??1.6,life);L.l.distance=5}let acc=0,sacc=0;
  this.add(g,life,(u,dt)=>{const p=from.clone().lerp(to,u);p.y+=Math.sin(u*Math.PI)*arc;vel.copy(p).sub(prev).divideScalar(Math.max(dt,1e-3));prev.copy(p);g.position.copy(p);head.material.uniforms.time.value=this.time;
   const back=vel.clone().multiplyScalar(-1);const sp=back.length()||1;back.divideScalar(sp);acc+=dt*(o.rate??80);
   while(acc>=1){acc--;const jit=V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(s*.35);
    this.flame(p.clone().addScaledVector(back,-s*.2+Math.random()*sp*dt).add(jit),{dir:back.clone().multiplyScalar(.6).add(V(0,1,0)),v:back.clone().multiplyScalar(sp*.05).add(V(rnd(-.3,.3),rnd(.8,1.6),rnd(-.3,.3))),w:s*rnd(1.8,2.4),h:s*rnd(2.6,3.4),life:rnd(.2,.32),inten:1,buoy:2,drag:2,hot:.15,wk:.45,hk:.55})}
   sacc+=dt*5;while(sacc>=1){sacc--;this.smoke(p.clone().addScaledVector(back,s*2),{s:s*rnd(.8,1.2),v:V(rnd(-.2,.2),rnd(.3,.7),rnd(-.2,.2)),life:rnd(.5,.8),a:.3,grow:1.8,hot:.6})}
   if(Math.random()<.6)this.sparks(p,1,{col:0xffa040,sp0:1,sp1:3,up:true,g:-2,drag:1,inten:1.6,l0:.3,l1:.7,w:.03,r:s})},null);
  this.later(life,()=>{this.scene.remove(g);head.geometry.dispose();head.material.dispose();o.onHit&&o.onHit();if(o.boom!==false)this.fireExplode(to,o.boom??.8,{ground:o.ground})});return life};

 /* impact de feu compact : boule simulée serrée, quelques langues, braises courtes, petite brûlure — lisible même avec plusieurs sorts */
 P.fireExplode=function(pos,s=1,o={}){this._fireInit();const p=pos.clone(),gy=this.ground(p.x,p.z),base=V(p.x,gy,p.z);
  const L=this.holdLight(()=>p,0xff7a28,2.4*s,.5);L.l.distance=5*s;this.shake=Math.max(this.shake,.15*s);
  this.boomBB(V(p.x,Math.max(p.y,gy+.55*s),p.z),2.3*s,{life:.95,inten:.8,grow:1.05});
  for(let i=0;i<4;i++){const a=Math.random()*6.283,r=V(Math.cos(a),0,Math.sin(a));const d=r.clone().multiplyScalar(.5).add(V(0,1,0)).normalize();
   this.flame(base.clone().addScaledVector(r,rnd(.1,.35)*s),{dir:d,v:d.clone().multiplyScalar(rnd(.6,1.2)*s),w:rnd(.6,.85)*s,h:rnd(1,1.4)*s,life:rnd(.35,.55),drag:3,buoy:.6,inten:.85})}
  this.later(.2,()=>{for(let i=0;i<2;i++)this.smoke(p.clone().add(V(rnd(-.3,.3),rnd(.6,1),rnd(-.3,.3)).multiplyScalar(s)),{s:rnd(.45,.6)*s,v:V(rnd(-.2,.2),rnd(.6,1),rnd(-.2,.2)).multiplyScalar(s),life:rnd(.9,1.3),a:.4,grow:2,hot:.5})});
  this.sparks(p,Math.round(18*s),{col:0xff9a30,sp0:2,sp1:6,up:true,inten:1.3,l0:.25,l1:.55,w:.03,g:8});
  for(let k=0;k<3;k++)this.later(.15+k*.15,()=>this.sparks(p.clone().add(V(rnd(-.4,.4),0,rnd(-.4,.4)).multiplyScalar(s)),2,{col:0xff8a26,sp0:.4,sp1:1.2,up:true,g:-2,drag:.6,inten:1.4,l0:.6,l1:1.1,w:.025}));
  this.scorch(base,{size:2.2*s,glow:0xff5a10,burn:0x120804,life:2.5,inten:1.2});
  if(o.ground!==false)this.later(.15,()=>this.groundFire(base,.55*s,o.groundDur??1.4,s*.6))};

 /* sol embrasé : quelques foyers de vraies flammes qui brûlent puis s'éteignent */
 P.groundFire=function(c,r,dur=2.4,s=1){const n=Math.max(2,Math.round(3*s));for(let i=0;i<n;i++){const a=i/n*6.283+rnd(-.4,.4),rr=(i?rnd(.45,1):rnd(0,.3))*r;const q=V(c.x+Math.cos(a)*rr,0,c.z+Math.sin(a)*rr);q.y=this.ground(q.x,q.z)-.05;
  const sz=rnd(.75,1.1)*s*(i?1:1.25);const lf=()=>this.flame(q.clone().add(V(rnd(-.12,.12),0,rnd(-.12,.12))),{v:V(0,0,0),dir:V(rnd(-.15,.15),1,rnd(-.15,.15)),w:sz*rnd(1.7,2.1),h:sz*rnd(3,3.8),life:rnd(.8,1.1),buoy:0,drag:0,inten:.6,wk:.9,hk:.8});lf();this.later(.2,lf);
  this.emitter({dur:dur*rnd(.8,1),rate:rnd(2.6,3.4),spawn:lf});
  this.emitter({dur:dur*.9,rate:rnd(2,3.5),spawn:()=>{if(Math.random()<.2)this.smoke(q.clone().add(V(0,1.2*sz,0)),{s:.4*sz,life:rnd(.9,1.3),a:.3,grow:2,hot:.4});if(Math.random()<.5)this.sparks(q.clone().add(V(0,.4,0)),1,{col:0xff9030,sp0:.6,sp1:2,up:true,g:-2,drag:.6,inten:1.6,l0:.6,l1:1.3,w:.025})}})}
  const L=this.holdLight(()=>c.clone().add(V(0,.6,0)),0xff6a1c,1.4,dur);L.l.distance=4};

 /* cible en feu (brûlure) : flammes qui lèchent le corps */
 P.burnOn=function(getPos,dur=2,s=1){const lf=()=>{const off=V(rnd(-.25,.25),rnd(-.6,-.2),rnd(-.25,.25)).multiplyScalar(s);this.flame(getPos()||V(),{follow:()=>getPos(),off,v:V(0,0,0),w:rnd(1,1.4)*s,h:rnd(1.2,1.7)*s,life:rnd(.7,1),buoy:0,drag:0,inten:.55,wk:.9,hk:.8})};lf();lf();
  this.emitter({dur,rate:5,spawn:()=>{lf();const c=getPos();if(c&&Math.random()<.6)this.sparks(c,1,{col:0xff9030,sp0:.6,sp1:2,up:true,g:-2,drag:.6,inten:1.6,l0:.5,l1:1,w:.025})}})};

 /* météore : tombe du ciel avec une longue traînée puis explose */
 P.meteor=function(target,s=1,o={}){const from=target.clone().add(V(o.dx??2.5,o.h??13,o.dz??-3.5).multiplyScalar(1));
  return this.fireball(from,target,{size:.3*s,speed:o.speed??26,arc:0,rate:60,light:1.4,boom:s,ground:o.ground,onHit:o.onHit})};

 P._fireUpd=function(dt){if(!this._fl)return;for(let i=this._em.length-1;i>=0;i--){const e=this._em[i];if(this.time>=e.until){this._em.splice(i,1);continue}const age=(this.time-e.t0)/Math.max(.01,e.until-e.t0);e.acc+=dt*e.rate;while(e.acc>=1){e.acc--;e.spawn(age)}}
  this._fl.update(dt,this.time);this._bm.update(dt,this.time);this._sm.update(dt,this.time)};
}
