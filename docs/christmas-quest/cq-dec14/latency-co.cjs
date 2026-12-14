// Input -> first visible reaction in Colombia: time from the trusted key/pointer event (CDP input)
// to the frame in which Lumi starts moving (player.px/py begin to change). N trials, random idle gaps.
const {start,openChapter,newPage}=require('./h.cjs');
const N=Number(process.env.N||40);
(async()=>{const h=await start(process.argv[2]);const out={};
for(const pace of ['normal','relaxed'])for(const input of ['key','pad']){
 const {ctx,page}=await newPage(h,{w:844,ht:390,touch:input==='pad'});
 await openChapter(page,'CO');const fr=await (await page.locator('#coArcade').elementHandle()).contentFrame();
 await fr.locator('#solo').click();await fr.locator('#modalRoute').waitFor();await fr.waitForFunction(()=>performance.now()>=gate);await fr.locator('#advance').click();await fr.locator('#liveRoute').waitFor();
 await fr.evaluate(p=>{const s=document.getElementById('pace');s.value=p;s.dispatchEvent(new Event('change'))},pace);
 await fr.waitForFunction(()=>performance.now()>=gate);await fr.evaluate(()=>{protectUntil=1e12;invulUntil=1e12});await fr.locator('canvas').first().click();   // measurement only: shadows cannot end the run
 const pad=await fr.locator('#directionPad').boundingBox();const frameBox=await page.locator('#coArcade').boundingBox();
 const lat=[];
 for(let i=0;i<N;i++){
  await fr.evaluate(()=>{stop();});await page.waitForTimeout(250+Math.random()*350);
  const d=await fr.evaluate(()=>[3,2,4,1].find(d=>can(player.x,player.y,d)));if(!d)continue;
  await fr.evaluate(()=>{window.__x=player.x;window.__y=player.y;window.__t0=null;window.__t1=null;
   const t=e=>{if(window.__t0===null)window.__t0=e.timeStamp};addEventListener('keydown',t,{capture:true,once:true});addEventListener('pointerdown',t,{capture:true,once:true});
   const poll=()=>{if(window.__t0!==null&&(player.x!==__x||player.y!==__y)){window.__t1=performance.now();return}requestAnimationFrame(poll)};requestAnimationFrame(poll)});
  if(input==='key'){await page.keyboard.press({1:'ArrowUp',2:'ArrowLeft',3:'ArrowRight',4:'ArrowDown'}[d])}
  else{const cx=frameBox.x+pad.x+pad.width/2,cy=frameBox.y+pad.y+pad.height/2,o=pad.width*.38;const [dx,dy]={1:[0,-o],2:[-o,0],3:[o,0],4:[0,o]}[d];await page.mouse.move(cx+dx,cy+dy);await page.mouse.down();await page.waitForTimeout(30);await page.mouse.up()}
  await fr.waitForFunction(()=>window.__t1!==null,null,{timeout:3000}).catch(()=>{});
  const v=await fr.evaluate(()=>window.__t1!==null&&window.__t0!==null?window.__t1-window.__t0:null);if(v!==null)lat.push(v)}
 lat.sort((a,b)=>a-b);const q=p=>lat[Math.min(lat.length-1,Math.floor(p*lat.length))];
 out[pace+'/'+input]={n:lat.length,p50:+q(.5).toFixed(1),p95:+q(.95).toFixed(1),max:+lat.at(-1).toFixed(1)};
 console.log(pace,input,JSON.stringify(out[pace+'/'+input]));await ctx.close()}
require('fs').writeFileSync(require('path').join(__dirname,'latency-')+(process.argv[3]||'x')+'.json',JSON.stringify(out,null,1));await h.close()})();
