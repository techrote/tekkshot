import test from 'node:test';
import assert from 'node:assert/strict';
import {condensateCity as city,switchgearCity,cityChunks,cityWaypoints} from './tekkshot-city.mjs';
import {CONDENSATE_CHUNK,buildCondensateOverwalk} from './tekkshot-city-condensate.mjs';
import {compileCollisionWorld} from './simulation.mjs';
import {hashData} from './replay.mjs';
import {prepareTekkshotPlaybackForScenes} from './tekkshot-replay.mjs';
const chunk=buildCondensateOverwalk(),prefix=CONDENSATE_CHUNK.id+'-';
import {driver,routeWitness} from './tekkshot-city-condensate-witness.mjs';

test('grade-separated native structure extends only v24; exact v23 retained',()=>{
 assert.equal(cityChunks.at(-2),CONDENSATE_CHUNK);
 assert.equal(hashData(city),'0703e76d93a56fd1');assert.equal(hashData(switchgearCity),'6307ecc52a45cb11');
 assert.deepEqual(city.objects.filter(o=>!o.id.startsWith(prefix)),switchgearCity.objects);
 assert.deepEqual(city.objects.filter(o=>o.id.startsWith(prefix)),chunk.objects);
 assert.equal(city.launchPads,switchgearCity.launchPads);
 assert.deepEqual(buildCondensateOverwalk(JSON.parse(JSON.stringify(CONDENSATE_CHUNK))),chunk);
 const shifted=buildCondensateOverwalk({...CONDENSATE_CHUNK,origin:[-538,8,-822]});
 for(const [i,o] of chunk.objects.entries()){
  assert.equal(shifted.objects[i].id,o.id);
  if(o.pos)assert.ok(shifted.objects[i].pos.every((x,j)=>Math.abs(x-o.pos[j]-[20,8,30][j])<1e-8));
  if(o.triangles)assert.deepEqual(shifted.objects[i].triangles,o.triangles.map(t=>t.map(v=>v.map((x,j)=>x+[20,8,30][j]))));
 }
 assert.throws(()=>buildCondensateOverwalk({...CONDENSATE_CHUNK,soffitY:25}),/envelope/);
 const old=compileCollisionWorld(switchgearCity),current=compileCollisionWorld(city);
 assert.deepEqual(current.records.filter(r=>!r.object.id.startsWith(prefix)),old.records);
 assert.equal(current.records.filter(r=>r.object.id.startsWith(prefix)).length,13);
 assert.deepEqual(current.triggers,old.triggers);assert.equal(current.triangles-old.triangles,8);
});

for(const hz of [66,100]){
 test(hz+' Hz genuine upper and lower paths cross at the same XZ with distinct heights',()=>{
  const up=routeWitness(hz,'condensateUpper',city),low=routeWitness(hz,'condensateUnder',city);
  assert.ok(Math.abs(up.poses.at(-2)[1]-72.001)<.01);
  assert.ok(Math.abs(low.poses.at(-2)[1]-16.001)<.01);
  assert.ok(up.stats().maxY>72);assert.ok(low.stats().maxY<16.01);
  assert.ok(up.contact.has(prefix+'west-ramp')&&up.contact.has(prefix+'deck')&&up.contact.has(prefix+'east-ramp'));
  assert.equal(low.contact.size,0);
  assert.ok(Math.abs(up.poses.at(-1)[1]-16.001)<.01);
  const old=routeWitness(hz,'condensateUpper',switchgearCity);
  assert.ok(old.stats().maxY<16.01,'same path in v23 lacks the raised crossing');
  for(const a of [up,low]){const raw=a.run.exportReplay(),{scene,playback}=prepareTekkshotPlaybackForScenes(JSON.stringify(raw),[city,switchgearCity]);assert.equal(scene,city);while(!playback.done)playback.step();assert.equal(playback.final,raw.final);}
  console.log(JSON.stringify({hz,upper:up.poses,lower:low.poses,upperStats:up.stats(),oldStats:old.stats(),contacts:[...up.contact],upperTicks:up.run.exportReplay().ticks}));
 });
 test(hz+' Hz real underside blocks vertical jump; open apron permits it and recovery',()=>{
  const a=driver(hz,city);for(const p of [[-950,-900],chunk.landmarks.north,chunk.landmarks.under])a.move(p);
  let high=0;for(let i=0;i<hz;i++){const q=a.step({jump:i===0});high=Math.max(high,q.position[1]);}
  assert.ok(high<=32.01,JSON.stringify({high,contact:[...a.contact]}));assert.ok(a.contact.has(prefix+'deck'));
  a.move(chunk.landmarks.north);
  let openHigh=0;for(let i=0;i<hz;i++){const q=a.step({jump:i===0});openHigh=Math.max(openHigh,q.position[1]);}
  assert.ok(openHigh>high+16,JSON.stringify({high,openHigh}));a.idle(.7);a.move(chunk.landmarks.under);a.move(chunk.landmarks.south);
  console.log(JSON.stringify({hz,underJump:high,openJump:openHigh,recovered:a.s.state.position}));
 });
}
