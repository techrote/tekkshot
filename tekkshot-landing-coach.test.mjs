import assert from 'node:assert/strict';
import test from 'node:test';
import {createSimulation} from './simulation.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
import {createLandingCoach,landingCoachText} from './tekkshot-landing-coach.mjs';

const scene={objects:[{kind:'floor',pos:[0,-10,0],size:[10000,20,10000]}],spawn:[0,16.01,0],yaw:0,launch:0};
for(const hz of [66,100]){
 test(hz+' Hz real launch and grounded receipt; coach never changes simulation',()=>{
  const sim=createSimulation(scene,{hz,tekkshotProfile:TEKKSHOT_DEFAULT}),control=createSimulation(scene,{hz,tekkshotProfile:TEKKSHOT_DEFAULT}),coach=createLandingCoach(hz);
  const step=(input={})=>{sim.step(input);control.step(input);assert.deepEqual(sim.state,control.state);return coach.observe(sim.state);};
  for(let i=0;i<hz;i++)step({forward:1,strafe:1,sr50:true});
  assert.equal(coach.result.count,0);
  const start=step({forward:1,jump:true});assert.equal(start.status,'airborne');
  assert.equal(start.flight.launch,Math.hypot(sim.state.velocity[0],sim.state.velocity[2]));const launch=start.flight.launch;
  let previous=launch,peak=launch,airTicks=1;
  while(sim.state.contact!=='GROUND'&&sim.state.tick<hz*10){
   step({strafe:1});
   if(sim.state.contact!=='GROUND'){previous=Math.hypot(sim.state.velocity[0],sim.state.velocity[2]);peak=Math.max(peak,previous);airTicks++;}
  }
  assert.equal(sim.state.contact,'GROUND');assert.equal(coach.result.status,'landed');assert.equal(coach.result.count,1);
  const r=coach.result.last;
  assert.equal(r.launch,launch);assert.equal(r.peak,peak);assert.equal(r.approach,previous);assert.equal(r.seconds,airTicks/hz);
  assert.equal(r.landing,Math.hypot(sim.state.velocity[0],sim.state.velocity[2]));assert.equal(r.carry,r.landing/previous);assert.ok(r.distance>96);
  assert.match(landingCoachText(coach.result),/Clean landing #1.*air peak.*contact carry/);
  assert.deepEqual(coach.observe(sim.state),coach.result);step();assert.equal(coach.result.count,1);
  console.log(hz+'Hz landing '+JSON.stringify(r));
 });
 test(hz+' Hz real fall after jump never awards a receipt',()=>{
  const tiny={...scene,objects:[{kind:'floor',pos:[0,-10,0],size:[200,20,200]}]};
  const sim=createSimulation(tiny,{hz,killY:-60,tekkshotProfile:TEKKSHOT_DEFAULT}),coach=createLandingCoach(hz);
  const step=(input={})=>{sim.step(input);return coach.observe(sim.state);};
  for(let i=0;i<Math.floor(.22*hz);i++)step({forward:1});
  step({forward:1,jump:true});assert.equal(coach.result.status,'airborne');
  while(!sim.state.falls&&sim.state.tick<hz*5)step({forward:1});
  assert.ok(sim.state.falls);assert.equal(coach.result.status,'interrupted');assert.equal(coach.result.count,0);assert.equal(coach.result.last,null);
 });
}
test('reject brief contacts, teleports, skipped ticks and invalid observations; never stale bank',()=>{
 const c=createLandingCoach(66);let tick=0,teleports=0;
 const advance=(contact,extra={})=>c.observe({tick:++tick,falls:0,teleports,invalid:false,metrics:{budgetHits:0},contact,velocity:[280,0,0],position:[tick*4,20,0],events:[],...extra});
 advance('GROUND');
 advance('AIR',{events:[{type:'jump',tick:tick+1}]});advance('GROUND');
 assert.equal(c.result.status,'brief');assert.equal(c.result.count,0);
 advance('AIR',{events:[{type:'jump',tick:tick+1}]});for(let i=0;i<20;i++)advance('AIR');teleports++;advance('GROUND');
 assert.equal(c.result.status,'interrupted');assert.equal(c.result.count,0);
 advance('AIR',{events:[{type:'jump',tick:tick+1}]});tick++;advance('AIR');advance('GROUND');assert.equal(c.result.count,0);
 advance('AIR',{events:[{type:'jump',tick:tick+1}]});advance('GROUND',{invalid:true});assert.equal(c.result.count,0);
 assert.match(landingCoachText(c.result),/interrupted/);
});
test('contact carry is not peak retention; horizontal-only, duplicates, immutable last receipt',()=>{
 const c=createLandingCoach(100);let tick=0;
 const obs=(contact,v,events=[])=>c.observe({tick:++tick,falls:0,teleports:0,invalid:false,metrics:{budgetHits:0},contact,velocity:v,position:[tick*2,20,0],events});
 obs('GROUND',[200,0,0]);obs('AIR',[250,300,0],[{type:'jump',tick:tick+1}]);
 obs('AIR',[450,-10,0]);for(let i=0;i<20;i++)obs('AIR',[300,-200,0]);
 const r=obs('GROUND',[240,0,0]).last;
 assert.equal(r.launch,250);assert.equal(r.peak,450);assert.equal(r.approach,300);assert.equal(r.landing,240);assert.equal(r.carry,.8);assert.equal(r.net,-10);
 assert.ok(Object.isFrozen(r));assert.match(landingCoachText(c.result),/80% contact carry/);
 obs('AIR',[0,0,0],[{type:'jump',tick:tick+1}]);for(let i=0;i<20;i++)obs('AIR',[0,-200,0]);assert.equal(obs('GROUND',[0,0,0]).last.carry,null);
});
