import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createPaceDrill,paceDrillText} from './tekkshot-pacing.mjs';
import {createSimulation} from './simulation.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
import {TEKKSHOT_FLIGHT_DEFAULT} from './tekkshot-flight-systems.mjs';
import {yard} from './tekkshot-yard.mjs';
for(const hz of [66,100])test('real grounded pace drill at '+hz+'Hz',()=>{
 const sim=createSimulation(yard,{hz,launch:0,tekkshotProfile:{...TEKKSHOT_DEFAULT,unifiedStance:true,flightSuite:TEKKSHOT_FLIGHT_DEFAULT}}), drill=createPaceDrill(hz);
 const input={forward:0,strafe:0,yaw:0,pitch:0};
 let counts=[0,0,0,0,0], speed=0;
 for(let k=0;k<8*hz&&drill.result.status!=='complete';k++){
   input.forward=drill.result.stage===1||drill.result.stage===2?0:1;
   sim.step(input);drill.observe(sim.state,input);
   counts[drill.result.stage]++;speed=Math.hypot(sim.state.velocity[0],sim.state.velocity[2]);
 }
 assert.equal(drill.result.status,'complete',JSON.stringify(drill.result));assert.equal(sim.state.falls,0);assert.equal(sim.state.teleports,0);assert.ok(speed>=220);assert.ok(drill.result.coast>20);assert.match(paceDrillText(drill.result,hz),/complete/);
 console.log(JSON.stringify({hz,counts,finalSpeed:speed,...drill.result}));
});
function fixture(hz=66){
 const d=createPaceDrill(hz),s={tick:0,position:[0,16,0],velocity:[0,0,0],contact:'GROUND',metrics:{contactPlanes:1,budgetHits:0},falls:0,teleports:0};
 const step=(v,forward=1,patch={},input={})=>{s.tick++;s.velocity=[v,0,0];s.position=[s.position[0]+v/hz,16,0];Object.assign(s,patch);return d.observe(s,{forward,strafe:0,...input});};
 for(let i=0;i<Math.ceil(hz*.25);i++)step(250);
 assert.equal(d.result.stage,1);
 return {d,s,step};
}
test('instantaneous stop is not a successful physical coast',()=>{const {d,step}=fixture();step(0,0);assert.equal(d.result.stage,0);assert.match(d.result.notice,/impacts/);});
test('crouch, airborne, contact manifold, fall, invalid or discontinuity cancel a running card',()=>{
 for(const [patch,input] of [[{contact:'AIR'},{}],[{}, {crouch:true}],[{metrics:{contactPlanes:2}},{}],[{falls:1},{}],[{invalid:true},{}],[{tick:1000},{}]]){const {d,step}=fixture();step(240,0,patch,input);assert.equal(d.result.stage,0);}
});
test('repeat same tick cannot progress or count settling',()=>{const {d,step,s}=fixture();step(240,0);const r=d.result;for(let i=0;i<200;i++)d.observe(s,{forward:0});assert.deepEqual(d.result,r);});
test('reapplying movement before a full settled stop cancels the brake',()=>{const {d,step}=fixture();step(240,0);step(240,1);assert.equal(d.result.stage,0);});
