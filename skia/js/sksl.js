/* Everything you see is worked out in SkSL, Skia's own shader language. fsCandy is the interesting one.
   Skia draws flat shapes: it has no depth buffer and no vertex shaders. So an outline is a Skia path, and the
   shader inside it finds the spot on the candy by itself: which way does this dot look, and where does it hit?
   Three pictures are drawn first with the same shaders: as the lamp sees the scene (shadows), from straight
   above (soft shade in corners), and how near everything is to the eye (what hides what, and the blur). */
import { CORE, TH, R1, FLOOR, EDGE, TRAY } from './shared.js';
export const RINGS = 192; // rings along the rope
export const SPAN = 1.08,
  SHN = 1024,
  TOPW = 512,
  TOPH = 1024;
const L0 = Math.hypot(0.55, 0.72, 0.52),
  L = [-0.55 / L0, 0.72 / L0, 0.52 / L0];
export const LDIR = L,
  LC = [0, -0.4, -1.0];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  nrm = (a) => {
    const l = Math.hypot(...a);
    return a.map((x) => x / l);
  };
export const LX = nrm(cross([0, 1, 0], L)),
  LY = cross(L, LX);
const v3 = (a) => `float3(${a.map((x) => x.toFixed(6)).join(',')})`,
  f = (x) => {
    const s = String(+x.toFixed(6)),
      t = /[.e]/.test(s) ? s : s + '.';
    return x < 0 ? `(${t})` : t;
  };

/* which way a dot looks: through the camera, down the light, or straight down */
const RAY = {
  cam: `uniform float2 uRes; uniform float4 uPr; uniform float3 uCam,uX,uY,uZ;
void ray(float2 p,out float3 o,out float3 d){ o=uCam; d=normalize(uX*((p.x/uRes.x*2.-1.-uPr.z)*uPr.x)+uY*((1.-p.y/uRes.y*2.-uPr.w)*uPr.y)-uZ); }
`,
  sun: `void ray(float2 p,out float3 o,out float3 d){ float2 s=(p/${f(SHN)}*2.-1.)*5.2; d=-${v3(L)}; o=${v3(LC)}+${v3(LX)}*s.x-${v3(LY)}*s.y-d*11.; }
`,
  top: `void ray(float2 p,out float3 o,out float3 d){ o=float3((p.x/${f(TOPW)}*2.-1.)*3.2,8.,(p.y/${f(TOPH)}*2.-1.)*6.4-1.6); d=float3(0.,-1.,0.); }
`,
};
/* a height or a nearness is kept as three ramps laid end to end: 765 steps in plain 8-bit colour.
   With the blend mode Lighten the greater one always wins, which is all a depth buffer does */
const ENC = `float4 enc(float v){ return float4(clamp(v*3.-float3(0.,1.,2.),0.,1.),1.); }
float dec(float4 c){ return (c.r+c.g+c.b)/3.; }
const float SY=${L[1].toFixed(6)};
`;
const NOISE = `uniform shader uN,uNa;
float4 nz(float2 p){ float2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return float4(uN.eval(i+f+.5).rgb,0.); }
float nza(float2 p){ float2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return uNa.eval(i+f+.5).r; }
`;
const LIGHT = `uniform float uFr; uniform float3 uTaps; uniform float3 uK,uK2; uniform float uSoft; uniform shader uSh,uTop;                  // uTaps: samples for marching, shadow, corner shade. Fewer while things fly
float ign(float2 p){ p+=uFr*5.588238; return fract(52.9829189*fract(dot(p,float2(.06711056,.00583715)))); }              // sampling noise shifts every frame, so the eye averages it away
const float3 uL=${v3(L)};
const float3 SUN=float3(1.4,1.316,1.19), SKY=float3(.80,.89,.95), GND=float3(.88,.84,.77);
float box(float3 d,float3 K,float2 sz,float e){ float a=dot(d,K); if(a<=.02) return 0.; float q=inversesqrt(K.x*K.x+K.z*K.z);         // a softbox seen in direction d
  float2 p=abs(float2(d.x*K.z-d.z*K.x,d.y-a*K.y)*q/a); float2 s=smoothstep(sz+e,sz-e,p); return s.x*s.y; }
float3 env(float3 d,float ro){ float3 c=mix(GND*.30,SKY*.42,smoothstep(-.35-ro,.45+ro,d.y)); float k=1./(1.+ro*ro*90.);              // dim room with a few small bright windows: crisp highlights, no milky veil
  c+=float3(1.,.96,.9)*17.*k*box(d,uL,float2(.20,.30),.012+ro);
  c+=float3(1.,.985,.96)*7.*k*(box(d,uK,float2(.055,.10),.008+ro)+box(d,uK2,float2(.022,.10),.008+ro));
  c+=float3(1.,.97,.92)*12.*k*box(d,normalize(float3(-.62,.02,.78)),float2(.055,.62),.015+ro);
  c+=float3(1.,.98,.95)*11.*k*box(d,normalize(float3(.06,.36,-.93)),float2(.045,.15),.035+ro);
  c+=float3(.92,.97,1.)*9.*k*box(d,normalize(float3(.80,.05,.60)),float2(.035,.55),.015+ro); return c; }
float2 turn(float2 d){ return float2(-.7373689*d.x-.6754904*d.y,.6754904*d.x-.7373689*d.y); }                               // the golden angle
float shadow(float3 w,float3 n,float2 fc){ if(uTaps.y<.5) return 1.; float3 q=w+n*.012, c=q-${v3(LC)}; float2 s=float2(dot(c,${v3(LX)}),-dot(c,${v3(LY)}))/10.4+.5;
  if(min(s.x,s.y)<.01||max(s.x,s.y)>.99) return 1.; float h=(q.y/SY+2.1)/6.2+.0052, a=ign(fc)*6.283, t=0.; float2 d=float2(cos(a),sin(a));
  for(int i=0;i<12;i++){ if(float(i)>=uTaps.y) break; if(i==4&&(t<.001||t>3.999)) return t*.25; float r=sqrt((uTaps.y-float(i)-.5)/uTaps.y)*uSoft;               // the widest first: if those four agree, so do the rest
    float k=dec(uSh.eval((s+r*d)*${f(SHN)})); t+=1.-smoothstep(-.0016,.0016,k-h); d=turn(d); } return t/uTaps.y; }
float topH(float2 xz){ return dec(uTop.eval(float2((xz.x/6.4+.5)*${f(TOPW)},((xz.y+1.6)/12.8+.5)*${f(TOPH)})))*3.4-1.4; }
float occl(float3 w,float3 n,float2 fc){ if(uTaps.z<.5) return 1.; float3 p=w+n*.05; float a=ign(fc+17.)*6.283,o=0.; float2 d=float2(cos(a),sin(a));
  for(int i=0;i<9;i++){ if(float(i)>=uTaps.z) break; float r=.05+.50*(float(i)+.5)/uTaps.z; float h=topH(p.xz+d*r)-p.y; o+=clamp(h/(r+.06)-.05,0.,1.3); d=turn(d); } return exp(-o/uTaps.z*1.55); }
`;
const TONE = `float3 tone(float3 c){ c*=.92; c=c*(1.+c*.10)/(1.+c*.62+c*c*.03); return pow(clamp(c*1.14,0.,1.),float3(1./2.2)); }
`;
/* the last touch: contrast, darker corners, grain. p: place on the page, in dots */
const GRADE = `float3 grade(float3 k,float2 p,float2 res){ k=mix(float3(dot(k,float3(.3,.6,.1))),k,1.10); k=mix(k,k*k*(3.-2.*k),.22); float2 q=p/res-.5; k*=1.-.22*dot(q,q)*1.6; return clamp(k+(fract(sin(dot(p,float2(12.9898,78.233)))*43758.5453)-.5)*.012,0.,1.); }
`;
/* how near things are: uNear/distance, so that far things take few of the 765 steps */
const NEAR = `uniform float uNear; uniform shader uDep;
float least(float2 p){ float2 e=float2(1.,0.); return min(dec(uDep.eval(p)),min(min(dec(uDep.eval(p+e.xy)),dec(uDep.eval(p-e.xy))),min(dec(uDep.eval(p+e.yx)),dec(uDep.eval(p-e.yx))))); }
float most(float2 p){ float2 e=float2(1.5,0.); return max(dec(uDep.eval(p)),max(max(dec(uDep.eval(p+e.xy)),dec(uDep.eval(p-e.xy))),max(dec(uDep.eval(p+e.yx)),dec(uDep.eval(p-e.yx))))); }
bool hidden(float2 fc,float t){ return least(fc)>uNear/t*(1.+.06/t)+.0026; }                                      // only where the neighbours are covered too: soft edges need what is behind them
`;
/* the hand-rolled, not quite round outline */
const LUMP = `float lump(float a,float s){ return 1.+.012*sin(2.*a+s*9.)+.008*sin(3.*a-s*13.)+.003*sin(7.*a+s*17.); }
`;
const TRAYR = `float trayE(float2 xz){ float2 q=abs(xz-float2(${f(TRAY.cx)},${f(TRAY.cz)}))-float2(${f(TRAY.hx - TRAY.rc)},${f(TRAY.hz - TRAY.rc)}); return length(max(q,0.))+min(max(q.x,q.y),0.)-${f(TRAY.rc)}; }
`;

/* the pattern of the sugar. rgb: its colour, a: how milky it is */
const SUGAR = `uniform shader uDoodle; uniform float3 uJacket;
float4 candy(float2 q,float px,out float seam){ float rho=length(q), an=atan(q.y,q.x), fine=smoothstep(.05,.012,px), mid=smoothstep(.16,.05,px);
  // pulled sugar is folded over and over: hair-thin wavy layers, which run as threads along the length
  float bend=nz(q*2.6+4.).r*5., g=nz(float2(dot(q,float2(.8,.6))*26.+bend,dot(q,float2(-.6,.8))*4.)).r, g2=nz(float2(dot(q,float2(.8,.6))*74.+bend*3.,dot(q,float2(-.6,.8))*9.)).g;
  float3 cream=float3(.955,.875,.76)*(1.+.12*(g-.5)*mid+.12*(g2-.5)*fine); float dens=13.*(1.+.8*(g-.5)*mid);
  float4 d=uDoodle.eval((q*float2(1.,-1.)/${f(2 * CORE)}+.5)*512.); float a=smoothstep(.18,.82,d.a)*step(rho,${f(CORE)});
  float3 ink=pow(d.rgb/max(d.a,.02),float3(2.2)); ink*=1.+.22*(g-.5)*mid+.12*(g2-.5)*fine;
  float3 c=mix(cream,ink,a); dens=mix(dens,14.,a); seam=4.*a*(1.-a);
  // jacket: translucent coloured sugar with cream ribs laid into it
  float wob=.012*(nz(float2(an*2.,3.)).r-.5), j=smoothstep(-.012,.012,rho-(${f(CORE)}+.02+wob));
  float st=cos(an*7.), rib=smoothstep(.55,.66,st)*smoothstep(-.012,.012,rho-.865), hair=smoothstep(.06,.0,abs(st-.18))*smoothstep(-.01,.01,rho-.90);
  float3 berry=uJacket*(1.+.35*(g-.5)*mid); float3 jc=mix(berry,float3(.97,.90,.80),max(rib,hair*.85*fine)); float jd=mix(6.5,9.,max(rib,hair*fine));
  c=mix(c,jc,j); dens=mix(dens,jd,j); dens*=mix(1.,.35,smoothstep(.965,.99,rho)); return float4(c,dens); }              // clear glassy outer skin
`;
/* The cross-section is the same all along the log, so it is worked out once per picture and rim colour.
   How milky it is rides in alpha (.4 to 1), so that one lookup brings both */
export const FS_CUT =
  NOISE +
  SUGAR +
  `uniform float uSize; half4 main(float2 p){ float seam; float2 q=(p/uSize*2.-1.)*float2(${f(SPAN)},${f(-SPAN)}); float4 m=candy(q,min(.008,1.6/uSize),seam); float a=.4+.6*m.a/24.; return half4(half3(sqrt(m.rgb*(1.-.10*seam)/1.5))*half(a),half(a)); }`;

const HIT = `struct Hit { float t; float3 n; float3 p; float3 g; float r; float lo; float hi; float phi; float s; float warp; float rate; float seed; float3 X; float3 Y; float3 Z; float miss; };
`; // distance; normal and place in the candy's own frame; place in the scene; radius, ends, twist, share of the rope, warp, twist per length, seed; frame; by how much the line of sight misses the candy
/* a loose piece. uM: half length, twist, share of the rope, twist per length. The untouched log is one, too: uAlong is how the share changes along it */
const ROUND =
  LUMP +
  HIT +
  `float3 rot(float4 q,float3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }
Hit disc(float3 o,float3 d,float3 pos,float4 quat,float4 num,float uR,float uAlong){ Hit H; H.X=rot(quat,float3(1.,0.,0.)); H.Y=rot(quat,float3(0.,1.,0.)); H.Z=cross(H.X,H.Y); float3x3 F=float3x3(H.X,H.Y,H.Z); float3 a=(o-pos)*F, b=d*F; float h=num.x, R=uR, l=1.;
  float A=max(dot(b.xy,b.xy),1e-6), B=dot(a.xy,b.xy), C=dot(a.xy,a.xy), tc=0.; for(int i=0;i<3;i++){ tc=(-B-sqrt(max(B*B-A*(C-R*R),0.)))/A; float2 q=a.xy+b.xy*tc; l=lump(atan(q.y,q.x),num.z+uAlong*clamp(h-a.z-b.z*tc,0.,2.*h)); R=uR*l; }
  float bz=abs(b.z)<1e-5?1e-5:b.z, tf=(-sign(bz)*h-a.z)/bz, t=max(tc,tf), rr=.0714*uR, s=0.; float3 p=a+b*t; l=lump(atan(p.y,p.x),num.z+uAlong*clamp(h-p.z,0.,2.*h)); R=uR*l; if(uAlong>0.&&p.z<0.) rr*=.05;
  float2 q=float2(0.); for(int i=0;i<7;i++){ p=a+b*t; q=float2(length(p.xy)-R,abs(p.z)-h)+rr; if(min(q.x,q.y)<=0.) break; s=length(q)-rr; if(s<.0004) break; t+=s; }      // the rims are rounded: from the sharp edge a few steps further in
  float2 m=min(q.x,q.y)>0.?normalize(q):float2(step(q.y,q.x),step(q.x,q.y)); H.n=normalize(float3(p.xy/max(length(p.xy),1e-4)*m.x,sign(p.z)*m.y+(m.x+m.y<.5?1.:0.))); H.t=t; H.miss=max(0.,min(q.x,q.y)>0.?length(q)-rr:max(q.x,q.y)-rr); p.xy/=max(1.,length(p.xy)/R); p.z=clamp(p.z,-h,h);
  H.p=float3(p.xy/l,p.z); H.g=o+d*H.t; H.r=uR; H.lo=uAlong>0.?-50.:-h; H.hi=h; H.phi=num.y+num.w*p.z; H.s=num.z+uAlong*(h-p.z); H.warp=1.; H.rate=num.w; H.seed=H.s*571.; return H; }
`;
const PIECE =
  ROUND +
  `uniform float3 uPos; uniform float4 uQ,uM; uniform float uR,uAlong; Hit find(float3 o,float3 d,float t0){ return disc(o,d,uPos,uQ,uM,uR,uAlong); }
`;
/* all the pieces at once, for the maps: a small picture holds place, turn, length and share of each, one column a piece. Which piece a dot
   belongs to rides in the corners of the triangles, like the crumbs' distance */
const PILE =
  ROUND +
  `uniform shader uPile; float3 num(float k,float row){ return uPile.eval(float2(k+.5,row+.5)).rgb; }
Hit find(float3 o,float3 d,float k){ float3 w=num(k,3.); return disc(o,d,num(k,0.)+num(k,1.),float4(num(k,2.),w.x),float4(w.y,0.,w.z,0.),${f(R1)},0.); }
`;
/* the log and the rope: its middle line, thickness and twist come from rope.js in a small picture, one column per step along z. uEnds: front z, back z, columns */
const ROPE = (eps) =>
  LUMP +
  HIT +
  `uniform shader uRope; uniform float3 uEnds;
float3 row(float z,float k){ return uRope.eval(float2(clamp((uEnds.x-z)/(uEnds.x-uEnds.y),0.,1.)*(uEnds.z-1.)+.5,k+.5)).rgb; }
Hit find(float3 o,float3 d,float t0){ Hit H; float e=(uEnds.x-uEnds.y)/uEnds.z*1.5, z=uEnds.x, l=1., side=0., end=0.; float3 cf=row(z,0.), gf=row(z,3.), Zf=float3(gf.xy,sqrt(1.-dot(gf.xy,gf.xy))), c=cf; float t=t0, best=9., bt=t0, bz=z, bs=0., be=0.;
  for(int i=0;i<30;i++){ float3 p=o+d*t; if(i==0) z=min(p.z,uEnds.x); c=row(z,0.); float3 g=row(z,3.), w=p-float3(c.xy,z), T=float3(g.xy,sqrt(1.-dot(g.xy,g.xy))); z=min(z+dot(w,T)*T.z,uEnds.x); c=row(z,0.); w=p-float3(c.xy,z); w-=T*dot(w,T);
    l=lump(atan(w.y,w.x),g.z); side=length(w)-c.z*l; end=dot(p-float3(cf.xy,uEnds.x),Zf); float rr=.066*c.z, qx=side+rr, qy=end+rr, s=min(qx,qy)>0.?length(float2(qx,qy))-rr:max(side,end); if(s<best){ best=s; bt=t; bz=z; bs=side; be=end; } t+=s*(end>side?1.:.86); if(s<${f(eps)}||p.z<uEnds.y-.3||p.y<${f(FLOOR)}||t>60.) break; }
  t=bt; z=bz; c=row(z,0.); side=bs; end=be;                                                                      // a dot on the very edge just misses: it takes the spot it came closest to
  float2 q=float2(side,end)+.066*c.z; bool round=min(q.x,q.y)>0., cap=!round&&end>side&&dot(d,Zf)<0.; if(cap){ t=dot(float3(cf.xy,uEnds.x)-o,Zf)/dot(d,Zf); z=uEnds.x; c=cf; } float3 c1=row(z-e,0.), c2=row(z+e,0.); float den=min(z+e,uEnds.x)-(z-e);
  H.Z=cap?Zf:normalize(float3((c2.xy-c1.xy)/den,1.)); H.X=normalize(cross(float3(0.,1.,0.),H.Z)); H.Y=cross(H.Z,H.X); H.g=o+d*t; H.t=t; float3 w=H.g-float3(c.xy,z); float2 p=float2(dot(w,H.X),dot(w,H.Y));
  float3 m=row(z,1.), m2=row(z,2.); l=lump(atan(p.y,p.x),m.y); p/=l; float rho=length(p)/c.z;
  if(cap){ H.n=float3(0.,0.,1.); H.p=float3(p,0.); }
  else { float2 k=round?normalize(q):float2(1.,0.); H.n=normalize(float3(p/max(length(p),1e-4)*k.x,k.y-(c2.z-c1.z)/den*k.x)); H.p=float3(p/max(rho,1.),-m2.y); }      // the rim is rounded
  H.miss=0.; H.r=c.z; H.lo=-50.; H.hi=0.; H.phi=m.x; H.s=m.y; H.warp=m.z; H.rate=m2.x; H.seed=m.y*571.; return H; }
`;
const NEARBY = `max(0.,dot(float3(0.,.8,-1.2)-o,d)-4.5)`; // no part of the log or rope that can be seen lies closer
/* below the tray's rim only what is seen through its opening counts */
const LIP =
  TRAYR +
  `float open(float3 o,float3 d,float t,float w){ float y=${f(FLOOR + TRAY.lip - 0.04)}, k=(y-o.y)/d.y; if(d.y>-.02||k>t||trayE((o+d*t).xz)>.12) return 1.;
  float e=trayE((o+d*k).xz), m=(e-trayE((o+d*(k+.05/d.y)).xz))/.05; return smoothstep(-w,w,(.062-e)/sqrt(1.+m*m)-.045); }      // how far the line of sight clears the round lip
`;
const SUNH = '(H.g.y/SY+2.1)/6.2',
  TOPV = '(H.g.y+1.4)/3.4';
const SHAPE = { rope: ROPE(0.005), piece: PIECE, pile: PILE },
  WHO = `float k=floor(q.x/8192.); q.x-=k*8192.;`;
export const fsHeight = (part, ray) =>
  ENC +
  RAY[ray] +
  SHAPE[part] +
  `half4 main(float2 q){ ${part === 'pile' ? WHO : ''} float3 o,d; ray(q,o,d); Hit H=find(o,d,${part === 'pile' ? 'k' : ray === 'sun' ? '2.' : '4.'}); ${part === 'pile' ? 'if(H.miss>.006) return half4(0.);' : ''} return half4(enc(${ray === 'sun' ? SUNH : TOPV})); }`;
export const fsNear = (part) =>
  RAY.cam +
  `uniform float uNear; ${part === 'pile' ? '' : 'uniform shader uMask;'}
` +
  ENC +
  SHAPE[part] +
  LIP +
  `half4 main(float2 q){ ${part === 'pile' ? WHO : 'if(uMask.eval(q).r<.5) return half4(0.);'} float3 o,d; ray(q,o,d); Hit H=find(o,d,${part === 'pile' ? 'k' : part === 'rope' ? NEARBY : '0.'}); ${part === 'pile' ? 'if(H.miss>H.t*uPr.y/uRes.y) return half4(0.);' : ''} return half4(enc(${part === 'rope' ? '1.' : 'step(.5,open(o,d,H.t,.004))'}*uNear/H.t)); }`;
/* The candy itself. The pattern is extruded along the axis, so a view ray is refracted at the surface and marched
   a short way through it: depth, bleeding edges and the clear outer coat all come from that. Units are radii, so
   the log, the pieces and the buttons share one look. part: 'rope', 'piece', or 'prop' for a button */
export const fsCandy = (part) =>
  RAY.cam +
  ENC +
  NOISE +
  LIGHT +
  TONE +
  (part === 'prop' ? GRADE + 'uniform float2 uAll;\n' : NEAR) +
  (part === 'rope' ? ROPE(0.0006) : PIECE + (part === 'piece' ? LIP : '')) +
  `
uniform float uWarp,uDull,uSize; uniform float3 uJacket; uniform shader uCut,uSoftPic;
float4 cut(float2 q,float lod){ float at=lod<.5?0.:uSize, S=uSize*exp2(-lod); float2 u=clamp((q*float2(1.,-1.)/${f(2 * SPAN)}+.5)*S,1.,S-1.); float4 c=uCut.eval(float2(at,lod<.5?0.:uSize*(1.-exp2(1.-lod)))+u); c.rgb/=max(c.a,.1); return float4(c.rgb*c.rgb*1.5,(c.a-.4)/.6*24.); }
float exitD(float3 p,float3 d,float lo,float hi){ float a=dot(d.xy,d.xy)+1e-5,b=dot(p.xy,d.xy),c=dot(p.xy,p.xy)-1.; float t=(-b+sqrt(max(b*b-a*c,0.)))/a; float z=((d.z>0.?hi:lo)-p.z)/(abs(d.z)<1e-4?1e-4:d.z); return max(0.,min(t,z)); }
${part === 'prop' ? '' : 'uniform shader uMask;'}
half4 main(float2 fc){ ${part === 'rope' ? 'float cov=uMask.eval(fc).r; if(cov<=0.) return half4(0.);' : part === 'piece' ? 'float cov=uAlong>0.?uMask.eval(fc).r:1.; if(cov<=0.) return half4(0.);' : ''} float3 o,d; ray(fc,o,d); Hit H=find(o,d,${part === 'rope' ? `max(${NEARBY},uNear/max(most(fc),.01)*.985-.03)` : '0.'});
  ${part === 'prop' ? '' : `if(hidden(fc,H.t${part === 'rope' ? '-.15' : ''})) return half4(0.);`} ${part === 'piece' ? 'float see=open(o,d,H.t,H.t*2.*uPr.y/uRes.y); if(see<=0.) return half4(0.); see*=cov;' : ''}
  float3 vW=H.g; float3x3 F=float3x3(H.X,H.Y,H.Z); float r=H.r, lo=H.lo/r, hi=H.hi/r; float3 p=H.p/r, v=-d*F, n=H.n, l=uL*F, N=F*n;
  float px=H.t*2.*uPr.y/uRes.y/r/clamp(dot(n,v),.12,1.);
  // undo the twist, add the hand-made warp (different along the length, so per piece)
  float cs=cos(H.phi), sn=sin(H.phi); float2x2 T=float2x2(cs,-sn,sn,cs); float ms=H.s*205., amp=H.warp*uWarp;
  float2 q0=T*p.xy; float edge=1.-smoothstep(.55,1.,length(q0)); float2 wb=q0*5.+float2(-ms*.05,ms*.08);
  float2 wv=(nz(q0*1.25+float2(ms*.13,-ms*.08)+9.).rg-.5)*.24*amp*(.25+.75*edge)+(float2(nz(wb).b,nza(wb))-.5)*.030*amp;
  float face=smoothstep(.55,.92,abs(n.z)), rho=length(p.xy), fine=smoothstep(.05,.012,px), mid=smoothstep(.16,.05,px);
  // cut faces are fractured sugar, the side is smooth with drawn-out ridges
  float4 b1=float4(.5),b2=float4(.5); float2 fb=float2(0.),sideB=float2(0.); float chip=0.;
  if(face>0.){ b1=nz(q0*7.+H.seed); b2=nz(q0*31.+H.seed*1.7); float4 b3=nz(q0*90.); float2 cc=float2(cos(H.seed),sin(H.seed))*1.25, dc=q0-cc; float rip=cos(length(dc)*34.+b1.r*5.);
    fb=(b1.rg-.5)*.11+(b2.rg-.5)*.012*mid+(b3.rg-.5)*.006*fine+normalize(dc)*rip*.022;
    // different sugars break at slightly different heights: a faint relief along the drawing
    float e=.014*128.; float2 dq=((q0+wv)*float2(1.,-1.)/${f(2 * CORE)}+.5)*128.; float d0=uSoftPic.eval(dq).a; float2 rel=float2(uSoftPic.eval(dq+float2(e,0.)).a-d0,uSoftPic.eval(dq-float2(0.,e)).a-d0); fb-=rel*.32*step(length(q0),${f(CORE)}); }
  float an=atan(q0.y,q0.x);
  if(face>0.&&rho>.80){ float cn=nz(float2(an*5.,H.seed)).r*nz(float2(an*13.,H.seed+7.)).g; chip=face*smoothstep(0.,.025,rho-(1.0-.17*cn*cn-.018)); }
  if(face<1.) sideB=float2((nz(float2(an*22.,p.z*.8)).r-.5)*.10*mid+(nz(float2(an*60.,p.z*1.7+5.)).r-.5)*.09*fine,(nz(float2(an*4.,p.z*2.4)).g-.5)*.07);
  float3 nb=n; float2 fw=fb*T; nb.xy+=(fw+p.xy*.20)*face; float3 tg=float3(-p.y,p.x,0.)/max(rho,.01); nb+=(tg*sideB.x+float3(0.,0.,sideB.y))*(1.-face); nb+=chip*(float3(p.xy,0.)*.7+float3(b2.b-.5,b2.r-.5,0.)*.9);
  nb=normalize(nb); float nv=dot(nb,v); if(nv<.03) nb=normalize(nb+v*(.05-nv)); nv=clamp(dot(nb,v),0.02,1.); float3 Nb=F*nb;
  float ao=occl(vW,N,fc), sh=shadow(vW,N,fc), ndl=dot(nb,l), wrap=clamp(ndl*.62+.38,0.,1.);
  // march
  float3 rd=refract(-v,nb,1./1.47), p0=p-n*.004; float tot=min(exitD(p0,rd,lo,hi),1.25); float3 sum=float3(0.),Tr=float3(1.); float t0=0.; float3 amb=mix(GND*.62,SKY,smoothstep(-1.,.9,Nb.y))*ao*.86;
  float jit=.28+.44*ign(fc+5.), lod=clamp(floor(max(0.,log2(px*uSize/${f(2 * SPAN)})-.5)+ign(fc+31.)),0.,5.);
  for(int i=0;i<9;i++){ if(float(i)>=uTaps.x) break; float t1=tot*pow(float(i+1)/uTaps.x,2.1), ds=t1-t0; float3 pp=p0+rd*(t0+ds*jit); t0=t1; float an2=H.rate*r*(pp.z-p.z); float2 q=T*pp.xy; q+=float2(-q.y,q.x)*-an2;
    float4 m=cut(q+wv,lod); float3 ext=m.a*(1.+2.6*(1.-m.rgb)*(1.-m.rgb)), a=1.-exp(-ext*ds); float ex=exitD(pp,l,lo,hi), dep=min(1.-length(pp.xy),min(hi-pp.z,pp.z-lo));
    float3 lit=SUN*mix(.25,1.,sh)*exp(-ex*float3(1.15,2.0,2.5))*mix(wrap,1.,.35)+amb*(.55+.45*exp(-dep*3.)); lit+=SUN*.10*float3(1.,.55,.42)*exp(-ex*.9);      // the last: warm light that wandered through
    sum+=Tr*a*m.rgb*lit; Tr*=1.-a; if(max(Tr.r,max(Tr.g,Tr.b))<.02) break; }
  sum+=Tr*float3(1.0,.93,.86)*mix(.55,1.05,sh)*ao; float3 dry=float3(.98,.88,.84)*(SUN*sh*max(ndl,0.)*.55+amb); sum=mix(sum,dry,chip*.38);
  // tiny trapped air bubbles, only near the surface of a cut face
  float bub=0.; if(face*fine>0.){ float2 bc=q0*24.+H.seed, bi=floor(bc), bf=fract(bc)-.5; float3 bh=uN.eval(bi+.5).rgb; float ba=uNa.eval(bi+.5).r; bub=step(.86,bh.r)*smoothstep(.03,.0,abs(length(bf-(bh.gb-.5)*.6)-.09*ba-.03))*face*fine*step(rho,.93); } sum*=1.-.22*bub;
  // gloss: soft on the cut, wet on the jacket
  float ro=mix(.012,.02+.05*b1.b*b1.b,face)+chip*.3; float3 R=reflect(-v,nb); float fr=.042+.75*pow(1.-nv,5.); float3 spec=env(F*R,ro)*mix(.55,1.,sh)*mix(ao,1.,.3); spec*=1.-uDull*face; sum=sum*(1.-fr)+spec*fr*1.2; sum+=float3(.9)*bub*pow(max(dot(R,l),0.),6.);
  ${part === 'rope' ? 'return half4(half3(tone(sum))*half(cov),half(cov));' : part === 'piece' ? 'return half4(half3(tone(sum))*half(see),half(see));' : 'return half4(half3(grade(tone(sum),fc,uAll)),1.);'} }`;

/* The table: one glazed sheet with a tray, found by walking along the ray through a distance field. x: distance, y: material */
const TABLE =
  TRAYR +
  `float2 tab(float3 p){ float z=p.z-${f(EDGE)}, y=p.y, fl=${f(FLOOR - 0.06)}; float2 q=float2(z+.13,y+.13); float slab=length(max(q,0.))+min(max(q.x,q.y),0.)-.13, flo=y-fl; float d=min(slab,flo); if(slab<.35&&flo<.35&&z>-.05&&y<0.) d=.35-length(max(.35-float2(slab,flo),0.));
  float e=trayE(p.xz), h=y-${f(FLOOR)}; float k=clamp((h+.06)/${f(TRAY.lip)},0.,1.); float2 w=float2(abs(e-mix(.040,.062,k)),max(h-${f(TRAY.lip - 0.045)},-h-.3)); float wall=length(max(w,0.))-mix(.020,.045,k); float t=min(wall,max(h,e-.05)); if(e<.018&&h>-.02){ float2 c=float2(.018-e,h); if(c.x<.16&&c.y<.16) t=min(t,.16-length(.16-c)); }
  return t<d?float2(t,1.+smoothstep(-.006,.006,h-${f(TRAY.lip - 0.055)})):float2(d,0.); }
float walk(float3 o,float3 d,float t0){ if(d.y>-.01) return -1.; float t=max(t0,(o.y-.004)/-d.y); for(int i=0;i<80;i++){ float s=tab(o+d*t).x; t+=s*.95; if(s<.0006*t||t>40.) break; } return t; }
`;
export const FS_TABLETOP =
  ENC +
  RAY.top +
  TABLE +
  `half4 main(float2 q){ float3 o,d; ray(q,o,d); return half4(enc((o.y-walk(o,d,0.)+1.4)/3.4)); }`;
export const FS_TABLENEAR =
  RAY.cam +
  `uniform float uNear;
` +
  ENC +
  TABLE +
  `half4 main(float2 q){ float3 o,d; ray(q,o,d); float t=walk(o,d,0.); return half4(enc(uNear/(t<0.||o.z+d.z*t<-26.?40.:t))); }`;
/* fine: along the edges of the tray one look per dot would give stairs, so scene.js goes over them once more with four, a little apart */
export const fsTable = (fine) =>
  RAY.cam +
  ENC +
  NOISE +
  LIGHT +
  TONE +
  NEAR +
  TABLE +
  `uniform float3 uJacket;
float3 look(float2 fc,float t0){ float3 o,d; ray(fc,o,d); float t=walk(o,d,t0); if(t<0.||t>40.||o.z+d.z*t<-26.) return tone(float3(.80,.95,.91)*1.12); float3 vW=o+d*t, V=-d; float2 e=float2(.002,0.), c0=tab(vW); float k=c0.y; float3 N=float3(0.,1.,0.); if(vW.z>-.1) N=normalize(float3(tab(vW+e.xyy).x,tab(vW+e.yxy).x,tab(vW+e.yyx).x)-c0.x+float3(0.,1e-6,0.));
  float4 a=nz(vW.xz*1.7+3.); float aa=nza(vW.xz*1.7+3.); float4 b=nz(float2(vW.x,vW.z+vW.y)*38.), g=nz(float2(vW.x,vW.z+vW.y)*90.); float sh=shadow(vW,N,fc), ao=occl(vW,N,fc), nl=max(dot(N,uL),0.);
  float3 base=(k<.5?float3(.56,.82,.77):mix(float3(.93,.875,.77),float3(.035,.23,.25),k-1.))*(1.+.035*(a.r-.5)+.03*(g.r-.5));
  // sugar dust, thicker near the cutting edge
  float dz=smoothstep(2.6,.0,abs(vW.z-.7))*smoothstep(2.4,.3,abs(vW.x)); float dust=smoothstep(.80-.16*dz*a.g,.97,b.r*.6+g.g*.5)*(.10+.75*dz)*step(.97,N.y); base=mix(base,float3(.95,.93,.90),dust*.8);
  // light that crossed the candy tints its shadow
  float3 tint=mix(mix(float3(.42),pow(uJacket+.02,float3(.5)),.42),float3(1.),sh), amb=mix(GND*.7,SKY,N.y*.5+.5)*.62*mix(float3(1.,.90,.88),float3(1.),smoothstep(.2,1.,ao))*ao; float3 c=base*(SUN*.95*nl*tint+amb*1.05);
  float3 R=reflect(-V,normalize(N+float3(a.b-.5,0.,aa-.5)*.03)); float fr=.035+.5*pow(1.-max(dot(N,V),0.),5.); c+=env(R,k<.5?.30:.05)*fr*mix(.35,1.,sh)*ao;
  float far=smoothstep(7.,17.,-vW.z+2.)+smoothstep(3.5,9.,abs(vW.x))*.5; c=mix(c,float3(.80,.95,.91)*1.12,clamp(far,0.,1.)*(k<.5?1.:0.)); return tone(c); }
${
  fine
    ? `half4 main(float2 fc){ return half4(half3((look(fc+float2(-.125,-.375),0.)+look(fc+float2(.375,-.125),0.)+look(fc+float2(-.375,.125),0.)+look(fc+float2(.125,.375),0.))*.25),1.); }`
    : `half4 main(float2 fc){ float n=dec(uDep.eval(fc)), m=least(fc); float3 o,d; ray(fc,o,d); float t=walk(o,d,uNear/max(n,.01)*.985-.03);
  if(t>0.&&t<39.&&o.z+d.z*t>-25.9&&m>uNear/t*(1.+.12/t)+.0053&&tab(o+d*uNear/m).x>.06+uNear/(m*m*700.)) return half4(half3(sqrt(uJacket)*.6),1.);                                   // something nearer hides it, and that is not the table itself (its edge, seen along the wall): at most a soft edge lets a trace of it through
  return half4(half3(look(fc,t-.01)),1.); }`
}`;

/* blade: a thin plate at z=0, and the round wooden grip on top. uUp: how high it is held */
const PLATE = `uniform float uUp; float plate(float3 o,float3 d){ return ((o.z>0.?.02:-.02)-o.z)/(abs(d.z)<1e-5?1e-5:d.z); }
`,
  BAR = `uniform float uUp; float bar(float3 o,float3 d){ float2 a=float2(o.y-uUp-1.2,o.z), b=d.yz; float A=max(dot(b,b),1e-6),B=dot(a,b); float t=(-B-sqrt(max(B*B-A*(dot(a,a)-.0169),0.)))/A, x=o.x+d.x*t; return abs(x)>1.05?(sign(x)*1.05-o.x)/d.x:t; }
`;
export const FS_BLADESUN =
  ENC +
  RAY.sun +
  PLATE +
  `half4 main(float2 q){ float3 o,d; ray(q,o,d); float y=o.y+d.y*plate(o,d); return half4(enc((y/SY+2.1)/6.2)); }`;
export const fsKnifeNear = (bar) =>
  RAY.cam +
  `uniform float uNear;
` +
  ENC +
  (bar ? BAR : PLATE) +
  `half4 main(float2 q){ float3 o,d; ray(q,o,d); return half4(enc(uNear/${bar ? 'bar' : 'plate'}(o,d))); }`;
export const FS_BLADE =
  RAY.cam +
  ENC +
  NOISE +
  LIGHT +
  TONE +
  NEAR +
  PLATE +
  `half4 main(float2 fc){ float3 o,d; ray(fc,o,d); float t=plate(o,d); if(hidden(fc,t)) return half4(0.); float3 vO=o+d*t-float3(0.,uUp,0.), V=-d, N=vO.y<.16?normalize(float3(0.,-.12,.99)):float3(0.,0.,1.);
  float br=nz(float2(vO.x*140.,vO.y*3.)).r-.5; float3 n=normalize(N+float3(br*.10+vO.x*.22,(vO.y-.5)*.35,0.)); if(dot(n,V)<0.) n=-n; float3 R=reflect(-V,n); float3 c=(env(R,.10)*.32+mix(GND*.30,SKY*.75,smoothstep(-.5,.7,R.y)))*float3(.80,.83,.86); c*=.9+.25*br; c+=.5*smoothstep(.055,.0,vO.y); c*=mix(.7,1.,smoothstep(0.,.5,vO.y)); return half4(half3(tone(c)),1.); }`;
export const FS_GRIP =
  RAY.cam +
  ENC +
  NOISE +
  LIGHT +
  TONE +
  NEAR +
  BAR +
  `half4 main(float2 fc){ float3 o,d; ray(fc,o,d); float t=bar(o,d); if(hidden(fc,t)) return half4(0.); float3 vO=o+d*t-float3(0.,uUp,0.), V=-d, N=abs(vO.x)>1.0495?float3(sign(vO.x),0.,0.):normalize(float3(0.,vO.y-1.2,vO.z));
  float3 b2=float3(.93,.78,.52)*(1.+.25*(nz(float2(vO.x*3.,vO.y*40.)).r-.5)); float nl=clamp(dot(N,uL)*.7+.3,0.,1.); float3 R=reflect(-V,N); float3 c=b2*(SUN*.55*nl+SKY*.45)+env(R,.12)*(.04+.4*pow(1.-max(dot(N,V),0.),5.)); return half4(half3(tone(c)),1.); }`;

/* The lens: blur by distance. uFoc: distance in focus, opening, near. uBlur: widest blur in dots, samples */
export const FS_LENS =
  ENC +
  GRADE +
  `uniform shader uT,uDep; uniform float2 uRes,uBlur; uniform float3 uFoc;
float coc(float2 p){ return clamp(.5+.5*uFoc.y*(1.-dec(uDep.eval(p))*uFoc.x/uFoc.z),0.,1.); }
half4 main(float2 p){ float3 c=uT.eval(p).rgb; if(uBlur.x>.6){ float cc=abs(coc(p)*2.-1.)*uBlur.x, w=1.; float3 s=c*c; float a=fract(52.9829189*fract(dot(p,float2(.06711056,.00583715))))*6.283; float2 e=float2(cos(a),sin(a));
    for(int i=0;i<20;i++){ if(float(i)>=uBlur.y) break; float r=sqrt((float(i)+.5)/uBlur.y)*uBlur.x; float2 q=clamp(p+e*r,float2(.5),uRes-.5); e=float2(-.7373689*e.x-.6754904*e.y,.6754904*e.x-.7373689*e.y);
      float tc=(coc(q)*2.-1.)*uBlur.x, k=tc>0.?min(abs(tc),cc):abs(tc); if(k>r-1.2){ float3 t=uT.eval(q).rgb; float g=smoothstep(r-1.2,r+1.2,k); s+=t*t*g; w+=g; } }           // background never bleeds over a sharp subject
    c=sqrt(s/w); } return half4(half3(grade(c,p,uRes)),1.); }`;
/* a soft round shade behind a button, so that candy stands off candy. uC: middle and radius */
export const FS_SHADE = `uniform float3 uC; half4 main(float2 p){ float k=1.-smoothstep(.45,1.,length(p-uC.xy)/uC.z); return half4(half3(mix(float3(1.),float3(.42,.36,.38),k*k*.95)),1.); }`;

/* The wrapper: clear film rolled round the log and twisted shut at both ends. Its corners are placed in scene.js and
   drawn as triangles; the same formula is worked out here again for every dot, from its place on the film.
   It is thin, so it bends no light: all there is to see are glints, a little haze and brighter creases. uF: untwisted, thrown off, twist left, time */
export const FS_FILM =
  RAY.cam +
  ENC +
  NOISE +
  LIGHT +
  TONE +
  NEAR +
  `uniform float4 uF; uniform float3 uMid;
float3 at(float2 f){ float a=f.x*6.2831853-3.14159265,t=abs(f.y)*2.34,e=sign(f.y),o=uF.x,q=uF.y; float shut=1.-smoothstep(.25,1.,o),k1=smoothstep(.87,1.56,t),k2=smoothstep(1.62,2.34,t),nk=k1*shut;
  float ple=(sin(a*8.+e*1.3)+.62*sin(a*13.+2.*e)+.45*sin(a*21.+4.))*.42; float r=mix(1.065,.13,nk)+.70*k2*k2*shut*(1.+.10*sin(a*5.+e))+.10*k2*(1.-shut); r*=1.+ple*(nk*mix(.34,.30,k2)+.010); r+=.010*sin(a*3.+f.y*5.)*(1.-k1)+.05*(1.-shut)*sin(a*4.+f.y*3.)*k1;
  float z=e*(t-.42*nk-(ple*.10+.03*sin(a*17.))*k2*shut+.10*sin(o*3.14159)*k1); a+=uF.z*(1.-smoothstep(1.05,1.80,t)); float op=1.-smoothstep(0.,.75,q)*.88, x=sin(a*op)*r/op, y=mix(cos(a)*r,1.065+(cos(a*op)-1.)*r/op,step(.0001,q)); if(q<=.0001) x=sin(a)*r;
  x*=mix(1.,.42,k2*shut); y+=q*q*4.6+.16*q*sin(a*3.+uF.w*9.+f.y*4.); x-=q*q*1.2; z*=1.+.12*q; return uMid+float3(x,max(y,-.985),z); }
half4 main(float2 aF){ float3 vW=at(aF), c0=vW-uCam; float dist=length(c0); float2 pq=float2(dot(c0,uX),dot(c0,uY))/-dot(c0,uZ)/uPr.xy+uPr.zw; if(hidden(float2(pq.x*.5+.5,.5-pq.y*.5)*uRes,dist)) return half4(0.);      // behind the candy
  float3 u=at(aF+float2(.004,0.))-at(aF-float2(.004,0.)),vv=at(aF+float2(0.,.010))-at(aF-float2(0.,.010)); float3 N=normalize(cross(vv,u)+float3(1e-7)), V=normalize(uCam-vW); if(dot(N,V)<0.) N=-N; float2 p=float2(aF.x*6.6,aF.y*2.34);
  // crisp film breaks into small flat facets with a bright crease between them
  float neck=smoothstep(.8,1.3,abs(p.y))*(1.-uF.x); float2 g=p*float2(2.1,mix(1.25,1.0,neck)); g.x+=.35*g.y; g+=(nz(g*.5+3.).rg-.5)*.5; float2 c=floor(g),f=fract(g); float d1=9.,d2=9.; float4 h1=float4(0.);
  for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ float2 k=float2(float(x),float(y)); float2 a2=c+k+.5; float4 h=float4(uN.eval(a2).rgb,0.); float2 r=k+h.xy-f; float d=dot(r,r); if(d<d1){ d2=d1; d1=d; h1=float4(h.rgb,uNa.eval(a2).r); } else if(d<d2) d2=d; }
  float edge=sqrt(d2)-sqrt(d1), crease=smoothstep(.045,.0,edge)*smoothstep(.35,.8,h1.b)*(1.-.75*uF.y)*mix(.5*smoothstep(.35,.65,nz(p*1.3+20.).r),1.,neck); float4 w=nz(p*float2(7.,5.)+h1.zw*9.);
  float3 T=normalize(cross(N,float3(0.,0.,1.))+1e-4),B=cross(N,T); float2 tilt=(h1.zw-.5)*float2(.50,.42)+(w.rg-.5)*.16; N=normalize(N+T*tilt.x+B*tilt.y); float nv=clamp(abs(dot(N,V)),.02,1.),edgeOn=pow(1.-nv,3.); float3 R=reflect(-V,N);
  // two long lamps high on either side of the lens run along the film in broken streaks
  float3 glint=max(env(R,.02)-.45,0.)*(.11+.36*edgeOn); float l1=dot(R,normalize(uK+float3(0.,.55,0.))),l2=dot(R,normalize(uL+float3(0.,.25,0.)));
  glint+=float3(1.,.99,.97)*(smoothstep(.90,.955,l1)*.62+smoothstep(.93,.97,l2)*.42+smoothstep(.55,.95,l1)*.05)*(.35+.65*h1.r)+float3(.9,1.,1.)*crease*(.05+.35*smoothstep(.4,.95,max(l1,l2))); glint=min(glint,float3(mix(.42,3.,neck)));
  float grey=.03+.05*crease+.30*edgeOn+.05*neck; float3 lit=tone(glint*mix(1.,1.7,neck)); float hot=dot(lit,float3(.333)),a=1.-(1.-grey)*(1.-hot),gone=1.-smoothstep(.45,1.,uF.y); float2 rim=float2(uF.y>0.?min(aF.x,1.-aF.x)*length(u)/.008:9.,(1.-abs(aF.y))*length(vv)/.020)/(dist*2.*uPr.y/uRes.y); gone*=clamp(min(rim.x,rim.y)*.6,0.,1.); return half4(half3(float3(.44,.61,.63)*grey*(1.-hot)+lit),half(a))*half(gone); }`;
/* a crumb: one flat colour, unless something nearer covers it. Where it is and how near rides in the numbers of its corners */
export const FS_CRUMB =
  ENC +
  NEAR +
  `uniform float3 uC; half4 main(float2 p){ float2 k=floor(p/8192.); if(hidden(p-k*8192.,uNear*65535./max(k.x*256.+k.y,1.))) return half4(0.); return half4(half3(uC),1.); }`;
