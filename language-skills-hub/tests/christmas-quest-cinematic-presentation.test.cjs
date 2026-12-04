'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const ctx={};vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../authoring/christmas-quest/runtime/14a-cinematic-presentation.js'),'utf8'),ctx);
function fixture(){
 let state={entered:false,paused:false,hidden:false,reduced:false,quality:'auto',autoLow:false,mood:'idle'},queue=new Map(),seq=0,mode,init=0,ticks=0,active=false,auto=0,throwTick=false;
 let api=ctx.CQ_CINEMATIC_PRESENTATION({motion:{init(){init++},set(v){active=v},tick(){ticks++;if(throwTick)throw Error('fixture')}},read:()=>state,onMode:v=>mode=v,onAutoLow:()=>{auto++;state.autoLow=true;api.sync()},requestFrame:fn=>{queue.set(++seq,fn);return seq},cancelFrame:id=>queue.delete(id)});
 const step=ts=>{a.equal(queue.size,1);const [id,fn]=queue.entries().next().value;queue.delete(id);fn(ts)};
 return {api,state,step,queue,stats:()=>({mode,init,ticks,active,auto}),fail:()=>throwTick=true};
}
test('mount once and exactly one frame while entered',()=>{let f=fixture();f.api.mount();f.api.mount();a.equal(f.stats().init,1);a.equal(f.queue.size,0);f.state.entered=true;f.api.sync();f.api.sync();a.equal(f.queue.size,1);f.step(16);a.equal(f.stats().ticks,1);a.equal(f.queue.size,1)});
test('pause, hide, leave cancel all frames and renderer',()=>{let f=fixture();f.api.mount();f.state.entered=true;f.api.sync();for(const key of ['paused','hidden']){f.state[key]=true;f.api.sync();a.equal(f.queue.size,0);a.equal(f.stats().active,false);f.state[key]=false;f.api.sync();a.equal(f.queue.size,1)}f.state.entered=false;f.api.sync();a.equal(f.queue.size,0);a.equal(f.stats().mode,'idle')});
test('reduced and performance render no frame, restore only one',()=>{let f=fixture();f.api.mount();f.state.entered=true;for(const key of ['reduced','autoLow']){f.state[key]=true;f.api.sync();a.equal(f.stats().mode,'static');a.equal(f.queue.size,0);f.state[key]=false;f.api.sync();a.equal(f.queue.size,1)}f.state.quality='performance';f.api.sync();a.equal(f.queue.size,0)});
test('auto quality falls back after slow frame sample, no reentrant duplicate',()=>{let f=fixture();f.api.mount();f.state.entered=true;f.api.sync();for(let i=0;i<=60;i++)f.step(i*35);a.equal(f.stats().auto,1);a.equal(f.stats().mode,'static');a.equal(f.queue.size,0)});
test('renderer failure has static fallback without retry storm',()=>{let f=fixture();f.api.mount();f.state.entered=true;f.api.sync();f.fail();f.step(16);a.equal(f.stats().mode,'static');a.equal(f.queue.size,0);f.api.sync();a.equal(f.queue.size,0)});
test('dispose idempotent and never schedules again',()=>{let f=fixture();f.api.mount();f.state.entered=true;f.api.sync();f.api.dispose();f.api.dispose();f.api.sync();f.api.mount();a.equal(f.queue.size,0);a.equal(f.stats().active,false);a.equal(f.stats().mode,'disposed')});
