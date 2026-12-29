import * as THREE from 'three';
import {BODIES,EL,D2R,AU,kepler,moonPos,axes,days,eq2w} from './data.js';
const TEX=window.TEX, SM=window.TEXS||{}, TH=window.TH, root=document.documentElement, cls=(n,v)=>root.classList.toggle(n,!!v), $=s=>document.querySelector(s), C=299792.458;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);}, mix=(a,b,t)=>a+(b-a)*t;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k], dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], len=a=>Math.hypot(a[0],a[1],a[2]), norm=a=>mul(a,1/(len(a)||1));
const angD=(a,b)=>{let d=(b-a)%(2*Math.PI);if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;return d;};
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches, touch=matchMedia('(pointer: coarse)').matches;
const B=BODIES, ix=Object.fromEntries(B.map((b,i)=>[b.id,i])); B.forEach((b,i)=>{b.i=i;b.pi=b.par?ix[b.par]:-1;b.p=[0,0,0];});

/* ---------- renderer ---------- */
let R; const canvas=$('#c');
const gpu=(()=>{try{const c=document.createElement('canvas'),g=c.getContext('webgl2');if(!g)return '';const x=g.getExtension('WEBGL_debug_renderer_info'),s=x?g.getParameter(x.UNMASKED_RENDERER_WEBGL):'';g.getExtension('WEBGL_lose_context')?.loseContext();return s;}catch(e){return '';}})();
const soft=/swiftshader|basic render|llvmpipe|software|warp/i.test(gpu);
try{R=new THREE.WebGLRenderer({canvas,antialias:!soft,powerPreference:'high-performance'});}catch(e){$('#nogl').hidden=false;$('#start').hidden=true;$('#wait').hidden=true;throw e;}
let pr=Math.min(devicePixelRatio||1,soft?.75:2); R.setPixelRatio(pr); R.toneMapping=THREE.NoToneMapping;
const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(50,1,1,4e10);
const maxA=soft?1:Math.min(8,R.capabilities.getMaxAnisotropy());
// Pictures come one by one. A world without its picture has a plain colour, and goes on without it when the picture fails.
// On a phone (lite) at most 2048 wide, only what is near, and what is far is let go of.
const lite=touch, cap=window.__cap||(soft||lite?2048:4096), dots=[],dot1=(c,a=255)=>{const t=new THREE.DataTexture(new Uint8Array([...c,a]),1,1);t.needsUpdate=true;dots.push(t);return t;}, BLACK=dot1([0,0,0]), CLEAR=dot1([0,0,0],0);
const url=(n,l)=>l===1?SM[n]:TEX[n], wait=ms=>new Promise(k=>setTimeout(k,ms));
// Every picture is fetched once and kept as it came (packed, so small). When a world is let go of and visited again, it is unpacked from there.
const net=!TEX.earth.startsWith('data:'),kept=new Map();
function pic(u){if(!net)return Promise.resolve(u);let p=kept.get(u);if(!p){const e=window.PRE&&window.PRE[u];if(e)delete window.PRE[u];p=(e||fetch(u).then(r=>{if(!r.ok)throw r.status;return r.blob();})).then(b=>URL.createObjectURL(b));kept.set(u,p);p.catch(()=>kept.delete(u));}return p;}
const shrink=(c,im)=>c.getContext('2d').drawImage(im,0,0,c.width,c.height);
function getTex(n,srgb,l){return pic(url(n,l)).then(u=>new Promise((ok,no)=>{const im=new Image();im.onerror=no;im.onload=()=>Promise.race([im.decode?im.decode().catch(()=>{}):0,wait(3000)]).then(()=>{
 const t=new THREE.Texture(),m=Math.min(cap,R.capabilities.maxTextureSize);t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=THREE.RepeatWrapping;t.anisotropy=maxA;if(soft&&n==='sky'){t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;}
 if(im.width>m){const c=document.createElement('canvas');c.width=m;c.height=Math.round(im.height*m/im.width);shrink(c,im);t.image=c;t.userData.im=im;}else t.image=im;t.needsUpdate=true;if(!R.getContext().isContextLost())R.initTexture(t);ok(t);}).catch(no);im.src=u;}));}
const slots=[];function slot(b,n,us,srgb,ph){us.forEach(u=>u.value=ph);slots.push({b,n,us,srgb,ph,tex:null,lvl:0,busy:null,fail:-1e9});}
function load(s,full){const l=SM[s.n]&&!(full&&cap>2048)?1:2;if(s.busy)return s.busy;if(s.lvl>=l||performance.now()-s.fail<20000)return Promise.resolve();
 return s.busy=getTex(s.n,s.srgb,l).catch(()=>wait(1200).then(()=>getTex(s.n,s.srgb,l))).then(t=>{const o=s.tex;s.tex=t;s.lvl=l;s.us.forEach(u=>u.value=t);if(o)o.dispose();},()=>{s.fail=performance.now();}).then(()=>{s.busy=null;});}
function drop(s){s.tex.dispose();s.tex=null;s.lvl=0;s.us.forEach(u=>u.value=s.ph);if(s.b.u)s.b.u.fd.value=0;}
// On a touch screen only what is visited is fetched, and on the tour the next stop once this one is there.
let feedT=0,quiet=null;const thrifty=!!(navigator.connection&&navigator.connection.saveData);
function feed(dt){feedT+=dt;if(feedT<.3||!ready)return;feedT=0;const t=st.trip,nx=st.tour>=0&&st.tour+1<TOUR.length?TOUR[st.tour+1]:-1;let here=true;
 for(const s of slots){if(!s.b)continue;const i=s.b.i,on=i===st.tgt||i===st.ref||(t&&i===t.i);if(on&&!s.lvl)here=false;if(on||((!lite||!net)&&s.b.px>2.5))load(s,true);else if(lite&&i!==nx&&s.tex&&!s.busy&&s.b.px<1.5)drop(s);}
 if(t||quiet||thrifty)return;
 if(lite){const s=here&&slots.find(s=>s.b&&s.b.i===nx&&!s.lvl&&!s.busy&&performance.now()-s.fail>=20000);if(s)quiet=load(s,true).then(()=>{quiet=null;});}
 else{const s=slots.find(s=>s.lvl<(cap>2048||!SM[s.n]?2:1)&&!s.busy&&performance.now()-s.fail>=20000);if(s)quiet=load(s,true).then(()=>{quiet=null;});}}

/* ---------- shaders ---------- */
const VS=`varying vec3 vN,vW,vR;varying vec2 vUv;void main(){vUv=uv;vN=normalize(mat3(modelMatrix)*(normal/vec3(1.,FLAT*FLAT,1.)));vR=mat3(modelMatrix)*position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const END=`\n#include <colorspace_fragment>\n`;
const FS=`uniform sampler2D map,night,clouds,ring;uniform vec3 L,atm,rn;uniform vec2 rr;uniform float cu,atmK,bump,fd;uniform vec3 base;varying vec3 vN,vW,vR;varying vec2 vUv;
void main(){vec3 N=normalize(vN),V=normalize(-vW);vec3 raw=texture2D(map,vUv).rgb,t=mix(base,raw,fd);
#ifdef BUMP
 vec2 px=vec2(1./2048.,1./1024.);float h0=dot(raw,vec3(.33)),hx=dot(texture2D(map,vUv+vec2(px.x,0.)).rgb,vec3(.33)),hy=dot(texture2D(map,vUv+vec2(0.,px.y)).rgb,vec3(.33));
 vec3 E=normalize(cross(rn,N)+1e-5),U=cross(N,E);N=normalize(N-bump*((hx-h0)*E+(hy-h0)*U));
#endif
 float g=dot(normalize(vN),L),nl=dot(N,L);float lit=max(nl,0.)*smoothstep(-.02,.08,g);
#ifdef SOFT
 lit=pow(smoothstep(-.12,1.,g),1.15)*1.02;
#endif
 vec3 c;
#ifdef EARTH
 vec2 cuv=vec2(vUv.x+cu,vUv.y);float cl=texture2D(clouds,cuv).r;cl=smoothstep(.08,.95,cl);

#ifdef LITE
 float sh=cl;
#else
 float sh=smoothstep(.1,.95,texture2D(clouds,cuv+vec2(.0012,.0008)).r);
#endif
 float sea=smoothstep(.0,.06,t.b-t.r*1.05);vec3 H=normalize(L+V);float sp=pow(max(dot(N,H),0.),110.)*.3+pow(max(dot(N,H),0.),22.)*.05;
 vec3 gnd=t*1.12*(1.-.45*sh);vec3 day=mix(gnd,vec3(.93),cl*.95);
 vec3 warm=mix(vec3(1.,.5,.26),vec3(1.),smoothstep(0.,.28,g));
 c=day*lit*1.3*warm+vec3(1.,.86,.66)*sp*sea*(1.-cl)*smoothstep(0.,.2,g);
 vec3 nt=texture2D(night,vUv).rgb;nt=max(nt-vec3(.012,.014,.03),0.);
 c+=nt*nt*vec3(9.,6.6,4.2)*smoothstep(.06,-.14,g)*(1.-cl*.75)+day*vec3(.0035,.005,.010);
#else
 c=t*lit*1.28+t*.011;
#endif
#ifdef RING
 float d=dot(L,rn),k=-dot(vR,rn)/(abs(d)<1e-4?1e-4:d);if(k>0.){float r=length(vR+k*L);float u=(r-rr.x)/(rr.y-rr.x);if(u>0.&&u<1.)c*=1.-.85*texture2D(ring,vec2(u,.5)).a;}
#endif
 float rim=pow(1.-max(dot(normalize(vN),V),0.),3.2);c+=atm*rim*atmK*smoothstep(-.12,.5,g)*.75;
 gl_FragColor=vec4(c,1.);${END}}`;
const AVS=`varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const AFS=`uniform vec3 L,atm,P;uniform float r0,r1,k;varying vec3 vW;void main(){vec3 d=normalize(vW);float tc=dot(P,d);vec3 q=d*max(tc,0.)-P;float b=length(q);float h=clamp((b-r0)/(r1-r0),0.,1.);vec3 n=q/b;float g=dot(n,L);
 float a=exp(-h*4.6)*(1.-h)*smoothstep(-.28,.32,g);float fw=pow(max(dot(d,L),0.),6.);vec3 c=mix(vec3(1.,.45,.18),atm,smoothstep(-.12,.24,g));gl_FragColor=vec4(c*a*k*(1.+1.6*fw),1.);${END}}`;
const sph=new THREE.SphereGeometry(1,soft?72:144,soft?48:96), S0=new THREE.Vector3();
for(const b of B){ const g=b.g=new THREE.Group(); scene.add(g); const f=1-(b.flat||0);
 if(b.id==='sun'){ b.m=new THREE.Mesh(sph,new THREE.ShaderMaterial({uniforms:{map:{value:null},t:{value:0}},defines:{FLAT:'1.'},vertexShader:VS,fragmentShader:`uniform sampler2D map;uniform float t;varying vec3 vN,vW,vR;varying vec2 vUv;void main(){vec2 w=vec2(sin(vUv.y*60.+t*.7),cos(vUv.x*90.+t*.5))*.0016;vec3 a=texture2D(map,vUv+w+vec2(t*.0006,0.)).rgb,b=texture2D(map,vUv*vec2(2.,2.)-w*1.5-vec2(t*.0009,0.)).rgb;float m=max(dot(normalize(vN),normalize(-vW)),0.);vec3 c=a*.95+b*b*.4;float y=dot(c,vec3(.5,.4,.1));vec3 h=mix(vec3(.55,.12,.01),vec3(1.,.52,.10),smoothstep(.05,.45,y));h=mix(h,vec3(1.,.9,.6),smoothstep(.5,1.25,y));c=h*mix(.62,1.12,pow(m,.55))+vec3(1.,.55,.18)*pow(1.-m,3.)*.6;gl_FragColor=vec4(c,1.);${END}}`}));
  slot(b,'sun',[b.m.material.uniforms.map],true,dot1([214,120,36]));
 } else {
  const df={FLAT:f.toFixed(5)}; if(b.id==='earth')df.EARTH=1; if(soft)df.LITE=1; if(b.ring)df.RING=1; if(/jupiter|saturn|uranus|neptune|venus|titan/.test(b.id))df.SOFT=1; if(/moon|mercury|mars|callisto|ganymede|enceladus|charon|io|pluto/.test(b.id)&&b.id!=='triton')df.BUMP=1;
  const a=b.atm||[0,0,0,0,0];
  b.u={map:{value:null},fd:{value:0},base:{value:new THREE.Color(b.col).multiplyScalar(.6)},L:{value:new THREE.Vector3(1,0,0)},atm:{value:new THREE.Vector3(a[0],a[1],a[2])},atmK:{value:a[4]},rn:{value:new THREE.Vector3(0,1,0)},rr:{value:new THREE.Vector2(...(b.ring||[0,1]))},cu:{value:0},bump:{value:b.id==='mars'?1.1:1.5}};
  slot(b,b.id,[b.u.map],true,BLACK);if(df.EARTH){b.u.night={value:null};b.u.clouds={value:null};slot(b,'night',[b.u.night],true,BLACK);slot(b,'clouds',[b.u.clouds],false,BLACK);} if(b.ring){b.u.ring={value:null};slot(b,'ring',[b.u.ring],true,CLEAR);}
  b.m=new THREE.Mesh(sph,new THREE.ShaderMaterial({uniforms:b.u,defines:df,vertexShader:VS,fragmentShader:FS}));
  if(b.atm){b.au={L:b.u.L,atm:b.u.atm,P:{value:new THREE.Vector3()},r0:{value:b.r*(1-(b.flat||0)*.5)},r1:{value:b.r*(1+a[3]*2.6)},k:{value:a[4]}};
   if(!(b.flat>.02)){b.as=new THREE.Mesh(sph,new THREE.ShaderMaterial({uniforms:b.au,vertexShader:AVS,fragmentShader:AFS,side:THREE.BackSide,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));b.as.scale.setScalar(b.r*(1+a[3]*2.6));b.as.renderOrder=3;g.add(b.as);}}
  if(b.ring){const rg=new THREE.RingGeometry(b.ring[0],b.ring[1],soft?128:256,1);rg.rotateX(-Math.PI/2);b.rm=new THREE.Mesh(rg,new THREE.ShaderMaterial({uniforms:{ring:b.u.ring,L:b.u.L,rn:b.u.rn,rr:b.u.rr,R0:{value:b.r}},side:THREE.DoubleSide,transparent:true,depthWrite:false,
   vertexShader:`varying vec3 vR,vW;void main(){vR=mat3(modelMatrix)*position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
   fragmentShader:`uniform sampler2D ring;uniform vec3 L,rn;uniform vec2 rr;uniform float R0;varying vec3 vR,vW;void main(){float r=length(vR),u=(r-rr.x)/(rr.y-rr.x);vec4 t=texture2D(ring,vec2(clamp(u,0.002,.998),.5));float s=dot(L,rn),v=dot(normalize(-vW),rn);float same=step(0.,s*v);float k=mix(.3,1.,same);
   float a=dot(vR,L);float d=length(vR-a*L);float sh=a<0.?smoothstep(R0*.965,R0*1.0,d):1.;gl_FragColor=vec4(min(pow(t.rgb,vec3(.8))*2.1,vec3(1.))*k*(.03+.97*sh),t.a);${END}}`}));b.rm.renderOrder=2;g.add(b.rm);}
 }
 b.m.scale.set(b.r,b.r*f,b.r); b.q=new THREE.Group(); b.q.add(b.m); if(b.rm)b.q.add(b.rm); g.add(b.q);
}
// Sun glow
const glow=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:{a:{value:1},s:{value:.1},big:{value:0}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 p;uniform float a,s,big;void main(){float r=length(p);float x=max(r-s,0.)/(1.-s);float g=pow(max(1.-x,0.),2.5);float core=exp(-x*x*420.)*1.3;float halo=.034/(x*5.+.06)*g;float th=atan(p.y,p.x);float ray=(pow(abs(cos(th*3.+.4)),70.)*.5+pow(abs(cos(th*2.-.9)),90.)*.35)*exp(-x*9.)*.35;vec3 pt=vec3(1.,.95,.85)*core+vec3(1.,.74,.45)*halo+vec3(1.,.86,.68)*ray;float wv=.82+.18*sin(th*7.+sin(th*3.)*2.)*sin(th*4.+1.);vec3 cr=vec3(1.,.55,.2)*exp(-x*16.)*.75+vec3(1.,.5,.22)*exp(-x*4.5*wv)*.26*g;cr*=smoothstep(s*.985,s*1.004,r);gl_FragColor=vec4(mix(pt,cr,big)*a,1.);${END}}`}));
glow.renderOrder=4; scene.add(glow);
// sky: Milky Way glow and the real bright stars
const GAL=[[-0.0548755604,-0.8734370902,-0.4838350155],[0.4941094279,-0.4448296300,0.7469822445],[-0.8676661490,-0.1980763734,0.4559837762]].map(eq2w);
const skyM=new THREE.Matrix4().makeBasis(new THREE.Vector3(...GAL[0]),new THREE.Vector3(...GAL[2]),new THREE.Vector3(...mul(GAL[1],-1)));
const sky=new THREE.Mesh(new THREE.SphereGeometry(1,64,40),new THREE.ShaderMaterial({uniforms:{map:{value:BLACK},k:{value:.8}},side:THREE.BackSide,depthTest:false,depthWrite:false,vertexShader:`varying vec2 u;void main(){u=uv;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*mat3(modelMatrix)*position,1.);gl_Position=p.xyww;}`,fragmentShader:`varying vec2 u;uniform sampler2D map;uniform float k;void main(){vec3 c=texture2D(map,u).rgb;gl_FragColor=vec4(c*k,1.);${END}}`}));
slot(null,'sky',[sky.material.uniforms.map],true,BLACK);sky.applyMatrix4(skyM); sky.frustumCulled=false; sky.renderOrder=-20; scene.add(sky);
{const n=window.STARS.length,p=new Float32Array(n*3),c=new Float32Array(n*3),s=new Float32Array(n);window.STARS.forEach((q,i)=>{const a=q[0]*D2R,d=q[1]*D2R,v=eq2w([Math.cos(d)*Math.cos(a),Math.cos(d)*Math.sin(a),Math.sin(d)]);p.set(v,i*3);const t=clamp((q[3]+.3)/1.9,0,1),I=clamp(Math.pow(10,-.13*(q[2]-1.8)),.3,1.6);s[i]=clamp(4.9-q[2]*.5,2,6);
 const col=t<.35?[mix(.66,1,t/.35),mix(.78,.97,t/.35),1]:[1,mix(.97,.7,(t-.35)/.65),mix(1,.45,(t-.35)/.65)];c.set(col.map(x=>x*I),i*3);});
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('color',new THREE.BufferAttribute(c,3));g.setAttribute('s',new THREE.BufferAttribute(s,1));
 var stars=new THREE.Points(g,new THREE.ShaderMaterial({uniforms:{k:{value:pr}},blending:THREE.AdditiveBlending,depthTest:false,depthWrite:false,vertexShader:`attribute vec3 color;attribute float s;uniform float k;varying vec3 c;void main(){c=color;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;gl_PointSize=max(s*k,1.2);}`,fragmentShader:`varying vec3 c;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*(exp(-r*r*3.5)-.03),1.);${END}}`}));stars.frustumCulled=false;stars.renderOrder=-19;scene.add(stars);}
// orbits
const ON=384; for(const b of B){ if(b.id==='sun')continue; const g=new THREE.BufferGeometry(),a=new Float32Array(ON+1);for(let i=0;i<=ON;i++)a[i]=Math.pow(1-i/ON,1.4);g.setAttribute('position',new THREE.BufferAttribute(new Float32Array((ON+1)*3),3));g.setAttribute('f',new THREE.BufferAttribute(a,1));
 b.o=new THREE.Line(g,new THREE.ShaderMaterial({uniforms:{c:{value:new THREE.Color(b.col)},o:{value:.5}},transparent:true,depthWrite:false,vertexShader:`attribute float f;varying float a;void main(){a=f;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform vec3 c;uniform float o;varying float a;void main(){gl_FragColor=vec4(c,o*(.16+.84*a));${END}}`}));b.o.frustumCulled=false;b.o.renderOrder=1;scene.add(b.o);}
// space dust, for the feeling of speed
const DN=soft?160:420, dust=(()=>{const p=new Float32Array(DN*6),e=new Float32Array(DN*2);for(let i=0;i<DN;i++){const v=[0,0,0].map(()=>Math.random()*2-1);p.set(v,i*6);p.set(v,i*6+3);e[i*2+1]=1;}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('e',new THREE.BufferAttribute(e,1));
 const m=new THREE.LineSegments(g,new THREE.ShaderMaterial({uniforms:{o:{value:new THREE.Vector3()},v:{value:new THREE.Vector3()},S:{value:1},a:{value:0}},transparent:true,blending:THREE.AdditiveBlending,depthTest:false,depthWrite:false,vertexShader:`attribute float e;uniform vec3 o,v;uniform float S;varying float k;void main(){vec3 q=mod(position-o+1.,2.)-1.;float r=length(q);k=smoothstep(1.,.5,r)*smoothstep(.05,.3,r)*(1.-e*.9);q+=v*e;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(q*S),1.);}`,fragmentShader:`uniform float a;varying float k;void main(){gl_FragColor=vec4(vec3(.75,.85,1.)*k*a,1.);}`}));m.frustumCulled=false;m.renderOrder=6;scene.add(m);return m;})();

/* ---------- time ---------- */
let now=Date.now(), rate=1, live=true; // live: the clock on the wall, also after the tab has slept
 const RATES=[[0,'Pause'],[1,'Real time'],[3600,'1 hour a second'],[86400,'1 day a second'],[86400*30,'1 month a second']];
const LIM=[Date.UTC(1800,0,2),Date.UTC(2049,11,30)];
function place(){const d=days(now);for(const b of B){ if(b.id==='sun'){b.p=[0,0,0];}else if(b.pi<0){const k=kepler(EL[b.id],d);b.p=k.p;b.E=k.E;}else if(b.id==='moon')b.p=add(B[b.pi].p,moonPos(d));
  b.ax=axes(b,d); if(b.a){b.p=add(B[b.pi].p,mul(b.ax[0],-b.a));}}}
// The paths are worked out again only when a world has moved on by one of the 384 pieces, at most ten times a second. In between only the first point moves along.
for(const b of B)if(b.i)b.per=b.pi<0?36525*360/EL[b.id][1][3]:b.id==='moon'?27.32:360/Math.abs(b.W[1]);
let orbN=0;function orbits(force){const d=days(now),T=performance.now();
 for(const b of B){if(!b.o||!b.o.visible)continue;const a=b.o.geometry.attributes.position,mv=b.od===undefined?1e9:Math.abs(d-b.od)/b.per*ON;
  if(!force&&(mv<=1||T-b.oT<100)){if(mv<3&&mv>1e-5){const h=b.pi<0?b.p:sub(b.p,B[b.pi].p);a.setXYZ(0,h[0],h[1],h[2]);a.needsUpdate=true;}continue;}
  b.od=d;b.oT=T;orbN++;
  if(b.pi<0){for(let i=0;i<=ON;i++){const q=kepler(EL[b.id],d,b.E-i/ON*2*Math.PI).p;a.setXYZ(i,q[0],q[1],q[2]);}}
  else if(b.a){const X=mul(b.ax[0],-b.a),Z=mul(b.ax[2],-b.a),s=Math.sign(b.W[1]);for(let i=0;i<=ON;i++){const t=i/ON*2*Math.PI*s,c=Math.cos(t),n=Math.sin(t);a.setXYZ(i,X[0]*c+Z[0]*n,X[1]*c+Z[1]*n,X[2]*c+Z[2]*n);}}
  else {for(let i=0;i<=ON;i++){const q=moonPos(d-i/ON*27.32);a.setXYZ(i,q[0],q[1],q[2]);}} a.needsUpdate=true;}}

/* ---------- flight ---------- */
const st={mode:'orbit',ref:ix.earth,off:[0,0,20000],yaw:0,pit:0,bank:0,tgt:ix.earth,vel:[0,0,0],mult:1,trip:null,tour:-1,wait:0,lines:true,spin:[0,0],shift:0,started:false};
const world=()=>add(B[st.ref].p,st.off);
function setRef(i){ if(i===st.ref)return; st.off=sub(world(),B[i].p); st.ref=i; }
const fwd=(y,p)=>[-Math.sin(y)*Math.cos(p),Math.sin(p),-Math.cos(y)*Math.cos(p)];
const look=d=>{d=norm(d);return [Math.atan2(-d[0],-d[2]),Math.asin(clamp(d[1],-1,1))];};
let W=1,H=1,tall=false,low=false,dock=104;
function viewDist(b){const k=b.ring?6.6:b.id==='sun'?5.2:4.6;return b.r*k*Math.max(1,1.05*H/W*1.05);}
function nearest(p){let m=1e30,n=0;for(const b of B){let a=len(sub(p,b.p))-b.r;if(b.ring){const v=sub(p,b.p),h=Math.abs(dot(v,b.ax[1])),r=Math.sqrt(Math.max(0,dot(v,v)-h*h));const e=Math.max(b.ring[0]-r,0,r-b.ring[1]);a=Math.min(a,Math.hypot(h,e)+b.r*.03);}if(a<m){m=a;n=b.i;}}return [m,n];}
// The free room on a phone: under the bar at the top (and the hint, while it shows), over the card or the planets, beside the card when held sideways.
let rm={x:1,t:0,b:1,h:false};
function room(){const c=$('#card'),h=$('#hint'),r=h.hidden?null:h.getBoundingClientRect(),hb=r&&r.height?r.bottom:0,on=!c.hidden;rm={x:!tall&&on&&!(low&&st.fold)?c.offsetLeft:W,t:Math.max($('#tools').getBoundingClientRect().bottom,hb)+8,b:tall&&on?c.offsetTop:H-dock,h:hb>0};}
function fitDist(b){const F=H/2/Math.tan((W<H?60:50)*D2R/2),px=Math.max(30,Math.min(rm.x*.41*b.r/(b.ring?b.ring[1]:b.r),(rm.b-rm.t)*.41));return b.r*Math.hypot(1,F/px);}
// glide back until the whole world stands free; never against somebody who has zoomed by hand
function fit(){if(!(tall||low)||!st.started||st.mode!=='orbit'||st.over||st.free)return;const d=fitDist(B[st.tgt]);if(len(st.off)<d*.995)st.fit=d;}
function goTo(i,opt={}){const b=B[i],p=world(),dir=sub(p,b.p),D=len(dir);let s=i===0?norm([dir[0],0,dir[2]]):norm(mul(b.p,-1));
 st.tgt=i;st.mode='trip';st.over=!!opt.over;st.fit=0;st.zoom=0;st.free=false;unhint();rail();let far=viewDist(b);if((tall||low)&&!opt.off){fillCard(i);$('#card').hidden=false;cls('card',1);room();far=Math.max(far,fitDist(b));}showCard(null);
 let off; if(opt.off)off=opt.off; else { const side=(s[2]*dir[0]-s[0]*dir[2])>=0?1:-1, a=(i===0?0:(b.ring?38:46)*D2R)*side, c=Math.cos(a),n=Math.sin(a); let v=[s[0]*c+s[2]*n,0,-s[0]*n+s[2]*c]; const e=(b.ring?20*(dot(s,b.ax[1])*b.ax[1][1]<0?-1:1):i===0?6:9)*D2R; v=norm(v); off=mul([v[0]*Math.cos(e),Math.sin(e),v[2]*Math.cos(e)],far); }
 const T=opt.fast||calm?1.2:clamp(3.2+.75*Math.log10(1+D/viewDist(b)),3.4,7.5);
 st.trip={i,t:0,T,from:st.ref,off0:st.off.slice(),off,y0:st.yaw,p0:st.pit,last:p}; st.vel=[0,0,0]; cruise=false; cls('trip',1); addr(opt.over?'system':b.id); st.spin=[0,0];
 if(!opt.tour)endTour(); say(opt.over?'':'Flying to '+b.name);}
function tripStep(dt){const t=st.trip;t.t=Math.min(1,t.t+dt/t.T);const b=B[t.i],S=add(B[t.from].p,t.off0),E=add(b.p,t.off),v=sub(E,S),D=len(v)||1,_=0;
 const e=t.t*t.t*t.t*(t.t*(t.t*6-15)+10), lin=mix(t.t,e,.75);
 const a=Math.max(1,len(t.off0)*.6),c=Math.max(1,len(t.off)*.5),h=D/2,k1=Math.log(h/a+1),k2=Math.log(h/c+1),m=k1/(k1+k2);
 let x=lin<m?a*(Math.exp(k1*lin/m)-1):D-c*(Math.exp(k2*(1-lin)/(1-m))-1); x=clamp(x,0,D);
 const n=mul(v,1/D);let p=add(S,mul(n,x));
 for(const q of B){const w=sub(q.p,S),tc=dot(w,n);if(tc<=0||tc>=D)continue;let l=sub(add(S,mul(n,tc)),q.p),d=len(l);const need=q.r*(q.ring?2.7:1.7);if(d>=need)continue;if(d<1)l=[0,1,0];p=add(p,mul(norm(l),(need-d)*Math.min(sm(0,tc,x),sm(0,D-tc,D-x))));}
 const L=look(sub(b.p,p)),f=sm(0,.26,t.t);st.yaw=t.y0+angD(t.y0,L[0])*f;st.pit=mix(t.p0,L[1],f);
 const dl=sub(p,t.last);st.sp=len(dl)/Math.max(dt,.001);if(len(dl)>0)st.dv=mul(norm(dl),2.4*Math.sin(Math.PI*t.t)**1.5);t.last=p;
 const near=x>h?t.i:t.from; st.ref=near; st.off=sub(p,B[near].p);
 if(t.t>=1){st.mode='orbit';st.ref=t.i;st.off=t.off.slice();st.trip=null;st.dv=[0,0,0];arrive();}}
function arrive(){cls('trip',0);showCard(st.tgt);say(B[st.tgt].name+'. '+B[st.tgt].text);st.wait=12;rail();if(st.over)showCard(null);room();fit();}
const keys=new Set(); let cruise=false, joy=null, turn=[0,0], drag=null, moved=0;
function freeFly(){ if(st.mode!=='fly'){cls('trip',0);if(st.flown)unhint();else{st.flown=1;hintLeft=touch?3:4;hint(touch?'Hold <b>Fly</b> to go, steer with the stick. Tap a planet to fly there.':'<b>Space</b> keeps you flying. The <b>wheel</b> changes your speed. <b>Drag</b> to look around.');}st.over=false;st.mode='fly';st.trip=null;st.dv=[0,0,0];showCard(null);endTour();rail();}}
let hintLeft=0; // seconds of flying after which the hint about flying has done its work
function orbitDrag(dx,dy){const b=B[st.tgt];let r=len(st.off),y=Math.atan2(st.off[0],st.off[2]),p=Math.asin(clamp(st.off[1]/r,-1,1));y-=dx;p=clamp(p+dy,-1.45,1.45);st.off=[r*Math.cos(p)*Math.sin(y),r*Math.sin(p),r*Math.cos(p)*Math.cos(y)];const L=look(mul(st.off,-1));st.yaw=L[0];st.pit=L[1];}
function step(dt){
 if(live)now=clamp(Date.now(),LIM[0],LIM[1]);else if(rate){now=clamp(now+dt*1000*rate,LIM[0],LIM[1]);if(now===LIM[0]||now===LIM[1])setRate(0);} place();
 const k=n=>keys.has(n); let f=(k('w')||k('arrowup')?1:0)-(k('s')||k('arrowdown')?1:0), x=(k('d')||k('arrowright')?1:0)-(k('a')||k('arrowleft')?1:0), y=(k('r')?1:0)-(k('f')?1:0), boost=k('shift')?3:1;
 if(joy){x+=joy[0];y-=joy[1];} if(btnFly)f=btnFly; if(cruise&&!f)f=1; x=clamp(x,-1,1);
 if((f||x||y)&&st.started){freeFly();if((hintLeft-=dt)<=0)unhint();}
 if(st.mode==='trip')tripStep(dt);
 else if(st.mode==='orbit'){ setRef(st.tgt); if(!drag){orbitDrag(st.spin[0]*dt,st.spin[1]*dt);st.spin=mul([...st.spin,0],Math.exp(-dt*2.5)).slice(0,2);if(!calm&&Math.abs(st.spin[0])<.03)orbitDrag(-.018*dt,0);}
  if(st.fit){const r=len(st.off),n=calm?st.fit:r*Math.exp(Math.log(st.fit/r)*(1-Math.exp(-dt*2.5)));st.off=mul(st.off,n/r);if(n>st.fit*.995)st.fit=0;}
  if(st.zoom){const b=B[st.tgt];let r=len(st.off),n=clamp(r*Math.exp(st.zoom*(1-Math.exp(-dt*8))),b.r*1.12,b.i===0?AU*60:b.r*400);st.zoom*=Math.exp(-dt*8);st.off=mul(st.off,n/r);} st.sp=0;
  if(st.tour>=0){st.wait-=dt;if(st.wait<=0)tourNext(1);} }
 else { const e=1-Math.exp(-dt*5);turn[0]+=(x*.85-turn[0])*e;turn[1]+=(y*.7-turn[1])*e; st.yaw-=turn[0]*dt; st.pit=clamp(st.pit+turn[1]*dt,-1.5,1.5);
  if(!drag){st.yaw+=st.spin[0]*dt;st.pit=clamp(st.pit+st.spin[1]*dt,-1.5,1.5);st.spin=[st.spin[0]*Math.exp(-dt*5),st.spin[1]*Math.exp(-dt*5)];}
  const p=world(),[alt,n]=nearest(p),want=mul(fwd(st.yaw,st.pit),f*st.mult*boost),g=1-Math.exp(-dt*2.2);st.vel=add(st.vel,mul(sub(want,st.vel),g));
  const reach=clamp(alt-B[n].r*.03,B[n].r*.002,2e9),mv=mul(st.vel,reach*.8); st.sp=len(mv); st.dv=mul(st.vel,1.1);
  let q=add(p,mul(mv,dt)); for(const b of B){const w=sub(q,b.p),d=len(w),m=b.r*1.04;if(d<m)q=add(b.p,mul(w,m/(d||1)));} const R9=9e9; if(len(q)>R9)q=mul(q,R9/len(q));
  let r=0,bd=1e30;for(const b of B){if(!b.i)continue;const d=len(sub(q,b.p)),lim=b.r*(b.par?30:250);if(d<lim&&d/lim<bd){bd=d/lim;r=b.i;}} st.off=sub(q,B[st.ref].p);setRef(r);}
 const bk=st.mode==='fly'&&!calm?turn[0]*-.28:0;st.bank+=(bk-st.bank)*(1-Math.exp(-dt*4));
}
/* ---------- drawing ---------- */
const V=new THREE.Vector3(),M4=new THREE.Matrix4(),dOff=new THREE.Vector3();let fov=50,cr=null,spR=null;
function size(){LAY();tall=root.classList.contains('tall');low=root.classList.contains('low');W=canvas.clientWidth||innerWidth;H=canvas.clientHeight||innerHeight;R.setPixelRatio(pr);R.setSize(W,H,false);cam.aspect=W/H;stars.material.uniforms.k.value=pr;const d=$('#db'),f=tall||low;d.disabled=!f;if(f){d.removeAttribute('role');d.setAttribute('aria-controls','tp');d.setAttribute('aria-expanded',root.classList.contains('topen'));}else{cls('topen',0);d.setAttribute('role','none');d.removeAttribute('aria-expanded');d.removeAttribute('aria-controls');}measure();fit();}
function measure(){const m=$('#moons'),r=(m.hidden?$('#rail'):m).getBoundingClientRect();if(r.height){dock=Math.round(H-r.top);root.style.setProperty('--dock',dock+'px');}const c=$('#card');cr=c.hidden?null:c.getBoundingClientRect();hintPlace();room();}
addEventListener('resize',size);if(window.ResizeObserver)new ResizeObserver(()=>{if(canvas.clientWidth!==W||canvas.clientHeight!==H)size();}).observe(canvas);
function draw(dt,T){
 const P=world(),[alt]=nearest(P),v=st.dv||[0,0,0],sp=len(v);
 cam.rotation.set(st.pit,st.yaw,st.bank,'YXZ'); const wf=(W<H?60:50)+(calm?0:Math.min(sp,3)*7);fov+=(wf-fov)*(1-Math.exp(-dt*3));cam.fov=fov;cam.near=clamp(alt*.04,.5,1e6);
 const co=st.mode==='orbit'?cr:null,card=!tall&&co&&!(low&&st.fold)?(W-co.left)/2/W:0,sv=!st.started&&!tall?-Math.min(.235,.42*H/W):0;st.shift+=((card+sv)-st.shift)*(1-Math.exp(-dt*2.5));
 const up=!st.started?(tall?.17:0):(tall||low)&&(st.mode!=='fly'||rm.h)?.5-(rm.t+rm.b)/2/H:0;st.up=st.up===undefined?up:st.up+(up-st.up)*(1-Math.exp(-dt*2.5));cam.setViewOffset(W,H,st.shift*W,st.up*H,W,H);cam.updateProjectionMatrix();cam.updateMatrixWorld();
 for(const b of B){const r=sub(b.p,P),d=len(r);b.rel=r;b.d=d;b.px=b.r/d*H/(2*Math.tan(fov*D2R/2));b.g.visible=b.px>.25;
  if(b.g.visible){b.g.position.set(...r);const a=b.ax;M4.makeBasis(new THREE.Vector3(...a[0]),new THREE.Vector3(...a[1]),new THREE.Vector3(...a[2]));b.q.quaternion.setFromRotationMatrix(M4);
   if(b.u){if(b.u.map.value!==BLACK&&b.u.fd.value<1)b.u.fd.value=Math.min(1,b.u.fd.value+dt*1.8);b.u.L.value.set(...norm(mul(b.p,-1)));b.u.rn.value.set(...a[1]);if(b.au)b.au.P.value.set(...r);if(b.as)b.as.visible=b.px>4;}}
  if(b.o){let o=0;if(st.lines&&st.started){if(b.pi<0)o=.62*sm(60,900,d/b.r);else{const D=len(sub(B[b.pi].p,P)),a=b.a||384400;o=.5*sm(30,300,d/b.r)*sm(90*a,25*a,D);}}o*=mix(.42,1,sm(.03,.3,Math.abs(P[1])/(len(P)||1)));b.o.visible=o>.01;b.o.material.uniforms.o.value=o;b.o.position.set(...(b.pi<0?B[0].rel:sub(B[b.pi].p,P)));}}
 B[ix.earth].u.cu.value=(T*.00002)%1;B[0].m.material.uniforms.t.value=calm?0:T;
 const s=B[0],gs=Math.max(s.r*6.5,s.d*(.17+.07*sm(4e9,1e8,s.d)));glow.position.set(...mul(s.rel,(s.d-Math.min(s.r*1.01,s.d*.5))/s.d));glow.scale.setScalar(gs);glow.quaternion.copy(cam.quaternion);const qd=s.d-Math.min(s.r*1.01,s.d*.5);glow.material.uniforms.s.value=qd*Math.tan(Math.asin(Math.min(.99,s.r/s.d)))/gs;glow.material.uniforms.big.value=sm(5,60,s.px);sky.material.uniforms.k.value=.8*(1-.85*sm(5,60,s.px));
 if(!calm){dOff.x=(dOff.x+v[0]*dt)%2;dOff.y=(dOff.y+v[1]*dt)%2;dOff.z=(dOff.z+v[2]*dt)%2;}const du=dust.material.uniforms;du.o.value.copy(dOff);du.v.value.set(v[0],v[1],v[2]).multiplyScalar(.055);du.S.value=cam.near*60;du.a.value=calm?0:Math.min(sp,1.2)*.55;dust.visible=du.a.value>.01;
 feed(dt);orbits();R.render(scene,cam);labels(P);
}
/* ---------- names in space ---------- */
const lab=$('#labels');for(const b of B){const e=document.createElement('button');e.className='lb'+(b.par?' mo':'');e.tabIndex=-1;e.innerHTML=`<i style="background:${b.col}"></i><span><b>${b.name}</b><small></small></span>`;e.onclick=()=>goTo(b.i);lab.append(e);b.el=e;b.sm=e.querySelector('small');b.lw=0;}
const nf=n=>n.toLocaleString('en-US',{maximumFractionDigits:n<10?1:0});
function dist(k){ if(k<1e6)return nf(Math.round(k/ (k>1e4?100:10))*(k>1e4?100:10))+' km'; if(k<1e9)return nf(k/1e6)+' million km'; return nf(k/1e9)+' billion km'; }
const order=B.slice().sort((a,b)=>(a.par?1:0)-(b.par?1:0)||b.r-a.r); let labT=0,hR=null;
function labels(P){labT++;if(labT%10===1){const c=$('#card');cr=c.hidden?null:c.getBoundingClientRect();spR=$('#speed').getBoundingClientRect();if(!spR.width)spR=null;hR=null;if(!$('#hint').hidden){hintPlace();room();hR=$('#hint').getBoundingClientRect();}}const box=hR?[[hR.left,hR.top,hR.right,hR.bottom]]:[];const ord=[B[st.tgt],...order.filter(b=>b.i!==st.tgt)];
 for(const b of ord){let show=st.started&&!st.hideNames;const e=b.el;V.set(...b.rel);V.project(cam);V.z=0;const f=dot(b.rel,fwd(st.yaw,st.pit));const x=(V.x*.5+.5)*W,y=(-V.y*.5+.5)*H;
  if(f<=0||x<-20||x>W+20||y<-20||y>H+20)show=false;if(b.px>26)show=false;if(y>H-dock-14||(tall||low?y<Math.max(62,rm.t+8):(y<64&&x>W-560||y<130&&x<290))||(cr&&x>cr.left-130&&x<cr.right&&y>cr.top-14&&y<cr.bottom+14)||(spR&&x>spR.left-130&&x<spR.right+14&&y>spR.top-14&&y<spR.bottom+14))show=false;if(b.par){const D=len(sub(B[b.pi].p,P)),a=b.a||384400;if(D>a*45)show=false;}
  let named=show;if(show){for(const q of B){if(q===b||q.px<6||q.d>=b.d)continue;const n=norm(b.rel),tc=dot(q.rel,n);if(tc>0&&len(sub(q.rel,mul(n,tc)))<q.r*.99){show=false;break;}}
   if(show){const w=b.name.length*8+62;for(const r of box){if(x+w>r[0]&&x-8<r[2]&&y+13>r[1]&&y-13<r[3]){named=false;break;}}if(named)box.push([x-8,y-13,x+w,y+13]);if(b.par&&!named)show=true;}}
  if(show!==b.sh){e.style.display=show?'':'none';b.sh=show;}if(show){e.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;if(named!==b.nm){e.classList.toggle('dot',!named);b.nm=named;}if(labT%12===b.i%12)b.sm.textContent=dist(Math.max(0,b.d-b.r));}}}
/* ---------- panels ---------- */
function fillCard(i){const b=B[i];$('#ck').textContent=b.kind;$('#cn').textContent=b.name;$('#ct').textContent=b.text;$('#cf').innerHTML=b.facts.map(f=>`<div><dt>${f[0]}</dt><dd>${f[1]}</dd></div>`).join('');const s=len(b.p)/C/60;$('#cl').textContent=i===0?'':`Sunlight takes ${s<100?nf(s)+' minutes':nf(s/60)+' hours'} to get here.`;}
function showCard(i){const c=$('#card'),on=i!==null&&i!==undefined;cls('card',on);if(!on){c.hidden=true;cr=null;return;}fillCard(i);c.hidden=false;c.classList.remove('in');void c.offsetWidth;c.classList.add('in');$('#cb').scrollTop=0;cr=c.getBoundingClientRect();}
function fold(v){st.fold=v;cls('fold',v);$('#cfold').setAttribute('aria-expanded',!v);$('#cfold').setAttribute('aria-label',v?'Unfold the card':'Fold the card');measure();fit();}
$('#ch').onclick=e=>{if((tall||low)&&!e.target.closest('#cfly'))fold(!st.fold);};
$('#cfly').onclick=()=>{st.vel=[0,0,0];setM(1);freeFly();hintLeft=.4;};
const rl=$('#rail');const PL=B.filter(b=>!b.par);PL.forEach((b,n)=>{const e=document.createElement('button');e.className='pl';e.title=`${b.name} (${(n+1)%10})`;e.innerHTML=`<img alt="" data-src="${TH[b.id]}"><span>${b.name}</span>`;e.onclick=()=>goTo(b.i);rl.append(e);b.btn=e;});
const mark=(e,v)=>{e.classList.toggle('on',v);if(v)e.setAttribute('aria-current','true');else e.removeAttribute('aria-current');};let moonsOf=null;
function rail(){const t=st.mode==='fly'||st.over?null:B[st.tgt],top=t?(t.par?B[t.pi]:t):null;PL.forEach(b=>mark(b.btn,b===top));if(top&&rl.scrollWidth>rl.clientWidth)rl.scrollTo({left:top.btn.offsetLeft-rl.clientWidth/2+33,behavior:'smooth'});const mo=top?B.filter(b=>b.pi===top.i&&b.par):[],m=$('#moons');all=mo.length?[top,...mo]:[];m.hidden=!mo.length;if(moonsOf!==top){moonsOf=top;m.replaceChildren(...all.map(b=>{if(!b.mb){const e=b.mb=document.createElement('button');e.innerHTML=`<img alt="" src="${TH[b.id]}">${b.name}`;e.onclick=()=>goTo(b.i);}return b.mb;}));}all.forEach(b=>mark(b.mb,b===t));measure();}
const say=t=>{$('#live').textContent=t;};
function setRate(r){live=r===1&&Math.abs(now-Date.now())<1500;rate=r;document.querySelectorAll('#rates button').forEach(e=>{e.classList.toggle('on',+e.dataset.r===r);e.setAttribute('aria-pressed',+e.dataset.r===r);});rateName=live?'Real time':r===1?'Normal speed':RATES.find(q=>q[0]===r)[1];$('#rl').textContent=rateName;$('#nowb').hidden=live;}
let rateName='';const topen=v=>{cls('topen',v);$('#db').setAttribute('aria-expanded',v);};$('#db').onclick=()=>{if(tall||low)topen(!root.classList.contains('topen'));};
document.querySelectorAll('#rates button').forEach(e=>e.onclick=()=>setRate(+e.dataset.r));$('#nowb').onclick=()=>{now=Date.now();setRate(1);orbits(true);topen(false);};

const TOUR=['sun','mercury','venus','earth','moon','mars','jupiter','europa','saturn','titan','uranus','neptune','pluto'].map(n=>ix[n]);
function tourNext(n){st.tour+=n;if(st.tour>=TOUR.length||st.tour<0){endTour();return;}goTo(TOUR[st.tour],{tour:1});tourBar();}
function tourBar(){const on=st.tour>=0;$('#tb').hidden=!on;$('#tour').hidden=on;cls('tour',on);if(on)$('#tn').textContent=(tall||low?'':'Tour ')+`${st.tour+1} of ${TOUR.length}`;}
function endTour(){st.tour=-1;tourBar();}
$('#tour').onclick=()=>{st.tour=-1;tourNext(1);};$('#tnx').onclick=()=>tourNext(1);$('#tex').onclick=endTour;
function overview(){const a=AU*(W<H?95:62);goTo(0,{off:[a*.25,a*.62,a*.74],over:1});say('The whole system');}
$('#all').onclick=overview;$('#lines').onclick=e=>{st.lines=!st.lines;st.hideNames=!st.lines;$('#lines').setAttribute('aria-pressed',st.lines);if(st.lines){B.forEach(b=>b.o&&(b.o.visible=true));orbits(true);}};
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{});
const hp=$('#hp'),shut=()=>{if(hp.close)hp.close();else hp.removeAttribute('open');};
$('#help').onclick=()=>{if(hp.open)return shut();keys.clear();btnFly=0;cruise=false;topen(false);if(hp.showModal)hp.showModal();else hp.setAttribute('open','');hp.scrollTop=0;};$('#hx').onclick=shut;hp.onclick=e=>{if(e.target===hp)shut();};
document.querySelectorAll('a[href^="http"],a[href$=".txt"]').forEach(a=>{a.target='_blank';a.rel='noopener';});
/* the address follows along: #saturn */
function addr(id){if(id===addr.v)return;addr.v=id;try{history.replaceState(null,'','#'+id);}catch(e){}}
function fromAddr(){const h=location.hash.slice(1).toLowerCase();return h==='system'?-1:Object.prototype.hasOwnProperty.call(ix,h)?ix[h]:null;}
addEventListener('hashchange',()=>{const i=fromAddr();if(i===null||!ready)return;if(!st.started)begin();if(i<0)overview();else goTo(i);});
$('#cx').onclick=()=>showCard(null);
const setM=m=>{st.mult=clamp(m,.1,10);$('#sp').value=Math.log10(st.mult);};$('#sp').oninput=e=>{st.mult=10**+e.target.value;};
function begin(t){if(st.started)return;st.started=true;document.body.classList.add('go');measure();setTimeout(()=>{$('#start').hidden=true;},700);if(t){st.tour=-1;tourNext(1);}else showCard(st.tgt);rail();if(!t){hint();if(tall&&!st.fold&&rm.b-rm.t<190)fold(true);}}
let hintT;function unhint(){const h=$('#hint');if(h.hidden)return;h.hidden=true;clearTimeout(hintT);measure();}
// on a phone the hint stands under the speed, or beside it when held sideways, however tall that box is
function hintPlace(){const h=$('#hint');h.style.top=h.style.left='';if(h.hidden||!(tall||low)||root.classList.contains('card'))return;const s=$('#speed').getBoundingClientRect();if(!s.width)return;if(tall)h.style.top=Math.round(s.bottom+10)+'px';else{const r=h.getBoundingClientRect();if(r.left<s.right+10)h.style.left=Math.round(s.right+10+r.width/2)+'px';}}
function hint(t){const h=$('#hint');h.innerHTML=t||(touch?'Tap a planet to fly there. Drag to look around.':'Click any planet to fly there, or hold <b>W</b> to fly yourself. Drag to look around.');h.hidden=false;clearTimeout(hintT);hintT=setTimeout(unhint,14000);measure();fit();if(st.fit&&!calm){h.style.opacity=0;setTimeout(()=>h.style.opacity='',1300);}}
let ready=false;const start=t=>{if(ready)return begin(t);window.WANT=t?2:1;$('#load').textContent='Taking off as soon as Earth is here\u2026';};$('#go').onclick=()=>start();$('#go2').onclick=()=>start(1);
/* ---------- hands ---------- */
let btnFly=0,seen=false;const pt=new Map();
canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);pt.set(e.pointerId,[e.clientX,e.clientY]);drag=[e.clientX,e.clientY];moved=0;seen=!$('#hint').hidden;st.spin=[0,0];if(document.activeElement)document.activeElement.blur();});
canvas.addEventListener('pointermove',e=>{const o=pt.get(e.pointerId);if(!o)return;const q=[e.clientX,e.clientY];if(pt.size===2){const ot=[...pt].find(p=>p[0]!==e.pointerId)[1],a=Math.hypot(o[0]-ot[0],o[1]-ot[1]),b=Math.hypot(q[0]-ot[0],q[1]-ot[1]);if(st.mode==='orbit'&&b>5){st.zoom=(st.zoom||0)+Math.log(a/b);st.free=true;st.fit=0;}unhint();pt.set(e.pointerId,q);moved+=9;return;}
 const dx=q[0]-o[0],dy=q[1]-o[1];moved+=Math.abs(dx)+Math.abs(dy);pt.set(e.pointerId,q);if(!st.started){if(moved>8)start();if(!st.started)return;}if(seen&&moved>8)unhint();if(st.mode==='trip')return;const k=(st.mode==='orbit'?Math.PI*1.1:fov*D2R*1.2)/H,t=Math.max(8,e.timeStamp-(drag[2]||0))/1000;drag[2]=e.timeStamp;
 if(st.mode==='orbit'){orbitDrag(dx*k,dy*k);st.spin=[clamp(dx*k/t,-3,3)*.6,clamp(dy*k/t,-3,3)*.6];}else{st.yaw+=dx*k;st.pit=clamp(st.pit+dy*k,-1.5,1.5);st.spin=[clamp(dx*k/t,-2,2)*.5,clamp(dy*k/t,-2,2)*.5];}});
const up=e=>{if(!pt.has(e.pointerId))return;pt.delete(e.pointerId);if(!pt.size){if(drag&&e.timeStamp-(drag[2]||0)>90)st.spin=[0,0];drag=null;}if(e.type==='pointerup'&&moved<(e.pointerType==='touch'?12:6)){topen(false);const i=pick(e.clientX,e.clientY);if(!st.started){if(i===ix.earth)start();}else if(i>=0)goTo(i);}};
canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
function pick(x,y){let best=-1,bd=1e30;for(const b of B){if(!b.rel||dot(b.rel,fwd(st.yaw,st.pit))<=0)continue;V.set(...b.rel).project(cam);const d=Math.hypot((V.x*.5+.5)*W-x,(-V.y*.5+.5)*H-y);if(d<Math.max(b.px,12)&&b.d<bd&&(b.px>1.5||b.sh)){best=b.i;bd=b.d;}}return best;}
canvas.addEventListener('wheel',e=>{e.preventDefault();if(!st.started)return;unhint();const d=clamp(e.deltaY*(e.deltaMode?30:1),-150,150);if(st.mode==='orbit'){st.zoom=(st.zoom||0)+d*.0022;st.free=true;st.fit=0;}else if(st.mode==='fly')setM(st.mult*Math.exp(-d*.002));},{passive:false});
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;const k=e.key.toLowerCase();if(hp.open){if((k==='h'||k==='?')&&!e.repeat)shut();return;}if(!st.started){if((k==='enter'||k===' ')&&!e.target.closest('button,a'))start();return;}
 if(k===' '){if(e.target.closest('button'))return;e.preventDefault();if(st.mode!=='fly'){cruise=true;}else cruise=!cruise;return;} if(e.target.id==='sp'&&k.startsWith('arrow'))return;
 if(k.startsWith('arrow'))e.preventDefault();if(k==='escape'){topen(false);showCard(null);}
 if(/^[0-9]$/.test(k)&&!e.repeat){goTo(PL[(+k+9)%10].i);return;}if((k==='h'||k==='?')&&!e.repeat)$('#help').click();if(k==='o'&&!e.repeat)overview();if(k==='l'&&!e.repeat)$('#lines').click();if(k==='t'&&!e.repeat&&st.tour<0)$('#tour').click();keys.add(k);});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',()=>{keys.clear();btnFly=0;});
document.addEventListener('click',e=>{if(e.detail&&document.activeElement&&document.activeElement.id!=='sp')document.activeElement.blur();});
{const j=$('#joy'),n=j.firstElementChild;let id=null;const mv=e=>{const r=j.getBoundingClientRect();let x=(e.clientX-r.left-r.width/2)/(r.width/2),y=(e.clientY-r.top-r.height/2)/(r.height/2);const l=Math.hypot(x,y);if(l>1){x/=l;y/=l;}joy=[x,y];n.style.transform=`translate(${x*34}px,${y*34}px)`;};
 j.onpointerdown=e=>{id=e.pointerId;j.setPointerCapture(id);mv(e);};j.onpointermove=e=>{if(e.pointerId===id)mv(e);};j.onpointerup=j.onpointercancel=()=>{id=null;joy=null;n.style.transform='';};
 const f=$('#fly'),b=$('#back');for(const [el,d] of [[f,1],[b,-1]]){el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);btnFly=d;};el.onpointerup=el.onpointercancel=()=>{btnFly=0;};el.oncontextmenu=e=>e.preventDefault();}}
/* ---------- read-outs ---------- */
const DS=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric'}),DF=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long',year:'numeric'}),TF=new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit'});
let rt=0;function readouts(dt){rt+=dt;if(rt<.12)return;rt=0;const d=new Date(now);const cp=tall||low;$('#dt').textContent=(cp?DS:DF).format(d);$('#tm').textContent=cp&&!live?rateName:rate>4000?'':TF.format(d);if(st.mode==='fly'&&(st.ref||len(st.off)<B[0].r*60))addr(B[st.ref].id);
 const s=st.sp||0,l=s/C;let a,u;if(st.mode==='orbit'){a=st.over?'Whole system':'Circling';u=st.over?'':B[st.tgt].name;}else if(s<1){a='Still';u=cruise?'':touch?'hold Fly to go':'hold W or ↑ to fly';}else if(l<.1){a=nf(+s.toPrecision(3));u='km a second';}else{a=nf(+l.toPrecision(3))+' ×';u='the speed of light';}
 $('#sv').textContent=a;$('#su').textContent=u;const [al,n]=nearest(world());$('#nr').textContent=st.mode==='orbit'?`${dist(Math.max(0,len(st.off)-B[st.tgt].r))} ${st.over?'from the Sun':'above it'}`:`${B[n].name} is ${dist(Math.max(0,len(sub(world(),B[n].p))-B[n].r))} away`;$('#thr').hidden=st.mode!=='fly';$('#stop').hidden=!cruise;}
$('#stop').onclick=()=>{cruise=false;};
/* ---------- start ---------- */
place();{const e=B[ix.earth],s=norm(mul(e.p,-1)),a=112*D2R,c=Math.cos(a),n=Math.sin(a);const v=norm([s[0]*c+s[2]*n,.24,-s[0]*n+s[2]*c]);st.off=mul(v,e.r*3.9);const L=look(mul(st.off,-1));st.yaw=L[0];st.pit=L[1];}
size();setRate(1);setM(1);B.forEach(b=>b.o&&(b.o.visible=true));orbits(true);rail();
// How sharp: less after two slow stretches in a row, back up when it runs well. A level that failed is tried again after 20 seconds, then 40, at most every 5 minutes.
const best0=pr;let last=performance.now(),acc=[],T0=last,raf,slow=0,floor=1,lid=best0,lidT=0,lidW=20000,lost=false;
function pace(t,raw){if(raw>.5||document.visibilityState!=='visible'){acc=[];return;}acc.push(raw);if(acc.length<45)return;acc.sort((a,b)=>a-b);const m=acc[22];acc=[];if(t-T0<4000)return;floor=Math.min(floor,m);if(t>lidT)lid=best0;
 if(m>.036){if(++slow>1&&pr>.5){slow=0;if(t-pace.up<12000){lidW=Math.min(3e5,lidW*2);}else lidW=20000;lid=pr*.95;lidT=t+lidW;pr=Math.max(.5,pr*.85);size();}}
 else{slow=0;if((m<.022||m<floor*1.12)&&pr<lid-.01){pace.up=t;pr=Math.min(lid,pr*1.12);size();}}}pace.up=-1e9;
function frame(t){const raw=(t-last)/1000,dt=Math.min(.1,Math.max(.001,raw));last=t;if(!lost){step(dt);draw(dt,(t-T0)/1000);readouts(dt);pace(t,raw);}
 if(!window.__hold)raf=requestAnimationFrame(frame);}
document.addEventListener('visibilitychange',()=>{last=performance.now();acc=[];slow=0;if(document.visibilityState==='visible'&&!lost)readouts(1);});
let lostT;canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;$('#lt').textContent='The graphics stopped for a moment. Starting them again\u2026';$('#lb').hidden=true;$('#lost').hidden=false;clearTimeout(lostT);lostT=setTimeout(()=>{$('#lt').textContent='The graphics on this device have stopped.';$('#lb').hidden=false;$('#lb').focus();},4000);});
// everything that was on the graphics chip is sent again: pictures, the plain dots, and the ones drawn smaller, which are drawn anew first
function resend(){for(const t of [...dots,...slots.map(s=>s.tex)])if(t){if(t.userData.im)shrink(t.image,t.userData.im);t.needsUpdate=true;}}
canvas.addEventListener('webglcontextrestored',()=>{clearTimeout(lostT);resend();lost=false;$('#lost').hidden=true;last=performance.now();size();});$('#lb').onclick=()=>location.reload();
if(document.fonts)document.fonts.ready.then(measure);
const deep=fromAddr();if(deep===null)cls('deep',0);else $('#load').textContent=deep<0?'Bringing the planets closer\u2026':`Bringing ${B[deep].name} closer\u2026`;
if(tall&&H<640)fold(true);requestAnimationFrame(t=>{last=t;frame(t);});
{const first=deep===null?ix.earth:Math.max(0,deep);Promise.race([Promise.all(slots.filter(s=>!s.b||s.b.i===first).map(s=>load(s,deep!==null))),wait(20000)]).then(()=>{ready=true;PL.forEach(b=>{const m=b.btn.firstChild;m.src=m.dataset.src;});
 if(window.WANT===2)begin(1);else if(deep!==null){st.fast=1;begin();if(deep<0){overview();step(9);}else{goTo(deep,{fast:1});step(9);}hint();st.shift=0;draw(3,0);}else if(window.WANT)begin();
 document.body.classList.add('ready');});}
window.__s={TOUR,kept,get rm(){return rm;},get fov(){return fov;},st,B,ix,goTo,step,draw,begin,overview,gpu,pace,slots,load,lite,cap,R,orbits,get orbN(){return orbN;},get live(){return live;},get lost(){return lost;},get dock(){return dock;},get pr(){return pr;},set pr(v){pr=v;size();},get now(){return now;},set now(v){now=v;live=false;},readouts,world,nearest,keys,get mem(){return slots.reduce((a,s)=>a+(s.tex?s.tex.image.width*s.tex.image.height*4*1.333:0),0)/1048576;},vis:(n,v)=>{({sky,stars,glow})[n].visible=v;}};
