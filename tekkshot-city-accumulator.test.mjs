import test from 'node:test';
import assert from 'node:assert/strict';
import {accumulatorCity as city,reelBridgeCity,cityChunks} from './tekkshot-city.mjs';
import {ACCUMULATOR_CHUNK,buildAccumulatorCourt} from './tekkshot-city-accumulator.mjs';
import {compileCollisionWorld} from './simulation.mjs';
import {accumulatorWitness} from './tekkshot-city-accumulator-witness.mjs';
import {driver,routeWitness} from './tekkshot-city-condensate-witness.mjs';
import {hashData} from './replay.mjs';
import {prepareTekkshotPlaybackForScenes} from './tekkshot-replay.mjs';
const prefix=ACCUMULATOR_CHUNK.id+'-';
test('Accumulator Court is additive; exactly three physical structures and old scene identity preserved',()=>{
 assert.equal(cityChunks[27],ACCUMULATOR_CHUNK);
 assert.equal(hashData(reelBridgeCity),'eec78124f5a2dec0');
 assert.equal(hashData(city),'472b3fe5c61f1711');
 assert.deepEqual(city.objects.filter(o=>!o.id.startsWith(prefix)),reelBridgeCity.objects);
 assert.deepEqual(city.objects.filter(o=>o.id.startsWith(prefix)),buildAccumulatorCourt().objects);
 assert.deepEqual(buildAccumulatorCourt(JSON.parse(JSON.stringify(ACCUMULATOR_CHUNK))),buildAccumulatorCourt());
 assert.throws(()=>buildAccumulatorCourt({...ACCUMULATOR_CHUNK,upper:50}),/envelope/);
 assert.equal(city.launchPads,reelBridgeCity.launchPads);
 const prior=compileCollisionWorld(reelBridgeCity),world=compileCollisionWorld(city);
 assert.deepEqual(world.records.filter(r=>!r.object.id.startsWith(prefix)),prior.records);
 assert.equal(world.records.length-prior.records.length,3);
 assert.deepEqual(world.triggers,prior.triggers);assert.equal(world.triangles,prior.triangles);
});
for(const hz of [66,100])test(hz+' Hz: two physical jet crowns, ground return, unassisted jump rejected, collision-free grade bypass and deterministic replay',()=>{
 const tap=driver(hz,city),blocked=new Set();tap.move([-950,94]);let start=-1;
 for(let i=0;i<hz*3;i++){
  if(start<0&&tap.s.state.position[0]<-972)start=i;
  const q=tap.step({forward:.38,yaw:Math.PI/2,jump:i===start});
  for(const c of q.trace.contacts)if(c.id.startsWith(prefix))blocked.add(c.id);
 }
 assert.ok(tap.stats().maxY<62&&tap.s.state.position[0]>-1015);
 assert.ok(blocked.has(prefix+'east-vessel'));
 assert.ok(tap.s.state.position[1]<16.02);
 const {d,first,second}=accumulatorWitness(hz,.2,city);
 const grade=routeWitness(hz,'accumulatorGrade',city);assert.ok(grade.stats().maxY<16.02);
 const raw=d.run.exportReplay(),{scene,playback}=prepareTekkshotPlaybackForScenes(JSON.stringify(raw),[city,reelBridgeCity]);
 assert.equal(scene,city);while(!playback.done)playback.step();assert.equal(playback.final,raw.final);
 console.log(JSON.stringify({hz,first,second,ground:d.s.state.position,ticks:raw.ticks,hash:raw.final,gradeTicks:grade.run.exportReplay().ticks,tapMaxY:tap.stats().maxY,tapBlocked:tap.s.state.position}));
});
