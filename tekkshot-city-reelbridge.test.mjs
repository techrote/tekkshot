import test from 'node:test';
import assert from 'node:assert/strict';
import {reelBridgeCity as city,quenchLockCity,cityChunks} from './tekkshot-city.mjs';
import {REELBRIDGE_CHUNK,buildReelBridge} from './tekkshot-city-reelbridge.mjs';
import {compileCollisionWorld} from './simulation.mjs';
import {hashData} from './replay.mjs';
import {prepareTekkshotPlaybackForScenes} from './tekkshot-replay.mjs';
import {driver,routeWitness} from './tekkshot-city-condensate-witness.mjs';
const prefix=REELBRIDGE_CHUNK.id+'-',chunk=buildReelBridge();
test('Reel Bridge adds three finite solids and two staggered real die crowns; v26 retains exact identity',()=>{
 assert.equal(cityChunks[26],REELBRIDGE_CHUNK);
 assert.equal(hashData(quenchLockCity),'40cef7f9279ab2b5');
 assert.equal(hashData(city),'eec78124f5a2dec0');
 assert.deepEqual(city.objects.filter(o=>!o.id.startsWith(prefix)),quenchLockCity.objects);
 assert.deepEqual(city.objects.filter(o=>o.id.startsWith(prefix)),chunk.objects);
 assert.equal(city.launchPads,quenchLockCity.launchPads);
 assert.deepEqual(buildReelBridge(JSON.parse(JSON.stringify(REELBRIDGE_CHUNK))),chunk);
 assert.throws(()=>buildReelBridge({...REELBRIDGE_CHUNK,upper:15}),/envelope/);
 const prior=compileCollisionWorld(quenchLockCity),world=compileCollisionWorld(city);
 assert.deepEqual(world.records.filter(r=>!r.object.id.startsWith(prefix)),prior.records);
 assert.deepEqual(world.triggers,prior.triggers);assert.deepEqual(world.triangles,prior.triangles);
 const solids=world.records.filter(r=>r.object.id.startsWith(prefix));assert.equal(solids.length,3);
 const east=solids.find(r=>r.object.id.endsWith('east-die')).object,west=solids.find(r=>r.object.id.endsWith('west-die')).object;
 assert.equal(east.pos[1]+east.size[1]/2,20);assert.equal(west.pos[1]+west.size[1]/2,34);
 assert.equal(east.pos[0]-east.size[0]/2-west.pos[0]-west.size[0]/2,19);
});
for(const hz of [66,100]){
 test(hz+' Hz Reel Bridge physically blocks the original direct line, but preserves a grade return',()=>{
  const a=driver(hz,city),b=driver(hz,quenchLockCity),contacts=new Set();
  for(const d of [a,b])d.move([-950,-100]);
  for(let i=0;i<hz*2;i++){
   const s=a.step({forward:.65,yaw:Math.PI/2});b.step({forward:.65,yaw:Math.PI/2});
   for(const c of s.trace.contacts)contacts.add(c.id);
  }
  assert.ok(a.s.state.position[0]>-985&&a.s.state.position[0]<-983);
  assert.ok(b.s.state.position[0]<-1200);assert.ok(contacts.has(prefix+'east-die'));
  const g=routeWitness(hz,'reelBridgeGrade',city);
  assert.ok(g.stats().maxY<16.02);
  assert.ok(Math.hypot(g.s.state.position[0]+1142,g.s.state.position[2]+100)<4);
  console.log(JSON.stringify({hz,blocked:a.s.state.position,prior:b.s.state.position,grade:g.s.state.position,ticks:g.run.exportReplay().ticks}));
 });
 test(hz+' Hz pre-run, two actual jumps, two distinct die contacts, descent and exact replay',()=>{
  const d=driver(hz,city);d.move([-950,-100]);
  function hop(trigger,id,height){
   let launched=false;
   for(let i=0;i<hz*2;i++){
    const x=d.s.state.position[0],s=d.step({forward:.38,yaw:Math.PI/2,jump:!launched&&x<trigger});
    if(s.contact==='AIR'&&s.velocity[1]>0)launched=true;
    if(launched&&s.contact==='GROUND'){
     assert.ok(s.trace.contacts.some(c=>c.id===prefix+id&&c.normal[1]>.99));
     assert.ok(Math.abs(s.position[1]-height)<.02);return [...s.position];
    }
   }
   assert.fail('No physical landing on '+id);
  }
  const first=hop(-970,'east-die',36);d.idle(.4);d.move([-1006,-100]);
  const second=hop(-1024,'west-die',50);d.idle(.4);
  let landed=false;
  for(let i=0;i<hz*3;i++){
   const q=d.step({forward:.38,yaw:Math.PI/2});
   if(q.position[0]<-1130&&q.contact==='GROUND'&&q.position[1]<16.02){landed=true;break;}
  }
  assert.ok(landed);d.idle(.3);assert.equal(d.s.state.contact,'GROUND');
  const raw=d.run.exportReplay(),{scene,playback}=prepareTekkshotPlaybackForScenes(JSON.stringify(raw),[quenchLockCity,city]);
  assert.equal(scene,city);while(!playback.done)playback.step();assert.equal(playback.final,raw.final);
  console.log(JSON.stringify({hz,first,second,final:d.s.state.position,ticks:raw.ticks,hash:raw.final}));
 });
}
