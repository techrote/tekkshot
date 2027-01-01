import test from 'node:test';
import assert from 'node:assert/strict';
import {filterpressCity as city,condensateCity,cityChunks,cityWaypoints} from './tekkshot-city.mjs';
import {FILTERPRESS_CHUNK,buildFilterPressArcade} from './tekkshot-city-filterpress.mjs';
import {compileCollisionWorld} from './simulation.mjs';
import {hashData} from './replay.mjs';
import {prepareTekkshotPlaybackForScenes} from './tekkshot-replay.mjs';
import {driver,routeWitness} from './tekkshot-city-condensate-witness.mjs';
const chunk=buildFilterPressArcade(),p=chunk.landmarks,prefix=FILTERPRESS_CHUNK.id+'-';
test('press arcade is additive; canonical v24 and native structure are retained',()=>{
 assert.equal(cityChunks[24],FILTERPRESS_CHUNK);
 assert.equal(hashData(condensateCity),'0703e76d93a56fd1');
 assert.equal(hashData(city),'8cf97cfc881a7428');
 assert.deepEqual(city.objects.filter(o=>!o.id.startsWith(prefix)),condensateCity.objects);
 assert.deepEqual(city.objects.filter(o=>o.id.startsWith(prefix)),chunk.objects);
 assert.equal(city.launchPads,condensateCity.launchPads);
 assert.deepEqual(buildFilterPressArcade(JSON.parse(JSON.stringify(FILTERPRESS_CHUNK))),chunk);
 assert.throws(()=>buildFilterPressArcade({...FILTERPRESS_CHUNK,span:[10,100]}),/envelope/);
 const translated=buildFilterPressArcade({...FILTERPRESS_CHUNK,origin:[320,10,660]});
 for(const [i,o] of chunk.objects.entries()){
  assert.equal(translated.objects[i].id,o.id);
  assert.ok(translated.objects[i].pos.every((v,j)=>Math.abs(v-o.pos[j]-[20,10,-20][j])<1e-8));
 }
 const w=compileCollisionWorld(city),old=compileCollisionWorld(condensateCity);
 assert.deepEqual(w.records.filter(r=>!r.object.id.startsWith(prefix)),old.records);
 assert.equal(w.records.filter(r=>r.object.id.startsWith(prefix)).length,5);
 assert.deepEqual(w.triggers,old.triggers);assert.equal(w.triangles,old.triangles);
});
for(const hz of [66,100]){
 test(hz+' Hz covered northern aisle and open southern bypass connect both mouths at grade',()=>{
  const a=routeWitness(hz,'filterpressNorth',city),b=routeWitness(hz,'filterpressSouth',city);
  assert.ok(a.stats().maxY<16.02&&b.stats().maxY<16.02);
  for(const candidate of [a,b]){
   const raw=candidate.run.exportReplay(),{scene,playback}=prepareTekkshotPlaybackForScenes(JSON.stringify(raw),[condensateCity,city]);
   assert.equal(scene,city);while(!playback.done)playback.step();assert.equal(playback.final,raw.final);
  }
  console.log(JSON.stringify({hz,north:a.poses,south:b.poses,peaks:[a.stats().peak,b.stats().peak],ticks:[a.run.exportReplay().ticks,b.run.exportReplay().ticks]}));
 });
 test(hz+' Hz direct press approach is physically stopped; north canopy limits jumping but south permits it',()=>{
  const a=driver(hz,city),old=driver(hz,condensateCity);
  for(const d of [a,old]){d.move([315,850]);d.move(p.west);}
  const contacts=new Set();
  for(let i=0;i<hz*2;i++){
   const state=a.step({forward:.6,yaw:-Math.PI/2});old.step({forward:.6,yaw:-Math.PI/2});
   for(const hit of state.trace.contacts)if(hit.id.startsWith(prefix))contacts.add(hit.id);
  }
  assert.ok(a.s.state.position[0]<345,JSON.stringify(a.s.state.position));
  assert.ok(old.s.state.position[0]>460,JSON.stringify(old.s.state.position));
  assert.ok(contacts.has(prefix+'foundation')||contacts.has(prefix+'press-body'),JSON.stringify([...contacts]));
  a.move(p.west);a.move(p.northWest);a.move(p.northCenter);
  let under=0,open=0;
  for(let i=0;i<hz;i++)under=Math.max(under,a.step({jump:i===0}).position[1]);
  a.idle(.5);a.move(p.northEast);a.move(p.east);a.move(p.southEast);a.move(p.southCenter);
  for(let i=0;i<hz;i++)open=Math.max(open,a.step({jump:i===0}).position[1]);
  assert.ok(under<=42.01&&open>under+12,JSON.stringify({under,open}));
  console.log(JSON.stringify({hz,blocked:a.run.exportReplay().ticks,contacts:[...contacts],under,open}));
 });
}
