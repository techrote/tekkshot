import test from 'node:test';
import assert from 'node:assert/strict';
import {createSimulation} from './simulation.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
import {TEKKSHOT_PRECISION} from './tekkshot-profiles.mjs';
import {createTekkshotRun,verifyTekkshotReplay} from './tekkshot-replay.mjs';
import {chain, createChainProgress} from './tekkshot-chain.mjs';
import {yard} from './tekkshot-yard.mjs';

function witness(hz,profile=TEKKSHOT_DEFAULT,scene=chain){
 const run=createTekkshotRun(scene,{hz,launch:0,tekkshotProfile:profile}),s=run.sim,tracker=createChainProgress(),events=[];let result,slide=false,glide=false;
 function step(input={}){
  run.step(input);
  result=tracker.observe(s.state);
  events.push(...s.state.events.filter(e=>e.type==='jump'||e.type==='rocket'));
  slide||=s.state.tekkshotAction==='slide-start';glide||=s.state.tekkshotAction==='glide';
  return s.state;
 }
 function until(input,done,max=6){for(let i=0;i<hz*max&&!done(s.state);i++)step(typeof input==='function'?input(i):input);assert.ok(done(s.state),'physical milestone not reached '+JSON.stringify(s.state.position));}
 function first(when=60,offset=0){
  until(i=>({forward:1,strafe:1,sr50:true,yaw:Math.min(Math.PI/4+offset,40*Math.PI/180+i/hz*.08)}),s=>s.position[2]<when);
  assert.equal(s.state.contact,'GROUND');step({forward:1,strafe:1,sr50:true,yaw:Math.PI/4+offset,jump:true});
  assert.ok(events[0].bonus>75);
 }
 function land(){until({},s=>s.contact==='GROUND',2);assert.ok(result.decks.includes('Transfer deck'));}
 function settle(){until({},s=>Math.hypot(s.velocity[0],s.velocity[2])<.05&&s.contact==='GROUND',4);}
 function clean(){assert.equal(s.state.invalid,false);assert.equal(s.state.falls,0);assert.equal(s.state.teleports,0);assert.equal(s.state.metrics.budgetHits,0);}
 return {run,s,events,step,until,first,land,settle,clean,get result(){return result;},get slide(){return slide;},get glide(){return glide;}};
}
function regular(hz,{when=60,offset=0,rocket=true,glide=true}={}){
 const w=witness(hz);w.first(when,offset);w.land();
 w.until({forward:1,ctrl:true,yaw:0},s=>s.position[2]<-515,2);
 w.step({ctrl:true,jump:true,pitch:.75,yaw:0,forward:1});
 w.until({},s=>s.velocity[1]<100,2);w.step({rocket,yaw:0,pitch:.8});
 w.until({glide},s=>s.contact==='GROUND',4);
 w.until({forward:1,yaw:0},s=>s.position[2]<-1130,2);w.clean();
 return w;
}
for(const hz of [66,100]){
 test(hz+' Hz complete two real gaps from spawn, forgiving timing/heading envelope and matched missing-aerial controls',()=>{
  for(const [when,offset] of [[30,0],[60,0],[86,.05]]){
   const w=regular(hz,{when,offset});assert.equal(w.result.decks.length,3);assert.equal(w.result.lower,false);assert.equal(w.result.interrupted,false);
   assert.ok(w.slide&&w.glide);assert.ok(w.events.some(e=>e.technique==='bullet-jump'&&e.launchSpeed===350));
   assert.ok(w.events.some(e=>e.type==='rocket'&&e.thrust>0));assert.ok(w.result.completedAt<5);
  }
  for(const opts of [{rocket:false},{glide:false}]){
   const w=regular(hz,opts);assert.equal(w.result.completedAt,null);assert.equal(w.result.lower,true);assert.equal(w.result.decks.length,2);
  }
 });
 test(hz+' Hz deliberate precision short-slide approach carries more actual speed through the second leap',()=>{
  const w=witness(hz,TEKKSHOT_PRECISION);w.first();w.land();
  w.step({forward:1,ctrl:true,yaw:0});w.step({ctrl:true,jump:true,pitch:.72,yaw:0,forward:1});
  const bullet=w.events.find(e=>e.technique==='bullet-jump');assert.ok(bullet.launchSpeed>450);assert.ok(w.slide);
  w.until({},s=>s.velocity[1]<130,2);w.step({rocket:true,yaw:0,pitch:.72});const firstTick=w.s.state.tick;
  w.until({glide:true},s=>s.tick-firstTick>=Math.ceil(hz*.35),2);w.step({rocket:true,yaw:0,pitch:.72});
  w.until({glide:true},s=>s.contact==='GROUND',5);w.clean();assert.equal(w.result.decks.length,3);assert.equal(w.result.lower,false);
  assert.equal(w.events.filter(e=>e.type==='rocket').length,2);assert.ok(w.result.completedAt<regular(hz).result.completedAt);
  const replay=w.run.exportReplay();assert.equal(verifyTekkshotReplay(replay,chain,{hz,launch:0,tekkshotProfile:TEKKSHOT_PRECISION}).final,replay.final);
  assert.throws(()=>verifyTekkshotReplay(replay,yard,{hz,launch:0,tekkshotProfile:TEKKSHOT_PRECISION}),/identity mismatch/);
 });
 test(hz+' Hz early ordinary jump tap on the real transfer landing accepted only by the forgiving profile',()=>{
  for(const [profile,accepted] of [[TEKKSHOT_DEFAULT,true],[TEKKSHOT_PRECISION,false]]){
   const w=witness(hz,profile);w.first();w.until({},s=>s.velocity[1]<0&&s.position[1]<31,2);
   assert.equal(w.s.state.contact,'AIR');w.step({jump:true});for(let i=0;i<hz*.3;i++)w.step({});
   assert.equal(w.events.filter(e=>e.type==='jump').length,accepted?2:1);
   assert.equal(w.result.decks.includes('Transfer deck'),true);w.clean();
   if(accepted)assert.ok(Math.hypot(w.s.state.velocity[0],w.s.state.velocity[2])>430);else assert.ok(Math.hypot(w.s.state.velocity[0],w.s.state.velocity[2])<100);
  }
 });
 test(hz+' Hz no-jump lower route recovers through both real ramps; missing-west-ramp cannot manufacture progress',()=>{
  for(const remove of [false,true]){
   const scene=remove?{...chain,objects:chain.objects.filter(o=>o.id!=='chain-recover-west')}:chain;
   const w=witness(hz,TEKKSHOT_DEFAULT,scene);
   w.until({forward:1,yaw:0},s=>s.position[2]<-75&&s.position[1]<-85,6);w.settle();assert.equal(w.result.lower,true);assert.equal(w.result.decks.length,1);
   w.until({strafe:-1,yaw:0},s=>s.position[0]<-650,6);w.settle();
   w.until({forward:1,yaw:0},s=>s.position[2]<-515,4);w.settle();
   if(remove){assert.ok(w.s.state.position[1]<-80);assert.equal(w.result.decks.length,1);w.clean();continue;}
   assert.ok(w.s.state.position[1]>15.9);assert.equal(w.result.decks.length,2);
   w.until({strafe:1,yaw:0},s=>s.position[0]>-350,4);w.settle();
   w.until({forward:1,yaw:0},s=>s.position[2]<-650&&s.position[1]<-85,4);w.settle();
   w.until({strafe:1,yaw:0},s=>s.position[0]>650,9);w.settle();
   w.until({forward:1,yaw:0},s=>s.position[2]<-1130,4);w.settle();
   w.until({strafe:-1,yaw:0},s=>s.position[0]<350,4);w.settle();
   assert.equal(w.result.decks.length,3);assert.ok(w.result.completedAt>15&&w.result.completedAt<20);
   assert.equal(w.result.lower,true);assert.equal(w.events.length,0);w.clean();
  }
 });
}
test('chain progress observes actual ground interiors, not aerial markers; interrupted state cannot complete',()=>{
 const p=createChainProgress(),state={contact:'AIR',position:[0,16,300],time:1};
 assert.deepEqual(p.observe(state).decks,[]);
 assert.deepEqual(p.observe({...state,contact:'GROUND'}).decks,['Run-up']);
 assert.equal(p.observe({...state,contact:'GROUND',position:[0,-88,-410]}).lower,true);
 const interrupted=p.observe({...state,contact:'GROUND',position:[0,16,-410],falls:1});
 assert.equal(interrupted.interrupted,true);assert.deepEqual(interrupted.decks,['Run-up']);
 assert.equal(p.observe({...state,contact:'GROUND',position:[0,16,-1280]}).completedAt,null);
});
