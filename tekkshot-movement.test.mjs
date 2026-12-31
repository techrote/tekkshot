import assert from 'node:assert/strict';
import test from 'node:test';
import {createSimulation,PHYSICS_VERSION} from './simulation.mjs';
import {TEKKSHOT_DEFAULT,TEKKSHOT_MOVEMENT_VERSION,validateTekkshotProfile,driveAir,bulletVelocity,createTekkshotGroundController} from './tekkshot-movement.mjs';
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

for(const hz of [66,100]){
 test(hz+' Hz deliberate air steering assistance, exact tangent and idle controls',()=>{
   const v=[350,20,0],wish=[.2,0,Math.sqrt(.96)],cap=30,budget=2500/hz;
   const raw=driveAir(v,wish,1,cap,budget,0),help=driveAir(v,wish,1,cap,budget,.8);
   assert.deepEqual(raw,v);assert.ok(horizontal(help)>350);close(help[1],20);
   assert.deepEqual(driveAir(v,wish,0,cap,budget,.8),raw);
   assert.deepEqual(driveAir(v,[1,0,0],1,cap,budget,.8),v);
   assert.deepEqual(driveAir(v,[0,0,0],0,cap,budget,.8),v);
   assert.deepEqual(driveAir(v,[0,0,1],1,cap,budget,.8),driveAir(v,[0,0,1],1,cap,budget,0));
 });
 test(hz+' Hz directional slide impulse once, lower friction, release and rearm',()=>{
   const sim=approach(hz,{forward:1});sim.step({forward:1,ctrl:true});assert.equal(sim.state.tekkshotAction,'slide-start');
   assert.ok(horizontal(sim.state.velocity)>280);
   const first=horizontal(sim.state.velocity);for(let i=0;i<hz*.1;i++){sim.step({forward:1,ctrl:true});assert.notEqual(sim.state.tekkshotAction,'slide-start');}
   assert.ok(horizontal(sim.state.velocity)<=first+1e-6);
   assert.ok(horizontal(sim.state.velocity)>250);
   sim.step({forward:1});assert.equal(sim.state.tekkshotAction,null);
   sim.step({forward:1,ctrl:true});assert.equal(sim.state.tekkshotAction,'slide-start');
   const side=approach(hz,{});side.step({strafe:-1,ctrl:true});assert.ok(side.state.velocity[0]<-35);
   const idle=approach(hz,{});idle.step({ctrl:true});assert.equal(horizontal(idle.state.velocity),0);
 });
 test(hz+' Hz bullet direction, actual accepted vector and held rejection',()=>{
   const sim=approach(hz,{forward:1,strafe:1,sr50:true});
   const pre=Math.hypot(...sim.state.velocity),e=jump(sim,{ctrl:true,pitch:.7});
   assert.equal(e.technique,'bullet-jump');close(e.launchSpeed,pre);
   close(sim.state.velocity[0],0);close(sim.state.velocity[2],-pre*Math.cos(.7));
   close(sim.state.velocity[1]+sim.settings.gravity/sim.settings.hz,pre*Math.sin(.7));
   let extra=0;for(let i=0;i<hz*3;i++){sim.step({ctrl:true,jump:true,pitch:.7});extra+=sim.state.events.filter(e=>e.type==='jump').length;}
   assert.equal(extra,0);
   sim.step({});const e2=jump(sim,{ctrl:true,pitch:.7});assert.equal(e2.technique,'bullet-jump');assert.ok(e2.launchSpeed>=350);
   const idle=approach(hz,{}),low=jump(idle,{ctrl:true,yaw:.4,pitch:.7});
   close(low.launchSpeed,350);close(idle.state.velocity[0],-350*Math.sin(.4)*Math.cos(.7));close(idle.state.velocity[2],-350*Math.cos(.4)*Math.cos(.7));close(idle.state.velocity[1]+idle.settings.gravity/hz,350*Math.sin(.7));
 });
 test(hz+' Hz bullet vectors, exact magnitude and cancellation',()=>{
   for(const pitch of [-.7,0,.7]){const result=bulletVelocity([400,30,0],.5,pitch,350,1);close(Math.hypot(...result),Math.hypot(400,30));close(result[1]/Math.hypot(...result),Math.sin(pitch));}
   const zero=bulletVelocity([0,0,0],0,.7,350,0);close(Math.hypot(...zero),350);
   const cancel=bulletVelocity([0,0,400],0,0,350,.5);close(cancel[0],0);close(cancel[1],0);close(cancel[2],-400);
 });
 test(hz+' Hz coyote expiry, wallslide explicit contact/input and reset',()=>{
   function controller(){return createTekkshotGroundController(TEKKSHOT_DEFAULT,1/hz);}
   const cfg={velocity:[0,-300,0],forward:1,strafe:0,yaw:0,pitch:0,friction:4,acceleration:10,jumpImpulse:250,airCap:30,airBudget:30};
   const c=controller();c.step({...cfg,grounded:true,input:{},velocity:[0,0,0]});c.step({...cfg,grounded:false,input:{}});
   assert.equal(c.step({...cfg,grounded:false,input:{jump:true}}).technique,'coyote');
   assert.equal(c.step({...cfg,grounded:false,input:{jump:true}}).jump,false);
   const expired=controller();expired.step({...cfg,grounded:true,input:{},velocity:[0,0,0]});for(let i=0;i<hz*.2;i++)expired.step({...cfg,grounded:false,input:{}});assert.equal(expired.step({...cfg,grounded:false,input:{jump:true}}).jump,false);
   const w=controller();const wall={...cfg,grounded:false,wallSupport:{normal:[0,0,1],velocity:[0,0,0],id:'verified'}};assert.ok(w.step({...wall,input:{ctrl:true}}).velocity[1]>-300);
   assert.equal(w.step({...wall,input:{}}).velocity[1],-300);
   assert.equal(w.step({...wall,wallSupport:null,input:{ctrl:true}}).velocity[1],-300);
   assert.equal(w.step({...wall,forward:-1,input:{ctrl:true}}).velocity[1],-300);
 });
}

for(const hz of [66,100]){
 test(hz+' Hz unlimited discrete rocket: actual aim impulse, held and cooldown negatives',()=>{
   const sim=mk(hz);sim.setState({position:[0,700,0],velocity:[300,0,0],contact:'AIR'});
   sim.step({rocket:true,pitch:Math.PI/3,yaw:0});
   const e=sim.state.events.find(x=>x.type==='rocket');assert.equal(e.thrust,180);
   close(sim.state.velocity[0],300);close(sim.state.velocity[2],-90);
   close(sim.state.velocity[1]+800/hz,180*Math.sin(Math.PI/3));
   for(let i=0;i<hz*.5;i++){sim.step({rocket:true,pitch:1});assert.ok(!sim.state.events.some(x=>x.type==='rocket'));}
   sim.step({});sim.step({rocket:true,pitch:1});assert.ok(sim.state.events.some(x=>x.type==='rocket'));
   sim.step({});sim.step({rocket:true,pitch:1});assert.ok(!sim.state.events.some(x=>x.type==='rocket'));
   sim.step({});sim.clearTekkshotInput();sim.step({rocket:true,pitch:1});assert.ok(!sim.state.events.some(x=>x.type==='rocket'));
   assert.equal(sim.state.invalid,false);
   const ground=approach(hz,{});ground.step({rocket:true,pitch:1});assert.ok(!ground.state.events.some(x=>x.type==='rocket'));
 });
 test(hz+' Hz controlled glide reduces descent without horizontal velocity creation',()=>{
   const a=mk(hz),b=mk(hz);for(const s of [a,b])s.setState({position:[0,1200,0],velocity:[260,-300,30],contact:'AIR'});
   for(let i=0;i<hz*.5;i++){a.step({glide:true});b.step({});}
   assert.ok(a.state.position[1]>b.state.position[1]+100);
   assert.ok(a.state.velocity[1]>=-95&&a.state.velocity[1]<0);
   close(a.state.velocity[0],260);close(a.state.velocity[2],30);
   close(a.state.gravityScale,.18);close(b.state.gravityScale,1);
   const before=a.state.velocity[1];a.step({});close(a.state.velocity[1],before-800/hz);
   const upward=mk(hz);upward.setState({position:[0,700,0],velocity:[0,100,0],contact:'AIR'});upward.step({glide:true});close(upward.state.velocity[1],100-800/hz);
 });
}
