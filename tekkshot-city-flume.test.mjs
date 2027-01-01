import test from 'node:test';
import assert from 'node:assert/strict';
import {flumeCity as city,accumulatorCity,cityChunks} from './tekkshot-city.mjs';
import {FLUME_CHUNK,buildTurbineFlume} from './tekkshot-city-flume.mjs';
import {compileCollisionWorld} from './simulation.mjs';
import {validateLaunchPads} from './tekkshot-flight-systems.mjs';
import {hashData} from './replay.mjs';
import {prepareTekkshotPlaybackForScenes} from './tekkshot-replay.mjs';
import {flumeWitness} from './tekkshot-city-flume-witness.mjs';
import {routeWitness} from './tekkshot-city-condensate-witness.mjs';
const prefix=FLUME_CHUNK.id+'-';
test('Turbine Flume adds exact physical plates and one voluntary pad; archived v28 unchanged',()=>{
 const chunk=buildTurbineFlume();
 assert.equal(cityChunks[28],FLUME_CHUNK);
 assert.equal(hashData(accumulatorCity),'472b3fe5c61f1711');
 assert.deepEqual(city.objects.filter(o=>!o.id.startsWith(prefix)),accumulatorCity.objects);
 assert.deepEqual(city.objects.filter(o=>o.id.startsWith(prefix)),chunk.objects);
 assert.deepEqual(city.launchPads,[...accumulatorCity.launchPads,...chunk.launchPads]);
 assert.equal(validateLaunchPads(city.launchPads).length,5);
 assert.deepEqual(buildTurbineFlume(JSON.parse(JSON.stringify(FLUME_CHUNK))),chunk);
 assert.throws(()=>buildTurbineFlume({...FLUME_CHUNK,span:[180,190]}),/envelope/);
 const world=compileCollisionWorld(city),before=compileCollisionWorld(accumulatorCity);
 assert.deepEqual(world.records.filter(r=>!r.object.id.startsWith(prefix)),before.records);
 assert.deepEqual(world.triggers,before.triggers);
 const fresh=world.records.filter(r=>r.object.id.startsWith(prefix));
 assert.equal(fresh.length,5);
 assert.equal(fresh.filter(r=>r.type==='triangle').length,4);
 assert.ok(fresh.filter(r=>r.type==='triangle').every(r=>r.object.surface==='surf'&&r.n[1]>.5&&r.n[1]<.75));
 assert.equal(new Set(city.objects.map(o=>o.id)).size,city.objects.length);
});
for(const hz of [66,100])test(hz+'Hz real voluntary cannon, two surf plates and grade exit, no E and archived E negatives, bypass',()=>{
 const yes=flumeWitness(hz,city);
 assert.equal(yes.launches,1);assert.ok(yes.surf>=hz*.22);
 assert.deepEqual(yes.contacts,['turbine-flume-face-0','turbine-flume-face-1']);
 assert.deepEqual(yes.other,[]);assert.ok(yes.first&&yes.landed);
 assert.ok(yes.d.stats().maxY>50&&yes.d.stats().maxY<70);assert.equal(yes.d.s.state.contact,'GROUND');
 const end=[...yes.d.s.state.position];assert.ok(Math.abs(end[1]-16)<.03&&end[2]>-705&&end[2]<-690);
 yes.d.move([213,end[2]]);yes.d.move([213,-900]);
 const no=flumeWitness(hz,city,false),prior=flumeWitness(hz,accumulatorCity,true);
 for(const n of [no,prior]){
  assert.equal(n.launches,0);assert.equal(n.surf,0);assert.equal(n.first,null);assert.ok(n.d.stats().maxY<16.02);
 }
 const bypass=routeWitness(hz,'flumeGrade',city),oldBypass=routeWitness(hz,'flumeGrade',accumulatorCity);
 assert.deepEqual(bypass.poses,oldBypass.poses);assert.ok(bypass.stats().maxY<16.02);
 const raw=yes.d.run.exportReplay(),{scene,playback}=prepareTekkshotPlaybackForScenes(JSON.stringify(raw),[city,accumulatorCity]);
 assert.equal(scene,city);while(!playback.done)playback.step();assert.equal(playback.final,raw.final);
 assert.throws(()=>prepareTekkshotPlaybackForScenes(JSON.stringify(raw),[accumulatorCity]),/identity mismatch/);
 console.log(JSON.stringify({hz,surf:yes.surf,plates:yes.contacts,first:yes.first,landed:yes.landed,end,peak:yes.d.stats().maxY,ticks:raw.ticks,final:raw.final,gradeTicks:bypass.run.exportReplay().ticks}));
});
