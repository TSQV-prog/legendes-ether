// Effets visuels de l'Expédition 3D : particules, anneaux, piliers, runes, projectiles.
import * as THREE from 'three';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const rnd=(a,b)=>a+Math.random()*(b-a);

/* ---------- textures générées ---------- */
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
export const TEX={};
export function makeTextures(){
 TEX.soft=canvasTex(64,64,(g,w)=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.25,'rgba(255,255,255,.8)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,w,w)});
 TEX.spark=canvasTex(64,64,(g)=>{g.translate(32,32);const r=g.createRadialGradient(0,0,0,0,0,30);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.12,'rgba(255,255,255,.9)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;for(let i=0;i<4;i++){g.rotate(Math.PI/4);g.beginPath();g.ellipse(0,0,30,3.2,0,0,7);g.fill()}g.beginPath();g.arc(0,0,9,0,7);g.fill()});
 TEX.petal=canvasTex(64,64,(g)=>{g.translate(32,32);g.rotate(.5);const r=g.createLinearGradient(0,-26,0,26);r.addColorStop(0,'#fff');r.addColorStop(1,'rgba(255,255,255,.4)');g.fillStyle=r;g.beginPath();g.ellipse(0,0,13,26,0,0,7);g.fill()});
 TEX.ring=canvasTex(256,256,(g,w)=>{const r=g.createRadialGradient(128,128,70,128,128,128);r.addColorStop(0,'rgba(255,255,255,0)');r.addColorStop(.72,'rgba(255,255,255,.15)');r.addColorStop(.86,'rgba(255,255,255,1)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,w,w)});
 TEX.glowDisc=canvasTex(128,128,(g,w)=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,255,255,.9)');r.addColorStop(.5,'rgba(255,255,255,.35)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,w,w)});
 TEX.runes=canvasTex(512,512,(g,w)=>{g.translate(256,256);g.strokeStyle='#fff';g.fillStyle='#fff';g.shadowColor='#fff';g.shadowBlur=8;
  for(const [r,lw] of [[240,6],[214,3],[150,4],[118,2]]){g.lineWidth=lw;g.beginPath();g.arc(0,0,r,0,7);g.stroke()}
  g.font='bold 26px serif';const gl='ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';for(let i=0;i<24;i++){g.save();g.rotate(i/24*Math.PI*2);g.fillText(gl[i],-9,-221);g.restore()}
  g.lineWidth=3;for(let k=0;k<2;k++){g.beginPath();for(let i=0;i<=3;i++){const a=i/3*Math.PI*2+k*Math.PI/3-Math.PI/2;g.lineTo(Math.cos(a)*150,Math.sin(a)*150)}g.stroke()}
  for(let i=0;i<6;i++){g.save();g.rotate(i/6*Math.PI*2);g.beginPath();g.arc(0,-185,14,0,7);g.stroke();g.restore()}});
 TEX.flower=canvasTex(512,512,(g,w)=>{g.translate(256,256);g.shadowColor='#fff';g.shadowBlur=14;
  for(let L=0;L<3;L++){const n=[12,8,6][L],R=[230,165,95][L];g.lineWidth=4-L;g.strokeStyle='#fff';g.fillStyle=`rgba(255,255,255,${.12+L*.1})`;
   for(let i=0;i<n;i++){g.save();g.rotate(i/n*Math.PI*2+L*.3);g.beginPath();g.moveTo(0,0);g.bezierCurveTo(R*.35,-R*.35,R*.25,-R*.95,0,-R);g.bezierCurveTo(-R*.25,-R*.95,-R*.35,-R*.35,0,0);g.fill();g.stroke();g.restore()}}
  g.beginPath();g.arc(0,0,40,0,7);g.fillStyle='#fff';g.fill()});
 TEX.fire=canvasTex(128,256,(g,w,h)=>{const r=g.createLinearGradient(0,h,0,0);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.3,'rgba(255,220,120,.9)');r.addColorStop(.7,'rgba(255,110,30,.5)');r.addColorStop(1,'rgba(255,40,0,0)');g.fillStyle=r;g.beginPath();g.moveTo(w/2,0);g.bezierCurveTo(w,h*.45,w*.95,h,w/2,h);g.bezierCurveTo(w*.05,h,0,h*.45,w/2,0);g.fill()});
 TEX.wing=canvasTex(256,128,(g,w,h)=>{const r=g.createLinearGradient(0,0,w,0);r.addColorStop(0,'rgba(255,240,180,1)');r.addColorStop(.4,'rgba(255,150,40,.9)');r.addColorStop(1,'rgba(255,40,0,0)');g.fillStyle=r;g.beginPath();g.moveTo(0,h*.55);for(let i=0;i<=6;i++){const x=i/6*w;g.lineTo(x,h*.15+Math.sin(i*1.7)*h*.1+i*4)}g.lineTo(w,h*.5);for(let i=6;i>=0;i--){const x=i/6*w;g.lineTo(x*.95,h*.62+i*7+Math.sin(i)*6)}g.closePath();g.fill()});
 TEX.beam=canvasTex(64,256,(g,w,h)=>{const r=g.createLinearGradient(0,0,w,0);r.addColorStop(0,'rgba(255,255,255,0)');r.addColorStop(.5,'rgba(255,255,255,1)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,w,h);const v=g.createLinearGradient(0,0,0,h);v.addColorStop(0,'rgba(0,0,0,1)');v.addColorStop(.25,'rgba(0,0,0,0)');g.globalCompositeOperation='destination-out';g.fillStyle=v;g.fillRect(0,0,w,h)});
 TEX.slash=canvasTex(512,64,(g,w,h)=>{const r=g.createLinearGradient(0,0,w,0);r.addColorStop(0,'rgba(255,255,255,0)');r.addColorStop(.75,'rgba(255,255,255,.85)');r.addColorStop(1,'rgba(255,255,255,1)');g.fillStyle=r;g.beginPath();g.moveTo(0,h*.5);g.quadraticCurveTo(w*.6,0,w,h*.2);g.lineTo(w,h*.8);g.quadraticCurveTo(w*.6,h,0,h*.5);g.fill()});
 for(const k in TEX){TEX[k].colorSpace=THREE.SRGBColorSpace}
}

/* ---------- système de particules unique (additif) ---------- */
export class Particles{
 constructor(scene,max=4000,tex){this.max=max;this.n=0;
  const g=new THREE.BufferGeometry();this.pos=new Float32Array(max*3);this.col=new Float32Array(max*3);this.sz=new Float32Array(max);this.al=new Float32Array(max);
  g.setAttribute('position',new THREE.BufferAttribute(this.pos,3));g.setAttribute('color',new THREE.BufferAttribute(this.col,3));g.setAttribute('size',new THREE.BufferAttribute(this.sz,1));g.setAttribute('alpha',new THREE.BufferAttribute(this.al,1));
  this.mat=new THREE.ShaderMaterial({uniforms:{map:{value:tex},scale:{value:600}},vertexShader:`attribute float size;attribute float alpha;varying vec3 vC;varying float vA;uniform float scale;
   void main(){vC=color;vA=alpha;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=size*scale/-mv.z;gl_Position=projectionMatrix*mv;}`,
   fragmentShader:`uniform sampler2D map;varying vec3 vC;varying float vA;void main(){vec4 t=texture2D(map,gl_PointCoord);gl_FragColor=vec4(vC*t.rgb*2.2,t.a*vA);}`,
   transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexColors:true});
  this.pts=new THREE.Points(g,this.mat);this.pts.frustumCulled=false;this.pts.renderOrder=5;scene.add(this.pts);this.list=[]}
 emit(p){if(this.list.length>=this.max)this.list.shift();this.list.push(Object.assign({x:0,y:0,z:0,vx:0,vy:0,vz:0,g:0,drag:0,life:1,t:0,s0:.3,s1:0,r:1,gc:1,b:1,a0:1,swirl:0},p))}
 burst(pos,n,o){for(let i=0;i<n;i++){const th=Math.random()*Math.PI*2,ph=Math.acos(rnd(-1,1)),sp=rnd(o.sp0||1,o.sp1||3);
  const d=o.up?V(Math.cos(th)*Math.sin(ph)*.6,Math.abs(Math.cos(ph))+.2,Math.sin(th)*Math.sin(ph)*.6):V(Math.cos(th)*Math.sin(ph),Math.cos(ph),Math.sin(th)*Math.sin(ph));
  const c=o.cols?o.cols[i%o.cols.length]:o.col;this.emit({x:pos.x+rnd(-1,1)*(o.spread||0),y:pos.y+rnd(-1,1)*(o.spreadY||o.spread||0),z:pos.z+rnd(-1,1)*(o.spread||0),vx:d.x*sp,vy:d.y*sp,vz:d.z*sp,g:o.g||0,drag:o.drag||1.5,life:rnd(o.l0||.5,o.l1||1),s0:rnd(o.s0||.2,o.s1||.5),s1:o.sEnd||0,r:c.r,gc:c.g,b:c.b})}}
 update(dt){const L=this.list;let k=0;for(let i=0;i<L.length;i++){const p=L[i];p.t+=dt;if(p.t>=p.life)continue;
   const dr=Math.exp(-p.drag*dt);p.vx*=dr;p.vy=p.vy*dr-p.g*dt;p.vz*=dr;if(p.swirl){const a=p.swirl*dt,c=Math.cos(a),s=Math.sin(a),dx=p.x-p.cx,dz=p.z-p.cz;p.x=p.cx+dx*c-dz*s;p.z=p.cz+dx*s+dz*c}
   p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;L[k++]=p}
  L.length=k;const n=Math.min(k,this.max);for(let i=0;i<n;i++){const p=L[i],u=p.t/p.life;this.pos[i*3]=p.x;this.pos[i*3+1]=p.y;this.pos[i*3+2]=p.z;this.col[i*3]=p.r;this.col[i*3+1]=p.gc;this.col[i*3+2]=p.b;this.sz[i]=p.s0+(p.s1-p.s0)*u;this.al[i]=p.a0*(u<.15?u/.15:1-(u-.15)/.85)}
  const g=this.pts.geometry;g.setDrawRange(0,n);for(const a of ['position','color','size','alpha'])g.attributes[a].needsUpdate=true}
}

/* ---------- effets à durée de vie ---------- */
export class FX{
 constructor(scene,parts,ground){this.scene=scene;this.P=parts;this.items=[];this.ground=ground||(()=>0);this.shake=0;this.flash=0}
 add(obj,life,upd,onEnd){this.scene.add(obj);this.items.push({obj,life,t:0,upd,onEnd});return obj}
 update(dt){for(let i=this.items.length-1;i>=0;i--){const it=this.items[i];it.t+=dt;const u=Math.min(1,it.t/it.life);if(it.upd)it.upd(it.obj,u,dt,it.t);if(it.t>=it.life){this.scene.remove(it.obj);it.obj.traverse(o=>{if(o.geometry)o.geometry.dispose()});if(it.onEnd)it.onEnd();this.items.splice(i,1)}}
  this.shake=Math.max(0,this.shake-dt*2.2);this.flash=Math.max(0,this.flash-dt*2.5)}
 mat(tex,color,opacity=1,side=THREE.DoubleSide){return new THREE.MeshBasicMaterial({map:tex,color,transparent:true,opacity,depthWrite:false,blending:THREE.AdditiveBlending,side})}
 // anneau qui s'étend au sol
 ring(pos,color,r0,r1,life=.6,y=.06){const m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),this.mat(TEX.ring,color));m.rotation.x=-Math.PI/2;m.position.set(pos.x,this.ground(pos.x,pos.z)+y,pos.z);
  return this.add(m,life,(o,u)=>{const s=r0+(r1-r0)*(1-(1-u)*(1-u));o.scale.set(s,s,1);o.material.opacity=1-u})}
 // cercle de runes / fleur
 decal(pos,color,size,life,tex=TEX.runes,spin=.6,fadeIn=.15){const m=new THREE.Mesh(new THREE.PlaneGeometry(size,size),this.mat(tex,color,0));m.rotation.x=-Math.PI/2;m.position.set(pos.x,this.ground(pos.x,pos.z)+.07,pos.z);
  return this.add(m,life,(o,u,dt)=>{o.rotation.z+=spin*dt;o.material.opacity=u<fadeIn?u/fadeIn:u>.75?(1-u)/.25:1})}
 // pilier de lumière
 pillar(pos,color,h=6,r=.6,life=1){const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,24,1,true),this.mat(TEX.beam,color,0));m.position.set(pos.x,this.ground(pos.x,pos.z)+h/2,pos.z);
  return this.add(m,life,(o,u,dt)=>{o.rotation.y+=dt*2;o.material.opacity=u<.15?u/.15:(1-u)/.85;o.scale.set(1+u*.3,1,1+u*.3)})}
 // flash lumineux sphérique
 glow(pos,color,size,life=.4){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:TEX.glowDisc,color,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));s.position.copy(pos);s.scale.setScalar(size*.3);
  return this.add(s,life,(o,u)=>{o.scale.setScalar(size*(.3+u*.9));o.material.opacity=1-u})}
 // arc d'épée (croissant)
 slash(pos,yaw,color,radius=2,life=.32,tilt=0,arc=Math.PI*1.2){const g=new THREE.RingGeometry(radius*.55,radius,48,1,0,arc);
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:{c:{value:new THREE.Color(color)},u:{value:0},arc:{value:arc}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
   vertexShader:`varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform vec3 c;uniform float u,arc;varying vec2 vP;void main(){float a=atan(vP.y,vP.x);if(a<0.)a+=6.2832;float t=a/arc;float head=u*1.3;float k=smoothstep(head-.55,head,t)*(1.-smoothstep(head,head+.05,t));float r=length(vP);gl_FragColor=vec4(c*2.,k*(1.-u*.6));}`}));
  const grp=new THREE.Group();grp.add(m);m.rotation.x=-Math.PI/2+tilt;grp.position.copy(pos);grp.rotation.y=yaw;
  return this.add(grp,life,(o,u)=>{m.material.uniforms.u.value=u})}
 // projectile (orbe / flèche) avec traînée
 bolt(from,to,color,speed,onHit,kind='orb',size=.25){const o=new THREE.Group();
  if(kind==='arrow'){const s=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,.7,5),new THREE.MeshStandardMaterial({color:0x6b3f1f}));s.rotation.x=Math.PI/2;o.add(s);const t=new THREE.Mesh(new THREE.ConeGeometry(.03,.09,6),new THREE.MeshStandardMaterial({color:0xddeeff,metalness:.8,roughness:.3}));t.rotation.x=Math.PI/2;t.position.z=.38;o.add(t)}
  const core=new THREE.Sprite(new THREE.SpriteMaterial({map:TEX.glowDisc,color,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));core.scale.setScalar(size*(kind==='arrow'?2:4));o.add(core);
  o.position.copy(from);const d=to.clone().sub(from);const L=d.length();const life=Math.max(.08,L/speed);o.lookAt(to);
  return this.add(o,life,(ob,u)=>{const p=from.clone().lerp(to,u);if(kind!=='arrow')p.y+=Math.sin(u*Math.PI)*.4;ob.position.copy(p);this.P.emit({x:p.x,y:p.y,z:p.z,vx:rnd(-.3,.3),vy:rnd(-.1,.4),vz:rnd(-.3,.3),life:.35,s0:size*1.2,s1:0,r:color.r,gc:color.g,b:color.b})},onHit)}
 // épée spectrale géante qui tombe du ciel
 giantSword(pos,color,life=1.1,onImpact){const g=new THREE.Group();const sm=new THREE.ShaderMaterial({uniforms:{c:{value:new THREE.Color(color)},o:{value:1}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
   vertexShader:`varying vec3 vN;varying vec3 vV;void main(){vec4 w=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-w.xyz);gl_Position=projectionMatrix*w;}`,
   fragmentShader:`uniform vec3 c;uniform float o;varying vec3 vN;varying vec3 vV;void main(){float f=pow(1.-abs(dot(vN,vV)),1.6);gl_FragColor=vec4(c*(1.4+f*2.),(.35+f*.9)*o);}`});
  const blade=new THREE.Mesh(new THREE.BoxGeometry(.9,7,.18),sm);blade.position.y=3.5;g.add(blade);const tip=new THREE.Mesh(new THREE.ConeGeometry(.64,1.6,4),sm);tip.scale.z=.25;tip.rotation.y=Math.PI/4;tip.position.y=-.8;tip.rotation.x=Math.PI;g.add(tip);
  const guard=new THREE.Mesh(new THREE.BoxGeometry(3,.35,.35),sm);guard.position.y=7.1;g.add(guard);const grip=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,1.6,8),sm);grip.position.y=8;g.add(grip);
  g.position.set(pos.x,this.ground(pos.x,pos.z)+16,pos.z);let hit=false;const gy=this.ground(pos.x,pos.z);
  return this.add(g,life,(o,u)=>{const k=Math.min(1,u/.55);o.position.y=gy+16-(16-.2)*k*k;if(k>=1&&!hit){hit=true;onImpact&&onImpact()}sm.uniforms.o.value=u>.7?(1-u)/.3:1;o.rotation.y+=.02})}
 // épines/racines qui jaillissent du sol
 thorns(pos,color,radius,count=14,life=1.2){const g=new THREE.Group();const m=new THREE.MeshStandardMaterial({color:0x3b2a14,emissive:color,emissiveIntensity:.6,roughness:.8});
  for(let i=0;i<count;i++){const a=Math.random()*Math.PI*2,r=Math.sqrt(Math.random())*radius;const c=new THREE.Mesh(new THREE.ConeGeometry(rnd(.12,.25),rnd(1,2.2),5),m);c.position.set(Math.cos(a)*r,0,Math.sin(a)*r);c.rotation.set(rnd(-.4,.4),0,rnd(-.4,.4));c.userData.h=c.geometry.parameters.height;g.add(c)}
  g.position.set(pos.x,this.ground(pos.x,pos.z),pos.z);
  return this.add(g,life,(o,u)=>{const k=u<.2?u/.2:u>.7?1-(u-.7)/.3:1;o.children.forEach(c=>{c.position.y=c.userData.h*(k-1)/2*1.1;c.scale.y=Math.max(.01,k)})})}
 // bulle de protection
 bubble(target,color,life){const m=new THREE.Mesh(new THREE.SphereGeometry(1,28,18),new THREE.ShaderMaterial({uniforms:{c:{value:new THREE.Color(color)},o:{value:0},t:{value:0}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
   vertexShader:`varying vec3 vN;varying vec3 vV;varying vec3 vP;void main(){vP=position;vec4 w=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-w.xyz);gl_Position=projectionMatrix*w;}`,
   fragmentShader:`uniform vec3 c;uniform float o,t;varying vec3 vN;varying vec3 vV;varying vec3 vP;void main(){float f=pow(1.-abs(dot(vN,vV)),2.2);float hex=.5+.5*sin(vP.y*18.+t*3.)*sin(atan(vP.z,vP.x)*9.);gl_FragColor=vec4(c*(1.2+f*2.5),(f*.85+hex*.06)*o);}`}));
  m.scale.set(.85,1.15,.85);return this.add(m,life,(o,u,dt,t)=>{const p=target.pos;o.position.set(p.x,p.y+.95*target.scale,p.z);o.scale.set(.9*target.scale,1.15*target.scale,.9*target.scale);o.material.uniforms.t.value=t;o.material.uniforms.o.value=u<.1?u/.1:u>.85?(1-u)/.15:1})}
 // phénix de feu
 phoenix(from,dir,color,dist,life,onTick){const g=new THREE.Group();const wm=new THREE.MeshBasicMaterial({map:TEX.wing,color,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
  const wL=new THREE.Mesh(new THREE.PlaneGeometry(3.2,1.6),wm);wL.geometry.translate(1.6,0,0);const wR=wL.clone();wR.scale.x=-1;g.add(wL,wR);
  const body=new THREE.Sprite(new THREE.SpriteMaterial({map:TEX.glowDisc,color:0xfff0b0,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));body.scale.set(1.6,1.6,1);g.add(body);
  const tail=new THREE.Mesh(new THREE.PlaneGeometry(.9,3),new THREE.MeshBasicMaterial({map:TEX.fire,color,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));tail.rotation.x=Math.PI/2;tail.position.z=-1.6;g.add(tail);
  const end=from.clone().addScaledVector(dir,dist);g.position.copy(from);g.lookAt(end);
  return this.add(g,life,(o,u,dt,t)=>{const p=from.clone().lerp(end,u);p.y+=1.4+Math.sin(u*Math.PI)*1.2;o.position.copy(p);const f=Math.sin(t*16)*.6;wL.rotation.z=f;wR.rotation.z=-f;
   for(let i=0;i<6;i++)this.P.emit({x:p.x+rnd(-.6,.6),y:p.y+rnd(-.3,.3),z:p.z+rnd(-.6,.6),vx:rnd(-.5,.5),vy:rnd(.2,1.2),vz:rnd(-.5,.5),life:rnd(.4,.8),s0:rnd(.4,.8),s1:0,r:1,gc:rnd(.4,.8),b:.15});onTick&&onTick(p)})}
}
