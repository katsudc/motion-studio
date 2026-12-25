/**
 * The GLSL. Quad modes: 0 surface, 1 glyph or icon, 2 image tile, 3 outline stroke, 4 play/pause, 5 plus/check, 7 pool of light, 8 energised bar.
 *
 * Origin: src/feel-every-beat-v2/engine/shaders.ts
 * Extraction: parametrised: frame size, bloom spill and the finishing numbers are written into the same text
 */
import type { EngineConfig } from "../configuration/engine";

/** A GLSL float literal. */
const f = (v: number) => (Number.isInteger(v) ? v.toFixed(1) : String(v));
export const makeShaders = ({ frame, spill, finish }: EngineConfig) => {
  const [W, H, hw, hh] = [frame.width, frame.height, frame.width / 2, frame.height / 2].map(f);
  const aspect = (frame.width / frame.height).toFixed(4);
  const room = +(1 - finish.shoulder).toFixed(6);
  /** Interface quads: every mode is resolution independent, so the camera can push in without softening. */
  const QUAD_VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 corner;
layout(location=1) in vec4 i0; layout(location=2) in vec4 i1; layout(location=3) in vec4 i2; layout(location=4) in vec4 i3;
layout(location=5) in vec4 i4; layout(location=6) in vec4 i5; layout(location=7) in vec4 i6; layout(location=8) in vec4 i7;
layout(location=9) in vec4 i8; layout(location=10) in vec4 i9; layout(location=11) in vec4 i10; layout(location=12) in vec4 i11;
uniform mat4 uView; uniform vec4 uProj; uniform vec3 uLens; uniform vec2 uJit; uniform vec2 uAA;
out vec2 vL; out vec2 vUv; out vec3 vW; out float vDepth;
flat out vec4 f0, f1, f3, f4, f5, f6, f7, f8, f9, f10, f11;
void main(){
  vec2 half_ = vec2(i1.w, i2.w); float pad = i8.z;
  vec2 loc = corner*(half_+pad);
  vec3 w = i0.xyz + i1.xyz*loc.x + i2.xyz*loc.y;
  vec4 v = uView*vec4(w,1.0); float d = -v.z;
  v.xy += uLens.xy*(d/uLens.z - 1.0);
  vec4 c = vec4(v.x*uProj.x, v.y*uProj.y, v.z*uProj.z+uProj.w, d);
  c.xy += (uLens.xy/max(1e-6, uJit.x))*i8.w*2.0/vec2(${W},${H})*c.w;
  /* The lens is sharpest in the middle and lets go toward the corners. */
  vec2 n = d > 1.0 ? c.xy/c.w : vec2(0.0); float rim = uJit.y*smoothstep(0.35, 1.25, length(n*vec2(1.0,0.78)));
  c.xy += (uLens.xy/max(1e-6, uJit.x))*rim*2.0/vec2(${W},${H})*c.w;
  c.xy += uAA*c.w; gl_Position = c;
  vDepth = d;
  vL = loc; vW = w; vec2 t = loc/half_*0.5+0.5; vUv = mix(i3.xy, i3.zw, vec2(t.x, 1.0-t.y));
  f0=i0; f1=vec4(half_, i8.x, i8.y); f3=i3; f4=i4; f5=i5; f6=i6; f7=i7; f8=i8; f9=i9; f10=i10; f11=i11;
}`;

  const QUAD_FS = `#version 300 es
precision highp float;
in vec2 vL; in vec2 vUv; in vec3 vW; in float vDepth;
uniform vec4 uProj; uniform vec3 uLens; uniform vec2 uJit; uniform float uSoftK;
/* Softness is worked out per pixel, so a long panel can run past the lens and stay correct. */
float vSoft;
flat in vec4 f0, f1, f3, f4, f5, f6, f7, f8, f9, f10, f11;
uniform sampler2D uGlyph, uCover; uniform vec4 uLightA, uLightACol, uLightB, uLightBCol, uKey, uBox, uBoxCol; uniform vec3 uEye;
layout(location=0) out vec4 oCol; layout(location=1) out vec4 oGlow;
float rr(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return min(max(q.x,q.y),0.0)+length(max(q,0.0))-r; }
float seg(vec2 p, vec2 a, vec2 b){ vec2 u=p-a,v=b-a; return length(u-v*clamp(dot(u,v)/dot(v,v),0.0,1.0)); }
float cov(float d, float px){ float w = px*(0.55+vSoft); return smoothstep(w, -w, d); }
/* Inverse-square style falloff: bright close to the source, gone quickly. */
float fall(vec3 d, float r){ float k=1.0/(1.0+dot(d,d)/(r*r)); return k*k*k; }
/* What the interface mirrors: one soft box hanging in a dark room. It slides as the camera tilts and turns. */
float mirror(){ vec3 V=normalize(vW-uEye); vec2 q=(V.xy-uBox.xy)/uBox.zw; return exp(-dot(q,q))*(0.30+0.70*pow(max(0.0,1.0-abs(V.z)),1.5)); }
float quadSdf(vec2 p, vec2 a, vec2 b, vec2 c, vec2 e){
  vec2 v0[4]; v0[0]=a; v0[1]=b; v0[2]=c; v0[3]=e; float d=dot(p-a,p-a), s=1.0;
  for(int i=0,j=3;i<4;j=i,i++){ vec2 ed=v0[j]-v0[i], w=p-v0[i]; vec2 q=w-ed*clamp(dot(w,ed)/max(dot(ed,ed),1e-9),0.0,1.0); d=min(d,dot(q,q));
    bvec3 k=bvec3(p.y>=v0[i].y, p.y<v0[j].y, ed.x*w.y>ed.y*w.x); if(all(k)||all(not(k))) s=-s; }
  return s*sqrt(d);
}
/* distance along a rounded rectangle, clockwise from top centre */
float along(vec2 p, vec2 b, float r, out float total){
  float W=b.x-r, H=b.y-r, q=1.5707963*r; total=4.0*W+4.0*H+4.0*q; vec2 a=abs(p);
  float s; vec2 c=a-vec2(W,H); bool cor=c.x>0.0&&c.y>0.0; float th=cor?atan(c.x,c.y):0.0;
  if(cor) s=W+th*r; else if(c.y>0.0||(c.y-r)>(c.x-r)) s=min(a.x,W); else s=W+q+(H-clamp(a.y,0.0,H));
  float half1=2.0*W+4.0*H+0.0; float hp=total*0.5;
  if(p.y<0.0) s=hp-s; if(p.x<0.0) s=total-s; return s;
}
void main(){ vSoft = uSoftK*(uJit.x*${hw}*uProj.x*abs(1.0/uLens.z - 1.0/max(vDepth,1.0)) + f8.w + uJit.y*smoothstep(0.35, 1.25, length((gl_FragCoord.xy/vec2(${hw},${hh})-1.0)*vec2(1.0,0.78))));
  int m=int(f0.w+0.5); vec2 h=f1.xy; float r=min(f1.z,min(h.x,h.y)), sw=f1.w;
  float px=max(length(vec2(dFdx(vL.x),dFdy(vL.x))),length(vec2(dFdx(vL.y),dFdy(vL.y)))); 
  float ty=clamp(0.5-vL.y/(2.0*h.y),0.0,1.0); vec4 col=mix(f4,f5,ty); vec3 em=vec3(0.0); float a=0.0, lit=f11.y;
  if(m==0){
    float d=rr(vL,h,r), g=max(fwidth(d),1e-5), fe=f9.y;
    float body=fe>0.0?smoothstep(fe,-fe,d):cov(d,g);
    vec3 c=col.rgb; float ca=col.a;
    if(lit>0.0){
      float k=exp(-dot(vW.xy-uKey.xy,vW.xy-uKey.xy)/(uKey.z*uKey.z)); c*=mix(1.0,k*uKey.w,min(lit,1.0));
      c+=lit*(uLightACol.rgb*fall(vW-uLightA.xyz,uLightA.w)+uLightBCol.rgb*fall(vW-uLightB.xyz,uLightB.w))*0.10+lit*uBoxCol.rgb*mirror();
    }
    a=body*ca; vec3 outc=c*a;
    if(sw>0.0){
      float w=max(sw,g*0.9), sc=min(1.0,sw/(g*0.9)); float st=cov(d,g)*(1.0-cov(d+w,g))*f6.a*sc; float top=mix(1.0,clamp(vL.y/h.y*0.5+0.5,0.0,1.0)*1.7+0.15,f9.x);
      vec3 ex=(uLightACol.rgb*fall(vW-uLightA.xyz,uLightA.w*1.5)+uLightBCol.rgb*fall(vW-uLightB.xyz,uLightB.w*1.5))*lit; vec3 sc3=f6.rgb;
      st=min(1.0,st*(top+dot(ex,vec3(0.9))+lit*7.0*mirror())); outc=outc*(1.0-st)+(sc3+ex*0.5)*st; a=a*(1.0-st)+st; em+=ex*st*0.10;
    }
    em+=f7.rgb*body; oCol=vec4(outc,a*f7.a); oGlow=vec4(em,a*f7.a);
  } else if(m==1){
    float t=texture(uGlyph,vUv,log2(1.0+vSoft*1.6)-0.7).r; 
    a=t*col.a; vec3 c=col.rgb;
    if(f11.w>0.0){ /* a light passing by catches the letters' edges on the side that faces it */
      float dx=f11.z-vW.x; vec2 perU=(f3.zw-f3.xy)/(2.0*h); float w=2.6; float o1=texture(uGlyph,vUv+vec2(sign(dx)*w,0.0)*perU).r, o2=texture(uGlyph,vUv+vec2(0.0,-w)*perU).r;
      float rim=clamp(t-o1,0.0,1.0)+0.45*clamp(t-o2,0.0,1.0); float b=min(1.0,rim)*f11.w*exp(-abs(dx)/260.0); c=mix(c,f6.rgb,b); em+=f6.rgb*b*0.22; }
    if(f9.w>0.0){ a*=smoothstep(f9.z+f9.w,f9.z,vL.x); }
    em+=f7.rgb; oCol=vec4(c*a,a*f7.a); oGlow=vec4(em*a,a*f7.a);
  } else if(m==2){
    float d=rr(vL,h,r), g=max(fwidth(d),1e-5); vec3 t=texture(uCover,vUv,log2(1.0+vSoft*1.6)-0.5).rgb; a=cov(d,g)*f4.a; vec3 c=t*f4.rgb;
    float s=(vL.x*0.8+vL.y*0.6)/h.x-f11.z; c+=f6.rgb*exp(-s*s*9.0)*f11.w; c+=uBoxCol.rgb*mirror()*0.55; c+=t*(uLightACol.rgb*fall(vW-uLightA.xyz,uLightA.w)+uLightBCol.rgb*fall(vW-uLightB.xyz,uLightB.w))*0.35; 
    float e=cov(d,g)*(1.0-cov(d+max(1.2,g),g)); c+=e*f6.a*vec3(1.0)*(vL.y/h.y*0.5+0.5);
    oCol=vec4(c*a,a); oGlow=vec4((c*f5.a+f7.rgb)*a,a);
  } else if(m==3){
    float d=rr(vL,h,r), T; float s=along(vL,h,r,T); float s0=f9.x*T, s1=f9.y*T; float c0=mod(s-s0,T); float len=s1-s0; float over=c0<=len?0.0:min(c0-len,T-c0);
    float dd=length(vec2(d,over))-sw*0.5; float g=max(px,1e-5); a=cov(dd,g)*f4.a*step(1e-4,len); float on=c0<=len?c0:(c0-len<T-c0?len:0.0); float hd=exp(-(len-on)/max(f9.z,1.0));
    vec3 c=mix(f4.rgb,f5.rgb,hd*f5.a); oCol=vec4(c*a,a*f7.a); oGlow=vec4(f7.rgb*(0.55+0.9*hd*f5.a)*a,a*f7.a);
  } else if(m==4){
    /* play (0) to pause (1), the two halves of the triangle become the bars */
    float k=f9.x, u=h.y; vec2 p=vL/u; vec2 A=mix(vec2(-.62,.80),vec2(-.62,.80),k),B=mix(vec2(.075,.405),vec2(-.20,.80),k),C=mix(vec2(.075,-.405),vec2(-.20,-.80),k),D=vec2(-.62,-.80);
    vec2 E=mix(vec2(.055,.415),vec2(.20,.80),k),F=mix(vec2(.80,.0),vec2(.62,.80),k),G=mix(vec2(.80,-.0),vec2(.62,-.80),k),H=mix(vec2(.055,-.415),vec2(.20,-.80),k);
    float rd=.075; float d=min(quadSdf(p,A,B,C,D),quadSdf(p,E,F,G,H))*u-rd*u; a=cov(d,px)*col.a; oCol=vec4(col.rgb*a,a*f7.a); oGlow=vec4(f7.rgb*a,a*f7.a);
  } else if(m==5){
    /* plus (0) to check (1) */
    float k=f9.x,u=h.y; vec2 p=vL/u; float e=smoothstep(0.0,1.0,k);
    float d=min(seg(p,mix(vec2(-.62,0.),vec2(-.60,.02),e),mix(vec2(.62,0.),vec2(-.16,-.42),e)),seg(p,mix(vec2(0.,-.62),vec2(-.16,-.42),e),mix(vec2(0.,.62),vec2(.62,.46),e)))*u-sw*0.5;
    a=cov(d,px)*col.a; oCol=vec4(col.rgb*a,a*f7.a); oGlow=vec4(f7.rgb*a,a*f7.a);
  } else if(m==8){
    /* An energised bar: deep at the foot, saturated in the body, near white only at the moving edge. */
    float d=rr(vL,h,r); a=cov(d,max(fwidth(d),1e-5))*f4.a; float y=vL.y+h.y, under=2.0*h.y-y, v=clamp(y/f9.z,0.0,1.0), xn=vL.x/h.x;
    vec3 c=mix(f4.rgb,f5.rgb,smoothstep(0.02,0.58,v)); c=mix(c,f6.rgb,smoothstep(0.62,1.06,v)*0.55*f9.y+0.92*f9.y*exp(-under/f9.x));
    c*=0.80+0.20*sqrt(max(0.0,1.0-xn*xn*0.9)); float fl=(y-f9.w)/38.0; c+=f5.rgb*exp(-fl*fl)*0.22*smoothstep(0.12,0.4,v); c+=f6.rgb*0.16*smoothstep(0.70,0.97,-xn)*smoothstep(0.0,0.4,v);
    c=mix(c,f6.rgb,f6.a); oCol=vec4(c*a,a); oGlow=vec4(f7.rgb*(0.25+0.75*exp(-under/(f9.x*2.2)))*a,a);
  } else {
    /* 7: a pool of light confined to a rounded rectangle; additive */
    float d=rr(vL,h,r); vec2 q=(vL-f9.xy)/f9.zw; a=cov(d,max(fwidth(d),1e-5))*exp(-dot(q,q))*f4.a; oCol=vec4(mix(f4.rgb,f5.rgb,clamp(q.x*0.5+0.5,0.0,1.0))*a,0.0); oGlow=vec4(f7.rgb*a,0.0);
  }
  vec4 cl=f10; if(cl.z>cl.x){ float fe=max(f11.x,1e-3); vec2 e0=smoothstep(cl.xy-fe,cl.xy+fe*0.0+0.001,vL), e1=smoothstep(cl.zw+fe,cl.zw-0.001,vL); float k=e0.x*e0.y*e1.x*e1.y; oCol*=k; oGlow*=k; }
}`;

  /** Ribbons: thin wires and the light trail. One continuous strip, so there are no beads at the joints. */
  const LINE_VS = `#version 300 es
precision highp float;
layout(location=0) in vec4 aPos; layout(location=1) in vec4 aTan; layout(location=2) in vec4 aCol; layout(location=3) in vec4 aGlow; layout(location=4) in vec4 aCore;
uniform mat4 uView; uniform vec4 uProj; uniform vec3 uLens; uniform vec2 uJit; uniform vec2 uAA; uniform float uSoftK;
out vec2 vD; out float vHw; out vec4 vCol; out vec4 vGlow; out vec4 vCore; out float vSoft;
vec4 pj(vec3 w, out float d){ vec4 v=uView*vec4(w,1.0); d=max(-v.z,1.0); v.xy+=uLens.xy*(d/uLens.z-1.0); return vec4(v.x*uProj.x,v.y*uProj.y,v.z*uProj.z+uProj.w,d); }
void main(){
  float d,d2; vec4 c=pj(aPos.xyz,d); vec4 e=pj(aPos.xyz+aTan.xyz,d2); vec2 R=vec2(${hw},${hh});
  vec2 dir=e.xy/e.w*R-c.xy/c.w*R; dir=length(dir)>1e-5?normalize(dir):vec2(1.0,0.0); vec2 n=vec2(-dir.y,dir.x);
  float s=${hw}*uProj.x/d; float hw=max(aTan.w*s,0.35); float coc=uJit.x*${hw}*uProj.x*abs(1.0/uLens.z-1.0/d); vSoft=uSoftK*coc;
  float ext=hw+2.0+vSoft*2.0; float side=aPos.w>0.0?1.0:-1.0; float cap=abs(aPos.w)>1.5?(abs(aPos.w)>2.5?-1.0:1.0):0.0;
  float rim=uJit.y*smoothstep(0.35,1.25,length(c.xy/c.w*vec2(1.0,0.78))); c.xy+=(uLens.xy/max(1e-6,uJit.x))*rim/R*c.w;
  c.xy+=(n*side*ext+dir*cap*ext)/R*c.w+uAA*c.w; gl_Position=c; vD=vec2(side*ext,cap*ext); vHw=hw; vCol=aCol; vGlow=aGlow; vCore=aCore; vCol.a*=min(1.0,aTan.w*s/0.35);
}`;
  const LINE_FS = `#version 300 es
precision highp float; in vec2 vD; in float vHw; in vec4 vCol; in vec4 vGlow; in vec4 vCore; in float vSoft;
layout(location=0) out vec4 oCol; layout(location=1) out vec4 oGlow;
void main(){ float w=0.55+vSoft; float a=smoothstep(w,-w,length(vD)-vHw)*vCol.a; float q=1.0-clamp(length(vD)/max(vHw,0.6),0.0,1.0); vec3 c=mix(vCol.rgb,vCore.rgb,vCore.a*smoothstep(0.10,0.75,q)); oCol=vec4(c*a,a*vGlow.a); oGlow=vec4(vGlow.rgb*a,a*vGlow.a); }`;

  const FULL_VS = `#version 300 es
const vec2 P[3]=vec2[3](vec2(-1.,-1.),vec2(3.,-1.),vec2(-1.,3.)); out vec2 uv; void main(){ gl_Position=vec4(P[gl_VertexID],0.,1.); uv=P[gl_VertexID]*.5+.5; }`;
  const ADD_FS = `#version 300 es
precision highp float; in vec2 uv; uniform sampler2D a,b; uniform float w; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
void main(){ o0=texture(a,uv)*w; o1=texture(b,uv)*w; }`;
  const DOWN_FS = `#version 300 es
precision highp float; in vec2 uv; uniform sampler2D a,b; uniform vec2 px; uniform float first; out vec4 o;
vec3 g(vec2 p){ vec3 c=texture(a,p).rgb; if(first>0.5){ vec3 s=texture(b,p).rgb; c+=s*${f(spill.base)}+max(s-${f(spill.threshold)},0.0)*${f(spill.gain)}; } return c; }
void main(){ vec2 p=px; vec3 s=g(uv)*0.125; s+=(g(uv+p*vec2(-2,2))+g(uv+p*vec2(2,2))+g(uv+p*vec2(-2,-2))+g(uv+p*vec2(2,-2)))*0.03125;
 s+=(g(uv+p*vec2(0,2))+g(uv+p*vec2(-2,0))+g(uv+p*vec2(2,0))+g(uv+p*vec2(0,-2)))*0.0625; s+=(g(uv+p*vec2(-1,1))+g(uv+p*vec2(1,1))+g(uv+p*vec2(-1,-1))+g(uv+p*vec2(1,-1)))*0.125; o=vec4(s,1.); }`;
  const UP_FS = `#version 300 es
precision highp float; in vec2 uv; uniform sampler2D a,b; uniform vec2 px; uniform float k, own; out vec4 o;
void main(){ vec2 p=px; vec3 s=texture(a,uv).rgb*4.; s+=(texture(a,uv+p*vec2(-1,0)).rgb+texture(a,uv+p*vec2(1,0)).rgb+texture(a,uv+p*vec2(0,1)).rgb+texture(a,uv+p*vec2(0,-1)).rgb)*2.;
 s+=texture(a,uv+p*vec2(-1,-1)).rgb+texture(a,uv+p*vec2(1,-1)).rgb+texture(a,uv+p*vec2(-1,1)).rgb+texture(a,uv+p*vec2(1,1)).rgb; o=vec4(s/16.*k+texture(b,uv).rgb*own,1.); }`;

  /** Light in the room, the averaged interface, bloom, then a gentle shoulder and dither. */
  const FINAL_FS = `#version 300 es
precision highp float; in vec2 uv; uniform sampler2D uC,uB; uniform vec4 uTop,uTopShape,uEnv,uEnvShape,uPool,uPoolShape; uniform float uEnvTurn,uT,uFade,uBloom,uSeed; out vec4 o;
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return vn(p)*.62+vn(p*2.03+7.1)*.27+vn(p*4.1+3.3)*.11; }
float tri(vec2 p){ float r=h1(p); float q=h1(p+17.17); return r+q-1.0; }
vec3 enc(vec3 c){ return mix(12.92*c,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c)); }
void main(){
  vec2 p=(uv*2.-1.)*vec2(${aspect},1.);
  /* 1. overhead soft box, neutral */
  vec2 q=(p-uTopShape.xy)/uTopShape.zw; q.x+=.14*(fb(vec2(p.x*.7+uT*.05,uT*.06))-.5); vec3 bg=uTop.rgb*uTop.a*exp(-dot(q,q));
  /* 2. a faint reflection of the room, a long strip that travels with the camera */
  { float cs=cos(uEnvTurn), sn=sin(uEnvTurn); vec2 e=p-uEnvShape.xy; e=vec2(cs*e.x+sn*e.y,-sn*e.x+cs*e.y)/uEnvShape.zw; bg+=uEnv.rgb*uEnv.a*exp(-dot(e,e))*(.7+.6*fb(p*.8+uT*.04)); }
  /* 3. light that something in the frame is throwing right now */
  vec2 z=(p-uPoolShape.xy)/uPoolShape.zw; float zz=dot(z,z); bg+=uPool.rgb*uPool.a*exp(-zz);
  vec4 c=texture(uC,uv); vec3 col=bg*(1.-c.a)+c.rgb; col+=texture(uB,uv).rgb*uBloom;
  float vg=1.-${f(finish.vignette)}*smoothstep(${f(finish.vignetteFrom)},${f(finish.vignetteTo)},length(p)); col*=vg;
  /* shoulder: untouched below .8, rolls off above; bright greens lean to white like a real sensor */
  float mx=max(col.r,max(col.g,col.b)); if(mx>${f(finish.shoulder)}){ float t=${f(finish.shoulder)}+${f(room)}*(1.-exp(-(mx-${f(finish.shoulder)})/${f(room)})); vec3 k=col*t/mx; col=mix(k,vec3(t),clamp((mx-1.05)*${f(finish.whiten)},0.,.75)); }
  col*=uFade; vec3 s=enc(clamp(col,0.,1.)); vec2 fc=gl_FragCoord.xy+vec2(uSeed*37.,uSeed*17.); float l=dot(s,vec3(.3,.6,.1));
  s+=tri(fc)*(${f(finish.dither)}*(1.-l*.55))*smoothstep(0.,.02,uFade); s+=(h1(fc+91.7)-.5)/255.; o=vec4(s,1.);
}`;
  return { QUAD_VS, QUAD_FS, LINE_VS, LINE_FS, FULL_VS, ADD_FS, DOWN_FS, UP_FS, FINAL_FS };
};
