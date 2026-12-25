// Canvas 2D helpers, no clock or global state. Paint must redraw its layer at fractional frame t.
export function samples(px,cap=8){
 if(!Number.isFinite(px)||!Number.isInteger(cap)||cap<1)throw Error('invalid shutter');
 return Math.min(cap,2**Math.ceil(Math.log2(Math.max(1,Math.abs(px)/1.4))));
}
export function shutter(ctx,frame,px,paint,cap=8,span=.5){
 const n=samples(px,cap);
 ctx.save();
 try{
 ctx.globalCompositeOperation='lighter';
 for(let i=0;i<n;i++){
 ctx.save();
 try{ctx.globalAlpha=1/n;paint(ctx,frame+span*((i+.5)/n-.5))}finally{ctx.restore()}
 }
 }finally{ctx.restore()}
}
export function smear(src,w,h,dx,dy,steps=6){
 if(![w,h,steps].every(Number.isInteger)||w<1||h<1||steps<1||steps>32||src.length!==4*w*h||![dx,dy].every(Number.isFinite))throw Error('bad RGBA input');
 const out=new Uint8ClampedArray(src.length);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 let a=0,r=0,g=0,b=0;
 for(let k=0;k<steps;k++){
 const t=k/Math.max(1,steps-1),u=Math.round(x-dx*t),v=Math.round(y-dy*t);
 if(u<0||v<0||u>=w||v>=h)continue;
 const j=4*(v*w+u),z=src[j+3];a+=z;
 r+=z*src[j]**2;g+=z*src[j+1]**2;b+=z*src[j+2]**2;
 }
 const j=4*(y*w+x);if(a){out[j]=Math.sqrt(r/a);out[j+1]=Math.sqrt(g/a);out[j+2]=Math.sqrt(b/a);out[j+3]=a/steps}
 }
 return out;
}
export function track(keys,t){
 if(!keys.length||!Number.isFinite(t)||keys.some(([x,y],i)=>!Number.isFinite(x)||!Number.isFinite(y)||(i&&x<=keys[i-1][0])))throw Error('invalid track');
 if(t<=keys[0][0])return keys[0][1];
 for(let i=1;i<keys.length;i++){let [b,y]=keys[i],[a,x]=keys[i-1];if(t<=b){let u=(t-a)/(b-a);return x+(y-x)*u*u*(3-2*u)}}
 return keys.at(-1)[1]
}
