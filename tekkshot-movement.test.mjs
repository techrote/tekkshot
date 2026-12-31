import assert from 'node:assert/strict';
import test from 'node:test';
import {createSimulation,PHYSICS_VERSION} from './simulation.mjs';
import {TEKKSHOT_DEFAULT,TEKKSHOT_MOVEMENT_VERSION,validateTekkshotProfile} from './tekkshot-movement.mjs';
import {yard} from './tekkshot-yard.mjs';

const floor={kind:'floor',pos:[0,-10,0],size:[10000,20,10000]};
const scene={objects:[floor],spawn:[0,16.01,0],yaw:0,launch:0};
const horizontal=v=>Math.hypot(v[0],v[2]),close=(a,b,e=1e-7)=>assert.ok(Math.abs(a-b)<e,`${a} != ${b}`);
const mk=(hz,profile=TEKKSHOT_DEFAULT)=>createSimulation(scene,{hz,launch:0,tekkshotProfile:profile});
function approach(hz,input,profile=TEKKSHOT_DEFAULT){
 const sim=mk(hz,profile);for(let i=0;i<hz*2;i++)sim.step(typeof input==='function'?input(i):input);
 assert.equal(sim.state.contact,'GROUND');assert.equal(sim.state.invalid,false);return sim;
}
function jump(s,input={}){s.step({...input,jump:true});const e=s.state.events.find(e=>e.type==='jump');assert.ok(e,'actual accepted ground jump');return e;}

for(const hz of [66,100]){
 test(hz+' Hz independent axes, actual settled speed and first leap',()=>{
   const straight=approach(hz,{forward:1}),s40=approach(hz,{forward:1,strafe:1}),s50=approach(hz,{forward:1,strafe:1,sr50:true});
   close(horizontal(straight.state.velocity),250);close(horizontal(s40.state.velocity),Math.hypot(250,200));close(horizontal(s50.state.velocity),Math.hypot(250,250));
   const a=jump(straight,{forward:1}),b=jump(s40,{forward:1,strafe:1}),c=jump(s50,{forward:1,strafe:1,sr50:true});
   assert.equal(a.bonus,0);assert.ok(b.bonus>50&&c.bonus>b.bonus);close(horizontal(s50.state.velocity),c.approachSpeed+c.bonus);
   assert.ok(s50.state.velocity[1]>s40.state.velocity[1]&&s40.state.velocity[1]>straight.state.velocity[1]);
   assert.equal(s50.state.contact,'AIR');
 });
 test(hz+' Hz curved approach: ordinary timing and heading error retain most benefit, reversal does not',()=>{
   const trials=[0,.3,Math.PI].map(offset=>{const sim=approach(hz,i=>({forward:1,strafe:1,sr50:true,yaw:i/(hz*2)*.8}));return jump(sim,{forward:1,strafe:1,sr50:true,yaw:.8+offset});});
   assert.ok(trials[0].bonus>80);assert.ok(trials[1].bonus>trials[0].bonus*.9&&trials[1].bonus<trials[0].bonus);assert.equal(trials[2].bonus,0);
 });
 test(hz+' Hz held bhop preserves horizontal speed, does not renew approach bonus',()=>{
   const sim=approach(hz,{forward:1,strafe:1,sr50:true}),first=jump(sim,{forward:1,strafe:1,sr50:true});
   let events=[],speed=horizontal(sim.state.velocity);assert.ok(first.bonus>0);
   for(let i=0;i<hz*3;i++){sim.step({jump:true});events.push(...sim.state.events.filter(x=>x.type==='jump'));close(horizontal(sim.state.velocity),speed);}
   assert.ok(events.length>=3);assert.ok(events.every(e=>e.bonus===0));assert.equal(sim.state.invalid,false);assert.equal(sim.state.falls,0);
   // Even with a valid movement request on subsequent takeoffs, landing alone
   // never arms the prior-ground-approach boost.
   const aligned=approach(hz,{forward:1,strafe:1,sr50:true});jump(aligned,{forward:1,strafe:1,sr50:true});let later=[];
   for(let i=0;i<hz*2;i++){aligned.step({forward:1,strafe:1,sr50:true,jump:true});later.push(...aligned.state.events.filter(e=>e.type==='jump'));}
   assert.ok(later.length>=2&&later.every(e=>e.bonus===0));
 });
 test(hz+' Hz early tap buffer accepted; early-expired, disabled and focus-cleared controls reject',()=>{
   function early(mode){
     const sim=approach(hz,{forward:1},{...TEKKSHOT_DEFAULT,autoBhop:false,jumpBufferSeconds:mode==='disabled'?0:.12});jump(sim,{forward:1});
     let requested=false,events=[];
     for(let i=0;i<hz*2;i++){
       const press=!requested&&sim.state.velocity[1]<0&&(mode==='expired'?sim.state.position[1]>45:sim.state.position[1]<28);
       if(press){requested=true;sim.step({jump:true});if(mode==='cleared')sim.clearTekkshotInput();}else sim.step({});
       events.push(...sim.state.events.filter(e=>e.type==='jump'));
     }
     assert.equal(requested,true);return events.length;
   }
   assert.equal(early('near'),1);for(const m of ['expired','disabled','cleared'])assert.equal(early(m),0,m);
 });
 test(hz+' Hz optional drive heading lock follows actual modifier edge, not camera',()=>{
   function drive(lock){
     const sim=approach(hz,{forward:1,strafe:1,sr50:true,yaw:0},{...TEKKSHOT_DEFAULT,sr50HeadingLock:lock});
     for(let i=0;i<hz;i++)sim.step({forward:1,strafe:1,sr50:true,yaw:Math.PI/2});
     assert.equal(sim.state.yaw,Math.PI/2);return sim.state.velocity;
   }
   const unlocked=drive(false),locked=drive(true);assert.ok(unlocked[0]<-245);assert.ok(locked[0]>245);
 });
 test(hz+' Hz intentional braking and no idle velocity creation',()=>{
   const sim=approach(hz,{forward:1,strafe:1,sr50:true});for(let i=0;i<hz*3;i++)sim.step({});close(horizontal(sim.state.velocity),0);
   const e=jump(sim,{});assert.equal(e.approachSpeed,0);assert.equal(e.bonus,0);
 });
 test(hz+' Hz deterministic input/state, separate identity and reset',()=>{
   const initial=mk(hz),fresh=mk(hz);const inputs=Array.from({length:hz*3},(_,i)=>({forward:1,strafe:i%30<15?1:-1,sr50:i%40<20,yaw:i*.004,jump:i>hz}));
   for(const input of inputs){initial.step(input);fresh.step(input);}assert.deepEqual(initial.state,fresh.state);
   initial.reset();for(const input of inputs)initial.step(input);assert.deepEqual(initial.state,fresh.state);
   assert.equal(initial.settings.physicsVersion,TEKKSHOT_MOVEMENT_VERSION);
   assert.equal(createSimulation(scene,{hz}).settings.physicsVersion,PHYSICS_VERSION);
   assert.deepEqual(initial.settings.tekkshotProfile,TEKKSHOT_DEFAULT);
   assert.throws(()=>validateTekkshotProfile({...TEKKSHOT_DEFAULT,launchGain:NaN}));
 });
 test(hz+' Hz authored yard contacts real geometry, not a scripted displacement',()=>{
   const sim=createSimulation(yard,{hz,tekkshotProfile:TEKKSHOT_DEFAULT});
   for(let i=0;i<hz*8;i++)sim.step({forward:1,sr50:true});
   // The low hop crosses the player's expanded box at the -1000 location.
   assert.ok(sim.state.position[2]>-920);assert.ok(horizontal(sim.state.velocity)<1);assert.equal(sim.state.invalid,false);
 });
}
