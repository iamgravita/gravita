// All GLSL used by the engine. Colours are linear until the final composite.

const NOISE = /* glsl */`
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 gr(vec2 i,float per){i=mod(i,per);float a=6.2831*h21(i+.5);return vec2(cos(a),sin(a));}
float gn(vec2 p,float per){vec2 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.);
  return .5+.72*mix(mix(dot(gr(i,per),f),dot(gr(i+vec2(1,0),per),f-vec2(1,0)),u.x),mix(dot(gr(i+vec2(0,1),per),f-vec2(0,1)),dot(gr(i+1.,per),f-1.),u.x),u.y);}
float fbm(vec2 p,float per){float a=.5,s=0.;for(int i=0;i<9;i++){s+=a*gn(p,per);p=p*2.+vec2(0.);per*=2.;a*=.5;}return s;}
float rdg(vec2 p,float per){float a=.5,s=0.;for(int i=0;i<7;i++){s+=a*(1.-abs(2.*gn(p,per)-1.));p*=2.;per*=2.;a*=.5;}return s;}`;

export const QUAD_VS = /* glsl */`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;

// Tileable noise, baked once. R soft, G soft (other seed), B ridged, A fine.
export const BAKE_NOISE = /* glsl */`precision highp float;varying vec2 vUv;${NOISE}
void main(){vec2 p=vUv;gl_FragColor=vec4(fbm(p*4.,4.),fbm(p*5.+.37,5.),rdg(p*4.+.71,4.),fbm(p*24.,24.));}`;

// Nebula cloud, baked once per seed. R density, G filaments, B second hue, A threads.
export const FAR_VS = /* glsl */`attribute vec4 aS;uniform float uPR,uT,uO;varying vec3 vC;varying float vA,vB;
void main(){vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;
  vB=0.;float m=.045+.24*pow(aS.z,7.)+1.25*aS.x*aS.x;gl_PointSize=max(2.1,(1.75+2.9*sqrt(aS.x))*uPR);vA=m*uO;
  vC=aS.w<.16?vec3(.62,.75,1.):aS.w<.42?vec3(.84,.91,1.):aS.w<.66?vec3(1.,.97,.92):aS.w<.88?vec3(1.,.86,.66):vec3(1.,.70,.45);gl_Position.z=gl_Position.w*.99999;}`;
export const FAR_FS = /* glsl */`varying vec3 vC;varying float vA,vB;void main(){vec2 p=(gl_PointCoord-.5)*2.;float r=length(p);float a=exp(-r*r*3.6)*smoothstep(1.,.75,r)*1.25;
  if(vB>.5){float e=smoothstep(1.,.1,r);a=smoothstep(.115,.07,r)*1.8+exp(-r*13.)*.22+(exp(-abs(p.x)*95.)*exp(-abs(p.y)*5.)+exp(-abs(p.y)*95.)*exp(-abs(p.x)*5.))*.75*e;}
  gl_FragColor=vec4(vC*a*vA*1.45,1.);}`;

// Stars you fly through. Each quad is stretched between where the star is and
// where it was a moment ago, so speed itself draws the hyperspace streaks.
export const WARP_VS = /* glsl */`attribute vec3 aO;attribute vec3 aR;uniform float uZ,uStretch,uL,uO,uThin,uRise;uniform vec2 uRes;
uniform vec3 uCam,uTint;varying vec2 vP;varying vec3 vC;varying float vA;varying float vAsp;
void main(){float d=mod(uZ-aO.z,uL);float s=clamp(uStretch,-uL*.5,uL*.5)*(.4+aR.y);
  vec2 P=vec2(aO.x,mod(aO.y-uRise+420.,840.)-420.);float d0=max(d,.6),d1=max(d+abs(s),.7);
  vec4 a=projectionMatrix*viewMatrix*vec4(P,uCam.z-d0,1.),b=projectionMatrix*viewMatrix*vec4(P,uCam.z-d1,1.);
  if(a.w<.1||b.w<.1){gl_Position=vec4(2.);return;}
  vec2 pa=a.xy/a.w*uRes*.5,pb=b.xy/b.w*uRes*.5;vec2 dir=pa-pb;float len=length(dir);dir=len>.01?dir/len:vec2(1,0);
  float w=clamp((.34+pow(aR.x,5.)*1.25)*(1.+52./(d0+10.)),.55,3.4)*uRes.y/900.;w=max(w,1.05);
  vec2 n=vec2(-dir.y,dir.x);vec2 q=mix(pb-dir*w,pa+dir*w,position.x)+n*w*position.y;
  gl_Position=vec4(q/(uRes*.5),.999995,1.);vP=vec2(position.x,position.y);vAsp=(len+2.*w)/w;
  float fog=smoothstep(uL,uL*.45,d)*smoothstep(1.,10.,d);fog*=mix(1.,smoothstep(420.,340.,abs(P.y)),clamp(min(uRise,840.-uRise)/60.,0.,1.));fog*=mix(1.,smoothstep(uL*.80,uL*.30,d),clamp(abs(uStretch)/60.,0.,1.));
  vA=fog*uO*mix(mix(.020,.95,pow(aR.x,15.)),mix(.13,1.,pow(aR.x,1.9)),smoothstep(6.,70.,len))*mix(1.,.85,clamp(len/80.,0.,1.))*mix(1.,smoothstep(.62,.74,fract(aR.y*7.31+aR.z*3.7)),uThin);vC=mix(mix(vec3(.62,.76,1.),vec3(1.,.98,.95),smoothstep(0.,.55,aR.z)),vec3(1.,.72,.46),smoothstep(.66,1.,aR.z));
  // at speed, light from straight ahead is shifted to blue and light from the sides to red
  float ang=length(pa)/uRes.y;vC=mix(vC,vC*mix(vec3(.62,.84,1.35),vec3(1.25,.80,.54),smoothstep(.06,.95,ang)),clamp((len-10.)/90.,0.,1.)*.75);}`;
export const WARP_FS = /* glsl */`varying vec2 vP;varying vec3 vC;varying float vA;varying float vAsp;
void main(){float x=vP.x*vAsp;float e=min(x,vAsp-x);float cap=length(vec2(max(0.,1.-e),vP.y));
  float a=(smoothstep(1.,.45,cap)*.85+exp(-cap*cap*3.)*.15)*mix(1.,smoothstep(0.,1.,vP.x),clamp((vAsp-3.)/6.,0.,1.));
  gl_FragColor=vec4(vC*a*vA*1.7,1.);}`;

export const MESH_VS = /* glsl */`varying vec3 vN,vW,vO;varying vec2 vUv;void main(){vUv=uv;vO=position;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
export const BILL_VS = /* glsl */`varying vec2 vUv;varying float vD;uniform float uRot;void main(){vUv=uv;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);vD=-c.z;
  vec2 s=vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));vec2 p=position.xy*s;float k=cos(uRot),l=sin(uRot);c.xy+=mat2(k,l,-l,k)*p;gl_Position=projectionMatrix*c;}`;

const TRI = /* glsl */`uniform sampler2D uN,uNM;vec4 tri(vec3 d,float s){vec3 w=pow(abs(normalize(d)),vec3(3.));w/=w.x+w.y+w.z;return texture2D(uNM,d.yz*s)*w.x+texture2D(uNM,d.xz*s+.3)*w.y+texture2D(uNM,d.xy*s+.6)*w.z;}`;

// Bright point with fine diffraction spikes.
export const ART_VS = /* glsl */`varying vec2 vUv;varying vec3 vN,vW,vO;varying float vQ;uniform float uMelt,uSpan,uT;uniform vec3 uC2;uniform vec4 uHand;
void main(){vUv=uv;vO=normal;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vQ=0.;
  // the side nearest the black hole goes first: pulled into threads, wound around it, swallowed
  if(uMelt>.001){vec2 d=w.xy-uC2.xy;float r=length(d),q=smoothstep(0.,1.,uMelt*2.-.5-(r-length(modelMatrix[3].xy-uC2.xy))/uSpan*.8);
    float sag=sin(uv.x*17.+uT*.9)*.5+sin(uv.x*7.3-uT*.6)+sin(uv.y*11.+uT*.7)*.5;q=clamp(q+sag*.07*q*(1.-q)*4.,0.,1.);
    float k=mix(1.,.05,q*q),an=q*q*q*2.2;d=mat2(cos(an),sin(an),-sin(an),cos(an))*d*k;d+=vec2(sin(uv.y*9.+uT*.8),-1.1-sag)*uSpan*.11*q*(1.-q)*2.;w.xy=uC2.xy+d;vQ=q;}
  if(uHand.w>.001){float D=cameraPosition.z-w.z;vec2 d=w.xy-(cameraPosition.xy+uHand.xy*D);float r=length(d)/(uHand.z*D),f=uHand.w*exp(-r*r*.55),an=f*.9;d=mat2(cos(an),sin(an),-sin(an),cos(an))*d*(1.-.82*f);w.xy=cameraPosition.xy+uHand.xy*D+d;vQ=max(vQ,smoothstep(.55,1.05,f)*.55);}
  vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
export const ART_FS = /* glsl */`uniform vec4 uHand;varying float vQ;varying vec2 vUv;varying vec3 vN,vW,vO;uniform sampler2D uMap;uniform vec3 uB,uC;uniform float uO,uBeat,uHas,uBack;uniform vec2 uPt;uniform vec3 uGlobe,uScr;uniform vec2 uPulse;uniform vec4 uWave[6];
const float M=1.02;  // the plane is slightly larger than the picture, leaving room for a smooth edge
void main(){vec2 q=(vUv-.5)*M,w=max(fwidth(q),vec2(1e-5)),e=.5-abs(q);vec2 aa=clamp(e/w+.5,0.,1.);float a=aa.x*aa.y;if(a<=0.)discard;vec3 c;float pr=length(q)+1e-5,pw=.05+uPulse.x*.10,pk=(pr-uPulse.x)/pw,pb=exp(-pk*pk)*uPulse.y;vec2 qp=q-q/pr*pb*pk*.035*smoothstep(0.,.05,pr);
  float wl=0.;for(int i=1;i<6;i++){vec4 g=uWave[i];if(g.w>.002){vec2 d=(gl_FragCoord.xy/uScr.xy-g.xy)*vec2(uScr.x/uScr.y,1.);float r=length(d)+1e-5,w=.045+g.z*.10,k=(r-g.z)/w,b=exp(-k*k),pol=1.+.55*cos(2.*atan(d.y,d.x)+g.z*5.+float(i)*1.9),x=(r-g.z)/(.0035+g.z*.006);qp-=d/r*b*k*g.w*.031*pol/uScr.z;wl+=exp(-x*x)*g.w*pol;}}  // the visitor's waves cross the artwork too
 
  if(uBack>.5)c=mix(uB,uC,.4)*.30;
  else{c=mix(uB*.15,texture2D(uMap,clamp(qp+.5,.0005,.9995),-.4).rgb,uHas);{float x=(pr-uPulse.x)/(.007+uPulse.x*.007),tr=pr<uPulse.x?exp((pr-uPulse.x)*8.):0.;c+=(uC*.5+.5)*wl*.36;c+=((uC*.55+.45)*exp(-x*x)*.62+uC*tr*(.04+.5*dot(c,vec3(.3,.5,.2))))*uPulse.y;}float ed=min(e.x/w.x,e.y/w.y);c+=uC*(1.-smoothstep(.5,1.8,ed))*.28*(1.-smoothstep(0.,.25,vQ));c*=1.+uBeat*.12;float h=smoothstep(.05,.8,vQ),l=max(c.r,max(c.g,c.b));float g=pow(l,.45);c=mix(c*(1.+2.5*h),mix(vec3(.34,.135,.036),vec3(1.,.84,.58),smoothstep(.06,.62,g+.10*sin(vUv.x*23.+vUv.y*9.)))+c*1.2,h*.9);a*=mix(1.,.62+.38*smoothstep(.05,.5,g),h);}  // heated as it falls
  if(uHand.w>.001){float D=cameraPosition.z-vW.z,r=length(vW.xy-(cameraPosition.xy+uHand.xy*D))/(uHand.z*D);a*=mix(1.,smoothstep(.55,1.75,r),min(1.,uHand.w*1.3));}
  c=clamp(c,0.,1.);c=mix(12.92*c,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));gl_FragColor=vec4(c,a*min(1.,uO*mix(1.,1.4,smoothstep(0.,.35,vQ))*(uGlobe.z>0.?mix(1.,1./.70,(1.-smoothstep(0.,.35,vQ))*smoothstep(.004,-.012,length(q-uGlobe.xy)-uGlobe.z)):1.))*(1.-smoothstep(.9,1.,vQ)));}`;
// Black hole: light paths are integrated around a Schwarzschild mass, so the
// ring above and below the shadow is the far side of the disc, bent into view.
export const HOLE_FS = steps => /* glsl */`precision highp float;varying vec2 vUv;uniform sampler2D uNM;uniform vec2 uRes,uShift,uPt;
uniform float uD,uInc,uRoll,uT,uO,uStars,uFov,uDisc,uBeat,uFall;
float LA,LR;vec4 N(float an,float ar,vec2 o,float a,float R){return textureLod(uNM,vec2(a*an,R*ar)+o,log2(max(1.,1024.*max(an*LA,ar*LR))));}
void main(){vec2 s=(vUv-.5)*vec2(uRes.x/uRes.y,1.)*2.-uShift;float k=cos(uRoll),l=sin(uRoll);vec2 p=mat2(k,l,-l,k)*s;
  float inc=uInc+uPt.y*.03,az=uPt.x*.06;vec3 ro=uD*vec3(sin(az)*cos(inc),sin(inc),cos(az)*cos(inc));
  vec3 fw=normalize(-ro),rt=normalize(cross(fw,vec3(0,1,0))),up=cross(rt,fw);vec3 v=normalize(fw+(rt*p.x+up*p.y)*uFov);float shift=1.;
  // falling in: the direction light really comes from, for someone dropping at the speed the hole pulls (relativistic
  // aberration), then the bent path it takes from there. Light met head-on arrives bluer and brighter.
  if(uFall>.001){float B=sqrt(1./uD)*uFall,ci=dot(v,fw),g=sqrt(1.-B*B),cs=(ci-B)/(1.-B*ci),sn=sqrt(max(0.,1.-cs*cs));vec3 side=v-fw*ci;side/=max(length(side),1e-5);
    shift=g/(1.-B*ci)/mix(1.,sqrt(1.-1./uD),uFall);v=normalize(fw*cs*mix(1.,sqrt(1.-1./uD),uFall)+side*sn);}
  float cd=dot(v,fw);vec3 q=ro,c=vec3(0.);float tr=1.,hit=0.;vec3 h=cross(q,v);float h2=dot(h,h),b=sqrt(h2/max(.02,1.-h2/(uD*uD*uD)));bool cap=false;
  for(int i=0;i<${steps};i++){float r2=dot(q,q),r=sqrt(r2);if(r<1.){cap=true;break;}if(r>max(uD*1.05+6.,uFall*15.)&&dot(q,v)>0.)break;
    float dt=max(.045,(r-.75)*${steps > 100 ? '.10' : '.13'});v+=-1.5*h2*q/(r2*r2*r)*dt;vec3 n=q+v*dt;
    if(q.y*n.y<0.&&tr>.02){vec3 x=mix(q,n,q.y/(q.y-n.y));float rr=length(x.xz);hit+=1.;
      if(rr>2.45&&rr<13.&&hit<2.5){float t=(rr-2.45)/10.55;float a=atan(x.z,x.x)/6.2831853-uT*.006,ds=length(x-ro),px=mix(uD,max(ds,.3),uFall)*uFov*2./uRes.y;LA=px*1.1/(6.2831853*rr);LR=px*(hit>1.5?7.:2.6);
        vec3 e=vec3(0.);float al=0.,side=pow(smoothstep(-.8,.95,dot(normalize(vec3(-x.z,0.,x.x)),normalize(v))),1.5);
        if(uFall<.999){float wv=N(2.,.10,vec2(0.,0.),a,rr).r-.5;float R=rr+wv*.9;
        // fine polished rings near the hole
        float s1=N(1.,.42,vec2(0.,0.),a,R).r,s2=N(1.,1.15,vec2(0.,.3),a,R).b,str=smoothstep(.34,.74,s1*.55+s2*.45);
        // further out the disc breaks into fragments, stretched along the orbit
        float g0=N(3.,.17,vec2(0.,.2),a,R).r,g1=N(4.,.24,vec2(0.,0.),a,R).a;float Q=R+(g1-.5)*.9+(g0-.5)*1.6;
        float g2=N(11.,.55,vec2(0.,.4),a,Q).a,g3=N(8.,.34,vec2(0.,.1),a,Q).b,g4=N(23.,1.1,vec2(0.,.7),a,Q).a;
        float gr=0.;float mx=g1*.36+g2*.30+g3*.28+g4*.06;
        gr=smoothstep(.37,.66,mx);float,patch_=smoothstep(.34,.64,g0);
        vec3 dir=normalize(vec3(-x.z,0.,x.x));float to=dot(dir,normalize(v));         // light from the approaching side
        float side=pow(smoothstep(-.8,.95,to),1.5),front=hit<1.5?smoothstep(-.1,.55,dot(normalize(x),normalize(vec3(ro.x,0.,ro.z)))):0.;
        float u=t+wv*.16+(g1-.5)*.16+(g3-.5)*.10-side*.10+front*.17;
        float brk=smoothstep(.10,.26,u),hot=1.-smoothstep(.04,.27,u);
        vec3 ring=mix(vec3(.50,.33,.30),vec3(1.,.90,.88),str)*(.10+1.*pow(str,1.4))*mix(.50,2.5,side);
        // char, ember, gold, pale heat
        vec3 am=mix(vec3(.14,.042,.014),vec3(.88,.27,.055),smoothstep(.20,.62,gr));am=mix(am,vec3(1.,.60,.28),smoothstep(.58,.92,gr));am=mix(am,vec3(1.,.90,.78),smoothstep(.72,1.,gr)*smoothstep(.50,.05,u)*(.35+.65*side));
        float heat=mix(.18,3.6,pow(clamp(1.-u*1.18,0.,1.),2.4))*mix(.45,1.35,side)*(.22+.95*patch_);
        vec3 frag=am*(.04+1.5*pow(gr,2.1))*heat;
        e=mix(ring,frag,brk);
        float fl=pow(N(6.,.46,vec2(0.,.83),a,Q).b,7.)*2.2+pow(N(3.,.80,vec2(0.,.27),a,Q).b,8.)*1.6;fl*=brk*pow(clamp(1.-u,0.,1.),1.6)*mix(.4,1.3,side)*(.3+patch_);e+=mix(vec3(1.,.34,.07),vec3(1.,.78,.50),clamp(fl,0.,1.))*fl*1.15;
        al=mix(.93,clamp(.10+min(fl,.5)+gr*1.05,0.,.96)*(.30+.70*patch_),brk)*pow(clamp(1.-t,0.,1.),.9)*mix(1.,.94,front);}
        if(uFall>.001){  // from inside: gas as heat. Orbits shear it into thin filaments, it is hottest at the inner edge, and heat gives the colour
          float sp=a+.10*log(rr),z=smoothstep(12.,2.,ds);vec4 q1=N(3.,.62,vec2(.13,.4),sp,rr),q2=N(5.,2.1,vec2(.6,.2),sp+q1.g*.012,rr);
          float de=(q1.r-.5)*.62+(q1.b-.5)*.30+(q2.a-.5)*.55+(N(7.,6.7,vec2(.3,.8),sp,rr).a-.5)*(.34+.30*z)+(N(13.,19.,vec2(.9,.1),sp,rr).a-.5)*(.12+.42*z)+(N(23.,53.,vec2(.5,.6),sp,rr).a-.5)*.42*z*z;
          float gap=smoothstep(-.24,.10,de+.07-t*.20),T=.74*pow(2.6/rr,.62)*(1.+2.9*de)*mix(.74,1.24,side);T=max(T,.02);
          vec3 hc=vec3(1.,clamp(.07+.66*T,.10,.95),clamp(-.09+.62*T*T,.012,.96))*min(2.6,3.4*pow(T,2.7));
          e=mix(e,hc,uFall);al=mix(al,clamp((.25+.75*gap)*pow(clamp(1.-t,0.,1.),.7),0.,.97),uFall);}
        float ed=smoothstep(0.,.014,t);if(hit>1.5)ed*=smoothstep(2.64,2.80,b);
        c+=tr*e*ed*al*uDisc*(1.+uBeat*.4)*1.05;tr*=1.-al*ed;}}
    q=n;}
  // the photon ring, brightest where it meets the disc
  float fb=max(mix(fwidth(b),length(vec2(dFdx(b),dFdy(b)))*1.2,uFall),1e-6),w=mix(max(.016,fb*1.1),fb*max(1.3,uRes.y*.0021),uFall),pr=abs(b-mix(2.625,2.606,uFall)),rg=uD>1.5?1.:step(cd,0.),lit=.62+.75*pow(max(0.,-p.x/(length(p)+1e-4)),2.);
  c+=vec3(1.,.93,.92)*((1.-smoothstep(w*.4,w*1.6,pr))*.95+mix(exp(-pr*15.)*.13,exp(-pr/(fb*uRes.y)*(b<2.606?120.:34.))*.10,uFall))*rg*lit*uDisc*mix(.18,1.,tr);
  if(uFall>.001){float s=pow(clamp(shift,.2,3.2),.95*uFall);c*=vec3(mix(1.,s,.62),mix(1.,s,.88),pow(s,1.4))*mix(1.,.36,uFall);c=mix(c,c/(1.+.42*max(c.r,max(c.g,c.b))),uFall);}  // the eye stops down as it gets close
  // space itself is pure black
  gl_FragColor=vec4(c*uO,1.);}`;
export const HOLE_BLIT = /* glsl */`varying vec2 vUv;uniform sampler2D uM;uniform float uO;void main(){gl_FragColor=vec4(texture2D(uM,vUv).rgb,uO);}`;

const SAFE = /* glsl */`vec3 ok(vec3 c){return vec3(c.r>=0.&&c.r<=6.?c.r:(c.r>6.?6.:0.),c.g>=0.&&c.g<=6.?c.g:(c.g>6.?6.:0.),c.b>=0.&&c.b<=6.?c.b:(c.b>6.?6.:0.));}`;
export const DOWN_FS = /* glsl */`precision highp float;varying vec2 vUv;uniform sampler2D uM;${SAFE}uniform vec2 uPx;uniform float uTh;
void main(){vec3 a=ok(texture2D(uM,vUv).rgb),p1=ok(texture2D(uM,vUv+uPx).rgb),p2=ok(texture2D(uM,vUv-uPx).rgb),p3=ok(texture2D(uM,vUv+vec2(uPx.x,-uPx.y)).rgb),p4=ok(texture2D(uM,vUv+vec2(-uPx.x,uPx.y)).rgb);
  if(uTh>0.)a=min(a,max(max(p1,p2),max(p3,p4))*1.6+.25);vec3 c=(a*4.+p1+p2+p3+p4)/8.;
  c=min(c,vec3(9.));if(uTh>0.){float m=max(c.r,max(c.g,c.b));c*=smoothstep(uTh*.45,uTh*1.5,m);}gl_FragColor=vec4(c,1.);}`;
export const UP_FS = /* glsl */`precision highp float;varying vec2 vUv;uniform sampler2D uM;uniform vec2 uPx;uniform float uK;
void main(){vec2 o=uPx;vec3 c=texture2D(uM,vUv+vec2(-2.*o.x,0)).rgb+texture2D(uM,vUv+vec2(2.*o.x,0)).rgb+texture2D(uM,vUv+vec2(0,2.*o.y)).rgb+texture2D(uM,vUv+vec2(0,-2.*o.y)).rgb;
  c+=2.*(texture2D(uM,vUv+o).rgb+texture2D(uM,vUv-o).rgb+texture2D(uM,vUv+vec2(o.x,-o.y)).rgb+texture2D(uM,vUv+vec2(-o.x,o.y)).rgb);gl_FragColor=vec4(c/12.*uK,1.);}`;

// Final image: passing masses bend the frame, speed smears it, music ripples it.
export const FINAL_FS = blur => /* glsl */`precision highp float;varying vec2 vUv;uniform sampler2D uM,uG;uniform vec2 uVan;
uniform float uAsp,uWarp,uT,uFade,uBloom,uSharp;uniform vec3 uTint;uniform vec4 uMass[2],uRing[6];uniform vec4 uTime;uniform vec2 uOpen;
// the disc of the visitor's own black hole: thin, tilted, brighter on the side that turns towards us
uniform sampler2D uNM;
vec4 disc(vec2 p,float T){float a=-.34;p=mat2(cos(a),sin(a),-sin(a),cos(a))*p;vec2 q=vec2(p.x,p.y/.15);float r=length(q),an=atan(q.y,q.x)/6.2831853,t=(r-.70)/2.1;vec4 o=vec4(0.);
  if(t>0.&&t<1.){float sp=T*.030/(.35+r*.5);vec4 n1=textureLod(uNM,vec2(an+sp,r*.42),1.),n2=textureLod(uNM,vec2(an*3.+sp*3.,r*.16+.3),1.),n3=textureLod(uNM,vec2(an*7.+sp*7.,r*.5+n1.r*.12),1.);
    float s=smoothstep(.36,.70,n1.r*.45+n1.b*.25+n3.a*.30),torn=smoothstep(.30,.66,n2.r+.32*(1.-t)-.10),side=mix(.40,1.9,smoothstep(1.5,-1.5,p.x)),h=pow(1.-t,1.9);
    vec3 c=mix(vec3(.62,.15,.030),vec3(1.,.55,.23),smoothstep(.15,.75,s));c=mix(c,vec3(1.,.90,.80),clamp(h*1.15-.12+s*.18*h,0.,1.));
    float al=clamp((.16+s)*torn*(.35+h*1.4),0.,.95)*smoothstep(0.,.03,t)*smoothstep(1.,.55,t);o=vec4(c*al*(.32+1.25*h)*side,al);}
  return o;}${SAFE}
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
// a mass bends the light around it: uMass is place, Einstein radius, shadow; uRing is a wave leaving a point: place, radius, strength
void main(){vec2 u=vUv,as=vec2(uAsp,1.);float dark=1.;vec3 halo=vec3(0.);vec3 lift=vec3(1.);
  // just past the horizon the whole sky is squeezed into one small bright circle; then it opens
  if(uOpen.x<9.){vec2 d=(vUv-.5)*as;float r=length(d)+1e-5,s=r/uOpen.x,px=1.5/float(textureSize(uM,0).y)/uOpen.x,k=1.-uOpen.y;
    // light that went once more around the hole: the same sky again, turned inside out, as a thin fainter ring
    float ec=0.;if(s>1.01&&s<1.10){float x=(s-1.052)/.020;ec=smoothstep(1.,.3,abs(x))*.34*k;if(ec>0.){r*=1.;s=mix(.98,.25,x*.5+.5);d=-d;}}
    float rs=mix(r,.47*min(1.,uAsp)*(s*.72+.28*s*s*s*s*s),k);u=.5+d/r*rs/as;float s0=length(d)/uOpen.x;dark*=max(1.-smoothstep(1.-px-.004,1.+px,s0),ec);s=s0;
    float e=smoothstep(.55,1.,s);lift=mix(vec3(1.),vec3(1.15,1.45,2.1)*(1.+1.6*e*e),k);
    float o=max(0.,s-1.),q=(s-.985)/(.006+px);halo+=k*(vec3(.80,.90,1.)*exp(-q*q)*.11+vec3(.34,.50,1.)*exp(-o*uOpen.x*34.)*step(1.,s)*.045);float up=smoothstep(.0128,.026,uOpen.x);dark*=up;halo*=up;}  // it comes up out of the dark, a point at first
  for(int i=0;i<2;i++){vec4 m=uMass[i];if(m.z>.0005){vec2 d=(vUv-m.xy)*as;float r=length(d)+1e-5,E=m.z,x=r/E,f=E*E/(r*r+E*E*.012)*exp(-x*x*.035);float tw=.55*exp(-x*.9);
      vec2 s=d*(1.-f);s=mat2(cos(tw),sin(tw),-sin(tw),cos(tw))*s;u+=(s-d)/as;
      if(m.w>.001){float R=E*.50,px=1.5/float(textureSize(uM,0).y);dark*=1.-m.w*(1.-smoothstep(R-px*2.,R+px*2.+E*.05,r));float g=abs(r-R*1.10),up=.40+.75*smoothstep(-R,R,d.y-d.x*.354),sd=mix(.55,1.5,smoothstep(R,-R,d.x));vec3 warm=vec3(1.,.80,.58);
        halo+=m.w*(vec3(1.,.95,.90)*(1.-smoothstep(px*.6,px*2.4,g))*.9+warm*up*sd*(smoothstep(R*.99,R*1.06,r)*exp(-(r-R)/E*8.5)*.85+exp(-g/E*3.2)*.055));
        vec4 k=disc(d/E,uTime.w)*m.w;float fr=smoothstep(.015,-.015,(d.y-d.x*.354)/E);float vis=mix(smoothstep(R*.98,R*1.03,r),1.,fr);dark*=1.-k.a*vis;halo=halo*(1.-k.a*vis)+k.rgb*vis;}}
  }
  for(int i=0;i<6;i++){vec4 q=uRing[i];if(q.w>.002){vec2 d=(vUv-q.xy)*as;float r=length(d)+1e-5,w=.045+q.z*.10,k=(r-q.z)/w,b=exp(-k*k);
    // a gravitational wave squeezes one way while it stretches the other
    float pol=i>0?1.+.55*cos(2.*atan(d.y,d.x)+q.z*5.+float(i)*1.9):1.;u-=d/r/as*b*k*q.w*.055*pol;
    float x=(r-q.z)/(.0035+q.z*.006),tr=r<q.z?exp((r-q.z)*13.):0.;halo+=(mix(uTint,vec3(1.),.45)*exp(-x*x)*(i>0?.40*pol:.62)+uTint*tr*(i>0?0.:.055))*q.w;}}
  u=clamp(u,.001,.999);vec2 v=u-uVan;float ed=dot(v,v);vec3 c;float w=uWarp;
  if(w>.004){float j=h(gl_FragCoord.xy);c=vec3(0.);float tot=0.;
    for(int i=0;i<${blur};i++){float t=(float(i)+j)/${blur}.;float k=1.-w*t*.045*smoothstep(.0,.35,ed);
      vec2 a=uVan+v*k;float g=1.-t*.5;c+=vec3(texture2D(uM,uVan+v*(k+w*.002*ed*4.)).r,texture2D(uM,a).g,texture2D(uM,uVan+v*(k-w*.002*ed*4.)).b)*g;tot+=g;}c/=tot;}
  else if(uTime.x>.004){  // a long exposure: light smears around the mass, and red and blue part
    vec4 m=uMass[0];vec2 d=(u-m.xy)*as;float r=length(d),f=uTime.x*exp(-r/max(m.z,.01)*.22),j=h(gl_FragCoord.xy),tot=0.;c=vec3(0.);
    for(int i=0;i<${Math.max(blur, 12)};i++){float t=(float(i)+j)/${Math.max(blur, 12)}.-.5,a=t*f*.5,ca=f*.010;mat2 q=mat2(cos(a),sin(a),-sin(a),cos(a));vec2 e=q*d;float g=1.-abs(t)*.9;c+=vec3(texture2D(uM,m.xy+e*(1.+ca)/as).r,texture2D(uM,m.xy+e/as).g,texture2D(uM,m.xy+e*(1.-ca)/as).b)*g;tot+=g;}c/=tot;
    float x=length((vUv-m.xy)*as);c*=mix(vec3(1.),vec3(1.22,.92,.74),uTime.x*exp(-x/max(m.z,.01)*.8));c=mix(c,vec3(dot(c,vec3(.3,.5,.2))),uTime.x*.22);c*=1.-uTime.x*.55*smoothstep(.15,1.05,x);}
  else{c=texture2D(uM,u).rgb;vec2 px=1./vec2(textureSize(uM,0));vec3 b=texture2D(uM,u+vec2(px.x,0)).rgb+texture2D(uM,u-vec2(px.x,0)).rgb+texture2D(uM,u+vec2(0,px.y)).rgb+texture2D(uM,u-vec2(0,px.y)).rgb;
    vec3 lo=min(c,b*.25)*.8,hi=max(c,b*.25)*1.25+.02;c=clamp(c+(c-b*.25)*uSharp,lo,hi);}
  c=ok(c);c+=ok(texture2D(uG,u).rgb)*uBloom;c*=lift;c=c*dark+halo;
  if(uTime.y>.003){vec2 e=(vUv-uMass[0].xy)*as;c+=(mix(uTint,vec3(1.),.5)*exp(-abs(e.y)*150.)*exp(-abs(e.x)*1.7)*.9+vec3(1.,.9,.8)*exp(-dot(e,e)*26.)*.55)*uTime.y;}  // the release: one wide flare
  c*=1.-smoothstep(.25,1.05,length((vUv-.5)*vec2(min(uAsp,1.3),1.)))*.46;
  c=min(c,.68)+.32*tanh(max(c-.68,0.)/.42);c=mix(12.92*c,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));
  c=max(vec3(0.),c-.022)*1.0225;float lum=max(c.r,max(c.g,c.b));c+=(h(gl_FragCoord.xy)-.5)*.006*smoothstep(.0,.03,lum);gl_FragColor=vec4(c*uFade,1.);}`;

// Aether: a ring woven from light, with bright knots
// Starlink: the night side of a living world, sunrise on its edge
// ── Detail layers ────────────────────────────────────────────────
// Hyperspace: threads of light on the wall of a tunnel around the camera
// A ring of light that leaves each cover as you arrive

// ── The real universe ────────────────────────────────────────────
// A photograph with depth: bright gas stands out from dark gas, so the camera
// can approach it, drift past its ridges and fly through it.
export const PHOTO_VS = /* glsl */`uniform sampler2D uMap;uniform float uDepth,uCore,uT,uLod;uniform vec2 uPt,uMid;varying vec2 vUv;varying float vD;
float lum(vec2 u,float l){vec3 c=textureLod(uMap,u,l).rgb;return sqrt(dot(c,vec3(.34,.40,.26)));}
void main(){vUv=uv;float e=.03;float h=(lum(uv+vec2(e,e),uLod)+lum(uv+vec2(-e,e),uLod)+lum(uv+vec2(e,-e),uLod)+lum(uv-e,uLod))*.25*.8+lum(uv,uLod-1.)*.2;
  float r=length(uv-uMid);vec3 p=position;p.z+=(h-.28)*uDepth+uCore*exp(-r*r*22.);vec4 w=modelMatrix*vec4(p,1.);
  float k=length(modelMatrix[1].xyz);w.xy+=(h-.25+uCore*exp(-r*r*22.)*1.5)*k*.045*(uPt+vec2(sin(uT*.13),cos(uT*.11))*.45);
  vec4 v=viewMatrix*w;vD=length(v.xyz);gl_Position=projectionMatrix*v;}`;
export const PHOTO_FS = /* glsl */`uniform sampler2D uMap;uniform float uO,uLight,uNear,uBeat,uMus;uniform vec2 uRes;uniform vec4 uText;varying vec2 vUv;varying float vD;
void main(){vec3 c=texture2D(uMap,vUv).rgb;float l=max(c.r,max(c.g,c.b));c*=uLight*(1.+l*l*.35)*(1.+uBeat*.10);c*=mix(uMus,pow(uMus,1.6),smoothstep(.75,.15,l));
  vec2 q=(gl_FragCoord.xy/uRes-uText.xy)/uText.zw;c*=1.-uNear*.80*(1.-smoothstep(.35,1.15,length(q)));
  c*=1.-uNear*.62*smoothstep(.84,1.,gl_FragCoord.y/uRes.y);gl_FragColor=vec4(c*uO*smoothstep(30.,330.,vD),1.);}`;
// Real galaxies and stars cut from the Webb Deep Field, so far away they never move
export const FIELD_VS = /* glsl */`attribute vec3 aP;attribute vec3 aC;attribute vec3 aK;varying vec2 vUv;varying float vA;uniform float uAsp,uO;
void main(){vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(aP,1.);float s=sin(aK.y),c=cos(aK.y);vec2 q=mat2(c,s,-s,c)*position.xy*aK.x;
  p.xy+=q*vec2(1./uAsp,1.)*p.w;gl_Position=vec4(p.xy,p.w*.99995,p.w);vUv=(aC.xy+(position.xy+.5)*vec2(1.,2.)*aC.z);vA=aK.z*uO;gl_Position.z=gl_Position.w*.99999;}`;
export const FIELD_FS = /* glsl */`uniform sampler2D uMap;varying vec2 vUv;varying float vA;void main(){gl_FragColor=vec4(texture2D(uMap,vUv).rgb*vA*1.25,1.);}`;
// Satellites: brushed metal, gold foil and solar cells, sunlit from the horizon with blue light from the Earth below
export const SAT_VS = /* glsl */`attribute float aK;varying vec3 vN,vW,vO;varying vec2 vUv;varying float vK;void main(){vUv=uv;vO=position;vK=aK;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
export const SAT_FS = /* glsl */`varying vec3 vN,vW,vO;varying vec2 vUv;varying float vK;uniform vec3 uL,uE;uniform float uDim;uniform sampler2D uNM;
float ln(float x,float w){float f=fwidth(x);float d=abs(fract(x-.5)-.5);return (1.-smoothstep(w,w+max(f,.002),d))*smoothstep(.60,.16,f);}
// what a mirror up there would see: the bright planet below, a thin blue edge, black space above
vec3 env(vec3 r){float d=dot(r,-uE);return mix(vec3(.17,.25,.36),vec3(.42,.58,.80),smoothstep(-.35,.08,d))*smoothstep(.22,.02,d)*(.35+.65*uDim)+vec3(.004,.006,.010);}
float ggx(float h,float a){float d=h*h*(a*a-1.)+1.;return a*a/(3.1416*d*d);}
void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vW);if(dot(N,V)<0.)N=-N;vec3 a,F;float ro;float k=floor(vK+.5);vec2 s=vO.xz;
  if(k==1.){  // solar cells: dark blue silicon under glass, silver fingers, the seams between cells
    vec2 c=vec2(vO.x*2.6,vO.z*4.4),id=floor(c);float v=fract(sin(dot(id,vec2(12.98,78.23)))*43758.5);
    a=mix(vec3(.007,.011,.034),vec3(.013,.021,.060),v);float g=max(ln(c.x,.030),ln(c.y,.030)),b=max(ln(c.x*3.,.03),0.)*.35;a=mix(a,vec3(.20,.21,.25),g*.42);a=mix(a,vec3(.10,.11,.15),b*(1.-g));
    F=vec3(.045);ro=.13+.05*v;N=normalize(N+vec3(v-.5,0.,fract(v*7.)-.5)*.018);}
  else if(k==2.){a=vec3(.56,.57,.59);float g=max(ln(vUv.x*8.,.05),ln(vUv.y*8.,.05)),e=max(step(.96,abs(vUv.x*2.-1.)),step(.96,abs(vUv.y*2.-1.)));a*=1.-g*.16;a=mix(a,vec3(.20,.21,.22),e);F=vec3(.05);ro=.42;}
  else if(k==3.){vec4 q=texture2D(uNM,s*.33+vO.y),w=texture2D(uNM,s*1.1+.4);a=vec3(.40,.31,.17);F=vec3(.92,.70,.38);ro=.24;N=normalize(N+vec3(q.r-.5,(w.b-.5)*.6,q.g-.5)*1.5+vec3(w.a-.5,0.,w.r-.5)*.8);}
  else if(k==4.){a=vec3(.006);F=vec3(.09);ro=.05;}
  else{vec4 q=texture2D(uNM,s*.21);a=vec3(.36,.37,.39)*(.86+.28*q.a);float g=max(ln(s.x*1.6,.012),ln(s.y*1.3,.012));a*=1.-g*.5;F=vec3(.50,.51,.53);ro=.34+.12*q.r;}
  float nl=max(0.,dot(N,uL)),nv=max(.02,dot(N,V));vec3 H=normalize(uL+V),R=reflect(-V,N);vec3 f=F+(1.-F)*pow(1.-nv,5.),fs=F+(1.-F)*pow(1.-max(0.,dot(H,V)),5.);
  vec3 sun=vec3(1.,.965,.91)*3.1*uDim,below=vec3(.20,.30,.44)*max(0.,dot(N,uE)*.5+.5)*(.25+.75*uDim);
  vec3 c=a*(sun*nl*.40+below*.75)+fs*min(4.,ggx(max(0.,dot(N,H)),ro))*nl*sun*.16+f*env(R)*(k==1.?1.35:1.)*(1.-ro*.6);
  // moonlight and the glow of the horizon keep an edge on them in the dark
  c+=(a*.55+F*.10)*vec3(.30,.38,.52)*(.35+.65*max(0.,dot(N,normalize(vec3(-.4,.8,.45)))))*(1.-uDim)*.50+vec3(.16,.26,.48)*pow(1.-nv,3.)*.30;
  gl_FragColor=vec4(min(c,vec3(3.)),1.);}`;

// The Earth now: NASA's cloud-free daytime map where the sun is up, measured city lights where it is not
export const EARTH_FS = /* glsl */`varying vec3 vN,vW,vO;uniform sampler2D uDay,uDayR,uNig,uNigR,uCl;uniform vec3 uL;uniform mat3 uG;uniform float uT,uBeat,uLon,uHas,uNear,uMus;uniform vec4 uMine;uniform vec2 uRes;uniform vec4 uText;${TRI}
void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vW),g=uG*N;float lat=asin(clamp(g.z,-1.,1.))*57.29578,rel=atan(g.y*cos(uLon)-g.x*sin(uLon),g.x*cos(uLon)+g.y*sin(uLon))*57.29578;
  vec2 b=vec2((rel+uLon*57.29578)/360.+.5,lat/180.+.5),r=vec2(rel/180.+.5,(lat+57.)/135.);
  float in1=uHas*smoothstep(0.,.03,r.x)*smoothstep(1.,.97,r.x)*smoothstep(0.,.03,r.y)*smoothstep(1.,.97,r.y);
  vec3 d=mix(texture2D(uDay,b).rgb,texture2D(uDayR,r).rgb,in1);float n=mix(texture2D(uNig,b).r,texture2D(uNigR,r).r,in1);
  float mu=max(0.,dot(N,V)),nl=dot(N,uL),day=smoothstep(-.09,.16,nl),sun=max(0.,nl);
  float sea=smoothstep(.0,.04,d.b-max(d.r,d.g)*1.15)*(1.-smoothstep(.25,.6,d.r));
  vec3 Lg=uG*uL;float drift=uT*.0000035;vec3 g2=normalize(g+Lg*.0035);vec2 b2=vec2((atan(g2.y*cos(uLon)-g2.x*sin(uLon),g2.x*cos(uLon)+g2.y*sin(uLon))*57.29578+uLon*57.29578)/360.+.5,asin(clamp(g2.z,-1.,1.))/3.14159265+.5);
  float polar=smoothstep(82.,66.,abs(lat)),c0=texture2D(uCl,b+vec2(drift,0.)).r*polar,c1=texture2D(uCl,b2+vec2(drift,0.)).r*polar,fz=tri(g*vec3(1.,1.,1.5),7.).b*.30+tri(g+.1,19.).b*.32+tri(g+.3,47.).b*.23+tri(g+.7,117.).a*.15;
  float cl=clamp(c0+(fz-.55)*4.2*c0*(1.05-c0),0.,1.);cl=smoothstep(.05,.90,cl);float shade=1.-.55*smoothstep(.05,.8,c1)*(1.-cl),relief=clamp(1.+(c0-c1)*1.5,.55,1.45);
  d=mix(d,vec3(dot(d,vec3(.3,.5,.2))),-.10);d=mix(d,d*.55+vec3(.004,.016,.040),sea*.5);
  vec3 warm=mix(vec3(1.,.50,.24),vec3(1.,.97,.92),smoothstep(0.,.32,nl));vec3 lit=mix(d*2.05*shade,vec3(.86,.89,.93)*relief,cl*.94)*warm*(.10+1.05*pow(sun,.72))*day;
  float sp=pow(max(0.,dot(reflect(-V,N),uL)),42.)*sea*(1.-cl);float gl=pow(max(0.,dot(reflect(-V,N),uL)),9.)*sea*(1.-cl);lit+=vec3(1.,.90,.74)*(sp*.34+gl*.045)*day*shade;
  float c=pow(n,1.25);vec3 dark=d*vec3(.040,.056,.092)+vec3(.0024,.0052,.0135)+vec3(.020,.027,.042)*cl*(.55+.6*relief);
  dark+=mix(vec3(1.,.50,.17),vec3(1.,.83,.58),smoothstep(.1,.85,n))*c*1.9*(1.-cl*.72)*(.4+.6*smoothstep(.02,.35,mu))*(1.+uBeat*.12)*uMus;
  vec3 o=lit+dark*(1.-day);float f=pow(1.-mu,3.2);o=mix(o,vec3(.20,.42,.86)*(.20+.90*pow(sun,.6)),f*day*.62);
  if(uMine.w>.001){float a=acos(clamp(dot(g,uMine.xyz),-1.,1.))*57.29578,b=.5+.5*sin(uT*1.6);  // the visitor's own light
    o+=vec3(1.,.80,.46)*uMine.w*(exp(-a*a*9.)*2.6+exp(-a*1.5)*(.26+.12*b))+vec3(1.,.86,.6)*uMine.w*exp(-pow((a-mod(uT,4.5)*2.2)*2.4,2.))*.34*(1.-mod(uT,4.5)/4.5);}
  o+=vec3(1.,.42,.16)*exp(-pow((nl-.01)/.07,2.))*pow(1.-mu,2.)*.17;o+=vec3(.05,.12,.34)*pow(1.-mu,6.)*(1.-day)*.35;
  vec2 k=(gl_FragCoord.xy/uRes-uText.xy)/uText.zw;o*=1.-uNear*.60*(1.-smoothstep(.35,1.15,length(k)));gl_FragColor=vec4(o,1.);}`;
// The atmosphere seen edge-on: blue in daylight, copper at the edge of night, a faint airglow in the dark
export const AIR_FS = /* glsl */`varying vec3 vN,vW;uniform vec3 uL;uniform float uTop;void main(){vec3 V=normalize(cameraPosition-vW),N=normalize(vN);float x=clamp(max(0.,dot(-N,V))/uTop,0.,1.);
  float nl=dot(N,uL),day=smoothstep(-.22,.14,nl),s=pow(max(0.,dot(-V,uL)),14.);vec3 c=mix(vec3(.05,.16,.52),vec3(.46,.70,1.),pow(x,5.))*pow(x,3.6)*(.035+.80*day+.9*s);
  c+=vec3(1.,.46,.18)*pow(x,9.)*exp(-pow((nl+.05)/.11,2.))*(.35+1.3*s);c+=vec3(.14,.24,.13)*exp(-pow((x-.46)/.08,2.))*.09*(1.-day);gl_FragColor=vec4(c,1.);}`;
export const SUN_FS = /* glsl */`varying vec2 vUv;varying float vD;uniform float uO;void main(){vec2 p=(vUv-.5)*2.;float r=length(p);float e=smoothstep(1.,.25,r);
  vec3 c=vec3(1.,.94,.82)*.00042/(r*r+.00020)*exp(-r*5.)*1.2+vec3(1.,.66,.36)*exp(-r*12.)*.16+vec3(.16,.34,.95)*exp(-r*5.)*.04;gl_FragColor=vec4(c*e*uO,1.);}`;
