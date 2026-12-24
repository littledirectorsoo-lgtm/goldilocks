/* EP2 기준 장면 — 유림이 선반 밑에 숨고, 마트 아주머니가 통로를 지나간다.
   배경: Blender 모델 + Cycles 로 구운 빛 3그룹(A 창·냉장고, B 형광등, C 창고 알전구). 실시간: 형광등 깜빡임, 인물, 인물 그림자, 피사계심도 */
'use strict';
const V=THREE.Vector3,Qn=THREE.Quaternion,PI=Math.PI,clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);},damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
const qs=new URLSearchParams(location.search),CAP=qs.has('cap'),MOB=qs.get('q')==='m'||(/Mobi|Android/i.test(navigator.userAgent)&&qs.get('q')!=='h');
const $=s=>document.querySelector(s);
const ren=new THREE.WebGLRenderer({canvas:$('#c'),antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:CAP});ren.autoClear=true;ren.outputEncoding=THREE.LinearEncoding;ren.setClearColor(0x020303,1);
const SC=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,16/9,.1,40);
const U={uT:{value:0},gA:{value:.55},gB:{value:1},gC:{value:1},shB:{value:null},shC:{value:null},mB:{value:new THREE.Matrix4()},mC:{value:new THREE.Matrix4()},occ:{value:Array.from({length:8},()=>new THREE.Vector4(0,-9,0,.1))},lpB:{value:new V(6.9,3.74,-1.45)},lpC:{value:new V(11.75,3,-4.6)},shT:{value:1/1024},uPx:{value:6},uCd:{value:new V(1,0,0)},uRoom:{value:1}};
/* 받기·준비 공통: 압축 모델(.bin), 화면을 멈추지 않는 준비 */
const tick=()=>new Promise(r=>{let d=0;const f=()=>{if(!d){d=1;r();}};requestAnimationFrame(()=>setTimeout(f,0));setTimeout(f,20);});
/* .bin = gzip( 머리글 길이 u32 | 머리글 json | 배열들 ). 못 풀면 같은 이름의 .json 을 받는다 */
async function getJ(u){if(window.DecompressionStream)try{const r=await fetch(u.replace(/\.json$/,'.bin'));if(!r.ok)throw r.status;const b=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),n=new Uint32Array(b,0,1)[0],h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),o0=4+n;let sl=performance.now();
 const un=async a=>{const [o,l,f]=a,s=new Uint8Array(b,o0+o,l);if(!f)return s.slice().buffer;const d=new Uint8Array(l),w=f[1],m=l/w;for(let k=0;k<w;k++){const p=k*m;for(let i=0,j=k;i<m;i++,j+=w)d[j]=s[p+i];}if(f[0]==='z'){const q=w===4?new Uint32Array(d.buffer):new Uint16Array(d.buffer);let v=0;for(let i=0;i<q.length;i++){const z=q[i];v+=(z>>>1)^-(z&1);q[i]=v;}}if(performance.now()-sl>12){await tick();sl=performance.now();}return d.buffer;};
 const go=async x=>{if(x&&typeof x==='object'){if(x.$)return un(x.$);for(const k in x)if(x[k]&&typeof x[k]==='object')x[k]=await go(x[k]);}return x;};return await go(h);}catch(e){console.warn('bin',u,e);}
 const r=await fetch(u);if(!r.ok)throw u;return r.json();}
const dec=s=>{if(typeof s!=='string')return s;const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a.buffer;};
/* 그림: 크롬 계열은 다른 줄기에서 풀어 온다 */
const BMP=!!window.createImageBitmap&&/Chrome\//.test(navigator.userAgent);
async function getT(u,flip){if(BMP)try{const r=await fetch(u);if(!r.ok)throw r.status;const i=await createImageBitmap(await r.blob(),{imageOrientation:flip===false?'none':'flipY',premultiplyAlpha:'none'});const t=new THREE.Texture(i);t.flipY=false;t.needsUpdate=true;if(/\.jpg$/.test(u))t.format=THREE.RGBFormat;return t;}catch(e){console.warn('img',u,e);}
 return new Promise((r,j)=>new THREE.TextureLoader().load(u,t=>{t.flipY=flip!==false;const go=()=>r(t);t.image.decode?t.image.decode().then(go,go):go();},undefined,j));}
/* 준비: 셰이더는 한꺼번에 맡겨 놓고 기다리고, 그림과 모양은 조금씩 올린다. L=[[장면,카메라,그릴 곳],…] */
async function warm(ren,L,mats,all){const gl=ren.getContext(),ext=gl.getExtension('KHR_parallel_shader_compile'),S=new Set(),old=ren.getRenderTarget();
 for(const [s,c,rt] of L){ren.setRenderTarget(rt);ren.compile(s,c);ren.setRenderTarget(old);await tick();}
 for(const [m,rt] of mats||[]){const s=new THREE.Scene();s.add(new THREE.Mesh(new THREE.BufferGeometry(),m));ren.setRenderTarget(rt);ren.compile(s,L[0][1]);ren.setRenderTarget(old);}
 const add=t=>{if(t&&t.isTexture&&t.version>0&&t.image&&!t.isWebGLRenderTargetTexture&&!t.isDepthTexture)S.add(t);};for(const [s] of L)s.traverse(o=>{for(const m of [].concat(o.material||[])){for(const k in m)if(m[k]&&m[k].isTexture)add(m[k]);if(m.uniforms)for(const k in m.uniforms)add(m.uniforms[k].value);}});
 for(const t of S){ren.initTexture(t);await tick();}
 if(ext){const t0=performance.now();while(performance.now()-t0<12000&&ren.info.programs.some(p=>!gl.getProgramParameter(p.program,ext.COMPLETION_STATUS_KHR)))await tick();}else for(const p of ren.info.programs.slice()){gl.getProgramParameter(p.program,gl.LINK_STATUS);await tick();}
 const rt0=L[0][2],tiny=new THREE.WebGLRenderTarget(4,4,rt0?{type:rt0.texture.type,minFilter:rt0.texture.minFilter,magFilter:rt0.texture.magFilter}:{});if(rt0&&rt0.depthTexture)tiny.depthTexture=new THREE.DepthTexture(4,4,rt0.depthTexture.type);const au=ren.shadowMap.autoUpdate;ren.shadowMap.autoUpdate=false;
 for(const [s,c] of L){const O=[],hid=[];s.traverse(o=>{if(o.isMesh||o.isPoints||o.isLine||o.isSprite)O.push([o,o.layers.mask,o.frustumCulled]);if(all&&!o.visible){let li=0;o.traverse(q=>{if(q.isLight)li=1;});if(!li)hid.push(o);}});hid.forEach(o=>o.visible=true);O.forEach(q=>{q[0].layers.mask=0;q[0].frustumCulled=false;});
  const put=()=>{ren.setRenderTarget(tiny);ren.render(s,c);ren.setRenderTarget(old);};let n=0,k=0;for(let i=0;i<O.length;i++){const o=O[i][0];o.layers.mask=1;const g=o.geometry;const pa=g&&g.attributes.position;if(pa&&!pa._w){pa._w=1;n+=pa.count;}k++;if(n>30000||k>=14||i===O.length-1){try{put();}catch(e){console.warn('warm',e);}for(let j=i-k+1;j<=i;j++)O[j][0].layers.mask=0;n=k=0;hid.forEach(o=>o.visible=false);await tick();hid.forEach(o=>o.visible=true);}}
  hid.forEach(o=>o.visible=false);O.forEach(q=>{q[0].layers.mask=q[1];q[0].frustumCulled=q[2];});}
 /* 그림자 → 후처리: 한 장씩 */if(ren.shadowMap.enabled){ren.shadowMap.needsUpdate=true;ren.setRenderTarget(tiny);ren.render(L[0][0],L[0][1]);ren.setRenderTarget(old);await tick();}
 for(const [m,rt] of mats||[]){const s=new THREE.Scene(),q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),m);q.frustumCulled=false;s.add(q);ren.setRenderTarget(rt);ren.render(s,L[0][1]);ren.setRenderTarget(old);await tick();}
 tiny.dispose();ren.shadowMap.autoUpdate=au;}
/* 맡긴 그림이 정말 다 그려질 때까지 화면을 멈추지 않고 기다린다 */
async function gpuDone(ren){const gl=ren.getContext();if(!gl.fenceSync)return;const f=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();const t=performance.now();while(performance.now()-t<8000){const r=gl.clientWaitSync(f,0,0);if(r===gl.ALREADY_SIGNALED||r===gl.CONDITION_SATISFIED||r===gl.WAIT_FAILED)break;await tick();}gl.deleteSync(f);}
ren.debug.checkShaderErrors=CAP||qs.has('dbg');
/* ---------- 공통 셰이더 조각 ---------- */
const COMMON=`
vec3 s2l(vec3 c){return pow(c,vec3(2.2));}
float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float upk(vec4 v){return dot(v,vec4(1.,1./255.,1./65025.,1./16581375.));}
float shadow(sampler2D m,mat4 M,vec3 p,float r,float bias){vec4 q=M*vec4(p,1.);if(q.w<=0.)return 0.;vec3 s=q.xyz/q.w*.5+.5;if(s.x<.01||s.y<.01||s.x>.99||s.y>.99)return 0.;float o=0.;float a=h31(p*91.)*6.28;for(int i=0;i<SN;i++){float k=(float(i)+.5)/float(SN),t=a+float(i)*2.4;vec2 u=s.xy+vec2(cos(t),sin(t))*sqrt(k)*r;o+=step(upk(texture2D(m,u))+bias,s.z);}return o/float(SN);}
`;
const FOGF=`vec3 haze(vec3 c,vec3 w,float d){float f=1.-exp(-max(d-13.,0.)*.022);return mix(c,vec3(.030,.044,.046)*(.4+gA*.6),f);}`;
let LSC;
function roomMat(o){return new THREE.ShaderMaterial({uniforms:Object.assign({tA:{value:o.tex},lA:{value:o.lA||null},lB:{value:o.lB||null},lC:{value:o.lC||null},S:{value:LSC},uRef:{value:null},uRefM:{value:new THREE.Matrix4()},uRefK:{value:0}},U),defines:Object.assign({SN:MOB?6:14},o.shell?{SHELL:1}:{}),side:THREE.DoubleSide,
 vertexShader:`attribute vec4 col;attribute vec3 aA,aB,aC;varying vec2 vU;varying vec4 vC;varying vec3 vN,vW,vA,vB,vCc;uniform vec3 S;void main(){vU=uv;vN=normal;vW=position;
 #ifndef SHELL
 vC=col;vA=aA*aA*S.x;vB=aB*aB*S.y;vCc=aC*aC*S.z;
 #endif
 gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
 fragmentShader:`precision highp float;uniform sampler2D tA,lA,lB,lC,shB,shC,uRef;uniform mat4 mB,mC,uRefM;uniform float gA,gB,gC,uT,uRefK,uPx,uRoom;uniform vec3 S;uniform vec4 occ[8];varying vec2 vU;varying vec4 vC;varying vec3 vN,vW,vA,vB,vCc;${COMMON}${FOGF}
 void main(){vec3 V=normalize(cameraPosition-vW);vec3 N=dot(vN,vN)>1e-5?normalize(vN):V;if(dot(N,V)<0.)N=-N;float mt=0.;vec3 A,B,C,al;
 #ifdef SHELL
 al=s2l(texture2D(tA,vU).rgb);A=texture2D(lA,vU).rgb;B=texture2D(lB,vU).rgb;C=texture2D(lC,vU).rgb;A*=A*S.x;B*=B*S.y;C*=C*S.z;
 #else
 mt=floor(vC.a*255.+.5);al=s2l(texture2D(tA,vU).rgb)*s2l(vC.rgb);A=vA;B=vB;C=vCc;
 #endif
 float sb=shadow(shB,mB,vW+N*.03,.010,.0012),sc=shadow(shC,mC,vW+N*.03,.0045,.0010);
 vec3 L=A*gA+B*gB*(1.-sb*.86)+C*gC*(1.-sc*.93);
 float ao=1.;for(int i=0;i<8;i++){vec3 d=occ[i].xyz-vW;float r2=occ[i].w*occ[i].w;float dl=dot(d,d);ao*=1.-.72*max(0.,.35+.65*dot(N,d)/sqrt(dl+1e-5))*r2/(dl+r2*.55);}L*=clamp(ao,0.,1.);{float q=(vW.x-uPx)/2.5;L*=mix(.50,1.22,exp(-q*q))*uRoom;}
 vec3 c=al*L;float lum=dot(L,vec3(.3,.5,.2));
 vec3 R=reflect(-V,N);float fr=pow(1.-max(dot(N,V),0.),5.);
 #ifdef SHELL
 if(N.y>.5){float wet=smoothstep(.055,.004,dot(al,vec3(.33)));float n=n3(vW*vec3(3.,1.,3.));float gl=.018+.10*wet+fr*.5;
  if(uRefK>0.){vec4 q=uRefM*vec4(vW,1.);vec2 u=q.xy/q.w;vec2 j=(vec2(n3(vW*46.),n3(vW*46.+9.))-.5)*.006;vec3 r=vec3(0.);for(int i=-2;i<=2;i++)r+=texture2D(uRef,u+j+vec2(float(i)*.0022,abs(float(i))*.004)).rgb;c+=r*.2*gl*3.2*(.5+n)*uRefK;}
  else c+=L*gl*.5;}
 #else
 if(mt>.5&&mt<3.5){float sh=mt<1.5?18.:mt<2.5?26.:90.;float st=pow(max(0.,1.-abs(R.y-.80)*1.6),sh*.28)*(.5+.5*smoothstep(-.6,.3,R.z+.4));float kk=(mt<1.5?.10:mt<2.5?.16:.34);c+=vec3(.86,1.,.93)*(st*gB*lum*kk*2.2)+L*(fr*.25+.02);
  if(mt>2.5){float bk=pow(max(0.,-R.z),2.);c+=al*gA*bk*.8;}}
 if(mt>3.5){float gB=gB*uRoom,gA=gA*uRoom;if(mt<4.5)c=vec3(.84,1.,.92)*4.2*gB;else if(mt<5.5)c=vec3(.66,.93,1.)*2.6*gA*1.4;else if(mt<6.5)c=vec3(1.,.55,.22)*7.*gC;else c=vec3(.60,.72,.80)*1.5*(.75+.25*smoothstep(0.,3.,vW.y));}
 #endif
 gl_FragColor=vec4(haze(c,vW,distance(cameraPosition,vW)),1.);}`});}
function charMat(v2,fur){return new THREE.ShaderMaterial({skinning:true,uniforms:Object.assign({tC:{value:null},tN:{value:null},mw:{value:new THREE.Vector4()},ms:{value:0},uRim:{value:new V()},uEye:{value:1},uEyeD:{value:1},uRimD:{value:new V(.75,.45,-.35)},eA:{value:new V()},eB:{value:new V()},uSock:{value:0},uOut:{value:0},uKey:{value:new V(.80,1,.88)},pc:{value:Array.from({length:18},()=>new V())},uY:{value:new V(.3,1,2)},uGl:{value:0},uSway:{value:new V()},uHd:{value:new V()},uHr:{value:new THREE.Vector2(.2,.36)},uFl:{value:0},uDim:{value:1},uSt:{value:0},uSh:{value:new THREE.Vector4(0,1,.2,0)}},U),side:THREE.DoubleSide,defines:Object.assign({SN:MOB?4:8},v2?{V2:1}:{},fur?{FUR:1,FD:MOB?'520.':'720.'}:{}),
 vertexShader:`attribute float mt;varying vec4 vC;varying float vM;varying vec3 vN,vW,vR;uniform vec3 uSway,uHd;uniform vec2 uHr;
 #ifdef V2
 attribute float ao;attribute vec3 d0,d1,d2,d3;varying vec2 vU;varying mat3 vS;uniform vec4 mw,uSh;uniform float ms,uSt;
 #ifdef FUR
 uniform float sh,fl;varying vec3 vF;
 #endif
 #else
 attribute vec4 col;
 #endif
 #include <skinning_pars_vertex>
 void main(){vM=mt;vR=position;vec3 objectNormal=normal;vec3 transformed=position;float hm=mt;
 #ifdef V2
 vC=vec4(1.,1.,1.,ao);vU=uv;transformed+=(d0*mw.x+d1*mw.y+d2*mw.z+d3*mw.w)*ms;hm=mt>15.5?mt-16.:mt;
 #ifdef FUR
 vF=position;transformed+=normal*sh*fl+vec3(0.,-1.,0.)*sh*sh*fl*.55;
 #endif
 #else
 vC=col;
 #endif
 #ifdef V2
 /* 얼굴 늘어남: 눈 아래로 갈수록 끌려 내려가고 볼이 패인다. uSh = (머리 뼈 번호, 눈 높이, 눈~턱 길이, 앞뒤 기준) */
 if(uSt>.001){vec4 hq=step(abs(skinIndex-uSh.x),vec4(.5));float hw=dot(hq,skinWeight),q=clamp((uSh.y-.012-position.y)/uSh.z,0.,1.25),fr=smoothstep(uSh.w-.05,uSh.w+.09,position.z)*hw;float k=pow(q,1.35)*uSt*fr;transformed.y-=k*uSh.z*.95;transformed.x*=1.-.15*min(k,1.6)*(1.-smoothstep(.55,.85,q))+.20*min(k,1.6)*smoothstep(.72,1.05,q);transformed.z-=.10*uSh.z*k*(1.-abs(q-.55));float up=max(0.,position.y-uSh.y-.03);transformed.y+=up*.22*uSt*hw;objectNormal=normalize(objectNormal*vec3(1.+.17*k,1./(1.+.8*uSt*fr*step(.01,q)),1.));}
 #endif
 #include <skinbase_vertex>
 #include <skinnormal_vertex>
 #include <skinning_vertex>
 vec4 w=modelMatrix*vec4(transformed,1.);
 #ifdef V2
 vS=mat3(modelMatrix)*mat3(skinMatrix);
 #endif
 if(hm>.5&&hm<1.5){float k=smoothstep(uHr.x,uHr.y,distance(position,uHd));w.xyz+=uSway*k*k;}
 vW=w.xyz;vN=normalize(mat3(modelMatrix)*objectNormal);gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`precision highp float;varying vec4 vC;varying float vM;uniform vec3 uRim;uniform float uEye;uniform vec3 uKey;uniform float uEyeD;uniform vec3 uRimD,eA,eB;uniform float uSock,uOut;
 #ifdef V2
 varying vec2 vU;varying mat3 vS;uniform sampler2D tC,tN;
 #ifdef FUR
 uniform float sh,fl;varying vec3 vF;
 #endif
 #endif
varying vec3 vN,vW,vR;uniform vec3 pc[18];uniform vec3 uY,lpB,lpC,uCd;uniform float gA,gB,gC,uT,uGl,uFl,uDim;uniform sampler2D shB,shC;uniform mat4 mB,mC;${COMMON}${FOGF}
 vec3 cube(int b,vec3 n){vec3 q=n*n;vec3 r=vec3(0.);
  if(b==0)r=q.x*(n.x>0.?pc[0]:pc[1])+q.y*(n.y>0.?pc[2]:pc[3])+q.z*(n.z>0.?pc[4]:pc[5]);
  else if(b==1)r=q.x*(n.x>0.?pc[6]:pc[7])+q.y*(n.y>0.?pc[8]:pc[9])+q.z*(n.z>0.?pc[10]:pc[11]);
  else r=q.x*(n.x>0.?pc[12]:pc[13])+q.y*(n.y>0.?pc[14]:pc[15])+q.z*(n.z>0.?pc[16]:pc[17]);return r;}
 vec3 amb(vec3 n,float y){return y<uY.y?mix(cube(0,n),cube(1,n),smoothstep(uY.x,uY.y,y)):mix(cube(1,n),cube(2,n),smoothstep(uY.y,uY.z,y));}
 float hf(vec3 p){float m=vM>15.5?vM-16.:vM;if(m<.5)return n3(p*230.)*.35+n3(p*90.)*.4-smoothstep(.55,.95,n3(p*760.))*.22;if(m<1.5)return n3(p*vec3(260.,60.,120.))*.8;if(m<2.5)return 0.;if(m<3.5)return (sin(p.x*900.)*sin(p.y*700.)*.5+n3(p*300.))*.7;if(m<4.5)return n3(p*120.)*.5;if(m<5.5)return n3(p*vec3(520.,300.,520.))*.8+n3(p*60.)*.7;if(m<6.5)return 0.;if(m<8.5)return n3(p*170.)*.5;if(m<9.5)return n3(p*400.)*2.;return 0.;}
 void main(){vec3 V=normalize(cameraPosition-vW),N=dot(vN,vN)>1e-5?normalize(vN):V;float m=floor(vM+.5);vec3 al=s2l(vC.rgb);float dk=1.,hs=0.;
  #ifdef V2
  al=s2l(texture2D(tC,vU).rgb);dk=.45;
  #ifdef FUR
  {vec3 p=vF+(vec3(n3(vF*70.),n3(vF*70.+7.),n3(vF*70.+13.))-.5)*sh*fl*1.5;vec3 q=p*FD;float h=h31(floor(q)+3.);vec3 e=fract(q)-.5;if(h<sh*.92+.02||length(e)>(1.02-sh*.62))discard;al*=mix(.55,1.45,sh)*(.8+.4*h);}
  #endif
  if(m>16.5&&m<17.5){/* 머리카락 판 → 가닥 */float q=(vU.x-.125)/.875*8.,id=floor(q),lu=clamp((fract(q)-.08)/.84,0.,1.),lt=clamp((fract(vU.y/.12*3.)-.06)/.88,0.,1.);float sx=lu*9.+sin(lt*5.+id*1.7)*.35*lt,si=floor(sx),r1=h31(vec3(si,id,3.)),r2=h31(vec3(si,id,9.));float wd=.62*(1.-smoothstep(.25+.35*r1,.62+.40*r2,lt)*.98);if(abs(fract(sx)-.5+.22*sin(lt*7.+r1*6.)*lt)>wd)discard;al*=(.55+.85*r2)*(.45+.75*(1.-2.*abs(fract(sx)-.5)));hs=r1;
   vec2 gu=vec2(dFdx(lu),dFdy(lu));vec3 Tg=dFdx(vW)*gu.y-dFdy(vW)*gu.x;if(dot(Tg,Tg)>1e-14){Tg=normalize(Tg);vec3 H1=normalize(normalize(lpB-vW)+V);float th=dot(Tg,H1)+(r1-.5)*.16;hs=pow(max(1.-th*th,0.),70.)*(.4+.6*r2);}}
  if(m>15.5)m-=16.;else{vec3 tn=vS*(texture2D(tN,vU).rgb*2.-1.);if(dot(tn,tn)>1e-6)N=normalize(tn);}
  #endif
  {float h=hf(vR)*.0011*dk;vec3 dx=dFdx(vW),dy=dFdy(vW);float hx=dFdx(h),hy=dFdy(h);vec3 r1=cross(dy,N),r2=cross(N,dx);float dt=dot(dx,r1);vec3 g=sign(dt)*(hx*r1+hy*r2);float px=length(dx);vec3 bn=abs(dt)*N-g*smoothstep(.006,.0008,px);if(dot(bn,bn)>1e-24)N=normalize(bn);}
  if(dot(N,V)<0.)N=normalize(N-V*dot(N,V)*1.01);
  float po=0.;if(m<.5){/* 모공·혈색 얼룩 */float p1=n3(vR*760.),p2=n3(vR*330.+4.),mo=n3(vR*48.)*.6+n3(vR*115.+9.)*.4;float nr=smoothstep(.0045,.0012,length(dFdx(vW)));po=smoothstep(.60,.86,p1)*nr;al*=(1.-.09*po)*(.96+.08*p2);al*=mix(vec3(.97,1.01,1.015),vec3(1.05,.95,.93),smoothstep(.30,.70,mo));}
  if(m<.5&&uSock>0.){float q=min(length((vR-eA)*vec3(.8,1.,.6)),length((vR-eB)*vec3(.8,1.,.6)));al*=mix(vec3(1.),vec3(.34,.24,.22),uSock*exp(-q*q/.0011));}float ao=mix(1.,max(vC.a,.34),m<.5?.62:.85);ao*=ao*.35+.65;vec3 col=vec3(0.);float ndv=max(dot(N,V),0.);
  vec3 a=amb(N,vW.y);if(m<.5)a=mix(a,amb(normalize(N+vec3(0.,.5,0.)),vW.y)*vec3(1.25,.72,.6),.22);
  col+=al*a*ao*uDim;
  vec3 lb=lpB-vW;float db=dot(lb,lb);lb/=sqrt(db);vec3 lc=lpC-vW;float dc=dot(lc,lc);lc/=sqrt(dc);
  float sb=1.-shadow(shB,mB,vW+N*.022,.004,.0016),sc=1.-shadow(shC,mC,vW+N*.03,.0025,.0014);
  float w=m<.5?.40:m>8.5&&m<9.5?.45:.06;sb=mix(1.,sb,smoothstep(-.02,.34,dot(N,lb)));if(m<.5)sb=mix(sb,1.,.66);float nb=clamp((dot(N,lb)+w)/(1.+w),0.,1.),nc=clamp((dot(N,lc)+w)/(1.+w),0.,1.);
  vec3 LB=uKey*gB*2.1/(1.+db*.32)*sb,LC=vec3(1.,.93,.80)*gC*9./(3.+dc*.35)*sc*smoothstep(.945,.985,dot(-lc,uCd));
  vec3 sss=m<.5?vec3(1.,.34,.20)*pow(1.-abs(nb*2.-1.),1.6)*.30+vec3(1.,.22,.10)*pow(max(dot(V,-lb),0.),3.)*(1.-ndv)*.9:vec3(0.);
  col+=al*(LB*(nb+sss)+LC*nc)*mix(ao,1.,.35);
  float uk=m>.5&&m<1.5?.35:1.;float gl=m<.5?18.:m<1.5?22.:m<2.5?500.:m<4.5?38.:m<5.5?7.:m<7.5?60.:m<9.5?6.:120.;float ks=m<.5?.055:m<1.5?.028:m<2.5?.9:m<3.5?.01:m<4.5?.085:m<5.5?.018:m<7.5?.30:m<9.5?.004:.4;
  float sp1=pow(max(dot(N,normalize(lb+V)),0.),gl),sp2=pow(max(dot(N,normalize(lc+V)),0.),gl);col+=(LB*sp1+LC*sp2)*ks*(gl*.09+.6)*ao*(m<.5?(.45+.9*n3(vR*70.))*(1.-.5*po):1.);
  float fr=pow(1.-ndv,3.2);col+=amb(normalize(N-V*.9),vW.y)*fr*ao*(m<.5?.42:m<1.5?.16:m<4.5&&m>3.5?.6:.34)*(al*.7+.16)*2.6;
  if(m>1.5&&m<2.5){vec3 R=reflect(-V,N);float g=smoothstep(.988,.995,dot(N,normalize(V+vec3(-.50,.42,.0))));float g2=smoothstep(.93,.99,dot(N,normalize(V+vec3(.55,-.45,.1))));col=col*.95*uEyeD+(vec3(.95,1.,.97)*g*.75+vec3(.5,.62,.62)*g2*.012)*(gB+.12)*uEye+vec3(1.,.95,.82)*uGl*pow(max(ndv,0.),90.)*2.2;}
  if(m>10.5)col=vec3(1.,.94,.80)*uFl*9.;
  if(m>9.5&&m<10.5){vec3 R=reflect(-V,N);col+=(LB*pow(max(dot(N,normalize(lb+V)),0.),46.)*1.7+amb(R,vW.y)*.34)*(al*3.+.10)*ao;}
  if(m>6.5&&m<7.5){vec3 R=reflect(-V,N);float g=pow(max(0.,R.y*.75+R.z*.45),9.);col+=vec3(.80,.95,.90)*g*(.10*gB+.05)*ao*1.8;}
  if(m>.5&&m<1.5)col+=(LB*.055+amb(N,vW.y)*.018)*hs*ao;
  if(m<.5){col+=al*vec3(1.,.40,.26)*uKey*gB*2.1/(1.+db*.32)*.15*(.4+.6*ao);}
  {float rs=smoothstep(-.25,.85,dot(N,uRimD));col+=uRim*uk*rs*.8*pow(1.-ndv,2.2)*(.35+.65*max(0.,N.y*.5+.5))*ao*(al*.75+.05);}
  if(uOut>.5){if(uOut<1.5)gl_FragColor=vec4(pow(al*mix(.55,1.,ao)*(.72+.28*max(N.y,0.)),vec3(1./2.2)),1.);else gl_FragColor=vec4(N.x*.5+.5,-N.z*.5+.5,clamp(vW.y/3.,0.,1.),1.);return;}
  gl_FragColor=vec4(haze(col,vW,distance(cameraPosition,vW)),1.);}`});}
/* ---------- 불러오기 ---------- */
let ROOM,SHELL,PROB;const TEX=(u,lin)=>getT(u).then(t=>{t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.anisotropy=MOB?4:12;t.minFilter=lin?THREE.LinearFilter:THREE.LinearMipmapLinearFilter;t.generateMipmaps=!lin;return t;});
function geo(J){const g=new THREE.BufferGeometry(),q=new Uint16Array(dec(J.pos)),p=new Float32Array(J.n*3);for(let i=0;i<p.length;i++)p[i]=J.lo[i%3]+(J.hi[i%3]-J.lo[i%3])*q[i]/65535;g.setAttribute('position',new THREE.BufferAttribute(p,3));
 const o=new Int8Array(dec(J.nor)),n=new Int8Array(J.n*4);for(let i=0;i<J.n;i++){let x=o[i*2]/127,y=o[i*2+1]/127,z=1-Math.abs(x)-Math.abs(y);if(z<0){const a=x;x=(1-Math.abs(y))*(x>=0?1:-1);y=(1-Math.abs(a))*(y>=0?1:-1);}const l=127/Math.hypot(x,y,z);n[i*4]=x*l;n[i*4+1]=y*l;n[i*4+2]=z*l;}g.setAttribute('normal',new THREE.BufferAttribute(n,4,true));
 const I=dec(MOB&&J.idxL||J.idx);g.setIndex(new THREE.BufferAttribute(J.i32===0?new Uint16Array(I):new Uint32Array(I),1));return g;}
class Char{constructor(J,tx){this.v2=!!J.v2;this.g=geo(J);const g=this.g,nn=g.attributes.normal,n3=new Int8Array(J.n*3);for(let i=0;i<J.n;i++)for(let k=0;k<3;k++)n3[i*3+k]=nn.array[i*4+k];g.setAttribute('normal',new THREE.BufferAttribute(n3,3,true));
  if(J.v2){g.setAttribute('uv',new THREE.BufferAttribute(new Uint16Array(dec(J.uv)),2,true));g.setAttribute('ao',new THREE.BufferAttribute(new Uint8Array(dec(J.ao)),1,true));J.mo.forEach((m,i)=>{const a=new Int8Array(J.n*3);a.set(new Int8Array(dec(m)));g.setAttribute('d'+i,new THREE.BufferAttribute(a,3,true));});}
  else g.setAttribute('col',new THREE.BufferAttribute(new Uint8Array(dec(J.col)),4,true));g.setAttribute('mt',new THREE.BufferAttribute(new Uint8Array(dec(J.mat)),1));g.setAttribute('skinIndex',new THREE.BufferAttribute(new Uint8Array(dec(J.bi)),4));g.setAttribute('skinWeight',new THREE.BufferAttribute(new Uint8Array(dec(J.bw)),4,true));
  this.root=new THREE.Group();this.b={};this.r={};const bs=[];for(const [n,pa,p] of J.bones){const b=new THREE.Bone();b.name=n;const q=pa<0?[0,0,0]:J.bones[pa][2];b.position.set(p[0]-q[0],p[1]-q[1],p[2]-q[2]);this.r[n]={p:new V(...p),l:b.position.clone(),pa:pa<0?null:J.bones[pa][0]};(pa<0?this.root:bs[pa]).add(b);bs.push(b);this.b[n]=b;}
  this.root.updateMatrixWorld(true);this.m=new THREE.SkinnedMesh(g,charMat(J.v2));if(J.v2){const u=this.m.material.uniforms;u.tC.value=tx[0];u.tN.value=tx[1];u.ms.value=J.ms;u.uHr.value.set(.17*J.H,.42*J.H);this.ex=u.mw.value;u.eA.value.copy(this.r.eyeL.p).add(new V(0,.006,.02));u.eB.value.copy(this.r.eyeR.p).add(new V(0,.006,.02));u.uSh.value.set(J.bones.findIndex(x=>x[0]==='head'),this.r.eyeL.p.y,(this.r.eyeL.p.y-this.r.head.p.y)*.98,this.r.head.p.z);this.ew=new THREE.Vector4();this.bt=1+Math.random()*2;this.bl=0;}this.m.frustumCulled=false;this.root.add(this.m);this.m.bind(new THREE.Skeleton(bs));this.m.layers.enable(1);if(J.fur&&J.fur.length){const n=MOB?5:14;for(const [a,c,L] of MOB&&J.furL?J.furL.map(q=>[q[0],-1,q[1]]):J.fur){const fg=new THREE.BufferGeometry();for(const k in g.attributes)fg.setAttribute(k,g.attributes[k]);fg.setIndex(new THREE.BufferAttribute(c<0?(J.i32===0?new Uint16Array(dec(a)):new Uint32Array(dec(a))):g.index.array.slice(a*3,(a+c)*3),1));for(let i=1;i<=n;i++){const mt=charMat(1,1);mt.uniforms=Object.assign({},this.m.material.uniforms,{sh:{value:i/n},fl:{value:L}});const f=new THREE.SkinnedMesh(fg,mt);f.frustumCulled=false;this.root.add(f);f.bind(this.m.skeleton,this.m.bindMatrix);}}}SC.add(this.root);this.sway=new V();this.sv=new V();this.hp=new V();this.m.material.uniforms.uHd.value.copy(this.r.head.p).add(new V(0,this.r.head.p.y>1.5?.17:.136,0));this.wq={};}
 reset(){for(const n in this.b){this.b[n].position.copy(this.r[n].l);this.b[n].quaternion.identity();this.b[n].scale.set(1,1,1);}this.arm(this.gs||0);}
 /* 총 상태: 0 권총집, 1 오른손에 권총, 2 권총+손전등, 3 손전등만(권총집) */
 arm(s){this.gs=s;const S=(n,v)=>{if(this.b[n])this.b[n].scale.setScalar(v?1:.0001);};S('gunR',s===1||s===2);S('gunB',s===0||s===3);S('torch',s>1);}
 rot(n,x,y,z){this.b[n].quaternion.setFromEuler(new THREE.Euler(x||0,y||0,z||0,'YXZ'));}
 upd(){this.root.updateMatrixWorld(true);}
 /* 눈 깜박임·시선·표정 (v2). mood: [긴장, 숨 참기, 놀람] */
 face(dt,look,mood){if(!this.v2)return;this.bt-=dt;if(this.bt<=0){this.bl=.17;this.bt=(mood&&mood[0]>.4?4:1.6)+Math.random()*3;}this.bl=Math.max(0,this.bl-dt);const b=Math.sin(clamp(this.bl/.17,0,1)*PI);this.ex.x=this.fb!==undefined?this.fb:b;if(mood){this.ex.y=damp(this.ex.y,mood[0],6,dt);this.ex.z=damp(this.ex.z,mood[1],6,dt);this.ex.w=damp(this.ex.w,mood[2],10,dt);}
  this.b.head.updateMatrixWorld(true);for(const n of ['eyeL','eyeR']){const e=this.b[n];let x=0,y=0;if(look){const l=this.b.head.worldToLocal(look.clone()).sub(e.position).normalize();y=clamp(Math.atan2(l.x,l.z),-.5,.5);x=clamp(-Math.asin(clamp(l.y,-1,1)),-.32,.32);}e.quaternion.setFromEuler(new THREE.Euler(x,y,0,'YXZ'));e.updateMatrixWorld(true);}}
 wp(n,o){return (o||new V()).setFromMatrixPosition(this.b[n].matrixWorld);}
 setWQ(n,q){const pq=new Qn();this.b[n].parent.getWorldQuaternion(pq);this.b[n].quaternion.copy(pq.invert().multiply(q));this.b[n].updateMatrixWorld(true);}
 /* 뼈 n 을 (기본 방향 rest) → 월드 방향 d 로. yaw 는 뒤틀림 기준 */
 aim(n,rest,d,base){const q=new Qn().setFromUnitVectors(rest.clone().applyQuaternion(base).normalize(),d.clone().normalize()).multiply(base);this.setWQ(n,q);}
 ik(a,b,c,t,pole,base,str){const A=this.wp(a),l1=this.r[b].l.length(),l2=this.r[c].l.length();let d=t.clone().sub(A),L=d.length();const mx=(l1+l2)*.998;let k=1;if(L>mx){k=str?Math.min(L/mx,str):1;}const a1=l1*k,a2=l2*k;L=Math.min(L,(a1+a2)*.999);d.normalize();const ca=clamp((a1*a1+L*L-a2*a2)/(2*a1*L),-1,1),h=a1*Math.sqrt(1-ca*ca);const p=pole.clone().addScaledVector(d,-pole.dot(d)).normalize();const K=A.clone().addScaledVector(d,a1*ca).addScaledVector(p,h);
  this.b[b].position.copy(this.r[b].l).multiplyScalar(k);this.b[c].position.copy(this.r[c].l).multiplyScalar(k);this.aim(a,this.r[b].l,K.clone().sub(A),base);this.aim(b,this.r[c].l,t.clone().sub(K),base);}
 /* 손: 손가락 방향 F, 손바닥 법선 N (월드) */
 hand(sd,F,N,fore){const s=sd==='L'?1:-1,f0=(fore?this.r['hand'+sd]:this.r['f1a'+sd]).l.clone().normalize(),n0=new V(-s,0,0);n0.addScaledVector(f0,-n0.dot(f0)).normalize();const M=(f,n)=>{f=f.clone().normalize();n=n.clone().addScaledVector(f,-n.dot(f)).normalize();return new THREE.Matrix4().makeBasis(f,n,f.clone().cross(n));};const q=new Qn().setFromRotationMatrix(M(F,N).multiply(M(f0,n0).transpose()));this.setWQ('hand'+sd,q);}
 curl(sd,a,b,sp,wig){const s=sd==='L'?-1:1;for(let i=0;i<4;i++){const w=wig?wig(i):0;this.b['f'+i+'a'+sd].quaternion.setFromEuler(new THREE.Euler((1.5-i)*-(sp||0),0,s*(a+w)));this.b['f'+i+'b'+sd].quaternion.setFromEuler(new THREE.Euler(0,0,s*(b+w*.6)));}this.b['f4a'+sd].quaternion.setFromEuler(new THREE.Euler(-.1,0,s*a*.4));}
 /* 쥐기. gun: 가운데·약지·새끼로 손잡이를 감싸고 검지는 프레임에 곧게 (방아쇠에 걸지 않는다). torch: 새끼손가락 쪽으로 빛이 나가는 어깨 높이 파지 */
 grip(sd,k){const s=sd==='L'?1:-1,D=this.r['hand'+sd].l.clone().normalize(),n=new V(-s,0,0);n.addScaledVector(D,-n.dot(D)).normalize();const X=D.clone().cross(n),U=X.clone().multiplyScalar(X.z>0?1:-1),h=this.r['f1a'+sd].l.length()/1.06,g=k==='gun';
  const at=(b,d,i,u)=>b.position.copy(this.r[b.name].l).addScaledVector(D,d*h).addScaledVector(n,i*h).addScaledVector(U,u*h);
  for(let i=0;i<4;i++){const a=this.b['f'+i+'a'+sd],c=this.b['f'+i+'b'+sd],e=g&&i===0;at(a,0,0,(i-1.5)*(e?.02:.075));a.quaternion.setFromAxisAngle(X,e?.06:g?.34+i*.04:.62);c.quaternion.setFromAxisAngle(X,e?.14:g?1.80:1.70);}
  const t=this.b['f4a'+sd],r=this.r['f4b'+sd].l.clone().normalize();at(t,g?.12:.10,g?.42:.16,g?-.06:-.10);t.quaternion.setFromUnitVectors(r,(g?D.clone().addScaledVector(n,.10).addScaledVector(U,-.04):D.clone().multiplyScalar(.75).addScaledVector(n,.62).addScaledVector(U,-.12)).normalize());this.b['f4b'+sd].quaternion.setFromAxisAngle(X,g?-.05:.55);
  if(g)at(this.b.gunR,.72,.03,.24);else{const T=this.b.torch,q=new Qn().setFromUnitVectors(D,U.clone().negate());T.quaternion.copy(q);const o=D.clone().multiplyScalar(.62*h).addScaledVector(n,.27*h).applyQuaternion(q);T.position.copy(D).multiplyScalar(1.10*h).addScaledVector(n,.31*h).addScaledVector(U,-.35*h).sub(o);}}
 probes(){const u=this.m.material.uniforms,h=this.wp('head'),p=this.wp('pelvis');const x=(h.x+p.x)/2;const ys=[Math.max(.35,p.y*.4),(p.y+h.y)*.5,h.y+.1];u.uY.value.set(ys[0],ys[1],ys[2]);ys.forEach((y,k)=>probe(k===2?h.x:x,y,k===2?h.z:p.z,u.pc.value,k*6));
  const d=h.clone().sub(this.hp);this.hp.copy(h);if(d.length()>.6)d.set(0,0,0);const dt=this.dt||.016;this.sv.addScaledVector(this.sway,-95*dt).multiplyScalar(Math.exp(-7*dt)).addScaledVector(d,-6);this.sway.addScaledVector(this.sv,dt);u.uSway.value.copy(this.sway).clampLength(0,.07);}
}
function probe(x,y,z,out,o){const P=PROB,nx=P.xs.length,ny=P.ys.length;const fx=clamp((x-P.xs[0])/(P.xs[1]-P.xs[0]),0,nx-1.001),ix=Math.floor(fx);let iy=0;while(iy<ny-2&&y>P.ys[iy+1])iy++;const ty=clamp((y-P.ys[iy])/(P.ys[iy+1]-P.ys[iy]),0,1),tx=fx-ix;let iz,tz;if(z>P.zs[1]){iz=0;tz=clamp((P.zs[0]-z)/(P.zs[0]-P.zs[1]),0,1);}else{iz=1;tz=clamp((P.zs[1]-z)/(P.zs[1]-P.zs[2]),0,1);}
 const at=(g,a,b,c,f)=>P.p[g][c*ny*nx+b*nx+a][f];for(let f=0;f<6;f++){const r=[0,0,0];for(const [g,w] of [['A',U.gA.value],['B',U.gB.value*.62],['C',U.gC.value*.75]])for(let c=0;c<3;c++){const L=(a,b,d)=>at(g,a,b,d,f)[c];const m=(d)=>lerp(lerp(L(ix,iy,d),L(ix+1,iy,d),tx),lerp(L(ix,iy+1,d),L(ix+1,iy+1,d),tx),ty);r[c]+=w*lerp(m(iz),m(iz+1),tz);}out[o+f].set(...r);}}
/* ---------- 후처리 ---------- */
let W=0,H=0,rt,rtB1,rtB2,rtC1,rtC2,rtR,shRTB,shRTC;const FS=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),FSC=new THREE.Scene(),FC=new THREE.OrthographicCamera(-1,1,1,-1,0,1);FSC.add(FS);
const VS='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const mBr=new THREE.ShaderMaterial({uniforms:{t:{value:null},p:{value:new THREE.Vector2()},b:{value:1}},vertexShader:VS,fragmentShader:'uniform sampler2D t;uniform vec2 p;uniform float b;varying vec2 u;void main(){vec3 c=vec3(0.);float w=0.;for(int i=-7;i<=7;i++){float k=exp(-float(i*i)/18.);vec3 s=texture2D(t,u+p*float(i)).rgb;if(b>.5)s=min(max(s-.62,0.),vec3(4.));c+=s*k;w+=k;}gl_FragColor=vec4(c/w,1.);}'});
/* 밝은 곳만 골라 1/4 로 고르게 줄인다(16표본). 건너뛰는 표본이 없어 줄무늬가 생기지 않는다 */const mDn=new THREE.ShaderMaterial({uniforms:{t:{value:null},p:{value:new THREE.Vector2()},b:{value:1}},vertexShader:VS,fragmentShader:'uniform sampler2D t;uniform vec2 p;uniform float b;varying vec2 u;void main(){vec3 c=vec3(0.);float w=0.;for(int i=0;i<4;i++)for(int j=0;j<4;j++){vec3 s=max(texture2D(t,u+p*(vec2(float(i),float(j))-1.5)*.25).rgb,0.);if(b>.5)s=min(max(s-.62,0.),vec3(4.));float k=b>.5?1./(1.+.5*max(s.r,max(s.g,s.b))):1.;c+=s*k;w+=k;}gl_FragColor=vec4(c/w,1.);}'});
const mF=new THREE.ShaderMaterial({defines:{DN:MOB?14:40,SL:MOB?'0.0':'0.012'},uniforms:{t:{value:null},d:{value:null},bl:{value:null},bl2:{value:null},bp:{value:new THREE.Vector2()},px:{value:new THREE.Vector2()},foc:{value:8},ap:{value:1},nf:{value:new THREE.Vector2(.1,40)},uT:U.uT,exp:{value:1.35},dang:{value:0},bar:{value:0},asp:{value:1.77}},vertexShader:VS,fragmentShader:`uniform sampler2D t,d,bl,bl2;uniform vec2 px,nf,bp;
 vec3 tent(sampler2D m,vec2 q,vec2 o){return (texture2D(m,q).rgb*4.+(texture2D(m,q+vec2(o.x,0.)).rgb+texture2D(m,q-vec2(o.x,0.)).rgb+texture2D(m,q+vec2(0.,o.y)).rgb+texture2D(m,q-vec2(0.,o.y)).rgb)*2.+texture2D(m,q+o).rgb+texture2D(m,q-o).rgb+texture2D(m,q+vec2(o.x,-o.y)).rgb+texture2D(m,q+vec2(-o.x,o.y)).rgb)/16.;}uniform float foc,ap,uT,exp,dang,bar,asp;varying vec2 u;
 float z(vec2 q){float e=texture2D(d,q).x*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-e*(nf.y-nf.x));}
 float coc(float q){float c=(q-foc)/q;c=sign(c)*max(abs(c)-.045,0.);return clamp(c*ap*(c<0.?1.25:.85),-1.,1.);}
 float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 vec3 T(vec3 x){x*=exp;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
 void main(){vec2 v=u*2.-1.;float r=dot(v*vec2(1.,.8),v*vec2(1.,.8));vec2 w=(v*(1.+.022*r)/(1.028))*.5+.5;float z0=z(w),c0=coc(z0);float R=.017;vec3 a=max(texture2D(t,w).rgb,0.);float ws=1.;vec3 s0=a;
  float nb=0.;for(int i=0;i<6;i++){float g=float(i)*1.0472;nb=min(nb,coc(z(w+vec2(cos(g),sin(g)*asp)*R*.8)));}
  float rad=max(abs(c0),-nb)*R;if(rad>px.x*.6){float j=h(gl_FragCoord.xy)*6.28;for(int i=0;i<DN;i++){float k=sqrt((float(i)+.5)/float(DN)),g=float(i)*2.39996+j;vec2 q=w+vec2(cos(g),sin(g)*asp)*k*rad;float zz=z(q),cc=coc(zz);float ok=cc<0.?smoothstep(0.,.35,abs(cc)*R/(k*rad+1e-5)):(zz<z0-.4?smoothstep(.3,1.,abs(cc)*R/(k*rad+1e-5)):step(z0-.4,zz)*max(abs(c0),.05)/max(abs(c0),.05));vec3 s=texture2D(t,q).rgb;float lw=1.+min(dot(s,vec3(.33)),3.)*1.2;a+=s*ok*lw;ws+=ok*lw;}a/=ws;}
  else{vec3 e=texture2D(t,w+vec2(px.x,0.)).rgb+texture2D(t,w-vec2(px.x,0.)).rgb+texture2D(t,w+vec2(0.,px.y)).rgb+texture2D(t,w-vec2(0.,px.y)).rgb;a+=(a-e*.25)*.22;a=max(a,0.);}
  vec2 ca=v*r*.0016;a.r=mix(a.r,texture2D(t,w+ca).r,step(rad,px.x));a.b=mix(a.b,texture2D(t,w-ca).b,step(rad,px.x));
  a+=(tent(bl,w,bp)*.52+tent(bl2,w,bp*2.)*.58)*vec3(.62,.60,.58);
  a=T(a);float l=dot(a,vec3(.2126,.7152,.0722));a=mix(vec3(l),a,.90);a=mix(a,a*vec3(.88,1.02,1.0)+vec3(0.,.005,.007),1.-smoothstep(.0,.42,l));a=mix(a,a*vec3(1.05,1.,.92),smoothstep(.4,.95,l));
  a=pow(a,vec3(1./2.2));a=mix(a,a*a*(3.-2.*a),.34);a*=1.-.62*smoothstep(.35,2.1,r);a=mix(a,a*vec3(.62,.2,.16),dang*smoothstep(.4,1.9,r));
  float n=h(gl_FragCoord.xy+fract(uT*13.7)*311.)-.5;a+=n*.052*(1.1-l);a*=1.-SL+SL*sin(gl_FragCoord.y*2.2);
  float b=abs(v.y);a*=step(b,1.-bar);gl_FragColor=vec4(a,1.);}`});
function pass(m,o){FS.material=m;ren.setRenderTarget(o||null);ren.render(FSC,FC);}
const DM=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,skinning:true,side:THREE.DoubleSide});
const cB=new THREE.PerspectiveCamera(128,1,.3,8),cC=new THREE.PerspectiveCamera(74,1,1,14),mir=new THREE.PerspectiveCamera();
function size(){const pr=qs.get('pr')?+qs.get('pr'):Math.min(devicePixelRatio||1,MOB?1.25:1.75);const w=innerWidth||640,h=innerHeight||360;ren.setPixelRatio(pr);ren.setSize(w,h,false);W=Math.round(w*pr);H=Math.round(h*pr);[rt,rtB1,rtB2,rtC1,rtC2,rtR].forEach(r=>r&&r.dispose());const o={minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,type:THREE.HalfFloatType};const ssaa=MOB?1:CAP?1.5:1.25;const w2=Math.round(W*ssaa),h2=Math.round(H*ssaa);
 rt=new THREE.WebGLRenderTarget(w2,h2,o);rt.depthTexture=new THREE.DepthTexture(w2,h2,THREE.UnsignedIntType);rtB1=new THREE.WebGLRenderTarget(W>>2,H>>2,o);rtB2=new THREE.WebGLRenderTarget(W>>2,H>>2,o);rtC1=new THREE.WebGLRenderTarget(W>>3,H>>3,o);rtC2=new THREE.WebGLRenderTarget(W>>3,H>>3,o);mF.uniforms.bp.value.set(1/(W>>2),1/(H>>2));rtR=MOB?null:new THREE.WebGLRenderTarget(W>>1,H>>1,o);cam.aspect=w/h;mF.uniforms.asp.value=w/h;mF.uniforms.px.value.set(1/W,1/H);}
function shadowPass(){SC.overrideMaterial=DM;ren.setClearColor(0xffffff,1);const bg=SC.background;for(const [c,r,m] of [[cB,shRTB,U.mB],[cC,shRTC,U.mC]]){c.layers.set(1);c.updateMatrixWorld();c.updateProjectionMatrix();ren.setRenderTarget(r);ren.clear();ren.render(SC,c);m.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);}SC.overrideMaterial=null;ren.setClearColor(0x020303,1);U.shB.value=shRTB.texture;U.shC.value=shRTC.texture;}
function render(){shadowPass();cam.updateProjectionMatrix();cam.updateMatrixWorld();
 if(rtR&&SHELL){const f=SHELL.material.uniforms;mir.projectionMatrix.copy(cam.projectionMatrix);const M=new THREE.Matrix4().makeScale(1,-1,1);mir.matrixAutoUpdate=false;mir.matrixWorld.copy(M).multiply(cam.matrixWorld);mir.matrixWorldInverse.copy(cam.matrixWorldInverse).multiply(M);const o=mir.updateMatrixWorld;mir.updateMatrixWorld=()=>{};SHELL.visible=false;FX.visible=false;f.uRefK.value=0;ren.setRenderTarget(rtR);ren.clear();ren.render(SC,mir);SHELL.visible=true;FX.visible=true;f.uRef.value=rtR.texture;f.uRefM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(mir.projectionMatrix).multiply(mir.matrixWorldInverse);f.uRefK.value=1;}
 ren.setRenderTarget(rt);ren.clear();ren.render(SC,cam);
 {const dn=(a,b,w,h,k)=>{mDn.uniforms.t.value=a.texture;mDn.uniforms.b.value=k;mDn.uniforms.p.value.set(1/w,1/h);pass(mDn,b);},bu=(a,b,w,h)=>{mBr.uniforms.b.value=0;mBr.uniforms.t.value=a.texture;mBr.uniforms.p.value.set(1/w,0);pass(mBr,b);mBr.uniforms.t.value=b.texture;mBr.uniforms.p.value.set(0,1/h);pass(mBr,a);},w4=W>>2,h4=H>>2,w8=W>>3,h8=H>>3;dn(rt,rtB2,w4,h4,1);bu(rtB2,rtB1,w4,h4);dn(rtB2,rtC2,w8,h8,0);bu(rtC2,rtC1,w8,h8);}
 const u=mF.uniforms;u.t.value=rt.texture;u.d.value=rt.depthTexture;u.bl.value=rtB2.texture;u.bl2.value=rtC2.texture;pass(mF,null);}
/* ---------- 빛줄기·먼지·입김 ---------- */
const FX=new THREE.Group();SC.add(FX);
function beams(){const mk=(g,c,k,x)=>{const m=new THREE.ShaderMaterial({defines:{SN:1},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:Object.assign({c:{value:new THREE.Color(...c)},k:{value:k},w:{value:x}},U),vertexShader:'varying vec2 u;varying vec3 p;void main(){u=uv;p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
  fragmentShader:`varying vec2 u;varying vec3 p;uniform vec3 c;uniform float k,w,uT,gA,gB,gC;${COMMON}void main(){float e=smoothstep(0.,.34,u.x)*smoothstep(1.,.66,u.x);float g=w<.5?gA:w<1.5?gB:gC;float n=.45+.9*n3(p*vec3(1.3,.7,1.3)+vec3(uT*.05,-uT*.03,uT*.04))*n3(p*3.1+uT*.06);gl_FragColor=vec4(c*k*g*e*n*pow(u.y,1.25),1.);}`});const o=new THREE.Mesh(g,m);FX.add(o);return o;};
 const trap=(a,b,c,d)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([...a,...b,...c,...d]),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array([0,1,1,1,1,0,0,0]),2));g.setIndex([0,1,2,0,2,3]);return g;};
 for(let i=0;i<4;i++){const z=1.9-i*1.15;mk(trap([.1,3.2,z],[.1,1.5,z],[5.2,-.4,z-.4],[6.4,.5,z-.4]),[.62,.76,.9],.050,0);}
 for(const [x,q] of [[5.4,1],[8.6,.7],[2.2,.5]])for(const z of [-1.5,-1.1,1.0,1.4])mk(trap([x-.62,3.74,z],[x+.62,3.74,z],[x+1.7,.2,z*1.05],[x-1.7,.2,z*1.05]),[.72,1,.86],.030*q,1);
 for(const o of [0,.35,.7])mk(trap([10.5+o,2.9,-3.1],[11.3+o*.3,2.4,-3.1],[8.6+o,.05,-.8],[7.0+o,.05,-.8]),[1,.6,.3],.075,2);
 const n=MOB?260:700,P=new Float32Array(n*3),S=new Float32Array(n);for(let i=0;i<n;i++){P[i*3]=Math.random()*13;P[i*3+1]=Math.random()*3.9;P[i*3+2]=-2.4+Math.random()*7.5;S[i]=Math.random();}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('s',new THREE.BufferAttribute(S,1));const d=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:Object.assign({h:{value:1}},U),vertexShader:'attribute float s;uniform float uT,h;varying float a;void main(){vec3 p=position;p.x+=sin(uT*.13+s*60.)*.35;p.y=mod(p.y-uT*.02*(.4+s),3.9);p.z+=cos(uT*.11+s*90.)*.3;vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=h*(.006+.010*s)/-v.z;a=(.35+.65*sin(uT*.7+s*40.))*smoothstep(1.,3.,-v.z);}',fragmentShader:'varying float a;uniform float gB,gA;void main(){vec2 d=gl_PointCoord-.5;gl_FragColor=vec4(vec3(.7,.86,.8)*max(a,0.)*.22*(gB*.7+gA*.4)*smoothstep(.5,.1,length(d)),1.);}'}));d.frustumCulled=false;FX.add(d);FX.dust=d;
 /* 입김 */const pt=new THREE.Points(new THREE.BufferGeometry(),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{h:{value:1}},vertexShader:'attribute vec2 s;uniform float h;varying float a;void main(){vec4 v=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=h*s.x/-v.z;a=s.y;}',fragmentShader:'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.42,.50,.50,a*smoothstep(.5,0.,d));}'}));pt.geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(60),3));pt.geometry.setAttribute('s',new THREE.BufferAttribute(new Float32Array(40),2));pt.frustumCulled=false;FX.add(pt);FX.br=pt;FX.puffs=[];}
/* ---------- 소리 ---------- */
let AC=null,MG;function audio(ctx){AC=ctx;MG=ctx.createGain();MG.gain.value=typeof MUTE!=='undefined'&&MUTE?0:.8;const cp=ctx.createDynamicsCompressor();MG.connect(cp);cp.connect(ctx.destination);const nb=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate),d=nb.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){b=(b+.02*(Math.random()*2-1))/1.02;d[i]=b*3.2;}AC._n=nb;
 const o=(f,g,t)=>{const s=ctx.createOscillator(),a=ctx.createGain();s.type=t||'sine';s.frequency.value=f;a.gain.value=g;s.connect(a);a.connect(MG);s.start();return a;};o(60,.05);o(120,.022,'sawtooth').gain.value=.006;o(47,.05);const s=ctx.createBufferSource(),a=ctx.createGain();s.buffer=nb;s.loop=true;a.gain.value=.10;s.connect(a);a.connect(MG);s.start();}
function nz(t,dur,f,q,g,pan,typ){if(!AC)return;const s=AC.createBufferSource(),fl=AC.createBiquadFilter(),a=AC.createGain(),p=AC.createStereoPanner();s.buffer=AC._n;s.loop=true;fl.type=typ||'bandpass';fl.frequency.value=f;fl.Q.value=q;a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+.006);a.gain.exponentialRampToValueAtTime(.0004,t+dur);p.pan.value=clamp(pan,-1,1);s.connect(fl);fl.connect(a);a.connect(p);p.connect(MG);s.start(t,Math.random()*2);s.stop(t+dur+.05);}
function tone(t,f,f2,dur,g,pan,typ){if(!AC)return;const s=AC.createOscillator(),a=AC.createGain(),p=AC.createStereoPanner();s.type=typ||'sine';s.frequency.setValueAtTime(f,t);s.frequency.exponentialRampToValueAtTime(f2,t+dur);a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+Math.min(.05,dur*.2));a.gain.linearRampToValueAtTime(0,t+dur);p.pan.value=clamp(pan,-1,1);s.connect(a);a.connect(p);p.connect(MG);s.start(t);s.stop(t+dur+.02);}
const now=()=>CAP?G.t+G.at:AC?AC.currentTime+.01:0;
const SF={/* 뼈 마디 소리·긴 들숨 (합성) */bone(x,k){const t=now(),p=(x-CX)/5,f=700+Math.random()*900;nz(t,.018,f,6,.9*k,p);nz(t+.022,.030,f*.55,5,.6*k,p);tone(t,95+Math.random()*40,60,.05,.12*k,p);},breath(x){const t=now(),p=(x-CX)/5;for(let i=0;i<7;i++)nz(t+i*.19,.30,420+i*95,1.6,.20+.03*i,p);},step(x,k){const t=now(),p=(x-CX)/5;tone(t,72,38,.2,.5*k,p);nz(t,.13,240,1,1.7*k,p);nz(t+.10,.16,900,.7,.3*k,p);},kid(x){const t=now(),p=(x-CX)/5;nz(t,.05,700,1,.32,p);},snap(x){const t=now(),p=(x-CX)/5;for(let i=0;i<5;i++)nz(t+i*.018,.03,2100-i*200,3,1.6,p);tone(t,900,130,.12,.05,p,'square');tone(t,52,40,1.4,.5,p);},flick(){const t=now();nz(t,.05,3200,5,.45,.1);nz(t+.04,.03,5200,5,.3,.1);},tap(x){nz(now(),.035,1700,5,.75,(x-CX)/5);},
 hum(i,x,g){const N=[196,220,247,220,196,165,185,196,247,220,196,165],f=N[i%12]*1.0,t=now(),p=(x-CX)/5,d=i%4===3?.78:.42;for(const [m,a] of [[1,1],[2,.32],[3,.10]])tone(t,f*m*.985,f*m,d,.075*a*g,p,'sine');},breath(x){nz(now(),.5,1500,.6,.07,(x-CX)/5);},sting(){const t=now();tone(t,55,41,2.4,.55,0);tone(t,622,587,2.0,.035,0,'sawtooth');tone(t,659,640,2.0,.03,0,'sawtooth');}};
/* ================= EP3 공원주유소 「소등」 기준 장면 =================
   캐노피 등이 왼쪽부터 하나씩 꺼지고, 마지막 등 아래 경찰 둘. 승민은 흰 차 뒤 어둠에 웅크린다. */
let CX=0,CY=1.5;const G={t:0,at:0},I={x:0,c:1},LT=[-4.8,-1.6,1.6,4.8],LV=[1,1,1,1],CP={};const YA=new V(0,1,0);
const K={x:-3.98,z:3.36,d:0,sp:0,dir:1};
function gGeo(J){const g=new THREE.BufferGeometry(),q=new Uint16Array(dec(J.p)),n=J.n,p=new Float32Array(n*3),c8=new Uint8Array(dec(J.c)),c=new Float32Array(n*4),m=new Uint8Array(dec(J.m));for(let i=0;i<n;i++){for(let k=0;k<3;k++){p[i*3+k]=J.lo[k]+q[i*3+k]/65535*(J.hi[k]-J.lo[k]);c[i*4+k]=Math.pow(c8[i*4+k]/255,2.2);}c[i*4+3]=c8[i*4+3]/255;}
  g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(dec(J.nr)),3,true));g.setAttribute('c4',new THREE.BufferAttribute(c,4));g.setAttribute('mx',new THREE.BufferAttribute(m,4,true));g.setIndex(new THREE.BufferAttribute(J.big?new Uint32Array(dec(MOB&&J.iL||J.i)):new Uint16Array(dec(MOB&&J.iL||J.i)),1));return g;}
const GU={uLv:{value:new THREE.Vector4(1,1,1,1)},uBe:{value:new THREE.Vector4(0,0,0,0)},uSnw:{value:1}};
const NOI=`float hh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}float fb(vec3 p){return vn(p)*.5+vn(p*2.1+3.)*.27+vn(p*4.3+7.)*.15+vn(p*9.1)*.08;}`;
/* 재질 하나로 벗겨진 칠·녹·벽돌·유리·형광등을 픽셀 단위로 */
function stMat(car){const m=new THREE.MeshStandardMaterial({roughness:1,metalness:1,envMapIntensity:1,side:car?THREE.FrontSide:THREE.DoubleSide});m.extensions={derivatives:true};m.customProgramCacheKey=()=>'st'+car;m.onBeforeCompile=s=>{Object.assign(s.uniforms,GU);
  s.vertexShader='attribute vec4 c4,mx;varying vec4 vC4,vMx;varying vec3 vOb,vOn;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvC4=c4;vMx=mx;vOb=position;vOn=normal;');
  s.fragmentShader='varying vec4 vC4,vMx;varying vec3 vOb,vOn;uniform vec4 uLv,uBe;uniform float uSnw;float gH,gR,gM,gK;vec3 gE;'+NOI+'\n'+s.fragmentShader.replace('#include <color_fragment>',`gE=vec3(0.);gH=0.;gR=vMx.r;gM=vMx.g;gK=floor(vMx.b*32.+.5);vec3 al=vC4.rgb,p=vOb;float ao=vC4.a,A=fb(p*2.3),B=fb(p*vec3(9.,5.,9.)),F=vn(p*70.);
  `+(car?`gK=floor(vMx.b*8.+.5);float bd=step(gK,.5)*step(.22,min(al.r,min(al.g,al.b)));al*=mix((.82+.26*F)*(.8+.4*A),.86+.22*A,bd);gR=mix(gR,.20+.16*B,bd);al=mix(al,vec3(.040,.035,.029)*(.6+.8*B),smoothstep(.80,.18,p.y+.22*(A-.5))*.78*step(.0,gR));{float run=vn(vec3(p.x*26.,p.y*1.5,p.z*26.));al=mix(al,al*vec3(.52,.47,.40),bd*smoothstep(.55,.9,run)*smoothstep(1.25,.45,p.y)*.7);float ru=smoothstep(.60,.70,A*.55+B*.5+smoothstep(.55,.22,p.y)*.16);al=mix(al,vec3(.115,.045,.018)*(.7+.6*F),ru*bd*.85);float sn=smoothstep(.55,.86,vOn.y)*smoothstep(.36,.50,fb(p*vec3(3.,1.,3.))+.16*vOn.y)*step(.62,p.y)*uSnw;al=mix(al,vec3(.60,.65,.72)*(.86+.2*F),sn);gR=mix(gR,.9,sn);gH=mix(F*.0012*(1.-bd),B*.010+F*.002,sn);gM*=1.-sn;}/*SEDK*/`+(car===2?`{float sd=step(.6,abs(vOn.x))*step(abs(p.z),2.0);float gl=step(max(vC4.r,max(vC4.g,vC4.b)),.02)*step(.80,p.y)*step(gK,.5);
   /* 유리: 성에와 사무실 불빛이 비친다 */float fr=smoothstep(.42,.62,fb(p*vec3(5.,7.,5.))+.45*smoothstep(1.02,.84,p.y)+.22*smoothstep(.2,.0,abs(abs(p.z+.05)-.46)));vec3 rd=vec3(0.);float bx=p.z*1.6+p.y*.8;rd+=vec3(.95,.52,.17)*smoothstep(.10,.03,abs(fract(bx)-.5))*step(.93,p.y)*.16;rd+=vec3(.35,.47,.55)*smoothstep(.5,1.4,p.y+.10*A)*.05;gE+=gl*rd*(1.-fr);al=mix(al,vec3(.20,.24,.28)*(.6+.6*F),gl*fr*.75);gR=mix(gR,mix(.08,.85,fr),gl);
   /* 옆구리 크롬 띠, 아래 검은 몰딩, 문틈 */float ch=sd*smoothstep(.016,.011,abs(p.y-.655));al=mix(al,vec3(.55,.56,.57)*(.5+.6*B),ch*(1.-smoothstep(.55,.7,A)));gR=mix(gR,.22,ch);gM=mix(gM,.9,ch);float mo=sd*smoothstep(.040,.034,abs(p.y-.43));al=mix(al,vec3(.020,.020,.022)*(.7+.7*B),mo*.92);gR=mix(gR,.6,mo);gH+=ch*.010+mo*.008;
   float gp=sd*step(.30,p.y)*step(p.y,.86)*max(max(smoothstep(.010,.004,abs(p.z-.86)),smoothstep(.010,.004,abs(p.z+.07))),smoothstep(.010,.004,abs(p.z+.93)));al*=1.-.9*gp;gR=mix(gR,1.,gp);gM*=1.-gp;
   /* 흙탕물 튄 자국, 눈 녹은 물줄기 */float sp=smoothstep(.62,.70,vn(p*vec3(1.,17.,17.)))*smoothstep(.62,.25,p.y)*sd;al=mix(al,vec3(.055,.043,.032),sp*.7);float dr=smoothstep(.72,.80,vn(vec3(p.z*34.,p.y*1.2,2.)))*smoothstep(1.0,.6,p.y)*sd*(1.-gl);al*=1.-.35*dr;gR=mix(gR,.18,dr*.7);}`:'')+`gR=clamp(gR+(F-.5)*.12*step(.12,gR)*(1.-bd),.05,1.);if(gK==3.)gE=vec3(1.,.03,.02)*uBe.x;if(gK==4.)gE=vec3(.02,.10,1.)*uBe.y;if(gK==1.)gE=vec3(1.,.9,.7)*uBe.z;if(gK==2.)gE=vec3(1.,.02,.01)*uBe.w;`:`
  float low=smoothstep(1.4,.0,p.y),run=vn(vec3(p.x*13.,p.y*.7,p.z*13.));vec3 rust=mix(vec3(.105,.036,.013),vec3(.030,.014,.010),B)*(.7+.6*F);
  if(gK==1.||gK==2.||gK==12.){float q0=A*.62+B*.42+low*.10+(gK==1.?.035:gK==12.?-.04:0.)-.11*step(2.03,p.z)*step(4.4,p.y)*smoothstep(5.6,4.9,abs(p.x));float pe=smoothstep(.60,.63,q0),fr=smoothstep(.565,.60,q0)-pe,sm=smoothstep(.52,.85,run)*smoothstep(.35,.62,A);al=mix(al,al*vec3(.45,.33,.24),sm*.75);al*=.72+.42*fb(p*5.);al=mix(al,rust,pe);al=mix(al,vec3(.30,.29,.26),fr*.5);al=mix(al,vec3(.050,.044,.036),low*.55*smoothstep(.3,.6,B));gR=mix(gR,.92,pe);gM=0.;gH=(1.-pe)*.0030+B*.0010+F*.0004;
   if(gK==12.){vec3 id=vec3(floor((p.x+20.)*4.),floor(p.y*7.),1.);float sk=step(.55,vn(id))*step(.45,p.y)*step(p.y,.92)*step(.24,vOn.z)*smoothstep(.40,.46,vn(p*vec3(16.,16.,3.)));{vec2 z=vec2(fract((p.x+20.)*1.)-.0,p.y);float lx=min(min(abs(p.x+5.15),abs(p.x+2.05)),min(abs(p.x-1.75),abs(p.x-5.25)));float ln=max(step(abs(lx-.295),.006)*step(.28,p.y)*step(p.y,1.0),step(lx,.30)*max(step(abs(p.y-.99),.006),step(abs(p.y-.28),.006)))*step(.5,vOn.z);al*=1.-.85*ln;float tp=step(1.77,p.y)*step(p.y,2.0)*step(lx,.30)*step(.5,vOn.z);al=mix(al,vec3(.17,.035,.025)*(.5+.8*B),tp*.8*(1.-pe));al=mix(al,vec3(.05,.10,.19)*(.6+.6*B),step(abs(p.y-1.06),.035)*step(.4,vOn.z)*(1.-pe));}al=mix(al,mix(vec3(.30,.27,.20),vec3(.22,.05,.04),step(.7,hh(id+2.))),sk*.8);}}
  else if(gK==3.){al*=.62+.75*fb(p*4.);float cr=smoothstep(.03,.0,abs(fb(p*1.7+5.)-.5));al*=1.-.6*cr;al=mix(al,vec3(.012),smoothstep(.55,.72,A)*.8);gH=F*.0012-cr*.004;}
  else if(gK==4.){vec2 q=abs(vOn.x)>.6?vec2(p.z,p.y):vec2(p.x,p.y);float r=floor(q.y/.083);vec2 u=vec2(q.x/.24+.5*mod(r,2.),q.y/.083);vec2 f=fract(u);float mo=max(smoothstep(.06,.02,min(f.x,1.-f.x)),smoothstep(.14,.05,min(f.y,1.-f.y)));float id=hh(vec3(floor(u.x),r,3.));al*=.55+.95*id;al=mix(al,vec3(.20,.19,.17),mo*.85);al=mix(al,vec3(.035,.032,.028),smoothstep(.50,.8,A+low*.25)*.7);gH=(1.-mo)*.005+F*.0012;gR=.9;if(p.z<-6.9||p.y>2.62){al=vec3(.28,.28,.26)*(.6+.6*B);gH=0.;}}
  else if(gK==5.){float du=smoothstep(.35,.75,fb(p*3.));gR=.07+.35*du;gM=0.;al=vec3(.010,.013,.014)+vec3(.04,.042,.04)*du;}
  else if(gK==6.){int i=int(vMx.a*8.+.5);float l=i==1?uLv.x:i==2?uLv.y:i==3?uLv.z:uLv.w;gE=vec3(.80,1.,.90)*l*7.+vec3(.02,.022,.021);al=vec3(.5);}
  else if(gK==7.){float pe=smoothstep(.36,.62,A*.6+B*.45);al=mix(al,rust*1.3,pe);gR=mix(gR,.95,pe);gM*=1.-pe;gH=B*.002+F*.0006;}
  else if(gK==8.){al*=.7+.6*B;gR=clamp(gR+.3*(A-.4),.2,1.);gH=F*.0006;}
  else if(gK==9.){float g=vn(vec3(p.x*7.,p.y*60.,p.z*60.));al*=.5+.9*g;gH=g*.002;}
  else if(gK==10.){al=vec3(.004);gR=.12;}
  `)+`diffuseColor.rgb=al*mix(.22,1.,ao);`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(gR,.05,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=gM;')
   .replace('#include <normal_fragment_maps>','{vec3 pw=-vViewPosition,dx=dFdx(pw),dy=dFdy(pw);float hx=dFdx(gH),hy=dFdy(gH);vec3 ra=cross(dy,normal),rb=cross(normal,dx);float dt=dot(dx,ra);vec3 g=sign(dt)*(hx*ra+hy*rb);float px=length(dx);vec3 bn=abs(dt)*normal-g*smoothstep(.03,.004,px);if(dot(bn,bn)>1e-24)normal=normalize(bn);}')
   .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=gE;').replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=vC4.a;reflectedLight.indirectSpecular*=mix(.15,1.,vC4.a);reflectedLight.directDiffuse*=mix(.55,1.,vC4.a);');};return m;}
const CH={},LAMP=[],TOR=[],BEAC=[],DSP=[];
/* 하늘·산 */
const SKYF=`varying vec3 vp;`+NOI+`void main(){vec3 d=normalize(vp);float y=max(d.y,0.);vec3 c=mix(vec3(.060,.074,.098),vec3(.012,.017,.028),pow(y,.45));vec3 q=vec3(d.xz/(y+.22),3.);float f=fb(q*1.3);c*=.45+1.05*f;c+=vec3(.05,.045,.045)*smoothstep(.55,.75,f)*exp(-y*3.);float az=atan(d.x,-d.z);float r=.115+.045*sin(az*3.1+1.)+.03*sin(az*7.3)+.012*sin(az*17.)+.012*vn(vec3(az*60.,0.,0.));float m=smoothstep(r+.006,r-.006,d.y);c=mix(c,vec3(.0125,.0165,.021)*(.8+.4*vn(vec3(az*90.,d.y*160.,1.))),m);gl_FragColor=vec4(c,1.);
#include <encodings_fragment>
}`;
const VCONE='varying vec3 w,n;varying float h;uniform float H;void main(){h=-position.y/H;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;mat3 m=mat3(modelMatrix);n=normalize(m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))));gl_Position=projectionMatrix*viewMatrix*p;}';
const coneMat=(H,body)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{k:{value:1},H:{value:H},uT:U.uT},vertexShader:VCONE,fragmentShader:'varying vec3 w,n;varying float h;uniform float k,uT;'+NOI+'void main(){float f=abs(dot(normalize(cameraPosition-w),normalize(n)));'+body+'}'});
async function boot(){
  const nm=['seungmin','copA','copB','station'].concat(window.EP3G?['yurim']:[]),js=getJ;
  const [J,cj,ft,tx]=await Promise.all([js('gas.json'),Promise.all(nm.map(k=>js('../base/v2_'+k+'.json'))),Promise.all(['floor_c.jpg','floor_n.jpg','sign_f.png','sign_h.png'].map(u=>TEX(u))),Promise.all(nm.flatMap(k=>[TEX('../base/v2_'+k+'_c.jpg'),TEX('../base/v2_'+k+'_n.jpg')]))]);
  ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFSoftShadowMap;ren.shadowMap.autoUpdate=false;
  {const mk=()=>new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,vertexShader:'varying vec3 vp;void main(){vp=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:SKYF});const s=new THREE.Mesh(new THREE.SphereGeometry(36,32,20),mk());s.position.set(0,.6,0);SC.add(s);const es=new THREE.Scene();es.add(new THREE.Mesh(new THREE.SphereGeometry(20,24,14),mk()));const pm=new THREE.PMREMGenerator(ren);SC.environment=pm.fromScene(es,.03).texture;pm.dispose();}
  await tick();const M=stMat(0),MC=stMat(1);const add=(g,m,x,y,z,ry)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.rotation.y=ry||0;o.castShadow=o.receiveShadow=true;SC.add(o);return o;};
  add(gGeo(J.station),M,0,0,0);add(gGeo(J.sedanw),stMat(2),-1.32,0,3.05,PI/2+.03);add(gGeo(J.truck),MC,10.4,0,-6.4,-1.9);add(gGeo(J.police||J.police3),MC,9.4,0,2.9,-PI/2-.28);
  await tick();/* 바닥 */{const g=new THREE.PlaneGeometry(28,16,1,1);g.rotateX(-PI/2);g.translate(0,0,1);const m=new THREE.MeshStandardMaterial({map:ft[0],normalMap:ft[1],roughness:1,metalness:0,envMapIntensity:.8});const uu=m.uniforms={uRef:{value:null},uRefM:{value:new THREE.Matrix4()},uRefK:{value:0}};m.onBeforeCompile=s=>{Object.assign(s.uniforms,uu);s.vertexShader='varying vec3 vWp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWp=position;');
     s.fragmentShader='varying vec3 vWp;uniform sampler2D uRef;uniform mat4 uRefM;uniform float uRefK;'+NOI+'vec3 gn;\n'+s.fragmentShader.replace('#include <map_fragment>','gn=texture2D(normalMap,vUv).xyz;float nD=vn(vWp*vec3(60.,1.,60.));vec3 tc=pow(texture2D(map,vUv).rgb,vec3(2.2));diffuseColor.rgb*=tc*(.75+.5*nD);').replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(1.-gn.z*1.02+(nD-.5)*.12*(1.-gn.z),.05,1.);')
      .replace('#include <normal_fragment_maps>','{vec2 q=gn.xy*2.-1.;normal=normalize((viewMatrix*vec4(normalize(vec3(q.x*1.6,1.,-q.y*1.6)),0.)).xyz);}')
      .replace('#include <emissivemap_fragment>','if(uRefK>0.){vec2 q=gn.xy*2.-1.;vec4 rq=uRefM*vec4(vWp,1.);vec2 ru=rq.xy/rq.w+vec2(q.x,q.y)*.030;float g=gn.z,bl=(1.-g)*.020+.0008;vec3 r=vec3(0.);for(int i=-3;i<=3;i++)r+=texture2D(uRef,ru+vec2(float(i)*bl*.35,float(i)*bl)).rgb;r/=7.;vec3 Vv=normalize(cameraPosition-vWp);float f=.04+.96*pow(1.-max(Vv.y,0.),5.);totalEmissiveRadiance+=min(r,vec3(6.))*(f*1.6+.05)*g*g*(1.3+1.9*step(.90,g));}');};
    SHELL=new THREE.Mesh(g,m);SHELL.receiveShadow=true;SC.add(SHELL);
    const og=new THREE.Mesh(new THREE.PlaneGeometry(90,90),new THREE.MeshStandardMaterial({roughness:.95}));og.material.color.setRGB(.075,.078,.082);og.rotation.x=-PI/2;og.position.y=-.02;og.receiveShadow=true;SC.add(og);}
  /* 간판 */{const sm=t=>{t.encoding=THREE.sRGBEncoding;return new THREE.MeshStandardMaterial({map:t,transparent:true,roughness:.8,metalness:0,polygonOffset:true,polygonOffsetFactor:-4,depthWrite:false});};const a=new THREE.Mesh(new THREE.PlaneGeometry(10.6,.776),sm(ft[2]));a.position.set(0,5.0,2.112);SC.add(a);const b=new THREE.Mesh(new THREE.PlaneGeometry(4.4,.687),sm(ft[3]));b.position.set(-.1,3.72,1.842);b.material.color.setRGB(26,22,15);SC.add(b);}
  /* 침엽수·낙엽 */{const pos=[],col=[];let sd=7;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;const tree=(tx,tz,Ht,R)=>{for(let i=0;i<2600;i++){const h=Math.pow(r(),.8),y=.5+h*Ht,rr=R*(1-h)*(.55+.6*r()),a=r()*6.28,x=tx+Math.cos(a)*rr,z=tz+Math.sin(a)*rr,L=.34+.5*r()*(1-h*.6),dx=Math.cos(a)*L,dz=Math.sin(a)*L,w=.10+.08*r();pos.push(x-dz*w/L,y,z+dx*w/L,x+dz*w/L,y,z-dx*w/L,x+dx,y-L*.55,z+dz);const c=.5+.9*r();for(let k=0;k<3;k++)col.push(.010*c,.016*c,.012*c);}};tree(9.6,-10.5,8.6,2.3);tree(12.6,-13,7,2.);tree(-12.5,-13,6.4,1.9);
     const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeVertexNormals();SC.add(new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide})));
     const n=MOB?260:620,lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute([0,0,-.055,.035,.012,0,-.035,.012,0,0,0,.055],3));lg.setIndex([0,1,2,2,1,3]);lg.computeVertexNormals();const im=new THREE.InstancedMesh(lg,new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:.8}),n),o=new THREE.Object3D(),cc=new THREE.Color();for(let i=0;i<n;i++){let x=(r()-.5)*20,z=2+r()*6.5;if(r()<.45){x=(r()<.5?-1:1)*(5.5+r()*4);z=2.6+r()*3;}o.position.set(x,.012+r()*.012,z);o.rotation.set((r()-.5)*.9,r()*6.28,(r()-.5)*.9);o.scale.setScalar(.7+r()*1.1);o.updateMatrix();im.setMatrixAt(i,o.matrix);const k=.4+r();im.setColorAt(i,cc.setRGB(.11*k,.062*k,.028*k));}im.receiveShadow=true;im.frustumCulled=false;SC.add(im);}
  for(let i=0;i<4;i++){const c=document.createElement('canvas');c.width=256;c.height=156;const t=new THREE.CanvasTexture(c),m=new THREE.Mesh(new THREE.PlaneGeometry(.47,.285),new THREE.MeshBasicMaterial({map:t,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false}));m.position.set([-5.15,-2.05,1.75,5.25][i],1.30,1.4935);SC.add(m);DSP.push({c,t});}
  /* 조명 */{const h=new THREE.HemisphereLight(0xffffff,0xffffff,.34);h.color.setRGB(.20,.26,.36);h.groundColor.setRGB(.03,.03,.03);SC.add(h);}
  for(let i=0;i<4;i++){const l=new THREE.SpotLight(0xffffff,0,15,1.30,.55,1.2);l.color.setRGB(.80,1.,.88);l.position.set(LT[i],4.34,-.8);l.target.position.set(LT[i],0,-.55);SC.add(l,l.target);if(i===3){l.castShadow=true;l.shadow.mapSize.set(MOB?1024:2048,MOB?1024:2048);l.shadow.bias=-.0006;l.shadow.normalBias=.025;l.shadow.camera.near=.35;l.shadow.radius=2.2;}LAMP.push(l);const b=new THREE.PointLight(0xffffff,0,7,2);b.color.setRGB(.5,.62,.55);b.position.set(LT[i],.6,.6);SC.add(b);l.b=b;
    const g=new THREE.CylinderGeometry(.75,2.9,4.3,40,1,true);g.translate(0,-2.15,0);l.fog=new THREE.Mesh(g,coneMat(4.3,'gl_FragColor=vec4(vec3(.70,1.,.84)*k*pow(f,1.8)*(.35+fb(w*1.1+vec3(uT*.07,uT*.03,0.)))*pow(1.-h,.9)*.038,1.);'));l.fog.position.set(LT[i],4.3,-.8);SC.add(l.fog);}
  for(let i=0;i<2;i++){const l=new THREE.SpotLight(0xffffff,0,17,.23,.55,1.1);l.color.setRGB(1,.95,.84);l.castShadow=!MOB;l.shadow.mapSize.set(1024,1024);l.shadow.bias=-.0008;l.shadow.normalBias=.02;l.shadow.camera.near=.25;SC.add(l,l.target);TOR.push(l);
    const g=new THREE.CylinderGeometry(.03,1,1,40,1,true);g.translate(0,-.5,0);l.cone=new THREE.Mesh(g,coneMat(1,'float s=.5+.9*fb(w*1.6+vec3(uT*.12,-uT*.05,0.));gl_FragColor=vec4(vec3(1.,.94,.82)*k*pow(f,2.2)*s*pow(1.-h,1.7)/(.12+h*1.6)*.055,1.);'));l.cone.frustumCulled=false;SC.add(l.cone);}
  for(const c of [[1,.05,.03],[.04,.16,1]]){const l=new THREE.PointLight(0xffffff,0,15,1.4);l.color.setRGB(...c);l.position.set(c[0]>.5?8.9:9.25,2.05,3.0);SC.add(l);BEAC.push(l);}
  /* 인물 */for(const [i,k] of ['S','A','B','W','Y'].entries()){if(!cj[i])continue;await tick();const c=new Char(cj[i],tx.slice(i*2,i*2+2));c.m.castShadow=true;{const u=c.m.material.uniforms;u.uDim.value=k==='S'?7.5:k==='W'?.9:1.25;u.uRim.value.set(...(k==='S'?[1.05,1.25,1.45]:k==='W'?[.05,.06,.07]:[.55,.72,.62]));}CH[k]=c;}
  const so={minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter},sz=MOB?1024:2048;shRTB=new THREE.WebGLRenderTarget(sz,sz,so);shRTC=new THREE.WebGLRenderTarget(sz,sz,so);
  await tick();size();addEventListener('resize',size);step(.016);
  window.__b={cam,mF,CH,CP,G,U,step,render,LAMP,TOR,BEAC,LV,SC,V,GU,ren,THREE,K,I};if(!window.EP3G)render();$('#b').classList.add('off');window.READY=1;
  if(!CAP){let l=performance.now(),px=null;const key={};addEventListener('keydown',e=>{key[e.code]=1;});addEventListener('keyup',e=>{key[e.code]=0;});addEventListener('pointerdown',e=>{px=e.clientX;});addEventListener('pointermove',e=>{if(px!==null)I.x=clamp((e.clientX-px)/50,-1,1);});addEventListener('pointerup',()=>{px=null;I.x=0;});
    const f=n=>{const dt=Math.min(.05,(n-l)/1000);l=n;if(px===null)I.x=(key.ArrowRight||key.KeyD?1:0)-(key.ArrowLeft||key.KeyA?1:0);step(dt);render();requestAnimationFrame(f);};requestAnimationFrame(f);}}
/* 인물 주변광: 하늘 + 켜진 등의 되비침 + 경광등 (6방향) */
probe=function(x,y,z,out,o){const s=[[.020,.026,.034],[.020,.026,.034],[.030,.038,.050],[.008,.009,.010],[.026,.032,.042],[.014,.018,.024]];for(let f=0;f<6;f++){const c=s[f].slice();for(let i=0;i<4;i++){const d=Math.abs(x-LT[i]),k=LV[i]*.15/(1+d*d*.55),w=[LT[i]>x?1:.35,LT[i]<x?1:.35,.35,.95,.30,.75][f];c[0]+=.62*k*w;c[1]+=.80*k*w;c[2]+=.70*k*w;}for(const l of BEAC){const d=Math.hypot(x-l.position.x,z-l.position.z),k=l.intensity*.10/(1+d*d*.10)*(f===0?1.6:f===4?.7:.25);c[0]+=l.color.r*k;c[1]+=l.color.g*k;c[2]+=l.color.b*k;}out[o+f].set(...c);}};
/* ---------- 자세 ---------- */
function legs(C,S,o){const F=new V(Math.sin(S.yaw),0,Math.cos(S.yaw)),Rt=new V(F.z,0,-F.x),base=new Qn().setFromAxisAngle(YA,S.yaw),hw=C.r.footL.p.x*o.w,ay=C.r.footL.p.y,mv=o.mv;[['L',1,0],['R',-1,.5]].forEach(([sd,s,po],i)=>{const c=S.d/o.len+po,u=c-Math.floor(c),D=.62;let rel,h=0;if(u<D)rel=lerp(.5,-.5,u/D);else{const k=(u-D)/(1-D),e=k*k*(3-2*k);rel=lerp(-.5,.5,e);h=Math.sin(k*PI)*o.lift;}rel=rel*o.len*D*mv+(o.off?o.off[i]:0);const T=new V(S.x,ay+h*mv,S.z).addScaledVector(Rt,s*hw).addScaledVector(F,rel);C.ik('thigh'+sd,'shin'+sd,'foot'+sd,T,F.clone().addScaledVector(Rt,s*.14),base);C.setWQ('foot'+sd,base.clone());});return{F,Rt,base};}
function poseS(dt){const C=CH.S,t=G.t;C.dt=dt;C.reset();const br=Math.sin(t*4.6),mv=ss(.02,.3,K.sp),ya=K.dir*1.25;C.root.position.set(K.x,0,K.z);C.root.rotation.y=ya;const h=C.r.pelvis.p.y;C.b.pelvis.position.set(0,h*.50+mv*.05,-.06);C.rot('pelvis',.28,0,0);C.rot('spine1',.34,0,0);C.rot('spine2',.28,0,0);C.rot('chest',.14+br*.014,.10*K.dir,0);C.rot('neck1',-.18,.10,0);C.rot('head',-.62,.22*K.dir,.04);C.upd();
  const f=legs(C,{x:K.x,z:K.z,yaw:ya,d:K.d},{w:1.5,len:.42,lift:.06,mv,off:[.10,-.10]});for(const [sd,g] of [['L',1],['R',-1]]){const s=C.wp('uarm'+sd);const T=g>0?s.clone().addScaledVector(YA,-.18).addScaledVector(f.F,.24):s.clone().addScaledVector(YA,-.26).addScaledVector(f.F,.20).addScaledVector(f.Rt,-.02);C.ik('uarm'+sd,'larm'+sd,'hand'+sd,T,new V(0,-1,0).addScaledVector(f.Rt,g*.7),f.base,1.1);C.hand(sd,f.F.clone().addScaledVector(YA,g>0?.5:-.4),f.Rt.clone().multiplyScalar(-g));C.curl(sd,.35,.45,.04);}
  C.face(dt,CH.A.wp('head'),[.75,.35,.25]);C.probes();}
/* 경찰: 한 손 손전등(어깨), 한 손 권총. 검지는 프레임에 */
function poseCop(k,o,dt){CP[k]=o;const C=CH[k],t=G.t;C.dt=dt;C.gs=2;C.reset();const yaw=o.yaw,mv=o.mv,L=C.r.larmR.l.length()+C.r.handR.l.length(),H0=C.r.pelvis.p.y,ph=o.d/(H0*1.05)*PI*2,s=o.sw||0;C.root.position.set(o.x,0,o.z);C.root.rotation.y=yaw;/* 서 있을 때도 숨 쉬고 무게를 옮긴다 */const iw=(1-mv)*Math.sin(t*.9+(k==='A'?0:2)),ib=Math.sin(t*2.2+(k==='A'?0:1));C.b.pelvis.position.set(.035*iw,H0-.03-.02*Math.cos(ph*2)*mv-.010*(1-mv)*Math.abs(iw),0);
  C.rot('pelvis',.03,Math.sin(ph)*.10*mv,0);if(k==='A'){/* 몸집이 부풀며 앞으로 굽는다 */C.b.chest.scale.set(1.06+.16*s,1.02,1.08+.18*s);C.rot('spine1',.10+.10*s,0,0);C.rot('spine2',.14+.14*s,0,0);C.rot('chest',.14+.12*s,0,0);C.rot('neck1',.10,0,0);C.rot('head',-.44-.30*s,o.look||0,.05);}
  else{/* 팔·목이 길어진다 */C.b.neck2.position.y*=1+.7*s;C.b.neck3.position.y*=1+.6*s;C.rot('spine2',.05,0,0);C.rot('chest',.08,0,0);C.rot('neck2',.10,0,0);C.rot('head',-.02,o.look||0,-.14);}C.upd();
  const f=legs(C,{x:o.x,z:o.z,yaw,d:o.d},{w:1.25,len:H0*1.05,lift:.09,mv,off:o.off||[.16,-.18]}),st=k==='B'?1+.22*s:1;
  {const p=C.wp('uarmR'),D=o.low?new V(f.F.x,-.62,f.F.z).normalize():o.aim.clone().sub(p).normalize(),T=p.clone().addScaledVector(D,L*.93*st).addScaledVector(f.Rt,.05).addScaledVector(YA,-.02);C.ik('uarmR','larmR','handR',T,new V(0,-1,0).addScaledVector(f.Rt,-.5),f.base,st+.02);C.hand('R',D,f.Rt.clone().addScaledVector(D,-f.Rt.dot(D)),1);C.grip('R','gun');}
  {const p=C.wp('uarmL'),T=p.clone().addScaledVector(YA,(k==='A'?-.13:.02)+.02*Math.sin(t*1.3)).addScaledVector(f.F,L*(k==='A'?.66:.42)).addScaledVector(f.Rt,k==='A'?-.10:.10);C.ik('uarmL','larmL','handL',T,new V(0,-1,0).addScaledVector(f.Rt,.75),f.base,1);const B=o.beam.clone().sub(T).normalize(),D=YA.clone().addScaledVector(f.Rt,-.25);D.addScaledVector(B,-D.dot(B)).normalize();const X=D.clone().cross(B);C.hand('L',D,X.multiplyScalar(X.dot(f.Rt)>0?-1:1),1);C.grip('L','torch');C.upd();o.tp=C.wp('torch').addScaledVector(B,.20);o.td=B;}
  C.face(dt,o.beam,[0,0,0]);C.m.material.uniforms.uFl.value=1.2;C.probes();}
function poseW(dt){const C=CH.W,t=G.t,x=.55,z=-4.75;C.dt=dt;C.reset();C.root.position.set(x,0,z);C.root.rotation.y=-.35;C.rot('chest',.12,0,0);/* 몸은 그대로, 고개만 돌아간다 */const a=ss(1.5,5.,t)*-.95;C.rot('neck1',.05,a*.3,0);C.rot('neck3',0,a*.3,0);C.rot('head',.02,a*.5,-.05);C.upd();const f=legs(C,{x,z,yaw:-.35,d:0},{w:1.1,len:1,lift:0,mv:0,off:[.05,-.05]});for(const [sd,g] of [['L',1],['R',-1]]){const s=C.wp('uarm'+sd);C.ik('uarm'+sd,'larm'+sd,'hand'+sd,s.clone().addScaledVector(YA,-.66).addScaledVector(f.Rt,g*.08).addScaledVector(f.F,.10),new V(0,-1,0).addScaledVector(f.Rt,g*.6),f.base,1);C.hand(sd,new V(0,-1,0),f.Rt.clone().multiplyScalar(-g));C.curl(sd,.5,.6,.02);}C.face(dt,CH.S.wp('head'),[0,0,0]);C.probes();}
function step(dt){G.t+=dt;const t=G.t;U.uT.value=t;
  /* 소등: 왼쪽부터. 꺼지기 전 두 번 껌벅인다 */const off=[1.0,2.3,3.7,99];for(let i=0;i<4;i++){const d=off[i]-t;let v=d>0?1:0;if(d>0&&d<.55)v=Math.sin(d*47)*Math.sin(d*19)>.05?.15:1;if(i===3)v=.93+.05*Math.sin(t*41)*Math.sin(t*3.1);LV[i]=v;LAMP[i].intensity=(i===3?4.2:2.8)*v;LAMP[i].b.intensity=.55*v;LAMP[i].fog.material.uniforms.k.value=v;}GU.uLv.value.set(...LV);
  K.sp=damp(K.sp,Math.abs(I.x)*.6,8,dt);if(Math.abs(I.x)>.1)K.dir=Math.sign(I.x);const x0=K.x;K.x=clamp(K.x+K.dir*K.sp*dt,-5.6,-3.8);K.d+=Math.abs(K.x-x0);poseS(dt);
  const w=ss(3.,6.,t),ax=lerp(4.55,3.42,ss(.5,6.5,t));poseCop('A',{x:ax,z:3.05,yaw:-PI/2+.14,mv:ss(6.8,6.,t)*ss(.4,.9,t),d:4.55-ax,aim:new V(-3,-1.5,3.4),beam:new V(-4.6,1.32+.28*Math.sin(t*.8),2.9+.5*Math.sin(t*.5)),sw:w,look:.06},dt);
  poseCop('B',{x:5.02,z:2.75,yaw:-2.5,mv:0,d:0,low:1,beam:new V(1.2+.9*Math.sin(t*.42+1.),1.25,-6.4),sw:w,look:.25},dt);poseW(dt);
  [CP.A,CP.B].forEach((o,i)=>{const l=TOR[i],L=7.5;l.position.copy(o.tp);l.target.position.copy(o.tp).add(o.td);l.intensity=i?3.6:7.5;l.cone.material.uniforms.k.value=i?.8:.88;l.cone.position.copy(o.tp);l.cone.quaternion.setFromUnitVectors(new V(0,-1,0),o.td);l.cone.scale.set(L*.235,L,L*.235);});
  const f=(t*1.55)%1,r=f<.5?Math.pow(Math.sin(f*2*PI),2):0,b=f>=.5?Math.pow(Math.sin((f-.5)*2*PI),2):0;BEAC[0].intensity=2.6*r;BEAC[1].intensity=2.3*b;GU.uBe.value.set(r*14,b*14,0,.03);
  /* 인물 실시간 조명: B=마지막 등, C=경찰 A 손전등 */U.gB.value=LV[3]*1.55;U.gC.value=.9;U.gA.value=.6;U.lpB.value.set(LT[3],4.3,-.8);cB.position.copy(U.lpB.value);cB.up.set(0,0,-1);cB.fov=130;cB.lookAt(LT[3],0,-.2);U.lpC.value.copy(CP.A.tp);U.uCd.value.copy(CP.A.td);cC.position.copy(CP.A.tp);cC.fov=34;cC.near=.3;cC.up.set(0,1,0);cC.lookAt(CP.A.tp.clone().add(CP.A.td));
  /* 숫자판: 꺼졌는데 혼자 돌아간다 */for(let i=0;i<4;i++){const q=DSP[i],on=i===1&&t>4.2;if((G.fr||0)%4===0||!q.i){q.i=1;const x=q.c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,256,156);x.font='700 46px "Noto Sans Mono","DejaVu Sans Mono",monospace';x.textAlign='right';const a=on?Math.floor((t-4.2)*317)%99999:i===3?18250:0;x.fillStyle=on?'#ff7a32':'#2a1208';x.fillText(String(a).padStart(5,'0'),236,54);x.fillText((on?((t-4.2)*2.1)%99:i===3?11.4:0).toFixed(2),236,120);q.t.needsUpdate=true;}}G.fr=(G.fr||0)+1;
  /* 카메라 */const wd=clamp(innerWidth/innerHeight/1.78,.6,1.25),cd=11.7/Math.pow(wd,.5),cx=lerp(-.35,.22,ss(1,6,t))+Math.sin(t*.41)*.05;cam.fov=30;cam.position.set(cx,1.32+Math.sin(t*.53)*.02,3+cd);cam.up.set(Math.sin(t*.31)*.003,1,0);cam.lookAt(cx+.02,2.36,0);const u=mF.uniforms;u.foc.value=cd;u.ap.value=.30;u.exp.value=1.45;u.dang.value=0;}
{const r0=render;render=function(){ren.shadowMap.needsUpdate=true;r0();};}
boot().catch(e=>console.error(e));
