/* All shaders. The candy one is the interesting one: see fsCandy. */
import { CORE, TH, R1 } from './shared.js';
export const RINGS = 192; // rings along the rope

const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
#define CORE ${CORE.toFixed(3)}
`;
/* shared: light, studio environment, shadow and ambient occlusion lookups */
const LIGHT = `
uniform vec3 uCam, uL, uK, uK2;  uniform mat4 uLVP, uTVP; uniform float uSoft, uFocus, uAper; uniform ivec3 uTaps;            // samples for: marching, shadow, corner shade. Fewer while things fly
uniform sampler2DShadow uSh; uniform sampler2D uTop, uNoise;
const vec3 SUN=vec3(1.0,.94,.85)*1.40, SKY=vec3(.80,.89,.95), GND=vec3(.88,.84,.77);
vec4 nz(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return textureLod(uNoise,(i+f+.5)/256.,0.); }
float box(vec3 d, vec3 K, vec2 sz, float e){                      // a softbox seen in direction d
  float a=dot(d,K); if(a<=.02) return 0.; float q=inversesqrt(K.x*K.x+K.z*K.z);
  vec2 p=abs(vec2(d.x*K.z-d.z*K.x,d.y-a*K.y)*q/a); vec2 s=smoothstep(sz+e,sz-e,p); return s.x*s.y; }
vec3 env(vec3 d, float ro){                                       // dim room with a few small bright windows: crisp highlights, no milky veil
  vec3 c=mix(GND*.30,SKY*.42,smoothstep(-.35-ro,.45+ro,d.y)); float k=1./(1.+ro*ro*90.);
  c+=vec3(1.,.96,.9)*17.*k*box(d,uL,vec2(.20,.30),.012+ro);                               // key softbox
  c+=vec3(1.,.985,.96)*7.*k*(box(d,uK,vec2(.055,.10),.008+ro)+box(d,uK2,vec2(.022,.10),.008+ro));  // window that stays up-left of the lens: gives every cut face its gloss
  c+=vec3(1.,.97,.92)*12.*k*box(d,normalize(vec3(-.62,.02,.78)),vec2(.055,.62),.015+ro);  // tall strips, left and right: the line of light on the jacket
  c+=vec3(1.,.98,.95)*11.*k*box(d,normalize(vec3(.06,.36,-.93)),vec2(.045,.15),.035+ro);     // back window: the long line of light on the rope
  c+=vec3(.92,.97,1.)*9.*k*box(d,normalize(vec3(.80,.05,.60)),vec2(.035,.55),.015+ro);
  return c; }
const mat2 GA=mat2(-.7373689,.6754904,-.6754904,-.7373689);          // the golden angle: each sample is turned on from the last
uniform float uFr;                                                // sampling noise shifts every frame, so the eye averages it away
float ign(vec2 p){ p+=uFr*5.588238; return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
float shadow(vec3 w, vec3 n){                                     // soft-edged shadow map
  if(uTaps.y==0) return 1.; float N=float(uTaps.y); vec4 q=uLVP*vec4(w+n*.012,1.); vec3 s=q.xyz*.5+.5; if(any(lessThan(s.xy,vec2(.01)))||any(greaterThan(s,vec3(.99)))) return 1.;
  float a=ign(gl_FragCoord.xy)*6.283, t=0.; vec2 d=vec2(cos(a),sin(a)); for(int i=0;i<uTaps.y;i++){ float r=sqrt((float(i)+.5)/N)*uSoft; t+=texture(uSh,vec3(s.xy+r*d,s.z-.0012)); d=GA*d; }
  return t/N; }
float topH(vec2 xz){ vec4 q=uTVP*vec4(xz.x,0.,xz.y,1.); return 3.-6.*textureLod(uTop,q.xy*.5+.5,0.).r; }
float occl(vec3 w, vec3 n){                                       // ambient occlusion from the height map seen from above
  if(uTaps.z==0) return 1.; float N=float(uTaps.z); vec3 p=w+n*.05; float a=ign(gl_FragCoord.xy+17.)*6.283, o=0.; vec2 d=vec2(cos(a),sin(a));
  for(int i=0;i<uTaps.z;i++){ float r=.05+.50*(float(i)+.5)/N; float h=topH(p.xz+d*r)-p.y; o+=clamp(h/(r+.06)-.05,0.,1.3); d=GA*d; }
  return exp(-o/N*1.55); }
vec3 tone(vec3 c){ c*=.92; c=c*(1.+c*.10)/(1.+c*.62+c*c*.03); return pow(clamp(c*1.14,0.,1.),vec3(1./2.2)); }
float coc(vec3 w){ float d=distance(w,uCam); return clamp(.5+.5*uAper*(d-uFocus)/d,0.,1.); }
`;
/* shared vertex helper: the hand-rolled, not quite round outline */
const LUMP = `float lump(float a,float s){ return 1.+.012*sin(2.*a+s*9.)+.008*sin(3.*a-s*13.)+.003*sin(7.*a+s*17.); }
`;
const VARY = (d) => `${d} vec3 vW; ${d} vec3 vN; ${d} vec3 vP; ${d} vec4 vA; ${d} vec4 vB; ${d} vec3 vX; ${d} vec3 vY;
`; // vP local position (world units), vA: r, zlo, zhi, twistRate; vB: phi, material s, warp, seed

export const VS_SLICE =
  HEAD +
  LUMP +
  VARY('out') +
  `
layout(location=0) in vec4 aV;                                    // angle, rho, z(-1..1), bevel weight
layout(location=1) in vec2 aN;                                    // normal: radial, axial
layout(location=2) in vec4 iP; layout(location=3) in vec4 iQ; layout(location=4) in vec4 iM; // pos+r, quat, halfThickness+phi+s+rate
uniform mat4 uVP;
vec3 rot(vec4 q,vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }
void main(){
  float h=iM.x, r=iP.w, c=cos(aV.x), s=sin(aV.x), rim=r>.4?${(TH / 2 / R1).toFixed(4)}*r:.8*h, z=sign(aV.z)*(h-(1.-abs(aV.z))*rim);      // the rim is as small on a long piece as on a thin one; loose button candies have a softer one
  vec3 p=vec3(vec2(c,s)*aV.y*r*lump(aV.x,iM.z), z);
  p.z+= (abs(aN.y)>.5?1.:0.)*sign(aV.z)*.010*sin(aV.x+iM.z*70.)*aV.y;            // the cut is never quite square
  vec3 n=vec3(vec2(c,s)*aN.x,aN.y);
  vX=rot(iQ,vec3(1,0,0)); vY=rot(iQ,vec3(0,1,0));
  vN=rot(iQ,n); vW=rot(iQ,p)+iP.xyz; vP=vec3(vec2(c,s)*aV.y*r,p.z);             // the material sees a perfect circle
  vA=vec4(r,-h,h,iM.w); vB=vec4(iM.y+iM.w*p.z,iM.z,1.,iM.z*571.);
  gl_Position=uVP*vec4(vW,1.); }`;

export const VS_ROPE =
  HEAD +
  LUMP +
  VARY('out') +
  `
layout(location=0) in vec4 aV;                                    // angle, rho, ring index, cap depth
layout(location=1) in vec2 aN;
uniform mat4 uVP; uniform sampler2D uRope;
void main(){
  int i=int(aV.z); vec4 a=texelFetch(uRope,ivec2(i,0),0), b=texelFetch(uRope,ivec2(i,1),0);
  vec4 a0=texelFetch(uRope,ivec2(max(i-1,0),0),0), a1=texelFetch(uRope,ivec2(min(i+1,${RINGS - 1}),0),0);
  vec3 Z=normalize(a0.xyz-a1.xyz), X=normalize(cross(vec3(0,1,0),Z)), Y=cross(Z,X);
  float slope=(a1.w-a0.w)/max(distance(a0.xyz,a1.xyz),1e-4), c=cos(aV.x), s=sin(aV.x), r=a.w;
  vec3 p=vec3(vec2(c,s)*aV.y*r*lump(aV.x,b.y),-aV.w*r);
  vX=X; vY=Y; vN=normalize((X*c+Y*s)*aN.x+Z*(aN.y+slope*aN.x)); vW=a.xyz+X*p.x+Y*p.y+Z*p.z;
  float d=float(i); vP=vec3(vec2(c,s)*aV.y*r, i==0?p.z:-distance(a.xyz,texelFetch(uRope,ivec2(0,0),0).xyz)-aV.w*r);
  vA=vec4(r,-50.,0.,b.w); vB=vec4(b.x,b.y,b.z,b.y*571.);
  gl_Position=uVP*vec4(vW,1.); }`;

/* The candy itself. The pattern is extruded along the axis, so a view ray is
   refracted at the surface and marched a short way through it: depth, bleeding
   edges and the clear outer coat all come from that. Units are radii, so the
   log and the slices share one look (needed for the match cut). */
const SUGAR = `uniform sampler2D uDoodle; uniform vec3 uJacket;
float px;                                                         // pixel size in radii, to fade fine detail
vec4 candy(vec2 q, out float seam){                               // rgb: colour of the sugar, a: how milky it is
  float rho=length(q), an=atan(q.y,q.x);
  float fine=smoothstep(.05,.012,px), mid=smoothstep(.16,.05,px);
  // pulled sugar is folded over and over: hair-thin wavy layers, which run as threads along the length
  float bend=nz(q*2.6+4.).r*5.; float g=nz(vec2(dot(q,vec2(.8,.6))*26.+bend,dot(q,vec2(-.6,.8))*4.)).r, g2=nz(vec2(dot(q,vec2(.8,.6))*74.+bend*3.,dot(q,vec2(-.6,.8))*9.)).g;
  vec3 cream=vec3(.955,.875,.76)*(1.+.12*(g-.5)*mid+.12*(g2-.5)*fine); float dens=13.*(1.+.8*(g-.5)*mid);
  vec4 d=textureLod(uDoodle,q/(2.*CORE)+.5,clamp(log2(px*320.),0.,5.)); float a=smoothstep(.18,.82,d.a)*step(rho,CORE);
  vec3 ink=pow(d.rgb/max(d.a,.02),vec3(2.2)); ink*=1.+.22*(g-.5)*mid+.12*(g2-.5)*fine;
  vec3 c=mix(cream,ink,a); dens=mix(dens,14.,a); seam=4.*a*(1.-a);
  // jacket: translucent coloured sugar with cream ribs laid into it
  float wob=.012*(nz(vec2(an*2.,3.)).r-.5), j=smoothstep(-.012,.012,rho-(CORE+.02+wob));
  float st=cos(an*7.), rib=smoothstep(.55,.66,st)*smoothstep(-.012,.012,rho-.865), hair=smoothstep(.06,.0,abs(st-.18))*smoothstep(-.01,.01,rho-.90);
  vec3 berry=uJacket*(1.+.35*(g-.5)*mid);
  vec3 jc=mix(berry,vec3(.97,.90,.80),max(rib,hair*.85*fine)); float jd=mix(6.5,9.,max(rib,hair*fine));
  c=mix(c,jc,j); dens=mix(dens,jd,j);
  dens*=mix(1.,.35,smoothstep(.965,.99,rho));                    // clear glassy outer skin
  return vec4(c,dens); }
`;
/* The cross-section is the same all along the log. While things move it is read from a texture where it was
   worked out once, instead of being worked out anew several times for every dot. SPAN: how far it reaches, in radii */
export const CUTN = 2048,
  SPAN = 1.08;
export const FS_CUT =
  HEAD +
  LIGHT +
  SUGAR +
  `in vec2 u; out vec4 o; void main(){ px=.0008; float seam; vec4 m=candy((u*2.-1.)*${SPAN.toFixed(2)},seam); o=vec4(sqrt(m.rgb*(1.-.10*seam)/1.5),m.a/24.); }`;
export const fsCandy = (quick) =>
  HEAD +
  LIGHT +
  VARY('in') +
  SUGAR +
  `
uniform float uWarp, uDull; uniform sampler2D uCut; out vec4 o;
float exitD(vec3 p, vec3 d, float lo, float hi){                  // distance to leave the cylinder
  float a=dot(d.xy,d.xy)+1e-5, b=dot(p.xy,d.xy), c=dot(p.xy,p.xy)-1.; float t=(-b+sqrt(max(b*b-a*c,0.)))/a;
  float z=((d.z>0.?hi:lo)-p.z)/(abs(d.z)<1e-4?1e-4:d.z); return max(0.,min(t,z)); }
void main(){
  vec3 Vw=normalize(uCam-vW), N=normalize(vN), X=normalize(vX), Y=normalize(vY), Z=cross(X,Y); mat3 F=mat3(X,Y,Z);
  float r=vA.x, lo=vA.y/r, hi=vA.z/r; vec3 p=vP/r, v=Vw*F, n=N*F, l=uL*F;
  px=max(length(dFdx(p)),length(dFdy(p)));
  // material frame: undo the twist, add the hand-made warp (different along the length, so per slice)
  float cs=cos(vB.x), sn=sin(vB.x); mat2 T=mat2(cs,-sn,sn,cs); float ms=vB.y*205., amp=vB.z*uWarp;
  vec2 q0=T*p.xy; float edge=1.-smoothstep(.55,1.,length(q0));
  vec2 wv=(nz(q0*1.25+vec2(ms*.13,-ms*.08)+9.).rg-.5)*.24*amp*(.25+.75*edge) + (nz(q0*5.+vec2(-ms*.05,ms*.08)).ba-.5)*.030*amp;
  float face=smoothstep(.55,.92,abs(n.z)), rho=length(p.xy);
  // surface: cut faces are fractured sugar, the side is smooth with drawn-out ridges
  float fine=smoothstep(.05,.012,px), mid=smoothstep(.16,.05,px);
  vec4 b1=vec4(.5), b2=b1; vec2 fb=vec2(0), sideB=vec2(0); float chip=0.;
  if(face>0.){ b1=nz(q0*7.+vB.w); b2=nz(q0*31.+vB.w*1.7); vec4 b3=nz(q0*90.);
    vec2 cc=vec2(cos(vB.w),sin(vB.w))*1.25, dc=q0-cc; float rip=cos(length(dc)*34.+b1.r*5.);
    fb=(b1.rg-.5)*.11+(b2.rg-.5)*.012*mid+(b3.rg-.5)*.006*fine+normalize(dc)*rip*.022;
    // different sugars break at slightly different heights: a faint relief along the drawing
    float e=.014; vec2 dq=(q0+wv)/(2.*CORE)+.5; float d0=textureLod(uDoodle,dq,2.).a;
    vec2 rel=vec2(textureLod(uDoodle,dq+vec2(e,0),2.).a-d0,textureLod(uDoodle,dq+vec2(0,e),2.).a-d0);
    fb-=rel*.32*step(length(q0),CORE); }
  // chips along the cut rim
  if(face>0.&&rho>.80||face<1.){ float an=atan(q0.y,q0.x); if(face>0.&&rho>.80){ float cn=nz(vec2(an*5.,vB.w)).r*nz(vec2(an*13.,vB.w+7.)).g; chip=face*smoothstep(0.,.025,rho-(1.0-.17*cn*cn-.018)); }
    if(face<1.) sideB=vec2((nz(vec2(an*22.,p.z*.8)).r-.5)*.10*mid+(nz(vec2(an*60.,p.z*1.7+5.)).r-.5)*.09*fine,(nz(vec2(an*4.,p.z*2.4)).g-.5)*.07); }
  vec3 nb=n; vec2 fw=fb*T; nb.xy+=(fw+p.xy*.20)*face;                       // cut faces are slightly domed
  vec3 tg=vec3(-p.y,p.x,0.)/max(rho,.01); nb+=(tg*sideB.x+vec3(0,0,sideB.y))*(1.-face);
  nb+=chip*(vec3(p.xy,0.)*.7+vec3(b2.b-.5,b2.a-.5,0.)*.9);
  nb=normalize(nb); float nv=dot(nb,v); if(nv<.03) nb=normalize(nb+v*(.05-nv)); nv=clamp(dot(nb,v),0.02,1.);
  vec3 Nb=F*nb;
  float ao=occl(vW,N), sh=shadow(vW,N), ndl=dot(nb,l), wrap=clamp(ndl*.62+.38,0.,1.);
  // march
  vec3 rd=refract(-v,nb,1./1.47); vec3 p0=p-n*.004; float tot=min(exitD(p0,rd,lo,hi),1.25);
  vec3 sum=vec3(0), Tr=vec3(1); float t0=0.; vec3 amb=mix(GND*.62,SKY,smoothstep(-1.,.9,Nb.y))*ao*.86;
  ${quick ? `float lod=max(0.,log2(px*${(CUTN / 2 / SPAN).toFixed(0)}.)-.5);` : ``}
  float jit=.28+.44*ign(gl_FragCoord.xy+5.);
  for(int i=0;i<uTaps.x;i++){
    float t1=tot*pow(float(i+1)/float(uTaps.x),2.1), ds=t1-t0; vec3 pp=p0+rd*(t0+ds*jit); t0=t1;
    float an2=vA.w*r*(pp.z-p.z), seam; vec2 q=T*pp.xy; q+=vec2(-q.y,q.x)*-an2; ${quick ? `vec4 m=textureLod(uCut,(q+wv)/${(2 * SPAN).toFixed(2)}+.5,lod); m=vec4(m.rgb*m.rgb*1.5,m.a*24.); seam=0.;` : `vec4 m=candy(q+wv,seam);`}
    vec3 ext=m.a*(1.+2.6*(1.-m.rgb)*(1.-m.rgb)); vec3 a=1.-exp(-ext*ds);
    float ex=exitD(pp,l,lo,hi), dep=min(1.-length(pp.xy),min(hi-pp.z,pp.z-lo));
    vec3 lit=SUN*mix(.25,1.,sh)*exp(-ex*vec3(1.15,2.0,2.5))*mix(wrap,1.,.35)+amb*(.55+.45*exp(-dep*3.));
    lit+=SUN*.10*vec3(1.,.55,.42)*exp(-ex*.9);                    // warm light that wandered through
    sum+=Tr*a*m.rgb*lit*(1.-.10*seam); Tr*=1.-a;
    if(max(Tr.r,max(Tr.g,Tr.b))<${quick ? `.025` : `.012`}) break; }                 // no light comes back from deeper down
  // whatever got through sees the bright table behind
  sum+=Tr*vec3(1.0,.93,.86)*mix(.55,1.05,sh)*ao;
  // chipped sugar is dry and white
  vec3 dry=vec3(.98,.88,.84)*(SUN*sh*max(ndl,0.)*.55+amb); sum=mix(sum,dry,chip*.38);
  // tiny trapped air bubbles, only near the surface of a cut face
  float bub=0.; if(face*fine>0.){ vec2 bc=q0*24.+vB.w; vec2 bi=floor(bc), bf=fract(bc)-.5; vec4 bh=textureLod(uNoise,(bi+.5)/256.,0.); bub=step(.86,bh.r)*smoothstep(.03,.0,abs(length(bf-(bh.gb-.5)*.6)-.09*bh.a-.03))*face*fine*step(rho,.93); }
  sum*=1.-.22*bub;
  // gloss: soft on the cut, wet on the jacket
  float ro=mix(.012,.02+.05*b1.b*b1.b,face)+chip*.3; vec3 R=reflect(-v,nb); float fr=.042+.75*pow(1.-nv,5.);
  vec3 spec=env(F*R,ro)*mix(.55,1.,sh)*mix(ao,1.,.3);
  spec*=1.-uDull*face; sum=sum*(1.-fr)+spec*fr*1.2;
  sum+=vec3(1.)*.9*bub*pow(max(dot(R,l),0.),6.);
  o=vec4(tone(sum),coc(vW)); }`;

/* Table, slab, blade, crumbs */
export const VS_SOLID =
  HEAD +
  `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in float aK;
uniform mat4 uVP; uniform vec3 uOff; out vec3 vW,vN,vO; flat out int vK;
void main(){ vO=aP; vW=aP+uOff; vN=aN; vK=int(aK); gl_Position=uVP*vec4(vW,1.); }`;
export const FS_SOLID =
  HEAD +
  LIGHT +
  `
in vec3 vW,vN,vO; flat in int vK; uniform vec3 uJacket; out vec4 o;
const vec3 BG=vec3(.56,.82,.77);
void main(){
  vec3 N=normalize(vN), V=normalize(uCam-vW), c;
  if(vK==0||vK==3||vK==4){                                                      // one sheet of glazed ceramic: slab, step and table
    vec4 a=nz(vW.xz*1.7+3.), b=nz(vec2(vW.x,vW.z+vW.y)*38.), g=nz(vec2(vW.x,vW.z+vW.y)*90.);
    float sh=shadow(vW,N), ao=occl(vW,N), nl=max(dot(N,uL),0.);
    vec3 base=(vK==0?BG:vK==3?vec3(.93,.875,.77):vec3(.035,.23,.25))*(1.+.035*(a.r-.5)+.03*(g.r-.5));
    // sugar dust, thicker near the cutting edge
    float dz=smoothstep(2.6,.0,abs(vW.z-.7))*smoothstep(2.4,.3,abs(vW.x)); float dust=smoothstep(.80-.16*dz*a.g,.97,b.r*.6+g.g*.5)*(.10+.75*dz)*step(.97,N.y);
    base=mix(base,vec3(.95,.93,.90),dust*.8);
    // light that crossed the candy tints its shadow
    vec3 tint=mix(mix(vec3(.42),pow(uJacket+.02,vec3(.5)),.42),vec3(1.),sh);
    vec3 amb=mix(GND*.7,SKY,N.y*.5+.5)*.62*mix(vec3(1.,.90,.88),vec3(1.),smoothstep(.2,1.,ao))*ao;
    c=base*(SUN*.95*nl*tint+amb*1.05);
    vec3 R=reflect(-V,normalize(N+vec3(a.b-.5,0,a.a-.5)*.03)); float fr=.035+.5*pow(1.-max(dot(N,V),0.),5.);
    c+=env(R,vK==0?.30:.05)*fr*mix(.35,1.,sh)*ao;
    float far=smoothstep(7.,17.,-vW.z+2.)+smoothstep(3.5,9.,abs(vW.x))*.5; c=mix(c,vec3(.80,.95,.91)*1.12,clamp(far,0.,1.)*(vK==0?1.:0.));
  } else if(vK==1){                                               // blade: brushed steel
    float br=nz(vec2(vO.x*140.,vO.y*3.)).r-.5; vec3 n=normalize(N+vec3(br*.10+vO.x*.22,(vO.y-.5)*.35,0)); if(dot(n,V)<0.) n=-n;
    vec3 R=reflect(-V,n); c=(env(R,.10)*.32+mix(GND*.30,SKY*.75,smoothstep(-.5,.7,R.y)))*vec3(.80,.83,.86); c*=.9+.25*br; c+=.5*smoothstep(.055,.0,vO.y);
    c*=mix(.7,1.,smoothstep(0.,.5,vO.y));
  } else {                                                        // grip: painted wood
    vec3 b=vec3(.93,.78,.52)*(1.+.25*(nz(vec2(vO.x*3.,vO.y*40.)).r-.5)); float nl=clamp(dot(N,uL)*.7+.3,0.,1.); vec3 R=reflect(-V,N);
    c=b*(SUN*.55*nl+SKY*.45)+env(R,.12)*(.04+.4*pow(1.-max(dot(N,V),0.),5.)); }
  o=vec4(tone(c),coc(vW)); }`;
export const VS_CRUMB =
  HEAD +
  `
layout(location=0) in vec3 aP; layout(location=2) in vec4 iP; layout(location=3) in vec4 iC; uniform mat4 uVP; out vec3 vW; flat out vec4 vC;
void main(){ float a=iC.x,b=iC.y; vec3 p=aP*vec3(1.,.55,.8); p.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xy; p.yz=mat2(cos(b),sin(b),-sin(b),cos(b))*p.yz;
  vW=iP.xyz+p*iP.w; vC=iC; gl_Position=uVP*vec4(vW,1.); }`;
export const FS_CRUMB =
  HEAD +
  LIGHT +
  `in vec3 vW; flat in vec4 vC; uniform vec3 uJacket; out vec4 o;
void main(){ vec3 N=normalize(cross(dFdx(vW),dFdy(vW))), V=normalize(uCam-vW); vec3 b=mix(vec3(.96,.90,.82),uJacket,vC.z);
  float sh=shadow(vW,N); vec3 c=b*(SUN*(.35+.4*max(dot(N,uL),0.))*mix(.4,1.,sh)+SKY*.45)+env(reflect(-V,N),.1)*.09; o=vec4(tone(c),coc(vW)); }`;
export const FS_NONE = HEAD + `void main(){}`;

/* Final pass: shallow depth of field (blur radius travels in alpha), vignette, film grain */
export const VS_POST =
  HEAD +
  `out vec2 u; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); u=p*.5+.5; gl_Position=vec4(p,0,1); }`;
export const FS_POST =
  HEAD +
  `in vec2 u; out vec4 o; uniform sampler2D uT; uniform vec2 uRes, uPart; uniform float uMax, uGrade; uniform int uTurns;      // uPart: how much of the texture is in use
void main(){ vec2 lim=uPart-.5*uPart/uRes; vec4 c=texture(uT,min(u*uPart,lim)); float cc=abs(c.a*2.-1.)*uMax; vec3 s=c.rgb*c.rgb; float w=1.;
  if(uMax>.6){ float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283;
    const mat2 GA=mat2(-.7373689,.6754904,-.6754904,-.7373689); vec2 e=vec2(cos(a),sin(a)); for(int i=0;i<uTurns;i++){ float r=sqrt((float(i)+.5)/float(uTurns))*uMax; vec2 d=e*r; e=GA*e; vec4 t=textureLod(uT,min((u+d/uRes)*uPart,lim),0.);
      float tc=(t.a*2.-1.)*uMax; float k=tc>0.?min(abs(tc),max(cc,.0)):abs(tc);          // background never bleeds over a sharp subject
      float g=smoothstep(r-1.2,r+1.2,k); s+=t.rgb*t.rgb*g; w+=g; } }
  vec3 k=sqrt(s/w); if(uGrade<.5){ o=vec4(k,.5); return; } k=mix(vec3(dot(k,vec3(.3,.6,.1))),k,1.10); k=mix(k,k*k*(3.-2.*k),.22); vec2 q=u-.5; k*=1.-.22*dot(q,q)*1.6; k+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.012; o=vec4(k,1.); }`;

/* a round soft shade */
export const VS_BLOB =
  HEAD +
  `uniform vec4 uR; out vec2 u; void main(){ int i=gl_VertexID; u=vec2(i==1||i==2||i==4?1.:-1.,i==2||i==4||i==5?1.:-1.); gl_Position=vec4(uR.xy+u*uR.zw,0,1); }`;
export const FS_BLOB =
  HEAD +
  `in vec2 u; out vec4 o; void main(){ float k=1.-smoothstep(.45,1.,length(u)); o=vec4(mix(vec3(1),vec3(.42,.36,.38),k*k*.95),1); }`;

/* lays a finished picture down again */
export const FS_COPY =
  HEAD + `in vec2 u; out vec4 o; uniform sampler2D uT; uniform vec2 uPart; void main(){ o=textureLod(uT,u*uPart,0.); }`;

/* The wrapper: clear film rolled round the log and twisted shut at both ends. It is thin, so it bends no light:
   all there is to see are glints, a little haze and brighter creases, laid over the finished candy.
   aF: place round the log (0..1) and along the film (-1..1). uF: untwisted, thrown off, twist left (rad), time */
export const VS_FILM =
  HEAD +
  `
layout(location=0) in vec2 aF; uniform mat4 uVP; uniform vec4 uF; uniform vec3 uMid; out vec3 vW, vN; out vec4 vF;
const float S=2.34;
vec3 at(vec2 f){ float a=f.x*6.2831853-3.14159265, t=abs(f.y)*S, e=sign(f.y), o=uF.x, q=uF.y;
  float shut=1.-smoothstep(.25,1.,o), k1=smoothstep(.87,1.56,t), k2=smoothstep(1.62,S,t), nk=k1*shut;
  float ple=(sin(a*8.+e*1.3)+.62*sin(a*13.+2.*e)+.45*sin(a*21.+4.))*.42;                                // pleats belong to the film, so the twist winds them into a spiral
  float r=mix(1.065,.13,nk)+.70*k2*k2*shut*(1.+.10*sin(a*5.+e))+.10*k2*(1.-shut);
  r*=1.+ple*(nk*mix(.34,.30,k2)+.010); r+=.010*sin(a*3.+f.y*5.)*(1.-k1)+.05*(1.-shut)*sin(a*4.+f.y*3.)*k1;
  float z=e*(t-.42*nk*1.-(ple*.10+.03*sin(a*17.))*k2*shut+.10*sin(o*3.14159)*k1);
  float turn=uF.z*(1.-smoothstep(1.05,1.80,t)); a+=turn;
  // thrown off: it splits below and whips open upwards
  float open=1.-smoothstep(0.,.75,q)*.88, x=sin(a*open)*r/open, y=1.065+(cos(a*open)*r-1.065)/open*1.;
  y=mix(cos(a)*r,1.065+(cos(a*open)-1.)*r/open,step(.0001,q)); if(q<=.0001) x=sin(a)*r;
  x*=mix(1.,.42,k2*shut); y+=q*q*4.6+.16*q*sin(a*3.+uF.w*9.+f.y*4.); x-=q*q*1.2; z*=1.+.12*q;
  return uMid+vec3(x,max(y,-.985),z); }                                         // the table is in the way below
void main(){ vec3 p=at(aF), u=at(aF+vec2(.0025,0))-p, v=at(aF+vec2(0,.006))-p; vW=p; vN=normalize(cross(v,u)+vec3(1e-7)); vF=vec4(aF.x*6.6,aF.y*S,uF.x,uF.y); gl_Position=uVP*vec4(p,1.); }`;
export const FS_FILM =
  HEAD +
  LIGHT +
  `in vec3 vW, vN; in vec4 vF; uniform vec3 uJacket; out vec4 o;
void main(){ vec3 N=normalize(vN), V=normalize(uCam-vW); if(dot(N,V)<0.) N=-N; vec2 p=vF.xy;
  // crisp film breaks into small flat facets with a bright crease between them
  float neck=smoothstep(.8,1.3,abs(p.y))*(1.-vF.z); vec2 g=p*vec2(2.1,mix(1.25,1.0,neck)); g.x+=.35*g.y; g+=(nz(g*.5+3.).rg-.5)*.5; vec2 c=floor(g), f=fract(g); float d1=9., d2=9.; vec4 h1=vec4(0);
  for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ vec2 k=vec2(x,y); vec4 h=textureLod(uNoise,(c+k+.5)/256.,0.); vec2 r=k+h.xy-f; float d=dot(r,r); if(d<d1){ d2=d1; d1=d; h1=h; } else if(d<d2) d2=d; }
  float edge=sqrt(d2)-sqrt(d1), crease=smoothstep(.045,.0,edge)*smoothstep(.35,.8,h1.b)*(1.-.75*vF.w)*mix(.5*smoothstep(.35,.65,nz(p*1.3+20.).r),1.,neck); vec4 w=nz(p*vec2(7.,5.)+h1.zw*9.);
  vec3 T=normalize(cross(N,vec3(0,0,1))+1e-4), B=cross(N,T); vec2 tilt=(h1.zw-.5)*vec2(.50,.42)+(w.rg-.5)*.16; N=normalize(N+T*tilt.x+B*tilt.y);
  float nv=clamp(abs(dot(N,V)),.02,1.), edgeOn=pow(1.-nv,3.); vec3 R=reflect(-V,N);
  // the room itself hardly shows in clear film, its windows do. Seen edge-on it greys what is behind
  vec3 glint=max(env(R,.02)-.45,0.)*(.11+.36*edgeOn);
  // two long lamps high on either side of the lens: they run along the film in broken streaks
  float l1=dot(R,normalize(uK+vec3(0,.55,0))), l2=dot(R,normalize(uL+vec3(0,.25,0)));
  glint+=vec3(1.,.99,.97)*(smoothstep(.90,.955,l1)*.62+smoothstep(.93,.97,l2)*.42+smoothstep(.55,.95,l1)*.05)*(.35+.65*h1.r)+vec3(.9,1.,1.)*crease*(.05+.35*smoothstep(.4,.95,max(l1,l2)));
  glint=min(glint,vec3(mix(.42,3.,neck)));
  float grey=.03+.05*crease+.30*edgeOn+.05*neck;
  vec3 lit=tone(glint*mix(1.,1.7,neck)); float hot=dot(lit,vec3(.333)), a=1.-(1.-grey)*(1.-hot), gone=1.-smoothstep(.45,1.,vF.w);
  o=vec4(vec3(.44,.61,.63)*grey*(1.-hot)+lit,a)*gone; }`;
