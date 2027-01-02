import test from 'node:test';
import assert from 'node:assert/strict';
import {createSimulation} from './simulation.mjs';
import {TEKKSHOT_DEFAULT,validateTekkshotProfile,createTekkshotGroundController} from './tekkshot-movement.mjs';
import {settingsForProfile,parseTekkshotSettings,saveTekkshotSettings,loadTekkshotSettings} from './tekkshot-profiles.mjs';
import {createTekkshotRun,tekkshotIdentity,prepareTekkshotPlayback} from './tekkshot-replay.mjs';
import {createFlightFeedback} from './tekkshot-flight-hud.mjs';
import * as yardScenes from './tekkshot-yard.mjs';
const yard=yardScenes.legacyYard??yardScenes.yard;
const enabled={...TEKKSHOT_DEFAULT,rocketHeldPulse:true};
// Independently captured from exact unchanged parent dc83946 on this same
// authored yard, ordinary input from spawn (not injected state).
const baseline={66:{identity:'tekkshot1-41cf92aebf53bd4a',final:'0065dc9762ed3743',checks:['e2134727ab2717c3','19d09fb3b1f648e7','9eff78cadd19c3d6','938b305ad57edca6','60535abced3192c0']},
100:{identity:'tekkshot1-4363f17d5fb683d9',final:'f003011b94cd3f4f',checks:['eae471600da3a804','88a89e8f2358f79b','e8384a9dd67bb9b1','c80fea7718b54fab','129dc86a7ea2af3e']}};
function run(hz,profile){
 const r=createTekkshotRun(yard,{hz,launch:0,tekkshotProfile:profile}),hud=createFlightFeedback(profile,hz);
 const events=[];let maxY=0,airTicks=0,landedAfterRelease=false,releaseCount=0;
 const step=(input,phase)=>{r.step(input);const s=r.sim.state;hud.observe(s,input);assert.equal(s.invalid,false);assert.equal(s.falls,0);assert.equal(s.teleports,0);
  for(const e of s.events)if(e.type==='rocket'){events.push([e.tick,e.thrust,phase]);assert.match(hud.feedback(s).rocket,/recharge/);}
  if(phase==='hold'){maxY=Math.max(maxY,s.position[1]);if(s.contact!=='GROUND')airTicks++;}
  if(phase==='release'&&s.contact==='GROUND')landedAfterRelease=true;
 };
 for(let i=0;i<hz;i++)step({forward:1},'approach');
 step({forward:1,jump:true},'jump');
 for(let i=0;i<2*hz;i++)step({forward:1,rocket:true,pitch:1.25},'hold');
 releaseCount=events.length;for(let i=0;i<2*hz;i++)step({},'release');
 assert.equal(events.length,releaseCount);assert.ok(landedAfterRelease);
 return {r,events,maxY,airTicks};
}
test('Opt-in option is strictly validated, old false or absent descriptors remain exact',()=>{
 assert.deepEqual(validateTekkshotProfile({...TEKKSHOT_DEFAULT,rocketHeldPulse:false}),TEKKSHOT_DEFAULT);
 assert.deepEqual(validateTekkshotProfile(enabled),enabled);
 assert.throws(()=>validateTekkshotProfile({...enabled,rocketHeldPulse:1}),/Invalid/);
 assert.throws(()=>validateTekkshotProfile({...enabled,unknown:true}),/Invalid/);
 assert.throws(()=>validateTekkshotProfile({...TEKKSHOT_DEFAULT,rocketHeldPulse:'true'}),/Invalid/);
 const row=settingsForProfile(66,enabled);assert.equal(row.mode,'custom');
 assert.deepEqual(parseTekkshotSettings(JSON.stringify(row)),row);
 const storage={raw:null,setItem(k,v){this.raw=v;},getItem(){return this.raw;}};
 assert.equal(saveTekkshotSettings(storage,row),true);assert.deepEqual(loadTekkshotSettings(storage),row);
 assert.throws(()=>parseTekkshotSettings(JSON.stringify({...row,mode:'tekkshot'})),/Named/);
});
for(const hz of [66,100]){
 test(hz+' Hz real held pulses rearm at exact fixed tick and extend actual flight; release and tap controls',()=>{
  const tap=run(hz,TEKKSHOT_DEFAULT),held=run(hz,enabled),off=run(hz,{...TEKKSHOT_DEFAULT,rocketHeldPulse:false});
  assert.equal(tap.events.length,1);assert.equal(held.events.length,hz===66?6:7);
  assert.equal(held.events[0][0],tap.events[0][0]);
  assert.ok(held.events.every(e=>e[1]>0&&e[1]<=180&&e[2]==='hold'));
  for(let i=1;i<held.events.length;i++)assert.equal(held.events[i][0]-held.events[i-1][0],Math.ceil(.32*hz));
  assert.ok(held.maxY>tap.maxY+80&&held.airTicks===2*hz&&tap.airTicks<held.airTicks);
  const old=tap.r.exportReplay();assert.equal(old.identity.key,baseline[hz].identity);assert.equal(old.final,baseline[hz].final);
  assert.deepEqual(old.checks.map(c=>c[1]),baseline[hz].checks);assert.deepEqual(off.r.exportReplay(),old);
  const actual=held.r.exportReplay();assert.notEqual(actual.identity.key,old.identity.key);
  const watch=prepareTekkshotPlayback(JSON.stringify(actual),yard);assert.equal(watch.identity.key,actual.identity.key);
  while(!watch.done)watch.step();assert.deepEqual(watch.sim.state,held.r.sim.state);
  assert.equal(watch.final,actual.final);
  console.log(JSON.stringify({hz,tapPulses:tap.events.length,heldPulses:held.events.length,intervalTicks:Math.ceil(.32*hz),tapPeak:tap.maxY,heldPeak:held.maxY,airTicks:[tap.airTicks,held.airTicks],releaseLanded:true,oldIdentityExact:true,newReplayExact:true}));
 });
 test(hz+' Hz no thrust on ground/disabled, no headroom, release and pause preserve cooldown',()=>{
  const create=p=>createSimulation(yard,{hz,tekkshotProfile:p});
  const ground=create(enabled),hud=createFlightFeedback(enabled,hz);
  const step=(input={})=>{ground.step(input);hud.observe(ground.state,input);return hud.feedback(ground.state);};
  step();for(let i=0;i<hz;i++){step({rocket:true});assert.ok(!ground.state.events.some(e=>e.type==='rocket'));}
  step({jump:true,rocket:true});const active=step({rocket:true,pitch:1});assert.ok(ground.state.events.some(e=>e.type==='rocket'));
  assert.match(active.rocket,/recharge/);assert.ok(active.remaining>0);
  hud.release();assert.equal(hud.feedback(ground.state).remaining,active.remaining);
  ground.clearTekkshotInput();step({rocket:true,pitch:1});assert.ok(!ground.state.events.some(e=>e.type==='rocket'),'focus clear preserves active cooldown');
  const none=create({...enabled,rocketImpulse:0});none.step({});none.step({jump:true});for(let i=0;i<hz;i++){none.step({rocket:true,pitch:1});assert.ok(!none.state.events.some(e=>e.type==='rocket'));}
  const c=createTekkshotGroundController(enabled,1/hz),params={velocity:[0,0,-700],grounded:false,forward:0,strafe:0,yaw:0,pitch:0,input:{rocket:true},friction:4,acceleration:10,jumpImpulse:250,airCap:30,airBudget:30};
  const capped=c.step(params);assert.equal(capped.thrust,undefined);assert.deepEqual(capped.velocity,params.velocity);
  const next=c.step({...params,yaw:Math.PI/2});assert.equal(next.thrust,180);assert.ok(next.velocity[0]<-179);
  // Same held input cannot repeat on the following tick, independent of aim.
  assert.equal(c.step({...params,yaw:Math.PI/2}).thrust,undefined);
  const low=createTekkshotGroundController({...enabled,rocketProjectionCap:250},1/hz);
  const partial=low.step({...params,velocity:[0,0,-240]});assert.equal(partial.thrust,10);assert.deepEqual(partial.velocity,[0,0,-250]);
 });
}
