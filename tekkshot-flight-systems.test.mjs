import test from 'node:test';
import assert from 'node:assert/strict';
import {createSimulation} from './simulation.mjs';
import {TEKKSHOT_DEFAULT,validateTekkshotProfile} from './tekkshot-movement.mjs';
import {TEKKSHOT_FLIGHT_DEFAULT as flight,createFlightJets,validateLaunchPads,nearbyLaunchPad} from './tekkshot-flight-systems.mjs';
import {createTekkshotRun,prepareTekkshotPlayback} from './tekkshot-replay.mjs';
const profile={...TEKKSHOT_DEFAULT,unifiedStance:true,flightSuite:flight};
const pad={id:'test-launch',pos:[0,16,0],radius:48,direction:[0,.6,-.8],speed:600};
const scene={objects:[{id:'floor',kind:'floor',pos:[0,-10,0],size:[10000,20,10000]}],spawn:[0,16.01,0],launch:0,launchPads:[pad]};
const speed=s=>Math.hypot(s.velocity[0],s.velocity[2]);const near=(a,b,tol=.1)=>assert.ok(Math.abs(a-b)<=tol,`${a} != ${b}`);
const setup=hz=>{const s=createSimulation(scene,{hz,launch:0,tekkshotProfile:profile});for(let i=0;i<hz;i++)s.step({});return s;};
const advance=(s,n,input)=>{for(let i=0;i<n;i++)s.step(input);};
for(const hz of [66,100]){
 test(hz+' Hz ramp integral and independent finite fuel, real landing recharge only',()=>{
  const j=createFlightJets(flight,1/hz);let x=0,y=0;
  for(let i=0;i<4*hz;i++){const q=j.step({forward:true,vertical:true,gravity:800});x+=q.forwardImpulse;y+=q.verticalImpulse;}
  near(x,800*(3-.55/2),1e-6);near(y,1600*(3-.18/2),1e-6);
  near(j.status().forwardLeft,0);near(j.status().verticalLeft,0);
  j.contact(false);j.contact(true);near(j.status().forwardLeft,0);
  for(let i=0;i<hz/2;i++)j.contact(false);j.contact(true);near(j.status().forwardLeft,3);near(j.status().verticalLeft,3);
  j.step({forward:true,vertical:false,gravity:800});assert.ok(j.status().forwardLeft<3);near(j.status().verticalLeft,3);
  j.clear();near(j.status().forwardRamp,0);assert.ok(j.status().forwardLeft<3);
 });
 test(hz+' Hz actual legs-up drop, zero-friction powered slide, and steering',()=>{
  const s=setup(hz),initial=s.state.position[1];s.step({crouch:true});assert.equal(s.state.tekkshotHalfHeight,8);
  assert.ok(s.state.position[1]>initial-1&&s.state.position[1]<initial);
  advance(s,hz,{crouch:true});near(s.state.position[1],8,.05);assert.equal(s.state.contact,'GROUND');
  s.step({});advance(s,hz/2,{forward:1});near(speed(s.state),250);s.step({crouch:true,forward:1});advance(s,hz/2,{crouch:true});const v=speed(s.state);
  assert.ok(v>270);advance(s,hz/2,{crouch:true});near(speed(s.state),v,1e-6);
  const oldX=s.state.velocity[0];advance(s,hz*.2,{crouch:true,strafe:1});assert.ok(s.state.velocity[0]>oldX+5);
  s.step({});advance(s,hz*.2,{});assert.ok(speed(s.state)<v);
 });
 test(hz+' Hz W keeps earned overspeed but release/reverse lose it; normal W does not create overspeed',()=>{
  const s=setup(hz);advance(s,hz,{forward:1});near(speed(s.state),250);
  s.setState({velocity:[0,0,-900]});advance(s,hz/2,{forward:1});near(s.state.velocity[2],-900,1e-6);
  advance(s,hz/4,{});assert.ok(speed(s.state)<500);
  s.setState({velocity:[0,0,-900]});advance(s,hz/4,{forward:-1});assert.ok(s.state.velocity[2]>-500);
 });
 test(hz+' Hz bullet jump, actual jets, unlimited parachute and launch pads',()=>{
  const s=setup(hz);s.step({crouch:true,jump:true,pitch:.55});const jump=s.state.events.find(e=>e.technique==='bullet-jump');near(jump.launchSpeed,1400);
  s.step({});s.step({crouch:true,jump:true,pitch:.55});assert.ok(!s.state.events.some(e=>e.type==='jump'));
  const j=setup(hz);j.setState({position:[0,2000,0],contact:'AIR',velocity:[0,0,0]});
  advance(j,hz,{forwardJet:true,jump:true});near(j.state.velocity[2],-580,.1);near(j.state.velocity[1],656,1);
  near(j.state.tekkshotFlight.forwardLeft,2);near(j.state.tekkshotFlight.verticalLeft,2);
  const oldFuel=j.state.tekkshotFlight.forwardLeft;advance(j,hz/2,{});near(j.state.tekkshotFlight.forwardLeft,oldFuel);near(j.state.tekkshotFlight.forwardRamp,0);
  const g=setup(hz);g.setState({position:[0,2000,0],contact:'AIR',velocity:[0,-700,-90]});
  advance(g,4*hz,{glide:true});near(g.state.velocity[1],-22,.001);near(g.state.velocity[2],-90,.001);assert.equal(g.state.tekkshotAction,'glide');advance(g,hz/10,{});assert.ok(g.state.velocity[1]<-90);
  const p=setup(hz);p.step({interact:true});assert.equal(p.state.events.find(e=>e.type==='launch-pad')?.id,pad.id);assert.ok(p.state.position[1]>16&&p.state.position[1]<30);near(p.state.velocity[2],-480);
  p.step({interact:true});assert.ok(!p.state.events.some(e=>e.type==='launch-pad'));
  const remote=setup(hz);remote.setState({position:[200,16,0]});remote.step({interact:true});assert.ok(!remote.state.events.some(e=>e.type==='launch-pad'));
 });
 test(hz+' Hz deterministic extended replay, explicit new identity and exact historical decode',()=>{
  const run=createTekkshotRun(scene,{hz,launch:0,tekkshotProfile:profile});
  for(let i=0;i<4*hz;i++)run.step({interact:i===hz,forward:i<hz,forwardJet:i>2*hz,jump:i>hz&&i<2*hz,glide:i>3*hz});
  const data=run.exportReplay(),w=prepareTekkshotPlayback(JSON.stringify(data),scene);while(!w.done)w.step();assert.equal(w.final,data.final);
  assert.deepEqual(w.identity.profile.flightSuite,flight);assert.ok(data.frames.some(f=>f[5]&64));assert.ok(data.frames.some(f=>f[5]&128));
  const legacy=createTekkshotRun(scene,{hz,launch:0,tekkshotProfile:TEKKSHOT_DEFAULT});for(let i=0;i<hz;i++)legacy.step({forward:1});const old=legacy.exportReplay(),lw=prepareTekkshotPlayback(JSON.stringify(old),scene);while(!lw.done)lw.step();assert.equal(lw.final,old.final);assert.notEqual(old.identity.key,data.identity.key);
 });
}
test('strict profile/pad bounds and deterministic proximity tie break',()=>{
 assert.throws(()=>validateTekkshotProfile({...profile,flightSuite:{...flight,forwardSeconds:Infinity}}));
 assert.throws(()=>validateLaunchPads([pad,pad]));assert.throws(()=>validateLaunchPads([{...pad,direction:[0,0,0]}]));
 const pads=validateLaunchPads([{...pad,id:'z'},{...pad,id:'a'}]);assert.equal(nearbyLaunchPad(pads,[0,16,0]).id,'a');assert.equal(nearbyLaunchPad(pads,[1000,16,0]),null);
});
