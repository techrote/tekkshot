import test from 'node:test';
import assert from 'node:assert/strict';
import {momentumGuide,jetRampLabel} from './tekkshot-momentum-guide.mjs';
import {createTekkshotRun,prepareTekkshotPlayback} from './tekkshot-replay.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
import {TEKKSHOT_FLIGHT_DEFAULT} from './tekkshot-flight-systems.mjs';
import {yard} from './tekkshot-yard.mjs';

test('camera-relative momentum follows real velocity including reverse and yaw; vertical alone is stationary',()=>{
 const g=(v,yaw=0)=>momentumGuide({velocity:v,yaw});
 assert.equal(g([0,1400,0]).active,false);assert.equal(g([2,0,3]).active,false);
 assert.equal(g([0,0,-900]).angle,0);assert.match(g([0,0,-900]).label,/\+650 forward overspeed/);
 assert.equal(g([900,0,0]).angle,90);assert.match(g([900,0,0]).label,/90° right$/);
 assert.equal(g([-900,0,0]).angle,-90);assert.match(g([-900,0,0]).label,/90° left$/);
 assert.equal(Math.abs(g([0,0,900]).angle),180);assert.match(g([0,0,900]).label,/behind$/);
 assert.ok(Math.abs(g([-900,0,0],Math.PI/2).angle)<1e-7);
 assert.match(g([0,0,-900],Math.PI/2).label,/90° right$/);
 assert.equal(g([Infinity,0,0]).active,false);
});
test('separate real jet ramps expose ready, ramping, peak, and empty without using input labels',()=>{
 assert.equal(jetRampLabel({forwardLeft:3,forwardRamp:0,verticalLeft:3,verticalRamp:0}),'Thrust: Shift ready | Space ready');
 assert.equal(jetRampLabel({forwardLeft:2.7,forwardRamp:.32,verticalLeft:2.7,verticalRamp:1}),'Thrust: Shift ramp 32% | Space full thrust');
 assert.equal(jetRampLabel({forwardLeft:0,forwardRamp:1,verticalLeft:.2,verticalRamp:0}),'Thrust: Shift empty | Space ready');
});
for(const hz of [66,100])for(const modern of [true,false])test(hz+'Hz '+(modern?'modern':'legacy')+' physical moving guide has no effect on canonical replay',()=>{
 const p={...TEKKSHOT_DEFAULT,unifiedStance:true,...(modern?{flightSuite:TEKKSHOT_FLIGHT_DEFAULT}:{})};
 const opts={hz,launch:0,tekkshotProfile:p},candidate=createTekkshotRun(yard,opts),baseline=createTekkshotRun(yard,opts);
 let right=false,forward=false,overspeed=false,ramp=false;
 for(let i=0;i<Math.round(hz*1.5);i++){
  const t=i/hz;
  const input=t<.25?{strafe:1}:i===Math.ceil(hz*.25)?{ctrl:true,crouch:true,jump:true,pitch:.1}:{forward:1,pitch:.1,forwardJet:modern&&t>.3&&t<.6};
  candidate.step(input);baseline.step(input);
  const s=candidate.sim.state,prior=JSON.stringify(s),g=momentumGuide(s);
  right||=g.active&&g.angle>60;forward||=g.active&&Math.abs(g.angle)<20;overspeed||=g.forward>250;
  if(s.tekkshotFlight)ramp||=jetRampLabel(s.tekkshotFlight).includes('ramp');
  assert.equal(JSON.stringify(s),prior);
 }
 assert.ok(right&&forward&&overspeed);assert.equal(ramp,modern);
 const data=candidate.exportReplay();assert.deepEqual(data,baseline.exportReplay());
 const replay=prepareTekkshotPlayback(JSON.stringify(data),yard);while(!replay.done)replay.step();assert.equal(replay.final,data.final);
 console.log(hz+' Hz '+(modern?'modern':'legacy')+' actual strafe to bullet: exact final '+data.final);
});
