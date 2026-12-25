export const common = /* glsl */`uniform float uCut;
precision highp float;
uniform vec3 uHero, uCam; uniform float uHeroI, uFocus, uBlur; 
const vec3 GREEN = vec3(.072,.546,.254); const vec3 IVORY = vec3(.89,.82,.70);
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n1(float x){ float i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(hash(vec2(i,3.1)),hash(vec2(i+1.,3.1)),f); }
float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
vec3 lin(vec3 c){ return mix(c/12.92, pow((c+.055)/1.055, vec3(2.4)), step(.04045,c)); }
// residual blur left between lens samples, as a mip bias: keeps heavy bokeh smooth with few samples
float bias(float z){ return log2(max(1., uBlur*abs(1./max(z,.02)-1./uFocus))); }
vec3 heroLight(vec3 p, vec3 n){ vec3 d=uHero-p; float r2=dot(d,d); return GREEN*uHeroI*(.35+.65*abs(dot(n,d)/sqrt(r2+1e-4)))/(1.+r2*2.2); }
`;
const env = /* glsl */`
float env(vec3 r){ float a=smoothstep(.30,.02,abs(r.x+.55-r.y*.25))*smoothstep(-.35,.5,r.y); float b=smoothstep(.10,.0,abs(r.x-.72))*smoothstep(-.8,.3,r.y)*.7; float c=smoothstep(.55,1.,r.y)*.6; return a+b+c+.02; }`;
export const heroV = /* glsl */`varying vec3 vN,vP,vL; varying float vPart; attribute float part; uniform float uGap; uniform mat4 uM;
void main(){ vec3 p=position; p.y+=sign(part)*uGap*.5*step(.5,abs(part)); vL=p; vPart=part; vec4 w=uM*vec4(p,1.); vP=w.xyz; vN=normalize(mat3(uM)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`;
export const heroF = common + env + /* glsl */`varying vec3 vN,vP,vL; varying float vPart; uniform float uSink,uGap,uGlow,uFlash,uFlat,uTime,uMacro; uniform mat4 uMi;
void main(){ vec3 N=normalize(vN), W=normalize(vP-uCam); vec3 l=normalize(mat3(uMi)*W), ln=normalize(mat3(uMi)*N);
 float ap=abs(vPart);
 // fine brushed grain that only the macro lens can see
 float g=n2(vec2(vL.x*46.+vL.z*46.,vL.y*620.))-.5, g2=n2(vec2((vL.x+vL.z)*900.,vL.y*30.))-.5; vec3 bn=normalize(N+(vec3(0,1,0)*g*.10+vec3(1,0,0)*g2*.04)*uMacro);
 float ndv=clamp(-dot(bn,W),0.,1.), fr=.05+.95*pow(1.-ndv,5.); vec3 R=reflect(W,bn);
 vec3 col;
 if(ap<.5){ col=mix(GREEN,vec3(.55,1.,.72),.4)*2.0*uGlow*(.3+.7*ndv*ndv)*(.75+.5*n1(vL.y*260.)*n1(vL.y*70.+uTime*2.)); }                       // hot core inside the seam
 else if(ap>1.5){ float up=smoothstep(.85,.5,abs(vL.y)); col=GREEN*uGlow*(.9+1.6*up)*(.35+.65*ndv)+vec3(.5,.9,.65)*uFlash*1.2*up+IVORY*env(R)*fr*.8; }
 else { vec3 rd=normalize(refract(l,normalize(ln),1./1.45)); vec2 p=vL.xz, d=normalize(rd.xz+1e-5); float len=length(rd.xz); float s=max(0.,-dot(p,d)); vec2 q=p+d*s; float b=dot(q,q); vec3 deep=vL+rd*(s/max(len,.05));
  float strata=.62+.55*n1(deep.y*34.+uTime*.35)*n1(deep.y*9.-uTime*.2)+.25*(n1(vL.y*150.)-.5)*uMacro;
  float core=exp(-b/.0085)*strata; float body=exp(-b/.034)*.30;
  float seam=exp(-max(0.,abs(vL.y)-uGap*.5)/.045)*min(1.,uGap*16.)*.95;
  float edge=smoothstep(.0,.03,.5-abs(abs(vL.y)-.0))*1.;
  col=GREEN*(core*1.75+body*.8)*uGlow*uSink*(1.-min(1.,uGap*10.)*.86)+mix(GREEN,vec3(.5,1.,.7),.35)*(seam+uFlash*exp(-abs(vL.y)/.02)*1.8)+GREEN*uFlash*.06;
  col+=IVORY*(env(R)*(fr*1.5+.035)*(1.+g*1.2*uMacro))*.9; col+=vec3(.004); }
 col=mix(col,GREEN*1.7,uFlat); gl_FragColor=vec4(col,.5);}`;
export const quadV = /* glsl */`varying vec2 vUv; varying vec3 vP; varying float vZ; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vec4 m=viewMatrix*w; vZ=-m.z; gl_Position=projectionMatrix*m; }`;
export const layerF = common + /* glsl */`varying vec2 vUv; varying vec3 vP; varying float vZ; uniform sampler2D uTex; uniform float uOp,uGain,uLit,uSpread; uniform vec3 uNor; uniform vec4 uRev; uniform vec4 uBox; uniform float uDim;
void main(){ vec4 c=texture2D(uTex,vUv,bias(vZ)); float a=c.a; vec3 rgb=lin(c.rgb);
 if(uRev.w>0.){ vec2 px=vec2((vUv.x-uBox.x)/(1.-2.*uBox.x)*uBox.z,(1.-(vUv.y-uBox.y)/(1.-2.*uBox.y))*uBox.w); float ln=floor((px.y-uRev.z)/uRev.w); float on=ln<uRev.x-.5?1.:ln>uRev.x+.5?0.:1.-smoothstep(-2.,3.,px.x-uRev.y); float k=mix(uDim,1.,on); rgb*=k; a*=mix(1.,k,step(uDim,.001)); }
 vec3 H=heroLight(vP,uNor)*uLit; vec3 v=normalize(uCam-vP), hd=normalize(normalize(uHero-vP)+v); float sp=pow(max(0.,dot(hd,uNor)),90.)*uHeroI*.5/(1.+dot(uHero-vP,uHero-vP));
 rgb=rgb*uGain*(1.+H*5.)+a*(H*.045+GREEN*sp*uLit*.8); float o=uOp*smoothstep(.05,.5,vZ); gl_FragColor=vec4(rgb*o,a*o); if(gl_FragColor.a<uCut) discard; }`;
export const plateF = common + /* glsl */`varying vec2 vUv; varying vec3 vP; varying float vZ; uniform vec2 uSize; uniform float uOp,uR,uSoft; uniform vec3 uNor;
void main(){ vec2 p=(vUv-.5)*(uSize+.6), q=abs(p)-uSize*.5+uR; float d=length(max(q,0.))+min(max(q.x,q.y),0.)-uR; float w=fwidth(d)+uSoft; float a=1.-smoothstep(-w,w,d); float e=smoothstep(w*1.2+.007,0.,abs(d+.004));
 vec3 v=normalize(vP-uCam), r=reflect(v,uNor); float sh=smoothstep(.5,0.,abs(r.x*.8+r.y*.5-.18))*.012; vec3 c=vec3(.0012)+IVORY*(e*(.045+.13*vUv.y)+sh)+heroLight(vP,uNor)*(.05+e*.5); gl_FragColor=vec4(c*a,a)*uOp; if(gl_FragColor.a<uCut) discard; }`;
// loose memories: instanced quads that sample one atlas, slightly curled
export const fragV = /* glsl */`attribute vec4 aUv; attribute vec4 aCol; varying vec2 vUv; varying vec4 vCol; varying vec3 vP,vN; varying float vZ,vK;
void main(){ vK=fract(aCol.w); vUv=aUv.xy+uv*aUv.zw; vec3 p=position; float c=(aCol.w>=1.?.22:.04); p.z+=c*(p.x*p.x*2.-p.y*p.y*.8+p.x*p.y); vec4 w=instanceMatrix*vec4(p,1.); vec3 n=normalize(vec3(-4.*c*p.x,1.6*c*p.y,1.)); vN=normalize(mat3(instanceMatrix)*n); vP=w.xyz; vCol=aCol; vec4 m=viewMatrix*w; vZ=-m.z; gl_Position=projectionMatrix*m; }`;
export const fragF = common + /* glsl */`varying vec2 vUv; varying vec4 vCol; varying vec3 vP,vN; varying float vZ,vK; uniform sampler2D uTex; uniform float uFog,uAll;
void main(){ vec4 c=texture2D(uTex,vUv,bias(vZ)); if(c.a<.004) discard; vec3 rgb=lin(min(c.rgb/c.a,1.))*c.a; vec3 V=normalize(uCam-vP), N=normalize(vN); float key=.30+.70*pow(abs(dot(N,normalize(vec3(-.35,.75,.45)))),1.5);
 float f=exp(-vZ*uFog)*(vCol.w>=1.?smoothstep(.12,.7,vZ):smoothstep(1.2,3.2,vZ))*uAll*vK/.99; rgb*=vCol.rgb*key; rgb+=heroLight(vP,N)*c.rgb*1.3; gl_FragColor=vec4(rgb*f,c.a*f); if(gl_FragColor.a<uCut) discard; }`;
export const candV = /* glsl */`attribute vec4 aCol; varying vec4 vCol; varying vec3 vP,vN,vL; varying float vZ; void main(){ vCol=aCol; vL=position; vec4 w=instanceMatrix*vec4(position,1.); vP=w.xyz; mat3 m3=mat3(instanceMatrix); vN=normalize(m3*(normal/vec3(dot(m3[0],m3[0]),dot(m3[1],m3[1]),dot(m3[2],m3[2])))); vec4 m=viewMatrix*w; vZ=-m.z; gl_Position=projectionMatrix*m; }`;
export const candF = common + env + /* glsl */`varying vec4 vCol; varying vec3 vP,vN,vL; varying float vZ; uniform float uFog,uAll;
void main(){ vec3 N=normalize(vN), W=normalize(vP-uCam); float ndv=clamp(-dot(N,W),0.,1.), fr=pow(1.-ndv,3.); float key=max(0.,dot(N,normalize(vec3(-.45,.8,.35)))), fill=max(0.,dot(N,normalize(vec3(.8,-.1,.5))));
 vec3 c=IVORY*(vCol.r*(.03+.62*key+.10*fill)+env(reflect(W,N))*(.05+.55*fr)*(.4+vCol.r))+heroLight(vP,N)*(.35+vCol.r); float f=exp(-vZ*uFog)*smoothstep(.15,.8,vZ)*uAll*vCol.w; gl_FragColor=vec4(c*f,1.); }`;
export const cardV = /* glsl */`attribute vec4 aUv; attribute vec3 aId; varying vec2 vUv; varying vec3 vP,vId; varying float vZ; void main(){ vUv=aUv.xy+uv*aUv.zw; vId=aId; vec4 w=instanceMatrix*vec4(position,1.); vP=w.xyz; vec4 m=viewMatrix*w; vZ=-m.z; gl_Position=projectionMatrix*m; }`;
export const cardF = common + /* glsl */`varying vec2 vUv; varying vec3 vP,vId; varying float vZ; uniform sampler2D uTex; uniform float uWave,uBack,uLift,uPulse,uFade;
void main(){ vec4 c=texture2D(uTex,vUv,bias(vZ)-.35); float r=length(vId.xy); float edge=r+3.*vId.z; float on=smoothstep(uWave,uWave-5.,edge)*(1.-smoothstep(uBack-9.,uBack,edge)); float crest=.55*exp(-pow((r-uPulse)/5.,2.))+exp(-pow((edge-uWave+3.)/3.2,2.))+exp(-pow((edge-uBack+5.)/4.5,2.))*.6;
 vec3 rgb=lin(c.rgb); float fog=exp(-max(0.,vZ-34.)*.012); vec3 h=heroLight(vP,vec3(0,1,0)); rgb=rgb*(on*(1.4+uLift)+crest*(2.2+uLift*1.4))*fog+c.a*(h*.05+GREEN*crest*.035*fog)+rgb*h*2.; gl_FragColor=uFade*vec4(rgb,c.a*max(on,max(crest*.8,min(1.,uHeroI*.6/(1.+r*r*.6))))); if(gl_FragColor.a<uCut) discard; }`;
/* Each frame is the average of N sub-frames. A sub-frame stands for a small patch of lens and a small slice of time, so it is softened by exactly
   that patch and slice before it is added: otherwise the gaps between sub-frames show up as steps and combs. Alpha .5 marks the hero, which has its own screen motion. */
const span = /* glsl */`precision highp float; varying vec2 vUv; uniform sampler2D t,d; uniform vec2 res,vHero; uniform float near,far,focus,ap; uniform mat4 re;
  float hz(vec2 u){ return texture2D(d,u).r; }
  float lin(float z){ return near*far/(far-z*(far-near)); }
  vec3 spanAt(vec2 u){ float z=hz(u); if(z>=.99999) return vec3(0.); float l=lin(z), r=ap*abs(l-focus)/l; vec2 v;
    if(abs(texture2D(t,u).a-.5)<.1) v=vHero; else { vec4 q=re*vec4(u*2.-1.,z*2.-1.,1.); v=(q.xy/q.w-(u*2.-1.))*.5*res; } v*=1.35; float m=length(v); if(m>MAXV) v*=MAXV/m; return vec3(min(r,MAXR),v); }`;
const taps = /* glsl */`precision highp float; varying vec2 vUv; uniform sampler2D t,m; uniform vec2 res; vec3 spanAt(vec2 u){ return texture2D(m,u).xyz; }`;
export const soften = {
  span: span + `void main(){ gl_FragColor=vec4(spanAt(vUv),1.); }`,
  tile: taps + `uniform vec2 cell; void main(){ vec3 q=vec3(0.); for(int j=0;j<4;j++) for(int i=0;i<4;i++){ vec3 s=spanAt(vUv+(vec2(float(i),float(j))-1.5)*.25*cell); q.x=max(q.x,s.x); if(dot(s.yz,s.yz)>dot(q.yz,q.yz)) q.yz=s.yz; } gl_FragColor=vec4(q,1.); }`,
  grow: `precision highp float; varying vec2 vUv; uniform sampler2D t; uniform vec2 cell; void main(){ vec3 m=vec3(0.); for(int j=-1;j<2;j++) for(int i=-1;i<2;i++){ vec3 s=texture2D(t,vUv+vec2(float(i),float(j))*cell).xyz; m.x=max(m.x,s.x); if(dot(s.yz,s.yz)>dot(m.yz,m.yz)) m.yz=s.yz; } gl_FragColor=vec4(m,1.); }`,
  add: taps + `uniform sampler2D g; uniform float k;
  void main(){ vec3 gm=texture2D(g,vUv).xyz; vec4 c0=texture2D(t,vUv); float mv=length(gm.yz); vec3 o=min(c0.rgb,vec3(24.)); if(gm.x+mv*.5<.5){ gl_FragColor=vec4(o*k,1.); return; }
    vec3 s0=spanAt(vUv); vec3 sum=vec3(0.), rest=vec3(0.); float w=0., rw=0., R=gm.x+.8, big=R*(R+mv);
    for(int i=0;i<TAPS;i++){ float a=(float(i)+.5)/float(TAPS), th=float(i)*2.39996; vec2 p=vec2(cos(th),sin(th))*sqrt(a)*R+gm.yz*(fract(float(i)*.61803+.5)-.5); vec2 u=vUv+p/res; vec3 c=min(texture2D(t,u).rgb,vec3(24.)); vec3 s=spanAt(u);
      float sv=dot(s.yz,s.yz); vec2 q=p; if(sv>.01) q-=s.yz*clamp(dot(p,s.yz)/sv,-.5,.5); float r=s.x+.8, cov=smoothstep(r+.5,r-.5,length(q)); float e=cov*min(big/(r*(r+sqrt(sv))),4.); sum+=c*e; w+=e; rest+=c*(1.-cov); rw+=1.-cov; }
    float n=float(TAPS); sum/=n; w/=n; float own=smoothstep(.5,1.6,s0.x+.5*length(s0.yz)); vec3 fill=mix(o,rw>0.?rest/rw:o,own); gl_FragColor=vec4((w<1.?sum+fill*(1.-w):sum/w)*k,1.); }`
};
for (const k of ['span', 'add']) soften[k] = '#define TAPS 14\n#define MAXR 14.\n#define MAXV 36.\n' + soften[k];

export const post = {
  v: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  add: `precision highp float; varying vec2 vUv; uniform sampler2D t; uniform float k; void main(){ gl_FragColor=vec4(min(texture2D(t,vUv).rgb,vec3(24.))*k,1.); }`,
  down: `precision highp float; varying vec2 vUv; uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=texture2D(t,vUv).rgb*4.; c+=texture2D(t,vUv+px*vec2(1,1)).rgb+texture2D(t,vUv+px*vec2(-1,1)).rgb+texture2D(t,vUv+px*vec2(1,-1)).rgb+texture2D(t,vUv+px*vec2(-1,-1)).rgb; gl_FragColor=vec4(c/8.,1.); }`,
  up: `precision highp float; varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float k; void main(){ vec3 c=vec3(0.); c+=texture2D(t,vUv+px*vec2(-2,0)).rgb+texture2D(t,vUv+px*vec2(2,0)).rgb+texture2D(t,vUv+px*vec2(0,2)).rgb+texture2D(t,vUv+px*vec2(0,-2)).rgb; c+=2.*(texture2D(t,vUv+px*vec2(-1,1)).rgb+texture2D(t,vUv+px*vec2(1,1)).rgb+texture2D(t,vUv+px*vec2(1,-1)).rgb+texture2D(t,vUv+px*vec2(-1,-1)).rgb); gl_FragColor=vec4(c/12.*k,1.); }`,
  // grade: warm the app's cool white to ivory, soft shoulder, vignette, fine grain (also stops banding in the blacks)
  out: `precision highp float; varying vec2 vUv; uniform sampler2D t,b,ov; uniform vec2 res,dir; uniform float seed,bloom,scrimT,scrimB,scrimL,vig;
  float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33+seed); return fract((q.x+q.y)*q.z); }
  vec3 enc(vec3 c){ return mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c)); }
  void main(){ vec3 c=vec3(0.); if(dot(dir,dir)>0.){ for(int i=0;i<9;i++) c+=texture2D(t,vUv+dir*(float(i)-4.)/9.).rgb; c/=9.; } else c=texture2D(t,vUv).rgb;
   c+=texture2D(b,vUv).rgb*bloom; c*=vec3(1.03,.985,.90); vec2 q=(vUv-.5)*vec2(min(1.,res.x/res.y*1.25),min(1.,res.y/res.x*1.25)); c*=1.-vig*smoothstep(.18,.72,length(q));
   c*=1.-scrimT*smoothstep(.62,.80,vUv.y); c*=1.-scrimB*smoothstep(.40,.12,vUv.y); c*=1.-scrimL*smoothstep(.31,.22,vUv.y);
   vec4 o=texture2D(ov,vUv); if(o.a>.002){ vec3 q2=o.rgb/o.a; o.rgb=mix(q2/12.92,pow((q2+.055)/1.055,vec3(2.4)),step(.04045,q2))*o.a; } c=c*(1.-o.a); c+=vec3(.0011,.0010,.0009);
   float mx=max(c.r,max(c.g,c.b)); if(mx>.6){ float m2=1.-exp(-(mx-.6)/.55)*.4; vec3 hue=c*(m2/mx); c=mix(hue,min(vec3(1.),c),.10); c=mix(c,vec3(m2),smoothstep(1.4,7.,mx)*.55); } c+=o.rgb; c=enc(clamp(c,0.,1.)); float g=h(gl_FragCoord.xy)+h(gl_FragCoord.yx+71.)-1.; c+=g*(.010+.012*(1.-c.g)*step(.0,1.)*.5); gl_FragColor=vec4(c,1.); }`
};
