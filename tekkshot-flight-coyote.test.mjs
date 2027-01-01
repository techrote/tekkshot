import assert from 'node:assert/strict';
import test from 'node:test';
import {createSimulation} from './simulation.mjs';
import {TEKKSHOT_DEFAULT,validateTekkshotProfile} from './tekkshot-movement.mjs';
import {TEKKSHOT_FLIGHT_DEFAULT as flight} from './tekkshot-flight-systems.mjs';
import {createTekkshotRun,prepareTekkshotPlayback} from './tekkshot-replay.mjs';
import {settingsForProfile,parseTekkshotSettings} from './tekkshot-profiles.mjs';

const profile={...TEKKSHOT_DEFAULT,unifiedStance:true,flightSuite:flight,flightCoyote:true};
const noGrace={...profile,flightCoyote:false};
const floor={id:'floor',kind:'floor',pos:[0,-70,0],size:[3000,20,3000]};
const bench={id:'bench',kind:'platform',pos:[0,0,0],size:[256,40,160]};
const scene={objects:[floor,bench],spawn:[0,36.01,0],launch:0};
const jump=s=>s.events.find(e=>e.type==='jump');
const opts=(hz,p=profile)=>({hz,launch:0,tekkshotProfile:p});
function walkOff(run,hz) {
 const s=run.sim?.state??run.state;
 for(let i=0;i<hz/2;i++)run.step({});
 assert.equal(s.contact,'GROUND');
 for(let i=0;i<hz*2;i++) {
  run.step({forward:1});
  if(s.contact==='AIR'){assert.ok(s.position[2]<-80);assert.ok(s.velocity[1]<=0);return s;}
 }
 assert.fail('Did not walk off the finite support');
}
for(const hz of [66,100]){
 test(hz+' Hz physically stepped edge: fresh Space earns one ordinary jump; held becomes jet',()=>{
  const s=createSimulation(scene,opts(hz));
  const edge=walkOff(s,hz),z=edge.position[2],before=edge.velocity[2];
  assert.equal(edge.tekkshotFlight.verticalLeft,3);
  s.step({forward:1,jump:true});
  assert.equal(jump(s.state)?.technique,'coyote');
  assert.equal(jump(s.state).bonus,0);
  assert.equal(s.state.velocity[2],before);
  assert.ok(s.state.velocity[1]>200);assert.ok(s.state.position[2]<z);
  assert.equal(s.state.tekkshotFlight.verticalLeft,3);
  const impulse=s.state.velocity[1];
  s.step({forward:1,jump:true});assert.equal(jump(s.state),undefined);
  assert.ok(s.state.tekkshotFlight.verticalLeft<3);
  // Release/repress is just another jet edge, not a second air jump.
  s.step({});s.step({jump:true});assert.equal(jump(s.state),undefined);
  assert.equal(s.state.invalid,false);
  console.log('edge grace',hz,'ordinary vertical',impulse.toFixed(3),'carry',before,'fuel next',s.state.tekkshotFlight.verticalLeft.toFixed(3));
 });
 test(hz+' Hz opt-out, expired window, zero window, focus clear and crouch drop: no extra jump',()=>{
  for(const mode of ['off','expired','zero','clear']){
   const p=mode==='off'?noGrace:mode==='zero'?{...profile,coyoteSeconds:0}:profile;
   const s=createSimulation(scene,opts(hz,p));
   walkOff(s,hz);
   if(mode==='expired')for(let i=0;i<Math.ceil(.12*hz);i++)s.step({forward:1});
   if(mode==='clear')s.clearTekkshotInput();
   s.step({forward:1,jump:true});
   assert.equal(jump(s.state),undefined,mode);
   assert.ok(s.state.tekkshotFlight.verticalLeft<3,mode);
  }
  const sc=createSimulation(scene,opts(hz));
  for(let i=0;i<hz/2;i++)sc.step({});
  sc.step({crouch:true});
  assert.equal(sc.state.contact,'AIR');
  sc.step({jump:true});
  assert.equal(jump(sc.state),undefined);
  assert.ok(sc.state.tekkshotFlight.verticalLeft<3);
 });
 test(hz+' Hz bullet priority and normal jump/launch-pad cannot arm air grace',()=>{
  const s=createSimulation(scene,opts(hz));
  walkOff(s,hz);s.step({forward:1,crouch:true,jump:true,pitch:.55});
  assert.equal(jump(s.state)?.technique,'bullet-jump');
  assert.ok(jump(s.state).launchSpeed>=1400);
  const j=createSimulation(scene,opts(hz));
  for(let i=0;i<hz/2;i++)j.step({});
  j.step({jump:true});assert.equal(jump(j.state)?.technique,null);
  j.step({});j.step({jump:true});assert.equal(jump(j.state),undefined);
  assert.ok(j.state.tekkshotFlight.verticalLeft<3);
  // A nearby authored downward pad on the real support edge cancels remaining
  // grace, including when its first movement leaves the supporting platform.
  const pad={id:'depart',pos:[0,36,-104],radius:40,direction:[0,-.6,-.8],speed:180};
  const launch=createSimulation({...scene,launchPads:[pad]},opts(hz));
  walkOff(launch,hz);launch.step({interact:true});
  assert.equal(launch.state.events.find(e=>e.type==='launch-pad')?.id,'depart');
  assert.equal(launch.state.contact,'AIR');assert.ok(launch.state.velocity[1]<0);
  launch.step({jump:true});assert.equal(jump(launch.state),undefined);
  assert.ok(launch.state.tekkshotFlight.verticalLeft<3);
 });
 test(hz+' Hz new profile and recorded ledge route reproduce exactly; absent/false identity remains identical',()=>{
  const run=createTekkshotRun(scene,opts(hz));
  walkOff(run,hz);run.step({forward:1,jump:true});
  assert.equal(jump(run.sim.state)?.technique,'coyote');
  for(let i=0;i<hz/2;i++)run.step({glide:true});
  const data=run.exportReplay();assert.equal(data.identity.profile.flightCoyote,true);
  const p=prepareTekkshotPlayback(JSON.stringify(data),scene);
  while(!p.done)p.step();assert.equal(p.final,data.final);
  assert.deepEqual(p.sim.state,run.sim.state);
  const absent={...profile};delete absent.flightCoyote;
  const old=createTekkshotRun(scene,opts(hz,absent)),off=createTekkshotRun(scene,opts(hz,noGrace));
  for(const r of [old,off]){walkOff(r,hz);r.step({jump:true});}
  assert.deepEqual(old.exportReplay(),off.exportReplay());
  assert.notEqual(data.identity.key,old.identity.key);
  console.log('edge grace replay',hz,data.final,'baseline',old.exportReplay().final);
 });
}
test('flight grace is typed, explicit, preserved by settings and requires modern flight',()=>{
 assert.throws(()=>validateTekkshotProfile({...profile,flightCoyote:'yes'}));
 assert.throws(()=>validateTekkshotProfile({...TEKKSHOT_DEFAULT,flightCoyote:true}));
 assert.throws(()=>validateTekkshotProfile({...profile,flightSuite:false}));
 assert.equal(Object.hasOwn(validateTekkshotProfile(noGrace),'flightCoyote'),false);
 const value=settingsForProfile(100,profile,'custom');
 assert.deepEqual(parseTekkshotSettings(JSON.stringify(value)),value);
});
