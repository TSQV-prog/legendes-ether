// Légendes d'Éther — fines racines feuillues (Enchevêtrement, talent Racines, ronces des boss).
// Une seule géométrie par lancer : racines effilées + feuilles + fleurs, dont la pousse est animée dans le shader (1 seul appel de dessin).
import * as THREE from 'three';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const rnd=(a,b)=>a+Math.random()*(b-a);

/* accumulateur : aC = point d'ancrage (axe de la racine ou base de la feuille), aI = (instant de pousse, 0 racine / 1 feuille, hasard) */
class Acc{constructor(){this.p=[];this.n=[];this.c=[];this.a=[];this.i=[];this.ix=[]}
 v(p,n,c,a,t,k,r){this.p.push(p.x,p.y,p.z);this.n.push(n.x,n.y,n.z);this.c.push(c.r,c.g,c.b);this.a.push(a.x,a.y,a.z);this.i.push(t,k,r);return this.p.length/3-1}
 geo(){const g=new THREE.BufferGeometry(),f=(n,a,s)=>g.setAttribute(n,new THREE.Float32BufferAttribute(a,s));f('position',this.p,3);f('normal',this.n,3);f('color',this.c,3);f('aC',this.a,3);f('aI',this.i,3);g.setIndex(this.ix);return g}}

function tube(A,pts,r0,r1,t0,t1,col0,col1,seg){const cv=new THREE.CatmullRomCurve3(pts,false,'centripetal'),fr=cv.computeFrenetFrames(seg,false),S=5,b=A.p.length/3,c=new THREE.Color();
 for(let i=0;i<=seg;i++){const u=i/seg,p=cv.getPointAt(u),r=(r0+(r1-r0)*Math.pow(u,.8))*(1+.16*Math.sin(u*31+r0*900));c.copy(col0).lerp(col1,u);
  for(let j=0;j<S;j++){const a=j/S*6.283,n=fr.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(fr.binormals[i],Math.sin(a));A.v(p.clone().addScaledVector(n,r),n,c,p,t0+(t1-t0)*u,0,0)}}
 for(let i=0;i<seg;i++)for(let j=0;j<S;j++){const k=(j+1)%S,a=b+i*S+j,d=b+i*S+k,e=a+S,f=d+S;A.ix.push(a,e,d,d,e,f)}
 return cv}

/* feuille en amande, pliée sur sa nervure et légèrement recourbée */
const LW=[0,.62,.98,.86,.48,0];
function leaf(A,base,dir,up,len,col,t){const d=dir.clone().normalize(),s=V().crossVectors(d,up);if(s.lengthSq()<.01)s.set(1,0,0);s.normalize();const n=V().crossVectors(s,d).normalize(),r=Math.random(),w=len*.3,b=A.p.length/3;
 const mid=col.clone().lerp(new THREE.Color(0xd8f0a0),.35),edge=col.clone().multiplyScalar(.78);
 for(let i=0;i<6;i++){const u=i/5,q=base.clone().addScaledVector(d,len*u).addScaledVector(n,-len*.32*u*u);
  for(let k=-1;k<=1;k++){const x=k*w*LW[i];A.v(q.clone().addScaledVector(s,x).addScaledVector(n,Math.abs(x)*.45),n.clone().addScaledVector(s,-k*.5).normalize(),k?edge:mid,base,t,1,r)}}
 for(let i=0;i<5;i++)for(let k=0;k<2;k++){const a=b+i*3+k;A.ix.push(a,a+3,a+1,a+1,a+3,a+4)}}
function flower(A,base,n,sz,col,t){const x=Math.abs(n.y)<.9?V(0,1,0):V(1,0,0),s=V().crossVectors(n,x).normalize(),q=V().crossVectors(n,s);for(let i=0;i<5;i++){const a=i/5*6.283;leaf(A,base,s.clone().multiplyScalar(Math.cos(a)).addScaledVector(q,Math.sin(a)).addScaledVector(n,.45),n,sz,col,t)}}

const VS_HEAD=`attribute vec3 aC;attribute vec3 aI;uniform float uG,uT,uW;
 vec3 rootPos(vec3 p){float k=aI.y<.5?smoothstep(0.,.10,uG-aI.x):smoothstep(0.,.16,uG-aI.x);
  if(aI.y>.5){float b=k*(1.+.35*sin(k*3.1416));vec3 o=(p-aC)*b;float s=sin(uT*2.6+aI.z*20.)*.16;o.y+=length(o.xz)*s;
   vec3 c=aC;float f=clamp(uW*1.5-aI.z*.5,0.,1.);c.y=mix(c.y,min(c.y,.04),f*f);c.xz+=vec2(sin(aI.z*40.+uW*5.),cos(aI.z*57.+uW*4.))*f*.28;return c+o*(1.-smoothstep(.75,1.,f));}
  return aC+(p-aC)*k*(1.-uW*.35)-vec3(0.);}
`;
function patch(m,U){m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=VS_HEAD+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=rootPos(position);')};m.customProgramCacheKey=()=>'ether-roots';return m}

function build(A,U,shadow=true){const mat=patch(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.72,side:THREE.DoubleSide}),U);
 // léger supplément de lumière pour rester lisible à l'ombre
 const o=mat.onBeforeCompile;mat.onBeforeCompile=s=>{o(s);s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vColor.rgb*.22;')};
 const m=new THREE.Mesh(A.geo(),mat);m.frustumCulled=false;m.castShadow=shadow;m.receiveShadow=true;m.customDepthMaterial=patch(new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide}),U);return m}
const uni=()=>({uG:{value:0},uT:{value:0},uW:{value:0}});

export const PAL={nature:{b0:0x4a3320,b1:0x6f7a34,leaf:[0x4f9a2c,0x6cb83a,0x3b7d2a,0x8ccb4a],fl:0xfff4e0},
 lianes:{b0:0x34243a,b1:0x5a4a58,leaf:[0x3c7a34,0x57913a,0x6a3f86,0x8a54a8],fl:0xe2b0ff},
 foret:{b0:0x3f2b1b,b1:0x5d5a2c,leaf:[0x3f7f2a,0x5c9a34,0x8a8a2e,0x2f6a28],fl:0xffd9a0}};
const pick=a=>a[(Math.random()*a.length)|0];
const lcol=P=>new THREE.Color(pick(P.leaf)).offsetHSL(rnd(-.015,.015),0,rnd(-.03,.03));

/* racines qui rampent vers la cible puis s'enroulent autour d'elle */
export function bindRoots(getPos,ground,o){const P=o.pal||PAL.nature,R=o.r,Hh=o.h,A=new Acc(),U=uni(),p0=getPos().clone(),gy=(x,z)=>ground(p0.x+x,p0.z+z)-p0.y;
 const b0=new THREE.Color(P.b0),b1=new THREE.Color(P.b1),N=o.n||6,k=Math.max(.8,Math.min(2.2,Hh/1.7)),off=Math.random()*6.28;
 for(let i=0;i<N;i++){const a0=off+i/N*6.283+rnd(-.25,.25),sg=i%2?1:-1,L=R+rnd(.7,1.35)*k,pts=[];
  pts.push(V(Math.cos(a0)*L,gy(Math.cos(a0)*L,Math.sin(a0)*L)-.12,Math.sin(a0)*L));
  for(let j=1;j<=4;j++){const u=j/4,r=L+(R*.95-L)*u,a=a0+Math.sin(u*5+i)*.16*sg+u*u*.35*sg,x=Math.cos(a)*r,z=Math.sin(a)*r;pts.push(V(x,gy(x,z)+.035+.05*Math.sin(u*7+i),z))}
  const a1=a0+.35*sg,turns=rnd(.75,1.25),top=Hh*rnd(.42,.78),M=11;
  for(let j=1;j<=M;j++){const u=j/M,a=a1+sg*turns*6.283*u,r=R*(.95-.22*u)*(1+.07*Math.sin(u*13+i))+(j===M?.13*k:0);pts.push(V(Math.cos(a)*r,.05+top*Math.pow(u,1.12),Math.sin(a)*r))}
  const r0=rnd(.03,.042)*k,cv=tube(A,pts,r0,.006*k,0,.8,b0,b1,78);
  // feuilles réparties le long de la racine, plus denses vers le haut
  const nl=o.leaves||17;for(let j=0;j<nl;j++){const u=.12+.86*(j+rnd(0,.8))/nl,q=cv.getPointAt(Math.min(1,u)),tg=cv.getTangentAt(Math.min(1,u)),out=V(q.x,0,q.z).normalize(),sd=V().crossVectors(tg,out).multiplyScalar(j%2?1:-1);
   const d=out.multiplyScalar(rnd(.5,.9)).addScaledVector(sd,rnd(.5,1)).addScaledVector(tg,.45).add(V(0,rnd(.1,.45),0));leaf(A,q,d,V(0,1,0),rnd(.13,.23)*k,lcol(P),u*.8+.03)}
  // radicelles au sol
  for(let j=0;j<3;j++){const u=rnd(.03,.26),q=cv.getPointAt(u),a=a0+rnd(.5,1.1)*(j%2?1:-1),l=rnd(.25,.6)*k,q2=V(q.x+Math.cos(a)*l*.5,0,q.z+Math.sin(a)*l*.5),q3=V(q.x+Math.cos(a+.4)*l,0,q.z+Math.sin(a+.4)*l);q2.y=gy(q2.x,q2.z)+.05;q3.y=gy(q3.x,q3.z)-.02;const c2=tube(A,[q,q2,q3],r0*.5,.004*k,u*.8,u*.8+.18,b0,b1,9);
   leaf(A,c2.getPointAt(.6),V(Math.cos(a+1),.6,Math.sin(a+1)),V(0,1,0),rnd(.1,.16)*k,lcol(P),u*.8+.14)}
  if(i%2===0){const q=cv.getPointAt(rnd(.72,.9));flower(A,q,V(q.x,.25,q.z).normalize(),.075*k,new THREE.Color(P.fl),.84)}}
 return {mesh:build(A,U),U}}

/* ronces : tiges fines qui jaillissent en arceaux et replongent dans le sol (zone) */
export function bramble(pos,ground,radius,n,pal){const P=pal||PAL.foret,A=new Acc(),U=uni(),gy=(x,z)=>ground(pos.x+x,pos.z+z)-pos.y,b0=new THREE.Color(P.b0),b1=new THREE.Color(P.b1);
 for(let i=0;i<n;i++){const a=i*2.4+rnd(-.3,.3),r=radius*Math.sqrt((i+.5)/n),x=Math.cos(a)*r,z=Math.sin(a)*r,h=rnd(.5,1.25)*(1.15-.45*r/radius),l=rnd(.7,1.5),d=a+rnd(1,2.2),dx=Math.cos(d),dz=Math.sin(d),wx=-dz*rnd(-.3,.3),wz=dx*rnd(-.3,.3),t0=.25*r/radius,pts=[];
  for(let j=0;j<=6;j++){const u=j/6,px=x+dx*l*u+wx*Math.sin(u*6.28),pz=z+dz*l*u+wz*Math.sin(u*6.28);pts.push(V(px,gy(px,pz)-.12+h*Math.sin(Math.PI*Math.min(1,u*.98))*(1+.12*Math.sin(u*9+i)),pz))}
  const r0=rnd(.03,.045),cv=tube(A,pts,r0,.01,t0,t0+.5,b0,b1,34);
  for(let j=0;j<11;j++){const u=.08+.86*(j+rnd(0,.7))/11,q=cv.getPointAt(u),tg=cv.getTangentAt(u),sd=V(-tg.z,0,tg.x).normalize().multiplyScalar(j%2?1:-1);leaf(A,q,sd.multiplyScalar(rnd(.6,1)).addScaledVector(tg,.5).add(V(0,rnd(.2,.7),0)),V(0,1,0),rnd(.15,.27),lcol(P),t0+u*.5+.03)}
  if(i%4===0){const q=cv.getPointAt(.5);flower(A,q,V(0,1,0),.08,new THREE.Color(P.fl),t0+.36)}}
 const mesh=build(A,U);mesh.position.copy(pos);return {mesh,U}}

/* branche les nouveaux effets sur FX ; relancer sur une cible déjà prise prolonge l'effet au lieu de l'empiler */
export function installRoots(fx,P){const act=new Map();
 const drive=(R,life,tick)=>{const it={end:life,t:0};const G=.55,W=.6;
  fx.add(R.mesh,1e6,(o,u,dt)=>{it.t+=dt;const t=it.t;R.U.uT.value=t;const left=it.end-t,w=left<W?Math.min(1,1-left/W):0;const g=1-Math.pow(1-Math.min(1,t/G),2);
   R.U.uW.value=w;R.U.uG.value=1.02*g*(w>.35?1-(w-.35)/.65:1);tick&&tick(it);if(left<=0){const e=fx.items.find(i=>i.obj===o);if(e){e.t=e.life;o.material.dispose();o.customDepthMaterial.dispose()}it.dead=true}});return it};
 fx.roots=(t,o)=>{const a=act.get(t);if(a&&!a.dead&&a.end-a.t>.6){a.end=Math.max(a.end,a.t+o.life+.35);return false}
  const R=bindRoots(()=>t.pos,fx.ground,o);R.mesh.position.copy(t.pos);
  const it=drive(R,o.life+.35,it=>{R.mesh.position.set(t.pos.x,t.sinking?R.mesh.position.y:t.pos.y,t.pos.z);if(!t.alive&&it.end-it.t>.6)it.end=it.t+.6;if(it.dead)act.delete(t)});act.set(t,it);
  if(P)P.burst(V(t.pos.x,t.pos.y+.15,t.pos.z),12,{cols:[new THREE.Color(0x9fdc6a),new THREE.Color(0xe8f7b0)],sp0:.4,sp1:1.4,up:true,g:.6,l0:.6,l1:1.2,s0:.05,s1:.11,spread:o.r});return true};
 fx.brambles=(pos,radius,n,life,pal)=>{const p=V(pos.x,fx.ground(pos.x,pos.z),pos.z);drive(bramble(p,fx.ground,radius,n,pal),life+.35)}}
