// Cinematic pipeline: HDR multisampled render -> ambient occlusion -> volumetric sun and headlight -> bloom -> motion blur -> film tonemap, colour grade, sharpen, vignette
import * as THREE from 'three';
const VS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',U=v=>({value:v}),M=(u,f)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:'varying vec2 v;\n'+f,depthTest:false,depthWrite:false,toneMapped:false});
const OK='vec3 ok(vec3 c){return(c.r>=0.&&c.g>=0.&&c.b>=0.&&c.r+c.g+c.b<9e3)?c:vec3(0.);}',IGN='float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}';
// shadow tint, highlight tint, saturation, contrast, vignette for morning, afternoon, sunset, night
const GR=[[[-.004,.004,.014],[1.02,1.003,.975],1.10,.30,.46],[[-.006,.004,.016],[1.03,1.003,.965],1.12,.32,.48],[[-.006,.005,.024],[1.05,.995,.94],1.10,.28,.52],[[-.008,.006,.030],[.97,1.0,1.06],1.05,.20,.62]];
export class Post{
  constructor(R,q){this.R=R;this.q=q;this.s=new THREE.Scene;this.c=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.m=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.m.frustumCulled=false;this.s.add(this.m);this.pv=new THREE.Matrix4;this.t4=new THREE.Matrix4;this.lp=new THREE.Vector3(1e9,0,0);this.lt=0;this.v3=new THREE.Vector3;this.v4=new THREE.Vector3;
    if(q.ao)this.ao=M({d:U(null),pi:U(new THREE.Matrix4),p:U(new THREE.Matrix4),px:U(new THREE.Vector2)},`uniform sampler2D d;uniform mat4 pi,p;uniform vec2 px;${IGN}
      vec3 P(vec2 u){u=(floor(u*2./px)+.5)*px*.5;vec4 q=pi*vec4(vec3(u,texture2D(d,u).r)*2.-1.,1.);return q.xyz/q.w;}
      void main(){float z=texture2D(d,v).r;if(z>=.99999){gl_FragColor=vec4(1.,99.,0.,1.);return;}vec3 o=P(v),r=P(v+vec2(px.x,0.)),l=P(v-vec2(px.x,0.)),t=P(v+vec2(0.,px.y)),b=P(v-vec2(0.,px.y));
        vec3 dx=abs(r.z-o.z)<abs(o.z-l.z)?r-o:o-l,dy=abs(t.z-o.z)<abs(o.z-b.z)?t-o:o-b,cr=cross(dx,dy);float cl=dot(cr,cr);vec3 n=cl>1e-20?cr*inversesqrt(cl):vec3(0.,0.,1.);
        // two reaches at once: tight contact creases and wide soft corners
        float a=ign(gl_FragCoord.xy)*6.2831,s=0.,R=clamp(1.5,.0,.3*-o.z),sr=R*p[1][1]*.5/-o.z;
        for(int i=0;i<${q.ao};i++){float k=(float(i)+.5)/${q.ao}.;k*=k*.7+.3;float g=a+float(i)*2.39996;vec2 u=v+vec2(cos(g)*px.x/px.y,sin(g))*sr*k;vec3 w=P(u)-o;float e=dot(w,w),c=dot(w,n)*inversesqrt(e+1e-5);s+=max(0.,c-.09)*max(0.,1.-e/(R*R*1.8));}
        gl_FragColor=vec4(clamp(1.-s*2.9/${q.ao}.,0.,1.),-o.z/200.,0.,1.);}`);
    this.down=M({t:U(null),px:U(new THREE.Vector2),th:U(0)},`uniform sampler2D t;uniform vec2 px;uniform float th;${OK}vec3 S(vec2 u){return min(ok(texture2D(t,u).rgb),vec3(24.));}void main(){vec3 c=S(v)*4.+S(v+px*vec2(1.,1.))+S(v+px*vec2(-1.,1.))+S(v+px*vec2(1.,-1.))+S(v-px);c/=8.;if(th>0.){c=min(c,vec3(14.));float l=max(c.r,max(c.g,c.b));c*=smoothstep(th,th*2.4,l);}gl_FragColor=vec4(c,1.);}`);
    this.up=M({t:U(null),b:U(null),px:U(new THREE.Vector2)},`uniform sampler2D t,b;uniform vec2 px;void main(){vec3 c=texture2D(t,v+px*vec2(1.,0.)).rgb+texture2D(t,v-px*vec2(1.,0.)).rgb+texture2D(t,v+px*vec2(0.,1.)).rgb+texture2D(t,v-px*vec2(0.,1.)).rgb;gl_FragColor=vec4(c*.25*.9+texture2D(b,v).rgb,1.);}`);
    // light in the air: march from the eye to the surface, asking the sun's shadow map at every step whether that bit of haze is lit
    if(q.vol){this.vo=M({d:U(null),sh:U(null),nF:U(null),iv:U(new THREE.Matrix4),sm:U(new THREE.Matrix4),cp:U(new THREE.Vector3),s:U(new THREE.Vector3),c:U(new THREE.Color),hp:U(new THREE.Vector3),hd:U(new THREE.Vector3),hk:U(0),gy:U(0),tm:U(0),on:U(1),ss:U(new THREE.Vector3)},`#include <packing>
      uniform sampler2D d,sh,nF;uniform mat4 iv,sm;uniform vec3 cp,s,c,hp,hd,ss;uniform float hk,gy,tm,on;${IGN}
      void main(){float z=texture2D(d,v).r;vec4 w=iv*vec4(vec3(v,z)*2.-1.,1.);vec3 r=w.xyz/w.w-cp;float D=length(r),L=min(D,${q.sb*1.35|0}.);r/=max(D,1e-4);float j=ign(gl_FragCoord.xy),a=0.,h=0.;
        for(int i=0;i<${q.vol};i++){float k=(float(i)+j)/${q.vol}.;k=pow(k,1.35);float wt=1.35*pow(k,.26);vec3 p=cp+r*L*k;float n=exp(-max(0.,p.y-gy)*.085)*(.45+1.1*texture2D(nF,p.xz*.021+p.y*.03+tm*.006).r);
          vec3 q=(sm*vec4(p,1.)).xyz;float lit=1.;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.&&q.z<1.)lit=step(q.z-.0006,unpackRGBAToDepth(texture2D(sh,q.xy)));a+=lit*n*wt;
          if(hk>0.){vec3 e=p-hp;float m=length(e);h+=smoothstep(.86,.985,dot(e,hd)/max(m,.01))*n*wt*smoothstep(.1,.6,m)/(1.+m*m*.05);}}
        float mu=dot(r,s),hg=.4224/pow(1.5776-1.52*mu,1.5),o=0.;
        ${q.rays?`{vec2 k=(ss.xy-v)/20.;float wt=1.;vec2 u=v+k*j;for(int i=0;i<20;i++){o+=step(.99999,texture2D(d,clamp(u,0.,1.)).r)*wt;u+=k;wt*=.95;}o*=ss.z*exp(-length((v-ss.xy)*vec2(1.6,1.))*2.1)/12.8;}`:''}
        gl_FragColor=vec4(c*(a/${q.vol}.*L/60.*(.030*hg+.022)*on+o)+vec3(1.,.93,.78)*h/${q.vol}.*L*hk,min(D,190.)/200.);}`);
      this.vb=M({t:U(null),px:U(new THREE.Vector2)},`uniform sampler2D t;uniform vec2 px;void main(){vec4 c=texture2D(t,v);vec3 s=c.rgb;float w=1.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){if(i==0&&j==0)continue;vec4 q=texture2D(t,v+vec2(i,j)*px*1.5);float k=1./(1.+abs(q.a-c.a)/(c.a*.06+.001));s+=q.rgb*k;w+=k;}s/=w;gl_FragColor=vec4(s.r>=0.&&s.r<500.?s:vec3(0.),c.a);}`)}
    // motion blur: where was this point last frame? The rider travels with the camera, so he stays sharp.
    if(q.mb)this.mb=M({t:U(null),d:U(null),pi:U(new THREE.Matrix4),rp:U(new THREE.Matrix4),rc:U(new THREE.Vector3),ru:U(new THREE.Vector3),k:U(1)},`uniform sampler2D t,d;uniform mat4 pi,rp;uniform vec3 rc,ru;uniform float k;${OK}${IGN}
      vec3 P(vec2 u){vec4 q=pi*vec4(vec3(u,texture2D(d,u).r)*2.-1.,1.);return q.xyz/q.w;}bool R(vec3 p){vec3 q=p-rc;float h=dot(q,ru);return h>.03&&h<2.35&&length(q-ru*h)<1.12;}
      void main(){vec3 c=ok(texture2D(t,v).rgb),o=P(v);if(R(o)||k<=0.){gl_FragColor=vec4(c,1.);return;}vec4 q=rp*vec4(o,1.);if(q.w<=.01){gl_FragColor=vec4(c,1.);return;}vec2 e=(v-(q.xy/q.w*.5+.5))*k;float l=length(e);if(l<.0007){gl_FragColor=vec4(c,1.);return;}e*=min(1.,.045/l);
        float j=ign(gl_FragCoord.xy)-.5,w=1.;for(int i=0;i<${q.mb};i++){vec2 u=v+e*((float(i)+.5+j)/${q.mb}.-.5);if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)continue;vec3 p=P(u);if(R(p))continue;c+=ok(texture2D(t,u).rgb);w+=1.;}gl_FragColor=vec4(c/w,1.);}`);
    this.mk()}
  mk(){const q=this.q,o=this.fin?.uniforms;this.fin?.dispose();
    this.fin=M(o||{t:U(null),a:U(null),b:U(null),r:U(null),px:U(new THREE.Vector2),e:U(1),tm:U(0),bl:U(.055),wm:U(new THREE.Vector3(1,1,1)),lift:U(0),st:U(new THREE.Vector3),ht:U(new THREE.Vector3(1,1,1)),gd:U(new THREE.Vector3(1.1,.3,.5))},`uniform sampler2D t,a,b,r;uniform vec2 px;uniform float e,tm,bl,lift;uniform vec3 wm,st,ht,gd;${OK}
      vec3 rrt(vec3 x){return(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);}
      vec3 aces(vec3 c){const mat3 i=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),o=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);return clamp(o*rrt(i*c/.6),0.,1.);}
      float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1))+tm)*45758.5);}
      void main(){vec3 raw=ok(texture2D(t,v).rgb),c=raw;
        ${q.ao?`float z=texture2D(a,v).g,s=0.,w=0.;for(int i=-1;i<=2;i++)for(int j=-1;j<=2;j++){vec2 q=texture2D(a,v+(vec2(i,j)-.5)*px*2.).rg;float k=1./(.0004+abs(q.g-z)/(z+.002));s+=q.r*k;w+=k;}s/=w;float lum=dot(c,vec3(.3,.6,.1));
        // darker corners keep some of the surface's own colour, the way bounced light does
        vec3 al=clamp(c/(lum+.02)*.5,0.,1.);c*=mix(mix(vec3(s*s*.8+.2*s),vec3(s),clamp(lum*.6,0.,1.)),vec3(1.),(1.-s)*.22*al);`:''}
        vec3 n=ok(texture2D(t,v+vec2(px.x,0.)).rgb)+ok(texture2D(t,v-vec2(px.x,0.)).rgb)+ok(texture2D(t,v+vec2(0.,px.y)).rgb)+ok(texture2D(t,v-vec2(0.,px.y)).rgb);c*=clamp(1.+${q.sharp}*(dot(raw-n*.25,vec3(.33))/(dot(raw,vec3(.33))+.04)),.72,1.35);
        c+=texture2D(b,v).rgb*bl*vec3(1.06,1.,.95)${q.vol?'+texture2D(r,v).rgb':''};c=aces(c*e*wm);c=mix(1.055*pow(c,vec3(.41667))-.055,c*12.92,step(c,vec3(.0031308)));
        // colour grade: contrast curve, cool shadows against warm highlights, then saturation that leaves already-strong colours alone
        c=mix(c,c*c*(3.-2.*c),gd.y);float l=dot(c,vec3(.3,.59,.11));c=c+st*(1.-l)*(1.-l)*4.*l*1.6+st*.25*(1.-l);c*=mix(vec3(1.),ht,smoothstep(.25,.9,l));float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),sa=mx-mn;c=mix(vec3(l),c,1.+(gd.x-1.)*(1.-sa*sa));
        c=c*(1.-lift)+lift*vec3(.055,.06,.075);vec2 q=v-.5;c*=1.-dot(q,q)*gd.z;c+=(h(v)-.5)*.014;gl_FragColor=vec4(clamp(c,0.,1.),1.);}`);if(this.tod!=null)this.grade(this.tod)}
  grade(i){this.tod=i;const g=GR[i],u=this.fin.uniforms;u.st.value.set(...g[0]);u.ht.value.set(...g[1]);u.gd.value.set(g[2],g[3],g[4])}
  // switch effects off one at a time when the device can't keep up
  cut(k){this.q[k]=0;if(k==='mb'){this.r2?.dispose();this.r2=null}this.mk()}
  size(w,h){const T=(w,h,o={})=>new THREE.WebGLRenderTarget(Math.max(1,w|0),Math.max(1,h|0),{type:THREE.HalfFloatType,depthBuffer:false,...o});for(const t of[this.rt,this.r2,this.at,this.rr,this.rb,...(this.ch||[]),...(this.uc||[])])t?.dispose();this.w=w;this.h=h;const q=this.q,f=q.vd||3;
    this.rt=T(w,h,{samples:q.msaa,depthBuffer:true});this.rt.depthTexture=new THREE.DepthTexture(w,h,THREE.UnsignedIntType);this.at=q.ao?T(w/2,h/2):null;this.rr=q.vol?T(w/f,h/f):null;this.rb=q.vol?T(w/f,h/f):null;this.r2=q.mb?T(w,h):null;this.ch=[];this.uc=[];for(let i=1;i<=5;i++){this.ch.push(T(w>>i,h>>i));this.uc.push(T(w>>i,h>>i))}}
  pass(m,t){this.m.material=m;this.R.setRenderTarget(t);this.R.render(this.s,this.c)}
  // some phones hand back an empty depth picture; if so, drop the effects that need it
  depthOk(){const t=new THREE.WebGLRenderTarget(8,8,{depthBuffer:false}),m=M({d:U(this.rt.depthTexture)},'uniform sampler2D d;void main(){gl_FragColor=vec4(fract(texture2D(d,v).r*vec2(1.,200.)),0.,1.);}'),b=new Uint8Array(256);this.pass(m,t);this.R.readRenderTargetPixels(t,0,0,8,8,b);this.R.setRenderTarget(null);t.dispose();m.dispose();let s=new Set;for(let i=0;i<256;i+=4)s.add(b[i]*256+b[i+1]);return s.size>3}
  render(scene,cam,sun,sunC,t,x={}){const R=this.R,q=this.q,S=R.shadowMap.autoUpdate;R.setRenderTarget(this.rt);R.render(scene,cam);this.tris=R.info.render.triangles;this.calls=R.info.render.calls;R.shadowMap.autoUpdate=false;const A=R.autoClear;R.autoClear=false;
    if(q.ao){const u=this.ao.uniforms;u.d.value=this.rt.depthTexture;u.pi.value.copy(cam.projectionMatrixInverse);u.p.value.copy(cam.projectionMatrix);u.px.value.set(2/this.w,2/this.h);this.pass(this.ao,this.at)}
    if(q.vol&&this.vo){const u=this.vo.uniforms,L=x.light;u.d.value=this.rt.depthTexture;u.sh.value=L?.shadow.map?.texture||null;u.nF.value=x.noise||null;u.iv.value.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse);if(L)u.sm.value.copy(L.shadow.matrix);u.cp.value.setFromMatrixPosition(cam.matrixWorld);u.s.value.copy(sun);u.c.value.copy(sunC);u.gy.value=x.gy||0;u.tm.value=t%2000;u.on.value=u.sh.value?(x.haze??1):0;u.hk.value=x.head?x.hk:0;if(x.head){x.head.getWorldPosition(u.hp.value);x.head.target.getWorldPosition(u.hd.value).sub(u.hp.value).normalize()}
      const v=this.v3.copy(sun).multiplyScalar(1000).add(u.cp.value).project(cam),f=cam.getWorldDirection(this.v4).dot(sun);u.ss.value.set(v.x*.5+.5,v.y*.5+.5,f>0?Math.pow(f,3)*.36:0);this.pass(this.vo,this.rr);const b=this.vb.uniforms;b.t.value=this.rr.texture;b.px.value.set(1/this.rr.width,1/this.rr.height);this.pass(this.vb,this.rb)}
    let s=this.rt;this.ch.forEach((c,i)=>{const u=this.down.uniforms;u.t.value=s.texture;u.px.value.set(1/s.width,1/s.height);u.th.value=i?0:1.05;this.pass(this.down,c);s=c});
    let p=this.ch[4];for(let i=3;i>=0;i--){const u=this.up.uniforms;u.t.value=p.texture;u.b.value=this.ch[i].texture;u.px.value.set(1/p.width,1/p.height);this.pass(this.up,this.uc[i]);p=this.uc[i]}
    let src=this.rt;const cp=this.v3.setFromMatrixPosition(cam.matrixWorld),jump=cp.distanceTo(this.lp),dt=Math.max(.004,x.dt||.016);
    if(q.mb&&this.r2&&x.rider){const k=jump>3.2||!x.dt?0:Math.min(1.6,.62*(1/60)/dt*(dt<.012?1.2:1));if(k>0&&jump+Math.abs(x.turn||0)>.004){const u=this.mb.uniforms;u.t.value=this.rt.texture;u.d.value=this.rt.depthTexture;u.pi.value.copy(cam.projectionMatrixInverse);u.rp.value.multiplyMatrices(this.pv,cam.matrixWorld);u.rc.value.copy(x.rider).applyMatrix4(cam.matrixWorldInverse);u.ru.value.set(0,1,0).transformDirection(cam.matrixWorldInverse);u.k.value=k;this.pass(this.mb,this.r2);src=this.r2}}
    this.lp.setFromMatrixPosition(cam.matrixWorld);this.pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
    const u=this.fin.uniforms;u.t.value=src.texture;u.a.value=this.at?.texture||null;u.b.value=p.texture;u.r.value=this.rb?.texture||null;u.px.value.set(1/this.w,1/this.h);u.e.value=R.toneMappingExposure;u.tm.value=t%10;this.pass(this.fin,null);R.autoClear=A;R.shadowMap.autoUpdate=S}
}
