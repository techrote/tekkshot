import assert from 'node:assert/strict';
import test from 'node:test';
import {createSimulation} from './simulation.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
import {createFlightFeedback} from './tekkshot-flight-hud.mjs';

const scene={objects:[{kind:'floor',pos:[0,-10,0],size:[10000,20,10000]}],spawn:[0,16.01,0],yaw:0,launch:0};
for(const hz of [66,100]){
 test(hz+' Hz feedback tracks real accepted boost and fixed-tick rearm, never wall-clock',()=>{
  const profile={...TEKKSHOT_DEFAULT,rocketCooldown:.37},sim=createSimulation(scene,{hz,tekkshotProfile:profile}),hud=createFlightFeedback(profile,hz);
  const advance=(inp={})=>{sim.step(inp);hud.observe(sim.state,inp);return hud.feedback(sim.state);};
  for(let i=0;i<10;i++)advance();
  assert.match(hud.feedback(sim.state).rocket,/jump first/);
  advance({rocket:true});assert.equal(sim.state.events.some(e=>e.type==='rocket'),false);
  advance({jump:true});let f=advance({rocket:true,pitch:1});
  assert.ok(sim.state.events.some(e=>e.type==='rocket'));assert.ok(f.remaining>0);const first=sim.state.tick;
  assert.deepEqual(hud.feedback(sim.state),f);hud.release();assert.equal(hud.feedback(sim.state).remaining,f.remaining);
  // Clearing input does not change the physical recharge timer.
  sim.clearTekkshotInput();advance();advance({rocket:true,pitch:1});
  assert.equal(sim.state.events.some(e=>e.type==='rocket'),false);
  while(hud.feedback(sim.state).remaining>0)f=advance({rocket:true,pitch:1});
  assert.equal(f.rocket,'release E');assert.equal(sim.state.tick,first+Math.ceil(.37*hz)-1);
  // Keeping it held does not fire even after recharge. A release then fresh
  // press is required, independently of UI status.
  advance({rocket:true,pitch:1});assert.equal(sim.state.events.some(e=>e.type==='rocket'),false);
  advance();assert.match(hud.feedback(sim.state).rocket,/tap E/);
  f=advance({rocket:true,pitch:1});assert.equal(sim.state.events.some(e=>e.type==='rocket'),true);assert.ok(f.remaining>0);
  let seen=false;
  for(let i=0;i<hz*3;i++){f=advance({glide:true});if(sim.state.tekkshotAction==='glide'&&sim.state.contact!=='GROUND'){assert.equal(f.glide,'gliding');seen=true;break;}}
  assert.ok(seen);f=advance();assert.notEqual(f.glide,'gliding');
  // The HUD never changes the actual simulation state.
  assert.equal(sim.state.invalid,false);
 });
 test(hz+' Hz disabled thrust and actual interrupted-run state release',()=>{
  const profile={...TEKKSHOT_DEFAULT,rocketImpulse:0};
  const sim=createSimulation(scene,{hz,tekkshotProfile:profile}),hud=createFlightFeedback(profile,hz);
  sim.step();hud.observe(sim.state,{});sim.step({jump:true});hud.observe(sim.state,{jump:true});sim.step({rocket:true,glide:true});hud.observe(sim.state,{rocket:true,glide:true});
  assert.equal(sim.state.events.some(e=>e.type==='rocket'),false);assert.equal(hud.feedback(sim.state).rocket,'disabled');
  assert.equal(hud.feedback(sim.state).glide,'armed • descending only');hud.release();assert.equal(hud.feedback(sim.state).glide,'descending only');
 });
}

test('real airborne fall resets recharge rather than carrying it through respawn',()=>{
 const hz=100,profile={...TEKKSHOT_DEFAULT,rocketCooldown:2};
 const sim=createSimulation({...scene,spawn:[0,100,0]},{hz,killY:80,tekkshotProfile:profile}),hud=createFlightFeedback(profile,hz);
 const step=(inp={})=>{sim.step(inp);hud.observe(sim.state,inp);return hud.feedback(sim.state);};
 step();let f=step({rocket:true,pitch:-1});assert.equal(sim.state.events.some(e=>e.type==='rocket'),true);assert.ok(f.remaining>0);
 while(!sim.state.falls&&sim.state.tick<100)f=step();
 assert.ok(sim.state.falls);assert.equal(f.remaining,0);
});
