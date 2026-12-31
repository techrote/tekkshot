import test from 'node:test';
import assert from 'node:assert/strict';
import {createSimulation,PHYSICS_VERSION} from './simulation.mjs';
import {TEKKSHOT_MOVEMENT_VERSION,TEKKSHOT_DEFAULT,validateTekkshotProfile} from './tekkshot-movement.mjs';
import {yard} from './tekkshot-yard.mjs';

const mk=(hz,profile=TEKKSHOT_DEFAULT)=>createSimulation(yard,{hz,trace:true,tekkshotProfile:profile});
const clean=s=>{assert.equal(s.state.invalid,false);assert.equal(s.state.falls,0);assert.equal(s.state.metrics.budgetHits,0);};
function until(s,input,p,seconds=8){
 for(let i=0;i<s.settings.hz*seconds&&!p(s.state);i++)s.step(input);
 assert.ok(p(s.state),JSON.stringify(s.state));
}
const close=(a,b,e=1e-7)=>assert.ok(Math.abs(a-b)<e,`${a} != ${b}`);

for(const hz of [66,100]){
 test(hz+' Hz real crawl canopy stops standing and threshold stops walking crouched',()=>{
  const a=mk(hz);for(let i=0;i<hz;i++)a.step({strafe:-1});
  assert.ok(a.state.position[0]>-130&&a.state.position[0]<-128);
  assert.equal(a.state.tekkshotCrouched,false);
  for(let i=0;i<hz;i++)a.step({strafe:-1,crouch:true});
  assert.ok(a.state.position[0]>-212&&a.state.position[0]<-210);
  assert.equal(a.state.tekkshotHalfHeight,8);
  const before=[...a.state.position];a.step({strafe:-1});
  assert.equal(a.state.tekkshotStandBlocked,true);
  assert.equal(a.state.tekkshotCrouched,true);
  assert.ok(Math.abs(a.state.position[1]-before[1])<.01);
  clean(a);
 });
 test(hz+' Hz real crouch-hop clears low threshold, release waits for overhead clearance',()=>{
  const a=mk(hz);for(let i=0;i<hz;i++)a.step({strafe:-1});
  until(a,{strafe:-1,crouch:true},s=>s.position[0]<-198,2);
  assert.ok(a.state.position[0]>-211);
  a.step({strafe:-1,crouch:true,jump:true});
  assert.equal(a.state.events.find(x=>x.type==='jump')?.technique,'crouch-hop');
  // Let the actual ceiling stop the leap upward and the real floor support it.
  let hitCeiling=a.state.trace.contacts.some(c=>c.id==='crawl-canopy'&&c.normal[1]<0);
  for(let i=0;i<hz*.3;i++){a.step({strafe:-1,crouch:true});hitCeiling||=a.state.trace.contacts.some(c=>c.id==='crawl-canopy'&&c.normal[1]<0);}
  assert.ok(hitCeiling);assert.ok(a.state.position[0]<-250&&a.state.position[0]>-340);
  a.step({strafe:-1});assert.equal(a.state.tekkshotStandBlocked,true);
  until(a,{strafe:-1},s=>!s.tekkshotCrouched,3);
  assert.ok(a.state.position[0]<-340);assert.equal(a.state.tekkshotHalfHeight,16);
  assert.equal(a.state.tekkshotStandBlocked,false);clean(a);
 });
 test(hz+' Hz stance changes only vertical extent, preserve foot/velocity, reset and legacy baseline',()=>{
  const floor={kind:'floor',pos:[0,-10,0],size:[1000,20,1000]};
  const scene={objects:[floor],spawn:[0,16.01,0],launch:0};
  const a=createSimulation(scene,{hz,tekkshotProfile:TEKKSHOT_DEFAULT});
  for(let i=0;i<hz;i++)a.step({});
  const foot=a.state.position[1]-16,v=[...a.state.velocity];
  a.step({crouch:true});close(a.state.position[1]-8,foot,.003);close(a.state.velocity[1],v[1]);
  a.step({});close(a.state.position[1]-16,foot,.003);close(a.state.velocity[1],v[1]);
  a.step({crouch:true});a.reset();assert.equal(a.state.tekkshotHalfHeight,16);
  assert.equal(a.state.tekkshotCrouched,false);
  const stock=createSimulation(scene,{hz});
  for(let i=0;i<hz;i++)stock.step({crouch:true});
  assert.equal(stock.settings.physicsVersion,PHYSICS_VERSION);assert.equal(stock.state.tekkshotHalfHeight,undefined);
  assert.ok(stock.state.position[1]>15.9);
  assert.equal(a.settings.physicsVersion,TEKKSHOT_MOVEMENT_VERSION);
  assert.notEqual(a.settings.physicsVersion,'tekkshot-movement-4');
  assert.throws(()=>validateTekkshotProfile({...TEKKSHOT_DEFAULT,crouchHalfHeight:7}));
  assert.throws(()=>validateTekkshotProfile({...TEKKSHOT_DEFAULT,crouchHalfHeight:17}));
  // Crouch disabled with a full-height profile cannot magically solve the bay.
  const tall=mk(hz,{...TEKKSHOT_DEFAULT,crouchHalfHeight:16});
  for(let i=0;i<hz;i++)tall.step({strafe:-1,crouch:true});
  assert.ok(tall.state.position[0]>-130);assert.equal(tall.state.tekkshotCrouched,false);
 });
 test(hz+' Hz real finite ledge departure, coyote timing, disabled and focus-cleared negatives',()=>{
  function depart(profile){
   const s=mk(hz,{...TEKKSHOT_DEFAULT,autoBhop:false,...profile});
   until(s,{strafe:1},x=>x.position[0]>965);
   until(s,{},x=>Math.abs(x.velocity[0])<.1,3);
   until(s,{forward:1},x=>x.position[2]<-345,6);
   assert.ok(s.state.position[1]>155&&s.state.contact==='GROUND');
   until(s,{forward:1},x=>x.contact==='AIR',2);
   assert.ok(s.state.position[2]<-435&&s.state.velocity[1]<0);
   return s;
  }
  for(const [delay,mode,accepted] of [[.06,'normal',true],[.15,'expired',false],[0,'disabled',false],[0,'cleared',false]]){
   const s=depart(mode==='disabled'?{coyoteSeconds:0}:{});
   for(let i=0;i<Math.round(delay*hz);i++)s.step({forward:1});
   if(mode==='cleared')s.clearTekkshotInput();
   s.step({forward:1,jump:true});
   const e=s.state.events.find(x=>x.type==='jump');
   assert.equal(Boolean(e),accepted,mode);
   if(accepted){assert.equal(e.technique,'coyote');assert.ok(s.state.velocity[1]>250);s.step({});s.step({jump:true});assert.ok(!s.state.events.some(x=>x.type==='jump'));}
   else assert.ok(s.state.velocity[1]<0);
   clean(s);
  }
 });
 test(hz+' Hz deterministic stance and action input sequence at fixed tick',()=>{
  const a=mk(hz),b=mk(hz),inputs=Array.from({length:hz*3},(_,i)=>({strafe:-1,crouch:i>hz&&i<hz*2,jump:i===Math.round(hz*1.4)}));
  for(const input of inputs){a.step(input);b.step(input);}
  assert.deepEqual(a.state,b.state);a.reset();for(const input of inputs)a.step(input);assert.deepEqual(a.state,b.state);
 });
}
