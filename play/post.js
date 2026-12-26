// Cinematic pipeline: HDR multisampled render -> ambient occlusion -> bloom -> sun shafts -> film tonemap, grade, sharpen, vignette
import * as THREE from 'three';
const VS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Post{
  constructor(R,q){this.R=R;this.q=q;this.s=new THREE.Scene;this.c=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.m=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.m.frustumCulled=false;this.s.add(this.m);
    const M=(u,f)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:'varying vec2 v;\n'+f,depthTest:false,depthWrite:false,toneMapped:false}),U=v=>({value:v});
    this.ao=M({d:U(null),pi:U(new THREE.Matrix4),p:U(new THREE.Matrix4),px:U(new THREE.Vector2),nf:U(new THREE.Vector2)},`uniform sampler2D d;uniform mat4 pi,p;uniform vec2 px,nf;
      vec3 P(vec2 u){vec4 q=pi*vec4(vec3(u,texture2D(d,u).r)*2.-1.,1.);return q.xyz/q.w;}
      void main(){float z=texture2D(d,v).r;if(z>=.99999){gl_FragColor=vec4(1.,0.,0.,1.);return;}vec3 o=P(v),r=P(v+vec2(px.x,0.)),l=P(v-vec2(px.x,0.)),t=P(v+vec2(0.,px.y)),b=P(v-vec2(0.,px.y));
        vec3 dx=abs(r.z-o.z)<abs(o.z-l.z)?r-o:o-l,dy=abs(t.z-o.z)<abs(o.z-b.z)?t-o:o-b,n=normalize(cross(dx,dy));
        float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831,s=0.,R=clamp(.95,.0,.25*-o.z),sr=R*p[1][1]*.5/-o.z;
        for(int i=0;i<${q.ao};i++){float k=(float(i)+.5)/${q.ao}.;float g=a+float(i)*2.39996;vec2 u=v+vec2(cos(g)*px.x/px.y,sin(g))*sr*k;vec3 w=P(u)-o;float e=dot(w,w),c=dot(w,n)*inversesqrt(e+1e-5);s+=max(0.,c-.1)*max(0.,1.-e/(R*R*2.2));}
        gl_FragColor=vec4(clamp(1.-s*2.6/${q.ao}.,0.,1.),-o.z/200.,0.,1.);}`);
    this.down=M({t:U(null),px:U(new THREE.Vector2),th:U(0)},`uniform sampler2D t;uniform vec2 px;uniform float th;vec3 S(vec2 u){vec3 c=texture2D(t,u).rgb;return (c.r>=0.&&c.g>=0.&&c.b>=0.&&c.r+c.g+c.b<9e3)?min(c,vec3(24.)):vec3(0.);}void main(){vec3 c=S(v)*4.+S(v+px*vec2(1.,1.))+S(v+px*vec2(-1.,1.))+S(v+px*vec2(1.,-1.))+S(v-px);c/=8.;if(th>0.){c=min(c,vec3(14.));float l=max(c.r,max(c.g,c.b));c*=smoothstep(th,th*2.4,l);}gl_FragColor=vec4(c,1.);}`);
    this.up=M({t:U(null),b:U(null),px:U(new THREE.Vector2)},`uniform sampler2D t,b;uniform vec2 px;void main(){vec3 c=texture2D(t,v+px*vec2(1.,0.)).rgb+texture2D(t,v-px*vec2(1.,0.)).rgb+texture2D(t,v+px*vec2(0.,1.)).rgb+texture2D(t,v-px*vec2(0.,1.)).rgb;gl_FragColor=vec4(c*.25*.9+texture2D(b,v).rgb,1.);}`);
    this.ray=M({d:U(null),s:U(new THREE.Vector3),c:U(new THREE.Color)},`uniform sampler2D d;uniform vec3 s,c;void main(){vec2 k=(s.xy-v)/26.;float a=0.,w=1.,j=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5);vec2 u=v+k*j;for(int i=0;i<24;i++){a+=step(.99999,texture2D(d,clamp(u,0.,1.)).r)*w;u+=k;w*=.95;}float q=length((v-s.xy)*vec2(1.6,1.));gl_FragColor=vec4(c*a/15.*s.z*exp(-q*2.1),1.);}`);
    this.fin=M({t:U(null),a:U(null),b:U(null),r:U(null),px:U(new THREE.Vector2),e:U(1),tm:U(0),bl:U(.05),wm:U(new THREE.Vector3(1,1,1)),lift:U(0)},`uniform sampler2D t,a,b,r;uniform vec2 px;uniform float e,tm,bl,lift;uniform vec3 wm;
      vec3 rrt(vec3 x){return(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);}
      vec3 aces(vec3 c){const mat3 i=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),o=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);return clamp(o*rrt(i*c/.6),0.,1.);}
      float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1))+tm)*45758.5);}
      void main(){vec3 c=texture2D(t,v).rgb;
        ${q.ao?`float z=texture2D(a,v).g,s=0.,w=0.;for(int i=-1;i<=2;i++)for(int j=-1;j<=2;j++){vec2 q=texture2D(a,v+(vec2(i,j)-.5)*px*2.).rg;float k=1./(.0004+abs(q.g-z)/(z+.002));s+=q.r*k;w+=k;}s/=w;float lum=dot(c,vec3(.3,.6,.1));c*=mix(vec3(1.),mix(vec3(s*s*.75+.25*s),vec3(s),clamp(lum*.6,0.,1.)),1.);`:''}
        vec3 n=texture2D(t,v+vec2(px.x,0.)).rgb+texture2D(t,v-vec2(px.x,0.)).rgb+texture2D(t,v+vec2(0.,px.y)).rgb+texture2D(t,v-vec2(0.,px.y)).rgb;vec3 raw=texture2D(t,v).rgb;c*=clamp(1.+${q.sharp}*(dot(raw-n*.25,vec3(.33))/(dot(raw,vec3(.33))+.04)),.72,1.35);
        c+=texture2D(b,v).rgb*bl${q.rays?'+texture2D(r,v).rgb':''};c=aces(c*e*wm);c=mix(1.055*pow(c,vec3(.41667))-.055,c*12.92,step(c,vec3(.0031308)));
        float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.06);c=mix(c,c*c*(3.-2.*c),.22);c=c*(1.-lift)+lift*vec3(.055,.06,.075);vec2 q=v-.5;c*=1.-dot(q,q)*.5;c+=(h(v)-.5)*.016;gl_FragColor=vec4(c,1.);}`)}
  lite(){const f=this.fin.fragmentShader;this.fin.fragmentShader=f.replace(/float z=texture2D\(a,v\)[^;]*;[\s\S]*?,1\.\);\n/,'\n').replace('+texture2D(r,v).rgb','');this.fin.needsUpdate=true}
  size(w,h){const T=(w,h,o={})=>new THREE.WebGLRenderTarget(Math.max(1,w|0),Math.max(1,h|0),{type:THREE.HalfFloatType,depthBuffer:false,...o});for(const t of[this.rt,this.at,this.rr,...(this.ch||[]),...(this.uc||[])])t?.dispose();this.w=w;this.h=h;
    this.rt=T(w,h,{samples:this.q.msaa,depthBuffer:true});this.rt.depthTexture=new THREE.DepthTexture(w,h,THREE.UnsignedIntType);this.at=T(w/2,h/2);this.rr=T(w/3,h/3);this.ch=[];this.uc=[];for(let i=1;i<=5;i++){this.ch.push(T(w>>i,h>>i));this.uc.push(T(w>>i,h>>i))}}
  pass(m,t){this.m.material=m;this.R.setRenderTarget(t);this.R.render(this.s,this.c)}
  render(scene,cam,sun,sunC,t){const R=this.R,S=R.shadowMap.autoUpdate;R.setRenderTarget(this.rt);R.render(scene,cam);this.tris=R.info.render.triangles;this.calls=R.info.render.calls;R.shadowMap.autoUpdate=false;const A=R.autoClear;R.autoClear=false;
    if(this.q.ao){const u=this.ao.uniforms;u.d.value=this.rt.depthTexture;u.pi.value.copy(cam.projectionMatrixInverse);u.p.value.copy(cam.projectionMatrix);u.px.value.set(2/this.w,2/this.h);this.pass(this.ao,this.at)}
    let s=this.rt;this.ch.forEach((c,i)=>{const u=this.down.uniforms;u.t.value=s.texture;u.px.value.set(1/s.width,1/s.height);u.th.value=i?0:1.05;this.pass(this.down,c);s=c});
    let p=this.ch[4];for(let i=3;i>=0;i--){const u=this.up.uniforms;u.t.value=p.texture;u.b.value=this.ch[i].texture;u.px.value.set(1/p.width,1/p.height);this.pass(this.up,this.uc[i]);p=this.uc[i]}
    if(this.q.rays){const v=sun.clone().multiplyScalar(1000).add(cam.position).project(cam),f=cam.getWorldDirection(new THREE.Vector3).dot(sun),u=this.ray.uniforms;u.d.value=this.rt.depthTexture;u.s.value.set(v.x*.5+.5,v.y*.5+.5,f>0?Math.pow(f,3)*.42:0);u.c.value.copy(sunC);this.pass(this.ray,this.rr)}
    const u=this.fin.uniforms;u.t.value=this.rt.texture;u.a.value=this.at.texture;u.b.value=p.texture;u.r.value=this.rr.texture;u.px.value.set(1/this.w,1/this.h);u.e.value=R.toneMappingExposure;u.tm.value=t%10;this.pass(this.fin,null);R.autoClear=A;R.shadowMap.autoUpdate=S}
}
