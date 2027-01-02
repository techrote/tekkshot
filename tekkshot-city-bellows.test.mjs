import test from 'node:test';
import assert from 'node:assert/strict';
import {bellowsCity as city,returnBendCity,cityChunks} from './tekkshot-city.mjs';
import {BELLOWS_CHUNK,buildBellowsRun} from './tekkshot-city-bellows.mjs';
import {flow} from './tekkshot-city-bellows-witness.mjs';
import {compileCollisionWorld} from './simulation.mjs';
import {hashData} from './replay.mjs';
import {prepareTekkshotPlaybackForScenes} from './tekkshot-replay.mjs';
const prefix='bellows-run-';
test('Bellows Run is a free apron with native joined two-crest geometry and unchanged archives',()=>{
 const old=compileCollisionWorld(returnBendCity),w=compileCollisionWorld(city),built=buildBellowsRun();
 assert.equal(hashData(returnBendCity),'992f061169d0dd8d');assert.equal(hashData(city),'b47d0c319800055d');
 assert.ok(cityChunks.includes(BELLOWS_CHUNK));
 assert.deepEqual(city.objects.filter(o=>!o.id.startsWith(prefix)),returnBendCity.objects);
 assert.deepEqual(city.objects.filter(o=>o.id.startsWith(prefix)),built.objects);
 assert.deepEqual(w.records.filter(r=>!r.object.id.startsWith(prefix)),old.records);
 assert.deepEqual(city.launchPads,returnBendCity.launchPads);
 assert.deepEqual(w.triggers,old.triggers);
 const added=w.records.filter(r=>r.object.id.startsWith(prefix));
 assert.equal(added.length,34);assert.ok(added.every(r=>r.type==='triangle'));
 // Full 16-unit plan clearance around the new surface above grade.
 assert.deepEqual(old.records.filter(r=>r.max[1]>0&&r.min[1]<100&&r.min[0]<536&&r.max[0]>164&&r.min[2]<951&&r.max[2]>859),[]);
 const ramps=built.objects.filter(o=>!o.decorative);
 for(let i=1;i<ramps.length;i++){
  assert.deepEqual(ramps[i-1].triangles[0][2],ramps[i].triangles[0][0]);
  assert.deepEqual(ramps[i-1].triangles[0][1],ramps[i].triangles[1][1]);
 }
 assert.deepEqual(buildBellowsRun(JSON.parse(JSON.stringify(BELLOWS_CHUNK))).objects,built.objects);
 assert.throws(()=>buildBellowsRun({...BELLOWS_CHUNK,span:[1,2]}),/envelope/);
 assert.equal(new Set(city.objects.map(o=>o.id)).size,city.objects.length);
});
for(const hz of [66,100])test(hz+'Hz actual same ordinary input creates two free flights, then grade return; old line and current bypass stay grounded',()=>{
 const a=flow(hz,city),b=flow(hz,returnBendCity),c=flow(hz,city,false);
 for(const r of [a,b,c]){
  assert.ok(r.final[0]>550&&r.final[0]<560);assert.ok(Math.abs(r.final[1]-16)<.02);
  assert.equal(r.contact,'GROUND');assert.equal(r.launches,0);
 }
 assert.equal(a.departures,2);assert.equal(a.landings,2);assert.ok(a.air>hz*.70);
 assert.ok(a.maxY>50&&a.peak>b.peak*1.05);assert.ok(a.contacts.length>=7);
 for(const r of [b,c]){assert.equal(r.departures,0);assert.equal(r.air,0);assert.deepEqual(r.contacts,[]);assert.ok(r.maxY<16.02);}
 const raw=b.run.exportReplay(),{scene,playback}=prepareTekkshotPlaybackForScenes(JSON.stringify(raw),[city,returnBendCity]);assert.equal(scene,returnBendCity);
 while(!playback.done)playback.step();assert.equal(playback.final,raw.final);
 const summary=({run,...r})=>r;console.log(JSON.stringify({hz,new:summary(a),old:summary(b),bypass:summary(c),archiveFinal:raw.final}));
});
