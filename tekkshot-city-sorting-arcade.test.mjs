import test from 'node:test';
import assert from 'node:assert/strict';
import {sortingArcadeCity as city,bellowsCity,cityChunks} from './tekkshot-city.mjs';
import {SORTING_ARCADE_CHUNK,buildSortingArcade} from './tekkshot-city-sorting-arcade.mjs';
import {arcadeRoute,blockedCenter,fastLane} from './tekkshot-city-sorting-arcade-witness.mjs';
import {compileCollisionWorld} from './simulation.mjs';
import {hashData} from './replay.mjs';
import {prepareTekkshotPlaybackForScenes} from './tekkshot-replay.mjs';
test('sorting arcade appends 14 physical parts and preserves exact v33 archive',()=>{
 const prefix='sorting-arcade-',old=compileCollisionWorld(bellowsCity),w=compileCollisionWorld(city);
 assert.equal(hashData(bellowsCity),'b47d0c319800055d');assert.equal(hashData(city),'3d2c423df357e831');
 assert.ok(cityChunks.includes(SORTING_ARCADE_CHUNK));
 assert.deepEqual(city.objects.filter(o=>!o.id.startsWith(prefix)),bellowsCity.objects);
 assert.deepEqual(w.records.filter(r=>!r.object.id.startsWith(prefix)),old.records);
 assert.deepEqual(city.launchPads,bellowsCity.launchPads);assert.deepEqual(w.triggers,old.triggers);
 assert.equal(w.records.filter(r=>r.object.id.startsWith(prefix)).length,14);
 // All native added geometry is clear of prior physical objects except the common ground.
 const added=w.records.filter(r=>r.object.id.startsWith(prefix));
 for(const a of added)assert.ok(!old.records.some(b=>b.max[1]>0&&a.min.every((x,i)=>x<b.max[i])&&a.max.every((x,i)=>x>b.min[i])),a.object.id);
 assert.deepEqual(buildSortingArcade(JSON.parse(JSON.stringify(SORTING_ARCADE_CHUNK))).objects,buildSortingArcade().objects);
 assert.throws(()=>buildSortingArcade({...SORTING_ARCADE_CHUNK,span:[1,2]}),/envelope/);
 assert.equal(new Set(city.objects.map(o=>o.id)).size,city.objects.length);
});
for(const hz of [66,100])test(hz+'Hz native grade lanes, central route switch, fast continuous movement and blocked-divider contrast',()=>{
 for(const c of ['north','south','cross']){
  const r=arcadeRoute(hz,city,c);assert.equal(r.contact,'GROUND');assert.ok(Math.hypot(r.final[0]-950,r.final[2]-850)<4);
  assert.ok(r.stats.maxY<16.02);assert.ok(r.poses.every(p=>Math.abs(p[1]-16)<.02));
  if(c==='cross'){assert.ok(Math.abs(r.poses[0][0]-820)<4&&Math.abs(r.poses[1][0]-820)<4);assert.ok(r.poses[1][2]-r.poses[0][2]>65);}
  console.log(JSON.stringify({hz,choice:c,poses:r.poses,peak:r.stats.peak,final:r.final}));
 }
 for(const lane of [715,785]){const r=fastLane(hz,city,lane);assert.ok(r.final[0]>925&&r.final[0]<940);assert.ok(r.peak>249&&r.contact==='GROUND'&&r.maxY<16.02);console.log(JSON.stringify({hz,lane,...r}));}
 const blocked=blockedCenter(hz,city),old=blockedCenter(hz,bellowsCity);assert.ok(blocked.maxX<660&&old.maxX>750);assert.ok(blocked.blocked>0&&old.blocked===0);assert.deepEqual(blocked.hits,['sorting-arcade-west-divider']);
 console.log(JSON.stringify({hz,blocked,old}));
 // A short archived movement tape, not replay of the previous Bellows route.
 const raw=arcadeRoute(hz,bellowsCity,'south').run.exportReplay(),{scene,playback}=prepareTekkshotPlaybackForScenes(JSON.stringify(raw),[city,bellowsCity]);
 assert.equal(scene,bellowsCity);while(!playback.done)playback.step();assert.equal(playback.final,raw.final);
});
