import test from 'node:test';
import assert from 'node:assert/strict';
import {quenchLockCity as city,filterpressCity,cityChunks} from './tekkshot-city.mjs';
import {QUENCH_LOCK_CHUNK,buildQuenchLock} from './tekkshot-city-quench-lock.mjs';
import {compileCollisionWorld} from './simulation.mjs';
import {hashData} from './replay.mjs';
import {prepareTekkshotPlaybackForScenes} from './tekkshot-replay.mjs';
import {driver,routeWitness} from './tekkshot-city-condensate-witness.mjs';
const chunk=buildQuenchLock(),p=chunk.landmarks,prefix=QUENCH_LOCK_CHUNK.id+'-';
const speed=s=>Math.hypot(s.velocity[0],s.velocity[2]);
test('Quench Lock has four finite solids, physical clearance, exact archived v25 and no trigger changes',()=>{
 assert.equal(cityChunks[25],QUENCH_LOCK_CHUNK);
 assert.equal(hashData(filterpressCity),'8cf97cfc881a7428');
 assert.equal(hashData(city),'40cef7f9279ab2b5');
 assert.deepEqual(city.objects.filter(o=>!o.id.startsWith(prefix)),filterpressCity.objects);
 assert.deepEqual(city.objects.filter(o=>o.id.startsWith(prefix)),chunk.objects);
 assert.equal(city.launchPads,filterpressCity.launchPads);
 assert.deepEqual(buildQuenchLock(JSON.parse(JSON.stringify(QUENCH_LOCK_CHUNK))),chunk);
 assert.throws(()=>buildQuenchLock({...QUENCH_LOCK_CHUNK,clearance:32}),/envelope/);
 const translated=buildQuenchLock({...QUENCH_LOCK_CHUNK,origin:[-720,10,-50]});
 for(const [i,o] of chunk.objects.entries()){
  assert.equal(translated.objects[i].id,o.id);
  assert.ok(translated.objects[i].pos.every((v,j)=>Math.abs(v-o.pos[j]-[20,10,-20][j])<1e-8));
 }
 const old=compileCollisionWorld(filterpressCity),world=compileCollisionWorld(city);
 assert.deepEqual(world.records.filter(r=>!r.object.id.startsWith(prefix)),old.records);
 const solids=world.records.filter(r=>r.object.id.startsWith(prefix));assert.equal(solids.length,4);
 const shutter=solids.find(r=>r.object.id.endsWith('-shutter')).object;
 assert.equal(shutter.pos[1]-shutter.size[1]/2,22);
 assert.deepEqual(world.triggers,old.triggers);assert.deepEqual(world.triangles,old.triangles);
});
for(const hz of [66,100]){
 test(hz+' Hz standing stops at shutter while predecessor goes through; novice bypass remains open',()=>{
  const a=driver(hz,city),old=driver(hz,filterpressCity);
  for(const d of [a,old]){d.move([-950,16]);d.move(p.west);}
  const contacts=new Set();
  for(let i=0;i<hz*2;i++){
   const state=a.step({forward:1,yaw:-Math.PI/2});old.step({forward:1,yaw:-Math.PI/2});
   for(const hit of state.trace.contacts)if(hit.id.startsWith(prefix))contacts.add(hit.id);
  }
  assert.ok(a.s.state.position[0]<-720&&a.s.state.position[0]>-722);
  assert.ok(contacts.has(prefix+'shutter'));assert.ok(old.s.state.position[0]>-450);
  const bypass=routeWitness(hz,'quenchLockBypass',city);
  assert.ok(bypass.stats().maxY<16.02);
  assert.ok(Math.hypot(bypass.s.state.position[0]+480,bypass.s.state.position[2]-45)<4);
  console.log(JSON.stringify({hz,blocked:a.s.state.position,prior:old.s.state.position,bypass:bypass.s.state.position,ticks:bypass.run.exportReplay().ticks}));
 });
 test(hz+' Hz crouch movement and fresh momentum slide traverse real throat, standing request remains blocked inside',()=>{
  for(const mode of ['crouch','slide']){
   const a=driver(hz,city);a.move([-950,16]);a.move(p.west);
   let center=false,start=0,sliding=0,blocked=0,cleared=false,peak=0;
   for(let i=0;i<hz*3&&a.s.state.position[0]<-535;i++){
    const x=a.s.state.position[0];
    // Release early inside the low shutter. Existing physical stand guard
    // must retain short body until the head is genuinely clear.
    const crouch=mode==='crouch'?x<-670:x>-760&&x<-670;
    const state=a.step({forward:1,yaw:-Math.PI/2,crouch});
    if(state.tekkshotAction==='slide-start')start++;
    if(state.tekkshotAction==='slide')sliding++;
    peak=Math.max(peak,speed(state));
    if(state.position[0]>-685&&state.position[0]<-650){
     center=true;assert.equal(state.tekkshotCrouched,true);assert.ok(state.position[1]<8.02);
     if(state.tekkshotStandBlocked)blocked++;
    }
    if(state.position[0]>-603&&!state.tekkshotCrouched)cleared=true;
   }
   assert.ok(a.s.state.position[0]>-535);assert.ok(center&&blocked>0&&cleared);
   if(mode==='slide'){assert.equal(start,1);assert.ok(sliding>0&&peak>260);}
   else {assert.equal(start,0);assert.equal(sliding,0);}
   a.idle(.6);assert.equal(a.s.state.contact,'GROUND');
   const raw=a.run.exportReplay(),{scene,playback}=prepareTekkshotPlaybackForScenes(JSON.stringify(raw),[filterpressCity,city]);
   assert.equal(scene,city);while(!playback.done)playback.step();assert.equal(playback.final,raw.final);
   console.log(JSON.stringify({hz,mode,peak,blocked,slideTicks:sliding,final:a.s.state.position,ticks:raw.ticks}));
  }
 });
}
