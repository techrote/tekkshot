import test from 'node:test';
import assert from 'node:assert/strict';
import {weighlockCity as city,flumeCity,cityChunks} from './tekkshot-city.mjs';
import {WEIGHLOCK_CHUNK,buildWeighlockCourt} from './tekkshot-city-weighlock.mjs';
import {compileCollisionWorld} from './simulation.mjs';
import {validateLaunchPads} from './tekkshot-flight-systems.mjs';
import {hashData} from './replay.mjs';
import {prepareTekkshotPlaybackForScenes} from './tekkshot-replay.mjs';
import {weighlockWitness} from './tekkshot-city-weighlock-witness.mjs';
import {routeWitness} from './tekkshot-city-condensate-witness.mjs';
const prefix='weighlock-court-';
test('Weighlock Court has a solid scale, two actual steep cheeks, and a connected grip apron; v29 is byte-identical in replay identity',()=>{
 const chunk=buildWeighlockCourt(),world=compileCollisionWorld(city),before=compileCollisionWorld(flumeCity);
 assert.equal(cityChunks.at(-2),WEIGHLOCK_CHUNK);
 assert.equal(hashData(flumeCity),'5725000e6b640182');
 assert.deepEqual(city.objects.filter(o=>!o.id.startsWith(prefix)),flumeCity.objects);
 assert.deepEqual(city.objects.filter(o=>o.id.startsWith(prefix)),chunk.objects);
 assert.deepEqual(city.launchPads,[...flumeCity.launchPads,...chunk.launchPads]);
 assert.equal(validateLaunchPads(city.launchPads).length,8);
 assert.deepEqual(world.records.filter(r=>!r.object.id.startsWith(prefix)),before.records);
 assert.deepEqual(world.triggers,before.triggers);
 const fresh=world.records.filter(r=>r.object.id.startsWith(prefix));
 assert.equal(fresh.length,9);assert.equal(fresh.filter(r=>r.type==='triangle').length,8);
 const cheeks=fresh.filter(r=>r.object.surface==='surf');
 assert.equal(cheeks.length,4);assert.ok(cheeks.every(r=>r.n[1]>.6&&r.n[1]<.7));
 assert.equal(new Set(city.objects.map(o=>o.id)).size,city.objects.length);
 assert.deepEqual(buildWeighlockCourt(JSON.parse(JSON.stringify(WEIGHLOCK_CHUNK))),chunk);
 assert.throws(()=>buildWeighlockCourt({...WEIGHLOCK_CHUNK,span:[205,201]}),/envelope/);
});
for(const hz of [66,100])test(hz+' Hz voluntary deck launch, mirrored cheek surf, grade approach and neutral bypass',()=>{
 for(const arm of ['north','west','east']){
  const yes=weighlockWitness(hz,arm,city),no=weighlockWitness(hz,arm,city,false);
  assert.equal(yes.launches,1);assert.ok(yes.landed);assert.equal(yes.d.s.state.contact,'GROUND');assert.deepEqual(yes.other,[]);
  if(arm==='north'){
   assert.deepEqual(yes.contacts,['weighlock-court-deck','weighlock-court-south-lip']);assert.ok(Math.abs(yes.landed[1]-52)<.02);
   assert.ok(yes.d.stats().maxY>73&&yes.d.stats().maxY<74);
  }else{
   assert.deepEqual(yes.contacts,[prefix+arm+'-cheek']);assert.ok(yes.surf>=hz*.15);
   assert.ok(Math.abs(yes.landed[1]-16)<.02);assert.ok(yes.d.stats().maxY<27);
  }
  assert.equal(no.launches,0);assert.equal(no.surf,0);assert.equal(no.first,null);assert.ok(no.d.stats().maxY<16.02);
  const raw=yes.d.run.exportReplay(),{scene,playback}=prepareTekkshotPlaybackForScenes(JSON.stringify(raw),[city,flumeCity]);
  assert.equal(scene,city);while(!playback.done)playback.step();assert.equal(playback.final,raw.final);
  assert.throws(()=>prepareTekkshotPlaybackForScenes(JSON.stringify(raw),[flumeCity]),/identity mismatch/);
  console.log(JSON.stringify({hz,arm,surf:yes.surf,contacts:yes.contacts,landed:yes.landed,peakY:yes.d.stats().maxY,ticks:raw.ticks,final:raw.final}));
 }
 const grade=routeWitness(hz,'weighlockGrade',city);
 assert.ok(Math.abs(grade.poses[3][1]-52)<.02);
 assert.ok(Math.abs(grade.poses.at(-1)[1]-16)<.02);
 const bypass=routeWitness(hz,'weighlockBypass',city),old=routeWitness(hz,'weighlockBypass',flumeCity);
 assert.deepEqual(bypass.poses,old.poses);
 console.log(JSON.stringify({hz,grade:grade.poses,gradeTicks:grade.run.exportReplay().ticks,bypassTicks:bypass.run.exportReplay().ticks}));
});
