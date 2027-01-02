import test from 'node:test';
import assert from 'node:assert/strict';
import {city,ductRiserCity,sortingArcadeCity,bellowsCity,returnBendCity,spoolwayCity,weighlockCity,flumeCity,accumulatorCity,reelBridgeCity,quenchLockCity,filterpressCity,condensateCity,switchgearCity,recuperatorCity,recuperatorBrowserV22,counterflowCity,slipbankCity,legacyCity} from './tekkshot-city.mjs';
import {buildKilowattGate,KILOWATT_GATE_CHUNK as chunk} from './tekkshot-city-kilowatt-gate.mjs';
import {driver} from './tekkshot-city-condensate-witness.mjs';
import {compileCollisionWorld} from './simulation.mjs';
import {surveyLandmarks,surveyGuide,buildSurveyPlan} from './tekkshot-wayfinding.mjs';
import {hashData} from './replay.mjs';
import {createTekkshotRun,prepareTekkshotPlaybackForScenes} from './tekkshot-replay.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
const prior=[ductRiserCity,sortingArcadeCity,bellowsCity,returnBendCity,spoolwayCity,weighlockCity,flumeCity,accumulatorCity,reelBridgeCity,quenchLockCity,filterpressCity,condensateCity,switchgearCity,recuperatorCity,recuperatorBrowserV22,counterflowCity,slipbankCity,legacyCity];
const hashes=['37a9d8159b60eb41','3d2c423df357e831','b47d0c319800055d','992f061169d0dd8d','e066af3c3cc38568','01c8372802cbee2c','5725000e6b640182','472b3fe5c61f1711','eec78124f5a2dec0','40cef7f9279ab2b5','8cf97cfc881a7428','0703e76d93a56fd1','6307ecc52a45cb11','cc18edc8df96115c','bdaff066a55f109a','f96c768da41d1c71','5c1c85c4048dbf30','6ffc951d6eb2b989'];
const gate='kilowatt-gate-',isNew=o=>o.id.startsWith(gate),host=chunk.host;
test('only the real facade aperture changes solid topology; all 18 prior scenes retain exact identity',()=>{
 assert.equal(hashData(city),'f899523aaddf07d6');assert.deepEqual(prior.map(hashData),hashes);
 const old=ductRiserCity.objects,built=buildKilowattGate(old),a=compileCollisionWorld(ductRiserCity),b=compileCollisionWorld(city);
 assert.deepEqual(built.objects,city.objects);
 assert.deepEqual(buildKilowattGate(old,JSON.parse(JSON.stringify(chunk))),built);
 assert.throws(()=>buildKilowattGate(old,{...chunk,openX0:500}),/envelope/);
 assert.throws(()=>buildKilowattGate(old.filter(o=>o.id!==host)),/exact original/);
 const replaced=old.filter(o=>built.modified.includes(o.id));assert.equal(replaced.filter(o=>!o.decorative).length,1);
 const unchanged=old.filter(o=>!built.modified.includes(o.id));
 assert.deepEqual(city.objects.filter(o=>!isNew(o)&&!o.id.startsWith('enamel-sign-kilowatt-gate-')),unchanged);
 const added=b.records.filter(r=>isNew(r.object));assert.equal(added.length,3);
 assert.deepEqual(b.records.filter(r=>!isNew(r.object)).map(r=>r.object),a.records.filter(r=>r.object.id!==host).map(r=>r.object));
 assert.equal(b.triangles,a.triangles);assert.deepEqual(b.triggers,a.triggers);assert.deepEqual(city.launchPads,ductRiserCity.launchPads);
 const removedVolume=old.find(o=>o.id===host).size.reduce((v,x)=>v*x,1)-added.reduce((v,r)=>v+r.object.size.reduce((y,x)=>y*x,1),0);
 assert.equal(removedVolume,82*84*30);
 const lo=[chunk.openX0,0,chunk.z0],hi=[chunk.openX1,chunk.openY,chunk.z1];
 const intersects=(a,b)=>a.min.every((v,i)=>v<b.max[i])&&a.max.every((v,i)=>v>b.min[i]);
 assert.ok(!added.some(r=>intersects(r,{min:lo,max:hi})));
 const signs=city.objects.filter(o=>o.id.startsWith('enamel-sign-kilowatt-gate-'));
 assert.ok(signs.length>20&&signs.every(o=>o.decorative));
 const lintel=city.objects.find(o=>o.id===gate+'lintel');
 for(const sign of signs){
  assert.ok(Math.abs(sign.pos[0]-lintel.pos[0])+sign.size[0]/2<=lintel.size[0]/2);
  assert.ok(Math.abs(sign.pos[1]-lintel.pos[1])+sign.size[1]/2<=lintel.size[1]/2);
 }
 assert.deepEqual(prior.map(hashData),hashes);assert.equal(new Set(city.objects.map(o=>o.id)).size,city.objects.length);
 const pins=surveyLandmarks(city).filter(m=>m.id.startsWith(gate));assert.equal(pins.length,2);
 assert.equal(surveyLandmarks(ductRiserCity).filter(m=>m.id.startsWith(gate)).length,0);
 const plan=buildSurveyPlan(city);assert.ok(plan.street.some(r=>r.id===gate+'west-jamb'));assert.ok(plan.raised.some(r=>r.id===gate+'lintel'));
 console.log(JSON.stringify({records:b.records.length,triangles:b.triangles,removedVolume,modified:built.modified,signParts:signs.length,pins:pins.map(m=>m.floor),archiveCount:prior.length}));
});
function straight(scene,hz,x,z,target,yaw,seconds=4){
 const d=driver(hz,{...scene,spawn:[x,16.01,z]});let peak=0,crossed=false,ticks=0;const hit={};
 for(;ticks<hz*seconds;ticks++){
  const q=d.step({forward:1,yaw});peak=Math.max(peak,Math.hypot(q.velocity[0],q.velocity[2]));
  for(const c of q.trace.contacts)if(c.id!=='district-subgrade')hit[c.id]=(hit[c.id]||0)+1;
  if(yaw===0?q.position[2]<target:q.position[2]>target){crossed=true;ticks++;break;}
 }
 return {crossed,ticks,position:d.s.state.position.slice(),contact:d.s.state.contact,peak,hit,maxY:d.stats().maxY};
}
for(const hz of [66,100])test(hz+' Hz ordinary 250u/s passage both directions vs sealed v35 and intact jambs',()=>{
 for(const [z,target,yaw] of [[180,-202,0],[-202,180,Math.PI]]){
  const positive=straight(city,hz,515,z,target,yaw),negative=straight(ductRiserCity,hz,515,z,target,yaw);
  assert.ok(positive.crossed&&positive.peak>=249&&positive.contact==='GROUND'&&positive.maxY<16.02);
  assert.deepEqual(positive.hit,{});assert.ok(!negative.crossed&&negative.hit[host]>0);
  assert.ok(positive.ticks/hz<1.6);console.log(JSON.stringify({hz,z,target,positive,negative}));
 }
 for(const [x,part] of [[445,'west-jamb'],[650,'east-jamb']]){
  const positive=straight(city,hz,x,-65,-202,0,2),negative=straight(ductRiserCity,hz,x,-65,-202,0,2);
  assert.ok(!positive.crossed&&!negative.crossed);assert.deepEqual(positive.position,negative.position);
  assert.equal(positive.hit[gate+part],negative.hit[host]);assert.ok(positive.hit[gate+part]>0);
  console.log(JSON.stringify({hz,x,intactJamb:positive.hit[gate+part],position:positive.position}));
 }
});
for(const hz of [66,100])test(hz+' Hz new gate feeds both existing Kilowatt low-gallery branches with real ground contact',()=>{
 for(const x of [365,805]){
  const d=driver(hz,{...city,spawn:[515,16.01,180]});
  const pin=surveyLandmarks(city).find(m=>m.id===gate+'north'),mouth=d.move([515,-202]);
  assert.equal(surveyGuide(d.s.state,pin).atFloor,true);
  const exit=d.move([x,-202]);assert.ok(d.stats().maxY<16.02&&d.s.state.contact==='GROUND');
  assert.ok(Math.hypot(exit[0]-x,exit[2]+202)<4);
  console.log(JSON.stringify({hz,x,mouth,exit,stats:d.stats()}));
 }
});

test('newly archived v35 resolves its exact short ordinary tape, not v36',()=>{
 for(const hz of [66,100]){
  const r=createTekkshotRun(ductRiserCity,{hz,launch:0,tekkshotProfile:TEKKSHOT_DEFAULT});
  for(let i=0;i<Math.ceil(hz*.25);i++)r.step({forward:1,yaw:0});
  const raw=r.exportReplay(),{scene,playback}=prepareTekkshotPlaybackForScenes(JSON.stringify(raw),[city,...prior]);
  assert.equal(scene,ductRiserCity);assert.equal(raw.identity.sceneHash,'37a9d8159b60eb41');
  while(!playback.done)playback.step();assert.equal(playback.final,raw.final);
 }
});
