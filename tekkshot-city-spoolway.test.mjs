import test from 'node:test';
import assert from 'node:assert/strict';
import {spoolwayCity as city,weighlockCity,cityChunks} from './tekkshot-city.mjs';
import {SPOOLWAY_CHUNK,buildSpoolway} from './tekkshot-city-spoolway.mjs';
import {compileCollisionWorld} from './simulation.mjs';
import {hashData} from './replay.mjs';
import {prepareTekkshotPlaybackForScenes} from './tekkshot-replay.mjs';
import {routeWitness} from './tekkshot-city-condensate-witness.mjs';
import {spoolwayWitness} from './tekkshot-city-spoolway-witness.mjs';
const prefix='cable-spoolway-';
test('Twin work platforms preserve prior city + historical replay identity and collision',()=>{
 const c=buildSpoolway(),w=compileCollisionWorld(city),old=compileCollisionWorld(weighlockCity);
 assert.equal(hashData(weighlockCity),'01c8372802cbee2c');
 assert.equal(cityChunks.at(-2),SPOOLWAY_CHUNK);
 assert.deepEqual(city.objects.filter(o=>o.id.startsWith(prefix)),c.objects);
 assert.deepEqual(city.objects.filter(o=>!o.id.startsWith(prefix)),weighlockCity.objects);
 assert.deepEqual(city.launchPads,[...weighlockCity.launchPads,...c.launchPads]);
 assert.deepEqual(w.records.filter(r=>!r.object.id.startsWith(prefix)),old.records);
 const added=w.records.filter(r=>r.object.id.startsWith(prefix));
 assert.equal(added.length,14);assert.equal(added.filter(r=>r.type==='triangle').length,12);
 assert.equal(added.filter(r=>r.object.surface==='surf').length,4);
 assert.deepEqual(w.triggers,old.triggers);
 assert.equal(new Set(city.objects.map(o=>o.id)).size,city.objects.length);
 assert.deepEqual(buildSpoolway(JSON.parse(JSON.stringify(SPOOLWAY_CHUNK))),c);
 assert.throws(()=>buildSpoolway({...SPOOLWAY_CHUNK,span:[1,2]}),/envelope/);
});
for(const hz of [66,100])test(hz+' Hz optional sustained grade line, untouched grade bypass, cannon and cheek with no-E controls',()=>{
 const t=spoolwayWitness(hz,'through',city),a=routeWitness(hz,'spoolwayBypass',city),b=routeWitness(hz,'spoolwayBypass',weighlockCity);
 assert.ok(t.contacts.includes(prefix+'south-deck')&&t.contacts.includes(prefix+'north-deck'),JSON.stringify(t.contacts));
 assert.equal(t.launches,0);assert.equal(t.d.s.state.contact,'GROUND');assert.ok(t.d.s.state.position[2]<125);
 assert.ok(Math.abs(t.crossing[1]-16)<.02);assert.ok(t.d.stats().peak>=250);
 assert.deepEqual(a.poses,b.poses);
 for(const arm of ['south','west']){
  const yes=spoolwayWitness(hz,arm,city),no=spoolwayWitness(hz,arm,city,false);
  assert.equal(yes.launches,1);assert.equal(no.launches,0);assert.equal(no.surf,0);assert.deepEqual(no.contacts,[]);
  assert.ok(yes.contacts.includes(prefix+(arm==='south'?'south-deck':'south-surf-cheek')));
  if(arm==='south')assert.ok(Math.abs(yes.landed[1]-52)<.02);
  else assert.ok(yes.surf>=hz*.15);
  console.log(JSON.stringify({hz,arm,contacts:yes.contacts,surf:yes.surf,landed:yes.landed,stats:yes.d.stats()}));
 }
 const raw=t.d.run.exportReplay(),r=prepareTekkshotPlaybackForScenes(JSON.stringify(raw),[city,weighlockCity]);
 assert.equal(r.scene,city);while(!r.playback.done)r.playback.step();assert.equal(r.playback.final,raw.final);
 console.log(JSON.stringify({hz,through:t.contacts,crossing:t.crossing,final:t.d.s.state.position,stats:t.d.stats(),ticks:raw.ticks,hash:raw.final}));
});
