import test from 'node:test';
import assert from 'node:assert/strict';
import {ductRiserCity as city,sortingArcadeCity,bellowsCity,returnBendCity,spoolwayCity,weighlockCity,flumeCity,accumulatorCity,reelBridgeCity,quenchLockCity,filterpressCity,condensateCity,switchgearCity,recuperatorCity,recuperatorBrowserV22,counterflowCity,slipbankCity,legacyCity} from './tekkshot-city.mjs';
import {buildDuctRiser,DUCT_RISER_CHUNK} from './tekkshot-city-duct-riser.mjs';
import {driver} from './tekkshot-city-condensate-witness.mjs';
import {compileCollisionWorld} from './simulation.mjs';
import {surveyLandmarks,surveyGuide,buildSurveyPlan} from './tekkshot-wayfinding.mjs';
import {hashData} from './replay.mjs';
const prior=[sortingArcadeCity,bellowsCity,returnBendCity,spoolwayCity,weighlockCity,flumeCity,accumulatorCity,reelBridgeCity,quenchLockCity,filterpressCity,condensateCity,switchgearCity,recuperatorCity,recuperatorBrowserV22,counterflowCity,slipbankCity,legacyCity];
const hashes=['3d2c423df357e831','b47d0c319800055d','992f061169d0dd8d','e066af3c3cc38568','01c8372802cbee2c','5725000e6b640182','472b3fe5c61f1711','eec78124f5a2dec0','40cef7f9279ab2b5','8cf97cfc881a7428','0703e76d93a56fd1','6307ecc52a45cb11','cc18edc8df96115c','bdaff066a55f109a','f96c768da41d1c71','5c1c85c4048dbf30','6ffc951d6eb2b989'];
const prefix='duct-riser-',isNew=o=>o.id.startsWith(prefix);
test('new rise physically appends only its own parts and preserves all 17 archives',()=>{
 const a=compileCollisionWorld(sortingArcadeCity),b=compileCollisionWorld(city);
 assert.equal(hashData(city),'37a9d8159b60eb41');assert.deepEqual(prior.map(hashData),hashes);
 assert.deepEqual(city.objects.filter(o=>!isNew(o)),sortingArcadeCity.objects);
 assert.deepEqual(city.objects.filter(isNew),buildDuctRiser().objects);
 assert.deepEqual(b.records.filter(r=>!isNew(r.object)),a.records);
 assert.equal(b.records.filter(r=>isNew(r.object)).length,6);
 assert.deepEqual(city.launchPads,sortingArcadeCity.launchPads);assert.deepEqual(a.triggers,b.triggers);
 assert.deepEqual(buildDuctRiser(JSON.parse(JSON.stringify(DUCT_RISER_CHUNK))),buildDuctRiser());
 assert.throws(()=>buildDuctRiser({...DUCT_RISER_CHUNK,crestY:50}),/envelope/);
 assert.equal(new Set(city.objects.map(o=>o.id)).size,city.objects.length);
 const pins=surveyLandmarks(city).filter(m=>m.id.startsWith(prefix));
 assert.equal(pins.length,2);assert.deepEqual(pins.map(m=>m.floor),[[92,0,-755],[92,54,-990]]);
 assert.equal(surveyLandmarks(sortingArcadeCity).filter(m=>m.id.startsWith(prefix)).length,0);
 assert.equal(buildSurveyPlan(city).ramps.filter(r=>r.id.startsWith(prefix)).length,6);
});
for(const hz of [66,100])test(hz+' Hz ordinary north access, both upper branches and physical descent vs old ground-only route',()=>{
 for(const side of [-48,232]){
  const sim=s=>driver(hz,{...s,spawn:[92,16.01,-755]});
  const candidate=sim(city),old=sim(sortingArcadeCity),p=[92,-990],dest=[side,-990];
  const up=candidate.move(p),end=candidate.move(dest),priorUp=old.move(p),priorEnd=old.move(dest);
  assert.ok(Math.abs(up[1]-70.001)<.01&&Math.abs(end[1]-70.001)<.01);
  assert.ok(Math.abs(priorUp[1]-16.001)<.01&&Math.abs(priorEnd[1]-16.001)<.01);
  assert.ok(candidate.stats().maxY>94&&old.stats().maxY<16.02);
  const pin=surveyLandmarks(city).find(x=>x.id==='duct-riser-deck');
  candidate.move(p);assert.equal(surveyGuide(candidate.s.state,pin).atFloor,true);
  let n=0,q;for(;n<hz*4;n++){q=candidate.step({forward:.6,yaw:Math.PI});if(q.position[2]>-750&&q.contact==='GROUND')break;}
  assert.ok(n<hz*4);candidate.idle(.6);
  assert.equal(candidate.s.state.contact,'GROUND');
  assert.ok(Math.abs(candidate.s.state.position[1]-16.001)<.01&&candidate.s.state.position[2]>-750);
  assert.ok(candidate.stats().peak>300);
  console.log(JSON.stringify({hz,side,up,end,priorUp,priorEnd,return:candidate.s.state.position,descentTicks:n+1,stats:candidate.stats(),oldStats:old.stats()}));
 }
});
for(const hz of [66,100])test(hz+' Hz both original street connections remain genuine grade travel',()=>{
 for(const [start,end] of [[[-100,-900],[200,-900]],[[0,-900],[0,-1048]]]){
  const run=s=>{const d=driver(hz,{...s,spawn:[start[0],16.01,start[1]]});const pos=d.move(end);return {pos,stats:d.stats()};};
  const next=run(city),old=run(sortingArcadeCity);
  assert.ok(next.stats.maxY<16.02&&old.stats.maxY<16.02);
  assert.ok(Math.hypot(next.pos[0]-end[0],next.pos[2]-end[1])<4);
  console.log(JSON.stringify({hz,start,end,next,old}));
 }
});
