// Photographed surfaces: wall materials at real scale, shopfronts, windows, doors, leaves, road and earth
import * as THREE from 'three';
const small=Math.min(innerWidth,innerHeight)<560;
export const P={},U={gd:{value:null},ga:{value:null}};
const WALL=['mud','brick','rubble','crazy','block','trav','stucco','shop0','shop1','shop2','shop3','shop4','shop5','shop6','shop7'];
const img=(k,f)=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>{P[k]=i;ok()};i.onerror=()=>no(Error(f));i.src='p/'+f});
const tx=(f,s=true)=>new Promise((ok,no)=>new THREE.TextureLoader().load('p/'+f,t=>{if(s)t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;ok(t)},undefined,()=>no(Error(f))));
export async function load(iran,leaves){const j=[tx('asphalt.jpg').then(t=>U.ga.value=t),tx('dirt.jpg').then(t=>U.gd.value=t)];if(iran){for(const k of WALL)j.push(img(k,k+'.jpg'));j.push(img('win','win.jpg'),img('door','door.jpg'));for(const k of leaves)j.push(img('lf_'+k,`lf_${k}.webp`))}await Promise.all(j)}
let A;function array(){if(A)return A;const S=small?256:512,D=new Uint8Array(S*S*4*WALL.length),c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';WALL.forEach((k,l)=>{x.setTransform(1,0,0,-1,0,S);x.drawImage(P[k],0,0,S,S);D.set(x.getImageData(0,0,S,S).data,l*S*S*4)});c.width=0;
  const t=A=new THREE.DataArrayTexture(D,S,S,WALL.length);t.format=THREE.RGBAFormat;t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;t.onUpdate=()=>{t.image.data=null;t.onUpdate=null};return t}
export const TILE={mud:2.6,brick:2.9,rubble:2.7,crazy:3,block:2.1,trav:4.6,stucco:4.2};
// 2D painters for the facade layers: a wall area gets the photo and a faint mark (22/255) in the light canvas, so the shader can swap in the sharp photo there
export const MARK='rgb(22,0,0)';
export function fill(x,y,W,H,k,q,X,Y,w,h,key,mark=true,tint){const t=TILE[key],pw=t*k,ph=t*q,px=X*k,py=H-(Y+h)*q;x.save();x.beginPath();x.rect(px,py,w*k,h*q);x.clip();for(let j=0;j*ph<h*q+ph;j++)for(let i=0;i*pw<w*k+pw;i++)x.drawImage(P[key],px+i*pw,H-Y*q-(j+1)*ph,pw+1,ph+1);if(tint){x.globalCompositeOperation='multiply';x.fillStyle=tint;x.fillRect(px,py,w*k,h*q)}x.restore();if(y){y.fillStyle=mark?MARK:'#000';y.fillRect(px,py,w*k,h*q)}}
export const cell=(x,key,i,X,Y,w,h)=>{const m=P[key],s=256;x.imageSmoothingQuality='high';x.drawImage(m,i*s+1,1,s-2,m.height-2,X,Y,w,h)};
// shader: tab[layer]=[photo, metres across, metres up, tile size, r,g,b, relief]; photo -1 keeps the painted layer, tile -1 is a row of shops
export function patch(s,tab){s.uniforms.pa={value:array()};const f=v=>Number(v).toFixed(4),n=tab.length;
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
  uniform sampler2DArray pa;float pH=0.,pM=0.,pS=0.,pE=0.;const vec4 PT[${n}]=vec4[${n}](${tab.map(t=>`vec4(${t.slice(0,4).map(f)})`)});const vec4 PC[${n}]=vec4[${n}](${tab.map(t=>`vec4(${t.slice(4,8).map(f)})`)});
  float pn(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
#define PH(a) fract(sin(dot(a,vec2(127.1,311.7)))*43758.5453)
  return mix(mix(PH(i),PH(i+vec2(1.,0.)),u.x),mix(PH(i+vec2(0.,1.)),PH(i+vec2(1.,1.)),u.x),u.y);}`)
  .replace('diffuseColor.rgb*=fT.rgb;',`{int li=int(vA.z+.5);vec4 pt=PT[li],pc=PC[li];vec3 wc=fT.rgb;if(pt.x>=0.){vec2 q=vA.xy*pt.yz;
    if(pt.w<0.){float g=q.x*.25;wc=textureGrad(pa,vec3(fract(g),vA.y,pt.x+mod(floor(g),8.)),vec2(dFdx(g),dFdx(vA.y)),vec2(dFdy(g),dFdy(vA.y))).rgb*pc.rgb;float cl=mod(floor(g),8.);vec2 b2=step(vec2(.12,.05),vec2(fract(g),vA.y))*step(vec2(fract(g),vA.y),vec2(.88,.72));pS=1.;pE=cl==2.?0.:b2.x*b2.y*.55;pH=0.;}
    else{pM=smoothstep(.035,.07,fT.a)*(1.-smoothstep(.12,.2,fT.a));vec2 u=q/pt.w;vec3 a=textureGrad(pa,vec3(u,pt.x),dFdx(u),dFdy(u)).rgb;pH=dot(a,vec3(.33))*pc.w*pM;float v=pn(q*.37)*.6+pn(q*1.3+4.)*.4;wc=mix(fT.rgb,a*pc.rgb*(.86+.28*v),pM);}}
    diffuseColor.rgb*=wc;}`).replace('totalEmissiveRadiance*=fT.a*(fT.rgb','totalEmissiveRadiance*=mix(max(0.,fT.a-.16)*1.19,pE,pS)*(diffuseColor.rgb')}

// which shopfront suits a sign: 0 grocery 1 nuts and fruit 2 closed shutter 3 bakery 4 clothes 5 pharmacy, electronics 6 bank, office 7 restaurant
const KIND=[[5,/داروخانه|درمانگاه|بیمارستان|موبایل|کامپیوتر|عینک|لوازم خانگی|لوستر/],[6,/بانک|پست |اداره|شهرداری|بخشداری|هتل|املاک|سینما|بیمه|دبستان|کتابخانه|ایستگاه|ساختمان|مجتمع|عمارت|پاساژ|ویلا/],[7,/رستوران|کباب|فست|فود|کافه|چایخانه|قهوه|پیتزا|ساندویچ|جوجه|بستنی|آیس|آبمیوه|برگر|طباخ|شب|حلیم|آش/],[3,/نان|قناد|شیرینی|کلوچه/],[1,/گردو|خشکبار|آجیل|عطاری|لواشک|عسل|برنج|چای|زیتون|میوه|تره|بازار|سوغات/],[4,/پوشاک|کفش|مانتو|کیف|خیاط|خشکشویی|پرده|فرش|آرایشگاه|طلا|ساعت|نوشت|کتاب|تحریر|گل|اسباب|مبل|عطر/],[2,/تعمیر|یراق|یدکی|ابزار|باتری|لاستیک|روغن/]];
export const kindOf=t=>{for(const [k,r] of KIND)if(r.test(t))return k;return 0};
