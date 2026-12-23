/* EP2 기준 장면 — 유림이 선반 밑에 숨고, 마트 아주머니가 통로를 지나간다.
   배경: Blender 모델 + Cycles 로 구운 빛 3그룹(A 창·냉장고, B 형광등, C 창고 알전구). 실시간: 형광등 깜빡임, 인물, 인물 그림자, 피사계심도 */
'use strict';
const V=THREE.Vector3,Qn=THREE.Quaternion,PI=Math.PI,clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);},damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
const qs=new URLSearchParams(location.search),CAP=qs.has('cap'),MOB=qs.get('q')==='m'||(/Mobi|Android/i.test(navigator.userAgent)&&qs.get('q')!=='h');
const $=s=>document.querySelector(s);
const ren=new THREE.WebGLRenderer({canvas:$('#c'),antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:CAP});ren.autoClear=true;ren.outputEncoding=THREE.LinearEncoding;ren.setClearColor(0x020303,1);
const SC=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,16/9,.1,40);
const U={uT:{value:0},gA:{value:.55},gB:{value:1},gC:{value:1},shB:{value:null},shC:{value:null},mB:{value:new THREE.Matrix4()},mC:{value:new THREE.Matrix4()},occ:{value:Array.from({length:8},()=>new THREE.Vector4(0,-9,0,.1))},lpB:{value:new V(6.9,3.74,-1.45)},lpC:{value:new V(11.75,3,-4.6)},shT:{value:1/1024},uPx:{value:6},uPw:{value:2.5},uFr:{value:[1,1,1,1,1]},uDay:{value:.16},uDk:{value:99},uGd:{value:new THREE.Vector4(0,-9,0,.6)},uGc:{value:new V()},uRoom:{value:1}};
const dec=s=>{const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a.buffer;};
/* ---------- 공통 셰이더 조각 ---------- */
const COMMON=`
vec3 s2l(vec3 c){return pow(c,vec3(2.2));}
float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float upk(vec4 v){return dot(v,vec4(1.,1./255.,1./65025.,1./16581375.));}
float shadow(sampler2D m,mat4 M,vec3 p,float r,float bias){vec4 q=M*vec4(p,1.);if(q.w<=0.)return 0.;vec3 s=q.xyz/q.w*.5+.5;if(s.x<.01||s.y<.01||s.x>.99||s.y>.99)return 0.;float o=0.;float a=h31(p*91.)*6.28;for(int i=0;i<SN;i++){float k=(float(i)+.5)/float(SN),t=a+float(i)*2.4;vec2 u=s.xy+vec2(cos(t),sin(t))*sqrt(k)*r;o+=step(upk(texture2D(m,u))+bias,s.z);}return o/float(SN);}
`;
const FOGF=`vec3 haze(vec3 c,vec3 w,float d){float f=1.-exp(-max(d-7.5,0.)*.030);return mix(c,vec3(.030,.044,.046)*(.4+gA*.6),f);}`;
let LSC;
function roomMat(o){return new THREE.ShaderMaterial({uniforms:Object.assign({uOff:{value:0},uClip:{value:new THREE.Vector2(-99,99)},tA:{value:o.tex},lA:{value:o.lA||null},lB:{value:o.lB||null},lC:{value:o.lC||null},S:{value:LSC},uRef:{value:null},uRefM:{value:new THREE.Matrix4()},uRefK:{value:0}},U),defines:Object.assign({SN:MOB?6:14},o.shell?{SHELL:1}:{}),side:THREE.DoubleSide,
 vertexShader:`attribute vec4 col;attribute vec3 aA,aB,aC;varying vec2 vU;varying vec4 vC;varying vec3 vN,vW,vA,vB,vCc;varying float vL;uniform float uOff;uniform vec3 S;void main(){vU=uv;vN=normal;vL=position.x;vW=position+vec3(uOff,0.,0.);
 #ifndef SHELL
 vC=col;vA=aA*aA*S.x;vB=aB*aB*S.y;vCc=aC*aC*S.z;
 #endif
 gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
 fragmentShader:`precision highp float;varying float vL;uniform vec2 uClip;uniform vec4 uGd;uniform vec3 uGc;uniform float uFr[5],uDay,uDk,uPw,uOff;float fm(float x){float s=0.,t=.0;for(int i=0;i<5;i++){float q=x-2.26-1.42*float(i),k=exp(-q*q*.9);s+=k*uFr[i];t+=k;}return mix(1.,s/(t+1e-3),smoothstep(.02,.16,t));}uniform sampler2D tA,lA,lB,lC,shB,shC,uRef;uniform mat4 mB,mC,uRefM;uniform float gA,gB,gC,uT,uRefK,uPx,uRoom;uniform vec3 S;uniform vec4 occ[8];varying vec2 vU;varying vec4 vC;varying vec3 vN,vW,vA,vB,vCc;${COMMON}${FOGF}
 void main(){if(vL<uClip.x||vL>uClip.y)discard;float FM=fm(vL),DK=mix(1.,.035,smoothstep(uDk-.05,uDk+.05,floor(vL/1.42)*1.42+uOff));FM*=DK;vec3 V=normalize(cameraPosition-vW);vec3 N=dot(vN,vN)>1e-5?normalize(vN):V;if(dot(N,V)<0.)N=-N;float mt=0.;vec3 A,B,C,al;
 #ifdef SHELL
 al=s2l(texture2D(tA,vU).rgb);A=texture2D(lA,vU).rgb;B=texture2D(lB,vU).rgb;C=texture2D(lC,vU).rgb;A*=A*S.x;B*=B*S.y;C*=C*S.z;
 #else
 mt=floor(vC.a*255.+.5);al=s2l(texture2D(tA,vU).rgb)*s2l(vC.rgb);A=vA;B=vB;C=vCc;
 #endif
 A*=FM;B*=DK;
 float sb=shadow(shB,mB,vW+N*.03,.010,.0012),sc=shadow(shC,mC,vW+N*.03,.0045,.0010);
 vec3 L=A*gA+B*gB*(1.-sb*.86)+C*gC*(1.-sc*.93);
 float ao=1.;for(int i=0;i<8;i++){vec3 d=occ[i].xyz-vW;float r2=occ[i].w*occ[i].w;float dl=dot(d,d);ao*=1.-.72*max(0.,.35+.65*dot(N,d)/sqrt(dl+1e-5))*r2/(dl+r2*.55);}L*=clamp(ao,0.,1.);{float q=(vW.x-uPx)/uPw;L*=mix(.50,1.22,exp(-q*q))*uRoom;}
 {vec3 gd=(vW-uGd.xyz)*vec3(1.,.75,1.);L+=uGc*exp(-dot(gd,gd)/(uGd.w*uGd.w));}
 vec3 c=al*L;float lum=dot(L,vec3(.3,.5,.2));
 vec3 R=reflect(-V,N);float fr=pow(1.-max(dot(N,V),0.),5.);
 #ifdef SHELL
 if(N.y>.5){float wet=smoothstep(.055,.004,dot(al,vec3(.33)));float n=n3(vW*vec3(3.,1.,3.));float gl=.018+.10*wet+fr*.5;
  if(uRefK>0.){vec4 q=uRefM*vec4(vW,1.);vec2 u=q.xy/q.w;vec2 j=(vec2(n3(vW*46.),n3(vW*46.+9.))-.5)*.006;vec3 r=vec3(0.);for(int i=-2;i<=2;i++)r+=texture2D(uRef,u+j+vec2(float(i)*.0022,abs(float(i))*.004)).rgb;c+=r*.2*gl*3.2*(.5+n)*uRefK;}
  else c+=L*gl*.5;}
 #else
 if(mt>.5&&mt<3.5){float sh=mt<1.5?18.:mt<2.5?26.:90.;float st=pow(max(0.,1.-abs(R.y-.80)*1.6),sh*.28)*(.5+.5*smoothstep(-.6,.3,R.z+.4));float kk=(mt<1.5?.10:mt<2.5?.16:.34);c+=vec3(.86,1.,.93)*(st*gB*lum*kk*2.2)+L*(fr*.25+.02);
  if(mt>2.5){float bk=pow(max(0.,-R.z),2.);c+=al*gA*bk*.8*FM;}}
 if(mt>3.5){float gB=gB*uRoom,gA=gA*uRoom;if(mt<4.5)c=vec3(.84,1.,.92)*4.2*gB*DK+vec3(.012);else if(mt<5.5)c=vec3(.66,.93,1.)*2.6*gA*1.4*FM;else if(mt<6.5)c=vec3(1.,.55,.22)*7.*gC;else {if(cameraPosition.x<0.)discard;}if(mt>6.5)c=vec3(.30,.47,.80)*1.5*uDay*(.75+.25*smoothstep(0.,3.,vW.y));}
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
varying vec3 vN,vW,vR;uniform vec3 pc[18];uniform vec3 uY,lpB,lpC;uniform float gA,gB,gC,uT,uGl,uFl,uDim;uniform sampler2D shB,shC;uniform mat4 mB,mC;${COMMON}${FOGF}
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
  vec3 LB=uKey*gB*2.1/(1.+db*.32)*sb,LC=vec3(1.,.56,.24)*gC*9./(3.+dc*.5)*sc*smoothstep(1.4,-1.2,vW.z);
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
let ROOM,SHELL,PROB;const TEX=(u,lin)=>new Promise((r,j)=>new THREE.TextureLoader().load(u,t=>{t.flipY=true;t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.anisotropy=MOB?4:12;t.minFilter=lin?THREE.LinearFilter:THREE.LinearMipmapLinearFilter;t.generateMipmaps=!lin;r(t);},undefined,j));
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
function size(){const pr=qs.get('pr')?+qs.get('pr'):Math.min(devicePixelRatio||1,MOB?1.25:1.75)*PRK;const w=innerWidth||640,h=innerHeight||360;ren.setPixelRatio(pr);ren.setSize(w,h,false);W=Math.round(w*pr);H=Math.round(h*pr);[rt,rtB1,rtB2,rtC1,rtC2,rtR].forEach(r=>r&&r.dispose());const o={minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,type:THREE.HalfFloatType};const ssaa=MOB?1:CAP?+(qs.get("ss")||1.5):1.25;const w2=Math.round(W*ssaa),h2=Math.round(H*ssaa);
 rt=new THREE.WebGLRenderTarget(w2,h2,o);rt.depthTexture=new THREE.DepthTexture(w2,h2,THREE.UnsignedIntType);rtB1=new THREE.WebGLRenderTarget(W>>2,H>>2,o);rtB2=new THREE.WebGLRenderTarget(W>>2,H>>2,o);rtC1=new THREE.WebGLRenderTarget(W>>3,H>>3,o);rtC2=new THREE.WebGLRenderTarget(W>>3,H>>3,o);mF.uniforms.bp.value.set(1/(W>>2),1/(H>>2));rtR=MOB?null:new THREE.WebGLRenderTarget(W>>1,H>>1,o);cam.aspect=w/h;mF.uniforms.asp.value=w/h;mF.uniforms.px.value.set(1/W,1/H);}
const AT={t:0,k:0,skip:90,lv:0};function autoTier(rd){if(rd>.5||qs.has('fix'))return;if(AT.skip>0){AT.skip--;return;}AT.t+=rd;AT.k++;if(AT.t<1.4)return;const ms=AT.t/AT.k*1000;AT.t=AT.k=0;AT.ms=ms;if(ms>27&&AT.lv<4){AT.lv++;PRK=[1,.82,.68,.56,.48][AT.lv];AT.skip=24;size();}}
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
/* ---------- 게임 상태 ---------- */
let CX=6.4,CY=1.5,KID,AUNT;const G={t:0,at:0,ph:'play',caught:0},I={x:0,c:0};
const K={x:3.9,z:1.0,yaw:1.57,cr:0,sp:0,d:0,br:0,fear:0},A={x:10.95,z:-4.2,yaw:0,st:'wait',t:0,d:0,sp:0,peek:0,snap:0,hs:0,hum:0,humT:0,look:0,tx:0,hz:-1.3,hy:2.7,hx:0,seen:0,fing:0,tw:0};
const CAV=[6.32,7.28];const hid=()=>K.cr>.7&&K.z<.55&&K.x>CAV[0]-.1&&K.x<CAV[1]+.1;
function st(s){A.st=s;A.t=0;}
function brain(dt){A.t+=dt;const d=A.x-K.x;let want=0;
 switch(A.st){
 case'wait':A.x=10.95;A.z=-4.3;A.yaw=0;if(A.t>1.4)st('door');break;
 case'door':want=.62;A.z+=A.sp*dt;A.yaw=damp(A.yaw,A.z>-2.1?-1.35:-.1,A.z>-2.1?1.9:3,dt);if(A.z>-1.72)st('walk');break;
 case'walk':{want=.92;A.z=damp(A.z,-1.32,1.2,dt);A.yaw=damp(A.yaw,-PI/2,2.4,dt);A.x-=A.sp*dt;const noisy=K.sp>.7&&K.cr<.4;if((d<.62&&d>-.5&&!A.done)||(noisy&&Math.abs(d)<3.2&&!A.done)){A.done=1;A.tx=K.x;st('stop');}if(A.x<.2){A.done=0;st('wait');}}break;
 case'stop':want=0;A.yaw=damp(A.yaw,-.62,2.2,dt);if(A.t>.9)st('rise');break;
 case'rise':A.yaw=damp(A.yaw,-.42,2,dt);A.peek=Math.min(1,A.peek+dt*.40);if(A.t>2.75)st('look');break;
 case'look':A.peek=1;if(A.t>1.9&&!A.s1){A.s1=1;A.snap=1;SF.snap(A.x);U.fl=.16;}if(A.t>.5&&!hid()&&Math.abs(K.x-A.x)<2.6&&A.t>1.6){st('grab');SF.sting();G.ph='caught';}if(A.t>4.6){st('back');}break;
 case'back':A.peek=Math.max(0,A.peek-dt*.8);if(A.t>.7)A.yaw=damp(A.yaw,-PI/2,1.8,dt);if(A.t>1.5){A.s1=0;A.snap=0;st('walk');}break;
 case'grab':A.peek=1;A.gr=Math.min(1,A.t/.85);if(A.t>1.75)$('#b').classList.remove('off');if(A.t>3.0){restart();}break;}
 A.sp=damp(A.sp,want,want?1.8:4.5,dt);A.d+=A.sp*dt;A.vis=(A.st==='grab')?1:0;
 /* 흥얼거림: 멈추면 끊긴다 */
 if(['door','walk','wait','back'].includes(A.st)&&!(A.st==='wait'&&A.t<.2)){A.humT-=dt;if(A.humT<=0){SF.hum(A.hum,A.x,A.st==='wait'?.45:clamp(1.25-Math.abs(A.x-CX)*.08,.4,1));A.humT=A.hum%4===3?1.0:.44;A.hum++;}}}
function restart(){Object.assign(K,{x:3.9,z:1,yaw:1.57,cr:0,sp:0});Object.assign(A,{peek:0,snap:0,s1:0,done:0,gr:0});st('wait');G.ph='play';setTimeout(()=>$('#b').classList.add('off'),CAP?0:300);}
/* ---------- 유림 ---------- */
const Y=new V(0,1,0),ID=new Qn();
function legs(C,S,o){/* 디딘 발은 바닥에 고정, 몸이 지나간다 */const F=new V(Math.sin(S.yaw),0,Math.cos(S.yaw)),Rt=new V(F.z,0,-F.x),base=new Qn().setFromAxisAngle(Y,S.yaw),hw=C.r.footL.p.x*o.w,ay=C.r.footL.p.y,mv=ss(.02,.3,S.sp/o.v);C.ft=C.ft||[new V(),new V()];
 [['L',1,0],['R',-1,.5]].forEach(([sd,s,po],i)=>{const c=S.d/o.len+po,n=Math.floor(c),u=c-n,D=.62;let rel,h=0,pit=0;if(u<D){rel=lerp(.5,-.5,u/D);pit=u<.09?lerp(-.30,0,u/.09):u>D-.14?lerp(0,.55,(u-D+.14)/.14):0;}else{const k=(u-D)/(1-D);const e=k*k*(3-2*k);rel=lerp(-.5,.5,e);h=Math.sin(k*PI)*o.lift;pit=lerp(.75,-.30,ss(0,.85,k));}
  if(S.ln&&S.ln[i]!==undefined&&u<D&&S.lu[i]>=D&&mv>.3)o.step&&o.step(s);S.ln=S.ln||[];S.lu=S.lu||[];S.ln[i]=n;S.lu[i]=u;rel*=o.len*D*mv;const hh=Math.max(0,pit>0?Math.sin(pit)*o.foot*.8:0)*mv;
  const T=new V(S.x,ay+h*mv+hh+(S.y||0),S.z).addScaledVector(Rt,s*hw).addScaledVector(F,rel+(o.off?o.off[i]:0));C.ft[i].copy(T);C.ik('thigh'+sd,'shin'+sd,'foot'+sd,T,F.clone().addScaledVector(Rt,s*.12),base);
  C.setWQ('foot'+sd,base.clone().multiply(new Qn().setFromAxisAngle(new V(1,0,0),pit*mv)));});return{F,Rt,base};}
function poseKid(dt){const C=KID,s=K,cr=s.cr,t=G.t,fear=s.fear;C.dt=dt;C.reset();const run=ss(.3,1.2,s.sp),ph=s.d/(cr>.5?.34:.46)*PI*2;const bob=Math.abs(Math.sin(ph))*.018*run,bt=Math.sin(t*(fear>.4?5.2:2.4)),tr=fear*(Math.sin(t*47)*.0035+Math.sin(t*61)*.0025);
 const deep=hid()?1:0;s.dp=damp(s.dp||0,deep,6,dt);C.root.position.set(s.x+tr,s.y||0,s.z);C.root.rotation.y=s.yaw;const hh=C.r.pelvis.p.y;C.b.pelvis.position.set(0,hh-.02-bob-cr*.20-s.dp*.075,-cr*.05);const ln=.08*run+cr*.38+s.dp*.12;
 C.rot('pelvis',ln*.5,Math.sin(ph)*.10*run,0);C.rot('spine1',ln*.45,0,Math.sin(ph)*.03);C.rot('spine2',ln*.45,-Math.sin(ph)*.12*run,0);C.rot('chest',.02+bt*.018+s.dp*.18,-Math.sin(ph)*.06*run,0);C.b.chest.scale.setScalar(1+bt*.008*(1+fear));
 const la=s.look||0,lu=s.up||0;C.rot('neck1',-ln*.3,la*.3,0);C.rot('head',-ln*1.05-lu*.55+.04,la*.7,Math.sin(ph*.5)*.02+la*.06);C.upd();
 const f=legs(C,s,{w:1.05+cr*.35,len:cr>.5?.34:.46,v:cr>.5?.5:1.2,lift:.06,foot:.1,off:[.05*cr,-.07*cr],step:()=>{if(cr<.5)SF.kid(s.x);}});
 for(const [sd,g] of [['L',1],['R',-1]]){const sw=Math.sin(ph+(g>0?PI:0));const S=C.wp('uarm'+sd);const T=S.clone().addScaledVector(Y,-.27).addScaledVector(f.F,.06+sw*.11*run+cr*.07).addScaledVector(f.Rt,g*(.06));
  /* 숨으면 두 손으로 입을 막는다 */const H=C.wp('head');const M=H.clone().addScaledVector(f.F,.135).addScaledVector(Y,.018).addScaledVector(f.Rt,g*.045);const k=ss(0,1,Math.max(s.dp*(fear>.25?.45:0),s.hb||0));s.mk=damp(s.mk||0,k,4,dt/2);T.lerp(M,s.mk);C.ik('uarm'+sd,'larm'+sd,'hand'+sd,T,new V(0,-1,0).addScaledVector(f.Rt,g*.8).addScaledVector(f.F,-.5+s.mk*.4),f.base,1.15);
  const Fd=new V(0,-1,0).addScaledVector(f.F,.35+cr*.3).lerp(new V(0,.75,0).addScaledVector(f.Rt,-g*.75).addScaledVector(f.F,.1),s.mk),N=f.Rt.clone().multiplyScalar(-g).lerp(f.F.clone().negate(),s.mk);C.hand(sd,Fd,N);C.curl(sd,lerp(.35,.18,s.mk),lerp(.5,.3,s.mk),.05);}
 C.probes();const o=U.occ.value;o[0].set(C.ft[0].x,.03,C.ft[0].z,.085);o[1].set(C.ft[1].x,.03,C.ft[1].z,.085);const p=C.wp('pelvis');o[2].set(p.x,p.y-.05,p.z,.16);
 /* 입김 */s.br-=dt;if(s.br<=0){s.br=fear>.4?.62:1.5;if(s.mk<.6||Math.random()<.35)for(let i=0;i<3;i++)FX.puffs.push({p:C.wp('head').addScaledVector(f.F,.15).addScaledVector(Y,.06),v:f.F.clone().multiplyScalar(.22+Math.random()*.1).add(new V(0,.05,0)),t:-i*.06});}
}
/* ---------- 아주머니 ---------- */
function poseAunt(dt){const C=AUNT,s=A,t=G.t;C.dt=dt;C.reset();const mv=ss(.05,.7,s.sp),len=1.16,ph=s.d/len*PI*2,pk=ss(0,1,s.peek),br=Math.sin(t*1.5);
 C.root.position.set(s.x,0,s.z);C.root.rotation.y=s.yaw;const hh=C.r.pelvis.p.y;
 /* 무게: 디딜 때 푹 꺼지고 천천히 올라온다 */const w=Math.cos(ph*2-.5),drop=(.045+.04*w-.015*Math.cos(ph*4))*mv;C.b.pelvis.position.set(Math.cos(ph)*.05*mv,hh-.05-drop-(1-pk)*.02+pk*.03,-.02);
 C.rot('pelvis',.08,Math.sin(ph)*.11*mv,Math.cos(ph)*.055*mv);C.rot('spine1',.12-pk*.06,-Math.sin(ph)*.05*mv,-Math.cos(ph)*.03*mv);C.rot('spine2',.17-pk*.10,-Math.sin(ph)*.08*mv,-Math.cos(ph)*.04*mv);C.rot('chest',.22-pk*.02+br*.015,-Math.sin(ph)*.08*mv,Math.cos(ph)*.02*mv);C.b.chest.scale.set(1+br*.010,1,1+br*.016);C.upd();
 const f=legs(C,s,{w:1.15,len,v:.9,lift:.085,foot:.22,step:()=>{SF.step(s.x,clamp(1.2-Math.abs(s.x-CX)*.07,.35,1));G.sh=Math.max(G.sh||0,.012);}});
 /* 목: 베지어 곡선 위에 뼈를 놓아 늘린다 */
 const nb=C.wp('neck1'),up=new V(0,1,0),scan=Math.sin(t*.63)*.32+Math.sin(t*1.7)*.05;
 const wk=nb.clone().addScaledVector(up,.36+.018*Math.sin(ph*2-1.2)*mv).addScaledVector(f.F,.20+.02*Math.sin(ph*2)*mv).addScaledVector(f.Rt,Math.sin(ph-.6)*.03*mv);
 const kx=K.x,sway=Math.sin(t*.9)*.05*pk;const top=new V(lerp(s.x,kx,.72)+sway,2.17+.03*Math.sin(t*1.3),.42);const gk=ss(0,1,s.gr||0);if(gk)top.lerp(new V(cam.position.x-.02,cam.position.y-(OLD?.17:.02),cam.position.z-(OLD?.62:1.02)),gk*gk);
 const hd=wk.clone();{const k=pk,arc=Math.sin(k*PI)*.40;hd.lerp(top,k);hd.y+=arc;const D=ss(0,1,s.dive||0);if(D>0){hd.lerp(new V(kx+.40,.80+.025*Math.sin(t*1.1),.72),D);hd.y+=Math.sin(D*PI)*.50;hd.z+=Math.sin(D*PI)*.25;}}
 s.hd=s.hd||hd.clone();const kk=1-Math.exp(-(gk?30:7)*dt);s.hd.lerp(hd,kk);const e=s.hd;
 const p1=nb.clone().addScaledVector(up,.18+pk*.42+(s.dive||0)*.80).addScaledVector(f.F,.02-pk*.10),hu=new V(0,-1,-.10).applyQuaternion(s.qh||f.base),p2=e.clone().addScaledVector(hu,.15+pk*.09+(s.dive||0)*.95);if(s.dive>0){p1.z+=.22*s.dive;p2.z+=.10*s.dive;}const bz=(u,o)=>{const a=1-u;return o.set(0,0,0).addScaledVector(nb,a*a*a).addScaledVector(p1,3*a*a*u).addScaledVector(p2,3*a*u*u).addScaledVector(e,u*u*u);};
 const pts=[0,1/3,2/3,1].map(u=>bz(u,new V()));const NS=1+.55*(s.dive||0);C.b.neck1.scale.setScalar(NS);['neck1','neck2','neck3'].forEach((n,i)=>{const par=C.b[n].parent;par.updateMatrixWorld(true);C.b[n].position.copy(par.worldToLocal(pts[i].clone()));C.b[n].updateMatrixWorld(true);const sg=pts[i+1].clone().sub(pts[i]);C.aim(n,new V(0,1,.1),sg,f.base);const TW=ss(.10,.70,s.dive||0)*[.15,.6,1][i];if(TW>0&&s.qh){const qa=new Qn(),qb=new Qn();C.b[n].getWorldQuaternion(qa);C.aim(n,new V(0,1,.1),sg,s.qh);C.b[n].getWorldQuaternion(qb);C.setWQ(n,qa.slerp(qb,TW));}});C.b.neck3.updateMatrixWorld(true);C.b.head.position.copy(C.b.neck3.worldToLocal(pts[3].clone()));C.b.head.updateMatrixWorld(true);
 /* 고개: 평소엔 통로를 훑고, 넘겨볼 땐 아래를 본다. 갑자기 꺾인다 */
 let yaw=s.yaw+scan*(1-pk),pit=.10-.03*Math.sin(ph*2)*mv,rol=.06*Math.sin(t*.5);if(pk>0){const T=new V(kx+.1,1.0,1.7),d=T.sub(e);const y2=Math.atan2(d.x,d.z),p2_=Math.atan2(-d.y,Math.hypot(d.x,d.z));const wr=Math.atan2(Math.sin(y2-yaw),Math.cos(y2-yaw));const k=ss(.35,1,pk);yaw+=clamp(wr,-1.4,1.4)*k*.75;pit=lerp(pit,clamp(p2_*.46,-.2,.7),k);}
 s.sn=damp(s.sn||0,s.snap&&s.st==='look'?1:0,s.snap?38:3,dt);rol+=s.sn*.62;yaw+=s.sn*-.12;if(gk){yaw=lerp(yaw,0,gk);pit=lerp(pit,.02,gk);rol=lerp(rol,.16,gk);}if(s.dive>0){const D=ss(.25,.95,s.dive);yaw=lerp(yaw,-.30,D);pit=lerp(pit,-.16,D);rol=lerp(rol,PI*.97,D);}
 s.qh=s.qh||new Qn();const qt=new Qn().setFromEuler(new THREE.Euler(pit,yaw,rol,'YXZ'));s.qh.slerp(qt,1-Math.exp(-(s.sn>.02&&s.sn<.98?40:gk?20:6)*dt));C.setWQ('head',s.qh);C.b.head.scale.setScalar((1+pk*.14)/NS);
 /* 팔: 한 손은 선반 위 철망을 훑고, 넘겨볼 땐 두 손으로 짚는다 */
 const RY=1.735,RZ=-.36;for(const [sd,g] of [['L',1],['R',-1]]){const S=C.wp('uarm'+sd),sw=Math.sin(ph+(g>0?0:PI));const T=S.clone().addScaledVector(Y,-.88).addScaledVector(f.F,.07+sw*.17*mv+Math.sin(t*.8+g)*.012).addScaledVector(f.Rt,g*.07);let Fd=new V(0,-1,0).addScaledVector(f.F,.22+sw*.12*mv),N=f.Rt.clone().multiplyScalar(-g),cu=.30,cb=.42;
  /* 걸을 때 선반 쪽(카메라 쪽) 손 */const near=g<0?0:1;let k=0;const R=new V(s.x-.10+g*0,RY+.03,RZ);if(near&&s.z<.2){k=s.st==='walk'?ss(0,.8,s.hs=clamp((s.hs||0)+dt*.7,0,1)):pk>0||s.st==='stop'?1:(s.hs=0,0);}R.x-=.12;
  const gx=new V(s.x+g*.36*Math.cos(s.yaw)+.02,RY+.035,RZ+.06);const k2=ss(near?.0:.25,near?.5:.8,pk);const D=R.clone().lerp(gx,k2);const kt=Math.max(k,k2);s['h'+sd]=damp(s['h'+sd]||0,s.z<.2?kt:0,5,dt);const q=s['h'+sd];if(!s['p'+sd])s['p'+sd]=D.clone();s['p'+sd].lerp(D,1-Math.exp(-9*dt));T.lerp(s['p'+sd],q);T.y+=Math.sin(q*PI)*.16;
  C.ik('uarm'+sd,'larm'+sd,'hand'+sd,T,new V(0,-.55,0).addScaledVector(f.Rt,g*(1.0)).addScaledVector(f.F,-.55),f.base,1.45);
  Fd.lerp(new V(-g*.10,-.42,1),q);N.lerp(new V(0,-1,-.45),q);C.hand(sd,Fd,N);cu=lerp(cu,.55,q);cb=lerp(cb,.75,q);const tapT=(s.st==='look'||s.st==='rise'||s.st==='stop')?1:s.st==='walk'?.55:0;
  C.curl(sd,cu,cb,.07,i=>{const a=(t*1.55+(3-i)*.13)%1;const v=q*tapT*Math.max(0,Math.sin(clamp(a/.24,0,1)*PI))*-.55;return v;});if(near&&q>.8&&tapT===1){const a=(t*1.55)%1;if(s.la>a||(s.la<.36&&a>=.36))SF.tap(s.x);s.la=a;}}
 C.probes();C.m.material.uniforms.uGl.value=(pk*(.55+.45*Math.sin(t*2.1)))*(1-gk*.8);const o=U.occ.value;o[3].set(C.ft[0].x,.05,C.ft[0].z,.17);o[4].set(C.ft[1].x,.05,C.ft[1].z,.17);const p=C.wp('pelvis');o[5].set(p.x,p.y,p.z,.30);const h=C.wp('head');o[6].set(h.x,h.y+.12,h.z,.20);const c=C.wp('chest');o[7].set(c.x,c.y,c.z,.30);}
/* ---------- 진행 ---------- */
function flick(dt){let b=.94+.03*Math.sin(G.t*39)+.02*Math.sin(G.t*61);U.nf=(U.nf||1.8)-dt;const near=clamp(1-Math.abs(A.x-6.6)/5,0,1);if(U.nf<=0){U.fl=.05+Math.random()*(.10+.22*near);U.nf=.5+Math.random()*(3.6-2.6*near);SF.flick();}if(U.fl>0){U.fl-=dt;b*=(Math.sin(G.t*113)*Math.sin(G.t*71)>.1)?.18:.62;}
 const dim=ss(0,1,A.peek)*.62;U.dm=damp(U.dm||0,A.st==='stop'?.32:dim,2,dt);U.gB.value=b*(1-U.dm)*.62;U.gC.value=3.2+.09*Math.sin(G.t*7);U.gA.value=.40;}
function step(dt){G.t+=dt;U.uT.value=G.t;
 if(G.ph==='play'){const c=I.c||0;K.cr=damp(K.cr,c,7,dt);const mx=c?.55:1.35;K.sp=damp(K.sp,Math.abs(I.x)*mx,8,dt);if(I.x)K.dir=Math.sign(I.x);const x0=K.x;K.x=clamp(K.x+(K.dir||1)*K.sp*dt,1.9,10.2);if(K.z<.8)K.x=clamp(K.x,CAV[0],CAV[1]);K.d+=Math.abs(K.x-x0);
  const inn=c&&K.x>CAV[0]-.12&&K.x<CAV[1]+.12&&(K.sp<.35||K.z<.8);K.z=damp(K.z,inn?.30:1.0,inn?3.4:5,dt);if(inn&&K.z<.8)K.d+=Math.abs(K.z-.30)*dt*2;
  const ty=(K.dir||1)*PI/2*(inn?.38:1)+(K.sp<.05&&!inn?-(K.dir||1)*.45:0);K.yaw+=Math.atan2(Math.sin(ty-K.yaw),Math.cos(ty-K.yaw))*(1-Math.exp(-9*dt));}
 brain(dt);const dd=Math.abs(A.x-K.x),vis=A.z>-3.4?1:0;K.fear=damp(K.fear,vis*clamp(1.25-dd/5.2,0,1),2,dt);const rel=Math.atan2(A.x-K.x,-1.6-K.z);let l=Math.atan2(Math.sin(rel-K.yaw),Math.cos(rel-K.yaw));l=clamp(l,-1.05,1.05)*ss(.05,.5,K.fear);if(A.peek>.3)l=clamp(l,-.5,.5);K.look=damp(K.look||0,l,3.5,dt);K.up=damp(K.up||0,A.peek*.9,2.5,dt);
 flick(dt);camera(dt);poseKid(dt);poseAunt(dt);
 if(!OLD){const kh=KID.wp('head'),ah=AUNT.wp('head'),g=A.st==='grab';KID.face(dt,K.fear>.2?ah:null,[K.fear*.7,K.mk||0,clamp((A.peek-.4)*1.2,0,.8)]);AUNT.face(dt,g?cam.position:A.st==='stop'||A.peek>.05?kh:null,[g?.5:.3,0,0]);
  /* 얼굴은 목이 다 올라온 뒤에야 천천히 흘러내린다 */const w=g?1.75:A.st==='look'?1.15:A.st==='rise'?.22*A.peek:0;A.fs=(A.fs||0)+clamp(w-(A.fs||0),-dt*.9,dt*(g?1.15:.42));AUNT.m.material.uniforms.uSt.value=A.fs;
  if((A.st==='rise'||A.st==='look')&&A.fs<1.1||g){A.ck=(A.ck||0)-dt;if(A.ck<=0){SF.bone(A.x,g?1:.6);A.ck=(g?.10:.22)+Math.random()*(g?.12:.38);}}if(A.st==='look'&&!A.bh){A.bh=1;SF.breath(A.x);}if(A.st==='walk')A.bh=0;}
 puffs(dt);}
function puffs(dt){const P=FX.puffs,a=FX.br.geometry.attributes;for(const p of P){p.t+=dt;if(p.t>0){p.p.addScaledVector(p.v,dt);p.v.multiplyScalar(Math.exp(-2.2*dt));}}while(P.length&&(P[0].t>1.1||P.length>18))P.shift();for(let i=0;i<20;i++){const p=P[i];if(p&&p.t>0){a.position.setXYZ(i,p.p.x,p.p.y,p.p.z);a.s.setXY(i,.10+p.t*.26,.06*Math.sin(clamp(p.t/1.1,0,1)*PI));}else a.s.setXY(i,0,0);}a.position.needsUpdate=a.s.needsUpdate=true;}
const CL=new V();let cz=8.0;function camera(dt,snap){const asp=(innerWidth||640)/(innerHeight||360),wide=clamp(asp/1.78,.55,1.25);const inPk=ss(0,1,A.peek),near=['walk','door','stop'].includes(A.st)?clamp(1-(Math.abs(A.x-K.x)-1)/5,0,1):0;const tx=lerp(K.x+.55*(K.dir||1)*(1-K.fear),(K.x+A.x)/2,clamp(near*.8+inPk,0,.62));const tz=lerp(6.7,6.4,Math.max(inPk,near*.35))/Math.pow(wide,.25),ty=lerp(1.32,1.37,inPk);const k=snap?1:1-Math.exp(-1.5*dt);CX=lerp(CX,clamp(tx,3.6,9.6),k);CY=lerp(CY,ty,k*.8);cz=lerp(cz,tz,k*.6);const t=G.t;G.sh=(G.sh||0)*Math.exp(-7*dt);cam.fov=30;
 cam.position.set(CX+Math.sin(t*.43)*.035+Math.sin(t*1.13)*.012,CY-.10+Math.sin(t*.57+1)*.022+Math.sin(t*31)*G.sh,cz+Math.sin(t*.21)*.05);CL.set(CX+.02*Math.sin(t*.37),CY+.10,-.5);cam.up.set(Math.sin(t*.31)*.004,1,0);cam.lookAt(CL);
 const u=mF.uniforms;const fz=lerp(K.z,A.peek>.5?-.05:A.z*.35+K.z*.65,clamp(near*.6+inPk*.6,0,1));u.foc.value=damp(u.foc.value,A.st==='grab'&&A.hd?Math.max(.45,cam.position.z-A.hd.z-.14):cam.position.z-fz,snap?99:A.st==='grab'?14:4,dt);u.ap.value=.62;U.uPx.value=damp(U.uPx.value,lerp(K.x,(K.x+A.x)/2,inPk),1.6,dt);u.dang.value=damp(u.dang.value,clamp(K.fear*1.1-.35+inPk*.35,0,.85),3,dt);u.bar.value=damp(u.bar.value,inPk*.055,2.5,dt);}
/* ---------- 입력·시작 ---------- */
const key={};addEventListener('keydown',e=>{key[e.code]=1;go();if(/Arrow|Space/.test(e.code))e.preventDefault();});addEventListener('keyup',e=>key[e.code]=0);
const T={s:null,c:null,x:0};function pads(){const s=$('#st'),c=$('#cr'),k=s.firstElementChild;addEventListener('pointerdown',e=>{if(e.pointerType==='touch')document.body.classList.add('t');go();if(e.target===c||c.contains(e.target)){T.c=e.pointerId;T.tog=!T.tog;c.classList.toggle('on',T.tog);}else if(e.clientX<innerWidth*.5&&T.s===null){T.s=e.pointerId;T.x0=e.clientX;}});addEventListener('pointermove',e=>{if(e.pointerId===T.s){T.x=clamp((e.clientX-T.x0)/44,-1,1);k.style.transform=`translateX(${T.x*34}px)`;}});const up=e=>{if(e.pointerId===T.s){T.s=null;T.x=0;k.style.transform='';}};addEventListener('pointerup',up);addEventListener('pointercancel',up);if(MOB)document.body.classList.add('t');}
function input(){I.x=(key.ArrowRight||key.KeyD?1:0)-(key.ArrowLeft||key.KeyA?1:0)||(Math.abs(T.x)>.18?T.x:0);I.c=(key.ArrowDown||key.KeyS||key.ControlLeft||key.KeyC||T.tog)?1:0;}
let started=0;function go(){if(started||CAP)return;started=1;try{audio(new (window.AudioContext||window.webkitAudioContext)());}catch(e){}}
const OLD=qs.has('old');
function slabs(g,mat,lo,hi){const N=11,p=g.attributes.position,ix=g.index.array,B=Array.from({length:N},()=>[]);if(!g._bins){const cnt=new Uint32Array(N),bn=new Uint8Array(ix.length/3);for(let i=0;i<bn.length;i++){const x=(p.getX(ix[i*3])+p.getX(ix[i*3+1])+p.getX(ix[i*3+2]))/3;const b=clamp(Math.floor(x/13.6*N),0,N-1);bn[i]=b;cnt[b]++;}const out=[...cnt].map(c=>new Uint32Array(c*3)),at=new Uint32Array(N);for(let i=0;i<bn.length;i++){const b=bn[i],o=out[b];o[at[b]++]=ix[i*3];o[at[b]++]=ix[i*3+1];o[at[b]++]=ix[i*3+2];}
  g._bins=out.map(a=>{const q=new THREE.BufferGeometry();for(const k in g.attributes)q.setAttribute(k,g.attributes[k]);q.setIndex(new THREE.BufferAttribute(a,1));let mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];for(const i of a){const v=[p.getX(i),p.getY(i),p.getZ(i)];for(let k=0;k<3;k++){mn[k]=Math.min(mn[k],v[k]);mx[k]=Math.max(mx[k],v[k]);}}q.boundingBox=new THREE.Box3(new V(...mn),new V(...mx));q.boundingSphere=q.boundingBox.getBoundingSphere(new THREE.Sphere());return q;});}
 const G_=new THREE.Group();g._bins.forEach(q=>{if(!q.index.count||lo!==undefined&&(q.boundingBox.max.x<lo||q.boundingBox.min.x>hi))return;G_.add(new THREE.Mesh(q,mat));});G_.material=mat;G_.geometry=g;return G_;}
let PRK=1;async function boot(){const [J,ja,jk,at,sh,a,b,c]=await Promise.all([fetch('room.json').then(r=>r.json()),fetch(OLD?'aunt.json':'v2_aunt.json').then(r=>r.json()),fetch(OLD?'yurim.json':'v2_yurim.json').then(r=>r.json()),TEX('atlas.jpg'),TEX('shell.jpg'),TEX('lmA.jpg',1),TEX('lmB.jpg',1),TEX('lmC.jpg',1)]);const vt=OLD?[]:await Promise.all(['v2_aunt_c','v2_aunt_n','v2_yurim_c','v2_yurim_n'].map(n=>TEX(n+'.jpg')));
 PROB=J.probes;LSC=new V(J.S.A,J.S.B,J.S.C);const g=geo(J);{const nn=g.attributes.normal,n3=new Int8Array(J.n*3);for(let i=0;i<J.n;i++)for(let k=0;k<3;k++)n3[i*3+k]=nn.array[i*4+k];g.setAttribute('normal',new THREE.BufferAttribute(n3,3,true));}g.setAttribute('uv',new THREE.BufferAttribute(new Uint16Array(dec(J.uv)),2,true));g.setAttribute('col',new THREE.BufferAttribute(new Uint8Array(dec(J.col)),4,true));for(const k of 'ABC')g.setAttribute('a'+k,new THREE.BufferAttribute(new Uint8Array(dec(J['l'+k])),3,true));
 ROOM=slabs(g,roomMat({tex:at}));SC.add(ROOM);const s=new THREE.BufferGeometry();s.setAttribute('position',new THREE.BufferAttribute(new Float32Array(J.shell.v),3));s.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(J.shell.uv),2));s.setIndex(J.shell.f);s.computeVertexNormals();SHELL=new THREE.Mesh(s,roomMat({tex:sh,lA:a,lB:b,lC:c,shell:1}));SHELL.frustumCulled=false;SC.add(SHELL);
 AUNT=new Char(ja,vt.slice(0,2));KID=new Char(jk,vt.slice(2));KID.m.material.uniforms.uDim.value=OLD?2.3:3.7;if(!OLD){KID.m.material.uniforms.uRim.value.set(.55,.75,.72);AUNT.m.material.uniforms.uRim.value.set(.30,.42,.40);}if(OLD)KID.m.material.uniforms.uHr.value.set(.15,.24);AUNT.m.material.uniforms.uDim.value=1.7;const so={minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter};const sz=MOB?1024:2048;shRTB=new THREE.WebGLRenderTarget(sz,sz,so);shRTC=new THREE.WebGLRenderTarget(sz,sz,so);cB.position.copy(U.lpB.value);cB.up.set(0,0,-1);cB.lookAt(6.9,0,-1.0);cC.position.copy(U.lpC.value);cC.lookAt(8.2,.2,-.9);
 beams();size();addEventListener('resize',size);pads();for(const p of [FX.dust,FX.br])p.material.uniforms.h.value=H/(2*Math.tan(15*PI/180));camera(.016,true);step(.016);
 window.__b={cB,cC,Char,TEX,ROOM,SHELL,V,probe,damp,G,K,A,I,step,render,size,U,cam,mF,st,restart,SF,audio,KID,AUNT,ren,THREE,FX};render();$('#b').classList.add('off');window.READY=1;
 if(!CAP){let l=performance.now();const f=n=>{const rd=(n-l)/1000,dt=Math.min(.2,rd);l=n;if(document.hidden||innerWidth<2||innerHeight<2||window.PZ){requestAnimationFrame(f);return;}const sn=Math.max(1,Math.ceil(dt/.034));for(let i=0;i<sn;i++){input();step(dt/sn);}render();autoTier(rd);requestAnimationFrame(f);};requestAnimationFrame(f);}}


/* 소품·건물 공용 재질 (gas_scene.js 와 같은 규칙) */
function gGeo(J){const g=new THREE.BufferGeometry(),q=new Uint16Array(dec(J.p)),n=J.n,p=new Float32Array(n*3),c8=new Uint8Array(dec(J.c)),c=new Float32Array(n*4),m=new Uint8Array(dec(J.m));for(let i=0;i<n;i++){for(let k=0;k<3;k++){p[i*3+k]=J.lo[k]+q[i*3+k]/65535*(J.hi[k]-J.lo[k]);c[i*4+k]=Math.pow(c8[i*4+k]/255,2.2);}c[i*4+3]=c8[i*4+3]/255;}
  g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(dec(J.nr)),3,true));g.setAttribute('c4',new THREE.BufferAttribute(c,4));g.setAttribute('mx',new THREE.BufferAttribute(m,4,true));g.setIndex(new THREE.BufferAttribute(J.big?new Uint32Array(dec(J.i)):new Uint16Array(dec(J.i)),1));return g;}
const GU={uLv:{value:new THREE.Vector4(1,1,1,1)},uBe:{value:new THREE.Vector4(0,0,0,0)}};
const NOI=`float hh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}float fb(vec3 p){return vn(p)*.5+vn(p*2.1+3.)*.27+vn(p*4.3+7.)*.15+vn(p*9.1)*.08;}`;
/* 재질 하나로 벗겨진 칠·녹·벽돌·유리·형광등을 픽셀 단위로 */
function stMat(car){const m=new THREE.MeshStandardMaterial({roughness:1,metalness:1,envMapIntensity:1,side:car?THREE.FrontSide:THREE.DoubleSide});m.extensions={derivatives:true};m.customProgramCacheKey=()=>'st'+car;m.onBeforeCompile=s=>{Object.assign(s.uniforms,GU);
  s.vertexShader='attribute vec4 c4,mx;varying vec4 vC4,vMx;varying vec3 vOb,vOn;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvC4=c4;vMx=mx;vOb=position;vOn=normal;');
  s.fragmentShader='varying vec4 vC4,vMx;varying vec3 vOb,vOn;uniform vec4 uLv,uBe;float gH,gR,gM,gK;vec3 gE;'+NOI+'\n'+s.fragmentShader.replace('#include <color_fragment>',`gE=vec3(0.);gH=0.;gR=vMx.r;gM=vMx.g;gK=floor(vMx.b*32.+.5);vec3 al=vC4.rgb,p=vOb;float ao=vC4.a,A=fb(p*2.3),B=fb(p*vec3(9.,5.,9.)),F=vn(p*70.);
  `+(car?`gK=floor(vMx.b*8.+.5);al*=(.82+.26*F)*(.8+.4*A);al=mix(al,vec3(.040,.035,.029)*(.6+.8*B),smoothstep(.80,.18,p.y+.22*(A-.5))*.78*step(.0,gR));gH=F*.0012;gR=clamp(gR+(F-.5)*.12*step(.12,gR),.05,1.);if(gK==3.)gE=vec3(1.,.03,.02)*uBe.x;if(gK==4.)gE=vec3(.02,.10,1.)*uBe.y;if(gK==1.)gE=vec3(1.,.9,.7)*uBe.z;if(gK==2.)gE=vec3(1.,.02,.01)*uBe.w;`:`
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
/* ================= 길 안내 (EP2·EP3 공용) =================
   에피소드는 goal() 만 만든다: {id,p:빛·시선·카메라 목표,ic:조작,near:지금 그 조작을 하면 되는가,d:남은 정도,need:바로 보여 줄 것,at:그림 위치,q:진행 0~1}
   ic: walk act hold tap crouch still side slide */
const GD={id:'',idle:0,best:1e9,seen:{},pk:0,pt:0,pp:new THREE.Vector3(),show:null,lk:null,li:0,force:0};let CALM=0;window.PZ=0;
const GI=(()=>{const cap=(x,y,w,h,s,c)=>`<g class="${c||'kp'}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7" fill="#0b0d0dcc"/>${s||''}</g>`,ar={r:'M-7 0H7M2-5l5 5-5 5',l:'M7 0H-7M-2-5l-5 5 5 5',u:'M0 7V-7M-5-2l5-5 5 5',d:'M0 7V-7M-5 2l5 5 5-5'},A=(k,x,y)=>`<path transform="translate(${x} ${y})" d="${ar[k]}"/>`;
 const cross=k=>{const b=[['l',10,36],['d',34,36],['r',58,36],['u',34,12]];return b.map(([n,x,y])=>`<g class="${n===k?'kp hot':'dim'}"><rect x="${x-10}" y="${y-10}" width="21" height="21" rx="5" fill="#0b0d0dcc"/>${A(n,x+.5,y+.5)}</g>`).join('');};
 const stick=k=>{const v={l:[-1,0],r:[1,0],u:[0,-1],d:[0,1]}[k];return `<circle cx="34" cy="26" r="21" fill="#0b0d0dcc"/><circle class="stk" style="--x:${v[0]*13}px;--y:${v[1]*13}px" cx="34" cy="26" r="9" fill="#efe6cf"/>`;};
 const fing='<path d="M0 0v-15a3.600 3.600 0 017.200 0v10l8 2.500c3 1 4 3 3.400 6l-2 9H4L-4 3c-1.600-2.600 1-4.700 3-3z" fill="#efe6cf" stroke="#0b0d0d" stroke-width="1.6"/>';
 return{t:()=>document.body.classList.contains('t'),
  walk:k=>GI.t()?stick(k):cross(k),
  act:()=>GI.t()?`<circle cx="30" cy="22" r="15" fill="#0b0d0dcc"/><g class="one" ><g transform="translate(27 30)">${fing}</g></g>`:cap(4,14,60,22,'<path d="M22 24v5h24v-5"/>','one'),
  hold:()=>GI.t()?`<circle cx="30" cy="22" r="17" fill="#0b0d0dcc" stroke="#efe6cf55"/><circle class="rg" cx="30" cy="22" r="17" pathLength="100" transform="rotate(-90 30 22)" stroke-width="5"/><g transform="translate(27 30)">${fing}</g>`:`<rect x="4" y="16" width="60" height="22" rx="7" fill="#0b0d0dcc"/><rect class="br" x="7" y="19" width="54" height="16" rx="5" fill="#efe6cf" stroke="none"/><path d="M22 25v4h24v-4" stroke="#8a8372"/>`,
  tap:()=>GI.t()?`<circle cx="30" cy="20" r="11" fill="#0b0d0dcc"/><circle class="rip" cx="30" cy="20" r="11"/><g class="fst"><g transform="translate(27 30)">${fing}</g></g>`:`${cap(4,18,60,22,'<path d="M22 28v5h24v-5"/>','fst')}<path class="spk" d="M12 10l-5-6M34 8V1M56 10l5-6"/>`,
  crouch:()=>GI.t()?'<circle class="kp hot" cx="34" cy="26" r="19" fill="#0b0d0dcc"/><path class="kp" d="M24 19l10 7 10-7M24 28l10 7 10-7"/>':cap(8,10,52,32,'<path d="M34 16l-10 10h5v9h10v-9h5z"/>'),
  still:()=>(GI.t()?'<circle class="dim" cx="34" cy="26" r="21" fill="#0b0d0dcc"/><circle class="dim" cx="34" cy="26" r="9" fill="#efe6cf"/>':cross(''))+'<path d="M12 46L56 4" stroke="#0b0d0d" stroke-width="9"/><path d="M12 46L56 4" stroke="#ff7a3c" stroke-width="4.5"/>'};})();
const GW={act:'<path d="M20 32V14a4 4 0 018 0v14m0-3V11a4 4 0 018 0v17m0-1V15a4 4 0 018 0v20c0 10-6 17-15 17-8 0-11-4-14-10l-6-10c-2-4 3-7 6-4z"/>',hold:'<circle cx="32" cy="26" r="16"/><path d="M19 27c8-6 18-6 26 0v7c-8 5-18 5-26 0zM25 20h.1M39 20h.1"/>',tap:'<path d="M14 54h36M18 46h28M22 38h20M32 30V8M23 17l9-9 9 9"/>',crouch:'<circle cx="38" cy="22" r="6"/><path d="M34 28c-9 1-13 7-14 13l12 1-3 11M34 30l9 8M8 12h48" /><path d="M20 53h12"/>',still:'<path d="M12 30c6-10 14-15 20-15M52 30c-6-10-14-15-20-15"/><circle cx="32" cy="32" r="7"/>',key:'<circle cx="20" cy="32" r="10"/><path d="M30 32h26M48 32v9M56 32v7"/>',lock:'<rect x="16" y="28" width="32" height="24" rx="4"/><path d="M23 28v-8a9 9 0 0118 0v8"/>'};
let icK='';function icon(k,w,o){o=o||{};const e=$('#ic');if(!k){GD.show=null;if(icK){icK='';e.className='';for(const q of ['st','ac','cr']){const b=$('#'+q);b&&b.classList.remove('hint');}}return;}const dir=o.dir||'r',id=k+dir+(o.w||'')+GI.t();GD.show={ic:k,dir};
 if(id!==icK){icK=id;const a=k==='walk'?(o.w?GW[o.w]:''):GW[o.w||k];e.innerHTML=(a?'<svg class="wh" viewBox="0 0 64 64">'+a+'</svg>':'')+'<svg class="hw" viewBox="0 0 68 52">'+(GI[k==='slide'?'crouch':k==='side'?'walk':k](dir))+'</svg>';e.className='go '+k;for(const [q,m] of [['st',['walk','side']],['ac',['act','hold']],['cr',['crouch','slide']]]){const b=$('#'+q);b&&b.classList.toggle('hint',m.includes(k));}}
 if(k==='hold'){const q=clamp(o.q||0,0,1);e.classList.toggle('live',q>.01);e.style.setProperty('--q',q);}
 const v=w.clone().project(cam);const x=clamp((v.x*.5+.5)*innerWidth,90,innerWidth-90),y=clamp((-v.y*.5+.5)*innerHeight,70,innerHeight-96);e.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px) translate(-50%,-100%)';}
const dirOf=(dx,dz)=>Math.abs(dx)>Math.abs(dz)*.9?(dx>0?'r':'l'):(dz>0?'d':'u');
/* 매 프레임: who={x,z,head} */
/* 조작 그림은 그 조작을 처음 배울 때 한 번. 그 뒤로는 15초 막혔을 때만. 카메라는 30초 또는 같은 곳 두 번 실패 */
const HEAT={fc:{},cp:''};
function heatFail(){const c=E.cp,n=HEAT.fc[c]=(HEAT.fc[c]||0)+1;if(n>=2){E.ease=Math.min(2.2,Math.max(E.ease,0)+.55);GD.know={};GD.two=1;}}
function heatTick(){if(E.cp===HEAT.cp)return;if(HEAT.cp){if(!HEAT.fc[HEAT.cp])E.ease=Math.max(-1.6,E.ease-.4);else if(E.ease>0)E.ease*=.5;}HEAT.cp=E.cp;}
function heatReset(){HEAT.fc={};HEAT.cp='';GD.know={};GD.two=0;}
function guideStep(dt,g,who){icon(null);GD.know=GD.know||{};const learn=()=>{if(GD.kk&&GD.up>.25)GD.know[GD.kk]=1;GD.kk='';GD.up=0;};
 if(!g){learn();GD.id='';GD.li=damp(GD.li,0,2.5,dt);GD.lk=null;GD.pt=0;GD.pk=damp(GD.pk,0,4,dt);return;}
 const key=g.ic+(g.ic==='walk'&&g.w?g.w:'');if(g.id!==GD.id){learn();GD.id=g.id;GD.best=1e9;GD.pt=0;GD.sd=0;if(!g.calm)GD.idle=0;}
 const d=g.d===undefined?Math.hypot(g.p.x-who.x,g.p.z-who.z):g.d;if(d<GD.best-.12){GD.best=d;if(!GD.sd||d<GD.sd-1.1||d<.2){GD.idle=0;GD.sd=0;}}else GD.idle+=dt;
 if(GD.force){GD.idle=Math.max(GD.idle,15.1);GD.force=0;if(!GD.sd)GD.sd=d;}GD.lk=g.p;GD.pp.copy(g.p);
 if(!g.calm&&!g.dark&&(GD.idle>30||GD.two&&GD.idle>1.2)&&GD.pt<=0){GD.pt=2.4;GD.two=0;if(GD.idle>30)GD.idle=16;}GD.pt=Math.max(0,GD.pt-dt);GD.pk=damp(GD.pk,GD.pt>.5?1:0,4,dt);
 GD.li=damp(GD.li,g.dark?0:(E.seen.oil1?0:(g.l||1)*.42)+(GD.idle>15?.35:0),2,dt);
 const first=!GD.know[key]&&(g.need||g.near),stuck=GD.idle>15&&!g.calm;
 if(first||stuck){if(first){GD.kk=key;GD.up=(GD.up||0)+dt;if(g.ic!=='hold'&&GD.up>6)GD.know[key]=1;}else if(!GD.sd)GD.sd=d;const loc=g.need||g.near;icon(loc?g.ic:'walk',loc&&g.at||new THREE.Vector3(who.x,who.h||1.35,who.z),{dir:g.dir||dirOf(g.p.x-who.x,g.p.z-who.z),w:loc?g.w:'',q:g.q});}}
/* 목표에 떨어지는 빛줄기 */
let SHF;function guideFX(){const g=new THREE.PlaneGeometry(1,1);g.translate(0,.5,0);SHF=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{c:{value:new THREE.Vector3()},uT:U.uT},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform vec3 c;uniform float uT;void main(){float w=mix(.95,.28,u.y),x=abs(u.x-.5)*2./w;float a=smoothstep(1.,.1,x)*(.25+.75*pow(1.-u.y,1.4))*smoothstep(0.,.05,u.y)*smoothstep(1.,.8,u.y);a*=.86+.14*sin(u.y*17.-uT*.8+sin(u.x*9.+uT*.3)*2.);gl_FragColor=vec4(c*a,1.);}'}));SHF.frustumCulled=false;SC.add(SHF);}
function guideLight(on,col,top){const k=GD.li*(on?1:0)*(.88+.12*Math.sin(G.t*2.1)),c=col||[.95,.92,.62];if(U.uGd){U.uGd.value.set(GD.pp.x,GD.pp.y,GD.pp.z,.62);U.uGc.value.set(c[0]*k*.55,c[1]*k*.55,c[2]*k*.55);}if(SHF){SHF.visible=k>.02;const y=Math.max(0,GD.pp.y-.45);SHF.position.set(GD.pp.x,y,GD.pp.z+.03);SHF.scale.set(1.05,Math.max(.4,(top||3.7)-y),1);SHF.rotation.y=Math.atan2(cam.position.x-GD.pp.x,cam.position.z-GD.pp.z);SHF.material.uniforms.c.value.set(c[0]*k*.105,c[1]*k*.105,c[2]*k*.10);}}
/* ---------- 일시정지 ---------- */
function pauseSet(v){window.PZ=v?1:0;$('#pm').classList.toggle('on',!!v);$('#pc').innerHTML=pauseHelp();try{if(AC)v?AC.suspend():AC.resume();}catch(e){}}
function pauseHelp(){const r=(a,t)=>'<li><svg class="hw '+a[0]+'" viewBox="0 0 68 52">'+GI[a[0]](a[1])+'</svg><span>'+t+'</span></li>';return '<ul>'+r(['walk','r'],'움직이기 · 상자는 걸어가 밀기')+r(['crouch'],'웅크리기 · 달릴 때는 미끄러지기')+r(['act'],'손으로 하기')+r(['hold'],'누르고 있기 = 숨 참기')+r(['tap'],'빠르게 두드리기')+'</ul>';}
function pauseUI(redo,first){const z=$('#pz');for(const b of document.querySelectorAll('#pz,#hp,#pm'))for(const ev of ['pointerdown','pointerup'])b.addEventListener(ev,e=>e.stopPropagation());
 z.onclick=()=>pauseSet(!window.PZ);$('#hp').onclick=()=>{GD.force=1;};$('#p1').onclick=()=>pauseSet(0);$('#p2').onclick=()=>{pauseSet(0);redo();};$('#p3').onclick=()=>{pauseSet(0);GD.seen={};heatReset();first();};
 const g=k=>{try{return JSON.parse(localStorage.getItem(k));}catch(e){return null;}},w=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}},dr=()=>{$('#p4').classList.toggle('sel',!!CALM);$('#p4 span').textContent=CALM?'흔들림 줄임':'화면 흔들림';$('#p5').classList.toggle('sel',!!MUTE);$('#p5 span').textContent=MUTE?'소리 끔':'소리 켬';};CALM=g('oilthief.calm')?1:0;if(!CAP&&g('oilthief.snd0'))MUTE=1;dr();
 $('#p4').onclick=()=>{CALM=CALM?0:1;w('oilthief.calm',!!CALM);dr();};$('#p5').onclick=()=>{MUTE=MUTE?0:1;if(MG)MG.gain.value=MUTE?0:.8;w('oilthief.snd0',!!MUTE);post({type:'sound',on:!MUTE});dr();};$('#pz').addEventListener('click',dr);
 addEventListener('keydown',e=>{if(e.repeat)return;if(e.code==='Escape'||e.code==='KeyP')pauseSet(!window.PZ);if(e.code==='KeyH'||e.code==='Tab'){e.preventDefault();GD.force=1;}});addEventListener('blur',()=>{if(!CAP&&window.READY&&E.ph!=='wait'&&!EMB)pauseSet(1);});}

/* ================= EP.02 편의점 — 본편 =================
   ① 들어온다 ② 올리브유를 찾는다 ③ 안쪽 문에 주황 불 ④ 선반 너머의 얼굴, 숨 참기
   ⑤ 셔터가 잠겼다 → 콧노래가 끊기면 멈추며 열쇠를 훔친다 → 이번엔 앞 통로부터 돈다 ⑥ 들켜서 달린다 ⑦ 셔터 밑으로 */
const E={ph:'load',t:0,oil:0,caught:0,ease:0,time:0,cam:'side',msg:0,cp:'enter',seen:{},done:0,end:0};
const I2={x:0,y:0,c:0,a:0,ap:0,tap:0};const LS={A:.52,B:0,C:0,b:0,c:0};
const PR={},DY={crate:{x:5.45,z:.98,v:0,tilt:0},can:{x:9.35,y:1.5,z:.5,vy:0,vx:0,r:0,on:0},radio:{on:0,t:0,x:3.35},sh:{y:1.95,v:0,to:1.95}};
const EMB=(()=>{try{return parent!==window;}catch(e){return true;}})();function post(m){try{if(EMB)parent.postMessage(Object.assign({src:'ep2'},m),'*');}catch(e){}}
let MUTE=0;addEventListener('message',e=>{const d=e.data||{};if(d.cmd==='mute'){MUTE=!d.on;if(MG)MG.gain.value=MUTE?0:.8;}if(d.cmd==='start'){E.go=1;try{go();}catch(_){}}});
const vib=p=>{try{navigator.vibrate&&navigator.vibrate(p);}catch(e){}};
/* ---------- 소리 (모두 합성) ---------- */
Object.assign(SF,{
 bell(g,x){const t=now(),p=((x||1)-CX)/6;for(let i=0;i<7;i++){const f=[2093,2637,3136,2349,2794,3322,2489][i]*(1+Math.random()*.01),q=t+i*.055+Math.random()*.03;tone(q,f,f*.998,.75,.035*g,p);tone(q,f*2.76,f*2.75,.22,.012*g,p);}},
 scrape(x,k){nz(now(),.16,420+Math.random()*160,1.1,.55*k,(x-CX)/5);nz(now(),.10,1900,2.5,.10*k,(x-CX)/5);},
 thunk(x){const t=now(),p=(x-CX)/6;tone(t,118,44,.24,.55,p);nz(t,.05,900,1.2,.8,p);nz(t+.02,.5,3800,6,.05,p);},
 can(x,k){const t=now(),p=(x-CX)/5;for(let i=0;i<4;i++){const q=t+[0,.17,.29,.36][i],a=k*[1,.55,.32,.2][i];tone(q,1240+i*90,1180,.16,.13*a,p,'triangle');tone(q,2870,2790,.09,.06*a,p);nz(q,.045,3200,2,.9*a,p);}},
 gasp(x){const t=now(),p=(x-CX)/5;nz(t,.22,1500,1.4,.55,p);nz(t+.05,.18,2600,2,.25,p);},
 lock(){const t=now();for(let i=0;i<3;i++){nz(t+i*.09,.03,2100-i*260,5,.9,-.3);tone(t+i*.09,310-i*40,220,.05,.10,-.3,'square');}},jingle(x){const t=now(),p=(x-CX)/6;for(let i=0;i<6;i++){const f=3100+i*370,q=t+i*.045;tone(q,f,f*.995,.30,.030,p);nz(q,.02,5200,5,.25,p);}},
 heart(k){const t=now();tone(t,58,40,.13,.55*k,0);tone(t+.17,52,36,.15,.40*k,0);},
 shut(k){const t=now();for(let i=0;i<5;i++)nz(t+i*.022,.035,1300+Math.random()*1500,3,.55*k,-.2);tone(t,150,95,.09,.18*k,-.2,'square');},
 slam(){const t=now();tone(t,92,30,.8,.95,0);nz(t,.5,500,.7,2.4,0);for(let i=0;i<9;i++)nz(t+.03+i*.035,.05,1700+i*130,3,.7/(1+i*.4),0);},
 switch_(x){const t=now(),p=(x-CX)/6;nz(t,.02,2600,4,1.1,p);tone(t,120,118,.9,.035,p,'sawtooth');},
 crash(){const t=now();tone(t,80,34,.5,.8,0);nz(t,.6,700,.6,2.2,0);for(let i=0;i<10;i++){const q=t+Math.random()*.6;tone(q,900+Math.random()*1600,800,.12,.05,Math.random()*2-1,'triangle');nz(q,.04,2600,2,.6,Math.random()*2-1);}},
 slide(){nz(now(),.42,620,.8,.9,0);},foot(z){const t=now();nz(t,.05,z<0?620:760,1,.42,0);tone(t,120,70,.05,.12,0);},wood(x){const t=now();tone(t,190,120,.10,.30,(x-CX)/5,'triangle');nz(t,.06,600,1,.5,(x-CX)/5);},
 crackle(x,k){for(let i=0;i<6;i++)nz(now()+Math.random()*.25,.03+Math.random()*.05,1500+Math.random()*2500,1.5,.22*k,(x-CX)/5);},
 /* 라디오: 직접 만든 느린 왈츠 (기존 곡 아님), 좁은 스피커 음색 */
 radio(i,x){const S=[[392,0],[440,0],[523,0],[494,0],[440,0],[392,0],[330,0],[349,0],[392,0],[330,0],[294,0],[262,0]],B=[131,196,196,110,165,165,147,220,220,98,147,147],t=now(),p=clamp((x-CX)/5,-1,1);if(i%3===0||i%12===4||i%12===10){const f=S[(i/1|0)%12][0]*2;tone(t,f*.996,f,.62,.030,p,'triangle');tone(t,f*2,f*1.998,.30,.007,p);}tone(t,B[i%12]*2,B[i%12]*2,.24,.016,p,'triangle');nz(t,.20,2600,.8,.028,p);}
});
let DR=null;function drone(k,f){if(!AC)return;if(!DR){const mk=(ty,fr)=>{const o=AC.createOscillator(),g=AC.createGain();o.type=ty;o.frequency.value=fr;g.gain.value=0;const l=AC.createBiquadFilter();l.type='lowpass';l.frequency.value=420;o.connect(l);l.connect(g);g.connect(MG);o.start(CAP?0:undefined);return{o,g,l};};DR=[mk('sawtooth',46),mk('sawtooth',48.6),mk('square',23)];}const t=Math.max(now(),AC.currentTime);DR.forEach((d,i)=>{d.g.gain.setTargetAtTime([.10,.09,.12][i]*k,t,.25);d.o.frequency.setTargetAtTime([46,48.6,23][i]*(f||1),t,.4);d.l.frequency.setTargetAtTime(220+520*k,t,.3);});}
/* ---------- 소품·조명 ---------- */
let KG,LH,LCw,LFr,LSp,MONI,RTM,RTF,FACEQ,GLOW,SNOW,OUT,COPY=[],CAMM=new THREE.PerspectiveCamera(66,1.25,.1,20),CAMF=new THREE.PerspectiveCamera(24,.8,.05,12);
const HOLE=new V((CAV[0]+CAV[1])/2,.42,.30);
/* 지금 할 일 하나 */
function goal(){const c=DY.crate,z=K.z,at=K.x>CAV[0]-.18&&K.x<CAV[1]+.18,hd=(y)=>new V(K.x,y||1.40,K.z);
 switch(E.ph){
 case'find':if(E.tun&&!E.seen.duck){const nr=K.x>TUN-1.15;if(Math.abs(K.x-DY.radio.x)<.5&&!E.seen.radio&&K.sp<.2&&E.t>3)return{id:'radio',p:new V(DY.radio.x,1.12,.12),ic:'act',near:1,d:1,calm:1};return{id:'duck',p:new V(TUN,.45,.75),ic:K.cr>.6||K.x>TUN+.3?'walk':'crouch',dir:'r',w:K.cr>.6?'':'crouch',near:nr,at:nr?hd():0,d:TUN+.85-K.x,l:.8};}
  if(c.x<=9.12)return{id:'push',p:new V(c.x,.55,c.z),ic:'walk',dir:'r',near:Math.abs(K.x-c.x)<.9,at:new V(c.x,.95,c.z),d:9.3-c.x+Math.max(0,c.x-.45-K.x),l:.7};
  return{id:'climb',p:new V(9.72,1.50,.12),ic:'walk',dir:'u',w:'act',near:Math.abs(K.x-c.x)<.75,at:new V(c.x-.35,1.30,c.z),l:1.3};
 case'quiet':return{id:'hold',p:new V(10.9,1.4,-3),ic:'hold',need:E.t>.5,at:hd(1.30),q:E.qh/1.7,d:0,dark:1};
 case'light':case'hunt':
  if(A.dive>.50&&A.st==='look')return{id:'breath',p:HOLE,ic:'hold',need:1,at:new V(K.x-.35,1.12,.4),q:(E.hold||0)/2.8,d:0,dark:1};
  if(A.st==='stop'||A.st==='rise'||A.st==='look'||A.st==='back')return hid()?{id:'freeze',p:HOLE,ic:'still',need:A.st==='rise'&&!E.passB&&A.t<1.6,at:hd(1.05),d:0,dark:1,calm:1}:{id:'hide',p:HOLE,ic:'walk',dir:at?(z<-.1?'d':'u'):dirOf(HOLE.x-K.x,0),need:1,at:hd(),d:0};
  if(A.lap===0){if(hid())return null;if(E.ph==='light'&&E.t<1.7)return null;return{id:'hide',p:HOLE,ic:'walk',dir:at?(z<-.1?'d':'u'):dirOf(HOLE.x-K.x,0),need:1,at:hd()};}
  if(A.lap===1){if(z<-.55)return null;return{id:'back',p:new V(HOLE.x,.42,-.6),ic:'walk',dir:at?'u':dirOf(HOLE.x-K.x,0),need:A.x<K.x+.2&&A.z>-1.2||A.x<3.5,at:hd(),l:1.2};}
  if(A.lap===2)return z<-.55?null:{id:'back',p:new V(HOLE.x,.42,-.6),ic:'walk',dir:at?'u':dirOf(HOLE.x-K.x,0),need:1,at:hd(),l:1.2};
  if(A.lap>=3&&z<.35)return{id:'swap',p:new V(HOLE.x,.42,.7),ic:'walk',dir:at?'d':dirOf(HOLE.x-K.x,0),need:1,at:hd(),l:1.2};return null;
 case'shut':if(E.t<1.8)return null;if(z<.35)return{id:'swap',p:new V(HOLE.x,.42,.7),ic:'walk',dir:at?'d':dirOf(HOLE.x-K.x,0),need:1,at:hd()};return{id:'door',p:new V(.75,1.0,.35),ic:'act',near:K.x<1.7,at:new V(1.0,1.45,.35),l:1.1};
 case'key':if(E.t<1.6)return{id:'lock',p:new V(9.75,1.16,-3.05),ic:'walk',dir:'r',w:'key',need:1,at:new V(1.3,1.45,.35),d:0,dark:1};if(A.lis&&K.x>5.2)return{id:'key',p:new V(9.75,1.16,-3.05),ic:'still',need:1,at:hd(),d:GD.best,calm:1};
  if(z>-.55&&K.x<8.9)return{id:'key',p:GD.pt>0?new V(9.75,1.16,-3.05):new V(HOLE.x,.42,.3),ic:'walk',dir:at?'u':dirOf(HOLE.x-K.x,0),near:at,at:hd(),d:20+Math.hypot(HOLE.x-K.x,z+.6)};
  return{id:'key',p:new V(9.75,1.16,-3.05),ic:K.x>9.33&&K.x<10.17&&z<-2.3?'act':'walk',dir:K.x<9.4?'r':K.x>10.1?'l':'u',near:Math.abs(K.x-9.75)<.6||K.x>8.9,at:hd(1.45),d:Math.hypot(9.75-K.x,-2.6-z),l:1.2};
 case'hunt2':if(A.st==='sit')return null;if(A.lap<=2){if(z<-.55&&Math.abs(K.x-HOLE.x)<1.5)return null;return{id:'back',p:new V(HOLE.x,.42,-1.0),ic:'walk',dir:z>-.5?'u':dirOf(HOLE.x-K.x,(K.z<-2?1:0)),need:E.t>1.2,at:hd(),l:1.2};}
  if(z<.35)return{id:'swap',p:new V(HOLE.x,.42,.7),ic:'walk',dir:at?'d':dirOf(HOLE.x-K.x,0),need:1,at:hd(),l:1.2};return null;
 case'leave':if(E.rb)return null;if(z<.35)return{id:'swap',p:new V(HOLE.x,.42,.7),ic:'walk',dir:at?'d':dirOf(HOLE.x-K.x,0),need:1,at:hd()};return{id:'exit',p:new V(.75,1.0,.35),ic:'walk',dir:'l',near:0};}
 return null;}
async function props(){guideFX();pauseUI(()=>{const c=E.cp;checkpoint(c);},()=>{E.seen={};E.passB=0;E.ease=0;E.time=0;E.caught=0;checkpoint('enter');});const J=await fetch('props.json').then(r=>r.json()),M=stMat(0);const add=(k,x,y,z,ry)=>{const o=new THREE.Mesh(PR['g_'+k]||(PR['g_'+k]=gGeo(J[k])),M);o.position.set(x,y,z);o.rotation.y=ry||0;SC.add(o);return PR[k]=o;};
 LH=new THREE.HemisphereLight(0xffffff,0xffffff,1);LH.color.setRGB(.42,.55,.58);LH.groundColor.setRGB(.12,.13,.12);SC.add(LH);LCw=new THREE.PointLight(0xffffff,0,9,1.6);LCw.color.setRGB(1,.50,.18);LCw.position.set(10.7,2.5,-2.4);SC.add(LCw);LFr=new THREE.PointLight(0xffffff,0,6,1.4);LFr.color.setRGB(.55,.85,.95);SC.add(LFr);LSp=new THREE.PointLight(0xffffff,0,7,1.6);SC.add(LSp);
 add('crate',DY.crate.x,0,DY.crate.z,.03);add('bottle',9.72,1.445,.10);PR.bottle.material=M.clone();PR.bottle.material.onBeforeCompile=M.onBeforeCompile;PR.bottle.material.customProgramCacheKey=()=>'st0';PR.bottle.material.emissive.setRGB(.026,.032,.004);add('radio',DY.radio.x,.985+.005,.07,.12);add('monitor',5.5,.815,2.0,-.12);add('shutter',.46,1.95,.35,PI/2);add('frame',.46,0,.35,PI/2);add('bell',.62,2.24,.95);add('rack',0,-9,0);add('stall',TUN,0,.86,.02);add('can',9.35,1.44,.10);PR.can.visible=true;
 /* 올리브유 이름표 */{const c=document.createElement('canvas');c.width=256;c.height=256;const x=c.getContext('2d');x.fillStyle='#d9cfae';x.fillRect(0,0,256,256);x.fillStyle='#4b5a1c';x.font='900 74px "Noto Sans CJK KR","Noto Sans KR",sans-serif';x.textAlign='center';x.fillText('올리브유',128,112);x.fillStyle='#7a2a1c';x.font='700 40px "Noto Sans CJK KR","Noto Sans KR",sans-serif';x.fillText('마지막 한 병',128,190);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;const g=new THREE.CylinderGeometry(.0352,.0352,.085,20,1,true,-1.0,2.0),m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:t,roughness:.8}));m.position.y=.115;PR.bottle.add(m);}
 GLOW=new THREE.Sprite(new THREE.SpriteMaterial({map:(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.3,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);})(),blending:THREE.AdditiveBlending,transparent:true,depthWrite:false}));GLOW.material.color.setRGB(.55,.50,.14);GLOW.scale.set(.5,.62,1);SC.add(GLOW);
 {const g=new THREE.Group(),m=new THREE.MeshStandardMaterial({roughness:.32,metalness:.9});m.color.setRGB(.55,.42,.18);const t=new THREE.Mesh(new THREE.TorusGeometry(.030,.0065,10,22),m);g.add(t);const b=new THREE.Mesh(new THREE.CylinderGeometry(.006,.006,.095,10),m);b.position.y=-.077;g.add(b);for(const y of [-.105,-.118]){const q=new THREE.Mesh(new THREE.BoxGeometry(.022,.007,.005),m);q.position.set(.013,y,0);g.add(q);}const tm=new THREE.MeshStandardMaterial({roughness:.7});tm.color.setRGB(.34,.035,.02);const tag=new THREE.Mesh(new THREE.BoxGeometry(.045,.075,.006),tm);tag.position.set(-.035,-.055,.008);tag.rotation.z=-.35;g.add(tag);const nm=new THREE.MeshStandardMaterial({roughness:.5});nm.color.setRGB(.05,.05,.05);const hk=new THREE.Mesh(new THREE.CylinderGeometry(.005,.005,.05,8),nm);hk.rotation.x=PI/2;hk.position.set(0,.028,-.01);g.add(hk);g.position.set(9.75,1.16,-3.13);g.scale.setScalar(1.5);SC.add(g);PR.key=g;KG=GLOW.clone();KG.material=GLOW.material.clone();KG.material.color.setRGB(.80,.42,.10);KG.scale.set(.6,.6,1);SC.add(KG);}
 /* CCTV 모니터: 실시간 저해상도 */RTM=new THREE.WebGLRenderTarget(200,160,{type:THREE.HalfFloatType});CAMM.position.set(9.3,3.15,-2.75);CAMM.lookAt(5.4,.6,-.1);
 MONI=new THREE.Mesh(new THREE.PlaneGeometry(.37,.285),new THREE.ShaderMaterial({uniforms:{t:{value:RTM.texture},uT:U.uT,k:{value:1}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform sampler2D t;uniform float uT,k;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}void main(){vec2 c=u*2.-1.;c*=1.+.10*dot(c,c);vec2 q=c*.5+.5;float ln=fract(uT*.13);q.x+=.012*smoothstep(.03,.0,abs(q.y-ln));if(q.x<0.||q.x>1.||q.y<0.||q.y>1.){gl_FragColor=vec4(.002,.003,.003,1.);return;}vec3 a=min(texture2D(t,q).rgb,vec3(3.));float l=dot(a,vec3(.3,.55,.15));l=pow(clamp(l*3.2,0.,1.4),.62);l+=(h(floor(u*vec2(200.,160.))+floor(uT*12.))-.5)*.16;l*=.80+.20*sin(q.y*160.*3.14159);l*=1.-.45*dot(c,c);gl_FragColor=vec4(vec3(.42,.95,.72)*max(l,0.)*1.05*k+vec3(.004,.010,.008),1.);}'}));MONI.position.set(0,.245,.198);PR.monitor.add(MONI);
 /* 유리에 비친 얼굴 */RTF=new THREE.WebGLRenderTarget(384,480,{type:THREE.HalfFloatType});FACEQ=new THREE.Mesh(new THREE.PlaneGeometry(1,1.25),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{t:{value:RTF.texture},k:{value:0},uT:U.uT},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform sampler2D t;uniform float k,uT;void main(){vec2 q=u+vec2(sin(u.y*24.+uT)*.0025,0.);vec3 a=texture2D(t,q).rgb*.7+texture2D(t,q+vec2(.012,.004)).rgb*.3;float e=smoothstep(0.,.10,min(min(u.x,1.-u.x),min(u.y,1.-u.y)));gl_FragColor=vec4(min(a,vec3(2.))*k*e*vec3(.72,.92,1.),1.);}'}));FACEQ.rotation.y=PI/2;FACEQ.position.set(.12,1.2,-1.35);FACEQ.visible=false;SC.add(FACEQ);
 AUNT.m.layers.enable(3);AUNT.root.traverse(o=>{if(o.isSkinnedMesh)o.layers.enable(3);});CAMF.layers.set(3);
 /* 바깥: 눈 */OUT=new THREE.Group();{const g=new THREE.PlaneGeometry(14,20,40,40);g.rotateX(-PI/2);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,.05*Math.sin(p.getX(i)*1.3)*Math.cos(p.getZ(i)*.9)+.02*Math.sin(p.getX(i)*5.1+p.getZ(i)*3.7)-.03);g.computeVertexNormals();const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.95}));m.material.color.setRGB(.60,.66,.76);m.position.set(-7.02,0,0);OUT.add(m);}
 {const n=MOB?500:1300,P=new Float32Array(n*3);for(let i=0;i<n;i++){P[i*3]=-9+Math.random()*9;P[i*3+1]=Math.random()*5;P[i*3+2]=-6+Math.random()*12;}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));SNOW=new THREE.Points(g,new THREE.PointsMaterial({size:.040,map:GLOW.material.map,transparent:true,opacity:.95,depthWrite:false}));SNOW.material.color.setRGB(.55,.62,.75);SNOW.frustumCulled=false;OUT.add(SNOW);}SC.add(OUT);OUT.visible=false;/* 바깥 벽·처마 */{const m=new THREE.MeshStandardMaterial({roughness:.9});m.color.setRGB(.085,.095,.105);const b=(w,h,z,y)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(.24,h,w),m);o.position.set(-.16,y,z);OUT.add(o);};b(9,1.2,0,3.35);b(.5,3,-3.4,1.4);b(.5,3,3.6,1.4);b(1.7,.55,-2.0,.25);b(1.9,.55,2.45,.25);}
 /* 추격 통로: 같은 매장을 이어 붙인다 */{const N=MOB?4:5,mk=(o,shell)=>{for(let i=0;i<N;i++){const u=o.material.uniforms,m=roomMat({tex:u.tA.value,lA:u.lA.value,lB:u.lB.value,lC:u.lC.value,shell});m.uniforms.uClip.value.set(2.72,8.62);if(shell){m.polygonOffset=true;m.polygonOffsetFactor=2;m.polygonOffsetUnits=8;}let q;if(shell){q=new THREE.Mesh(o.geometry,m);q.frustumCulled=false;}else q=slabs(o.geometry,m,2.72,8.62);q.visible=false;SC.add(q);COPY.push({q,i,u:m.uniforms});}};mk(ROOM,0);mk(SHELL,1);SHELL.material.polygonOffset=true;SHELL.material.polygonOffsetFactor=1;SHELL.material.polygonOffsetUnits=4;}
}
const boot0=boot;boot=async function(){await boot0();E.ready=0;window.READY=0;$('#b').classList.remove('off');await props();checkpoint('enter');E.ph='wait';step(.001);render();window.READY=1;window.__e={E,DY,PR,I2,K,A,LS,G,CH2,goPhase,U,cam,step,render,mF,AUNT,KID};{const l=$('#ld');if(l)l.classList.add('off');}post({type:'ready'});if(!EMB||CAP){E.go=1;}};
/* ---------- 진행 ---------- */
function checkpoint(c){E.cp=c;Object.assign(K,{y:0,cr:0,sp:0,hb:0,mk:0,look:0,up:0,fear:0,dp:0,vx:0,vz:0});Object.assign(A,{st:'off',t:0,peek:0,snap:0,s1:0,done:0,gr:0,dive:0,fs:0,sp:0,hd:null,qh:null,x:10.95,z:-4.3,yaw:0,sus:0,lap:0,hd2:0,nx:undefined});E.lung=0;G.ph='play';E.cam='side';COPY.forEach(o=>o.q.visible=false);ROOM.visible=SHELL.visible=true;OUT.visible=false;FACEQ.visible=false;U.uDk.value=99;U.uDay.value=.16;U.uPw.value=2.5;U.uFr.value=[1,1,1,1,1];for(const k of ['crate','radio','monitor','shutter','frame','bell'])PR[k].visible=true;PR.rack.visible=false;E.hush=0;E.hold=E.hbT=0;E.slip=0;E.rb=0;E.lock=0;E.w1=0;A.fr=0;A.bh=0;A.rev=0;A.lis=0;A.mv=0;K.push=0;K.reach=0;drone(0);document.body.classList.remove('m');
 if(c==='enter'){K.x=.75;K.z=.55;K.dir=1;K.yaw=PI/2;E.oil=0;E.rdx=0;E.lb=0;E.seen.oil1=0;LS.A=.52;LS.B=0;LS.C=0;DY.crate.x=6.40;DY.sh.y=DY.sh.to=1.95;E.tun=1;E.loud=0;E.qn=0;Object.assign(DY.can,{x:9.35,y:1.44,z:.10,on:0,vy:0,vx:0,r:0});DY.radio.on=0;goPhase('enter');}
 if(c==='oil'){K.x=8.7;K.z=1.0;K.dir=-1;K.yaw=-PI/2;E.oil=1;E.tun=0;LS.A=.46;LS.B=0;DY.crate.x=9.55;DY.sh.y=DY.sh.to=1.95;DY.can.on=2;Object.assign(DY.can,{y:.075,z:1.25,x:9.1});E.seen.oil1=1;goPhase('light');}
 if(c==='key'){K.x=1.75;K.z=1.0;K.dir=1;K.yaw=PI/2;E.oil=1;E.key=0;LS.A=.46;LS.B=0;LS.C=0;DY.crate.x=9.55;DY.sh.y=DY.sh.to=.20;DY.can.on=2;Object.assign(DY.can,{y:.075,z:1.25,x:9.1});DY.radio.on=0;goPhase('key');}
 if(c==='enter'||c==='oil')E.key=0;
 if(c==='chase'){E.oil=1;E.key=1;goPhase('run');}
 if(c==='door'){E.oil=1;E.key=1;DY.sh.y=DY.sh.to=.20;goPhase('door');}
 snapCam=1;}
let snapCam=1;function goPhase(p){E.ph=p;E.t=0;}
function fail(){if(G.ph==='caught')return;G.ph='caught';E.caught++;heatFail();if(E.ph==='door'&&(E.df=(E.df||0)+1)>1)E.slow=1;SF.sting();vib([40,60,160]);st('grab');A.dive=0;if(E.cam!=='side'||E.bk>.5){E.cam='grab';}}
/* 조작이 막힌 곳: 진열대(가운데 구멍은 웅크리면 통과), 상자, 냉장고 */
const TUN=4.45;function blockKid(x,z){const c=DY.crate,q=.17;if(E.tun&&Math.abs(x-TUN)<.62&&z>.4&&(K.cr<.6||z>1.02))return 3;if(x>2.55&&x<10.78&&Math.abs(z)<.40){if(x>CAV[0]&&x<CAV[1]&&K.cr>.55)return 0;return 1;}if(Math.abs(x-c.x)<.27+q&&Math.abs(z-c.z)<.22+.12&&(K.y||0)<.2)return 2;return 0;}
function moveKid(dt){const inT=E.tun&&Math.abs(K.x-TUN)<.66&&K.z>.4,inH=Math.abs(K.z)<.52&&K.x>CAV[0]-.12&&K.x<CAV[1]+.12,atH=K.x>CAV[0]-.45&&K.x<CAV[1]+.45&&Math.abs(K.z)<1.15&&I2.y*K.z<-.15;/* 구멍 앞에서 안쪽을 누르면 알아서 웅크린다 */const cr=I2.c||inT||inH||atH?1:0;if(inT)K.z=damp(K.z,.72,5,dt);K.cr=damp(K.cr,cr,8,dt);const lk=E.lock||E.ph==='enter'&&E.t<1.7;let ix=lk?(E.ph==='enter'?.8:0):I2.x,iz=lk?0:I2.y;/* 숨어야 할 때는 구멍 한가운데서 한 번 멈춘다. 손을 뗐다가 다시 누르면 나간다 */if(!(inH&&(E.ph==='light'||E.ph==='hunt'&&A.lap===0)))K.stk=0;else if(!K.stk&&Math.abs(K.z)<.14)K.stk=Math.abs(iz)>.2?1:2;if(K.stk===1){if(Math.abs(I2.y)<.2)K.stk=2;else{iz=0;K.z=damp(K.z,0,6,dt);}}
 const c=DY.crate,near=Math.abs(K.z-c.z)<.52&&Math.abs(Math.abs(K.x-c.x)-.45)<.12,ps=near&&(E.ph==='find')&&ix*Math.sign(c.x-K.x)>.2&&!cr;if(ps)K.z=damp(K.z,c.z,6,dt);
 let mx=cr?.70:ps?.78:1.55;if(E.oil)mx*=.94;const tx=ix*mx,tz=iz*mx*.85;K.vx=damp(K.vx||0,tx,Math.abs(tx)>.05?7:11,dt);K.vz=damp(K.vz||0,tz,Math.abs(tz)>.05?7:11,dt);
 if(ps){const d=Math.sign(ix),side=Math.sign(c.x-K.x);const nx=clamp(c.x+K.vx*dt,3.1,9.62);if(d===side||d===-side){const m=nx-c.x;c.x=nx;K.x+=m;c.v=m/dt;K.dir=side;if(Math.abs(m)>.0005){E.scr=(E.scr||0)-dt;if(E.scr<=0){SF.scrape(c.x,DY.radio.on?.35:.8);E.scr=.17;}}}K.push=1;}
 else{K.push=0;c.v=0;const ox=K.x,oz=K.z;let nx=clamp(K.x+K.vx*dt,.72,11.0),nz_=clamp(K.z+K.vz*dt,K.x>8.95?-2.74:-2.05,1.42);if(K.z<-2.05&&nx<8.95)nx=8.95;if(nx<2.3&&nz_<-1.9)nz_=-1.9;if(!blockKid(nx,K.z))K.x=nx;else K.vx*=.2;if(!blockKid(K.x,nz_))K.z=nz_;else{K.vz*=.2;/* 구멍 앞이면 자연스럽게 빨려 들어간다 */if(cr&&Math.abs(iz)>.3&&K.x>CAV[0]-.45&&K.x<CAV[1]+.45)K.x+=clamp((CAV[0]+CAV[1])/2-K.x,-1,1)*dt*1.6;}
  if(E.ph==='enter'&&E.t<1.7)K.x=ox+1.05*dt;const ddx=K.x-ox,ddz=K.z-oz,sp=Math.hypot(ddx,ddz)/Math.max(dt,1e-4);K.d+=Math.hypot(ddx,ddz);K.sp=damp(K.sp,sp,14,dt);if(sp>.12){const w=Math.atan2(ddx,ddz);K.yaw+=Math.atan2(Math.sin(w-K.yaw),Math.cos(w-K.yaw))*(1-Math.exp(-10*dt));if(Math.abs(ddx)>Math.abs(ddz)*.3)K.dir=Math.sign(ddx);}}
 if(ps){K.sp=damp(K.sp,Math.abs(c.v),10,dt);K.d+=Math.abs(c.v)*dt;const w=K.dir*PI/2;K.yaw+=Math.atan2(Math.sin(w-K.yaw),Math.cos(w-K.yaw))*(1-Math.exp(-10*dt));}
 E.noise=ps?.75:cr?(K.sp>.1?.12:0):K.sp>.9?.62:K.sp>.2?.3:0;if(DY.radio.on)E.noise*=.25;}
/* ---------- 이야기 단계 ---------- */
const rnd=(a,b)=>a+(b-a)*Math.random();
function story(dt){E.t+=dt;heatTick();const t=E.t,c=DY.crate;
 switch(E.ph){
 case'wait':if(E.go){goPhase('enter');SF.bell(1,.7);$('#b').classList.add('off');}break;
 case'enter':if(t>1.9)goPhase('find');break;
 case'find':{E.time+=dt;const dc=Math.abs(K.x-c.x);if(E.tun&&K.x>TUN+.8)E.seen.duck=1;if(E.tun&&K.x>8.75)E.tun=0;
  const rx=DY.radio.x,nr=Math.abs(K.x-rx)<.55&&K.z>.4&&K.z<1.2;if(nr&&!DY.radio.on&&!K.push&&I2.ap){DY.radio.on=1;DY.radio.t=0;DY.radio.i=0;DY.radio.n=0;E.seen.radio=1;SF.switch_(rx);}
  /* 상자 끄는 소리가 쌓이면 안쪽에서 누가 듣는다. 라디오가 켜져 있으면 묻힌다 */if(K.push&&!DY.radio.on)E.loud+=Math.abs(c.v)*dt;if(DY.radio.on&&!E.rdx&&c.x>7.7){E.rdx=1;DY.radio.on=0;SF.crackle(DY.radio.x,1.6);SF.switch_(DY.radio.x);E.loud=.35;E.lb=.9;E.qn=1;}if(E.lb>0){E.lb-=dt;LS.B=Math.sin(E.lb*61)*Math.sin(E.lb*23)>.2?.8:0;if(E.lb<=0)LS.B=0;}
  /* 연습이 끝날 무렵, 안쪽 방에서 콧노래 */if(c.x>8.1&&t>1){E.hmT=(E.hmT||0)-dt;if(E.hmT<=0){SF.hum(E.hmI=(E.hmI||0)+1,10.9,.55);E.hmT=E.hmI%4===3?1.15:.50;}LS.C=damp(LS.C,.22+.10*Math.sin(t*5),2,dt);}
  if(E.qn<2&&(E.loud>(E.rdx?.85:1.35))&&c.x<9.1){E.loud=0;E.qn++;goPhase('quiet');break;}
  if(c.x>9.12&&dc<.70&&Math.abs(K.z-c.z)<.6&&!K.push){if(I2.y<-.4||I2.ap){goPhase('climb');E.x0=K.x;E.z0=K.z;}}
  if(K.push&&c.x>8.6&&!E.seen.shk){E.seen.shk=1;SF.can(9.3,.25);}break;}
 /* 연습 숨 참기: 문틈에 불이 켜지고 그림자가 지나간다. 실패 없음 */
 case'quiet':{E.time+=dt;E.lock=1;if(t<=dt*1.5){E.qh=0;SF.bone(10.8,.7);A.hum=0;}K.fear=damp(K.fear,.75,3,dt);LS.C=t<.35?0:2.3*(.8+.2*Math.sin(t*9));A.st='pass';A.x=lerp(9.9,11.9,((t*.30)%1));A.z=-4.05;A.yaw=PI/2;A.sp=.5;A.d+=.5*dt;if(I2.a)E.qh+=dt;else E.qh=Math.max(0,E.qh-dt*1.5);if((t%.9)<dt)SF.step(10.8,.5);
  if(E.qh>1.7){SF.breath(K.x);E.seen.hold=1;E.lock=0;LS.C=0;A.st='off';E.loud=0;goPhase('find');}break;}
 case'climb':{E.lock=1;const k=ss(0,.55,t),h=ss(.35,1.0,t),g=ss(1.0,1.7,t);K.x=lerp(E.x0,c.x+.05,k);K.z=lerp(E.z0,.80,k);K.y=.435*k+Math.sin(k*PI)*.10;K.yaw=lerp(K.yaw,PI,1-Math.exp(-8*dt));K.sp=0;K.cr=damp(K.cr,0,8,dt);K.reach=h*(1-ss(2.1,2.6,t));if(t>.25&&!E.w1){E.w1=1;SF.wood(c.x);}
  if(t>1.75&&!E.oil){E.oil=1;DY.can.on=1;DY.can.vx=-.35;DY.can.vz=.9;SF.can(9.4,.2);}if(t>2.5){const d=ss(2.5,3.0,t);K.y=.435*(1-d)+Math.sin(d*PI)*.06;K.z=lerp(.80,1.22,d);K.x=lerp(c.x+.05,c.x-.62,d);K.yaw=lerp(K.yaw,-PI/2,1-Math.exp(-9*dt));}if(t>3.05){K.y=0;K.reach=0;K.dir=-1;E.lock=0;E.w1=0;E.cp='oil';E.tun=0;E.seen.oil1=1;goPhase('light');}break;}
 /* 안쪽 문에 주황 불. 소리와 그림자가 먼저 */
 case'light':{E.time+=dt;if(t<.02){A.st='off';E.lt=0;}if(t>.9&&!E.lt){E.lt=1;SF.switch_(10.8);}LS.C=t<.9?0:t<1.7?(Math.sin(t*61)*Math.sin(t*23)>.0?3.2:.3):3.2;if(t>1.6&&A.st==='off'){A.x=10.95;A.z=-4.4;A.yaw=0;A.hum=0;A.humT=.2;st('peer');}if(DY.radio.on&&t>2.2){DY.radio.on=0;SF.crackle(DY.radio.x,1);}
  if(A.st==='walk'&&A.z>-1.7&&t>4)goPhase('hunt');break;}
 case'hunt':{E.time+=dt;
  if(A.st==='gone')goPhase('shut');break;}
 /* 셔터가 내려와 잠겼다 */
 case'shut':{E.time+=dt;if(t>1.2&&DY.sh.to>1){DY.sh.to=.20;SF.shut(.9);}if(t>2&&K.x<1.7&&K.z>-.2){if(I2.ap){SF.shut(.7);SF.lock();G.sh=.012;vib(20);E.cp='key';goPhase('key');}}break;}
 /* 열쇠는 창고 문 옆. 콧노래가 끊기면 듣고 있다는 뜻 */
 case'key':{E.time+=dt;if(A.st==='off'||A.st==='gone'){A.li=0;A.nr=0;A.lt=3.4;A.lis=0;A.mv=0;A.hum=0;A.humT=.6;A.yaw=-PI;st('sit');}
  const nk=Math.abs(K.x-9.75)<.42&&K.z<-2.3;if(nk){E.seen.key=1;if(I2.ap){E.key=1;SF.jingle(9.75);vib(24);goPhase('hunt2');}}break;}
 case'hunt2':{E.time+=dt;if(t>.7&&A.st==='sit'){SF.bone(10.9,1);LS.C=3.2;A.rev=1;A.lap=0;A.done=1;A.sus=0;st('door');}if(A.lap>0)E.seen.h2=1;if(A.st==='gone')goPhase('leave');break;}
 case'leave':{E.time+=dt;if(t>1.2&&DY.sh.to>1){DY.sh.to=.20;SF.shut(.9);}
  /* 조용해서 더 나쁜 순간: 라디오가 저절로 켜진다 */if((K.x<5.0&&t>1.5||t>16)&&!E.rb){E.rb=1;E.rt=0;SF.crackle(DY.radio.x,1.6);DY.radio.on=1;DY.radio.i=0;DY.radio.n=0;DY.radio.t=0;}if(E.rb){E.rt+=dt;if(E.rt>.9&&A.st==='gone'){A.x=10.9;A.z=-1.35;A.yaw=-PI/2;A.st='turn';A.t=0;SF.bone(9,1);SF.bone(9.4,1);}LS.C=3.2;if(E.rt>.9&&E.rt<2.3)LS.B=Math.sin(E.rt*57)*Math.sin(E.rt*21)>.1?.9:0;if(E.rt>2.3){SF.sting();E.rb=0;E.cp='chase';checkpoint('chase');}}break;}
 case'run':chase(dt);break;case'door':door(dt);break;case'out':outside(dt);break;case'fin':break;}}
/* ---------- 아줌마 ---------- */
function seeA(dt,same){/* 같은 통로에서 정면으로 보면 들킨다 */const fw=Math.sin(A.yaw)*(K.x-A.x)+Math.cos(A.yaw)*(K.z-A.z),dist=Math.hypot(K.x-A.x,K.z-A.z);const vis=(same&&fw>0&&dist<(K.cr>.6?3.4:5.2))||(!same&&Math.abs(K.z)<.45&&fw>.2&&dist<1.7&&A.z>0)||dist<.7;A.sus=clamp(A.sus+(vis?dt*(1.9-.35*E.ease)*(dist<1.6?2:1):-dt*.5),0,1.2);if(E.noise>.5&&dist<4.2&&!vis){A.sus+=dt*1.1;}return[vis,dist];}
function brain2(dt){A.t+=dt;let want=0;const hidK=hid(),d=A.x-K.x,same=A.z<0?K.z<-.35:K.z>.35;
 const go2=(x,z,v)=>{const dx=x-A.x,dz=z-A.z,D=Math.hypot(dx,dz);const w=Math.atan2(dx,dz);A.yaw+=Math.atan2(Math.sin(w-A.yaw),Math.cos(w-A.yaw))*(1-Math.exp(-3.2*dt));want=v*ss(1.3,.2,Math.abs(Math.atan2(Math.sin(w-A.yaw),Math.cos(w-A.yaw))));if(D>.02){const s=Math.min(D,A.sp*dt);A.x+=dx/D*s;A.z+=dz/D*s;}return D<.12;};
 switch(A.st){case'pass':break;case'off':case'gone':A.x=10.95;A.z=-4.6;A.sp=0;break;
 /* 창고에서 등을 돌리고 콧노래. 끊기면 고개를 돌려 듣는다 */
 case'sit':{A.x=11.42;A.z=-3.68;A.peek=0;A.lt-=dt;if(E.ph!=='key'){A.lis=1;break;}if(!A.lis){LS.C=1.7;/* 문 앞에서는 반드시 한 번 끊긴다 */if(!A.nr&&K.x>8.3&&K.z<-.5){A.nr=1;A.lt=Math.min(A.lt,.30);}A.yaw+=(-PI-A.yaw)*(1-Math.exp(-2.5*dt));if(A.lt<=0){A.lis=1;A.lk=A.lt=rnd(1.6,2.9);A.mv=0;SF.bone(10.9,.8);}}else{LS.C=2.9;A.yaw+=(-1.65-A.yaw)*(1-Math.exp(-3*dt));if(A.lt<A.lk-.52-.10*E.ease&&K.x>5.2){if(K.sp>.28)A.mv+=dt*(K.cr>.6?.55:1);if(A.mv>.28+.10*E.ease+(E.seen.lis?0:.45)){SF.snap(10.9);fail();break;}}if(A.lt<=0){if(K.x>5.2)E.seen.lis=1;A.lis=0;A.li++;A.lt=(Math.random()<.28?rnd(1.15,1.6):rnd(2.1,3.7))+.4*E.ease;A.humT=.25;}}break;}
 /* 문틈에 그림자, 콧노래만 */case'peer':A.z=-4.4;A.yaw=0;if(A.t>1.9)st('door');break;
 case'door':if(go2(10.95,-1.5,.66))st('walk');break;
 case'walk':{const e=E.ease*.05;const W=A.rev?[[11.25,-1.2,.95],[11.2,1.15,.95],[1.8,1.15,1.02],[1.75,-1.3,1.0],[10.95,-1.45,1.05]]:[[1.75,-1.32,.92],[1.75,1.15,.85],[11.25,1.15,.95],[11.05,-1.5,.9]],w=W[A.lap];if(w){if(A.hd2>0){A.hd2-=dt;want=0;}else if(go2(w[0],w[1],w[2]-e)){A.lap++;A.hd2=Math.random()<.6?rnd(.25,1.3):0;}
    A.nx=(A.nx===undefined?rnd(3,6):A.nx)-dt;if(A.nx<=0&&A.lap>0&&w&&Math.abs(w[0]-A.x)>1.5&&Math.abs(A.x-K.x)>1.1){A.nx=rnd(5,9)+.8*E.ease;A.y0=A.yaw;A.dl=rnd(1.0,2.0);SF.bone(A.x,1);A.hum=0;st('dbl');break;}}else if(go2(10.95,-4.4,.85)){st('gone');LS.C=0;U.uFr.value=[1,1,1,1,1];}
   const [vis,dist]=seeA(dt,same);
   if(A.sus>1){if(vis){fail();break;}st('stop');A.done=1;A.sus=.4;}
   if(A.lap===0&&!A.done&&d<.45&&d>-.6){A.done=1;st('stop');}break;}
 /* 되돌아보기: 뚝, 하고 멈춘 뒤에 돌아본다 */case'dbl':{const tg=A.y0+PI*.96;if(A.t>.80+.12*E.ease&&A.t<A.dl+1.1){A.yaw+=Math.atan2(Math.sin(tg-A.yaw),Math.cos(tg-A.yaw))*(1-Math.exp(-7*dt));const [v]=seeA(dt,same);if(A.sus>1&&v){fail();break;}}else if(A.t>=A.dl+1.1){A.yaw+=Math.atan2(Math.sin(A.y0-A.yaw),Math.cos(A.y0-A.yaw))*(1-Math.exp(-4*dt));if(A.t>A.dl+1.9)st('walk');}break;}
 case'stop':A.yaw+=(-.55-A.yaw)*(1-Math.exp(-2.4*dt));if(A.z>0)A.yaw=A.yaw;if(A.t>.5&&A.lap===0&&hidK&&!A.fr){A.fr=1;A.fi=4;A.ft=.2;}if(A.fr===1){A.ft-=dt;if(A.ft<=0&&A.fi>=0){U.uFr.value[A.fi]=.03;SF.thunk(2.26+1.42*A.fi);A.fi--;A.ft=.42;if(A.fi<0)A.fr=2;}}if(A.t>(A.fr?2.9:.9)){if(A.z<0)st('rise');else st('walk');}break;
 case'rise':A.yaw=damp(A.yaw,-.42,2,dt);A.peek=Math.min(1,A.peek+dt*.38);if(A.t>2.8)st('look');break;
 case'look':A.peek=1;if(hidK||A.dive>.05){if(!A.s1&&A.t>.7){A.s1=1;SF.snap(A.x);}if(A.t>1.0)A.dive=Math.min(1,(A.dive||0)+dt*.42);
    /* 숨에는 한계가 있다: 너무 일찍 참으면 얼굴이 떠나기 전에 새어 나온다 */if(I2.a)E.lung=(E.lung||0)+dt;else E.lung=Math.max(0,(E.lung||0)-dt*1.6);if(E.lung>4.7+.5*E.ease){E.lung=0;SF.gasp(K.x);if(A.dive>.45){fail();break;}}
    /* 숨 참기: 얼굴이 눈앞에 오면 누르고 있어야 한다 */if(A.dive>.62){E.hbT=(E.hbT||0)+dt;const gr=(E.passB?1.5:2.7)+.4*E.ease;if(I2.a){E.hold=(E.hold||0)+dt;}else if(E.hold>.25&&!E.passB&&(E.slip||0)<2){E.slip=(E.slip||0)+1;E.hold=0;E.hbT=Math.min(E.hbT,1.4);SF.breath(K.x);}else if(E.hbT>gr||E.hold>.25&&E.hold<2.6){SF.gasp(K.x);fail();break;}if(E.hold>2.9-.3*E.ease){E.passB=1;st('back');}}
    if(!hidK){SF.gasp(K.x);fail();}}
   else{if(A.t>1.1&&Math.abs(K.x-A.x)<2.8&&!same){fail();break;}if(A.t>3)st('back');}break;
 case'back':A.dive=Math.max(0,(A.dive||0)-dt*.55);if(A.dive<.35)A.peek=Math.max(0,A.peek-dt*.7);if(A.dive<=0&&A.peek<=.02){A.s1=0;A.hd=null;E.hbT=E.hold=0;A.fr=0;[0,1,2,3,4].forEach(i=>setTimeout(()=>0,0));st('walk');if(A.lap===0)A.lap=0;A.done=1;}for(let i=0;i<5;i++)U.uFr.value[i]=Math.max(U.uFr.value[i],Math.min(.55,U.uFr.value[i]+dt*.10));break;
 case'turn':A.yaw=-PI/2;A.peek=0;break;
 case'grab':A.peek=1;A.gr=Math.min(1,A.t/.85);if(A.t>1.35)$('#b').classList.remove('off');if(A.t>1.9){const c=E.cp;checkpoint(c);setTimeout(()=>$('#b').classList.add('off'),CAP?0:120);}break;}
 A.sp=damp(A.sp,want,want?2.2:5,dt);A.d+=A.sp*dt;
 if(['peer','door','walk'].includes(A.st)||A.st==='sit'&&!A.lis){A.humT-=dt;if(A.humT<=0&&A.sus<.4){SF.hum(A.hum,A.x,A.st==='peer'?.5:A.st==='sit'?.8:clamp(1.25-Math.hypot(A.x-CX,A.z*.4)*.08,.4,1));A.humT=A.hum%4===3?1.0:.44;A.hum++;}}}
/* 추격·문 앞: 목만 길게 뻗어 온다 */
function poseNeck(dt,bx,bz,yaw,head,qh,fs){const C=AUNT,t=G.t;C.dt=dt;C.reset();C.root.position.set(bx,0,bz);C.root.rotation.y=yaw;const hh=C.r.pelvis.p.y;C.b.pelvis.position.set(0,hh-.04,0);C.rot('spine2',.2,0,0);C.rot('chest',.3,0,0);C.upd();const f=legs(C,{x:bx,z:bz,yaw,sp:E.cam==='run'?1.6:0,d:E.cam==='run'?t*2.6:0},{w:1.2,len:1.3,v:.9,lift:.10,foot:.2});
 const nb=C.wp('neck1'),up=new V(0,1,0),L=nb.distanceTo(head),p1=nb.clone().addScaledVector(up,.25+L*.12),hu=new V(0,-1,-.15).applyQuaternion(qh),p2=head.clone().addScaledVector(hu,.18+L*.05).addScaledVector(nb.clone().sub(head).normalize(),L*.28);const bz_=u=>{const a=1-u;return new V().addScaledVector(nb,a*a*a).addScaledVector(p1,3*a*a*u).addScaledVector(p2,3*a*u*u).addScaledVector(head,u*u*u);};const pts=[0,1/3,2/3,1].map(bz_);
 ['neck1','neck2','neck3'].forEach((n,i)=>{const par=C.b[n].parent;par.updateMatrixWorld(true);C.b[n].position.copy(par.worldToLocal(pts[i].clone()));C.b[n].updateMatrixWorld(true);C.aim(n,new V(0,1,.1),pts[i+1].clone().sub(pts[i]),f.base);});C.b.neck3.updateMatrixWorld(true);C.b.head.position.copy(C.b.neck3.worldToLocal(pts[3].clone()));C.b.head.updateMatrixWorld(true);C.setWQ('head',qh);
 for(const [sd,g] of [['L',1],['R',-1]]){const s=C.wp('uarm'+sd);C.ik('uarm'+sd,'larm'+sd,'hand'+sd,s.clone().addScaledVector(f.F,.75).addScaledVector(up,-.25+.1*Math.sin(t*5+g)).addScaledVector(f.Rt,g*.12),new V(0,-1,0).addScaledVector(f.Rt,g),f.base,1.5);C.hand(sd,f.F.clone(),new V(0,-1,0));C.curl(sd,.35+.2*Math.sin(t*7+g),.5,-.12);}
 C.probes();C.face(dt,KID.wp('head'),[.6,0,.1]);C.m.material.uniforms.uSt.value=fs;}
/* ---------- ⑤ 질주: 카메라가 앞에서 물러난다 ---------- */
const CH2={s:0,v:0,thr:.2,ob:[],z:-1.35,sl:0,st:0,on:0};const KX=4.0,PER=5.9;
function chaseInit(){Object.assign(CH2,{s:0,v:1.6,thr:.42,z:-1.35,sl:0,stm:0,on:1});const q=Math.random()<.5?1:-1,D=[['cans',6.8,q],['rack',11.8,0],['cans',15.8,-q],['cans',19.0,q],['rack',23.6,0],['cans',27.8,Math.random()<.5?1:-1]];if(E.ease>.9)D.splice(3,1);CH2.thr=.42-.09*Math.max(0,E.ease);CH2.ob=D.map(([k,s,side])=>({k,s,side,hit:0,snd:0}));E.cam='run';ROOM.visible=SHELL.visible=false;SHELLV=0;for(const o of COPY)o.q.visible=true;for(const k of ['crate','radio','monitor','shutter','frame','bell'])PR[k].visible=false;PR.can.visible=true;PR.bottle.visible=true;K.y=0;K.cr=0;LS.B=0;LS.A=.42;LS.C=0;DY.radio.on=0;document.body.classList.remove('off');}
let SHELLV=1;
function chase(dt){const c=CH2;if(E.t<=dt*1.5||!c.on)chaseInit();E.time+=dt;if(G.ph==='caught'){return;}
 const L=32;c.v=damp(c.v,c.stm>0?1.5:3.35-.12*E.ease,c.stm>0?9:2.6,dt);c.stm=Math.max(0,c.stm-dt);c.s+=c.v*dt;if(I2.cp&&c.sl<=0){c.sl=.82;SF.slide();}c.sl=Math.max(0,c.sl-dt);c.z=damp(c.z,-1.35+clamp(I2.x,-1,1)*.46,8,dt);
 c.thr=clamp(c.thr+dt*(c.stm>0?.10:.004)*(1-.18*E.ease),0,1.1);
 for(const o of c.ob){const d=o.s-c.s;if(d<4.6&&!o.snd){o.snd=1;if(o.k==='rack')SF.crash();else SF.can(CX,1.2);}
  if(d<2.7&&d>0&&!E.seen['o'+o.k]){if(o.k==='rack')icon('slide',new V(KX,1.45,c.z),{w:'crouch'});else icon('side',new V(KX,1.45,c.z),{dir:o.side>0?'l':'r'});}if(d<.0&&d>-1&&!o.hit)E.seen['o'+o.k]=1;
  if(!o.hit&&Math.abs(d)<.26){const bad=o.k==='rack'?c.sl<=.02:Math.sign(o.side)*(c.z+1.35)>-.08;if(bad){o.hit=1;c.stm=.55;c.thr+=.24-.05*E.ease;SF.can(KX,1);vib(60);G.sh=.05;if(o.k==='cans')SF.crash();}}}
 if(c.thr>=1){fail();return;}
 /* 꺼지는 냉장고 불이 뒤에서 쫓아온다 */const dk=KX+7.4-4.2*c.thr-ss(0,L,c.s)*2.2;const q=Math.floor(dk/1.42);if(q!==c.q){c.q=q;SF.thunk(CX+1);}U.uDk.value=dk;
 if(c.s>L){c.on=0;E.cp='door';DY.sh.y=DY.sh.to=.20;checkpoint('door');}}
function chaseView(dt){const c=CH2,b=((c.s%PER)+PER)%PER;for(const o of COPY){o.u.uOff.value=b+(o.i-2)*PER;if(o.q.children.length){o.q.position.x=o.u.uOff.value;/* 불 꺼진 뒤쪽은 그리지 않는다 */for(const h of o.q.children)h.visible=h.geometry.boundingBox.min.x+o.u.uOff.value<U.uDk.value+(MOB?.6:2.2);}}
 Object.assign(K,{x:KX,z:c.z,y:0,yaw:-PI/2,sp:c.v,dir:-1,cr:damp(K.cr,c.sl>0?1:0,14,dt),fear:1,look:0,up:0});K.d+=c.v*dt;
 const far=1-c.thr;const hx=KX+.62+2.0*far+.12*Math.sin(G.t*2.3),hd=new V(hx,1.62+.20*far+.05*Math.sin(G.t*3.1),-1.30+.22*Math.sin(G.t*1.1)),qh=new Qn().setFromEuler(new THREE.Euler(.12+.10*Math.sin(G.t*2),-PI/2+.10*Math.sin(G.t*1.7),.16*Math.sin(G.t*.9),'YXZ'));poseNeck(dt,hx+4.2,-1.35,-PI/2,hd,qh,1.0+.5*c.thr);
 /* 장애물 */const next=c.ob.filter(o=>o.s-c.s<4.9&&o.s-c.s>-7);const r=next.find(o=>o.k==='rack'),n=next.find(o=>o.k==='cans'&&o.s-c.s>-1.1);PR.rack.visible=!!r;if(r){const d=r.s-c.s,f=ss(4.7,3.7,d);PR.rack.position.set(KX-d,.02+.0*f,lerp(-.42,-.62,f));PR.rack.rotation.set(-f*1.02,PI/2*0,0);PR.rack.rotation.order='YXZ';PR.rack.rotation.y=0;PR.rack.scale.set(.62,1.18,1);}
 PR.can.visible=!!n;if(n){const d=n.s-c.s;PR.can.position.set(KX-d*1.0,.105,-1.35+n.side*.42);PR.can.rotation.set(PI/2,0,G.t*9);PR.can.scale.setScalar(1.45);}else PR.can.scale.setScalar(1);}
/* ---------- ⑥ 문: 연타와 멈춤 ---------- */
const DO={lift:0,fp:0,hush:0,n:0,k:0,sh:0};
function door(dt){if(E.t<=dt*1.5){Object.assign(DO,{lift:0,fp:0,hush:0,n:0,k:0,last:0,out:0,ht:0,N:E.ease>1?1:E.ease<-.7?2+(Math.random()*2|0):1+(Math.random()*3|0)});E.cam='door';ROOM.visible=SHELL.visible=true;for(const o of COPY)o.q.visible=false;PR.rack.visible=PR.can.visible=false;PR.crate.visible=PR.radio.visible=PR.monitor.visible=false;PR.shutter.visible=PR.frame.visible=PR.bell.visible=true;FACEQ.visible=true;U.uDk.value=99;LS.A=.40;LS.B=0;LS.C=0;DY.radio.on=0;SF.slam();document.body.classList.add('m');A.st='off';U.uDay.value=.075;mF.uniforms.foc.value=1.95;}
 if(G.ph==='caught')return;E.time+=dt;const slow=E.slow?2.2:1,up=(.0215+.005*E.ease)*slow;
 if(DO.out){DO.out+=dt;DO.lift=Math.min(.60,DO.lift+dt*.2);if(DO.out>.75)goPhase('out');return;}
 /* 얼굴이 바로 뒤까지 오면 조용해진다: 손을 뗀다 */if(DO.hush>0){DO.hush-=dt;DO.ht+=dt;E.hush=damp(E.hush||0,1,5,dt);DO.fp=damp(DO.fp,1.05,1.6,dt);if(!E.seen.still||(HEAT.fc.door||0)>1)icon('still',new V(.8,1.35,.35));if(I2.tap&&DO.ht>(E.seen.still?.62:.85)+.14*E.ease){SF.shut(1.2);fail();return;}if(DO.hush<=0){DO.fp=rnd(.34,.52);DO.n++;E.seen.still=1;E.hush=0;SF.breath(1);}}
 else{E.hush=damp(E.hush||0,0,4,dt);DO.fp+=dt*(.205-.025*E.ease);if(I2.tap){DO.lift+=up*I2.tap;DO.k=1;SF.shut(.8);vib(14);DO.last=0;}DO.last=(DO.last||0)+dt;if(DO.last>.30)DO.lift=Math.max(0,DO.lift-dt*(.055-.01*E.ease)/slow);if(DO.fp>1){if(DO.n<DO.N){DO.hush=rnd(1.5,3.1);DO.ht=0;SF.breath(1);SF.bone(1,1);}else{fail();return;}}
  if(DO.lift<.46&&(E.t<2.4&&!E.seen.tap||DO.last>3))icon('tap',new V(.8,1.35,.35));
  {const lc=.46*(DO.n+1)/(DO.N+1);if(DO.n<DO.N&&DO.lift>=lc){DO.lift=lc-.004;DO.fp=Math.max(DO.fp,.985);}}if(E.t>2.4)E.seen.tap=1;if(DO.lift>=.46){/* 마지막 한 번 */DO.lift=Math.min(DO.lift,.50);icon('slide',new V(.8,1.35,.35),{w:'crouch'});if(I2.cp||I2.y>.5||I2.tap&&DO.last===dt&&DO.lift>=.499){DO.out=dt;SF.slide();}}}
 DO.k=Math.max(0,DO.k-dt*7);}
function doorView(dt){const o=DO.out?ss(0,.6,DO.out):0;Object.assign(K,{x:lerp(1.02,.30,o),z:.35,y:0,yaw:-PI/2,sp:0,dir:-1,cr:damp(K.cr,DO.out?1:.55+.25*DO.k,12,dt),fear:1,look:0,up:0,hb:E.hush||0});DY.sh.y=.20+DO.lift+.012*DO.k*Math.sin(G.t*60);
 const f=DO.fp;const hx=lerp(6.4,1.95,ss(0,1,f)),hd=new V(hx,lerp(1.95,1.12,ss(.1,1,f))+.03*Math.sin(G.t*1.6),lerp(-1.55,-.52,ss(.2,1,f))+(DO.hush>0?lerp(0,.62,ss(.3,2.3,DO.ht)):0)),qh=new Qn().setFromEuler(new THREE.Euler(.06,-PI/2+.12,DO.hush>0?.5*ss(.2,1.6,DO.ht):.10*Math.sin(G.t*.7),'YXZ'));poseNeck(dt,hx+3.4,-1.5,-PI/2,hd,qh,.5+1.0*f);
 const h=AUNT.wp('head');CAMF.position.set(h.x-1.65,h.y+.10,h.z+.10);CAMF.up.set(0,1,0);CAMF.lookAt(h.x,h.y+.02,h.z);const S=lerp(.34,1.5,ss(0,1,f));FACEQ.scale.set(S,S,1);FACEQ.position.set(.16,1.22,-1.30);FACEQ.material.uniforms.k.value=lerp(.10,.42,f);}
/* ---------- 바깥: 정적 ---------- */
function outside(dt){const t=E.t;if(t<=dt*1.5){E.cam='out';OUT.visible=true;FACEQ.visible=false;ROOM.visible=true;SF.slide();E.slm=0;E.bl=0;LS.A=.22;}
 if(t>.55&&!E.slm){E.slm=1;SF.slam();G.sh=.05;vib(90);}if(t>3.4&&!E.bl){E.bl=1;SF.bell(.8,-1);}if(t>7.2)$('#b').classList.remove('off');if(t>8.0&&!E.end){E.end=1;goPhase('fin');post({type:'done',time:E.time,caught:E.caught});}}
function outView(dt){const t=E.t;Object.assign(K,{x:lerp(.05,-1.15,ss(0,.7,t)),z:lerp(.35,.75,ss(0,.8,t)),y:0,yaw:lerp(-PI/2,-.95,ss(.4,1.6,t)),sp:t<.7?1.2:0,cr:lerp(1,.35,ss(1.2,2.6,t)),fear:1,look:.4*Math.sin(t*.7),up:0,hb:0,dir:-1});if(t<.7)K.d+=dt*1.2;
 DY.sh.y=t<.45?.55:t<.60?lerp(.55,.13,(t-.45)/.15):t<2.6?.13+.012*Math.sin(t*31)*ss(2.6,1,t):lerp(.13,0,ss(2.6,2.8,t));if(t>2.7&&!E.s2){E.s2=1;SF.shut(1);}if(t<.1)E.s2=0;
 const q=new Qn().setFromEuler(new THREE.Euler(0,-PI/2,0,'YXZ'));poseNeck(dt,2.2,.2,-PI/2,new V(1.2,1.5,.2),q,1);/* 손가락만 틈으로 */const r=ss(.7,1.1,t)*ss(2.5,2.0,t);const C=AUNT;C.ik('uarmR','larmR','handR',new V(lerp(.75,.40,r),.085,.62),new V(0,1,0),new Qn().setFromAxisAngle(Y,-PI/2),1.9);C.hand('R',new V(-1,-.12,0),new V(0,-1,0));C.curl('R',.5+.35*Math.sin(t*9),.7,-.10,i=>.25*Math.sin(t*11+i*1.3));C.upd();}
/* ---------- 매 프레임 ---------- */
function propsStep(dt){if(E.cam==='side'){PR.rack.visible=false;}PR.stall.visible=E.cam==='side'&&!!E.tun;{}const c=DY.crate,q=DY.can,sh=DY.sh,run=E.cam==='run';PR.crate.position.set(c.x,0,c.z);PR.crate.rotation.z=damp(PR.crate.rotation.z,clamp(-c.v*.05,-.03,.03),8,dt);
 if(E.ph!=='door'&&E.ph!=='out'&&sh.y!==sh.to){sh.v+=9*dt;sh.y=Math.max(sh.to,sh.y-sh.v*dt);if(sh.y===sh.to){sh.v=0;SF.slam();G.sh=.02;}}PR.shutter.position.y=sh.y;
 if(!run){if(q.on===1){q.vy-=9.8*dt;q.x+=q.vx*dt;q.z=Math.min(1.35,q.z+(q.vz||0)*dt);q.y+=q.vy*dt;q.r+=dt*7;if(q.y<.075){q.y=.075;SF.can(q.x,clamp(Math.abs(q.vy)*.35,.2,1.3));if(Math.abs(q.vy)<1.2){q.on=2;}q.vy*=-.38;}}if(q.on===2){q.vx*=Math.exp(-1.2*dt);q.x+=q.vx*dt;q.r+=q.vx*dt*13;}PR.can.position.set(q.x,q.y+(q.on?.0:0),q.z);PR.can.rotation.set(q.on?PI/2:0,0,q.r);}
 PR.bell.rotation.z=.25*Math.sin(G.t*9)*Math.exp(-E.t*1.2)*(E.ph==='enter'?1:0);
 /* 올리브유: 선반 위 → 품 안 */if(E.oil){const C=KID,a=C.wp('handL'),b=C.wp('handR'),m=a.add(b).multiplyScalar(.5),qq=new Qn();C.b.chest.getWorldQuaternion(qq);PR.bottle.position.copy(m).add(new V(0,-.12,0).applyQuaternion(qq));PR.bottle.quaternion.copy(qq).multiply(new Qn().setFromEuler(new THREE.Euler(.2,0,.35)));}else{PR.bottle.position.set(9.72,1.445,.10);PR.bottle.rotation.set(0,.1,0);}
 GLOW.position.copy(PR.bottle.position);GLOW.position.y+=.13;GLOW.position.z+=.03;GLOW.material.opacity=E.oil?.10:(.34+.10*Math.sin(G.t*1.7))*(E.ph==='find'||E.ph==='climb'?1:.3);
 /* 열쇠 */{const on=E.cam==='side'&&!E.key;PR.key.visible=on;PR.key.rotation.z=.10*Math.sin(G.t*1.9);KG.visible=on&&E.ph==='key';KG.position.set(9.75,1.10,-3.0);KG.material.opacity=.42+.14*Math.sin(G.t*2.2);}
 /* 라디오 */const r=DY.radio;if(r.on){r.t+=dt;r.n-=dt;if(r.n<=0){SF.radio(r.i++,r.x);r.n=.30;}if(r.t>15.5&&E.ph==='find'){r.on=0;SF.crackle(r.x,1);E.rq=1.4;}if(r.t>14.2&&Math.random()<dt*7)SF.crackle(r.x,.6);}
 LH.intensity=(.10+.9*U.gA.value*.6+.55*U.gB.value)*(.35+.65*(run?1:U.uFr.value[clamp(Math.round((K.x-2.26)/1.42),0,4)]));LCw.intensity=.75*U.gC.value*(run?0:1);LFr.position.set(K.x+.2,1.35,-1.7);LFr.intensity=1.1*U.gA.value*2*(run?1:U.uFr.value[clamp(Math.round((K.x-2.26)/1.42),0,4)]);}
/* 두 손으로 병을 안는다 / 위로 뻗는다 / 민다 */
function kidArms(dt){const C=KID,F=new V(Math.sin(K.yaw),0,Math.cos(K.yaw)),Rt=new V(F.z,0,-F.x),base=new Qn().setFromAxisAngle(Y,K.yaw);const chest=C.wp('chest');for(const [sd,g] of [['L',1],['R',-1]]){let T=null,w=0,Fd,N;if(E.oil&&!(K.hb>.5)&&!(E.cam==='door')){w=1;T=chest.clone().addScaledVector(F,.135).addScaledVector(Y,-.02+(g>0?.05:-.06)).addScaledVector(Rt,g*.035);Fd=Rt.clone().multiplyScalar(-g).addScaledVector(Y,.35);N=F.clone().negate();}
  if(E.cam==='door'&&!DO.out&&!(K.hb>.5)){w=1;T=new V(.60,DY.sh.y+.10-.05*DO.k,.35-g*.20);Fd=new V(-1,.25,0);N=new V(0,1,0);}
  if(K.push){w=1;T=new V(DY.crate.x-K.dir*.30,.40,DY.crate.z-g*K.dir*.13);Fd=new V(K.dir*.4,1,0);N=new V(K.dir,0,0);}
  if(E.cam==='side'&&E.ph==='key'&&Math.abs(K.x-9.75)<.42&&K.z<-2.3&&g>0){w=1;T=new V(9.75,1.12,-2.98);Fd=new V(0,.6,-1);N=Rt.clone().multiplyScalar(-g);}
  if(K.reach>0){w=K.reach;const b=PR.bottle.position;T=E.oil?chest.clone().addScaledVector(F,.15).addScaledVector(Rt,g*.05):new V(9.72-g*-.04,1.55,.19);if(!E.oil)T.lerp(C.wp('hand'+sd),1-w);w=1;Fd=new V(0,.7,-1);N=Rt.clone().multiplyScalar(-g);}
  if(w){C.ik('uarm'+sd,'larm'+sd,'hand'+sd,T,new V(0,-1,0).addScaledVector(Rt,g*.8),base,1.25);C.hand(sd,Fd,N);C.curl(sd,.5,.6,.03);}}C.upd();}
flick=function(dt){const f=.94+.04*Math.sin(G.t*39)*Math.sin(G.t*7),hs=1-.55*(E.hush||0);LS.a=damp(LS.a===undefined?LS.A:LS.a,LS.A,3,dt);LS.b=damp(LS.b,LS.B,E.ph==='leave'?40:3,dt);LS.c=damp(LS.c,LS.C,E.ph==='light'?30:3,dt);U.gA.value=LS.a*hs;U.gB.value=LS.b*f*hs;U.gC.value=LS.c*(1+.03*Math.sin(G.t*7));};
const cam0=camera;camera=function(dt,snap){if(!isFinite(cam.position.x+cam.position.y+cam.position.z)){cam.position.set(3,1.2,5);cam.up.set(0,1,0);snap=1;snapCam=1;}const nr=E.cam==='run'?.42:E.cam==='side'?.5:.12;const nz2=A.st==='grab'?.08:nr;if(cam.near!==nz2){cam.near=nz2;mF.uniforms.nf.value.x=nz2;}const u=mF.uniforms,asp=(innerWidth||640)/(innerHeight||360),wd=clamp(asp/1.78,.6,1.25),t=G.t;if(E.cam==='side'||E.cam===undefined||E.ph==='load'){
   const dv=ss(.1,.9,A.dive||0),near=A.st!=='off'&&A.st!=='gone'&&A.z>-3.2?clamp(1-(Math.abs(A.x-K.x)-1.2)/5,0,1):0,pk=ss(0,1,A.peek);let tx=lerp(K.x+.55*(K.dir||1)*(1-K.fear),(K.x+A.x)/2,clamp(near*.7+pk,0,.6)),tz=lerp(6.6,6.3,pk),ty=lerp(1.30,1.42,pk),lx=0;if(E.ph==='light'&&E.t>.9&&E.t<3.6){tx=lerp(tx,9.3,.75);}if(E.ph==='climb')tz=5.6;tx=lerp(tx,K.x+.22,dv);tz=lerp(tz,3.75,dv);ty=lerp(ty,.92,dv)+.42*Math.sin(PI*clamp(A.dive||0,0,1));if(E.ph==='enter'){tz=5.6;ty=1.2;}if(K.z<-.4)tz-=.35;
   if(GD.pk>.01){tx=lerp(tx,GD.pp.x,GD.pk);tz=lerp(tz,6.0,GD.pk);}
   const sn=snap||snapCam;snapCam=0;const k=sn?1:1-Math.exp(-(GD.pt>0?3:dv>0?1.1:1.7)*dt);CX=lerp(CX,clamp(tx,2.9,9.7),k);CY=lerp(CY,ty,k);cz=lerp(cz,tz/Math.pow(wd,.25),k*.8);G.sh=(G.sh||0)*Math.exp(-7*dt);cam.fov=30;cam.position.set(CX+Math.sin(t*.43)*.035+Math.sin(t*1.13)*.012,CY-.10+Math.sin(t*.57+1)*.022+Math.sin(t*31)*G.sh,cz+Math.sin(t*.21)*.05);CL.set(CX+.02*Math.sin(t*.37),CY+.10-.06*dv,-.5);cam.up.set(Math.sin(t*.31)*.004,1,0);cam.lookAt(CL);
   /* 창고 앞 구석: 뒤 통로 안으로 들어가 유림·열쇠·아줌마를 한 화면에 */{const on=(E.ph==='key'||E.ph==='hunt2'&&E.t<2.6)&&K.z<-.55&&K.x>7.5&&A.st!=='grab';E.bk=sn?0:clamp((E.bk||0)+(on?dt*.85:-dt*1.1),0,1);const b=ss(0,1,E.bk);if(b>0){const px=clamp(K.x-2.35,5.6,7.35),q=new V(px,1.02+Math.sin(t*.57)*.015,-.92),l=new V(lerp(K.x+1.0,10.35,.45),.98,lerp(K.z,-3.4,.55));cam.position.lerp(q,b);CL.lerp(l,b);cam.fov=lerp(30,48/Math.pow(wd,.35),b);cam.lookAt(CL);}}
   if(E.bk>.5&&A.st!=='grab'){u.foc.value=damp(u.foc.value,cam.position.distanceTo(new V(K.x,.8,K.z)),6,dt);u.ap.value=.34;}else if(A.st==='grab'){u.foc.value=damp(u.foc.value,Math.max(.45,cam.position.z-(A.hd?A.hd.z:0)-.14),14,dt);}else u.foc.value=sn?cz-K.z:damp(u.foc.value,cam.position.z-lerp(lerp(K.z,A.z,clamp(near*.35,0,.35)),.45,dv),4,dt);if(!(E.bk>.5))u.ap.value=lerp(.58,.85,dv);U.uPx.value=sn?K.x:damp(U.uPx.value,E.ph==='light'&&E.t<3.6&&E.t>.9?9.4:lerp(K.x,(K.x+A.x)/2,pk*.6),1.8,dt);U.uPw.value=2.7;u.bar.value=damp(u.bar.value,pk*.055+dv*.02,2.5,dt);}
  else if(E.cam==='run'){const c=CH2;G.sh=(G.sh||0)*Math.exp(-5*dt);cam.fov=46;cam.up.set(.012*Math.sin(t*6.6),1,0);cam.position.set(KX-3.55,.92+.022*Math.sin(t*13)+Math.sin(t*41)*G.sh,-1.35+.12*Math.sin(t*1.1));cam.lookAt(KX+1.6,1.10,-1.32+(c.z+1.35)*.25);u.foc.value=3.5;u.ap.value=.42;U.uPx.value=KX+1;U.uPw.value=7.5;u.bar.value=.05;CX=KX;}
  else if(E.cam==='door'){const h=E.hush||0;G.sh=(G.sh||0)*Math.exp(-6*dt);cam.fov=38;cam.up.set(0,1,0);cam.position.set(2.72-.30*DO.lift-.22*h,.98+.012*Math.sin(t*1.7)+Math.sin(t*37)*(G.sh+.006*DO.k),1.12);cam.lookAt(.40,.88,-.22);u.foc.value=damp(u.foc.value,lerp(1.95,1.5,h),4,dt);u.ap.value=.55;U.uPx.value=.9;U.uPw.value=4.2;u.bar.value=.05;CX=.8;}
  else if(E.cam==='out'){G.sh=(G.sh||0)*Math.exp(-6*dt);const k=ss(2.8,7,E.t);cam.fov=lerp(34,38,k);cam.up.set(0,1,0);cam.position.set(lerp(-4.0,-5.6,k),lerp(.72,1.35,k)+Math.sin(t*37)*G.sh,lerp(2.1,2.9,k));cam.lookAt(-.2,lerp(.62,.95,k),.35);u.foc.value=lerp(3.7,5.0,k);u.ap.value=.4;U.uPx.value=.2;U.uPw.value=3;u.bar.value=.05;CX=-1;}
  else if(E.cam==='grab'){u.foc.value=damp(u.foc.value,.8,14,dt);}
  u.dang.value=damp(u.dang.value,E.cam==='run'?clamp(CH2.thr*.9,0,.85):E.cam==='door'?DO.fp*.35:clamp(K.fear*.9-.35+ss(0,1,A.peek)*.3,0,.8),3,dt);};
/* 추격·문 앞에서 잡힐 때: 얼굴이 화면으로 */
function grabFar(dt){A.t+=dt;const k=Math.min(1,A.t/.8),F=new V(0,0,-1).applyQuaternion(cam.quaternion),e=cam.position.clone().addScaledVector(F,lerp(2.4,.98,k*k)),h=AUNT.wp('head').lerp(e,.05+.5*k);const q=new Qn().setFromRotationMatrix(new THREE.Matrix4().lookAt(cam.position,e,new V(.12,1,0)));poseNeck(dt,e.x+F.x*3.4,e.z+F.z*3.4,Math.atan2(-F.x,-F.z),h,q,1.2+.6*k);if(A.t>1.35)$('#b').classList.remove('off');if(A.t>1.9){checkpoint(E.cp);setTimeout(()=>$('#b').classList.add('off'),CAP?0:120);}}
step=function(dt){G.t+=dt;U.uT.value=G.t;if(E.ph==='load'){flick(dt);camera(dt,1);poseKid(dt);poseAunt(dt);puffs(dt);return;}
 I2.cp=I2.c&&!I2._c?1:0;I2._c=I2.c;I2.ap=I2.a&&!I2._a?1:0;I2._a=I2.a;I2.tap=Math.min(4,I2.tp||(I2.ap?1:0));I2.tp=0;
 const side=E.cam==='side';if(side&&G.ph==='play'){if(E.ph!=='climb'&&E.ph!=='wait')moveKid(dt);}
 if(G.ph==='play'){icon(null);story(dt);if(E.cam==='side')guideStep(dt,goal(),{x:K.x,z:K.z,h:1.38+(K.y||0)});else{GD.li=0;GD.lk=null;GD.pk=0;}}else icon(null);
 if(E.cam==='side'){brain2(dt);const dd=Math.hypot(A.x-K.x,A.z-K.z),vis=A.st!=='off'&&A.st!=='gone'&&A.st!=='pass'?1:0;if(E.ph!=='quiet')K.fear=damp(K.fear,vis*clamp(1.35-dd/5.2,0,1),2,dt);const rel=Math.atan2(A.x-K.x,A.z-K.z);let l=Math.atan2(Math.sin(rel-K.yaw),Math.cos(rel-K.yaw));l=clamp(l,-1.05,1.05)*ss(.05,.5,K.fear);if((!vis||K.fear<.22)&&GD.lk){const r2=Math.atan2(GD.lk.x-K.x,GD.lk.z-K.z);l=clamp(Math.atan2(Math.sin(r2-K.yaw),Math.cos(r2-K.yaw)),-.95,.95);}K.look=damp(K.look||0,l,3.5,dt);K.up=damp(K.up||0,A.dive>.2?0:Math.max(A.peek*.9,E.ph==='climb'?.8:GD.lk&&GD.lk.y>1.2&&Math.abs(GD.lk.x-K.x)<2?.5:0),2.5,dt);K.hb=damp(K.hb||0,I2.a&&(A.dive>.15||A.peek>.4||E.ph==='quiet')?1:0,9,dt);}
 else if(E.cam==='run'){if(G.ph==='play')chaseView(dt);}else if(E.cam==='door'){if(G.ph==='play')doorView(dt);}else if(E.cam==='out')outView(dt);
 flick(dt);camera(dt);{/* 어두울수록 인물의 테두리와 얼굴을 살린다 */const ku=KID.m.material.uniforms,au=AUNT.m.material.uniforms,dv=ss(.1,.8,A.dive||0),fr=U.uFr.value[clamp(Math.round((K.x-2.26)/1.42),0,4)],dk=E.cam==='side'?1-fr:0;ku.uDim.value=damp(ku.uDim.value,E.cam==='run'?1.75:E.cam==='out'?1.25:E.cam==='door'?3.0:4.4+3.6*dk,3,dt);au.uDim.value=damp(au.uDim.value,E.cam==='run'?2.6:E.cam==='door'?4.5:2.4+3.0*dk+.6*dv,3,dt);const r=E.cam==='side'?1:.6;ku.uRim.value.set(.62*r+.5*U.gC.value*.2,.80*r+.12*U.gC.value*.2,.86*r);au.uRim.value.set(.50+.15*dv,.60+.1*dv,.58+.1*dv);U.uRoom.value=E.cam==='side'?1.0+.55*dk*(1-dv*.4)+1.1*ss(7.4,9.2,K.x)*(1-ss(.3,2.,U.gC.value)):E.cam==='door'?1.25:1;}
 poseKid(dt);kidArms(dt);if(E.cam==='side')poseAunt(dt);else if(E.cam==='grab')grabFar(dt);
 const kh=KID.wp('head'),ah=AUNT.wp('head'),g=A.st==='grab';KID.face(dt,K.fear>.2&&E.cam==='side'?ah:null,[clamp(K.fear*.7,0,.75),K.hb||0,A.dive>.3?.5:0]);
 if(E.cam==='side'){AUNT.face(dt,g||A.dive>.6&&Math.sin(G.t*.9)>.55?cam.position:A.st==='stop'||A.peek>.05?kh:null,[g?.5:.3,0,0]);const w=g?1.75:A.st==='look'?lerp(1.15,.55,ss(.2,.9,A.dive||0)):A.st==='rise'?.22*A.peek:0;A.fs=(A.fs||0)+clamp(w-(A.fs||0),-dt*.9,dt*(g?1.15:.45));AUNT.m.material.uniforms.uSt.value=A.fs;
  if((A.st==='rise'||A.st==='look'&&A.dive>.02&&A.dive<.98)||g){A.ck=(A.ck||0)-dt;if(A.ck<=0){SF.bone(A.x,g?1:.6);A.ck=(g?.10:.20)+Math.random()*(g?.12:.36);}}if(A.st==='look'&&A.dive>.7&&!A.bh){A.bh=1;SF.breath(A.x);}if(A.st==='walk')A.bh=0;}
 /* 심장 */const hk=E.cam==='door'?DO.fp*(E.hush>.4?1.2:.6):E.cam==='run'?.35:A.dive>.2?1.1:K.fear*.5;if(hk>.15){E.hr=(E.hr||0)-dt;if(E.hr<=0){SF.heart(clamp(hk,0,1.2));E.hr=E.cam==='run'?.42:lerp(1.05,.62,clamp(hk,0,1));}}
 drone(E.cam==='run'?.55+.45*CH2.thr:E.cam==='door'?(E.hush>.3?0:.35+.35*DO.fp):A.st==='rise'||A.st==='look'?.30:0,E.cam==='run'?1+.12*CH2.thr:1);
 if(CALM)G.sh=0;guideLight(E.cam==='side'&&G.ph==='play',GD.id==='hide'||GD.id==='swap'||GD.id==='back'?[.42,.85,.95]:GD.id==='key'?[1,.62,.22]:0);propsStep(dt);if(OUT.visible){const a=SNOW.geometry.attributes.position.array;for(let i=0;i<a.length;i+=3){a[i+1]-=dt*(.35+(i%5)*.05);a[i]+=Math.sin(G.t*.6+i)*dt*.08;if(a[i+1]<0)a[i+1]+=5;if(a[i]<cam.position.x+1.1&&Math.abs(a[i+2]-cam.position.z)<1.6)a[i]+=1.6;}SNOW.geometry.attributes.position.needsUpdate=true;}puffs(dt);};
{const r0=render;let n=0;render=function(){ if(E.ph!=='load'&&RTM){n++;if(E.cam==='side'&&n%(MOB?6:4)===1&&PR.monitor.visible&&Math.abs(CX-5.5)<5.2){const v=MONI.visible,q=[U.uRoom.value,U.uPw.value,U.uPx.value];MONI.visible=false;FX.visible=false;U.uRoom.value=1.5;U.uPw.value=5;U.uPx.value=6;ren.setRenderTarget(RTM);ren.clear();ren.render(SC,CAMM);MONI.visible=v;FX.visible=true;[U.uRoom.value,U.uPw.value,U.uPx.value]=q;}
   if(E.cam==='door'){ren.setRenderTarget(RTF);ren.setClearColor(0,1);ren.clear();ren.render(SC,CAMF);ren.setClearColor(0x020303,1);}}r0();};}
/* ---------- 입력 ---------- */
pads=function(){const s=$('#st'),k=s.firstElementChild,ac=$('#ac'),cr=$('#cr');let sid=null,x0=0,y0=0;const T2=T;T2.a=null;const inn=(e,el)=>{const r=el.getBoundingClientRect();return Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)<r.width*.66;};if(MOB||'ontouchstart' in window&&matchMedia('(pointer: coarse)').matches)document.body.classList.add('t');
 addEventListener('pointerdown',e=>{if(e.pointerType==='touch')document.body.classList.add('t');go();I2.tp=(I2.tp||0)+1;if(E.cam==='door')return;if(e.pointerType!=='touch'){T2.a=e.pointerId;return;}if(inn(e,ac)){T2.a=e.pointerId;ac.classList.add('on');}else if(inn(e,cr)){if(E.cam==='run'){T2.cc=1;setTimeout(()=>T2.cc=0,160);}else{T2.tog=!T2.tog;cr.classList.toggle('on',T2.tog);}}else if(e.clientX<innerWidth*.5&&sid===null){sid=e.pointerId;x0=e.clientX;y0=e.clientY;}else if(E.cam==='run'){T2.cc=1;setTimeout(()=>T2.cc=0,160);}});
 addEventListener('pointermove',e=>{if(e.pointerId===sid){const dx=(e.clientX-x0)/42,dy=(e.clientY-y0)/42,m=Math.max(1,Math.hypot(dx,dy));T2.x=dx/m;T2.y=dy/m;k.style.transform='translate('+T2.x*34+'px,'+T2.y*34+'px)';}});
 const up=e=>{if(e.pointerId===sid){sid=null;T2.x=T2.y=0;k.style.transform='';}if(e.pointerId===T2.a){T2.a=null;ac.classList.remove('on');}};addEventListener('pointerup',up);addEventListener('pointercancel',up);addEventListener('blur',()=>{sid=null;T2.a=null;T2.x=T2.y=0;for(const c in key)key[c]=0;});};
input=function(){const kx=(key.ArrowRight||key.KeyD?1:0)-(key.ArrowLeft||key.KeyA?1:0),ky=(key.ArrowDown||key.KeyS?1:0)-(key.ArrowUp||key.KeyW?1:0),dz=v=>Math.abs(v||0)>.18?v:0;I2.x=kx||dz(T.x);I2.y=ky||dz(T.y);if(kx&&ky){I2.x*=.75;I2.y*=.75;}I2.c=(key.ShiftLeft||key.ShiftRight||key.ControlLeft||key.KeyC||T.tog&&E.cam==='side'||T.cc||(E.cam==='run'||E.cam==='door')&&(ky>0||T.y>.6))?1:0;I2.a=(key.Space||key.KeyE||key.Enter||T.a!==null&&T.a!==undefined)?1:0;};
addEventListener('keydown',e=>{if(!e.repeat&&(e.code==='Space'||e.code==='KeyE'||e.code==='Enter'))I2.tp=(I2.tp||0)+1;});

for(const ev of ['pointerdown','keydown','touchend'])addEventListener(ev,()=>{try{if(!AC&&E.go)go();if(AC&&AC.state==='suspended')AC.resume();}catch(e){}},{passive:true});
document.addEventListener('visibilitychange',()=>{try{if(AC&&!CAP)document.hidden?AC.suspend():AC.resume();}catch(e){}});

boot().catch(e=>{console.error(e);});
