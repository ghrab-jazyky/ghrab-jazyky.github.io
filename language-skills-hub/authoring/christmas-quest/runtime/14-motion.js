/* CQ 0.4.5: Canvas 2D continuous local image warps. No hard cutouts, no sky
   overlay, no external dependencies. Static source stays visible on failure. */
window.CQ_CORE_MOTION=(()=>{'use strict';
return function createMotion({elf,sky=null,mask=[],bounds=[.48,0,.404,.205]}){const renderers=[];let active=false,last=-1000,lastMood='',moodStart=0;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=(a,b,x)=>{let k=clamp((x-a)/(b-a),0,1);return k*k*(3-2*k)},weight=(x,y,cx,cy,rx,ry)=>Math.exp(-2.8*((x-cx)**2/rx**2+(y-cy)**2/ry**2));
// Authored conservative sky mask (normalized original image coordinates).
// Keep tree, lantern and ridgeline outside both destination and sample areas.
const SKY=mask;
function skyDistance(x,y){let inside=false,min=Infinity;for(let i=0,j=SKY.length-1;i<SKY.length;j=i++){let [ax,ay]=SKY[j],[bx,by]=SKY[i],dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy,k=clamp(((x-ax)*dx+(y-ay)*dy)/l,0,1);min=Math.min(min,Math.hypot(x-ax-k*dx,y-ay-k*dy));if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside}return inside?min:-min}
// Bilinear resampling. Interpolate premultiplied colors on transparent elf edges.
function pixel(src,out,o,w,h,x,y,alpha){x=clamp(x,0,w-1.001);y=clamp(y,0,h-1.001);let ix=x|0,iy=y|0,fx=x-ix,fy=y-iy,a=(iy*w+ix)*4,b=a+4,c=a+w*4,d=c+4,k0=(1-fx)*(1-fy),k1=fx*(1-fy),k2=(1-fx)*fy,k3=fx*fy;
 if(alpha){let a0=src[a+3]*k0,a1=src[b+3]*k1,a2=src[c+3]*k2,a3=src[d+3]*k3,z=a0+a1+a2+a3;out[o+3]=z;if(z>0.01)for(let k=0;k<3;k++)out[o+k]=(src[a+k]*a0+src[b+k]*a1+src[c+k]*a2+src[d+k]*a3)/z;else out[o]=out[o+1]=out[o+2]=0;}
 else {for(let k=0;k<3;k++)out[o+k]=src[a+k]*k0+src[b+k]*k1+src[c+k]*k2+src[d+k]*k3;out[o+3]=255;}}
function renderer(img,kind){const canvas=document.createElement('canvas');canvas.className='cq-motion '+kind+'-motion';canvas.setAttribute('aria-hidden','true');img.after(canvas);canvas.hidden=true;let ctx,src,buf,weights,source='',w,h,x0,y0,rw,rh,failed=false;
 try{ctx=canvas.getContext('2d',{alpha:kind==='elf',willReadFrequently:true});if(!ctx)failed=true}catch(e){failed=true}
 const stop=()=>{canvas.hidden=true;img.classList.remove('motion-source')};
 function setup(q){const nw=img.naturalWidth,nh=img.naturalHeight,uri=img.currentSrc||img.src,sz=kind==='elf'?Math.min(nw,q==='ultra'?360:272):Math.min(nw,q==='ultra'?1400:960);const hh=Math.round(sz*nh/nw);if(source===uri&&w===sz&&h===hh&&buf)return true;w=sz;h=hh;canvas.width=w;canvas.height=h;ctx.drawImage(img,0,0,w,h);src=ctx.getImageData(0,0,w,h).data;source=uri;
   if(kind==='elf'){x0=0;y0=0;rw=w;rh=h;weights=new Float32Array(w*h*9);for(let y=0;y<h;y++)for(let x=0;x<w;x++){let u=x/(w-1),v=y/(h-1),i=(y*w+x)*9;weights[i]=weight(u,v,.48,.73,.53,.4);weights[i+1]=weight(u,v,.57,.23,.35,.34);weights[i+2]=weight(u,v,.27,.20,.17,.24);weights[i+3]=weight(u,v,.75,.47,.19,.32);weights[i+4]=weight(u,v,.47,.77,.16,.19);weights[i+5]=weight(u,v,.71,.83,.18,.31);weights[i+6]=weight(u,v,.12,.68,.15,.27);weights[i+7]=weight(u,v,.574,.249,.061,.046);weights[i+8]=weight(u,v,.671,.218,.052,.041)}}
   else {x0=Math.floor(w*bounds[0]);y0=Math.floor(h*bounds[1]);rw=Math.ceil(w*bounds[2]);rh=Math.ceil(h*bounds[3]);weights=new Float32Array(rw*rh*6);for(let y=0;y<rh;y++)for(let x=0;x<rw;x++){let u=(x+x0)/(w-1),v=y/(h-1),i=(y*rw+x)*6;weights[i+5]=skyDistance(u,v);weights[i]=smooth(.003,.026,weights[i+5]);weights[i+1]=u*14+v*16;weights[i+2]=u*25-v*15;weights[i+3]=u*26;weights[i+4]=u*32;}}
   buf=ctx.createImageData(rw,rh);return true;}
 function draw(t,m,p,q){if(failed||!img.complete||!img.naturalWidth)return;try{setup(q);let a=buf.data;if(kind==='elf'){let breathe=Math.sin(t*1.7),nod=Math.sin(t*2.2)*.014+([0,-.024,.036,-.026][m])*p,hatx=.012*Math.sin(t*1.5+.7),haty=.008*Math.sin(t*1.6),hand=.035*Math.sin(t*1.9)+([0,-.045,.055,0][m])*p,hand2=.007*Math.sin(t*1.7+.5),scarf=.008*Math.sin(t*1.8+.6),lantern=.038*Math.sin(t*1.8),blink=1-smooth(.035,.13,Math.abs((t+1.3)%5.8-.16));
     for(let y=0;y<h;y++){let v=y/(h-1);for(let x=0;x<w;x++){let u=x/(w-1),j=y*w+x,i=j*9,b=weights[i],head=weights[i+1],hat=weights[i+2],arm=weights[i+3],arm2=weights[i+4],sc=weights[i+5],lamp=weights[i+6],eye1=weights[i+7],eye2=weights[i+8];let dx=.003*breathe*b-(v-.37)*nod*head+hatx*hat-(v-.66)*hand*arm+hand2*arm2+.003*breathe*sc-(v-.52)*lantern*lamp,dy=.004*breathe*b+(u-.57)*nod*head+haty*hat+(u-.82)*hand*arm+.005*breathe*arm2+scarf*sc+(u-.20)*lantern*lamp+((v-.249)*eye1+(v-.218)*eye2)*.9*blink;pixel(src,a,j*4,w,h,x+dx*w,y+dy*h,true)}}
   }else{let tt=t*.87,t2=t*.69,t3=t*.9,t4=t*1.2;for(let y=0;y<rh;y++)for(let x=0;x<rw;x++){let j=y*rw+x,i=j*6,z=weights[i],o=j*4,s=((y+y0)*w+x+x0)*4;if(z<.001){a[o]=src[s];a[o+1]=src[s+1];a[o+2]=src[s+2];a[o+3]=255;continue}let w1=Math.sin(weights[i+1]+tt),w2=Math.sin(weights[i+2]-t2),dx=(.035*w1+.012*w2)*z,dy=(.010*Math.sin(weights[i+3]+t3)+.005*w2)*z;let dist=weights[i+5],mag=Math.hypot(dx,dy),guard=mag?Math.min(1,Math.max(0,dist-.003)/mag):1;pixel(src,a,o,w,h,x+x0+dx*w*guard,y+dy*h*guard,false);let green=smooth(3,59,a[o+1]-Math.max(a[o],a[o+2])*.88),shine=1+green*z*(.24*Math.sin(weights[i+4]+t4)+.12*w1);for(let k=0;k<3;k++)a[o+k]=(src[s+k]*(1-z)+a[o+k]*z)*shine;}}
   ctx.putImageData(buf,x0,y0);canvas.hidden=false;img.classList.add('motion-source');}catch(e){failed=true;stop()}}
 return {draw,stop};}
function init(){if(elf)renderers.push(renderer(elf,'elf'));if(sky&&SKY.length>=3)renderers.push(renderer(sky,'sky'))}
function tick(ts,mood,q){if(!active||ts-last<(q==='ultra'?55:72))return;last=ts;if(mood!==lastMood){lastMood=mood;moodStart=ts}let m={idle:0,hint:1,happy:2,thinking:3}[mood]||0,p=Math.sin(Math.PI*Math.min(1,(ts-moodStart)/1900));for(const r of renderers)r.draw(ts/1000,m,p,q)}
function set(on){active=on;if(!on)for(const r of renderers)r.stop()}
return {init,tick,set};};})();

