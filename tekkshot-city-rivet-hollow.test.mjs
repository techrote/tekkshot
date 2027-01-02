import test from 'node:test';
import assert from 'node:assert/strict';
import {city,cityChunks,cityWaypoints} from './tekkshot-city.mjs';
import {RIVET_HOLLOW_CHUNK,buildRivetHollow} from './tekkshot-city-rivet-hollow.mjs';
import {createSimulation,compileCollisionWorld} from './simulation.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
const prefix=RIVET_HOLLOW_CHUNK.id+'-';
const installed=city.objects.filter(o=>o.id.startsWith(prefix));
const bare={...city,objects:city.objects.filter(o=>!o.id.startsWith(prefix))};
const target=buildRivetHollow();
test('two physically low cover plates, open repair pocket, exact portable descriptors',()=>{
 assert.deepEqual(installed,target.objects);assert.equal(cityChunks[18],RIVET_HOLLOW_CHUNK);
 assert.deepEqual(buildRivetHollow(JSON.parse(JSON.stringify(RIVET_HOLLOW_CHUNK))),target);
 const moved=buildRivetHollow({...RIVET_HOLLOW_CHUNK,origin:[380,10,966]});
 for(const [i,o] of target.objects.entries()){
  assert.deepEqual(moved.objects[i].pos,o.pos.map((v,j)=>v+[20,10,10][j]));
  assert.equal(moved.objects[i].id,o.id);
 }
 const physical=installed.filter(o=>!o.decorative);
 assert.equal(physical.length,9);
 const lids=physical.filter(o=>o.id.includes('soffit'));
 assert.equal(lids.length,2);
 assert.ok(lids.every(o=>o.pos[1]-o.size[1]/2===24&&o.pos[1]+o.size[1]/2===38));
 assert.ok(lids[0].pos[0]+lids[0].size[0]/2<target.landmarks.pocket[0]-16);
 assert.ok(lids[1].pos[0]-lids[1].size[0]/2>target.landmarks.pocket[0]+16);
 assert.equal(compileCollisionWorld(city).records.length-compileCollisionWorld(bare).records.length,9);
 assert.deepEqual(compileCollisionWorld(city).records.filter(r=>!r.object.id.startsWith(prefix)).map(r=>r.object),compileCollisionWorld(bare).records.map(r=>r.object));
 assert.throws(()=>buildRivetHollow({...RIVET_HOLLOW_CHUNK,soffitY:32}),/envelope/);
 assert.throws(()=>buildRivetHollow({...RIVET_HOLLOW_CHUNK,span:[660,10]}),/envelope/);
 assert.equal(new Set(installed.map(o=>o.id)).size,installed.length);
 console.log(JSON.stringify({physical:physical.length,renderOnly:installed.length-physical.length,lids:lids.length}));
});
function make(hz,scene=city){
 const s=createSimulation(scene,{hz,trace:true,tekkshotProfile:TEKKSHOT_DEFAULT});
 const stats={peak:0,budget:0,blocked:0,slides:0,soffitHit:0};
 function step(input={}){
  s.step(input);stats.peak=Math.max(stats.peak,Math.hypot(s.state.velocity[0],s.state.velocity[2]));
  stats.budget+=s.state.metrics.budgetHits;
  if(s.state.tekkshotStandBlocked)stats.blocked++;
  if(s.state.tekkshotAction?.startsWith('slide'))stats.slides++;
  if(s.state.trace.contacts.some(c=>c.id.startsWith(prefix+'soffit')))stats.soffitHit++;
 }
 function move([x,z],input={},seconds=12,stop=true){
  let i=0;for(;i<hz*seconds;i++){
   const [px,,pz]=s.state.position,d=Math.hypot(x-px,z-pz);if(d<8)break;
   step({forward:d<40?.45:1,yaw:Math.atan2(px-x,pz-z),...input});
  }
  if(stop)for(let j=0;j<Math.ceil(.65*hz);j++)step(input);
  const p=[...s.state.position];return {ticks:i,distance:Math.hypot(x-p[0],z-p[2]),p};
 }
 return {s,step,move,stats};
}
const clean=({s,stats})=>{assert.equal(s.state.falls,0);assert.equal(s.state.invalid,false);
 assert.equal(s.state.teleports,0);assert.equal(stats.budget,0);};
for(const hz of [66,100]){
 test(hz+' Hz actual grade street entrance, standing refusal, crouch passage and central escape',()=>{
  const a=make(hz),l=target.landmarks;
  for(const p of [[360,850],l.west])assert.ok(a.move(p).distance<9);
  const denied=a.move(l.westInside,{},1.4);
  assert.ok(denied.distance>100&&denied.p[0]<394&&a.stats.soffitHit>0);
  const inside=a.move(l.westInside,{crouch:true});assert.ok(inside.distance<9);
  assert.equal(a.s.state.tekkshotHalfHeight,8);
  a.step({});assert.equal(a.s.state.tekkshotStandBlocked,true);
  assert.equal(a.s.state.tekkshotHalfHeight,8);
  const pocket=a.move(l.pocket,{crouch:true});assert.ok(pocket.distance<9);
  a.step({});assert.equal(a.s.state.tekkshotHalfHeight,16);
  const middleExit=a.move(l.street);assert.ok(middleExit.distance<9);
  clean(a); console.log(JSON.stringify({hz,denied,inside,pocket,middleExit,...a.stats}));
 });
 test(hz+' Hz both covers are a genuine continuous slide affordance, route returns to grade',()=>{
  const a=make(hz),l=target.landmarks;
  for(const p of [[360,850],l.west])assert.ok(a.move(p).distance<9);
  // A short ordinary directional run before the cover, then crouch-slide.
  for(let i=0;i<Math.ceil(.08*hz);i++)a.step({forward:1,yaw:-Math.PI/2});
  let crossed=false;
  for(let i=0;i<4*hz;i++){
   a.step({forward:1,yaw:-Math.PI/2,crouch:true,ctrl:true});
   if(a.s.state.position[0]>1018){crossed=true;break;}
  }
  assert.ok(crossed);
  assert.equal(a.s.state.tekkshotHalfHeight,8);
  assert.ok(a.stats.slides>hz);
  for(let j=0;j<Math.ceil(.65*hz);j++)a.step({});
  assert.equal(a.s.state.tekkshotHalfHeight,16);
  const exit=a.move([1100,850]);assert.ok(exit.distance<9);
  clean(a);console.log(JSON.stringify({hz,exit,...a.stats}));
 });
 test(hz+' Hz ordinary parallel ring street, no additional collision or motion changes',()=>{
  const a=make(hz),b=make(hz,bare);
  for(const p of [[360,850],[670,850],[1100,850]]){
   assert.deepEqual(a.move(p),b.move(p));
  }
  clean(a);clean(b);assert.deepEqual(a.stats,b.stats);
 });
}
