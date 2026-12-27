// Surface, light and air effects: contact-hardening shadows, noise-driven normal and roughness maps, subsurface light, planar reflections, particles
import * as THREE from 'three';
import * as W from './world.js';
const V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const U={nW:{value:null},nR:{value:null},nF:{value:null},rT:{value:null},rM:{value:new THREE.Matrix4},rP:{value:new THREE.Vector4(0,1,0,0)},rOn:{value:0},tm:{value:0}};
export const load=async()=>{const [a,b,c,d]=await Promise.all([W.loadTex('n_wall.webp',false),W.loadTex('n_road.webp',false),W.loadTex('noise.webp',false),W.loadTex('sky.webp',false,false)]);U.nW.value=a;U.nR.value=b;U.nF.value=c;d.wrapS=THREE.RepeatWrapping;d.generateMipmaps=false;d.minFilter=THREE.LinearFilter;return d};
// ---------- soft shadows: look for what blocks the sun, then blur by how far away it is (crisp at the feet, soft under a tree)
export function softShadows(block,taps,span){const k='shadowmap_pars_fragment',C=THREE.ShaderChunk,s=C[k],a=s.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'),b=s.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )');if(a<0||b<0)return;
  C[k]=s.slice(0,a)+`#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
      vec2 tx=1./shadowMapSize;float rr=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853,bs=0.,bn=0.;const float M=${(1/span).toFixed(6)};
      for(int i=0;i<${block};i++){float q=sqrt((float(i)+.5)/${block}.),g=rr+float(i)*2.3999632;float z=unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy+vec2(cos(g),sin(g))*q*.42*M));if(z<shadowCoord.z-.00004){bs+=z;bn+=1.;}}
      {float w=max(tx.x*1.15,bn>0.?clamp((shadowCoord.z-bs/bn)*619.*.034,.0,.55)*M:0.);shadow=0.;
      for(int i=0;i<${taps};i++){float q=sqrt((float(i)+.5)/${taps}.),g=rr+float(i)*2.3999632;vec2 u=(shadowCoord.xy+vec2(cos(g),sin(g))*q*w)*shadowMapSize-.5,f=fract(u);u=(floor(u)+.5)*tx;
        shadow+=mix(mix(texture2DCompare(shadowMap,u,shadowCoord.z),texture2DCompare(shadowMap,u+vec2(tx.x,0.),shadowCoord.z),f.x),mix(texture2DCompare(shadowMap,u+vec2(0.,tx.y),shadowCoord.z),texture2DCompare(shadowMap,u+tx,shadowCoord.z),f.x),f.y);}
      shadow/=${taps}.;}
    `+s.slice(b)}
// ---------- material patches. Each keeps whatever the material already did and gets its own program key.
const wrap=(m,tag,fn)=>{const f=m.onBeforeCompile,k=m.customProgramCacheKey.bind(m);const key=k()+tag;m.onBeforeCompile=(s,r)=>{f.call(m,s,r);fn(s)};m.customProgramCacheKey=()=>key;m.userData.fx=(m.userData.fx||'')+tag;return m};
// walls, brick, concrete, stone: weathering from procedural noise, a real normal map up close, roughness that varies, glass that shines
export const surf=(m,o={})=>wrap(m,'sf'+(o.win?1:0)+(o.str??1),s=>{Object.assign(s.uniforms,{nW:U.nW,nF:U.nF});
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vSw;').replace('#include <begin_vertex>','#include <begin_vertex>\nvSw=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vSw;uniform sampler2D nW,nF;vec3 sN=vec3(0.,0.,.62),sT=vec3(1.,0.,0.),sB=vec3(0.,1.,0.);float sF=0.,sG=0.,sR=0.;')
  .replace('#include <map_fragment>',`#include <map_fragment>
  {vec3 g=cross(dFdx(vSw),dFdy(vSw));float gl=length(g);g=gl>1e-12?g/gl:vec3(0.,1.,0.);bool fl=abs(g.y)>.6;vec2 h=normalize(vec2(-g.z,g.x)+1e-5);if(fl){sB=vec3(0.,0.,1.);}else sT=vec3(h.x,0.,h.y);vec2 u=fl?vSw.xz:vec2(dot(vSw.xz,h),vSw.y);
   float d=distance(vSw,cameraPosition);sF=1.-smoothstep(7.,42.,d);vec3 a=texture2D(nF,u*.037).rgb,b=texture2D(nF,u*.19+.3).rgb;sN=texture2D(nW,u*.75).rgb;
   ${o.win?'{vec3 c=diffuseColor.rgb;float l=dot(c,vec3(.3,.6,.1));sG=smoothstep(.0,.02,max(c.b,c.g)-c.r*1.02)*(1.-smoothstep(.16,.30,l));}':''}
   float w=(.86+.2*a.r+.10*b.g);if(!fl){float st=texture2D(nF,vec2(u.x*.31,u.y*.017)).b;w*=1.-.17*smoothstep(.52,.78,st)*(.4+a.g);}
   diffuseColor.rgb*=mix(w*mix(1.,.93+.14*sN.b/.62,sF),1.,sG);sR=(sN.b-.62)*.8*sF+(a.g-.5)*.34;}`)
  .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(clamp(roughnessFactor+sR,.12,1.),.09,sG);')
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>\nnormal=normalize(normal+(viewMatrix*vec4((sT*(sN.x*2.-1.)+sB*(sN.y*2.-1.))*${(.62*(o.str??1)).toFixed(3)}*sF*(1.-sG),0.)).xyz);`)});
// skin: light wraps past the shadow line and comes out red; thin parts glow a little when the sun is behind them
export const skin=(m,all)=>wrap(m,'ss'+(all?1:0),s=>{s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_begin>',`#include <lights_fragment_begin>
  #if NUM_DIR_LIGHTS > 0
  {vec3 c=diffuseColor.rgb;float mk=${all?'1.':'smoothstep(.03,.12,c.r-c.g)*smoothstep(.004,.03,c.g-c.b)*smoothstep(.05,.14,c.r)'};float nl=dot(normal,directLight.direction),w=clamp((nl+.5)/1.5,0.,1.);w=max(0.,w*w-clamp(nl,0.,1.)*.55);
   vec3 un=directionalLights[0].color,lt=un*.16+directLight.color*.62;float bk=pow(clamp(dot(geometryViewDir,-normalize(directLight.direction+normal*.35)),0.,1.),3.);
   reflectedLight.directDiffuse+=mk*c*RECIPROCAL_PI*lt*(w*1.5*vec3(1.,.36,.2)+bk*.9*vec3(1.,.28,.12));}
  #endif`)});
// leaves and grass: sunlight shines through from behind
export const leafy=(m,k=1)=>wrap(m,'lf'+k,s=>{s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_begin>',`#include <lights_fragment_begin>
  #if NUM_DIR_LIGHTS > 0
  {float b=pow(clamp(dot(geometryViewDir,-directLight.direction),0.,1.),5.);reflectedLight.directDiffuse+=diffuseColor.rgb*RECIPROCAL_PI*directLight.color*(b*1.7+.16)*${k.toFixed(2)}*vec3(1.15,.95,.5);}
  #endif`)});
// find every rough, solid, unpatched surface in the town and weather it
export function weather(scene,skip){const seen=new Set;let n=0;scene.traverse(o=>{if(!o.isMesh||o.isSkinnedMesh||o.isInstancedMesh)return;for(let p=o;p;p=p.parent)if(p===skip)return;for(const m of Array.isArray(o.material)?o.material:[o.material]){if(seen.has(m))continue;seen.add(m);if(m.type!=='MeshStandardMaterial'||m.userData.fx||m.transparent||m.alphaTest||m.metalness>.25||m.roughness<.78||m.normalMap||m.onBeforeCompile!==THREE.Material.prototype.onBeforeCompile)continue;if(m.vertexColors&&!m.map)continue;surf(m,{win:!!m.emissiveMap,str:m.bumpMap?.7:1});n++}});return n}
// ---------- planar reflection: the street seen from below the ground, mirrored about the road under the rider
export class Planar{constructor(k){this.k=k;this.c=new THREE.PerspectiveCamera;this.pl=new THREE.Plane;this.n=V3(0,1,0);this.o=V3();this.v=V3();this.t=V3();this.q=new THREE.Vector4;this.cp=new THREE.Vector4;this.f=0;this.rt=null}
  size(w,h){this.rt?.dispose();this.rt=null;if(!this.k)return;this.rt=new THREE.WebGLRenderTarget(Math.max(2,w*this.k|0),Math.max(2,h*this.k|0),{type:THREE.HalfFloatType,samples:0});U.rT.value=this.rt.texture}
  off(){this.k=0;this.rt?.dispose();this.rt=null;U.rT.value=null;U.rOn.value=0}
  render(R,scene,cam,P,every){if(!this.rt)return;if(this.f++%every)return;const e=5,H=W.heightAt,n=this.n.set(H(P.x-e,P.z)-H(P.x+e,P.z),2*e,H(P.x,P.z-e)-H(P.x,P.z+e)).normalize(),o=this.o.set(P.x,P.y-.005,P.z),c=this.c;cam.updateMatrixWorld();
    const mir=(v,pt)=>{const d=(v.x-(pt?o.x:0))*n.x+(v.y-(pt?o.y:0))*n.y+(v.z-(pt?o.z:0))*n.z;return v.addScaledVector(n,-2*d)};const cp=this.v.setFromMatrixPosition(cam.matrixWorld);if((cp.x-o.x)*n.x+(cp.y-o.y)*n.y+(cp.z-o.z)*n.z<.05)return;
    const e4=cam.matrixWorld.elements,look=this.t.set(cp.x-e4[8],cp.y-e4[9],cp.z-e4[10]);c.position.copy(mir(cp,1));mir(look,1);c.up.set(e4[4],e4[5],e4[6]);mir(c.up,0);c.lookAt(look);c.near=cam.near;c.far=cam.far;c.projectionMatrix.copy(cam.projectionMatrix);c.updateMatrixWorld();
    U.rM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);U.rP.value.set(n.x,n.y,n.z,-n.dot(o));
    // keep only what stands above the road (oblique near plane)
    const pl=this.pl.setFromNormalAndCoplanarPoint(n,o).applyMatrix4(c.matrixWorldInverse),q=this.q,k=this.cp.set(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant),p=c.projectionMatrix.elements;q.x=(Math.sign(k.x)+p[8])/p[0];q.y=(Math.sign(k.y)+p[9])/p[5];q.z=-1;q.w=(1+p[10])/p[14];k.multiplyScalar(2/k.dot(q));p[2]=k.x;p[6]=k.y;p[10]=k.z+1;p[14]=k.w;c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    const A=R.shadowMap.autoUpdate,T=R.getRenderTarget();R.shadowMap.autoUpdate=false;U.rOn.value=0;U.rT.value=null;R.setRenderTarget(this.rt);R.clear();R.render(scene,c);R.setRenderTarget(T);R.shadowMap.autoUpdate=A;U.rT.value=this.rt.texture;U.rOn.value=1}}
// ---------- particles in the air: drifting leaves, dust in the sun, and what the wheels throw up
let nd=null;const noiseAt=(u,v)=>{if(!nd){const i=W.detailImg();if(!i)return 0;const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0);nd=x.getImageData(0,0,i.width,i.height)}const w=nd.width,h=nd.height,a=((u-Math.floor(u))*w)|0,b=((1-(v-Math.floor(v)))*h)|0;return nd.data[((b%h)*w+a%w)*4+2]/255};
export const puddle=(x,z)=>Math.hypot(x-1400,z-720)<800&&noiseAt(x*.0085+.17,z*.0085+.17)*.62+noiseAt((.8*x-.6*z)*.031,(.6*x+.8*z)*.031)*.38>.6;
export class Air{constructor(scene,q){const g=(n,a)=>{const b=new THREE.InstancedBufferGeometry;b.setAttribute('position',new THREE.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3));b.setIndex([0,1,2,0,2,3]);const s=new Float32Array(n*4);for(let i=0;i<s.length;i++)s[i]=Math.random();b.setAttribute('sd',new THREE.InstancedBufferAttribute(s,4));b.instanceCount=n;return b};
    this.u={t:U.tm,c:{value:V3()},g:{value:0},s:{value:V3()},sc:{value:new THREE.Color},am:{value:new THREE.Color},k:{value:1}};const add=(geo,o)=>{const m=new THREE.Mesh(geo,new THREE.ShaderMaterial({uniforms:this.u,toneMapped:false,...o}));m.frustumCulled=false;m.layers.set(1);scene.add(m);return m};
    this.leaf=add(g(q.leaf),{side:THREE.DoubleSide,vertexShader:`attribute vec4 sd;uniform float t,g;uniform vec3 c;varying vec2 v;varying vec3 n,q;varying float r;void main(){vec3 B=vec3(34.,7.5,34.);float a=t*(1.4+sd.w*2.2)+sd.x*40.;vec3 p=sd.xyz*B+vec3(t*1.5,-t*(.38+sd.w*.35),t*.7);p.xz+=vec2(sin(a*.7),cos(a*.6))*.55;vec3 o=vec3(c.x,g+B.y*.5,c.z);p=mod(p-o+B*.5,B)-B*.5+o;
        float s=.035+.03*sd.x,x=a*1.3,y=a*.9;vec3 l=vec3(position.x*s,position.y*s*1.5,.18*s*position.x*position.x*4.);l.yz=mat2(cos(x),-sin(x),sin(x),cos(x))*l.yz;l.xz=mat2(cos(y),-sin(y),sin(y),cos(y))*l.xz;n=vec3(0.,0.,1.);n.yz=mat2(cos(x),-sin(x),sin(x),cos(x))*n.yz;n.xz=mat2(cos(y),-sin(y),sin(y),cos(y))*n.xz;v=position.xy;r=sd.x;p+=l;q=p;vec4 e=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*e;if(-e.z<.7)gl_Position=vec4(2.,2.,2.,1.);}`,
      fragmentShader:`uniform vec3 s,sc,am;varying vec2 v;varying vec3 n,q;varying float r;void main(){vec2 u=v*2.;float w=.62*(1.-u.y*u.y)*(1.+.25*sin(u.y*14.));if(abs(u.x)>w)discard;vec3 b=mix(vec3(.42,.17,.05),r>.6?vec3(.55,.36,.08):vec3(.28,.12,.05),fract(r*7.));b*=1.-.35*smoothstep(.08,.0,abs(u.x));vec3 V=normalize(cameraPosition-q);float d=abs(dot(n,s)),k=pow(max(0.,dot(V,-s)),4.);gl_FragColor=vec4(b*(am+sc*(d*.32+k*.9)),1.);}`});
    this.mote=add(g(q.mote),{transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:`attribute vec4 sd;uniform float t,g,k;uniform vec3 c,s;varying vec2 v;varying float a;void main(){vec3 B=vec3(15.,5.,15.);vec3 p=sd.xyz*B+vec3(t*.35+sin(t*.6+sd.w*30.)*.35,sin(t*.4+sd.x*30.)*.3,t*.2+cos(t*.5+sd.y*30.)*.35);vec3 o=vec3(c.x,g+B.y*.5,c.z);p=mod(p-o+B*.5,B)-B*.5+o;vec4 e=viewMatrix*vec4(p,1.);float D=-e.z;vec3 V=normalize(p-cameraPosition);float f=pow(max(0.,dot(V,s)),3.);a=k*(.05+f*1.1)*smoothstep(.5,1.6,D)*(1.-smoothstep(5.,8.,D))*(.45+.55*sin(t*2.+sd.w*60.));e.xy+=position.xy*(.007+.012*sd.w*sd.w);v=position.xy;gl_Position=projectionMatrix*e;}`,fragmentShader:`uniform vec3 sc;varying vec2 v;varying float a;void main(){float r=length(v)*2.;gl_FragColor=vec4(sc*max(0.,a)*pow(max(0.,1.-r),1.6),1.);}`});
    const n=this.n=q.spray,s=g(n);this.A=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4);this.B=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4);for(const a of[this.A,this.B])a.usage=THREE.DynamicDrawUsage;s.setAttribute('iA',this.A);s.setAttribute('iB',this.B);s.instanceCount=0;this.sp=s;
    this.spm=add(s,{transparent:true,depthWrite:false,vertexShader:'attribute vec4 iA,iB;varying vec2 v;varying vec4 k;void main(){vec4 e=viewMatrix*vec4(iA.xyz,1.);e.xy+=position.xy*iA.w;v=position.xy;k=iB;gl_Position=projectionMatrix*e;}',fragmentShader:'uniform vec3 sc,am;varying vec2 v;varying vec4 k;void main(){float r=length(v)*2.;float a=k.a*pow(max(0.,1.-r),1.3);if(a<.004)discard;gl_FragColor=vec4(k.rgb*(am+sc*.3),a);}'});
    this.p=Array.from({length:n},()=>({a:9,l:1,x:0,y:0,z:0,vx:0,vy:0,vz:0,s:0,g:0,o:0,c:[1,1,1],w:0}));this.i=0;this.e=0}
  light(sd,sun,si,amb,day){this.u.s.value.copy(sd);this.u.sc.value.copy(sun).multiplyScalar(si/3.14);this.u.am.value.set(amb);this.u.k.value=day}
  emit(x,y,z,vx,vy,vz,s,l,g,o,c,w=0){const u=this.p[this.i++%this.n];Object.assign(u,{a:0,l,x,y,z,vx,vy,vz,s,g,o,c,w})}
  tick(T,dt,P,cam,off,paved){U.tm.value=T%4000;this.u.c.value.copy(cam.position);this.u.g.value=P.y;const v=Math.abs(P.v),s=Math.sin(P.a),c=Math.cos(P.a),R=()=>Math.random()-.5;
    if(v>1.5){const wet=(!off||paved)&&puddle(P.x,P.z),grass=off&&!paved;this.e+=dt*(wet?26+v*9:grass?v*3.2:v>7?v*.6:0);while(this.e>1){this.e-=1;const f=Math.random()<.35?.5:-.66,x=P.x+s*f+c*R()*.1,z=P.z+c*f-s*R()*.1,k=Math.min(1,v/10),sd=R()*2;
      if(wet){if(Math.random()<.78)this.emit(x,P.y+.03,z,c*sd*(.7+k*1.5)+s*v*.22+R()*.5,.7+Math.random()*(1+k*1.7),-s*sd*(.7+k*1.5)+c*v*.22+R()*.5,.014+Math.random()*.022,.55,9.8,.8,[.82,.88,.95]);else this.emit(x,P.y+.08,z,c*sd*.7+s*v*.35,.35,-s*sd*.7+c*v*.35,.16,.5,.6,.13,[.8,.85,.9],1.1)}
      else if(grass){if(Math.random()<.6)this.emit(x,P.y+.04,z,R()*1.1+s*v*.2,.6+Math.random()*1.2,R()*1.1+c*v*.2,.012+Math.random()*.014,.6,9,.95,Math.random()<.6?[.3,.33,.1]:[.36,.25,.13]);else this.emit(x,P.y+.1,z,R()*.4+s*v*.25,.25,R()*.4+c*v*.25,.2,1.1,-.05,.10,[.55,.47,.36],.55)}
      else this.emit(x,P.y+.06,z,R()*.3+s*v*.2,.16,R()*.3+c*v*.2,.16,.9,-.05,.045,[.6,.57,.52],.6)}}
    else this.e=0;let n=0;const A=this.A.array,B=this.B.array;for(const u of this.p){if(u.a>=u.l)continue;u.a+=dt;const k=u.a/u.l;if(k>=1)continue;u.vy-=u.g*dt;const d=Math.exp(-dt*(u.w?2.2:.6));u.vx*=d;u.vz*=d;u.x+=u.vx*dt;u.y+=u.vy*dt;u.z+=u.vz*dt;if(u.y<P.y-.02&&u.g>1){u.a=u.l;continue}const q=n*4;A[q]=u.x;A[q+1]=u.y;A[q+2]=u.z;A[q+3]=u.s+u.w*u.a;B[q]=u.c[0];B[q+1]=u.c[1];B[q+2]=u.c[2];B[q+3]=u.o*Math.min(1,k*8+.3)*(1-k);n++}
    this.sp.instanceCount=n;this.spm.visible=n>0;if(n)this.A.needsUpdate=this.B.needsUpdate=true}}
