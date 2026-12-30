// World building: terrain, streets, buildings, trees, cars, signs. 1 unit = 1 metre; +x east, +z south.
import * as SH from './shops.js';
import * as THREE from 'three';
import {U as FU,leafy} from './fx.js';
import * as PH from './photo.js';
import {SARI,SHAH,F} from './city.js';
export let SX=null;
export const SIZE=3960,N=361,CELL=11,TN=660,TC=6;
export const rnd=(a,b=0)=>{let h=Math.imul(a|0,374761393)+Math.imul(b|0,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
export const tex=(c,rep)=>{const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;pend.push(t);return t};
// Canvases are only needed until the GPU has its copy. flush() shrinks big ones on phones, uploads, then frees them.
const pend=[];let GL=null,half=false;export function setGL(R,h){GL=R;half=h}
export function flush(){const done=new Map;for(const t of pend.splice(0)){if(t.keep)continue;const c=t.image;if(!c||!c.width)continue;let k=done.get(c);if(!k){k=c;if(half&&(c.width*c.height>4e5||c.width>=512&&c.height<=100)){k=cv(c.width>>1,c.height>>1);const x=k.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(c,0,0,k.width,k.height)}done.set(c,k)}if(k!==c)t.image=k;t.needsUpdate=true;GL.initTexture(t)}for(const p of done)for(const c of p)c.width=c.height=0}

// ---------- data
let H;export let map,trees,cars,blds;
export async function load(progress){
  const get=async(u,j)=>{const r=await fetch(u);if(!r.ok)throw Error(u+' '+r.status);const v=await r[j]();progress();return v};
  if(SARI)SX=await import(SHAH?'./shah.js':'./sari.js');
  const [m,g,b,far]=await Promise.all([get(F('map.json'),'json'),get(F('grids.json'),'json'),SARI?(progress(),[]):get('buildings.json','json'),img(F('t/far.jpg')).then(i=>(progress(),i))]);
  map=m;blds=b;if(SARI){await SX.fonts();H=SX.data(m,g);SX.heads();cars=new Uint16Array(bytes(g.cars).buffer);prepRoads();SX.link();return far}trees=bytes(g.trees);
  H=new Uint16Array(bytes(g.height).buffer);cars=new Uint16Array(bytes(g.cars).buffer);
  prepRoads();return far;
}
export const img=u=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=()=>no(Error(u));i.src=u});
const hv=(i,j)=>60+H[Math.min(N-1,Math.max(0,j))*N+Math.min(N-1,Math.max(0,i))]/100;
export function heightAt(x,z){
  if(SARI){const d=SX.deck(x,z);if(d!==null)return d}
  x/=CELL;z/=CELL;const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j,a=hv(i,j),b=hv(i+1,j),c=hv(i,j+1);
  if(u+v<=1)return a+(b-a)*u+(c-a)*v;const d=hv(i+1,j+1);return d+(c-d)*(1-u)+(b-d)*(1-v);
}
// ---------- streets
export const roads=[],nodes=[];
const REAL=[[1037,994],[1494,1240],[2620,1815],[3252,2132],[3604,2327],[3520,2557,1],[2087,3334,1]];
export const phase=(r,n)=>r.cls==='H'||n.main===r.name?'H':'X';
export const sigLeft=(g,k,t)=>{const T=(t+g.t)%52;return k==='H'?Math.max(0,26-T):T>=31&&T<46?46-T:0};
function prepRoads(){
  for(const [cls,name,w,lanes,flat,ring] of map.roads){
    let p=[];for(let i=0;i<flat.length;i+=2)p.push([flat[i],flat[i+1]]);
    if(cls==='H')p.reverse();
    roads.push(SARI?{cls,name:SX.name(name),en:name,w,lanes,p,ring,park:name==='Mellal Park'}:{cls,name,w,lanes,p});
  }
  const near=(q,r)=>{let b=null;for(let i=0;i<r.p.length-1;i++){const a=r.p[i],c=r.p[i+1],dx=c[0]-a[0],dz=c[1]-a[1];let t=((q[0]-a[0])*dx+(q[1]-a[1])*dz)/(dx*dx+dz*dz||1);t=Math.max(0,Math.min(1,t));const x=a[0]+dx*t,z=a[1]+dz*t,d=Math.hypot(x-q[0],z-q[1]);if(!b||d<b.d)b={d,x,z}}return b};
  const add=(x,z,a,b)=>{let n=nodes.find(n=>Math.hypot(n.x-x,n.z-z)<7);if(!n)nodes.push(n={x,z,r:new Set});n.r.add(a);n.r.add(b)};
  if(SARI)for(const [x,z,l] of map.nodes)nodes.push({x,z,r:new Set(l.map(i=>roads[i]))});
  else{roads.forEach(r=>{for(const e of[0,r.p.length-1]){roads.forEach(o=>{if(o===r)return;const b=near(r.p[e],o);if(b.d<15&&b.d<o.w/2+7){if(b.d>.5)r.p[e]=[b.x,b.z];add(b.x,b.z,r,o)}})}});
  for(let i=0;i<roads.length;i++)for(let j=i+1;j<roads.length;j++){const A=roads[i],B=roads[j];
    for(let k=0;k<A.p.length-1;k++)for(let l=0;l<B.p.length-1;l++){const a=A.p[k],b=A.p[k+1],c=B.p[l],d=B.p[l+1],rx=b[0]-a[0],rz=b[1]-a[1],sx=d[0]-c[0],sz=d[1]-c[1],q=rx*sz-rz*sx;if(!q)continue;
      const t=((c[0]-a[0])*sz-(c[1]-a[1])*sx)/q,u=((c[0]-a[0])*rz-(c[1]-a[1])*rx)/q;if(t>=0&&t<=1&&u>=0&&u<=1)add(a[0]+rx*t,a[1]+rz*t,A,B)}}}
  // smooth kinks, keep ends
  for(const r of roads){let p=r.p;for(let k=0;k<3;k++){const o=[p[0]];for(let i=1;i<p.length-1;i++){const f=(a,b)=>{const d=Math.hypot(a[0]-b[0],a[1]-b[1]),t=Math.min(.25,12/d);return[b[0]+(a[0]-b[0])*t,b[1]+(a[1]-b[1])*t]};o.push(f(p[i-1],p[i]),f(p[i+1],p[i]))}o.push(p[p.length-1]);p=o}
    r.p=p.filter((q,i)=>!i||Math.hypot(q[0]-p[i-1][0],q[1]-p[i-1][1])>.05);
    r.s=[0];for(let i=1;i<r.p.length;i++)r.s[i]=r.s[i-1]+Math.hypot(r.p[i][0]-r.p[i-1][0],r.p[i][1]-r.p[i-1][1]);r.len=r.s[r.s.length-1];
    r.n=r.p.map((q,i)=>{const a=r.p[Math.max(0,i-1)],b=r.p[Math.min(r.p.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[-(b[1]-a[1])/l,(b[0]-a[0])/l]});
    const xs=r.p.map(q=>q[0]),zs=r.p.map(q=>q[1]);r.box=[Math.min(...xs)-14,Math.min(...zs)-14,Math.max(...xs)+14,Math.max(...zs)+14];
  }
  for(const n of nodes){n.r=[...n.r];n.hw=Math.max(...n.r.map(r=>r.w/2));const h=n.r.some(r=>r.cls==='H'),nm=new Set(n.r.map(r=>r.name));n.signal=nm.size>1&&(!SARI||n.r.filter(r=>r.cls==='A').length>2&&new Set(n.r.filter(r=>r.cls==='A').map(r=>r.name)).size>1)&&(h?n.r.some(r=>r.cls!=='H'):true)&&(SARI?map.real:REAL).some(q=>Math.hypot(q[0]-n.x,q[1]-n.z)<(q[2]?32:48)&&!!q[2]===!h);n.main=h?null:(SARI&&n.signal?n.r.filter(r=>r.cls==='A'):n.r).slice().sort((a,b)=>b.w-a.w)[0].name}
  // one signal group per divided-highway crossing
  const g=[];for(const n of nodes)if(n.signal){let q=g.find(q=>Math.hypot(q.x-n.x,q.z-n.z)<45);if(!q)g.push(q={x:n.x,z:n.z,t:rnd(n.x)*50});n.sig=q}
}
export function project(r,x,z){let b={d:1e9};for(let i=0;i<r.p.length-1;i++){const a=r.p[i],c=r.p[i+1],dx=c[0]-a[0],dz=c[1]-a[1];let t=((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1);t=Math.max(0,Math.min(1,t));const d=Math.hypot(a[0]+dx*t-x,a[1]+dz*t-z);if(d<b.d)b={d,s:r.s[i]+(r.s[i+1]-r.s[i])*t}}return b}
export function along(r,s,off,out){s=Math.max(0,Math.min(r.len,s));let i=out.i||0;if(i>=r.s.length-1||r.s[i]>s)i=0;while(i<r.s.length-2&&r.s[i+1]<s)i++;out.i=i;const a=r.p[i],b=r.p[i+1],L=r.s[i+1]-r.s[i]||1,t=(s-r.s[i])/L,n0=r.n[i],n1=r.n[i+1];out.x=a[0]+(b[0]-a[0])*t+(n0[0]+(n1[0]-n0[0])*t)*off;out.z=a[1]+(b[1]-a[1])*t+(n0[1]+(n1[1]-n0[1])*t)*off;out.dx=(b[0]-a[0])/L;out.dz=(b[1]-a[1])/L;return out}
export function nearestRoad(x,z){let b=null;for(const r of roads){if(x<r.box[0]||z<r.box[1]||x>r.box[2]||z>r.box[3])continue;const d=project(r,x,z).d-r.w/2;if(!b||d<b.d)b={d,r}}return b}

// ---------- ground: far aerial mesh + sharp chunks painted near the rider
const CH=66,QC=6;const tiles={};
export const preload=()=>(tile('pave'),tiles.pave.p.then(()=>paved0(tiles.pave.i)));
export const ready=()=>Promise.all(Object.values(tiles).map(t=>t.p));
function tile(k){if(!tiles[k])tiles[k]={i:null,p:img(F('t/')+k+(k==='pave'?'.png':'.jpg')).then(i=>tiles[k].i=i).catch(()=>{delete tiles[k]})};return tiles[k].i}
function gridGeo(i0,j0,n,uv){
  const w=n+1,P=new Float32Array(w*w*3),U=new Float32Array(w*w*2),I=[];
  for(let j=0;j<w;j++)for(let i=0;i<w;i++){const k=j*w+i;P[k*3]=(i0+i)*CELL;P[k*3+1]=hv(i0+i,j0+j);P[k*3+2]=(j0+j)*CELL;U[k*2]=i/n;U[k*2+1]=1-j/n;if(i<n&&j<n)I.push(k,k+w,k+1,k+1,k+w,k+w+1)}
  const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('uv',new THREE.BufferAttribute(U,2));g.setIndex(I);
  // smooth normals from the full grid so chunk seams don't show
  const Nn=new Float32Array(w*w*3);for(let j=0;j<w;j++)for(let i=0;i<w;i++){const a=i0+i,b=j0+j,v=new THREE.Vector3(hv(a-1,b)-hv(a+1,b),2*CELL,hv(a,b-1)-hv(a,b+1)).normalize();v.toArray(Nn,(j*w+i)*3)}
  g.setAttribute('normal',new THREE.BufferAttribute(Nn,3));return g}
const NT={value:null},GT={value:null};
export const loadTex=(u,srgb=true,rep=true)=>new Promise((ok,no)=>new THREE.TextureLoader().load('t/'+u,t=>{if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;ok(t)},undefined,()=>no(Error(u))));
export const detailImg=()=>NT.value?.image;
export async function surfaces(){await PH.load(SARI,SHAH?['n','y','r','w','t','u']:['p','o','w']);[NT.value,GT.value]=await Promise.all([loadTex('detail.png',false),loadTex('grass.jpg')])}
// bare mountain sides seen from afar: gullies, strata and scree from noise, fading in where the photo-like ground picture runs out of detail
const ROCK=`{float dd=distance(vW,cameraPosition);vec3 wn=normalize((vec4(normalize(vNormal),0.)*viewMatrix).xyz);float st=smoothstep(.012,.10,1.-wn.y);vec2 p=vW.xz;vec2 dn=normalize(wn.xz+vec2(1e-4)),q=vec2(dot(p,vec2(-dn.y,dn.x)),dot(p,dn));
    float a=texture2D(nt,p*.0019).b,g1=texture2D(nt,p*.0125+vec2(vW.y*.004,0.)).b,g2=texture2D(nt,mat2(.8,.6,-.6,.8)*p*.041).b,g3=texture2D(nt,p*.17).r,sr=texture2D(nt,vec2((p.x*.6+p.y*.4)*.006,vW.y*.075+g1*.5)).b;
    float rk=(1.-gn)*(.35+.65*st),h=g1*.50+g2*.34+g3*.16,cr=smoothstep(.30,.62,h);vec3 stone=mix(vec3(.135,.115,.098),vec3(.31,.265,.222),cr)*(.78+.44*sr);float k=(1.-gn)*(DETAILK);
    c=mix(c,stone*(.75+.6*dot(c,vec3(.4))/.27*.5),k*rk);c*=mix(1.,.72+.62*h,k*.8);c=mix(c,c*vec3(1.09,.97,.86),k*smoothstep(.45,.7,a)*.6)*mix(1.,.80,k);
    float bu=(1.-gn)*rk*(1.-smoothstep(1500.,4200.,dd));gK=(g1*1.3*(1.-smoothstep(900.,2600.,dd))+g2*.28*(1.-smoothstep(120.,380.,dd))+g3*.10*(1.-smoothstep(30.,110.,dd)))*bu*(DETAILB);}`;
let lawnM;export function groundLawn(){if(!lawnM){const t=GT.value;lawnM=new THREE.MeshStandardMaterial({map:t,color:new THREE.Color(.36,.52,.42),roughness:1})}return lawnM}
export function groundMat(o,detail,roof){
  const m=new THREE.MeshStandardMaterial({roughness:.93,metalness:0,envMapIntensity:.45,...o});
  m.onBeforeCompile=s=>{s.uniforms.nt=NT;s.uniforms.gt=GT;s.uniforms.rn=FU.rn;if(detail)Object.assign(s.uniforms,{gd:PH.U.gd,ga:PH.U.ga,nR:FU.nR,rT:FU.rT,rM:FU.rM,rP:FU.rP,rOn:FU.rOn,rt:FU.tm});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;uniform float rn;uniform sampler2D nt,gt'+(detail?',nR,rT,gd,ga;uniform mat4 rM;uniform vec4 rP;uniform float rOn,rt;vec2 rip(vec2 p){vec2 s=vec2(0.);for(int i=0;i<2;i++){vec2 g=floor(p),f=fract(p)-.5;float h=fract(sin(dot(g,vec2(127.1,311.7)))*43758.5453),T=rt*1.15+h*7.;h=fract(h*91.7+floor(T)*.618);T=fract(T);vec2 d=f-(vec2(h,fract(h*57.31))-.5)*.5;float q=length(d),w=q-T*.40;s+=d/(q+.001)*sin(w*62.)*exp(-w*w*520.)*(1.-T)*(1.-T);p=p*1.73+3.7;}return s;}vec2 gQ=vec2(0.)':'')+';float gK=0.,gH=0.,gR=1.,gF=0.,gP=0.,gW=0.,gG=0.;vec2 gN=vec2(0.);').replace('#include <map_fragment>',`#include <map_fragment>
    {vec3 c=diffuseColor.rgb;float l=dot(c,vec3(.3,.6,.1));${roof?'c=mix(vec3(l),c,.8)*.8;':`
    float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),sat=(mx-mn)/(mx+.001);
    ${detail||SHAH?'':'c*=mix(1.,.36,(1.-smoothstep(.075,.16,sat))*smoothstep(.16,.24,l)*(1.-smoothstep(.62,.8,l)));'}
    float gn=smoothstep(-.004,.02,c.g-c.b*1.12)*smoothstep(.0,.03,sat)*${SHAH?'(1.-smoothstep(.96,1.10,c.r/(c.g+.0001)))':'step(c.r,c.g*1.35)'};float er=${SHAH?'smoothstep(.12,.30,sat)*(1.-gn)':'0.'};
    vec3 win=mix(vec3(l)*vec3(1.24,1.06,.62),c,.35);c=mix(c,win*.86,gn*${detail?'1.':'.85'});
    ${SHAH?'':'c=mix(vec3(l),c,c.b>c.g*1.0?.2:1.02);'}${SHAH&&!roof?(detail?ROCK.replace('DETAILK','er*.85').replace('DETAILB','er*.55'):ROCK.replace('DETAILK','1.').replace('DETAILB','1.')):''}
    ${detail?`float dd=distance(vW,cameraPosition),f=1.-smoothstep(18.,70.,dd),f2=1.-smoothstep(60.,130.,dd);
    vec2 p=vW.xz;vec4 a1=texture2D(nt,p*1.15),a2=texture2D(nt,mat2(.8,.6,-.6,.8)*p*.43),a3=texture2D(nt,p*.021+.3);
    float as=a1.r-.5+(a2.r-.5)*.55;vec3 hard=mix(vec3(dot(c,vec3(.33))),c,mix(.55,1.,er))*vec3(1.01,1.,.97)*(1.+as*.95*f)*(.86+.28*a3.r)*mix(1.,.93+.14*a2.b,f2);
    vec3 g1=texture2D(gt,p*.43).rgb,g2=texture2D(gt,mat2(.6,.8,-.8,.6)*p*.127).rgb,gm=vec3(.33,.2325,.067);
    float lg=dot(c,vec3(.3,.6,.1));vec3 gr=mix(g1,g2,.45)/gm*mix(c,vec3(lg)*vec3(.93,1.1,.4),.7)*.95;gr=mix(c,gr,f2);
    hard*=mix(1.,.5,smoothstep(.24,.6,lg)*(1.-er));{vec2 q1=p*.33,q2=mat2(.8,.6,-.6,.8)*p*.105;vec3 aa=textureLod(ga,vec2(.5),9.).rgb,da=textureLod(gd,vec2(.5),9.).rgb;float am=dot(aa,vec3(.33));
    vec3 as1=mix(vec3(1.),texture2D(ga,q1).rgb/am,.85)*mix(1.,dot(texture2D(ga,q2).rgb,vec3(.33))/am,.6),ds=texture2D(gd,q1).rgb/da*mix(1.,dot(texture2D(gd,q2).rgb,vec3(.33))/dot(da,vec3(.33)),.6);
    float sa=(max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)))/(max(c.r,max(c.g,c.b))+.001),lw=dot(c,vec3(.33));hard*=mix(vec3(1.),as1,(1.-smoothstep(.10,.17,sa))*(1.-smoothstep(.30,.36,lw))*f2);hard*=mix(vec3(1.),ds,smoothstep(.36,.46,sa)*er*.8*f2);}c=mix(hard,gr*1.05,gn);float wz=max(${SHAH?'0.':'(1.-smoothstep(700.,900.,distance(p,vec2(1400.,720.))))*(1.-gn)'},rn*(1.-gn)*(1.-er*.45)),wn=texture2D(nt,p*.0085+.17).b*.62+texture2D(nt,mat2(.8,.6,-.6,.8)*p*.031).b*.38,pd=smoothstep(.585-.085*rn,.625-.07*rn,wn+(as)*.02)*wz*f2;c*=mix(1.,.86,wz)*mix(1.,.66,rn*(1.-gn))*mix(1.,.82,rn*gn);c*=mix(1.,.62,pd);gH=mix(as*.0055,(a1.g-.5)*.05,gn)*f*(1.-pd);gF=f;gR=mix(mix(.86,.66,wz)-as*.35-.1*a3.b,1.,gn);gR=mix(gR,max(.16,gR-.46),rn*(1.-gn)*(1.-er*.5));gR=mix(gR,.05,pd);if(rn>.02)gQ=rip(p*3.1)*rn*(1.-gn)*(1.-smoothstep(5.,22.,dd));
    // real asphalt relief: normals and roughness from the aggregate map at two scales, flat under water
    float f3=1.-smoothstep(9.,38.,dd);vec3 r1=texture2D(nR,p*.83).rgb,r2=texture2D(nR,mat2(.6,.8,-.8,.6)*p*.29).rgb;gN=((r1.xy*2.-1.)*f3+(r2.xy*2.-1.)*.55*f)*(1.-gn)*(1.-pd)*(1.-.72*er);gR=mix(gR,clamp(gR+(r1.b-.80)*1.25*f3,.2,1.),(1.-gn)*(1.-pd));c*=mix(1.,.88+.15*r1.b,f3*(1.-gn)*(1.-pd));gP=pd;gW=wz*f2;gG=gn;`:'c*=1.-.30*rn;'}`}
    diffuseColor.rgb=max(c,0.);}`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+(detail?'roughnessFactor=clamp(gR,.05,1.);':''));
    if(detail)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    normal=normalize(normal+(viewMatrix*vec4(gN.x*(1.-.55*rn),0.,-gN.y*(1.-.55*rn),0.)).xyz*.44+(viewMatrix*vec4(gQ.x,0.,gQ.y,0.)).xyz*mix(.10,.42,gP));
    {vec3 sp=-vViewPosition,sx=dFdx(sp),sy=dFdy(sp);float hx=dFdx(gH),hy=dFdy(gH);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 g=sign(dt)*(hx*r1+hy*r2),nn=abs(dt)*normal-g;float q=dot(nn,nn);if(gF>.004&&abs(dt)>1e-7&&q>1e-14)normal=nn*inversesqrt(q);}`).replace('#include <opaque_fragment>',`
    // the mirrored street, seen in standing water and, faintly, in the damp pavement around it
    {float k=max(gP,gW*.42*(1.-gG));if(rOn>.5&&k>.01){vec4 q=rM*vec4(vW,1.);if(q.w>0.){vec2 rp=(texture2D(nt,vW.xz*.31+rt*.013).rg+texture2D(nt,vW.xz*.23-rt*.011).gr-1.);vec2 uv=q.xy/q.w+rp*mix(mix(.05,.034,rn),.010,gP)+gQ*mix(.012,.05,gP);float e=smoothstep(0.,.05,uv.x)*smoothstep(1.,.95,uv.x)*smoothstep(0.,.05,uv.y)*smoothstep(1.,.95,uv.y)*(1.-smoothstep(.5,1.8,abs(dot(rP.xyz,vW)+rP.w)));
      vec3 V=normalize(cameraPosition-vW);float F=.05+.95*pow(1.-clamp(V.y,0.,1.),3.2);vec3 m=texture2D(rT,uv).rgb;if(gP<.9){float b=mix(.012,.02,rn)*(1.-gP);m=(m+texture2D(rT,uv+vec2(0.,b*2.)).rgb+texture2D(rT,uv-vec2(b*.6,b)).rgb+texture2D(rT,uv+vec2(b*.6,-b)).rgb)*.25;}
      m=(m.r>=0.&&m.g>=0.&&m.b>=0.)?min(m,vec3(9.)):vec3(0.);float a=F*e*mix(mix(.16,.80,rn)*gW*(1.-gG),.95,gP);outgoingLight=mix(outgoingLight-reflectedLight.indirectSpecular*gP*e*.9,m,a);}}}
    #include <opaque_fragment>`)};
  if(SHAH&&!roof){const f0=m.onBeforeCompile;m.onBeforeCompile=s=>{f0(s);s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','#include <opaque_fragment>').replace(detail?'normal=normalize(normal+(viewMatrix*vec4(gN.x':'#include <normal_fragment_maps>',q=>'{vec3 sp=-vViewPosition,sx=dFdx(sp),sy=dFdy(sp);float hx=dFdx(gK),hy=dFdy(gK);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 g=sign(dt)*(hx*r1+hy*r2),nn=abs(dt)*normal-g;float q=dot(nn,nn);if(abs(gK)>.0005&&abs(dt)>1e-7&&q>1e-14){float lit=.62;\n#if NUM_DIR_LIGHTS>0\nlit*=smoothstep(.0,.30,dot(normal,directionalLights[0].direction));\n#endif\nnormal=normalize(mix(normal,nn*inversesqrt(q),lit));}}\n'+q)}}m.customProgramCacheKey=()=>(SHAH?'s':'')+(o.vertexColors?'v':'')+(detail?'gd8':roof?'gr3':'gf3');return m}
let paD;function tileAlpha(i,x,z){if(!paD){const c=cv(i.width,i.height),q=c.getContext('2d',{willReadFrequently:true});q.drawImage(i,0,0);const d=q.getImageData(0,0,i.width,i.height).data;paD=new Uint8Array(i.width*i.height);for(let k=0;k<paD.length;k++)paD[k]=d[k*4+3]>127?1:0;paD.w=i.width}return paD[((z/SIZE*paD.w)|0)*paD.w+((x/SIZE*paD.w)|0)]}
const paved0=i=>tileAlpha(i,1,1);
export const paved=(x,z)=>paD&&tileAlpha(null,x,z);
export class Ground{
  constructor(scene,far,q){
    this.scene=scene;this.q=q;this.ch=new Map;this.free=[];
    const t=new THREE.Texture(far);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.needsUpdate=true;this.farTex=t;
    const fm=groundMat({map:t},false);for(let j=0;j<6;j++)for(let i=0;i<6;i++){const g=gridGeo(i*60,j*60,60),u=g.attributes.uv;for(let k=0;k<u.count;k++)u.setXY(k,(i+u.getX(k))/6,1-(j+1-u.getY(k))/6);{const m=new THREE.Mesh(g,fm);m.layers.set(1);scene.add(m)}}
    const skirt=new THREE.Mesh(new THREE.RingGeometry(1,14000,48),new THREE.MeshStandardMaterial({color:SHAH?0x6b5a46:SARI?0x4a5230:0x4a4632,roughness:1}));skirt.layers.set(1);skirt.rotation.x=-Math.PI/2;skirt.position.set(SIZE/2,SHAH?-420:66,SIZE/2);scene.add(skirt);
    for(const [k] of map.det)tile(k);tile('pave');this.tmp=cv(q.res,q.res);this.tmp2=cv(q.res,q.res);this.cars=null;
  }
  paint(ctx,cx,cz,res){
    const X=cx*CH,Z=cz*CH,k=res/CH,F=990;let ok=true;ctx.setTransform(1,0,0,1,0,0);ctx.imageSmoothingQuality='high';
    const put=(i,ix,iz,span,w)=>{const s=w/span,x0=Math.max(X,ix),z0=Math.max(Z,iz),x1=Math.min(X+CH,ix+span),z1=Math.min(Z+CH,iz+span);if(x1<=x0||z1<=z0)return;ctx.drawImage(i,(x0-ix)*s,(z0-iz)*s,(x1-x0)*s,(z1-z0)*s,(x0-X)*k,(z0-Z)*k,(x1-x0)*k,(z1-z0)*k)};
    for(let r=Math.floor(Z/F);r<=Math.floor((Z+CH-.01)/F);r++)for(let c=Math.floor(X/F);c<=Math.floor((X+CH-.01)/F);c++){if(r<0||c<0||r>3||c>3)continue;const i=tile(''+r+c);if(!i){ok=false;continue}put(i,c*F,r*F,F,990)}
    for(const [n,ix,iz,s] of map.det){if(X+CH<ix||Z+CH<iz||X>ix+s||Z>iz+s)continue;const i=tile(n);if(!i){ok=false;continue}put(i,ix,iz,s,990)}
    const pv=tile('pave');if(!ok||!pv)return false;
    // real parking-lot pavement: repaint it crisp, with a curb line and stall stripes
    {const T=this.tmp,x=T.getContext('2d'),U2=this.tmp2,y=U2.getContext('2d');for(const [c,f] of[[x,'#787775'],[y,'#b3afa4']]){c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-over';c.clearRect(0,0,res,res);c.imageSmoothingQuality='high';const s=pv.width/SIZE,m=2;c.drawImage(pv,(X-m)*s,(Z-m)*s,(CH+2*m)*s,(CH+2*m)*s,-m*k,-m*k,(CH+2*m)*k,(CH+2*m)*k);c.drawImage(T===c.canvas?T:U2,0,0);c.globalCompositeOperation='source-in';c.fillStyle=f;c.fillRect(0,0,res,res)}
     const q=.22*k;ctx.globalAlpha=.8;for(const [a,b] of[[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]])ctx.drawImage(U2,a*q,b*q);ctx.globalAlpha=.96;ctx.drawImage(T,0,0);ctx.globalAlpha=1}
    if(this.cars&&!SARI){ctx.setTransform(k,0,0,k,-X*k,-Z*k);ctx.strokeStyle='rgba(236,236,232,.8)';ctx.lineWidth=.1;ctx.beginPath();for(const c of this.cars(cx,cz)){const s=Math.sin(c.a),q=Math.cos(c.a);for(const e of[-1.36,1.36]){ctx.moveTo(c.x+q*e+s*2.7,c.z-s*e+q*2.7);ctx.lineTo(c.x+q*e-s*2.7,c.z-s*e-q*2.7)}}ctx.stroke();
      for(const c of this.cars(cx,cz)){ctx.save();ctx.translate(c.x,c.z);ctx.rotate(-c.a);ctx.filter='blur('+(.28*k).toFixed(1)+'px)';ctx.fillStyle='rgba(6,6,8,.62)';ctx.fillRect(-.86,-c.L*.94,1.72,c.L*1.88);ctx.restore()}
      ctx.fillStyle='rgba(18,16,15,.22)';for(const c of this.cars(cx,cz)){ctx.beginPath();ctx.ellipse(c.x+Math.sin(c.a)*1.2,c.z+Math.cos(c.a)*1.2,.5,.8,-c.a,0,7);ctx.fill()}
      for(let i=0;i<14;i++){const x=X+rnd(cx+i,cz*3)*CH,z=Z+rnd(cz+i,cx*5)*CH;if(tileAlpha(pv,x,z)){ctx.strokeStyle='rgba(50,50,53,.38)';ctx.lineWidth=.06;ctx.beginPath();ctx.moveTo(x,z);let a=rnd(i,cx+cz)*6,u=x,w=z;for(let q=0;q<9;q++){a+=(rnd(q+i*9,cx)-.5)*.9;u+=Math.cos(a)*.8;w+=Math.sin(a)*.8;ctx.lineTo(u,w)}ctx.stroke()}}}
    ctx.setTransform(k,0,0,k,-X*k,-Z*k);ctx.lineJoin='round';
    const hit=r=>r.box[0]<X+CH&&r.box[2]>X&&r.box[1]<Z+CH&&r.box[3]>Z,R=roads.filter(hit),Nn=nodes.filter(n=>n.x>X-30&&n.x<X+CH+30&&n.z>Z-30&&n.z<Z+CH+30);
    {const o={};for(let j=Math.floor(Z/TC)-1;j<=(Z+CH)/TC+1;j++)for(let i=Math.floor(X/TC)-1;i<=(X+CH)/TC+1;i++){if(!treePos(i,j,o)||paved(o.x,o.z))continue;const q=o.n<4?2.6:5.6,g=ctx.createRadialGradient(o.x,o.z,.3,o.x,o.z,q);g.addColorStop(0,'rgba(82,62,44,.92)');g.addColorStop(.6,'rgba(88,70,50,.7)');g.addColorStop(1,'rgba(90,74,54,0)');ctx.fillStyle=g;ctx.fillRect(o.x-q,o.z-q,2*q,2*q)}
      for(let i=0;i<420;i++){const x=X+rnd(cx*7+i,cz)*CH,z=Z+rnd(cz*5+i,cx+3)*CH,I=(x/TC)|0,J=(z/TC)|0;let n=0;for(const [a,b] of[[0,0],[2,0],[-2,0],[0,2],[0,-2]])if(treePos(I+a,J+b,o))n++;if(!n)continue;ctx.fillStyle=['rgba(120,84,46,.85)','rgba(92,60,34,.85)','rgba(146,108,62,.8)'][i%3];ctx.beginPath();ctx.ellipse(x,z,.1,.06,i,0,7);ctx.fill()}}
    if(SARI){if(R.length)SX.paint(ctx,X,Z,CH,k,R,Nn);if(this.cars)for(const c of this.cars(cx,cz)){ctx.save();ctx.translate(c.x,c.z);ctx.rotate(-c.a);ctx.filter='blur('+(.28*k).toFixed(1)+'px)';ctx.fillStyle='rgba(6,6,8,.62)';ctx.fillRect(-.8,-c.L*.94,1.6,c.L*1.88);ctx.restore()}return true}
    if(!R.length)return true;
    const line=(r,o)=>{ctx.beginPath();r.p.forEach((p,i)=>{const x=p[0]+r.n[i][0]*o,z=p[1]+r.n[i][1]*o;i?ctx.lineTo(x,z):ctx.moveTo(x,z)});ctx.stroke()};
    ctx.lineCap='butt';ctx.setLineDash([]);
    for(const r of R)for(const sd of r.cls==='H'?[1]:[1,-1]){const H=r.cls==='H',o=sd*(H?r.w/2+6:r.w/2+2.05);ctx.strokeStyle=H?'#8a8a8a':'#bdbcbb';ctx.lineWidth=H?2.5:1.5;line(r,o);if(!H){ctx.strokeStyle='rgba(96,91,82,.55)';ctx.setLineDash([.045,1.455]);line(r,o);ctx.setLineDash([]);ctx.lineWidth=.05;ctx.strokeStyle='rgba(110,104,92,.5)';line(r,o-.75);line(r,o+.75)}}
    for(const r of R){ctx.strokeStyle=r.cls==='R'?'rgba(203,200,192,.95)':'rgba(188,186,178,.9)';ctx.lineWidth=r.w+(r.cls==='H'?1.2:.5);line(r,0)}
    ctx.lineCap='round';
    for(const r of R){ctx.strokeStyle=r.cls==='R'?'#7d7c7a':r.cls==='H'?'#858381':'#757472';ctx.lineWidth=r.w;ctx.lineCap='butt';line(r,0)}
    for(const n of Nn){ctx.fillStyle='#767677';ctx.beginPath();ctx.arc(n.x,n.z,Math.min(n.hw,Math.min(...n.r.map(r=>r.w/2))+2.2)+.4,0,7);ctx.fill()}
    // wear: wheel tracks, patches, sealed cracks
    ctx.lineCap='butt';
    for(const r of R){ctx.strokeStyle='rgba(60,60,60,.045)';ctx.lineWidth=.75;const L=r.lanes||2,lw=r.w/L;for(let l=0;l<L;l++)for(const o of[-.8,.8])line(r,-r.w/2+lw*(l+.5)+o)}
    for(let i=0;i<26;i++){const a=rnd(cx*91+i,cz),b=rnd(cx+i,cz*77),r=R[(a*R.length)|0],o={};const s=rnd(i+cx*13,cz*7)*r.len;along(r,s,(b-.5)*r.w*.8,o);if(o.x<X||o.z<Z||o.x>X+CH||o.z>Z+CH)continue;
      ctx.save();ctx.translate(o.x,o.z);ctx.rotate(Math.atan2(o.dz,o.dx));if(i%3){ctx.strokeStyle='rgba(45,45,48,.4)';ctx.lineWidth=.07;ctx.beginPath();ctx.moveTo(-2,0);for(let q=-1.5;q<3;q+=.5)ctx.lineTo(q,(rnd(q*10+i,cx)-.5)*.6);ctx.stroke()}else{ctx.fillStyle='rgba(58,58,62,.22)';ctx.fillRect(-1.5,-.9,3+a*2,1.8)}ctx.restore()}
    const Y='#dda017',Wt='#e6e4dc';
    for(const r of R){ctx.lineWidth=.15;
      if(r.cls==='H'){ctx.strokeStyle=Y;line(r,-r.w/2+.55);ctx.strokeStyle=Wt;line(r,r.w/2-.55);ctx.setLineDash([3,9]);for(const o of[-1.75,1.9])line(r,o);ctx.setLineDash([])}
      else if(r.cls==='A'){ctx.strokeStyle=Y;line(r,-.17);line(r,.17);ctx.strokeStyle=Wt;line(r,-r.w/2+.5);line(r,r.w/2-.5);if(r.lanes===4){ctx.setLineDash([3,9]);line(r,-r.w/4+.1);line(r,r.w/4-.1);ctx.setLineDash([])}}}
    for(const n of Nn){const q=n.r.slice().sort((a,b)=>b.w-a.w),big=q[0],o={};
      // clear paint inside the junction
      for(const r of q){if(r===big&&!n.signal)continue;const p=project(r,n.x,n.z);along(r,p.s,0,o);ctx.save();ctx.translate(n.x,n.z);ctx.rotate(Math.atan2(o.dz,o.dx));ctx.fillStyle=n.signal?'#7a7876':'#767677';const L=big.w/2+(n.signal?1.5:.3);ctx.fillRect(-L,-r.w/2+.15,2*L,r.w-.3);ctx.restore();
        for(const d of[1,-1]){const s=p.s+d*(big.w/2+(n.signal?5.2:1.6));if(s<1||s>r.len-1)continue;if(r.cls==='H'&&d>0)continue;along(r,s,0,o);ctx.save();ctx.translate(o.x,o.z);ctx.rotate(Math.atan2(o.dz,o.dx));ctx.fillStyle=Wt;
          if(r.cls==='H')ctx.fillRect(-.3,-r.w/2+.6,.6,r.w-1.2);else if(d<0)ctx.fillRect(-.3,.3,.55,r.w/2-.8);else ctx.fillRect(-.3,-r.w/2+.5,.55,r.w/2-.8);
          if(n.signal)for(let y=-r.w/2+.7;y<r.w/2-.6;y+=1.1)ctx.fillRect(-d*1.2-(d>0?2.4:0),y,2.4,.5);ctx.restore()}}}
    return true}
  update(x,z){
    const R=this.q.rad,cx=Math.floor(x/CH),cz=Math.floor(z/CH);
    for(const [k,c] of this.ch)if(Math.abs(c.cx-cx)>R+.5||Math.abs(c.cz-cz)>R+.5){this.scene.remove(c.m);c.m.geometry.dispose();this.free.push(c);this.ch.delete(k)}
    let best=null;for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){const a=cx+i,b=cz+j;if(a<0||b<0||a>=60||b>=60||this.ch.has(a+','+b))continue;const d=i*i+j*j;if(!best||d<best.d)best={d,a,b}}
    if(!best)return false;
    let c=this.free.pop();if(!c){const e=this.sh||=cv(this.q.res,this.q.res),t=new THREE.CanvasTexture(e);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;c={e,t,mat:groundMat({map:t,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2},true)}}
    if(!this.paint(c.e.getContext('2d'),best.a,best.b,this.q.res)){this.free.push(c);return false}
    c.t.needsUpdate=true;GL.initTexture(c.t);c.cx=best.a;c.cz=best.b;c.m=new THREE.Mesh(gridGeo(best.a*QC,best.b*QC,QC),c.mat);c.m.receiveShadow=true;c.m.layers.set(1);this.scene.add(c.m);this.ch.set(best.a+','+best.b,c);return true}
}

// ---------- buildings
function wallTex(kind,lit){
  const W=1024,HH=512,c=cv(W,HH),x=c.getContext('2d'),e=cv(W,HH),y=e.getContext('2d');y.fillStyle='#000';y.fillRect(0,0,W,HH);
  const R=(a,b,w,h,f)=>{x.fillStyle=f;x.fillRect(a,b,w,h)},speck=(n,a)=>{for(let i=0;i<n;i++){x.fillStyle=`rgba(${rnd(i)>.5?'255,255,255':'0,0,0'},${a})`;x.fillRect(rnd(i,1)*W,rnd(i,2)*HH,1+rnd(i,3)*3,1+rnd(i,4)*2)}};
  const glass=(a,b,w,h,on)=>{const g=x.createLinearGradient(a,b,a+w*.4,b+h);g.addColorStop(0,'#8fa9b8');g.addColorStop(.45,'#4b6272');g.addColorStop(1,'#26343f');x.fillStyle=g;x.fillRect(a,b,w,h);x.fillStyle='rgba(255,255,255,.12)';x.beginPath();x.moveTo(a+w*.2,b);x.lineTo(a+w*.5,b);x.lineTo(a+w*.2,b+h);x.lineTo(a,b+h);x.fill();if(on){y.fillStyle=on;y.fillRect(a,b,w,h)}};
  if('FGED'.includes(kind))return facade(kind);if(kind==='V'||kind==='A')return cubRun(kind);
  if(kind==='K'){R(0,0,W,HH,'#d9dcdc');for(let i=0;i<W;i+=16){R(i,0,2,HH,'#b3b8b9');R(i+2,0,2,HH,'#eef0f0')}R(130,170,200,342,'#a8adae');for(let q=170;q<512;q+=22)R(130,q,200,2,'#868b8c');glass(520,200,110,110,'#c9a869');R(760,170,90,342,'#8c9192');speck(1500,.04)}
  else if(kind==='O'){R(0,0,W,HH,'#c9b8a4');speck(9000,.05);for(let f=0;f<3;f++){const b=22+f*170;R(0,b-6,W,4,'#a8947d');for(let i=0;i<8;i++){glass(i*128+6,b,116,98,rnd(i,f)>.45?'#dfc48c':0);R(i*128+62,b,4,98,'#51606a')}R(0,b+100,W,5,'#e2d6c6')}}
  else if(kind==='H'){R(0,0,W,HH,'#f2f0ea');for(let q=0;q<HH;q+=11){R(0,q,W,1.6,'#c6c3ba');R(0,q+1.6,W,1,'#fff')}for(let f=0;f<2;f++)for(let i=0;i<4;i++){const a=i*256+66,b=48+f*250;if(f===1&&i===1){R(a+10,b+20,92,196,'#f7f6f2');R(a+18,b+28,76,188,'#6f3027');R(a+26,b+40,26,60,'#7f3b30');R(a+60,b+40,26,60,'#7f3b30');continue}R(a-8,b-8,136,146,'#fbfaf6');glass(a,b,120,130,rnd(i,f+3)>.4?'#e9c27a':0);R(a+57,b,6,130,'#fbfaf6');R(a,b+62,120,6,'#fbfaf6');R(a-34,b-4,24,138,'#3e4c52');R(a+130,b-4,24,138,'#3e4c52')}}
  else{ // T: townhouse row, 18m = 3 units
    for(let u=0;u<4;u++){const a=u*256,br=u%2;R(a,0,256,HH,br?'#a0624e':'#d8d2c4');if(br)for(let q=0;q<HH;q+=8){R(a,q,256,1.3,'rgba(225,205,190,.45)');for(let i=(q/8%2)*9;i<256;i+=18)R(a+i,q,1.2,8,'rgba(225,205,190,.35)')}else for(let q=0;q<HH;q+=11)R(a,q,256,1.6,'#bdb7a8');R(a,0,4,HH,'rgba(0,0,0,.18)');
      for(let f=0;f<2;f++)for(let i=0;i<2;i++){const X=a+34+i*112,b=34+f*160;R(X-6,b-6,88,112,'#f6f4ee');glass(X,b,76,100,rnd(u*3+i,f)>.4?'#ecc682':0);R(X+36,b,4,100,'#f6f4ee');R(X,b+48,76,4,'#f6f4ee')}
      R(a+24,352,124,160,'#efece4');for(let q=0;q<4;q++)R(a+28,356+q*40,116,2,'#c4c0b5');R(a+176,362,58,150,'#f6f4ee');R(a+182,368,46,144,['#31473c','#5e2a26','#2c3b52','#3b3b3b'][u]);R(a,326,256,8,'#efece4')}}
  const g=x.createLinearGradient(0,HH*.86,0,HH);g.addColorStop(0,'rgba(60,50,40,0)');g.addColorStop(1,'rgba(60,50,40,.28)');x.fillStyle=g;x.fillRect(0,0,W,HH);
  return[tex(c,1),tex(e,1)]}
let refl;export const setRefl=i=>refl=i;
// 28m of tilt-up flex wall (F, from the Pleasant Valley photos) or 56m of the gray 25445 warehouse (G)
export function facade(kind){const W=2048,H=1024,mk=()=>{const c=cv(W,H);return[c,c.getContext('2d')]},[c,x]=mk(),[e,y]=mk(),[b,z]=mk();y.fillStyle='#000';y.fillRect(0,0,W,H);z.fillStyle='#808080';z.fillRect(0,0,W,H);
  const VK=kind;if(kind!=='G')kind='F';const Lm=kind==='F'?28:56,Hm=kind==='F'?8.6:14,k=W/Lm,q=H/Hm,R=(X,Y,w,h,f,cx=x)=>{cx.fillStyle=f;cx.fillRect(X*k,H-(Y+h)*q,w*k,h*q)},J=(X,Y,w,h)=>{R(X,Y,w,h,'rgba(120,114,104,.6)');R(X,Y,w,h,'#303030',z)};
  const pane=(X,Y,w,h,lit,t)=>{x.save();x.beginPath();x.rect(X*k,H-(Y+h)*q,w*k,h*q);x.clip();if(t){const g=x.createLinearGradient(0,H-(Y+h)*q,0,H-Y*q);g.addColorStop(0,'#5f8583');g.addColorStop(1,'#33524f');x.fillStyle=g;x.fillRect(X*k,H-(Y+h)*q,w*k,h*q)}else{R(X,Y,w,h,'#121617');if(refl){x.globalAlpha=.9;x.drawImage(refl,(rnd(X*9)*200)|0,0,300,256,X*k,H-(Y+h)*q,w*k,h*q);x.globalAlpha=1}}x.restore();if(lit)R(X,Y,w,h,lit,y);R(X,Y,w,h,'#6a6a6a',z)};
  const store=(X,up)=>{R(X-.1,0,5.2,3.15,'#a9abaa');R(X-.1,0,5.2,3.15,'#5a5a5a',z);const cs=[0,1.02,1.62,3.36,5];for(let i=0;i<4;i++){const l=rnd(X*3+i)>.3?'#b39545':0;pane(X+cs[i]+.05,2.3,cs[i+1]-cs[i]-.1,.72,l);pane(X+cs[i]+.05,.72,cs[i+1]-cs[i]-.1,1.5,l);pane(X+cs[i]+.05,.1,cs[i+1]-cs[i]-.1,.54,0)}
    if(up){R(X-.05,4.55,5.1,1.75,'#8f9796');for(let i=0;i<3;i++)pane(X+.03+i*1.68,4.62,1.6,1.6,0,1)}};
  const roll=(X,w,h)=>{R(X-.12,0,w+.24,h+.12,'#77746e');R(X,0,w,h,'#8d8f91');R(X-.12,0,w+.24,h+.1,'#484848',z);for(let i=0;i*.53<h;i++){R(X,i*.53,w,.035,'#6d6f71');R(X,i*.53+.035,w,.02,'#a4a6a7');R(X,i*.53,w,.05,'#202020',z)}const g=x.createLinearGradient(0,H-h*q,0,H-(h-1)*q);g.addColorStop(0,'rgba(0,0,0,.5)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(X*k,H-h*q,w*k,q)};
  const stain=(n,a)=>{for(let i=0;i<n;i++){const X=rnd(i,41)*W,h=(.08+rnd(i,42)*.5)*H,w=2+rnd(i,43)*22,g=x.createLinearGradient(0,0,0,h),d=a*(.3+rnd(i,44));g.addColorStop(0,`rgba(72,68,60,${d})`);g.addColorStop(1,'rgba(72,68,60,0)');x.fillStyle=g;x.fillRect(X,0,w,h)}};
  const lamp=(X,Y,r)=>{const cx=X*k,cy=H-Y*q;y.save();y.translate(cx,cy);y.scale(1,q/k);const g=y.createRadialGradient(0,0,2,0,k*r*.5,k*r);g.addColorStop(0,'#fff2c0');g.addColorStop(.12,'#d8b25a');g.addColorStop(1,'rgba(90,64,14,0)');y.fillStyle=g;y.fillRect(-k*r,-k*.2,2*k*r,2*k*r);y.restore();R(X-.22,Y-.1,.44,.24,'#4a4a45');R(X-.2,Y-.12,.4,.1,'#fff6d8',y);R(X-.2,Y-.13,.4,.08,'#f3e7bd')};
  if(kind==='F'){R(0,0,Lm,Hm,'#d4d0c7');stain(60,.13);R(0,4.2,7,.7,'#b5a99b');R(18.5,6.85,6.5,.5,'#b5a99b');for(const X of[7,12.2,18.5,25])R(X+.05,6.3,.75,.7,'#b0a497');R(0,0,Lm,.75,'#a7a49d');
    for(const X of[0,7,12.2,13.8,18.5,25])J(X-.02,0,.05,Hm);for(const Y of[4.2,4.9,6.3,7.0,8.0])J(0,Y,Lm,.04);J(0,2.2,.9,.035);J(6.1,2.2,.9,.035);J(6.1,3.05,.9,.035);
    if(!plain){store(1,VK==='D');store(19.2,VK==='F'||VK==='D');roll(7.55,4.2,4.4);roll(14.3,3.6,3.9);R(12.55,0,1,2.25,'#6f7274');R(12.62,0,.86,2.15,'#83878a');R(12.5,0,1.1,2.3,'#505050',z);lamp(13,5.6,4.2);lamp(26.5,5.6,4)}R(0,Hm-.16,Lm,.16,'#857c70')}
  else{R(0,0,Lm,Hm,'#aeb4bb');for(let i=0;i<8;i++){const X=i*7;R(X,0,7,Hm,['#b4bac0','#a3aab2','#b9bec3','#a8aeb6'][i%4]);if(i%2)R(X+.2,10.2,6.6,1.05,'#22406f');J(X-.03,0,.07,Hm)}stain(26,.05);for(const Y of[3.2,7,10,11.4])J(0,Y,Lm,.05);R(0,0,Lm,1.3,'#7f868e');for(const X of[1.2,29])for(let i=0;i<3;i++)pane(X+i*1.9,7.7,1.3,2,0,1);for(const X of[12,26,40,54])lamp(X,7.6,3.6);R(33.5,0,3,3.4,'#d3d6d8');for(let i=0;i<6;i++)R(33.5,i*.55,3,.04,'#9a9ea1');R(0,Hm-.2,Lm,.2,'#c8ccd0')}
  const G=x.createLinearGradient(0,H*.88,0,H);G.addColorStop(0,'rgba(50,44,36,0)');G.addColorStop(1,'rgba(50,44,36,.3)');x.fillStyle=G;x.fillRect(0,0,W,H);
  const T=tex(b,1);T.colorSpace=THREE.NoColorSpace;return[tex(c,1),tex(e,1),T]}
function shingle(){const c=cv(256,256),x=c.getContext('2d');x.fillStyle='#ccc';x.fillRect(0,0,256,256);for(let j=0;j<16;j++)for(let i=0;i<17;i++){const v=150+rnd(i,j)*95;x.fillStyle=`rgb(${v},${v},${v})`;x.fillRect(i*16-(j%2)*8,j*16,15,14)}return tex(c,1)}
export const night=[];
export const solids=new Map; // collision segments by 12m cell
const SC=12,cellPush=(m,x,z,v)=>{const k=((z/SC)|0)*1000+((x/SC)|0);let a=m.get(k);if(!a)m.set(k,a=[]);a.push(v)};
export function hitWall(x,z,r=.5){for(let j=-1;j<2;j++)for(let i=-1;i<2;i++)for(const [ax,az,bx,bz] of solids.get((((z/12)|0)+j)*1000+((x/12)|0)+i)||[]){const dx=bx-ax,dz=bz-az;let t=((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz);t=Math.max(0,Math.min(1,t));if(Math.hypot(x-ax-dx*t,z-az-dz*t)<r)return true}return false}
export function addSeg(ax,az,bx,bz){const L=Math.hypot(bx-ax,bz-az),n=Math.ceil(L/6)||1,s=[ax,az,bx,bz],seen=new Set;for(let i=0;i<=n;i++){const x=ax+(bx-ax)*i/n,z=az+(bz-az)*i/n,k=((z/SC)|0)*1000+((x/SC)|0);if(!seen.has(k)){seen.add(k);cellPush(solids,x,z,s)}}}
export const walls3=[];export const getRefl=()=>refl;const plainM={};let plain=false;
export function wallMat(k){if(!plainM[k]){plain=true;const [a,e,b]=wallTex(k);plain=false;plainM[k]=new THREE.MeshStandardMaterial({map:a,...(b?{bumpMap:b,bumpScale:2.6}:{}),vertexColors:true,roughness:.86,envMapIntensity:.55})}return plainM[k]}
export const rows=[];
export function buildings(scene,farTex){
  const uvS={E:[1/28,0],D:[1/28,0],V:[1/32,0],A:[1/32,0],F:[1/28,0],G:[1/56,0],K:[1/32,0],O:[1/32,1/10.5],H:[1/24,0],T:[1/24,0]},wm={},G=new Map;
  for(const k in SH.KIND)uvS[k]=SH.uv(k);for(const k in uvS){const [a,e,bm]=SH.KIND[k]?SH.wall(k,tex,refl):wallTex(k);wm[k]=new THREE.MeshStandardMaterial({map:a,...(bm?{bumpMap:bm,bumpScale:2.2}:{}),emissiveMap:e,emissive:0xffffff,emissiveIntensity:0,vertexColors:true,roughness:.8,envMapIntensity:.55});night.push(wm[k])}
  wm.roof=groundMat({map:farTex},false,true);wm.roof.envMapIntensity=.3;wm.sh=new THREE.MeshStandardMaterial({map:shingle(),vertexColors:true,roughness:.92,side:THREE.DoubleSide});wm.trim=new THREE.MeshStandardMaterial({color:0xc9cac7,roughness:.6,metalness:.25});
  const buf=(k,x,z)=>{const id=k+'|'+((x/360)|0)+'|'+((z/360)|0);let g=G.get(id);if(!g)G.set(id,g={k,p:[],u:[],c:[],n:[]});return g};
  const quad=(g,a,b,c,d,uv,col,nr)=>{for(const i of[0,1,2,0,2,3]){const v=[a,b,c,d][i];g.p.push(...v);g.u.push(...uv[i]);g.c.push(...col);g.n.push(...nr)}};
  const C=new THREE.Color,Vv=(a,b,c)=>new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).cross(new THREE.Vector3(...c).sub(new THREE.Vector3(...a))).normalize().toArray();
  const list=blds.concat([['U',24,'d8dadc',[3676,1106,3755,1106,3755,1370,3676,1370]]]);
  list.forEach(([T,h,col,f],id)=>{
    if(T==='U')return hangar(scene);if(T==='7')return;let kO=null;{const ov=SH.OV[id];if(ov){if(ov[0]==='X')return;kO=ov[0];h=ov[1];T='F'}
      else if((T==='F'||T==='O')&&!(f[0]>1040&&f[0]<1680&&f[1]>400&&f[1]<960)&&!map.align.some(q=>Math.hypot(q[0]-f[0],q[1]-f[1])<170)&&!(f[0]<1140&&f[1]>820&&f[1]<1130)){let a=0;for(let i=0,n=f.length;i<n;i+=2)a+=f[i]*f[(i+3)%n]-f[(i+2)%n]*f[i+1];a=Math.abs(a)/2;const v=rnd(id,7);if(T==='O'){if(v<.65){kO='P';h=a>3500?16:12}}else if(a>9000){kO='J';h=Math.max(h,10.5)}else if(a>420&&v<.62)kO='Q'}}if(T==='T'&&f.length===8){const X0=(f[0]+f[4])/2,Z0=(f[1]+f[5])/2;if(X0>780&&X0<880&&Z0<1045&&Z0>980){T='F';h=6;col='cfcac0'}else{for(let i=0;i<8;i+=2)addSeg(f[i],f[i+1],f[(i+2)%8],f[(i+3)%8]);rows.push([f,id]);return}}
    let p=[];for(let i=0;i<f.length;i+=2)p.push([f[i],f[i+1]]);
    let A=0;p.forEach((a,i)=>{const b=p[(i+1)%p.length];A+=a[0]*b[1]-b[0]*a[1]});if(A<0)p.reverse(); // ccw in x/z -> outward normal (dz,-dx)
    const cx=p.reduce((s,a)=>s+a[0],0)/p.length,cz=p.reduce((s,a)=>s+a[1],0)/p.length;
    if(cx<4||cz<4||cx>SIZE-4||cz>SIZE-4)return;
    let lo=1e9,hi=-1e9,fr=-1;for(const a of p){const y=heightAt(a[0],a[1]);lo=Math.min(lo,y);hi=Math.max(hi,y)}
    if(T==='H'){const n=nearestRoad(cx,cz);if(n){const q=project(n.r,cx,cz),o={};along(n.r,q.s,0,o);const L0=Math.hypot(o.x-cx,o.z-cz)||1;let b0=.55;p.forEach((a,i)=>{const b=p[(i+1)%p.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<6||L>22)return;const v=((b[1]-a[1])*(o.x-cx)-(b[0]-a[0])*(o.z-cz))/L/L0;if(v>b0){b0=v;fr=i}});if(fr>=0){const a=p[fr],b=p[(fr+1)%p.length];lo=Math.max(heightAt(a[0],a[1]),heightAt(b[0],b[1]),heightAt((a[0]+b[0])/2,(a[1]+b[1])/2))+.06}}}
    const pit=T==='H'||T==='T'||T==='M'||T==='S',k=kO||(pit?(T==='T'?'T':T==='S'?'K':'H'):T),top=(pit?lo:Math.max(lo,hi-.6))+h,g=buf(k,cx,cz),r=rnd(id,1);
    if(kO)C.set(['#ffffff','#f6f1ea','#f3f3f2'][r*3|0]);else if(T==='H')C.set(['#ffffff','#e8dfcb','#cfd6d8','#d9cfb8','#b9c4c6','#e9e4da','#c9b8a0','#a9b3a2'][r*8|0]);else if(T==='M')C.set(['#ffffff','#dfe5e6','#efe6d2'][r*3|0]);else if(T==='T')C.set(['#ffffff','#f0e8dc','#e2e6e6'][r*3|0]);else if(T==='G'||T==='V'||T==='A')C.set('#fff');else if(map.align.some(q=>Math.hypot(q[0]-f[0],q[1]-f[1])<170&&f.length===8&&Math.hypot(q[0]-cx,q[1]-cz)<110))C.set('#fff');else if(T==='F'||T==='O')C.set(['#ffffff','#f7f0e4','#eeeeec','#f3ece2'][r*4|0]);else C.set(['#ffffff','#dfe6ea','#e8dcc6','#c9d3d0'][r*4|0]);
    const is3=!kO&&'FVA'.includes(T)&&cx>1060&&cx<1660&&cz>430&&cz<880&&h>7;const wc=[C.r,C.g,C.b],[us]=uvS[k];let U=(r*8|0)*8*us;
    p.forEach((a,i)=>{const b=p[(i+1)%p.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.3)return;addSeg(a[0],a[1],b[0],b[1]);
      const al=k==='F'&&map.align.find(q=>Math.hypot(q[0]-a[0],q[1]-a[1])<2&&Math.hypot(q[2]-b[0],q[3]-b[1])<2),usO=us;let uu=us;const ppi=!al&&k==='F'&&map.dealers.find(d=>d[0]==='PPI Motors'&&Math.abs((d[2]-a[0])*(b[1]-a[1])-(d[3]-a[1])*(b[0]-a[0]))/L<1.5&&Math.hypot(d[2]-(a[0]+b[0])/2,d[3]-(a[1]+b[1])/2)<L/2);if(ppi)U=(3.87-(L-Math.hypot(ppi[2]-a[0],ppi[3]-a[1])))/28;
      if(al){uu=1/al[5];const s0=al[4]*uu;U=3.5/28-s0}if(k==='V'||k==='A')U=0;
      const n=[(b[1]-a[1])/L,0,-(b[0]-a[0])/L],u1=U+(k==='T'?Math.max(1,Math.round(L/6))*.25:k==='H'?Math.max(1,Math.round(L/6))*.25*(T==='M'?1:1):L*uu),t=kO?(SH.KIND[kO][2]?h/SH.KIND[kO][1]:1):T==='O'?h/10.5:T==='M'?.5:1,y0=Math.min(heightAt(a[0],a[1]),heightAt(b[0],b[1]))-.5,yt=top+(pit?0:.55),vb=-(top-h*1-y0)/h*0;
      const base=pit?lo:top-h;if(is3)walls3.push({L:b,R:a,n,base,y0,top:yt,U,uu,kind:al?al[6]||'E':k,id,tint:wc,key:[b,a].flat().map(v=>Math.round(v)).join()});else if(i===fr){const v=(rnd(id,5)*6|0)/6;quad(buf('HF',cx,cz),[a[0],base,a[1]],[a[0],yt,a[1]],[b[0],yt,b[1]],[b[0],base,b[1]],[[v+1/6,0],[v+1/6,1],[v,1],[v,0]],[1,1,1],n)}else quad(al?buf(al[6]||'E',cx,cz):g,[a[0],base,a[1]],[a[0],yt,a[1]],[b[0],yt,b[1]],[b[0],base,b[1]],[[u1,vb],[u1,t],[U,t],[U,vb]],wc,n);
      if(y0<base&&!is3)quad(buf('trim',cx,cz),[a[0],y0,a[1]],[a[0],base,a[1]],[b[0],base,b[1]],[b[0],y0,b[1]],[[0,0],[0,0],[0,0],[0,0]],[.52,.49,.45],n);
      U=u1;if(!pit&&L>3){const e=.25;quad(buf('trim',cx,cz),[a[0],yt,a[1]],[a[0]-n[0]*e,yt,a[1]-n[2]*e],[b[0]-n[0]*e,yt,b[1]-n[2]*e],[b[0],yt,b[1]],[[0,0],[0,0],[0,0],[0,0]],[1,1,1],[0,1,0])}});
    if(!pit){const q=buf('roof',cx,cz),V=p.map(a=>new THREE.Vector2(a[0],a[1]));for(const t of THREE.ShapeUtils.triangulateShape(V,[]))for(const i of[t[0],t[2],t[1]]){const a=p[i];q.p.push(a[0],top,a[1]);q.u.push(a[0]/SIZE,1-a[1]/SIZE);q.c.push(1,1,1);q.n.push(0,1,0)}
      if(T!=='K'&&p.length){const nU=Math.min(9,Math.sqrt(Math.abs(A))/14|0);for(let i=0;i<nU;i++){const a=p[(rnd(id,i)*p.length)|0],t=.35+.5*rnd(id,i+20),x=a[0]+(cx-a[0])*t,z=a[1]+(cz-a[1])*t;box(buf('trim',cx,cz),x,top,z,1.1,1.3,1.6,quad)}}}
    else if(p.length===4){ // pitched roof along the long side
      let q=p;if(Math.hypot(q[1][0]-q[0][0],q[1][1]-q[0][1])<Math.hypot(q[2][0]-q[1][0],q[2][1]-q[1][1]))q=[p[1],p[2],p[3],p[0]];
      const L=Math.hypot(q[1][0]-q[0][0],q[1][1]-q[0][1]),W=Math.hypot(q[2][0]-q[1][0],q[2][1]-q[1][1]),ux=(q[1][0]-q[0][0])/L,uz=(q[1][1]-q[0][1])/L,vx=(q[2][0]-q[1][0])/W,vz=(q[2][1]-q[1][1])/W,o=T==='S'?.15:.45,rh=Math.min(T==='M'?1:4.2,W*(T==='T'?.32:.4)),P=(a,b,y)=>[q[0][0]+ux*a+vx*b,y,q[0][1]+uz*a+vz*b],e=top-o*rh/(W/2);
      C.set('#'+col);const l=C.getHSL({}).l;C.multiplyScalar(l>.6?.42:.62);const rc=[C.r,C.g,C.b],s=buf('sh',cx,cz);
      for(const [b0,b1] of[[-o,W/2],[W+o,W/2]]){const a=P(-o,b0,e),b=P(L+o,b0,e),c=P(L+o,b1,top+rh),d=P(-o,b1,top+rh);let n=Vv(a,b,c);if(n[1]<0)n=n.map(v=>-v);quad(s,a,b,c,d,[[0,0],[L/4,0],[L/4,W/8],[0,W/8]],rc,n)}
      for(const a of[0,L]){const n=[ux*(a?1:-1),0,uz*(a?1:-1)],A1=P(a,0,top),B1=P(a,W,top),C1=P(a,W/2,top+rh);for(const [v,uv] of(a?[[B1,[.02,.9]],[A1,[.02,.96]],[C1,[.03,.96]]]:[[A1,[.02,.9]],[B1,[.02,.96]],[C1,[.03,.96]]]).reverse()){g.p.push(...v);g.u.push(...uv);g.c.push(...wc);g.n.push(...n)}}
    }});
  for(const g of G.values()){const b=new THREE.BufferGeometry;b.setAttribute('position',new THREE.Float32BufferAttribute(g.p,3));b.setAttribute('uv',new THREE.Float32BufferAttribute(g.u,2));b.setAttribute('color',new THREE.Float32BufferAttribute(g.c,3));b.setAttribute('normal',new THREE.Float32BufferAttribute(g.n,3));const m=new THREE.Mesh(b,wm[g.k]);m.castShadow=m.receiveShadow=true;scene.add(m)}
}
function box(g,x,y,z,w,h,d,quad){const Z=[[0,0],[0,0],[0,0],[0,0]],c=[1,1,1],P=(a,b,e)=>[x+a*w,y+b*h,z+e*d];quad(g,P(-1,0,1),P(1,0,1),P(1,1,1),P(-1,1,1),Z,c,[0,0,1]);quad(g,P(1,0,-1),P(-1,0,-1),P(-1,1,-1),P(1,1,-1),Z,c,[0,0,-1]);quad(g,P(1,0,1),P(1,0,-1),P(1,1,-1),P(1,1,1),Z,c,[1,0,0]);quad(g,P(-1,0,-1),P(-1,0,1),P(-1,1,1),P(-1,1,-1),Z,c,[-1,0,0]);quad(g,P(-1,1,1),P(1,1,1),P(1,1,-1),P(-1,1,-1),Z,c,[0,1,0])}
function hangar(scene){ // Udvar-Hazy Center: arched aviation hangar, side hangar, observation tower
  const c=cv(512,64),x=c.getContext('2d');x.fillStyle='#dfe2e4';x.fillRect(0,0,512,64);for(let i=0;i<512;i+=16){x.fillStyle='#b8bec2';x.fillRect(i,0,2,64)}
  const t=tex(c,1);t.repeat.set(4,8);const m=new THREE.MeshStandardMaterial({map:t,metalness:.45,roughness:.42,side:THREE.DoubleSide}),y=heightAt(3775,1140)-1,grey=new THREE.MeshStandardMaterial({color:0xc4c9cc,roughness:.5,metalness:.2});
  const a=new THREE.Mesh(new THREE.CylinderGeometry(39,39,316,28,1,false,0,Math.PI),m);a.rotation.set(Math.PI/2,0,Math.PI/2,'YXZ');a.rotation.set(-Math.PI/2,0,0);a.rotation.order='XYZ';const g=new THREE.Group;a.rotation.set(Math.PI/2,Math.PI/2,0);g.add(a);g.position.set(3775,y,1147);g.scale.set(1,.8,1);scene.add(g);
  const s=new THREE.Mesh(new THREE.BoxGeometry(76,17,236),grey);s.position.set(3697,y+8,1244);scene.add(s);
  const tw=new THREE.Mesh(new THREE.CylinderGeometry(6,7,44,20),grey);tw.position.set(3858,y+22,1035);const cab=new THREE.Mesh(new THREE.CylinderGeometry(10,8,7,20),new THREE.MeshStandardMaterial({color:0x2d4657,roughness:.12,metalness:.6}));cab.position.set(3858,y+47,1035);scene.add(tw,cab);
  for(const o of[g,s,tw,cab])o.traverse(q=>{q.castShadow=true});
  addSeg(3736,990,3814,990);addSeg(3814,990,3814,1305);addSeg(3814,1305,3736,1305);addSeg(3736,1305,3736,990);addSeg(3659,1126,3736,1126);addSeg(3659,1126,3659,1362);addSeg(3659,1362,3736,1362);addSeg(3736,1362,3736,1305)}

// ---------- trees
const treeAt=(i,j)=>{if(i<0||j<0||i>=TN||j>=TN)return 0;const b=trees[(j*TN+i)>>1];return i&1?b>>4:b&15};
export function treePos(i,j,o){if(SARI)return SX.treePos(i,j,o);const t=treeAt(i,j);if(!t)return null;let n=0;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)if(treeAt(i+a,j+b))n++;const r=rnd(i,j);o.t=t;o.x=(i+.2+.6*r)*TC;o.z=(j+.2+.6*rnd(j,i+99))*TC;o.h=(n<4?6:n<7?9:12)+rnd(i*3,j)*(n<7?3.5:6);o.r=r;o.n=n;return o}
// ---------- grass blades around the rider, only where the aerial shows green ground
export class Grass{
  constructor(scene,far,n){this.n=n;const S=1980,c=cv(S,S),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(far,0,0,S,S);const d=x.getImageData(0,0,S,S).data,m=this.m=new Uint8Array(S*S);
    x.fillStyle='#000';x.fillRect(0,0,S,S);x.scale(.5,.5);x.strokeStyle='#fff';x.fillStyle='#fff';for(const r of roads){x.lineWidth=r.w+(SARI&&r.cls==='A'?SHAH?6:9:SHAH?4.2:2.6);x.beginPath();r.p.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.stroke()}if(SARI)SX.yards(x,()=>x.fill());for(const b of blds){x.beginPath();for(let i=0;i<b[3].length;i+=2)i?x.lineTo(b[3][i],b[3][i+1]):x.moveTo(b[3][i],b[3][i+1]);x.fill()}
    const e=x.getImageData(0,0,S,S).data;for(let i=0;i<S*S;i++){const r=d[i*4],g=d[i*4+1],b=d[i*4+2];if(!e[i*4]&&g>b+9&&g>r-5&&r+g+b<450&&r+g+b>190)m[i]=1}
    const P=[],Nn=[],C=[];for(let k=0;k<16;k++){const a=rnd(k,1)*6.28,r=rnd(k,2)*.34,X=Math.cos(a)*r,Z=Math.sin(a)*r,h=.05+rnd(k,3)*.08,t=rnd(k,4)*6.28,w=.0065,l=.05;const cx=Math.cos(t),sz=Math.sin(t);for(const [u,y,q] of[[-w,0,.8],[w,0,.8],[0,h,1.25]]){P.push(X+cx*u+(y?sz*l:0),y,Z+sz*u+(y?cx*l:0));Nn.push(0,1,0);C.push(q,q,q)}}
    const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));this.i=new THREE.InstancedMesh(g,leafy(new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:1,envMapIntensity:.3}),.8),n);this.i.layers.set(1);this.i.frustumCulled=false;this.i.count=0;this.i.receiveShadow=true;this.i.setColorAt(0,new THREE.Color);scene.add(this.i)}
  update(x,z,force){if(!force&&this.l&&Math.hypot(x-this.l[0],z-this.l[1])<2.5)return;this.l=[x,z];const G=.4,R=Math.sqrt(this.n/3.1)*G,a=Math.floor(x/G),b=Math.floor(z/G),q=Math.ceil(R/G),M=new THREE.Matrix4,c=new THREE.Color;let k=0;
    for(let j=-q;j<=q;j++)for(let i=-q;i<=q;i++){if(i*i+j*j>q*q||k>=this.n)continue;const u=a+i,v=b+j,r=rnd(u,v),X=(u+r)*G,Z=(v+rnd(v,u))*G;if(X<0||Z<0||X>=SIZE||Z>=SIZE||!this.m[((Z/2)|0)*1980+((X/2)|0)]||paved(X,Z))continue;const s=(.7+r*.8)*Math.min(1,(1-Math.hypot(i,j)/q)*4);M.makeRotationY(r*40);M.scale(new THREE.Vector3(s,s,s));M.setPosition(X,heightAt(X,Z)-.01,Z);this.i.setMatrixAt(k,M);this.i.setColorAt(k,c.setRGB(.2+r*.16,.23+r*.1,.075));k++}
    this.i.count=k;this.i.instanceMatrix.needsUpdate=true;this.i.instanceColor.needsUpdate=true}
}
// ---------- signs, signals, dealers
export const signals=[],signGroups=[];
const blade=new Map;function bladeTex(n,cls){const k=n+cls;if(blade.has(k))return blade.get(k);const c=cv(512,96),x=c.getContext('2d');x.fillStyle='#0a6b3f';x.fillRect(0,0,512,96);x.strokeStyle='#fff';x.lineWidth=5;x.strokeRect(6,6,500,84);x.fillStyle='#fff';let s=54;do x.font=`700 ${s}px Overpass,Arial`;while(x.measureText(n).width>465&&(s-=2));x.textAlign='center';x.textBaseline='middle';x.fillText(n,256,52);const m=new THREE.MeshStandardMaterial({map:tex(c),roughness:.5,emissive:0xffffff,emissiveMap:null,emissiveIntensity:0});blade.set(k,m);return m}
export function signs(scene){
  const steel=new THREE.MeshStandardMaterial({color:0x9aa0a3,roughness:.4,metalness:.6}),dark=new THREE.MeshStandardMaterial({color:0x1b1d1f,roughness:.5}),pole=new THREE.CylinderGeometry(.035,.035,3.1,8),o={};
  const bg=new THREE.BoxGeometry(1.5,.28,.03),red=(()=>{const c=cv(128,128),x=c.getContext('2d');x.fillStyle='#c01722';x.beginPath();for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4;x.lineTo(64+Math.cos(a)*62,64+Math.sin(a)*62)}x.fill();x.strokeStyle='#fff';x.lineWidth=4;x.stroke();x.fillStyle='#fff';x.font='800 38px Overpass,Arial';x.textAlign='center';x.fillText('STOP',64,78);return new THREE.MeshStandardMaterial({map:tex(c),alphaTest:.5,roughness:.4})})();
  for(const n of nodes){if(n.x<20||n.z<20||n.x>SIZE-20||n.z>SIZE-20)continue;const G=new THREE.Group,q=n.r.slice().sort((a,b)=>b.w-a.w),A=q[0],B=q.find(r=>r.name!==A.name);
    if(B){const pa=project(A,n.x,n.z),pb=project(B,n.x,n.z);along(A,pa.s,0,o);const a={x:o.dx,z:o.dz};along(B,pb.s,0,o);const b={x:o.dx,z:o.dz},sd=pb.s>B.len/2?-1:1;
      let px=n.x+b.x*sd*(A.w/2+2.2)+a.x*(B.w/2+2),pz=n.z+b.z*sd*(A.w/2+2.2)+a.z*(B.w/2+2);const y=heightAt(px,pz);
      if(!n.signal){const p=new THREE.Mesh(pole,steel);p.position.set(px,y+1.55,pz);G.add(p);[[A,a,3.05],[B,b,2.75]].forEach(([r,d,h])=>{const m=new THREE.Mesh(bg,bladeTex(r.name,r.cls));m.position.set(px,y+h,pz);m.rotation.y=-Math.atan2(d.z,d.x);G.add(m)});
        if(B.cls==='R'||B.w<A.w){const s=new THREE.Mesh(new THREE.PlaneGeometry(.76,.76),red);s.position.set(px+b.x*sd*.06,y+2.2,pz+b.z*sd*.06);s.rotation.y=Math.atan2(b.x*sd,b.z*sd);const k=new THREE.Mesh(s.geometry,steel);k.position.copy(s.position).add(new THREE.Vector3(-b.x*sd*.03,0,-b.z*sd*.03));k.rotation.y=s.rotation.y+Math.PI;k.scale.setScalar(.93);G.add(s,k)}}
    }G.position.set(0,0,0);G.userData={x:n.x,z:n.z};if(G.children.length){scene.add(G);signGroups.push(G)}}
  // mast-arm signals where cross streets meet Route 50
  const groups=[],lens=new THREE.SphereGeometry(.13,10,8);
  for(const g of groups){const ns=nodes.filter(n=>n.sig===g),G=new THREE.Group;g.lamps={H:[],X:[]};
    const mast=(x,z,dx,dz,rx,rz,len,kind,name)=>{const y=heightAt(x,z),p=new THREE.Mesh(new THREE.CylinderGeometry(.13,.19,7,10),steel);p.position.set(x,y+3.5,z);const a=new THREE.Mesh(new THREE.CylinderGeometry(.07,.11,len,8),steel);a.position.set(x+rx*len/2,y+6.7,z+rz*len/2);a.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(rx,0,rz));G.add(p,a);
      for(let i=0;i<2;i++){const d=len*(i?.95:.58),b=new THREE.Mesh(new THREE.BoxGeometry(.42,1.25,.3),dark);b.position.set(x+rx*d,y+6.45,z+rz*d);b.rotation.y=Math.atan2(-dx,-dz);G.add(b);const L=['#ff2a1c','#ffb400','#17e07a'].map((c,k)=>{const m=new THREE.Mesh(lens,new THREE.MeshStandardMaterial({color:'#222',emissive:c,emissiveIntensity:0}));m.position.set(b.position.x-dx*.16,y+6.85-k*.4,b.position.z-dz*.16);G.add(m);return m.material});g.lamps[kind].push(L)}
      const s=new THREE.Mesh(new THREE.BoxGeometry(2.6,.5,.04),bladeTex(name,'S'));s.position.set(x+rx*len*.28,y+6.25,z+rz*len*.28);s.rotation.y=Math.atan2(-dx,-dz);G.add(s)};
    for(const n of ns){const h=n.r.find(r=>r.cls==='H'),c=n.r.find(r=>r.cls!=='H');along(h,project(h,n.x,n.z).s,0,o);const d={x:o.dx,z:o.dz},r={x:-d.z,z:d.x};along(c,project(c,n.x,n.z).s,0,o);let e={x:o.dx,z:o.dz};
      // highway signal: far right corner, arm over lanes
      mast(n.x+d.x*(c.w/2+4)+r.x*(h.w/2+2),n.z+d.z*(c.w/2+4)+r.z*(h.w/2+2),d.x,d.z,-r.x,-r.z,10,'H',c.name);
      const s=(e.x*r.x+e.z*r.z)>0?1:-1;// direction out across this carriageway's right side
      const f={x:-e.x*s,z:-e.z*s};if(ns.length>1||1){const u={x:e.x*s,z:e.z*s},w={x:-u.z,z:u.x};mast(n.x+u.x*(h.w/2+4)+w.x*(c.w/2+1.6),n.z+u.z*(h.w/2+4)+w.z*(c.w/2+1.6),u.x,u.z,-w.x,-w.z,c.w*.72,'X',h.name.replace('Lee Jackson Memorial Hwy','US 50 Lee Jackson Hwy'))}}
    G.userData={x:g.x,z:g.z,far:420};scene.add(G);signGroups.push(G);signals.push(g)}
}
export function sigState(g,t){const T=(t+g.t)%52;return{H:T<26?2:T<29.5?1:0,X:T>=31&&T<46?2:T>=46&&T<49.5?1:0}}
export const dealers=[];
const DC=['#0b3c8c','#b3161b','#12472f','#1d1d1f','#8c1d2f','#155e75','#7a3b00','#26326b','#9a1010','#0f5132','#123a73','#a11225'];
// Cub Run Business Center walls: V = 25284 (cream and white panels, aqua and blue insets), A = 25280 (white panels, pale blue band); 32 m
function cubRun(kind){const W=2048,H=560,c=cv(W,H),x=c.getContext('2d'),e=cv(W,H),y=e.getContext('2d'),Hm=8.4,k=W/32,q=H/Hm,R=(X,Y,w,h,f,g=x)=>{g.fillStyle=f;g.fillRect(X*k,H-(Y+h)*q,w*k,h*q)};y.fillRect(0,0,W,H);
  const gl=(X,Y,w,h,n,fr='#d5d9da',lit=1)=>{if(plain)return;R(X-.08,Y-.08,w+.16,h+.16,fr);for(let i=0;i<n;i++){const a=X+w*i/n+.03,b=w/n-.06;R(a,Y,b,h,kind==='V'?'#1d5360':'#28413f');if(refl){x.globalAlpha=.55;x.drawImage(refl,30+i*60,0,240,130,a*k,H-(Y+h)*q,b*k,h*q);x.globalAlpha=1}const G=x.createLinearGradient(0,H-(Y+h)*q,0,H-Y*q);G.addColorStop(0,kind==='V'?'rgba(120,190,205,.6)':'rgba(185,212,206,.6)');G.addColorStop(1,'rgba(40,70,70,.2)');x.fillStyle=G;x.fillRect(a*k,H-(Y+h)*q,b*k,h*q);if(lit)R(a,Y,b,h,'#7a6330',y)}};
  if(kind==='V'){R(0,0,32,Hm,'#eceae2');R(8,0,12,Hm,'#e9dfc6');R(0,3.55,32,.75,'#aeb8c2');R(0,Hm-.3,32,.3,'#9db7d2');for(const X of[7.1,20.2,29.4])for(const Y of[1.9,3.4,5,6.6])R(X,Y,.8,.8,'#9fbce0');for(const X of[1,21.5])for(const Y of[4.7])R(X,Y,5.4,1.5,'#b3dcd8');for(let i=0;i<=8;i++)R(i*4,0,.05,Hm,'#aaa699');for(const Y of[1.8,3.5,4.35,5.6,6.9])R(0,Y,32,.035,'#b8b4a8');gl(.9,.1,5.4,2.9,3);gl(9.2,.1,4.4,2.9,3);gl(14.9,.1,4.4,2.9,3);gl(21.6,.1,4.4,2.9,3);if(!plain){R(27,0,1.1,2.3,'#7d8a92');R(28.6,0,3,3.4,'#79b7bd');for(let i=0;i<7;i++)R(28.6,i*.5,3,.03,'#5f9aa0')}}
  else{R(0,0,32,Hm,'#f0f1ef');R(0,4.6,32,1.5,'#cfdde6');for(let i=0;i<=8;i++)R(i*4,0,.05,Hm,'#aeb1b0');for(const Y of[3.4,4.6,6.1,7.4])R(0,Y,32,.035,'#b5b8b7');R(0,0,32,.7,'#bfc2c1');gl(1,.75,4.4,2.4,3);gl(7,.75,5.6,2.4,4);for(const X of[14.6,20]){if(plain)continue;R(X-.1,0,3.9,3.6,'#c3c7c8');for(let j=0;j<4;j++)gl(X+.1,.12+j*.87,3.5,.72,4,'#c3c7c8')}gl(25,.75,5.6,2.4,4)}
  for(let i=0;i<70;i++){const X=rnd(i,1)*W,l=(.2+rnd(i,2))*H*.5,g=x.createLinearGradient(0,0,0,l);g.addColorStop(0,`rgba(80,78,70,${.09*rnd(i,3)})`);g.addColorStop(1,'rgba(80,78,70,0)');x.fillStyle=g;x.fillRect(X,0,2+rnd(i,4)*16,l)}
  const G=x.createLinearGradient(0,H*.86,0,H);G.addColorStop(0,'rgba(50,44,36,0)');G.addColorStop(1,'rgba(50,44,36,.28)');x.fillStyle=G;x.fillRect(0,0,W,H);return[tex(c,1),tex(e,1)]}
export async function buildDealers(scene){
  const put=(name,x,z,nx,nz)=>{const G=new THREE.Group;
    return G};
  for(const [name,addr,x,z,nx,nz] of map.dealers)dealers.push({name,addr,x,z,nx,nz,px:x+nx*8,pz:z+nz*8,col:'#ff5a3c',G:put(name,x,z,nx,nz)});
  if(SARI)dealers.forEach(SX.door);else tower(scene)}
// 25280: glass corner towers of AutoHeaven (road corner) and Carvault (lot corner)
function tower(scene){const g=new THREE.Group;scene.add(g);for(const [name,cx,cz,ang] of[['AutoHeaven',1524.5,452,0],['Carvault',1552,433.5,1]]){const D=dealers.find(d=>d.name.startsWith(name)),w=6.4,y=heightAt(cx+D.nx*3,cz+D.nz*3)-.1,H=9.7,tx2=-D.nz,tz2=D.nx,sg=Math.sign((D.x-cx)*tx2+(D.z-cz)*tz2);
    const mk=(sign)=>{const W=768,Hh=1164,c=cv(W,Hh),x=c.getContext('2d'),e=cv(W,Hh),q=e.getContext('2d'),k=W/w,R=(X,Y,a,b,f,t=x)=>{t.fillStyle=f;t.fillRect(X*k,Hh-(Y+b)*k,a*k,b*k)};q.fillRect(0,0,W,Hh);R(0,0,w,H,name==='Carvault'?'#8e949c':'#eceeed');for(const Y of[8.2,9.1])R(0,Y,w,.04,'#a9adae');R(.35,0,w-.7,7.6,'#c9cdcf');const cols=[.42,2.28,4.14],rows=[[.08,2.2],[2.42,1.1],[3.62,1.9],[5.62,1.9]];for(const X of cols)for(const [Y,h] of rows){R(X,Y,1.78,h,'#152029');if(refl){x.globalAlpha=.75;x.drawImage(refl,30+X*40,0,280,h*90,X*k,Hh-(Y+h)*k,1.78*k,h*k);x.globalAlpha=1}const G=x.createLinearGradient(0,0,0,Hh);G.addColorStop(.1,'rgba(150,185,215,.62)');G.addColorStop(.75,'rgba(90,118,138,.35)');G.addColorStop(1,'rgba(40,52,60,.15)');x.fillStyle=G;x.fillRect(X*k,Hh-(Y+h)*k,1.78*k,h*k);R(X,Y,1.78,h,'#6f5a2c',q)}
      R(3.12,.08,.06,2.2,'#c9cdcf');R(2.95,1,.05,.55,'#dfe2e3');R(3.3,1,.05,.55,'#dfe2e3');const T=(t,X,Y,h,f,mw,g2=x,ft='italic 800')=>{g2.textAlign='center';g2.textBaseline='middle';let s=h*k*1.35;do g2.font=`${ft} ${s}px Overpass,Arial`;while(g2.measureText(t).width>mw*k&&(s-=2));g2.fillStyle=f;g2.fillText(t,X*k,Hh-Y*k)};
      if(sign){if(name==='Carvault'){x.shadowColor='#2f6bff';x.shadowBlur=14;T('CARVAULT',3.2,8.62,.72,'#f2f6ff',5.4,x,'800');x.shadowBlur=0;q.shadowColor='#2f6bff';q.shadowBlur=26;T('CARVAULT',3.2,8.62,.72,'#dfe8ff',5.4,q,'800')}else{T('100',3.2,2.95,.42,'#f4f4f2',1.4);T('AUTOHEAVEN',3.2,8.62,.6,'#1c2430',5.4,x,'800')}}
      const m=new THREE.MeshStandardMaterial({map:tex(c),emissiveMap:tex(e),emissive:0xffffff,emissiveIntensity:0,roughness:.32,envMapIntensity:.8});night.push(m);return m};
    const side=new THREE.MeshStandardMaterial({color:name==='Carvault'?0x8e949c:0xe6e8e7,roughness:.8}),b=new THREE.Mesh(new THREE.BoxGeometry(w,H,w),[side,side,side,side,side,side]),front=mk(1),end=mk(name==='Carvault');
    const O=.3,ix=cx+tx2*sg*(w/2-O)-D.nx*(w/2-O),iz=cz+tz2*sg*(w/2-O)-D.nz*(w/2-O);b.material[4]=front;b.material[sg>0?1:0]=end;b.position.set(ix,y+H/2,iz);b.rotation.y=Math.atan2(D.nx,D.nz);b.castShadow=b.receiveShadow=true;g.add(b)}}

