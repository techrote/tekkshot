import test from 'node:test';
import assert from 'node:assert/strict';
import {recuperatorCity as city,recuperatorBrowserV22,counterflowCity,slipbankCity,legacyCity,cityChunks} from './tekkshot-city.mjs';
import {RECUPERATOR_CHUNK,buildRecuperatorSwitch} from './tekkshot-city-recuperator.mjs';
import {compileCollisionWorld} from './simulation.mjs';
import {hashData} from './replay.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
import {TEKKSHOT_FLIGHT_DEFAULT,nearbyLaunchPad,validateLaunchPads} from './tekkshot-flight-systems.mjs';
import {createTekkshotRun,prepareTekkshotPlayback,prepareTekkshotPlaybackForScenes} from './tekkshot-replay.mjs';

const chunk=buildRecuperatorSwitch(),prefix=RECUPERATOR_CHUNK.id+'-';
const profile={...TEKKSHOT_DEFAULT,unifiedStance:true,flightSuite:TEKKSHOT_FLIGHT_DEFAULT};
const identity={66:'tekkshot1-ffecceea3da05d4e',100:'tekkshot1-69b7d1d1e1ffc535'};
const scenes=[city,recuperatorBrowserV22,counterflowCity,slipbankCity,legacyCity];
const dist=(p,x,z)=>Math.hypot(p[0]-x,p[2]-z);
const clean=s=>{assert.equal(s.invalid,false);assert.equal(s.falls,0);assert.equal(s.teleports,0);assert.equal(s.metrics.budgetHits,0);};
test('Recuperator adds only opposed bank faces and ridge supports, retaining exact v21 recording geometry',()=>{
 assert.equal(cityChunks.at(-4),RECUPERATOR_CHUNK);
 assert.equal(hashData(counterflowCity),'f96c768da41d1c71');
 assert.deepEqual(city.objects.filter(o=>o.id.startsWith(prefix)),chunk.objects);
 assert.deepEqual(city.objects.filter(o=>!o.id.startsWith(prefix)),counterflowCity.objects);
 assert.deepEqual(city.launchPads,[...counterflowCity.launchPads,...chunk.launchPads]);
 assert.equal(validateLaunchPads(city.launchPads).length,4);
 assert.deepEqual(buildRecuperatorSwitch(JSON.parse(JSON.stringify(RECUPERATOR_CHUNK))),chunk);
 const shifted=buildRecuperatorSwitch({...RECUPERATOR_CHUNK,origin:[1025,10,-330]});
 for(let i=0;i<chunk.objects.length;i++){
  const a=chunk.objects[i],b=shifted.objects[i];assert.equal(a.id,b.id);
  if(a.pos)assert.ok(b.pos.every((x,j)=>Math.abs(x-a.pos[j]-[20,10,20][j])<1e-8));
  if(a.triangles)assert.deepEqual(b.triangles,a.triangles.map(t=>t.map(v=>v.map((x,j)=>x+[20,10,20][j]))));
 }
 const w=compileCollisionWorld(city),old=compileCollisionWorld(counterflowCity),newRecords=w.records.filter(r=>r.object.id.startsWith(prefix));
 assert.deepEqual(w.records.filter(r=>!r.object.id.startsWith(prefix)),old.records);
 assert.equal(w.triggers.length,old.triggers.length);
 assert.equal(newRecords.length,18);
 const faces=newRecords.filter(r=>r.type==='triangle');assert.equal(faces.length,16);
 assert.ok(faces.every(r=>r.object.surface==='surf'&&r.n[1]>.58&&r.n[1]<.62));
 assert.ok(faces.filter(r=>r.object.id.includes('east')).every(r=>r.n[0]<-.78));
 assert.ok(faces.filter(r=>r.object.id.includes('west')).every(r=>r.n[0]>.78));
 assert.throws(()=>buildRecuperatorSwitch({...RECUPERATOR_CHUNK,span:[100,500]}),/envelope/);
 assert.throws(()=>buildRecuperatorSwitch({...RECUPERATOR_CHUNK,faces:[RECUPERATOR_CHUNK.faces[0],RECUPERATOR_CHUNK.faces[0]]}),/Duplicate/);
});
function driver(hz,scene=city){
 const run=createTekkshotRun(scene,{hz,trace:true,tekkshotProfile:profile,launch:0}),s=run.sim;
 const hits=new Set(),hitsAll=new Set();let maxY=0,launches=0,surf=0;
 const step=input=>{const state=run.step(input);clean(state);maxY=Math.max(maxY,state.position[1]);if(state.contact==='SURF')surf++;
  launches+=state.events.filter(e=>e.type==='launch-pad').length;
  for(const c of state.trace.contacts)if(c.id.startsWith(prefix)){hitsAll.add(c.id);if(c.surface==='surf')hits.add(c.id);}
  return state;};
 function move(x,z){
  for(let i=0;i<hz*15;i++){
   const dx=x-s.state.position[0],dz=z-s.state.position[2];if(Math.hypot(dx,dz)<25)break;
   step({forward:1,yaw:Math.atan2(-dx,-dz)});
  }for(let i=0;i<Math.ceil(hz*.65);i++)step({});
  for(let i=0;i<30;i++){
   const dx=x-s.state.position[0],dz=z-s.state.position[2],d=Math.hypot(dx,dz);if(d<5)break;
   for(let j=0;j<Math.max(1,Math.min(Math.ceil(hz*.10),Math.floor(d/10)));j++)step({forward:1,yaw:Math.atan2(-dx,-dz)});
   for(let j=0;j<Math.ceil(hz*.45);j++)step({});
  }
  assert.ok(dist(s.state.position,x,z)<7,JSON.stringify({target:[x,z],actual:s.state.position}));assert.equal(s.state.contact,'GROUND');return [...s.state.position];
 }
 const approach=pad=>{move(950,850);move(950,pad.pos[2]);move(pad.pos[0],pad.pos[2]);};
 return {run,s,step,move,approach,hits,hitsAll,stats:()=>({maxY,launches,surf})};
}
for(const hz of [66,100]){
 test(hz+' Hz central novice passage and parallel ring retain exact v21 motion',()=>{
   const a=driver(hz),b=driver(hz,counterflowCity);
   for(const p of [[950,850],[950,-330],[1125,-330],[1125,-92],[1125,130],[950,130],[950,-330]]){
    assert.deepEqual(a.move(...p),b.move(...p));assert.deepEqual(a.s.state.velocity,b.s.state.velocity);
   }
   assert.equal(a.hitsAll.size,0);assert.equal(a.stats().launches,0);
   assert.ok(a.stats().maxY<17);
   assert.equal(b.run.identity.key,identity[hz]);
   const replay=b.run.exportReplay(),{playback:play,scene:resolved}=prepareTekkshotPlaybackForScenes(JSON.stringify(replay),scenes);
   assert.equal(resolved.id,replay.identity.sceneHash===hashData(city)?city.id:counterflowCity.id);while(!play.done)play.step();assert.equal(play.final,replay.final);
   assert.throws(()=>prepareTekkshotPlayback(JSON.stringify(replay),city),/identity mismatch/);
 });
 for(const pad of chunk.launchPads)test(hz+' Hz '+pad.id+' traverses four physical plates then naturally exits to grade',()=>{
   const a=driver(hz),other=pad.id.endsWith('eastward')?'west':'east',face=pad.id.endsWith('eastward')?'east':'west';
   a.approach(pad);assert.equal(nearbyLaunchPad(city.launchPads,a.s.state.position).id,pad.id);
   for(let i=0;i<Math.ceil(hz*.2);i++)a.step({});
   assert.equal(a.stats().launches,0);
   const e=a.step({interact:true});assert.equal(e.events.find(x=>x.type==='launch-pad').id,pad.id);
   for(let i=0;i<hz*3;i++)a.step({interact:i<Math.ceil(hz*.4)});
   const outcome=a.stats();assert.equal(outcome.launches,1);assert.ok(outcome.surf>=hz*.55);
   assert.ok(outcome.maxY>50&&outcome.maxY<80);
   assert.equal(a.hits.size,4);assert.ok([...a.hits].every(id=>id.startsWith(prefix+'face-'+face)));
   assert.ok(![...a.hitsAll].some(id=>id.includes('face-'+other)));
   assert.equal(a.s.state.contact,'GROUND');assert.ok(Math.abs(a.s.state.position[1]-16)<.03);
   const landed=[...a.s.state.position];
   a.move(1125,landed[2]);a.move(1125,pad.pos[2]);a.move(950,pad.pos[2]);
   const replay=a.run.exportReplay(),{playback:play,scene:resolved}=prepareTekkshotPlaybackForScenes(JSON.stringify(replay),scenes);
   assert.equal(resolved.id,replay.identity.sceneHash===hashData(city)?city.id:counterflowCity.id);while(!play.done)play.step();assert.equal(play.final,replay.final);
   assert.throws(()=>prepareTekkshotPlayback(JSON.stringify(replay),counterflowCity),/identity mismatch/);
   console.log(JSON.stringify({hz,pad:pad.id,...outcome,plates:[...a.hits],landed,return:a.s.state.position,ticks:replay.ticks}));
 });
}

test('stock v22 exact identity and previously released Chromium yaw variant are both retained',()=>{
 assert.equal(hashData(city),'cc18edc8df96115c');
 assert.equal(hashData(recuperatorBrowserV22),'bdaff066a55f109a');
 assert.equal(hashData(counterflowCity),'f96c768da41d1c71');
 assert.equal(hashData(slipbankCity),'5c1c85c4048dbf30');
 assert.equal(hashData(legacyCity),'6ffc951d6eb2b989');
 const changed=city.objects.filter((object,i)=>object!==recuperatorBrowserV22.objects[i]);
 assert.equal(changed.length,6);
 for(const object of changed){
   assert.ok(object.decorative);
   const other=recuperatorBrowserV22.objects.find(x=>x.id===object.id);
   assert.equal(other.decorative,true);
   assert.deepEqual({...other,yaw:object.yaw},object);
 }
 assert.equal(recuperatorBrowserV22.launchPads,city.launchPads);
 assert.deepEqual(compileCollisionWorld(recuperatorBrowserV22).records,compileCollisionWorld(city).records);
 for(const hz of [66,100]){
   const runA=createTekkshotRun(city,{hz,launch:0,tekkshotProfile:profile});
   const runB=createTekkshotRun(recuperatorBrowserV22,{hz,launch:0,tekkshotProfile:profile});
   for(let i=0;i<hz*2;i++){const input={forward:1,crouch:i>=hz,jump:i===hz+3,pitch:.2};runA.step(input);runB.step(input);}
   assert.deepEqual(runA.sim.state.position,runB.sim.state.position);
   assert.deepEqual(runA.sim.state.velocity,runB.sim.state.velocity);
   for(const run of [runA,runB]){
     const encoded=run.exportReplay(),{scene,playback}=prepareTekkshotPlaybackForScenes(JSON.stringify(encoded),scenes);
     assert.equal(hashData(scene),encoded.identity.sceneHash);
     while(!playback.done)playback.step();
     assert.equal(playback.final,encoded.final);
   }
 }
});
