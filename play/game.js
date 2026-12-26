import * as THREE from 'three';
import * as W from './world.js';
import * as X from './real.js';
import * as N from './nomz.js';
import * as F3 from './front.js';
import * as L3 from './lot.js';
import {Post} from './post.js';
const $=i=>document.getElementById(i),{heightAt,roads,nodes,rnd}=W;
const touch=matchMedia('(hover:none),(pointer:coarse)').matches,qp=new URLSearchParams(location.search);
// If the last visit died while loading or riding (phones close pages that use too much memory), come back in a lighter mode.
const ls={g(k){try{return localStorage.getItem(k)}catch{return null}},s(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch{}}};if(touch&&ls.g('cbsrun'))ls.s('cbslite',String(Math.min(2,(+ls.g('cbslite')||0)+1)));const LT=touch?+(qp.get('lite')??ls.g('cbslite')??0)||0:0;if(touch){ls.s('cbsrun','1');addEventListener('pagehide',()=>ls.s('cbsrun',null));document.addEventListener('visibilitychange',()=>ls.s('cbsrun',document.hidden?null:'1'))}
const Q=touch?[{pr:1.5,rad:2,res:640,near:60,far:4200,r1:56,r2:400,cars:200,carR:120,sh:1536,grass:3600,sb:36,msaa:2,ao:0,rays:0,sharp:.3,tsm:0},{pr:1.2,rad:1,res:640,near:40,far:2600,r1:46,r2:300,cars:140,carR:100,sh:1024,grass:1800,sb:28,msaa:0,ao:0,rays:0,sharp:.25,tsm:0},{pr:1,rad:1,res:448,near:24,far:1500,r1:36,r2:220,cars:80,carR:80,sh:1024,grass:0,sb:24,msaa:0,ao:0,rays:0,sharp:.2,tsm:0}][Math.min(2,LT)]:{pr:1.75,rad:2,res:1024,near:210,far:14000,r1:105,r2:640,cars:460,carR:200,sh:4096,grass:15000,sb:64,msaa:4,ao:12,rays:1,sharp:.45};
$('keys').textContent=touch?'Left pad steers. Go and Brake are on the right. Load up at the Nomz truck, then follow the yellow marker. Tap the round map to jump anywhere.':'W or ↑ to go, S or ↓ to brake and reverse, A/D or ←/→ to steer. C changes view, T time of day, H horn, M map, E accept a job, R back to the road.';
// ---------- renderer, light, sky
const R=new THREE.WebGLRenderer({canvas:$('c'),antialias:false,powerPreference:'high-performance'});
let pr=Math.min(devicePixelRatio||1,Q.pr);R.setPixelRatio(pr);R.toneMapping=THREE.ACESFilmicToneMapping;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
W.setGL(R,touch);R.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();if(touch)ls.s('cbslite',String(Math.min(2,LT+1)));location.reload()});
const scene=new THREE.Scene,cam=new THREE.PerspectiveCamera(62,1,.12,9000);scene.fog=new THREE.FogExp2(0xc4d3de,.00052);
const sun=new THREE.DirectionalLight(0xffffff,3),hemi=new THREE.HemisphereLight(0xbfd8f2,0x77705a,1);scene.add(sun,sun.target,hemi);
sun.castShadow=true;sun.shadow.mapSize.set(Q.sh,Q.sh);const SB=Q.sb;Object.assign(sun.shadow.camera,{left:-SB,right:SB,top:SB,bottom:-SB,near:1,far:620});sun.shadow.bias=-.0003;sun.shadow.normalBias=.045;sun.shadow.radius=1.6;const post=new Post(R,Q);
const skyU={top:{value:new THREE.Color},hor:{value:new THREE.Color},sd:{value:new THREE.Vector3},sc:{value:new THREE.Color},cl:{value:1},t:{value:0},nt:{value:0}};
const sky=new THREE.Mesh(new THREE.SphereGeometry(8000,40,24),new THREE.ShaderMaterial({uniforms:skyU,side:THREE.BackSide,depthWrite:false,fog:false,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',
fragmentShader:`varying vec3 d;uniform vec3 top,hor,sd,sc;uniform float cl,t,nt;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,top,pow(y,.48));float s=max(dot(v,sd),0.);c+=sc*(smoothstep(.99965,.99985,s)*38.+pow(s,420.)*3.+pow(s,48.)*.34+pow(s,7.)*.16);
if(v.y>.015){vec2 p=v.xz/(v.y+.09)*1.25+t*.004;float f=smoothstep(.5,.82,fb(p)+.12*fb(p*3.1));float g=fb(p+sd.xz*.16);vec3 k=mix(vec3(1.),vec3(.62,.67,.74),smoothstep(.35,.75,g))*mix(vec3(.9),sc,.25)*(.35+cl);c=mix(c,k*mix(vec3(1.),hor*1.5,.25),f*.8*smoothstep(.015,.16,v.y)*cl);}
if(nt>0.){vec2 g=floor(v.xz/(v.y+.2)*170.);c+=nt*step(.9975,h(g))*vec3(.7)*smoothstep(.05,.3,v.y);}
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));sky.frustumCulled=false;scene.add(sky);
const pm=new THREE.PMREMGenerator(R),TOD=[
 {n:'Morning',d:[.5,.36,.79],sun:0xffe0b8,si:5.6,top:0x2163ad,hor:0xbdd3e4,fog:0xc0ced9,hi:1.3,exp:1.0,cl:.45,em:.05,sc:0xffe6c2,ray:0xffe2b4},
 {n:'Afternoon',d:[-.72,.34,.62],sun:0xffd3a0,si:5.2,top:0x1f5ea8,hor:0xb4cde0,fog:0xb9c8d4,hi:1.35,exp:1.02,cl:.42,em:.12,sc:0xffdcae,ray:0xffd9a0},
 {n:'Sunset',d:[-.8,.105,.5],sun:0xffaa66,si:4.4,top:0x35608f,hor:0xeeb880,fog:0xc4b0a2,hi:1.15,exp:1.25,cl:.55,em:.6,sc:0xffa04e,ray:0xff9d4f},
 {n:'Night',d:[.3,.7,-.45],sun:0x9fb7e8,si:.5,top:0x060b1a,hor:0x24304a,fog:0x141b29,hi:.55,exp:1.35,cl:.12,em:1.5,sc:0x8fa6d8,ray:0x000000},
];
let tod=0,envRT;const rayC=new THREE.Color;const sd=new THREE.Vector3;
function setTime(i){tod=i;const t=TOD[i];sd.set(...t.d).normalize();sun.color.set(t.sun);sun.intensity=t.si;skyU.top.value.set(t.top);skyU.hor.value.set(t.hor);skyU.sd.value.copy(sd);skyU.sc.value.set(t.sc).multiplyScalar(i===3?.12:1);skyU.cl.value=t.cl;skyU.nt.value=i===3?1:0;rayC.set(t.ray);scene.fog.color.set(t.fog);hemi.intensity=t.hi;hemi.color.set(t.top).lerp(new THREE.Color(0xfff6ea),.8);R.toneMappingExposure=t.exp;
  const s=new THREE.Scene,m=new THREE.Mesh(new THREE.SphereGeometry(50,24,16),sky.material),g=new THREE.Mesh(new THREE.CircleGeometry(49,24),new THREE.MeshBasicMaterial({color:new THREE.Color(0x4a4843).multiplyScalar(i===3?.05:.62)}));g.rotation.x=-Math.PI/2;g.position.y=-1.5;s.add(m,g);const tm=R.toneMapping;R.toneMapping=THREE.NoToneMapping;const e=pm.fromScene(s,.02,.1,100);R.toneMapping=tm;scene.environment=e.texture;envRT?.dispose();envRT=e;
  for(const m of W.night)m.emissiveIntensity=t.em*(m.nightI||.8)+(m.nightI?.03:0);head.intensity=[0,0,26,85][i];beam.emissiveIntensity=[2,3,7,12][i];$('bTime').textContent=t.n}
// ---------- scooter + rider (faces +z)
const S=new THREE.Group,lean=new THREE.Group,steer=new THREE.Group;S.add(lean);
const M=(c,r=.5,m=0,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m,...o}),paint=new THREE.MeshPhysicalMaterial({color:0x7d0f1c,roughness:.28,metalness:.1,clearcoat:1,clearcoatRoughness:.05}),blk=M(0x141517,.65),rub=M(0x101011,.92),chr=M(0xd5d8da,.18,.95),jac=M(0x2b3644,.85),jean=M(0x3a4c66,.95),skin=M(0xb98a68,.7),shoe=M(0xe8e6e0,.7),helm=new THREE.MeshPhysicalMaterial({color:0xf1efe8,roughness:.25,clearcoat:1}),beam=M(0xfff6dd,.2,0,{emissive:0xfff0cc,emissiveIntensity:1.4}),tail=M(0x5a0808,.3,0,{emissive:0xff1a10,emissiveIntensity:.7}),pack=M(0xa8431f,.8);
const add=(g,m,x,y,z,rx=0,ry=0,rz=0,p=lean,s)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);if(s)o.scale.set(...s);o.castShadow=true;o.receiveShadow=true;p.add(o);return o};
const limb=(a,b,r,m,p=lean,r2=r)=>{const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),L=A.distanceTo(B),o=new THREE.Mesh(new THREE.CapsuleGeometry(r,L,6,12),m);o.position.copy(A).add(B).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),B.sub(A).normalize());o.castShadow=true;p.add(o);return o};
const lathe=(pts,seg=24)=>new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(...p)),seg);
function shape(pts,d,bv=.04){const s=new THREE.Shape;s.moveTo(...pts[0]);for(let i=1;i<pts.length;i++){const p=pts[i];p.length===2?s.lineTo(...p):s.quadraticCurveTo(...p)}const g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:bv,bevelThickness:bv,bevelSegments:4,curveSegments:12});g.translate(0,0,-d/2);g.rotateY(-Math.PI/2);return g}
let buildBody;// ---------- stand-up electric scooter (own design: graphite frame, Nomz red). Bars turn on a raked axis; the display shows live speed.
const wheels=[];const RK=.193,WR=.125;let dash=null;
function wheel(p,y,z){const g=new THREE.Group;g.position.set(0,y,z);p.add(g);const [c,x]=(()=>{const c=document.createElement('canvas');c.width=512;c.height=64;return[c,c.getContext('2d')]})();x.fillStyle='#fff';x.fillRect(0,0,512,64);x.strokeStyle='#000';x.lineWidth=4;for(let i=-1;i<33;i++){x.beginPath();x.moveTo(i*16,6);x.lineTo(i*16+13,27);x.moveTo(i*16+8,58);x.lineTo(i*16+21,37);x.stroke()}x.fillStyle='#000';x.fillRect(0,30,512,4);const bt=new THREE.CanvasTexture(c);bt.wrapS=THREE.RepeatWrapping;bt.repeat.set(2,1);
  const tyre=new THREE.MeshStandardMaterial({color:0x131314,roughness:.9,bumpMap:bt,bumpScale:1.2}),T=[];for(let i=0;i<=14;i++){const a=-2.25+i/14*4.5;T.push([.098+Math.cos(a)*.027,Math.sin(a)*.0255])}
  add(lathe(T,48),tyre,0,0,0,0,0,Math.PI/2,g);const gr=M(0x24262a,.38,.6);add(lathe([[.074,-.017],[.083,-.022],[.0865,-.0215],[.0835,-.012],[.0835,.012],[.0865,.0215],[.083,.022],[.074,.017],[.074,-.017]],40),gr,0,0,0,0,0,Math.PI/2,g);
  add(lathe([[0,-.03],[.024,-.029],[.034,-.018],[.036,0],[.034,.018],[.024,.029],[0,.03]],28),gr,0,0,0,0,0,Math.PI/2,g);
  for(let i=0;i<5;i++)for(const s of[-1,1]){const a=i*1.2566,b=a+s*.23,m=(a+b)/2;add(new THREE.BoxGeometry(.017,.05,.0105),gr,0,Math.sin(m)*.056,Math.cos(m)*.056,Math.PI/2-m+s*.2,0,0,g)}
  wheels.push(g);return g}
(function build(){
  const sc=(k,o,p)=>{const m=X.sculpt(k,{roughness:.36,metalness:.35,envMapIntensity:1.1,...o});m.castShadow=m.receiveShadow=true;p.add(m);return m},red=paint,reflA=M(0xff7a00,.25,0,{emissive:0xff6a00,emissiveIntensity:.22}),gra=M(0x1d1f22,.34,.65),bolt=M(0x9a9fa4,.3,.9);
  buildBody=()=>{sc('sframe',{},lean);sc('sfork',{},steer);F3.fuse(lean,{deep:false,bake:false,keep:o=>o.isLight});F3.fuse(steer,{deep:false})};
  // deck: rounded plate, ribbed grip mat, red pinstripe, battery hatch screws
  const pl=(w,l,r,h,b)=>{const s=new THREE.Shape,a=w/2,e=l/2;s.moveTo(-a+r,-e);s.lineTo(a-r,-e);s.quadraticCurveTo(a,-e,a,-e+r);s.lineTo(a,e-r);s.quadraticCurveTo(a,e,a-r,e);s.lineTo(-a+r,e);s.quadraticCurveTo(-a,e,-a,e-r);s.lineTo(-a,-e+r);s.quadraticCurveTo(-a,-e,-a+r,-e);const g=new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:4,curveSegments:10});g.rotateX(Math.PI/2);return g};
  add(pl(.145,.70,.035,.036,.012),gra,0,.15,-.135);add(pl(.158,.69,.035,.004,.002),red,0,.131,-.135);
  const c=document.createElement('canvas');c.width=256;c.height=1024;const x=c.getContext('2d');x.fillStyle='#8a8a8a';x.fillRect(0,0,256,1024);for(let i=0;i<64;i++){x.fillStyle='#d9d9d9';for(let k=0;k<8;k++)x.fillRect(k*32+(i%2?16:0)-8,i*16+3,24,8)}x.fillStyle='#8a8a8a';x.fillRect(70,300,116,424);x.save();x.translate(128,512);x.rotate(Math.PI/2);x.fillStyle='#fff';x.font='900 92px Overpass,Arial';x.textAlign='center';x.textBaseline='middle';x.fillText('NOMZ',0,8);x.restore();const bt=new THREE.CanvasTexture(c);
  const mat=pl(.128,.655,.03,.003,.0015);{const p=mat.attributes.position,u=mat.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)/.14+.5,p.getZ(i)/.68+.5)}add(mat,new THREE.MeshStandardMaterial({color:0x17181a,roughness:.93,bumpMap:bt,bumpScale:2.2}),0,.1635,-.135);
  // folded kickstand, rear light, brake disc, axle nuts
  limb([.085,.105,.05],[.09,.098,-.13],.0065,gra);limb([.09,.098,-.13],[.103,.092,-.14],.007,rub);add(new THREE.CylinderGeometry(.013,.013,.03,14),bolt,.078,.107,.055,0,0,Math.PI/2);
  wheel(lean,WR,-.66);add(new THREE.CylinderGeometry(.056,.056,.003,30),bolt,.047,WR,-.66,0,0,Math.PI/2);add(new THREE.BoxGeometry(.016,.034,.03),blk,.049,WR+.03,-.613,-.6);for(const s of[-1,1])add(new THREE.CylinderGeometry(.0105,.0105,.012,6),bolt,s*.078,WR,-.662,0,0,Math.PI/2);
  add(new THREE.CapsuleGeometry(.014,.034,5,12),tail,0,.222,-.779,0,0,Math.PI/2,lean,[1,1,.7]);add(new THREE.BoxGeometry(.05,.028,.012),blk,0,.222,-.772,.35);limb([-.013,.27,-.63],[-.013,.303,-.622],.0045,red);limb([.013,.27,-.63],[.013,.303,-.622],.0045,red);limb([-.013,.303,-.622],[.013,.303,-.622],.0045,red);
  // steering: rake > steer (turns about its own y)
  const rake=new THREE.Group;rake.position.set(0,0,.4886);rake.rotation.x=-RK;lean.add(rake);rake.add(steer);wheel(steer,.1205,.0352);for(const s of[-1,1]){add(new THREE.CylinderGeometry(.0115,.0115,.012,6),bolt,s*.079,.1205,.0352,0,0,Math.PI/2,steer);add(new THREE.BoxGeometry(.006,.046,.021),reflA,s*.0775,.178,.026,-.05,0,0,steer)}
  const cy=(r,a,b,m,r2=r)=>add(new THREE.CylinderGeometry(r2,r,b-a,28),m,0,(a+b)/2,0,0,0,0,steer);
  cy(.0375,.392,.412,bolt);cy(.031,.412,.47,gra,.0265);cy(.0245,.47,1.13,gra);cy(.0252,.62,.935,red);for(const y of[.617,.938])cy(.0258,y-.003,y+.003,bolt);
  // folding lever with red catch
  add(new THREE.BoxGeometry(.018,.085,.014),gra,0,.445,-.038,.12,0,0,steer);add(new THREE.BoxGeometry(.02,.022,.016),red,0,.492,-.036,.12,0,0,steer);
  const v=document.createElement('canvas');v.width=512;v.height=80;const q=v.getContext('2d');q.fillStyle='#7d0f1c';q.fillRect(0,0,512,80);q.fillStyle='#f7ecd9';q.font='900 58px Overpass,Arial';q.textAlign='center';q.textBaseline='middle';q.fillText('NOMZ KITCHEN',256,44,470);const vm=new THREE.MeshStandardMaterial({map:W.tex(v),roughness:.35});
  for(const s of[-1,1]){const g=new THREE.CylinderGeometry(.0256,.0256,.3,16,1,true,-.72,1.44),u=g.attributes.uv,o=u.array.slice();for(let i=0;i<u.count;i++)u.setXY(i,1-o[i*2+1],o[i*2]);const m=add(g,vm,0,.778,0,0,s*Math.PI/2,0,steer);m.castShadow=false}
  // bars, grips, lever, throttle, bell
  const H=1.161;limb([-.33,H,0],[.33,H,0],.0125,gra,steer);add(new THREE.CapsuleGeometry(.029,.07,6,16),gra,0,H-.008,0,0,0,Math.PI/2,steer,[1,1,1.12]);
  for(const s of[-1,1]){const G=[];for(let i=0;i<=26;i++)G.push([.0178+(i%2?.0012:0)+(i===26||i===0?.003:0),i/26*.125]);const g=lathe(G,18);add(g,rub,s*.222,H,0,0,0,-s*Math.PI/2,steer);add(new THREE.SphereGeometry(.0195,14,8),rub,s*.347,H,0,0,0,0,steer,[.4,1,1]);add(new THREE.CylinderGeometry(.0185,.0185,.022,18),blk,s*.198,H,0,0,0,Math.PI/2,steer)}
  limb([.196,H-.006,.022],[.225,H-.012,.052],.0055,bolt,steer);limb([.225,H-.012,.052],[.318,H-.016,.05],.0055,bolt,steer);add(new THREE.BoxGeometry(.03,.012,.03),blk,-.185,H-.012,-.026,.3,0,0,steer);add(new THREE.SphereGeometry(.021,16,10,0,Math.PI*2,0,Math.PI/2),bolt,.145,H+.012,0,0,0,0,steer);
  // display pod with live speed, headlight under it
  add(new THREE.CapsuleGeometry(.03,.075,6,16),blk,0,H+.022,-.004,Math.PI/2-.16,0,0,steer,[1.05,1,.62]);
  const d=document.createElement('canvas');d.width=128;d.height=160;const e=d.getContext('2d'),dt=Object.assign(W.tex(d),{keep:1}),dm=new THREE.MeshStandardMaterial({color:0x050607,roughness:.12,emissive:0xffffff,emissiveMap:dt,emissiveIntensity:.9});let last=-1;
  dash=n=>{if(n===last)return;last=n;e.fillStyle='#04070a';e.fillRect(0,0,128,160);e.fillStyle='#eaf6ff';e.textAlign='center';e.font='800 74px Overpass,Arial';e.fillText(n,64,84);e.font='700 20px Overpass,Arial';e.fillText('mph',64,110);for(let i=0;i<5;i++){e.fillStyle=i<4?'#4fd07a':'#26352c';e.fillRect(24+i*17,128,13,14)}dt.needsUpdate=true};dash(0);
  const sm=add(new THREE.PlaneGeometry(.046,.066),dm,0,H+.0425,-.008,-Math.PI/2+.16,0,0,steer);sm.rotation.set(-Math.PI/2-.16,0,0);sm.rotateZ(Math.PI);sm.castShadow=false;
  add(new THREE.BoxGeometry(.052,.062,.034),blk,0,H-.075,.034,0,0,0,steer);add(new THREE.BoxGeometry(.058,.068,.012),bolt,0,H-.075,.046,0,0,0,steer);add(new THREE.BoxGeometry(.042,.05,.008),beam,0,H-.075,.0515,0,0,0,steer);
  // red brake cable and black wiring
  const tube=(P,r,m,p)=>add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(a=>new THREE.Vector3(...a))),28,r,7),m,0,0,0,0,0,0,p),wire=M(0xb3141d,.45);tube([[.19,H-.004,.02],[.12,H-.02,.055],[.055,H-.08,.06],[.03,H-.19,.034],[.022,H-.225,.012]],.0028,wire,steer);tube([[-.19,H-.012,.0],[-.1,H-.025,.04],[-.04,H-.09,.045],[-.02,H-.2,.024],[-.016,H-.225,.01]],.0026,blk,steer);
  tube([[.012,.52,.361],[.036,.44,.372],[.052,.32,.372],[.054,.22,.315],[.058,.165,.255],[.066,.142,.2]],.0028,wire,lean);
  // rider
  const rd=new THREE.Group;rd.name='rider';rd.position.y=.12;lean.add(rd);
  const hd=new THREE.Group;hd.name='head';hd.position.set(0,1.6,-.31);rd.add(hd);
})();
const head=new THREE.SpotLight(0xfff1d6,0,75,.62,1,1.25);head.position.set(0,1.07,.36);head.target.position.set(0,-.6,14);lean.add(head,head.target);scene.add(S);
function dress(){const rd=S.getObjectByName('rider');for(const [k,o] of[['kleg',{roughness:.95}],['kshoe',{roughness:.7}]]){const m=X.sculpt(k,o);m.castShadow=m.receiveShadow=true;rd.add(m)}}
// ---------- state
const KIT={x:1377.0,z:821.6,a:-0.3801},START={x:1381.6,z:832.1,a:-2.7218};let run=null,crowd,smoke,kam,lot,dlv=0;
const P={x:0,z:0,y:0,a:0,v:0,st:0,ln:0,pitch:0,vy:0};let started=false,camMode=0,money=0;const seen=new Set,dSeen=new Set,lSeen=new Set;
const LM=[['Udvar-Hazy Center','Air and Space Museum hangar',3860,1235,60],['Pleasant Valley Golf Club','4715 Pleasant Valley Rd',600,3440,70],['Chantilly Auto Park','Auto Park Circle',2270,2010,110],['Lafayette Center','Office park loop off Stonecroft and Pleasant Valley',1230,1560,130],['Avion Park pond','Office park off Stonecroft Blvd',3215,1590,75],['Meadows of Chantilly','Home community on Airline Pkwy',3130,2580,90],['Chantilly Crossing','Shopping center off Lee Rd',3660,2850,120],['Stonecroft and Willard','Stonecroft Blvd at Willard Rd',2060,3340,60],['Cub Run bridge','Route 50 over Cub Run',1832,1405,45],['Dulles gate','North end of Stonecroft Blvd',2795,250,70],['East Gate','Townhouse streets off Pleasant Valley Rd',800,1240,90]];
const K={};let tx=0,gas=0,brk=0,job=null,wp=null;
const store={get(){try{return JSON.parse(localStorage.getItem('cbs')||'null')}catch{return null}},set(){try{localStorage.setItem('cbs',JSON.stringify(state()))}catch{}}};
const state=()=>({x:P.x,z:P.z,a:P.a,money,seen:[...seen],d:[...dSeen],l:[...lSeen],tod});
function toast(a,b=''){const t=$('toast');t.children[0].textContent=a;t.children[1].textContent=b;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),3200)}
const place=(x,z,a)=>{P.x=x;P.z=z;P.a=a??P.a;P.v=P.st=P.ln=P.pitch=0;P.y=heightAt(x,z);if(trees){trees.update(x,z,true);grass.update(x,z,true);parked.update(x,z,true)}for(let i=0;i<30&&ground.update(x,z);i++);camP=null;for(const c of traffic)if(Math.hypot(c.o.x-x,c.o.z-z)<25)respawn(c)};
// ---------- traffic
const traffic=[],tr0=[];let batch;
function respawn(c,first){const list=roads.filter(r=>r.cls!=='R'&&r.len>150);for(let k=0;k<24;k++){const r=list[(Math.random()*list.length)|0],s=Math.random()*r.len;W.along(r,s,0,c.o);const d=Math.hypot(c.o.x-P.x,c.o.z-P.z);if(d<(first?30:150)||d>430)continue;const dir=r.cls==='H'?1:Math.random()<.5?1:-1,n=r.cls==='H'?3:r.lanes/2||1,l=(Math.random()*n)|0,lw=r.w/(r.cls==='H'?3:2*n);
    c.r=r;c.s=s;c.dir=dir;c.off=r.cls==='H'?(l-1)*3.7:dir*(lw*(l+.5));if(traffic.some(q=>q!==c&&q.r===r&&Math.abs(q.s-s)<16&&Math.abs(q.off-c.off)<2))continue;c.max=(r.cls==='H'?21:r.lanes===4?17:14)*(.85+Math.random()*.25);c.v=c.max*.8;c.on=true;return}c.on=false}
const eul=new THREE.Euler,qa=new THREE.Quaternion,ma=new THREE.Matrix4,pa=new THREE.Vector3,one=new THREE.Vector3(1,1,1);
function traff(dt,t){batch.begin();for(const c of traffic){if(!c.on||Math.hypot(c.o.x-P.x,c.o.z-P.z)>460||c.s<2||c.s>c.r.len-2){respawn(c);if(!c.on)continue}
    let gap=80,lead=c.max;for(const q of traffic)if(q!==c&&q.on&&q.r===c.r&&q.dir===c.dir&&Math.abs(q.off-c.off)<1.6){const g=(q.s-c.s)*c.dir-5.4;if(g>-3&&g<gap){gap=g;lead=q.v}}
    for(const n of c.r.stops){const g=(n.s-c.s)*c.dir-n.d;if(g>-1.5&&g<gap){const st=W.sigState(n.g,t)[c.r.cls==='H'?'H':'X'];if(st===0||st===1&&g>c.v*1.3){gap=g;lead=0}}}
    const dx=P.x-c.o.x,dz=P.z-c.o.z,f=(dx*c.o.dx+dz*c.o.dz)*c.dir,l=Math.abs(-dx*c.o.dz+dz*c.o.dx);if(f>0&&f<40&&l<1.7&&f-3.8<gap){gap=f-3.8;lead=Math.max(0,P.v*Math.cos(P.a-Math.atan2(c.o.dx*c.dir,c.o.dz*c.dir)));if(gap<4&&c.v<1&&Math.random()<dt*.25)horn(.5,c.o.x,c.o.z)}
    const want=1.8+c.v*1.25+c.v*Math.max(0,c.v-lead)/5.2,acc=2.1*(1-Math.pow(c.v/c.max,4)-Math.pow(want/Math.max(gap,.4),2));c.v=Math.max(0,c.v+Math.max(-8,acc)*dt);c.s+=c.v*c.dir*dt;W.along(c.r,c.s,c.off,c.o);
    const ax=c.o.dx*c.dir,az=c.o.dz*c.dir,hf=heightAt(c.o.x+ax*1.4,c.o.z+az*1.4),hb=heightAt(c.o.x-ax*1.4,c.o.z-az*1.4);let ya=Math.atan2(ax,az);if(c.ya==null||Math.abs(ya-c.ya)>1.5&&Math.abs(ya-c.ya)<4.7)c.ya=ya;let da=ya-c.ya;da=Math.atan2(Math.sin(da),Math.cos(da));c.ya+=da*Math.min(1,dt*5);qa.setFromEuler(eul.set(-Math.atan2(hf-hb,2.8),c.ya,0,'YXZ'));batch.add(c.k,ma.compose(pa.set(c.o.x,(hf+hb)/2+.02,c.o.z),qa,one),c.c)}batch.end()}
// ---------- airliner on approach to Dulles
const jet=new THREE.Group;(()=>{const w=M(0xf3f4f5,.35,.2),g=M(0x9aa1a8,.4,.5),b=M(0x1d3f74,.4),f=new THREE.Mesh(lathe([[0,-19],[.7,-18],[1.5,-14],[1.95,-8],[1.95,13],[1.6,16.5],[.9,18.6],[0,19.2]],20),w);f.rotation.x=Math.PI/2;jet.add(f);
  const wing=(pts,t,m)=>{const s=new THREE.Shape;pts.forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p));const e=new THREE.ExtrudeGeometry(s,{depth:t,bevelEnabled:false});e.rotateX(Math.PI/2);return new THREE.Mesh(e,m)};for(const s of[-1,1]){const a=wing([[s*1.5,5],[s*17,-4.5],[s*17,-6.2],[s*1.5,-2]],.35,g);a.position.y=-.6;a.rotation.z=s*.07;const h=wing([[s*.6,-14],[s*6.5,-17.5],[s*6.5,-18.6],[s*.6,-17.4]],.2,g);h.position.y=.7;const e=new THREE.Mesh(new THREE.CylinderGeometry(1,.8,3.6,16),w);e.rotation.x=Math.PI/2;e.position.set(s*5.7,-1.7,3.4);jet.add(a,h,e)}
  const s=new THREE.Shape;[[-13.2,1.3],[-17.6,7.6],[-19.2,7.6],[-18,1.2]].forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p));const v=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:.25,bevelEnabled:false}),b);v.rotation.y=-Math.PI/2;jet.add(v);jet.traverse(o=>{if(o.material)o.material.side=THREE.DoubleSide});scene.add(jet)})();let jt=18;
// ---------- pins
const ring=new THREE.Mesh(new THREE.TorusGeometry(2.2,.09,8,48),new THREE.MeshBasicMaterial({color:0xffcf33}));ring.rotation.x=Math.PI/2;const pin=new THREE.Mesh(new THREE.CylinderGeometry(.5,.5,60,16,1,true),new THREE.MeshBasicMaterial({color:0xffcf33,transparent:true,opacity:.26,side:THREE.DoubleSide,depthWrite:false,fog:false}));scene.add(ring,pin);
// ---------- sound
let A=null,mute=false;function audio(){if(A)return;const c=new(window.AudioContext||webkitAudioContext),m=c.createGain();m.gain.value=.5;m.connect(c.destination);const o=c.createOscillator(),o2=c.createOscillator(),f=c.createBiquadFilter(),g=c.createGain();o.type='triangle';o2.type='sine';f.type='lowpass';f.frequency.value=420;g.gain.value=0;const g2=c.createGain();g2.gain.value=.35;o.connect(f);o2.connect(g2).connect(f);f.connect(g).connect(m);o.start();o2.start();
  const b=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){l=.97*l+.03*(Math.random()*2-1);d[i]=l*5}const mkN=fr=>{const n=c.createBufferSource(),q=c.createBiquadFilter(),k=c.createGain();n.buffer=b;n.loop=true;q.type='bandpass';q.frequency.value=fr;q.Q.value=.5;k.gain.value=0;n.connect(q).connect(k).connect(m);n.start();return k};A={c,m,o,o2,f,g,wind:mkN(650),jet:mkN(260),road:mkN(140)}}
function horn(v=1,x=P.x,z=P.z){if(!A||mute)return;const t=A.c.currentTime,g=A.c.createGain(),d=Math.hypot(x-P.x,z-P.z);g.gain.setValueAtTime(.16*v/(1+d*.05),t);g.gain.setTargetAtTime(0,t+.28,.03);g.connect(A.m);for(const f of[415,520]){const o=A.c.createOscillator();o.type='square';o.frequency.value=f*(v<1?.8:1.25);const l=A.c.createBiquadFilter();l.frequency.value=1700;o.connect(l).connect(g);o.start(t);o.stop(t+.5)}}
function blip(f){if(!A||mute)return;const t=A.c.currentTime;[1,1.26,1.5].forEach((k,i)=>{const o=A.c.createOscillator(),g=A.c.createGain();o.frequency.value=f*k;g.gain.setValueAtTime(0,t+i*.07);g.gain.linearRampToValueAtTime(.12,t+i*.07+.01);g.gain.exponentialRampToValueAtTime(.001,t+i*.07+.4);o.connect(g).connect(A.m);o.start(t+i*.07);o.stop(t+i*.07+.45)})}
// ---------- physics
function hit(x,z,wall){const r=.42;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const l=W.solids.get((((z/12)|0)+j)*1000+((x/12)|0)+i);if(!l)continue;for(const [ax,az,bx,bz] of l){const dx=bx-ax,dz=bz-az;let t=((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz);t=Math.max(0,Math.min(1,t));const ex=x-ax-dx*t,ez=z-az-dz*t,d=Math.hypot(ex,ez);if(d<r)return{nx:ex/(d||1),nz:ez/(d||1),d:r-d}}}
  if(wall)return null;
  const near=l=>{for(const c of l){const dx=x-c.x,dz=z-c.z;if(dx*dx+dz*dz>12)continue;const s=Math.sin(c.a),k=Math.cos(c.a),u=dx*k-dz*s,v=dx*s+dz*k,hw=.93+r*.75,hl=c.L+r*.75;if(Math.abs(u)<hw&&Math.abs(v)<hl){const pu=hw-Math.abs(u),pv=hl-Math.abs(v);if(pu<pv){const q=Math.sign(u)||1;return{nx:k*q,nz:-s*q,d:pu}}const q=Math.sign(v)||1;return{nx:s*q,nz:k*q,d:pv}}}};
  for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const l=parked.near(x+i*5,z+j*5);if(l){const h=near(l);if(h)return h}}
  const o={};for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){if(!W.treePos(((x/6)|0)+i,((z/6)|0)+j,o))continue;const dx=x-o.x,dz=z-o.z,d=Math.hypot(dx,dz);if(d<.62)return{nx:dx/(d||1),nz:dz/(d||1),d:.62-d}}
  for(const c of traffic)if(c.on){const h=near([{x:c.o.x,z:c.o.z,a:c.ya,L:2.3}]);if(h){h.v=c.v;return h}}return null}
let bump=0,offr=0;
function step(dt){
  const g=K.KeyW||K.ArrowUp?1:gas,b=K.KeyS||K.ArrowDown||K.Space?1:brk,s=(K.KeyD||K.ArrowRight?1:0)-(K.KeyA||K.ArrowLeft?1:0)||tx;
  const nr=W.nearestRoad(P.x,P.z);offr=nr&&nr.d<.6?0:1;const top=offr?10.5:13.9;// ~23 / 31 mph
  let acc=0;if(g)acc+=5.2*g*Math.max(0,1-Math.pow(Math.max(0,P.v)/top,2.2));if(b)acc+=P.v>.2?-9.5*b:-2.6*b*Math.max(0,1+P.v/2.6);acc-=Math.sign(P.v)*(.35+.004*P.v*P.v)+(offr?P.v*.14:0);if(!g&&!b&&Math.abs(P.v)<.25){P.v=0;acc=0}
  acc-=Math.sin(P.pitch)*6;P.v+=acc*dt;if(!g&&!b&&Math.abs(P.v)<.3)P.v*=.8;
  P.st+=(s-P.st)*Math.min(1,dt*(s?5.5:8));const lim=.62/(1+Math.pow(Math.abs(P.v)/6.2,1.75)),ym=6.4/Math.max(1,Math.abs(P.v)),yaw=Math.max(-ym,Math.min(ym,P.v*Math.tan(P.st*lim)/1.2));P.a-=yaw*dt;
  const want=Math.atan(P.v*yaw/9.8);P.ln+=(want*.95-P.ln)*Math.min(1,dt*7);
  const n=Math.max(1,Math.ceil(Math.abs(P.v)*dt/.25));for(let i=0;i<n;i++){P.x+=Math.sin(P.a)*P.v*dt/n;P.z+=Math.cos(P.a)*P.v*dt/n;for(let k=0;k<3;k++){const h=hit(P.x,P.z);if(!h)break;P.x+=h.nx*(h.d+.005);P.z+=h.nz*(h.d+.005);const vn=(Math.sin(P.a)*h.nx+Math.cos(P.a)*h.nz)*P.v;if(vn<0){const imp=-vn;P.v*=imp>3?.25:1-imp*.08;if(imp>3){bump=Math.min(1,imp/9);if(A&&!mute){const t=A.c.currentTime,q=A.c.createOscillator(),e=A.c.createGain();q.frequency.setValueAtTime(130,t);q.frequency.exponentialRampToValueAtTime(40,t+.15);e.gain.setValueAtTime(.5*bump,t);e.gain.exponentialRampToValueAtTime(.001,t+.2);q.connect(e).connect(A.m);q.start();q.stop(t+.22)}}}}}
  P.x=Math.max(25,Math.min(W.SIZE-25,P.x));P.z=Math.max(25,Math.min(W.SIZE-25,P.z));
  const y=heightAt(P.x,P.z),hf=heightAt(P.x+Math.sin(P.a)*.65,P.z+Math.cos(P.a)*.65),hb=heightAt(P.x-Math.sin(P.a)*.65,P.z-Math.cos(P.a)*.65);P.pitch+=(Math.atan2(hf-hb,1.3)-P.pitch)*Math.min(1,dt*10);P.y=y;bump*=Math.exp(-dt*5);return{g,b,nr}}
// ---------- camera
let camP=null;const cT=new THREE.Vector3,cQ=new THREE.Vector3;let camA=0;
function camera(dt,t){const sp=Math.abs(P.v)/20;if(!camP){camP=new THREE.Vector3;camA=P.a;dt=1}let da=P.a-camA;da=Math.atan2(Math.sin(da),Math.cos(da));camA+=da*Math.min(1,dt*4.2);const sh=(offr?.012:.003)*Math.abs(P.v)*.12+bump*.12,jx=(Math.sin(t*47)+Math.sin(t*31))*sh,jy=(Math.sin(t*53)+Math.cos(t*37))*sh;
  if(camMode===2){const a=P.a;cT.set(P.x+Math.sin(a)*-.56-Math.cos(a)*P.ln*1.1,P.y+1.66-Math.abs(P.ln)*.25,P.z+Math.cos(a)*-.56+Math.sin(a)*P.ln*1.1);cam.position.copy(cT);cam.position.y+=jy;cam.up.set(0,1,0);cQ.set(P.x+Math.sin(a)*12,P.y+.7+Math.sin(P.pitch)*12,P.z+Math.cos(a)*12);cam.lookAt(cQ);cam.rotateZ(P.ln*.55)}
  else if(camMode===3){let d=2.05;const lx=Math.cos(camA),lz=-Math.sin(camA),fx=Math.sin(camA),fz=Math.cos(camA),pt=k=>[P.x+fx*k+lx*k*.55,P.z+fz*k+lz*k*.55];while(d>1.2&&hit(...pt(d),.5))d-=.2;const [x,z]=pt(d);cam.position.set(x+jx*.5,Math.max(heightAt(x,z)+.5,P.y+1.7)+jy*.5,z);camP.copy(cam.position);cam.up.set(0,1,0);cQ.set(P.x+lx*.08+fx*.02,P.y+1.24,P.z+lz*.08+fz*.02);cam.lookAt(cQ)}
  else{const D=(camMode?2.9:4.4)+sp*1.1,H=(camMode?1.62:2.15)+sp*.2;let d=D;cT.set(P.x-Math.sin(camA)*d,0,P.z-Math.cos(camA)*d);for(let k=0;k<7&&hit(cT.x,cT.z,1)&&d>1.4;k++){d-=.45;cT.set(P.x-Math.sin(camA)*d,0,P.z-Math.cos(camA)*d)}cT.y=Math.max(heightAt(cT.x,cT.z)+.8,P.y+H+(D-d)*.35);camP.lerp(cT,Math.min(1,dt*9));cam.position.copy(camP);cam.position.x+=jx;cam.position.y+=jy;cQ.set(P.x+Math.sin(P.a)*(2.6+sp*3),P.y+1.18,P.z+Math.cos(P.a)*(2.6+sp*3));cam.lookAt(cQ);cam.rotateZ(P.ln*.08)}
  const f=(innerWidth<innerHeight?72:60)+sp*9;if(Math.abs(cam.fov-f)>.05){cam.fov+=(f-cam.fov)*Math.min(1,dt*3);cam.updateProjectionMatrix()}}
// ---------- jobs, discovery
const dist=(a,b,c,d)=>Math.hypot(a-c,b-d);let offer=null;
// A run is three hot orders from the Nomz truck. Heat falls with time; it only changes the tip, never the pay.
const near=()=>dist(P.x,P.z,KIT.px,KIT.pz),usd=v=>'$'+v.toFixed(2).replace('.00','');
function accept(){if(!offer||run)return;const pool=W.dealers.slice(),st=[],m=N.MENU.slice();let x=P.x,z=P.z;const rad=dlv<3?190:9e3;
  for(let i=0;i<3;i++){const c=pool.filter(d=>dist(d.px,d.pz,KIT.x,KIT.z)<rad&&dist(d.px,d.pz,x,z)>28),d=c[(Math.random()*c.length)|0];pool.splice(pool.indexOf(d),1);st.push({d,dish:m.splice((Math.random()*m.length)|0,1)[0]});}
  // nearest stop first
  const o=[];while(st.length){st.sort((a,b)=>dist(a.d.px,a.d.pz,x,z)-dist(b.d.px,b.d.pz,x,z));const s=st.shift();s.L=dist(s.d.px,s.d.pz,x,z);x=s.d.px;z=s.d.pz;o.push(s)}
  run={o,i:0,sum:0};next();blip(520);toast('Kamran has 3 orders',o.map(s=>s.dish[0]).join(', '));$('act').classList.add('hide')}
function next(){const s=run.o[run.i];if(!s){toast('Run complete',`${usd(run.sum)} from three stops. More orders are ready at the truck.`);run=job=null;crowd.wait(null);goKitchen();return}job=s;s.full=s.left=26+s.L*.3+run.i*4;wp={x:s.d.px,z:s.d.pz,n:s.d.name};crowd.wait(s.d)}
function goKitchen(){if(near()>14)wp={x:KIT.px,z:KIT.pz,n:'Nomz Kitchen',kit:1}}
function logic(dt,nr){
  if(nr&&nr.d<1&&Math.abs(P.v)>1){$('street').textContent=nr.r.name;if(!seen.has(nr.r.name)){seen.add(nr.r.name);if(seen.size>1&&!run)toast(nr.r.name,`Street ${seen.size} of ${names.length}`)}}
  for(const d of W.dealers)if(dist(P.x,P.z,d.px,d.pz)<11&&!dSeen.has(d.name)){dSeen.add(d.name);if(job?.d!==d){blip(660);toast(d.name,`${d.addr} · stop ${dSeen.size} of ${W.dealers.length}`)}store.set()}
  for(const [n,s,x,z,r] of LM)if(!lSeen.has(n)&&dist(P.x,P.z,x,z)<r){lSeen.add(n);blip(780);toast(n,s);store.set()}
  offer=!run&&near()<10;
  if(job){job.left-=dt;const h=Math.max(0,Math.min(1,job.left/job.full));if(dist(P.x,P.z,job.d.px,job.d.pz)<9&&Math.abs(P.v)<6){const tip=Math.round(job.dish[2]*(h>.05?.1+h*.35:0)*100)/100,pay=Math.round((6+job.L*.02)*100)/100,got=pay+tip;run.sum+=got;money=Math.round((money+got)*100)/100;dlv++;blip(880);crowd.served();toast(`${usd(got)} earned`,`${job.dish[0]} ${h>.6?'arrived piping hot':h>.25?'arrived warm':h>.05?'cooled a little':'went cold, so no tip'}${tip?`. ${usd(tip)} tip`:''}`);run.i++;job=null;next();store.set()}}
  if(!run&&!wp)goKitchen();if(wp&&!run&&dist(P.x,P.z,wp.x,wp.z)<8)wp=null;
  const j=$('job'),ft=m=>m<160?Math.round(m*3.28)+' ft':(m/1609).toFixed(1)+' mi';if(job){j.classList.remove('hide');const m=dist(P.x,P.z,job.d.px,job.d.pz),h=Math.max(0,Math.min(1,job.left/job.full));j.innerHTML='';const a=document.createElement('span');a.textContent=job.dish[0];const f=document.createElement('i');f.lang='fa';f.dir='rtl';f.textContent=job.dish[1];const b=document.createElement('b');b.textContent=`${job.d.name}, ${job.d.addr.replace(/^(\d+).*?(#.*)?$/,(q,n,u)=>n+(u?' '+u:''))} · ${ft(m)}`;const e=document.createElement('u');e.style.setProperty('--h',h*100+'%');e.className=h>.6?'':h>.25?'w':'c';j.append(a,f,b,e)}
  else if(wp?.kit){j.classList.remove('hide');j.innerHTML='';const a=document.createElement('span');a.textContent='Orders ready at the Nomz truck';const b=document.createElement('b');b.textContent=ft(near());j.append(a,b)}else j.classList.add('hide');
  const a=$('act');if(offer&&Math.abs(P.v)<7){a.textContent='Load 3 orders';a.classList.remove('hide')}else a.classList.add('hide');
  $('area').textContent=`${usd(money)} earned · ${dlv?dlv+(dlv>1?' deliveries':' delivery'):dSeen.size+' of '+W.dealers.length+' stops found'}`}
// ---------- maps
let farImg,names=[];const mmc=$('mm').firstElementChild.getContext('2d');
function mini(){const c=mmc,S=276,k=.62;c.setTransform(1,0,0,1,0,0);c.fillStyle='#3b4a3a';c.fillRect(0,0,S,S);c.translate(S/2,S*.6);c.rotate(P.a+Math.PI);c.scale(k,k);c.translate(-P.x,-P.z);const r=330,sx=Math.max(0,P.x-r),sz=Math.max(0,P.z-r),w=Math.min(W.SIZE,P.x+r)-sx,h=Math.min(W.SIZE,P.z+r)-sz,q=2048/W.SIZE;c.drawImage(farImg,sx*q,sz*q,w*q,h*q,sx,sz,w,h);
  c.lineJoin=c.lineCap='round';for(const pass of[0,1])for(const r2 of roads){if(r2.box[0]>P.x+r||r2.box[2]<P.x-r||r2.box[1]>P.z+r||r2.box[3]<P.z-r)continue;c.strokeStyle=pass?(r2.cls==='H'?'#ffcf33':'#fff'):'#0009';c.lineWidth=(r2.cls==='R'?7:11)+(pass?0:5);c.beginPath();r2.p.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.stroke()}
  for(const d of W.dealers){c.fillStyle=dSeen.has(d.name)?'#2fd07f':'#ff5a3c';c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();c.arc(d.px,d.pz,9,0,7);c.fill();c.stroke()}
  if(wp){const dx=wp.x-P.x,dz=wp.z-P.z,L=Math.hypot(dx,dz),m=Math.min(1,185/L);c.fillStyle='#ffcf33';c.strokeStyle='#111';c.lineWidth=4;c.beginPath();c.arc(P.x+dx*m,P.z+dz*m,17,0,7);c.fill();c.stroke()}
  c.setTransform(1,0,0,1,S/2,S*.6);c.fillStyle='#8f1524';c.strokeStyle='#fff';c.lineWidth=4;c.beginPath();c.moveTo(0,-17);c.lineTo(12,13);c.lineTo(0,7);c.lineTo(-12,13);c.closePath();c.fill();c.stroke()}
let mapOpen=false;
function openMap(o=!mapOpen){if(!started&&o!==2)return;mapOpen=o=!!o;$('map').classList.toggle('hide',!o);if(!o)return;const c=$('mapc').getContext('2d'),k=1600/W.SIZE;c.setTransform(1,0,0,1,0,0);c.drawImage(farImg,0,0,1600,1600);c.scale(k,k);c.lineCap=c.lineJoin='round';for(const r of roads){c.strokeStyle=seen.has(r.name)?'#2fd07f':r.cls==='H'?'#ffcf33':'#ffffffd0';c.lineWidth=r.cls==='R'?7:12;c.beginPath();r.p.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.stroke()}
  for(const [n,,x,z] of LM){c.fillStyle='#2b7fff';c.strokeStyle='#fff';c.lineWidth=6;c.beginPath();c.arc(x,z,24,0,7);c.fill();c.stroke()}for(const d of W.dealers){c.fillStyle='#ff5a3c';c.lineWidth=4;c.beginPath();c.arc(d.x,d.z,14,0,7);c.fill();c.stroke()}
  c.save();c.translate(P.x,P.z);c.rotate(-P.a+Math.PI);c.fillStyle='#ffcf33';c.strokeStyle='#111';c.lineWidth=8;c.beginPath();c.moveTo(0,-52);c.lineTo(36,40);c.lineTo(0,22);c.lineTo(-36,40);c.closePath();c.fill();c.stroke();c.restore();
  const s=$('side');s.textContent='';const el=(t,x,p=s)=>{const e=document.createElement(t);e.textContent=x;p.append(e);return e};el('h2',`${seen.size} of ${names.length} streets ridden`);const row=(n,a,done,f)=>{const b=document.createElement('button');b.className='pl'+(done?' done':'');b.append(document.createElement('i'));const d=document.createElement('span');d.append(n);el('small',a,d);b.append(d);b.onclick=()=>{f();openMap(false)};s.append(b)};
  row('Nomz Kitchen truck','Pick up orders here',false,()=>place(KIT.px,KIT.pz,Math.atan2(KIT.x-KIT.px,KIT.z-KIT.pz)));el('h3','Stops on Pleasant Valley Rd: tap to go there');for(const d of W.dealers)row(d.name,d.addr,dSeen.has(d.name),()=>place(d.px+d.nx*3,d.pz+d.nz*3,Math.atan2(-d.nx,-d.nz)));el('h3','Places');for(const [n,a,x,z] of LM)row(n,a,lSeen.has(n),()=>{const r=toRoad(x,z);place(r.x,r.z,r.a)});
  const p=el('p','Streets: US Census TIGER. Aerials and elevation: USGS. Buildings: Virginia VGIN. Business names, suites and storefront looks follow public listings and photos and are redrawn by hand; people, cars and orders are made up, and this game is not affiliated with those businesses. Nomz Kitchen logo and menu from the owner; the truck and its spot are part of the game. Vehicle, hydrant and pine branch models: Gazebo model database (Nate Koenig, Ian Chen, Cole Biesemeyer, Louise Poubel), CC BY 3.0, modified.');p.id='src'}
function toRoad(x,z){let b=null;for(const r of roads){const q=W.project(r,x,z);if(!b||q.d<b.q.d)b={q,r}}const o={},r=b.r;W.along(r,b.q.s,r.cls==='H'?0:r.w/4,o);return{x:o.x,z:o.z,a:Math.atan2(o.dx,o.dz)}}
$('mapc').onclick=e=>{const r=$('mapc').getBoundingClientRect(),s=Math.min(r.width,r.height),x=(e.clientX-r.left-(r.width-s)/2)/s*W.SIZE,z=(e.clientY-r.top-(r.height-s)/2)/s*W.SIZE;if(x<0||z<0||x>W.SIZE||z>W.SIZE)return;if(!job)wp={x,z,n:'Marker'};openMap(false)};
// ---------- input
addEventListener('keydown',e=>{if(e.repeat)return;K[e.code]=1;if(/Arrow|Space/.test(e.code))e.preventDefault();({KeyC:()=>$('bCam').click(),KeyT:()=>$('bTime').click(),KeyM:()=>openMap(),KeyE:accept,KeyH:()=>horn(),KeyR:()=>{const r=toRoad(P.x,P.z);place(r.x,r.z,r.a)},Escape:()=>openMap(false)})[e.code]?.()});addEventListener('keyup',e=>K[e.code]=0);addEventListener('blur',()=>{for(const k in K)K[k]=0;gas=brk=tx=0});
const pad=$('pad'),nub=$('nub'),mv=e=>{const r=pad.getBoundingClientRect(),d=Math.max(-1,Math.min(1,(e.clientX-r.left-71)/52));tx=Math.sign(d)*Math.pow(Math.abs(d),1.35);nub.style.transform=`translateX(${d*42}px)`};pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);mv(e)};pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))mv(e)};pad.onpointerup=pad.onpointercancel=()=>{tx=0;nub.style.transform=''};
for(const [i,f] of[['gas',v=>gas=v],['brk',v=>brk=v]]){const b=$(i);b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);f(1);b.classList.add('on')};b.onpointerup=b.onpointercancel=()=>{f(0);b.classList.remove('on')}}addEventListener('contextmenu',e=>e.preventDefault());
$('bCam').onclick=()=>{camMode=[1,3,0,2][camMode];camP=null;kam.fp(camMode===2)};$('bTime').onclick=()=>{setTime((tod+1)%4);store.set()};$('bSnd').onclick=()=>{mute=!mute;if(A)A.m.gain.value=mute?0:.5;$('bSnd').textContent=mute?'Sound off':'Sound on'};$('bHorn').onclick=()=>horn();$('mm').onclick=()=>openMap(true);$('cls').onclick=()=>openMap(false);$('act').onclick=accept;
function size(){R.setSize(innerWidth,innerHeight,false);const V=R.getDrawingBufferSize(new THREE.Vector2);post.size(V.x,V.y);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}addEventListener('resize',size);size();
// ---------- loop
let grass,ground,trees,parked,last=0,T=0,fr=0,slow=0,acc=0;
function render(dt){
  S.position.set(P.x,P.y+.02,P.z);S.rotation.set(-P.pitch,P.a,0,'YXZ');lean.rotation.z=P.ln;steer.rotation.y=-P.st*.42/(1+Math.abs(P.v)*.16);if(kam)kam.sa=steer.rotation.y;for(const w of wheels)w.rotation.x+=P.v*dt/WR;const hd=S.getObjectByName('head');hd.rotation.set(0,-P.st*.35,-P.ln*.6);
  camera(dt,T);sky.position.copy(cam.position);skyU.t.value=T;const q=SB*2/Q.sh*4,lx=Math.round((P.x+Math.sin(P.a)*SB*.45)/q)*q,lz=Math.round((P.z+Math.cos(P.a)*SB*.45)/q)*q;sun.target.position.set(lx,P.y,lz);sun.position.copy(sun.target.position).addScaledVector(sd,200);
  if(wp){const y=heightAt(wp.x,wp.z);ring.visible=pin.visible=true;ring.position.set(wp.x,y+.35+Math.sin(T*3)*.12,wp.z);pin.position.set(wp.x,y+30,wp.z)}else ring.visible=pin.visible=false;
  jt+=dt;const jp=jt%75;jet.visible=jp<34;if(jet.visible){jet.position.set(2350+jp*12,560-jp*9.5,5200-jp*150);jet.rotation.set(-.03,Math.PI-.08,0,'YXZ')}
  if(A&&!mute){const v=Math.abs(P.v),t=A.c.currentTime,f=95+v*52+(gas||K.KeyW||K.ArrowUp?16:0);A.o.frequency.setTargetAtTime(f,t,.06);A.o2.frequency.setTargetAtTime(f*2.02,t,.06);A.f.frequency.setTargetAtTime(500+v*90,t,.1);A.g.gain.setTargetAtTime(mapOpen?0:.0+Math.min(1,v/3)*(.012+(gas||K.KeyW||K.ArrowUp?.022:0)),t,.1);A.wind.gain.setTargetAtTime(v*v*.0006,t,.2);A.road.gain.setTargetAtTime(v*(offr?.03:.008),t,.1);const d=jet.visible?jet.position.distanceTo(cam.position):9e3;A.jet.gain.setTargetAtTime(Math.min(.5,60/d*(d<1500?1:0)),t,.4)}
  kam.tick(Math.min(.05,dt),Math.abs(P.st)>.45||(brk||K.KeyS||K.ArrowDown?1:0));smoke.tick(T,Math.min(.05,dt),P,[1.15,1.3,.85,.16][tod],cam.position);post.render(scene,cam,sd,rayC,T)}
function world(dt){traff(dt,T);ground.update(P.x,P.z);trees.update(P.x,P.z);parked.update(P.x,P.z);grass.update(P.x,P.z);
  if(fr%20===0){for(const g of W.signGroups)g.visible=Math.abs(g.userData.x-P.x)+Math.abs(g.userData.z-P.z)<(g.userData.far||170);for(const g of W.signals){const s=W.sigState(g,T);for(const k of['H','X'])for(const L of g.lamps[k])L.forEach((m,i)=>m.emissiveIntensity=(i===0&&s[k]===0||i===1&&s[k]===1||i===2&&s[k]===2)?3.2:0)}}
  X.animate(T,dt,P.x,P.z,P.v);crowd.tick(T,dt,P.x,P.z);lot.tick(T,P.x,P.z)}
function loop(ms){requestAnimationFrame(loop);const raw=(ms-last)/1000;last=ms;if(!started)return;const dt=Math.min(.05,raw);fr++;T+=dt;if(mapOpen)return;
  let r=step(dt/2);r=step(dt/2);world(dt);if(fr%6===0){logic(dt*6,r.nr)}if(fr%3===0)mini();if(fr%5===0){const n=Math.round(Math.abs(P.v)*2.237);$('sp').firstElementChild.textContent=n;dash(n)}tail.emissiveIntensity=r.b?3.5:.7;render(dt);
  if(raw<.2){acc+=raw;if(++slow===90){const f=90/acc;if(f<26&&Q.ao&&!Q.cut){Q.cut=1;Q.ao=0;Q.rays=0;post.fin.uniforms.a.value=null;post.lite?.()}else if(f<26&&pr>.8){pr=Math.max(.75,pr-.25);R.setPixelRatio(pr);size()}slow=0;acc=0}}if(fr%600===0)store.set()}
let nL=0;const bar=v=>$('bar').firstElementChild.style.width=v+'%';
(async()=>{try{
  if(document.fonts)await Promise.race([Promise.all([document.fonts.load('700 40px Overpass'),document.fonts.load('800 40px Overpass')]),new Promise(r=>setTimeout(r,1800))]).catch(()=>{});
  [farImg]=await Promise.all([W.load(()=>bar(8+ ++nL*8)),W.surfaces(),X.load(),W.preload()]);bar(48);names=[...new Set(roads.map(r=>r.name))];
  for(const r of roads){r.stops=[];if(r.cls==='R')continue;for(const n of nodes)if(n.sig&&n.r.includes(r)){const o=n.r.find(q=>q.cls==='H'!==(r.cls==='H'));r.stops.push({s:W.project(r,n.x,n.z).s,d:(o?o.w/2:6)+7.5,g:n.sig})}}
  const go=$('go'),tick=()=>new Promise(r=>setTimeout(r));go.textContent='Building streets';await tick();ground=new W.Ground(scene,farImg,Q);bar(62);await tick();go.textContent='Raising buildings';await tick();W.setRefl(await W.img('t/refl.jpg'));W.buildings(scene,ground.farTex);W.flush();bar(74);await tick();W.signs(scene);W.flush();await W.buildDealers(scene);W.flush();F3.build(scene);W.flush();bar(82);await tick();
  trees=new X.Trees(scene,Q,R);X.props(scene,trees);await N.load();N.corner(scene);const tr=N.trailer(scene,KIT);W.night.push({set emissiveIntensity(v){tr.light.intensity=v>.3?26:7}});const bx=N.deliveryBox(S.getObjectByName('rider'));bx.name='pack';buildBody();lot=L3.build(scene,trees);F3.fuse(tr.G);F3.fuse(bx);wheels.forEach(w=>F3.fuse(w));crowd=new N.Customers(scene);kam=new N.Kamran(S.getObjectByName('rider'),helm);kam.fuse(F3.fuse);smoke=new N.Smoke(scene,kam);kam.fp(camMode===2);W.flush();X.keep(KIT.x,KIT.z,4.6);X.keep(KIT.px,KIT.pz,4.4);X.keep(START.x,START.z,2.6);X.curbs(scene);parked=new X.Parked(scene,Q);dress();ground.cars=(x,z)=>parked.near(x*66+1,z*66+1)||[];grass=new W.Grass(scene,farImg,Math.max(1,Q.grass));W.flush();batch=new X.CarBatch(scene,40);for(let i=0;i<(touch?34:52);i++)traffic.push({o:{},k:[0,1,3,0,2,1,4][i%7],c:new THREE.Color(X.PAINT[(rnd(i,4)*X.PAINT.length)|0]),on:false});bar(88);
  const sv=store.get()||window.claude?.hot?.data;for(const [a,b] of[[seen,sv?.seen],[dSeen,sv?.d],[lSeen,sv?.l]])(b||[]).forEach(v=>a.add(v));money=+sv?.money||0;window.claude?.hot?.snapshot?.(state);
  setTime(sv?.tod%4||0);P.x=sv?.x||START.x;P.z=sv?.z||START.z;P.a=sv?.a??START.a;if(hit(P.x,P.z)){const r=toRoad(P.x,P.z);Object.assign(P,r)}
  go.textContent='Painting the road';for(let i=0,n=0;i<400&&n<25;i++){if(ground.update(P.x,P.z)){n++;bar(88+n*.48)}await new Promise(r=>setTimeout(r,ground.ch.size>8?0:12));if(ground.ch.size>=9&&i>60)break}
  place(P.x,P.z,P.a);for(const c of traffic)respawn(c,true);T=1;fr=0;world(.016);render(.016);
  const demo=$('start');bar(100);go.disabled=false;go.textContent='Start riding';go.onclick=()=>{audio();demo.classList.add('hide');$('hud').classList.remove('hide');started=true;last=performance.now();toast(sv?'Welcome back':'Nomz Kitchen','Kamran, the next orders are ready at the truck.')};
  window.G={F3,kit:KIT,st:START,sd,rayC,N,get kam(){return kam},get smoke(){return smoke},get run(){return run},get job(){return job},accept,Q,P,place,step,world,render,logic,traffic,W,X,post,setTime,R,scene,cam,openMap,mini,toRoad,setCam:m=>{camMode=m;camP=null;kam.fp(m===2)},tick:n=>{for(let i=0;i<n;i++){T+=.033;fr++;const r=step(.033);world(.033);logic(.033,r.nr)}}, K,start:()=>go.onclick(),stop:()=>started=false};
  requestAnimationFrame(loop)}catch(e){console.error(e);$('go').textContent='Could not load: '+e.message}})();
