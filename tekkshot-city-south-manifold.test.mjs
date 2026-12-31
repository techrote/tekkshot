import test from 'node:test';
import assert from 'node:assert/strict';
import {city,cityWaypoints,cityChunks} from './tekkshot-city.mjs';
import {SOUTH_MANIFOLD_CHUNK,buildSouthManifold} from './tekkshot-city-south-manifold.mjs';
import {createSimulation,compileCollisionWorld} from './simulation.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
const prefix=SOUTH_MANIFOLD_CHUNK.id+'-';
const installed=city.objects.filter(o=>o.id.startsWith(prefix));
const bare={...city,objects:city.objects.filter(o=>!o.id.startsWith(prefix))};
const target=buildSouthManifold();
const ids=['west-approach','service-deck','east-approach','street-return'].map(s=>prefix+s);
test('authored local geometry round trip, translated envelope, exactly three real seams',()=>{
 assert.deepEqual(installed,target.objects);assert.equal(cityChunks.at(-1),SOUTH_MANIFOLD_CHUNK);
 assert.deepEqual(buildSouthManifold(JSON.parse(JSON.stringify(SOUTH_MANIFOLD_CHUNK))),target);
 const moved=buildSouthManifold({...SOUTH_MANIFOLD_CHUNK,origin:[-850,0,986]});
 for(let i=0;i<target.objects.length;i++){
  const a=target.objects[i],b=moved.objects[i];assert.equal(a.id,b.id);
  if(a.pos)assert.deepEqual(b.pos,a.pos.map((x,j)=>x+[10,0,20][j]));
  if(a.triangles)assert.deepEqual(b.triangles,a.triangles.map(t=>t.map(v=>v.map((x,j)=>x+[10,0,20][j]))));
 }
 assert.throws(()=>buildSouthManifold({...SOUTH_MANIFOLD_CHUNK,deckY:0}),/envelope/);
 assert.throws(()=>buildSouthManifold({...SOUTH_MANIFOLD_CHUNK,span:[620,10]}),/envelope/);
 const compiled=compileCollisionWorld(city),prior=compileCollisionWorld(bare);
 const physical=installed.filter(o=>!o.decorative);
 assert.equal(compiled.records.length-prior.records.length,physical.reduce((sum,o)=>sum+(o.triangles?.length??1),0));
 assert.equal(compiled.triangles-prior.triangles,12);
 assert.deepEqual(compiled.records.filter(r=>!r.object.id.startsWith(prefix)).map(r=>r.object),prior.records.map(r=>r.object));
 assert.equal(new Set(installed.map(o=>o.id)).size,installed.length);
 console.log(JSON.stringify({physical:physical.length,renderOnly:installed.length-physical.length,triangles:12}));
});
function drive(hz,points,scene){
 const sim=createSimulation(scene,{hz,trace:true,tekkshotProfile:TEKKSHOT_DEFAULT});
 const contacts=Object.fromEntries(ids.map(id=>[id,0]));
 const legs=[];let maxY=16,peak=0,budget=0;
 const step=input=>{
  sim.step(input);maxY=Math.max(maxY,sim.state.position[1]);peak=Math.max(peak,Math.hypot(sim.state.velocity[0],sim.state.velocity[2]));
  budget+=sim.state.metrics.budgetHits;
  for(const id of ids)if(sim.state.trace.contacts.some(c=>c.id===id&&c.normal[1]>.4))contacts[id]++;
 };
 for(const [x,z] of points.slice(1)){
  let ticks=0;
  for(;ticks<16*hz;ticks++){
   const [px,,pz]=sim.state.position,d=Math.hypot(x-px,z-pz);
   if(d<18)break;
   step({forward:d<65?.45:1,yaw:Math.atan2(px-x,pz-z)});
  }
  for(let j=0;j<Math.ceil(.55*hz);j++)step({});
  const [px,y,pz]=sim.state.position;
  legs.push({ticks,distance:Math.hypot(x-px,z-pz),position:[px,y,pz]});
 }
 return {legs,maxY,peak,budget,contacts,invalid:sim.state.invalid,falls:sim.state.falls,teleports:sim.state.teleports};
}
for(const hz of [66,100]){
 test(hz+' Hz west-to-east deck and central return create real connected alternatives',()=>{
  for(const route of ['southManifoldThrough','southManifoldReturn','southManifoldRecovery']){
   const r=drive(hz,cityWaypoints[route],city);
   console.log(JSON.stringify({hz,route,...r}));
   assert.equal(r.invalid,false);assert.equal(r.falls,0);assert.equal(r.teleports,0);assert.equal(r.budget,0);
   assert.ok(r.legs.every(l=>l.ticks<16*hz&&l.distance<55),JSON.stringify(r));
   assert.ok(r.contacts[ids[1]]>0&&r.maxY>41&&r.maxY<54);
   assert.ok(r.peak>200);
   if(route!=='southManifoldRecovery')assert.ok(r.contacts[ids[0]]>0);
   if(route!=='southManifoldReturn')assert.ok(r.contacts[ids[2]]>0);
   if(route!=='southManifoldThrough')assert.ok(r.contacts[ids[3]]>0);
  }
 });
 test(hz+' Hz parallel grade road is unchanged beside the new manifold',()=>{
  const route=[city.spawn.filter((_,i)=>i!==1),[-950,850],[-550,850],[-180,850]];
  const a=drive(hz,route,city),b=drive(hz,route,bare);
  assert.deepEqual(a,b);assert.ok(a.legs.every(l=>l.distance<55));assert.ok(a.maxY<17);
 });
}
