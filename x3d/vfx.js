// Légendes d'Éther — effets de sorts « haute intensité » (inspiration ARPG moderne)
// Principe : formes volumétriques en bruit animé qui s'érodent, cœurs HDR additifs + bloom,
// fumée sombre en mélange normal, étincelles étirées selon leur vitesse, lumière dynamique,
// ondes de choc, brûlures au sol qui persistent, débris qui rebondissent.
import * as THREE from 'three';
import {installFire} from './fire.js?v=2';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const rnd=(a,b)=>a+Math.random()*(b-a);

const NOISE=`
vec3 h3(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return -1.+2.*fract(sin(p)*43758.5453);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);vec3 u=f*f*(3.-2.*f);
 return mix(mix(mix(dot(h3(i),f),dot(h3(i+vec3(1,0,0)),f-vec3(1,0,0)),u.x),mix(dot(h3(i+vec3(0,1,0)),f-vec3(0,1,0)),dot(h3(i+vec3(1,1,0)),f-vec3(1,1,0)),u.x),u.y),
  mix(mix(dot(h3(i+vec3(0,0,1)),f-vec3(0,0,1)),dot(h3(i+vec3(1,0,1)),f-vec3(1,0,1)),u.x),mix(dot(h3(i+vec3(0,1,1)),f-vec3(0,1,1)),dot(h3(i+vec3(1,1,1)),f-vec3(1,1,1)),u.x),u.y),u.z)*.5+.5;}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n3(p);p*=2.03;a*=.5;}return s;}`;

/* Matériau « volume de bruit érodé » : feu, magie, lumière, ombre */
function noiseMat(o){
 return new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:o.smoke?THREE.NormalBlending:THREE.AdditiveBlending,side:o.side||THREE.FrontSide,fog:false,
  uniforms:{life:{value:0},time:{value:0},seed:{value:Math.random()*50},c0:{value:new THREE.Color(o.c0)},c1:{value:new THREE.Color(o.c1)},c2:{value:new THREE.Color(o.c2||o.c1)},
   inten:{value:o.inten??2.5},freq:{value:o.freq??1.6},spd:{value:o.spd??1.2},erode:{value:o.erode??1},rim:{value:o.rim??0},alpha:{value:o.alpha??1},scroll:{value:new THREE.Vector3(...(o.scroll||[0,-1,0]))}},
  vertexShader:`varying vec3 vP;varying vec3 vN;varying vec3 vV;varying vec2 vUv;void main(){vUv=uv;vP=position;vec4 w=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`uniform float life,time,seed,inten,freq,spd,erode,rim,alpha;uniform vec3 c0,c1,c2,scroll;varying vec3 vP;varying vec3 vN;varying vec3 vV;varying vec2 vUv;${NOISE}
  void main(){float fr=abs(dot(normalize(vN),vV));vec3 q=vP*freq+scroll*time*spd+seed;float n=fbm(q);float n2=fbm(q*2.3+7.);
   float th=mix(.36,1.08,pow(life,1.1))*erode;float m=n*.95+n2*.45+fr*.12-th;
   ${o.smoke?`float a=smoothstep(0.,.3,m)*alpha*(1.-life*.5)*smoothstep(.05,.6,fr)*.55;gl_FragColor=vec4(mix(c1,c0,smoothstep(.0,.5,m)),a*.85);`
   :`float a=smoothstep(0.,.12,m)*smoothstep(.0,.5,fr+.1);float core=smoothstep(.12,.55,m);vec3 col=mix(c2,c1,smoothstep(0.,.2,m));col=mix(col,c0,core);col*=inten*(1.+rim*pow(1.-fr,2.));gl_FragColor=vec4(col*a*alpha,1.);`}
   if(gl_FragColor.a<.002&&dot(gl_FragColor.rgb,vec3(1.))<.002)discard;}`});
}

/* Brûlure / marque au sol qui persiste : cœur sombre, braises qui s'éteignent */
function decalMat(o){
 return new THREE.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,fog:false,
  uniforms:{life:{value:0},time:{value:0},seed:{value:Math.random()*40},burn:{value:new THREE.Color(o.burn||0x140804)},glow:{value:new THREE.Color(o.glow||0xff6a1a)},inten:{value:o.inten??3}},
  vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform float life,time,seed,inten;uniform vec3 burn,glow;varying vec2 vUv;${NOISE}
  void main(){vec2 p=vUv*2.-1.;float r=length(p);float n=fbm(vec3(p*3.,seed));float n2=fbm(vec3(p*9.,seed+3.));
   float mask=smoothstep(1.,.35,r+(n-.5)*.7);float fade=1.-smoothstep(.55,1.,life);
   float cracks=smoothstep(.03,0.,abs(n2-.5))*smoothstep(.95,.2,r);float emb=smoothstep(.55,.75,n2)*mask;float hot=max(0.,1.-life*2.2);
   vec3 col=glow*inten*(cracks*1.5+emb*.6)*(hot*.9+.1*(.5+.5*sin(time*6.+n2*20.)));
   float a=mask*.82*fade;gl_FragColor=vec4(mix(burn,col,clamp(cracks+emb*hot,0.,1.))+col*.6,a);}`});
}

export class VFX{
 constructor(scene,cam,ground){this.scene=scene;this.cam=cam;this.ground=ground||(()=>0);this.items=[];this.time=0;this.shake=0;this.q=[];this.shields=new Map();
  // étincelles étirées (instances)
  const g=new THREE.PlaneGeometry(1,1);g.translate(0,.5,0);this.spkMat=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,vertexColors:false});
  this.spk=new THREE.InstancedMesh(g,this.spkMat,1600);this.spk.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(1600*3),3);this.spk.frustumCulled=false;this.spk.count=0;scene.add(this.spk);this.spL=[];
  this.rocks=[];this.rockGeo=new THREE.DodecahedronGeometry(1,0);
  this.lights=[];for(let i=0;i<6;i++){const l=new THREE.PointLight(0xffffff,0,18,2);scene.add(l);this.lights.push({l,t:1,life:1,i0:0})}
 }
 later(d,f){this.q.push({at:this.time+d,f})}
 add(obj,life,upd){this.scene.add(obj);this.items.push({obj,life,t:0,upd});return obj}
 /* lumière dynamique : flash qui éclaire le décor */
 flash(pos,color,inten=40,life=.5,dist=16){const fr=this.lights.filter(L=>!L.hold);const L=(fr.length?fr:this.lights).reduce((a,b)=>a.t/a.life>b.t/b.life?a:b);L.l.position.copy(pos);L.l.color.set(color);L.l.distance=dist;L.i0=inten;L.t=0;L.life=life}
 /* volume de bruit qui grossit puis s'érode */
 burst(pos,o){const geo=o.geo||new THREE.IcosahedronGeometry(1,4);const m=new THREE.Mesh(geo,noiseMat(o));m.position.copy(pos);m.scale.setScalar(o.r0??.3);if(o.rot)m.rotation.set(...o.rot);m.renderOrder=o.smoke?2:3;
  const r0=o.r0??.3,r1=o.r1??3,life=o.life??.9,rise=o.rise||0,sy=o.sy||1;
  return this.add(m,life,(u,dt)=>{const k=1-Math.pow(1-u,o.pow??2.6);const s=r0+(r1-r0)*k;m.scale.set(s,s*sy,s);m.material.uniforms.life.value=u;m.material.uniforms.time.value=this.time;m.position.y+=rise*dt})}
 /* colonne / rayon vertical (lumière divine, geyser) */
 column(pos,o){const h=o.h||10,geo=new THREE.CylinderGeometry(o.r||1,(o.r||1)*(o.taper??1),h,40,8,true);geo.translate(0,h/2,0);const m=new THREE.Mesh(geo,noiseMat({side:THREE.DoubleSide,scroll:[0,-2.2,0],freq:.9,...o}));m.position.copy(pos);
  return this.add(m,o.life||1.2,(u)=>{m.material.uniforms.life.value=Math.max(0,(u-.15)/.85);m.material.uniforms.time.value=this.time;const w=u<.12?u/.12:1;m.scale.set(w,1,w)})}
 /* anneau d'onde de choc au sol */
 shock(pos,o){const geo=new THREE.RingGeometry(.7,1,64,1);geo.rotateX(-Math.PI/2);const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,uniforms:{u:{value:0},c:{value:new THREE.Color(o.color)},inten:{value:o.inten??3}},
   vertexShader:`varying vec2 vUv;varying vec3 vP;void main(){vUv=uv;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform float u,inten;uniform vec3 c;varying vec3 vP;void main(){float r=length(vP.xz);float e=smoothstep(.7,.92,r)*smoothstep(1.,.93,r);gl_FragColor=vec4(c*inten*e*(1.-u)*(1.-u),1.);}`});
  const m=new THREE.Mesh(geo,mat);m.position.copy(pos);m.position.y+=.08;const r1=o.r1||7;return this.add(m,o.life||.55,(u)=>{const s=.4+(r1-.4)*(1-Math.pow(1-u,3));m.scale.setScalar(s);mat.uniforms.u.value=u})}
 /* marque au sol qui persiste et refroidit */
 scorch(pos,o){const s=o.size||5;const geo=new THREE.PlaneGeometry(s,s,1,1);geo.rotateX(-Math.PI/2);const m=new THREE.Mesh(geo,decalMat(o));m.position.set(pos.x,this.ground(pos.x,pos.z)+.05,pos.z);m.rotation.y=Math.random()*6;
  return this.add(m,o.life||5,(u)=>{m.material.uniforms.life.value=u;m.material.uniforms.time.value=this.time})}
 /* étincelles étirées selon la vitesse */
 sparks(pos,n,o){for(let i=0;i<n;i++){const th=Math.random()*6.283,ph=Math.acos(rnd(o.up?.1:-1,1)),sp=rnd(o.sp0??4,o.sp1??12);const d=V(Math.sin(ph)*Math.cos(th),Math.cos(ph),Math.sin(ph)*Math.sin(th));
  this.spL.push({p:pos.clone().add(d.clone().multiplyScalar(o.r||.2)),v:d.multiplyScalar(sp),t:0,life:rnd(o.l0??.35,o.l1??.8),w:o.w??.05,c:new THREE.Color(o.col).multiplyScalar(o.inten??3),g:o.g??14,drag:o.drag??1.5})}}
 /* débris de roche qui retombent et rebondissent */
 debris(pos,n,o){const mat=o.mat||new THREE.MeshStandardMaterial({color:o.col||0x6a5a48,roughness:.9,flatShading:true});for(let i=0;i<n;i++){const m=new THREE.Mesh(o.geo||this.rockGeo,mat);const s=rnd(o.s0??.12,o.s1??.35);m.scale.set(s,s*rnd(.6,1),s*rnd(.7,1.2));m.castShadow=true;m.position.copy(pos);this.scene.add(m);
  const a=Math.random()*6.283,h=rnd(3,o.up??9),sp=rnd(2,o.sp??7);this.rocks.push({m,off:o.geo?.02:s*.6,v:V(Math.cos(a)*sp,h,Math.sin(a)*sp),w:V(rnd(-9,9),rnd(-9,9),rnd(-9,9)),t:0,life:o.life||rnd(2.5,3.5)})}}
 update(dt){this.time+=dt;for(let i=this.q.length-1;i>=0;i--)if(this.q[i].at<=this.time){const f=this.q[i].f;this.q.splice(i,1);f()}
  for(let i=this.items.length-1;i>=0;i--){const it=this.items[i];it.t+=dt;const u=Math.min(1,it.t/it.life);it.upd&&it.upd(u,dt);if(u>=1){this.scene.remove(it.obj);it.obj.geometry&&it.obj.geometry.dispose();it.obj.material&&it.obj.material.dispose();this.items.splice(i,1)}}
  for(const L of this.lights){if(L.hold){const h=L.hold;if(this.time>=h.until){L.hold=null;L.l.intensity=0;L.t=L.life=1;continue}const p=h.getPos();if(p)L.l.position.copy(p);const a=(this.time-h.t0)/h.dur;L.l.intensity=h.inten*Math.min(1,a*8)*(1-a*a)*(.72+.28*Math.sin(this.time*31+Math.sin(this.time*13)*3));continue}L.t+=dt;const u=Math.min(1,L.t/L.life);L.l.intensity=L.i0*(1-u)*(1-u)}
  this._fireUpd&&this._fireUpd(dt);
  // étincelles
  const M=new THREE.Matrix4(),q=new THREE.Quaternion(),up=V(0,1,0),camP=this.cam.position;let k=0;
  for(let i=this.spL.length-1;i>=0;i--){const s=this.spL[i];s.t+=dt;if(s.t>=s.life){this.spL.splice(i,1);continue}s.v.y-=s.g*dt;s.v.multiplyScalar(Math.exp(-s.drag*dt));s.p.addScaledVector(s.v,dt);
   if(k>=1600)continue;const sp=s.v.length(),u=s.t/s.life;const len=Math.min(1.6,sp*.045+.05)*(1-u*.5);const dir=s.v.clone().normalize();q.setFromUnitVectors(up,dir);
   // tourner autour de l'axe pour faire face à la caméra
   const toC=camP.clone().sub(s.p).normalize();const side=new THREE.Vector3().crossVectors(dir,toC).normalize();const nrm=new THREE.Vector3().crossVectors(side,dir);const basis=new THREE.Matrix4().makeBasis(side,dir,nrm);
   M.copy(basis).scale(V(s.w*(1-u*.6),len,1)).setPosition(s.p);this.spk.setMatrixAt(k,M);this.spk.setColorAt(k,s.c.clone().multiplyScalar(1-u));k++}
  this.spk.count=k;this.spk.instanceMatrix.needsUpdate=true;if(this.spk.instanceColor)this.spk.instanceColor.needsUpdate=true;
  for(let i=this.rocks.length-1;i>=0;i--){const r=this.rocks[i];r.t+=dt;r.v.y-=20*dt;r.m.position.addScaledVector(r.v,dt);r.m.rotation.x+=r.w.x*dt;r.m.rotation.y+=r.w.y*dt;
   const gy=this.ground(r.m.position.x,r.m.position.z)+r.off;if(r.m.position.y<gy){r.m.position.y=gy;r.v.y*=-.35;r.v.x*=.6;r.v.z*=.6;r.w.multiplyScalar(.6)}
   if(r.t>r.life-.6)r.m.scale.multiplyScalar(1-dt*2.5);if(r.t>r.life){this.scene.remove(r.m);this.rocks.splice(i,1)}}
  for(const [k,it] of this.shields){it.t+=dt;const p=it.getPos();if(p)it.m.position.copy(p);const fi=Math.min(1,it.t/.6),fo=Math.min(1,(it.life-it.t)/.6);const a=Math.max(0,Math.min(fi,fo))*(.85+.15*Math.sin(it.t*5));it.m.material.uniforms.a.value=a;it.m.material.uniforms.time.value=this.time;it.m.scale.setScalar(.92+.08*fi);
   if(it.t>=it.life){this.scene.remove(it.m);it.m.geometry.dispose();it.m.material.dispose();this.shields.delete(k)}}
  this.shake=Math.max(0,this.shake-dt*2.5)}

 /* éclair d'ombre « haute fidélité » : ruban à 4 couches dans un seul shader (brume, halo, cœur chaud, filament blanc),
    croissance de la source vers la cible, scintillement, amincissement en fin de vie, arcs secondaires, lumière qui vacille */
 lightning(from,to,color,o={}){const c=new THREE.Color(color);const life=o.life||.42,grow=o.grow||.07;
  if(!this._lmat){this._lmat=1}
  const mkMat=(wMul,core)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false,
   uniforms:{u:{value:0},head:{value:0},time:{value:0},c:{value:c.clone()},hot:{value:c.clone().lerp(new THREE.Color(1,.85,1),.55)},core:{value:core}},
   vertexShader:`attribute float along;attribute float sd;varying float vA;varying float vS;void main(){vA=along;vS=sd;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform float u,head,time,core;uniform vec3 c,hot;varying float vA;varying float vS;
    float h1(float x){return fract(sin(x*91.3)*43758.5);}
    void main(){if(vA>head)discard;float x=abs(vS);float fl=.75+.25*h1(floor(time*40.)+vA*7.);
     float haze=exp(-x*x*3.)*.18,halo=exp(-x*x*14.)*.55,hotc=exp(-x*x*60.)*1.1,fil=exp(-x*x*260.)*1.8;
     float tipGlow=smoothstep(.12,0.,head-vA)*1.5;float fade=(1.-u)*(1.-u);
     vec3 col=c*(haze+halo)*1.6+hot*hotc*1.3+vec3(1.,.95,1.)*fil*core;col*=fl*(1.+tipGlow);gl_FragColor=vec4(col*fade,1.);}`});
  const grp=new THREE.Group();grp.renderOrder=6;const meshes=[];
  const path=(a,b,n,amp)=>{let pts=[a.clone(),b.clone()];for(let it=0;it<n;it++){const np=[pts[0]];for(let i=1;i<pts.length;i++){const p0=pts[i-1],p1=pts[i];const m=p0.clone().add(p1).multiplyScalar(.5);const L=p0.distanceTo(p1);m.add(V(rnd(-1,1),rnd(-.6,1),rnd(-1,1)).multiplyScalar(L*amp*(it<2?1:.8)));np.push(m,p1)}pts=np}return pts};
  const strip=(pts,w,taper)=>{const cp=this.cam.position,n=pts.length,P=[],A=[],S=[],I=[];for(let i=0;i<n;i++){const pr=pts[Math.max(0,i-1)],nx=pts[Math.min(n-1,i+1)];const d=nx.clone().sub(pr).normalize();const side=d.clone().cross(cp.clone().sub(pts[i])).normalize();
    const t=i/(n-1);const ww=w*(taper?(1-.55*t)*(.6+.4*Math.sin(Math.PI*Math.min(1,t*1.4+.2))):Math.sin(Math.PI*t)*.9+.1);P.push(...pts[i].clone().add(side.clone().multiplyScalar(ww)).toArray(),...pts[i].clone().sub(side.clone().multiplyScalar(ww)).toArray());A.push(t,t);S.push(1,-1);
    if(i){const k=(i-1)*2;I.push(k,k+1,k+2,k+1,k+3,k+2)}}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('along',new THREE.Float32BufferAttribute(A,1));g.setAttribute('sd',new THREE.Float32BufferAttribute(S,1));g.setIndex(I);g.computeBoundingSphere();return g};
  const mainM=new THREE.Mesh(new THREE.BufferGeometry(),mkMat(1,1)),brM=[];for(let k=0;k<(o.branches??3);k++){const m=new THREE.Mesh(new THREE.BufferGeometry(),mkMat(1,.6));brM.push(m);grp.add(m)}grp.add(mainM);
  const W=o.w||.17;
  const build=()=>{const main=path(from,to,6,.13);mainM.geometry.dispose();mainM.geometry=strip(main,W,true);
   brM.forEach(m=>{const i=4+Math.floor(Math.random()*(main.length-10));const a=main[i];const L=from.distanceTo(to)*rnd(.12,.3);const b=a.clone().add(V(rnd(-1,1),rnd(-.5,.7),rnd(-1,1)).normalize().multiplyScalar(L));m.geometry.dispose();m.geometry=strip(path(a,b,4,.2),W*.55,true);m.userData.a0=i/(main.length-1)})};
  build();let acc=0;
  // lumière violette qui vacille au milieu de l'éclair, flash et éclat à l'impact
  const mid=from.clone().lerp(to,.5);this.flash(mid,c,10,life,9);
  this.later(grow,()=>{this.flash(to.clone(),c.clone().lerp(new THREE.Color(1,.8,1),.3),16,.5,9);this.sparks(to,26,{col:c.clone().lerp(new THREE.Color(1,.8,1),.4),sp0:3,sp1:11,inten:2.4,l0:.18,l1:.5,w:.03,g:3});
   this.sparks(to,10,{col:0xffffff,sp0:6,sp1:14,inten:3,l0:.08,l1:.2,w:.02,g:0});
   this.burst(to.clone(),{c0:c.clone().lerp(new THREE.Color(1,1,1),.7),c1:c,c2:c.clone().multiplyScalar(.15),r0:.1,r1:.6,life:.28,inten:1,freq:3.6,rim:3});
   this.burst(to.clone(),{smoke:1,c0:0x2a0a3a,c1:0x07020c,r0:.2,r1:.9,life:.8,freq:2,spd:1,rise:.6,alpha:.7});
   for(let k=0;k<4;k++)this.later(k*.07,()=>this.arc(to,c,.55));
   for(let k=0;k<5;k++)this.later(.1+k*.12,()=>this.sparks(to.clone().add(V(rnd(-.3,.3),0,rnd(-.3,.3))),3,{col:c,sp0:.4,sp1:1.2,up:true,g:-1.5,drag:.4,inten:2,l0:.6,l1:1.1,w:.025}))});
  for(let k=0;k<3;k++)this.later(k*.08,()=>this.arc(from,c,.4));
  return this.add(grp,life,(u,dt)=>{acc+=dt;const age=u*life;const head=Math.min(1,age/grow);if(acc>.04&&head>=1){acc=0;build()}
   const thin=1-Math.max(0,(u-.45)/.55)*.7;mainM.scale.set(1,1,1);for(const m of [mainM,...brM]){const mu=m.material.uniforms;mu.u.value=u;mu.head.value=m===mainM?head:(head>=1?1:0);mu.time.value=this.time;mu.core.value=thin}})}
 /* petit arc électrique autour d'un point (crépitement) */
 arc(at,color,r=.5){const a=at.clone().add(V(rnd(-1,1),rnd(-.6,.8),rnd(-1,1)).normalize().multiplyScalar(r*rnd(.3,.6))),b=at.clone().add(V(rnd(-1,1),rnd(-.6,.8),rnd(-1,1)).normalize().multiplyScalar(r));
  this.lightningLite(a,b,color)}
 lightningLite(a,b,color){const c=new THREE.Color(color);const pts=[a.clone()];const n=8;for(let i=1;i<n;i++){const t=i/n;pts.push(a.clone().lerp(b,t).add(V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(.08)))}pts.push(b.clone());
  const g=new THREE.BufferGeometry().setFromPoints(pts);const m=new THREE.Line(g,new THREE.LineBasicMaterial({color:c.clone().lerp(new THREE.Color(1,.9,1),.5).multiplyScalar(2.2),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
  return this.add(m,rnd(.08,.16),(u)=>{m.material.opacity=1-u})}
 /* éclair en chaîne : source → cible 1 → cible 2 → … */
 chain(from,targets,color,step=.09){let prev=from;targets.forEach((t,i)=>{const a=prev.clone(),b=t.clone();this.later(i*step,()=>this.lightning(a,b,color,{branches:i?2:3,w:i?.13:.17}));prev=t})}
 /* bouclier de lumière autour d'un personnage soigné : sphère à reflets qui suit sa cible plusieurs secondes */
 /* halo de soin / bouclier : voile diffus et transparent, sans bord net, qui se dissout doucement */
 shield(key,getPos,color,life=3.2,r=1.15){const ex=this.shields.get(key);if(ex){ex.life=Math.max(ex.life,ex.t+life);return}
  const c=new THREE.Color(color);const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,uniforms:{time:{value:0},a:{value:0},c:{value:c}},
   vertexShader:`varying vec3 vN;varying vec3 vV;varying vec3 vP;void main(){vP=position;vec4 w=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`,
   fragmentShader:`uniform float time,a;uniform vec3 c;varying vec3 vN;varying vec3 vV;varying vec3 vP;${NOISE}
   void main(){float f=abs(dot(normalize(vN),vV));float soft=f*f*(1.-.3*f);float n=fbm(vP*1.1+vec3(0.,-time*.3,time*.12));
    gl_FragColor=vec4(c*soft*(.55+.45*smoothstep(.3,.75,n))*.24*a,1.);}`});
  const m=new THREE.Mesh(new THREE.SphereGeometry(r,32,24),mat);m.renderOrder=4;this.scene.add(m);const it={m,t:0,life,getPos};this.shields.set(key,it)}
 fadeShield(key){const it=this.shields.get(key);if(it&&it.life-it.t>.6)it.life=it.t+.6}
 /* ====== impact générique : la palette est tirée de la couleur du sort ====== */
 blast(pos,color,s=1){if(this.time-(this._lb||0)<.07)return;this._lb=this.time;const c=new THREE.Color(color),hsl={};c.getHSL(hsl);const p=pos.clone();
  const warm=hsl.h<.12||hsl.h>.94,earth=hsl.s<.25,dark=hsl.l<.3||(hsl.h>.7&&hsl.h<.85);
  const c0=c.clone().lerp(new THREE.Color(1,1,1),.7),c2=c.clone().multiplyScalar(.22);this.flash(p,c,9*s,.45,10*s);
  this.burst(p,{c0,c1:c,c2,r0:.25*s,r1:1.8*s,life:.6,inten:1.15,freq:2.2,spd:2.2,scroll:[0,-2,0],rim:dark?2:0,pow:2.4});
  this.sparks(p,Math.round(40*s),{col:c,sp0:3,sp1:11,up:true,inten:1.8,l0:.25,l1:.7,w:.05});
  if(warm||earth){for(let i=0;i<2;i++)this.burst(p.clone().add(V(rnd(-.5,.5)*s,rnd(.3,.8)*s,rnd(-.5,.5)*s)),{smoke:1,c0:earth?0x8a7a64:0x3a3430,c1:earth?0x3a3228:0x0e0c0c,r0:.4*s,r1:rnd(1.1,1.6)*s,life:rnd(1.2,1.7),freq:1.2,spd:.6,rise:.9,alpha:.75,pow:1.6})}
  if(s>=1)this.scorch(pos,{size:3.2*s,glow:c,burn:dark?0x0a0410:0x140c06,life:3.5,inten:1.5})}
 /* ====== sorts signatures ====== */
 // Feu : impact de météore / explosion de phénix
 fireBlast(pos,s=1){const p=pos.clone();p.y+=.6*s;
  this.flash(p,0xff7a2a,16*s,.7,14*s);this.shock(p,{color:0xff8a3a,r1:6*s,life:.45,inten:1.6});
  this.burst(p,{c0:0xfff2c0,c1:0xff7a1a,c2:0x8a1a04,r0:.4*s,r1:2.6*s,life:.8,inten:1.25,freq:2.1,spd:2.4,scroll:[0,-2.4,0],sy:.85});
  this.burst(p.clone().add(V(0,.3*s,0)),{c0:0xffe0a0,c1:0xff5a10,c2:0x5a1002,r0:.2*s,r1:1.5*s,life:.5,inten:1.6,freq:2.2,pow:2});
  this.later(.12,()=>{for(let i=0;i<5;i++)this.burst(p.clone().add(V(rnd(-1,1)*s,rnd(.5,1.2)*s,rnd(-1,1)*s)),{smoke:1,c0:0x3a3430,c1:0x0e0c0c,r0:.6*s,r1:rnd(1.6,2.4)*s,life:rnd(1.6,2.2),freq:1.1,spd:.6,scroll:[0,-.6,0],rise:rnd(.8,1.5),alpha:.85,pow:1.6})});
  this.sparks(p,140*s,{col:0xff9030,sp0:5,sp1:16,up:true,inten:2,l0:.4,l1:1,w:.06});this.sparks(p,40,{col:0xffd890,sp0:10,sp1:22,inten:2.6,l0:.15,l1:.35,w:.04,g:4});
  this.scorch(pos,{size:6*s,glow:0xff5a10,life:6,inten:2});this.debris(p,10*s,{col:0x3a2a20,up:7,sp:6});this.shake=Math.max(this.shake,.9*s)}
 // Lumière : colonne divine + bénédiction
 holyBeam(pos,s=1){const p=pos.clone();this.flash(p.clone().add(V(0,3,0)),0xfff0c0,14*s,1.2,14);
  this.column(p,{c0:0xffffff,c1:0xffe08a,c2:0xb07a10,r:.95*s,h:16,life:1.5,inten:.32,freq:.8,spd:2.5,scroll:[0,-3,0]});
  this.column(p,{c0:0xffffff,c1:0xfff6d0,c2:0xffd060,r:.32*s,h:16,life:1.3,inten:.55,freq:1.4,spd:4,scroll:[0,-5,0]});
  this.shock(p,{color:0xffe6a0,r1:6*s,life:.7,inten:1.5});this.scorch(pos,{size:5*s,burn:0x2a2410,glow:0xffd870,life:3.5,inten:2});
  const motes=()=>this.sparks(p.clone().add(V(rnd(-1,1),0,rnd(-1,1))),18,{col:0xfff0b0,sp0:2,sp1:6,up:true,g:-3,drag:.5,inten:2,l0:.8,l1:1.6,w:.05});for(let i=0;i<6;i++)this.later(i*.15,motes);
  this.burst(p.clone().add(V(0,1.2,0)),{c0:0xffffff,c1:0xffe8a0,c2:0xc08a20,r0:.3,r1:2*s,life:.6,inten:1.2,freq:1.8})}
 // Terre : fracas au sol avec onde, débris, poussière
 earthSlam(pos,s=1){const p=pos.clone();this.flash(p.clone().add(V(0,1,0)),0xc8ffb0,12*s,.5,12);this.shock(p,{color:0xb8ff90,r1:8*s,life:.5,inten:1.6});this.shock(p,{color:0xffe0a0,r1:5*s,life:.35,inten:1.1});
  this.scorch(pos,{size:7*s,burn:0x18120c,glow:0x9aff60,life:5,inten:2.5});this.debris(p,26*s,{col:0x5a4a38,up:10,sp:8,s1:.45});
  for(let i=0;i<8;i++){const a=i/8*6.283;this.burst(p.clone().add(V(Math.cos(a)*1.6*s,.4,Math.sin(a)*1.6*s)),{smoke:1,c0:0x9a8a70,c1:0x4a4034,r0:.5,r1:rnd(1.4,2.2)*s,life:rnd(1.2,1.8),freq:1.2,spd:.5,rise:.6,alpha:.7,pow:1.4})}
  this.burst(p.clone().add(V(0,.4,0)),{c0:0xeaffc0,c1:0x6adf3a,c2:0x1a5a10,r0:.3,r1:2.4*s,life:.45,inten:1.1,freq:2,sy:.45});
  this.sparks(p,80,{col:0xc8ff90,sp0:4,sp1:11,up:true,inten:1.8,w:.05});this.shake=Math.max(this.shake,1.2*s)}
 // Ombre : nova sombre, cœur noir à bord violet
 shadowNova(pos,s=1){const p=pos.clone();p.y+=1;this.flash(p,0xa050ff,14*s,.8,14);
  this.burst(p,{smoke:1,c0:0x2a0a3a,c1:0x050208,r0:.5,r1:3*s,life:1.1,freq:1.4,spd:1.2,scroll:[0,.5,0],alpha:.95,pow:2});
  this.burst(p,{c0:0xf0c0ff,c1:0xa040ff,c2:0x2a0050,r0:.6,r1:3.6*s,life:.8,inten:1.1,freq:2.4,rim:2.5,spd:1.8,pow:2.2});
  this.shock(p.clone().setY(pos.y),{color:0xb060ff,r1:7*s,life:.5,inten:1.1});this.scorch(pos,{size:6*s,burn:0x0a0410,glow:0xa040ff,life:4.5,inten:2});
  this.sparks(p,120,{col:0xc080ff,sp0:5,sp1:14,inten:2,g:2,drag:2.2,w:.05});this.shake=Math.max(this.shake,.8*s)}
}
installFire(VFX);
