import test from 'node:test';
import assert from 'node:assert/strict';
import {slipbankCity as city,legacyCity,cityChunks} from './tekkshot-city.mjs';
import {WEST_SLIPBANK_CHUNK,buildWestSlipbank} from './tekkshot-city-west-slipbank.mjs';
import {createSimulation,compileCollisionWorld} from './simulation.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
import {TEKKSHOT_FLIGHT_DEFAULT,nearbyLaunchPad,validateLaunchPads} from './tekkshot-flight-systems.mjs';
import {createTekkshotRun,prepareTekkshotPlayback} from './tekkshot-replay.mjs';
const prefix=WEST_SLIPBANK_CHUNK.id+'-',chunk=buildWestSlipbank();
const profile={...TEKKSHOT_DEFAULT,unifiedStance:true,flightSuite:TEKKSHOT_FLIGHT_DEFAULT};
const oldIdentity={66:'tekkshot1-6d71f379b403721d',100:'tekkshot1-4fe69a2ea8abcbb2'};
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
const safe=s=>{assert.equal(s.invalid,false);assert.equal(s.falls,0);assert.equal(s.teleports,0);assert.equal(s.metrics.budgetHits,0);};
test('city-specific apron: identical prior objects, two real surf banks, no solid markers/triggers; previous descriptor remains explicit',()=>{
 assert.equal(cityChunks.at(-6),WEST_SLIPBANK_CHUNK);
 assert.deepEqual(city.objects.filter(o=>o.id.startsWith(prefix)),chunk.objects);
 assert.deepEqual(city.objects.filter(o=>!o.id.startsWith(prefix)),legacyCity.objects);
 assert.deepEqual(city.launchPads,chunk.launchPads);
 assert.deepEqual(buildWestSlipbank(JSON.parse(JSON.stringify(WEST_SLIPBANK_CHUNK))),chunk);
 const shifted=buildWestSlipbank({...WEST_SLIPBANK_CHUNK,origin:[-1240,8,680]});
 for(const [i,o] of chunk.objects.entries()){
  const m=shifted.objects[i];if(o.pos)assert.ok(m.pos.every((v,j)=>Math.abs(v-(o.pos[j]+[20,8,10][j]))<1e-7));
  if(o.triangles)assert.deepEqual(m.triangles,o.triangles.map(t=>t.map(v=>v.map((x,j)=>x+[20,8,10][j]))));
 }
 assert.deepEqual(shifted.landmarks.northApron,chunk.landmarks.northApron.map((v,i)=>v+[20,10][i]));
 assert.equal(validateLaunchPads(city.launchPads).length,2);
 assert.equal(new Set(city.objects.map(o=>o.id)).size,city.objects.length);
 const world=compileCollisionWorld(city),old=compileCollisionWorld(legacyCity),newRecords=world.records.filter(x=>x.object.id.startsWith(prefix));
 assert.equal(world.triggers.length,old.triggers.length);assert.equal(newRecords.length,8);
 assert.ok(newRecords.every(r=>r.type==='triangle'&&r.object.surface==='surf'&&r.n[1]>.52&&r.n[1]<.67));
 assert.deepEqual(world.records.filter(x=>!x.object.id.startsWith(prefix)),old.records);
 assert.ok(!world.records.some(r=>r.object.id.startsWith(prefix+'launch-')));
 assert.throws(()=>buildWestSlipbank({...WEST_SLIPBANK_CHUNK,span:[2,380]}),/envelope/);
 assert.throws(()=>buildWestSlipbank({...WEST_SLIPBANK_CHUNK,banks:[WEST_SLIPBANK_CHUNK.banks[0],WEST_SLIPBANK_CHUNK.banks[0]]}),/Duplicate/);
 for(const hz of [66,100])assert.equal(createTekkshotRun(legacyCity,{hz,launch:0,tekkshotProfile:TEKKSHOT_DEFAULT}).identity.key,oldIdentity[hz]);
});
function stepper(hz,scene=city){
 const run=createTekkshotRun(scene,{hz,launch:0,tekkshotProfile:profile,trace:true});const s=run.sim;
 const step=input=>{const state=run.step(input);safe(state);return state;};
 const move=([x,z])=>{for(let i=0;i<hz*15;i++){
  const dx=x-s.state.position[0],dz=z-s.state.position[2],d=Math.hypot(dx,dz);if(d<30)break;
  step({forward:1,yaw:Math.atan2(-dx,-dz)});
 }for(let i=0;i<Math.ceil(hz*.65);i++)step({});
 // Use short real input taps (with braking) to stop precisely near a pad.
 for(let k=0;k<30;k++){
  const dx=x-s.state.position[0],dz=z-s.state.position[2],d=Math.hypot(dx,dz);if(d<5)break;
  const pulses=Math.max(1,Math.min(Math.ceil(hz*.10),Math.floor(d/10)));
  for(let i=0;i<pulses;i++)step({forward:1,yaw:Math.atan2(-dx,-dz)});
  for(let i=0;i<Math.ceil(hz*.45);i++)step({});
 }
 assert.ok(dist(s.state.position,[x,16,z])<7,JSON.stringify(s.state.position));assert.equal(s.state.contact,'GROUND');return s.state;};
 return {run,s,step,move};
}
for(const hz of [66,100]){
 test(hz+' Hz standard west ring stays physically unchanged; distant E does nothing',()=>{
  const a=stepper(hz),b=stepper(hz,legacyCity);
  a.step({interact:true});b.step({interact:true});assert.ok(!a.s.state.events.some(e=>e.type==='launch-pad'));
  for(const z of [970,735,650]){a.move([-950,z]);b.move([-950,z]);assert.deepEqual(a.s.state.position,b.s.state.position);assert.deepEqual(a.s.state.velocity,b.s.state.velocity);}
 });
 for(const pad of city.launchPads){
  test(hz+' Hz '+pad.id+' reached by ordinary input, manually launched, real surf and safe recovery',()=>{
   const a=stepper(hz),north=pad.id.endsWith('northward'),target=prefix+'bank-'+(north?'north':'south');
   a.move([-950,pad.pos[2]]);a.move([pad.pos[0],pad.pos[2]]);
   assert.ok(dist(a.s.state.position,pad.pos)<7);assert.equal(nearbyLaunchPad(city.launchPads,a.s.state.position).id,pad.id);
   // Deliberately wait on the marked grade: no automatic launch.
   for(let i=0;i<Math.ceil(hz*.2);i++){a.step({});assert.equal(a.s.state.contact,'GROUND');assert.ok(!a.s.state.events.some(e=>e.type==='launch-pad'));}
   const e=a.step({interact:true});assert.equal(e.events.find(x=>x.type==='launch-pad').id,pad.id);
   let contact=null,surf=0,landed=null,peak=e.position[1],repeated=0;
   for(let i=0;i<hz*3;i++){
    const s=a.step({interact:i<Math.ceil(hz*.4)});peak=Math.max(peak,s.position[1]);
    contact??=s.trace.contacts[0]?.id??null;
    if(s.contact==='SURF')surf++;
    if(s.contact==='GROUND'&&landed===null)landed=[...s.position];
    repeated+=s.events.filter(x=>x.type==='launch-pad').length;
   }
   assert.ok(contact?.startsWith(target),contact);assert.ok(surf>=hz*.25);assert.ok(landed);assert.equal(repeated,0);
   assert.equal(a.s.state.contact,'GROUND');assert.ok(Math.abs(a.s.state.position[1]-16)<.02);
   const recoveryZ=a.s.state.position[2];a.move([-950,recoveryZ]);a.move([-950,850]);
   const replay=a.run.exportReplay(),v=prepareTekkshotPlayback(JSON.stringify(replay),city);while(!v.done)v.step();assert.equal(v.final,replay.final);
   assert.throws(()=>prepareTekkshotPlayback(JSON.stringify(replay),legacyCity),/identity mismatch/);
   console.log(JSON.stringify({hz,pad:pad.id,contact,surf,landed,peak,return:a.s.state.position,ticks:replay.ticks}));
  });
 }
}
