import test from 'node:test';
import assert from 'node:assert/strict';
import {createSimulation} from './simulation.mjs';
import {TEKKSHOT_DEFAULT,validateTekkshotProfile} from './tekkshot-movement.mjs';
import {createTekkshotRun,prepareTekkshotPlayback} from './tekkshot-replay.mjs';
const arena={objects:[{id:'floor',kind:'floor',pos:[0,-10,0],size:[10000,20,10000]}],spawn:[0,16.01,0],launch:0};
const profile={...TEKKSHOT_DEFAULT,unifiedStance:true};
const speed=s=>Math.hypot(s.velocity[0],s.velocity[2]);
const jumped=s=>s.events.find(e=>e.type==='jump');
const make=hz=>{const s=createSimulation(arena,{hz,launch:0,tekkshotProfile:profile});for(let i=0;i<hz;i++)s.step({});return s;};
for(const hz of [66,100]){
 test(hz+' Hz stationary crouch does not auto-start slide when movement begins; fresh moving press does',()=>{
  const s=make(hz);
  s.step({crouch:true});
  assert.equal(s.state.tekkshotHalfHeight,8);assert.equal(s.state.tekkshotAction,null);
  for(let i=0;i<hz/2;i++){s.step({forward:1,crouch:true});assert.doesNotMatch(s.state.tekkshotAction??'',/^slide/);}
  assert.ok(speed(s.state)>100&&speed(s.state)<=137.51);
  s.step({forward:1});assert.equal(s.state.tekkshotHalfHeight,16);
  const v=speed(s.state);
  s.step({forward:1,ctrl:true});assert.equal(s.state.tekkshotAction,'slide-start');assert.equal(s.state.tekkshotCrouched,true);assert.ok(speed(s.state)>v+15);
  s.step({forward:1,crouch:true});assert.equal(s.state.tekkshotAction,'slide');
  s.step({forward:1});assert.equal(s.state.tekkshotAction,null);assert.equal(s.state.tekkshotCrouched,false);
 });
 test(hz+' Hz midair moving press slides, held crouch and fresh jump triggers aim bullet once then rearm',()=>{
  const s=make(hz);for(let i=0;i<hz/2;i++)s.step({forward:1});
  s.step({forward:1,jump:true});assert.ok(jumped(s.state));assert.equal(s.state.contact,'AIR');
  for(let i=0;i<3;i++)s.step({forward:1});const v=speed(s.state);
  s.step({forward:1,crouch:true});assert.equal(s.state.tekkshotAction,'slide-start');assert.ok(speed(s.state)>v+15);assert.equal(s.state.tekkshotHalfHeight,8);
  s.step({forward:1,crouch:true,pitch:.65,jump:true});assert.equal(jumped(s.state)?.technique,'bullet-jump');assert.ok(s.state.velocity[1]>150);
  s.step({crouch:true});s.step({crouch:true,jump:true});assert.ok(!jumped(s.state));
  for(let i=0;i<hz*4&&s.state.contact!=='GROUND';i++)s.step({});
  assert.equal(s.state.contact,'GROUND');s.step({});s.step({crouch:true,jump:true,pitch:.6});assert.equal(jumped(s.state)?.technique,'bullet-jump');
 });
 test(hz+' Hz release crouch before jump yields conventional jump, stationary crouch+jump is aimed bullet',()=>{
  const s=make(hz);for(let i=0;i<hz/2;i++)s.step({forward:1});s.step({forward:1,crouch:true});s.step({forward:1,jump:true});assert.ok(jumped(s.state));assert.notEqual(jumped(s.state).technique,'bullet-jump');
  const b=make(hz);b.step({crouch:true});b.step({crouch:true,jump:true,pitch:.7});assert.equal(jumped(b.state)?.technique,'bullet-jump');assert.ok(b.state.velocity[1]>150);
 });
 test(hz+' Hz replay profile distinguishes new behavior and round-trips exact new input',()=>{
  const run=createTekkshotRun(arena,{hz,launch:0,tekkshotProfile:profile});
  for(let i=0;i<hz*2;i++)run.step({forward:i>hz*.25?1:0,crouch:i>hz*.7&&i<hz*1.2,jump:i===Math.floor(hz*.9),pitch:.55});
  const data=run.exportReplay(),w=prepareTekkshotPlayback(JSON.stringify(data),arena);while(!w.done)w.step();assert.equal(w.final,data.final);assert.equal(w.identity.profile.unifiedStance,true);
  assert.deepEqual(validateTekkshotProfile({...TEKKSHOT_DEFAULT,unifiedStance:false}),TEKKSHOT_DEFAULT);
 });
}

