import {test} from 'node:test';
import assert from 'node:assert/strict';
import {COURIER_JOBS,createCourier,courierCompleted,saveCourierCompletion,courierExpressBest,recordCourierExpress} from './tekkshot-courier.mjs';
import {createSimulation} from './simulation.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
import {city} from './tekkshot-city.mjs';
const job=COURIER_JOBS[0];
const state=(m,tick,patch={})=>({tick,falls:0,teleports:0,contact:'GROUND',position:[m.floor[0],m.floor[1]+16,m.floor[2]],tekkshotHalfHeight:16,metrics:{budgetHits:0},...patch});
test('delivery requires explicit separate pickup and delivery at supported correct floors',()=>{
 const c=createCourier(job.id);
 assert.equal(c.observe(state(job.to,1),true).status,'pickup');
 assert.equal(c.observe(state(job.from,2,{contact:'AIR'}),true).status,'pickup');
 assert.equal(c.observe(state(job.from,3,{position:[job.from.floor[0],16,job.from.floor[2]]}),true).status,'pickup');
 assert.equal(c.observe(state(job.from,4),false).ready,true);
 assert.equal(c.observe(state(job.from,5),true).status,'carrying');
 assert.equal(c.observe(state(job.to,5),true).status,'carrying');
 assert.equal(c.observe(state(job.to,6),false).ready,true);
 assert.equal(c.observe(state(job.to,7),true).status,'complete');
 assert.equal(c.observe(state(job.from,8),true).status,'complete');
});
test('loss on fall or discontinuity requires reacquiring, reset begins fresh',()=>{
 for(const fault of [{falls:1},{teleports:1},{invalid:true},{metrics:{budgetHits:1}}]){
  const c=createCourier(job.id);c.observe(state(job.from,1),true);
  const r=c.observe(state(job.to,2,fault),true);assert.equal(r.status,'pickup');assert.equal(r.losses,1);
  const clean={falls:fault.falls||0,teleports:fault.teleports||0};
  assert.equal(c.observe(state(job.to,3,clean),true).status,'pickup');
  assert.equal(c.observe(state(job.from,4,clean),true).status,'carrying');
  assert.equal(c.observe(state(job.to,5,clean),true).status,'complete');
 }
 const c=createCourier(job.id);c.observe(state(job.from,1),true);assert.equal(c.observe(state(job.to,3),true).status,'pickup');
 assert.equal(createCourier(job.id).result.status,'pickup');
});
test('scene-specific local completions are merged idempotently and storage denial is safe',()=>{
 const data=new Map(),s={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)},a='0000000000000001',b='0000000000000002';
 assert.equal(saveCourierCompletion(s,a,job.id),true);
 assert.equal(saveCourierCompletion(s,a,job.id),true);
 assert.equal(saveCourierCompletion(s,a,COURIER_JOBS[1].id),true);
 assert.deepEqual(courierCompleted(s,a),[job.id,COURIER_JOBS[1].id]);
 assert.deepEqual(courierCompleted(s,b),[]);
 assert.equal(saveCourierCompletion(s,a,'fake'),false);
 assert.equal(saveCourierCompletion(null,a,job.id),false);
 assert.deepEqual(courierCompleted(null,a),[]);
});
test('cargo can be carried through actual crossdeck physics at both rates, no state writes after pickup',()=>{
 for(const hz of [66,100]){
  const sim=createSimulation(city,{hz,tekkshotProfile:TEKKSHOT_DEFAULT,launch:0});
  const c=createCourier(job.id);
  // Fixture starts immediately above pickup floor; following journey uses authoritative ticks only.
  sim.setState({position:[-335,76.01,390],velocity:[0,0,0]});
  for(let n=0;n<12;n++)c.observe(sim.step({}),true);
  assert.equal(c.result.status,'carrying');
  for(const [x,z] of [[-200,390],[-80,390],[30,398],[220,415],[470,430]]){
   let n=0;
   for(;n<12*hz;n++){
    const [px,,pz]=sim.state.position,dx=x-px,dz=z-pz;
    if(Math.hypot(dx,dz)<20)break;
    c.observe(sim.step({forward:1,yaw:Math.atan2(-dx,-dz)}));
   }
   assert.ok(n<12*hz,JSON.stringify({hz,x,z,p:sim.state.position}));
  }
  for(let n=0;n<2*hz&&c.result.status!=='complete';n++)c.observe(sim.step({}),true);
  assert.equal(c.result.status,'complete',JSON.stringify({hz,p:sim.state.position,r:c.result}));
  assert.equal(c.result.losses,0);assert.equal(sim.state.falls,0);
 }
});

test('express timing starts on pickup, allows the exact last tick, expires without delivery and permits retry',()=>{
 for(const hz of [66,100]){
  const limit=12*hz;
  const c=createCourier(job.id,{express:true,hz});
  for(let tick=1;tick<=hz*2;tick++)c.observe(state(job.from,tick));
  assert.equal(c.result.remainingTicks,limit);
  const pickup=hz*2+1;
  assert.equal(c.observe(state(job.from,pickup),true).status,'carrying');
  assert.equal(c.observe(state(job.to,pickup),true).elapsedTicks,0); // duplicate frame
  for(let tick=1;tick<limit;tick++)c.observe(state(job.from,pickup+tick));
  assert.equal(c.result.remainingTicks,1);
  assert.equal(c.observe(state(job.to,pickup+limit),true).status,'complete');
  assert.equal(c.result.elapsedTicks,limit);
  assert.equal(c.observe(state(job.to,pickup+limit+1),true).elapsedTicks,limit);

  const late=createCourier(job.id,{express:true,hz});late.observe(state(job.from,1),true);
  for(let n=2;n<=limit+1;n++)late.observe(state(job.to,n,{contact:'AIR'}),true);
  assert.equal(late.result.status,'pickup');assert.equal(late.result.losses,1);
  assert.match(late.result.message,/expired/);
  assert.equal(late.observe(state(job.to,limit+2),true).status,'pickup');
  assert.equal(late.observe(state(job.from,limit+3),true).status,'carrying');
  assert.equal(late.result.remainingTicks,limit);
  late.observe(state(job.to,limit+4,{falls:1}),true);
  assert.equal(late.result.status,'pickup');assert.equal(late.result.losses,2);
 }
});
test('express bests are local, pace/identity/job/rate scoped and never replace faster records',()=>{
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 const id={key:'tekkshot1-0000000000000001',hz:66},other={key:'tekkshot1-0000000000000002',hz:66};
 const result={status:'complete',express:true,id:job.id,hz:66,elapsedTicks:330};
 assert.equal(recordCourierExpress(storage,id,result),'saved');
 assert.equal(recordCourierExpress(storage,id,{...result,elapsedTicks:331}),'retained');
 assert.equal(recordCourierExpress(storage,id,{...result,elapsedTicks:329}),'saved');
 assert.equal(courierExpressBest(storage,id,job.id).ticks,329);
 assert.equal(courierExpressBest(storage,other,job.id),null);
 assert.equal(courierExpressBest(storage,{...id,hz:100},job.id),null);
 assert.equal(courierExpressBest(storage,id,COURIER_JOBS[1].id),null);
 assert.equal(recordCourierExpress(storage,id,{...result,express:false}),'invalid');
 assert.equal(recordCourierExpress(storage,id,{...result,elapsedTicks:12*66+1}),'invalid');
 assert.equal(recordCourierExpress(storage,id,{...result,status:'pickup'}),'invalid');
 assert.equal(recordCourierExpress(null,id,result),'unavailable');
 assert.deepEqual(courierCompleted(storage,id.key.slice(-16)),[]);
});
test('express delivery follows actual crossdeck simulation at both rates with identical motion to normal pace',()=>{
 for(const hz of [66,100]){
  const sim=createSimulation(city,{hz,tekkshotProfile:TEKKSHOT_DEFAULT,launch:0});
  const c=createCourier(job.id,{express:true,hz}), normal=createCourier(job.id,{hz});
  sim.setState({position:[-335,76.01,390],velocity:[0,0,0]});
  const observe=(input,interact=false)=>{const state=sim.step(input),before=JSON.stringify(state);c.observe(state,interact);normal.observe(state,interact);assert.equal(JSON.stringify(state),before);};
  for(let n=0;n<12;n++)observe({},true);
  assert.equal(c.result.status,'carrying');
  for(const [x,z] of [[-200,390],[-80,390],[30,398],[220,415],[470,430]]){
   let n=0;
   for(;n<12*hz;n++){
    const [px,,pz]=sim.state.position,dx=x-px,dz=z-pz;
    if(Math.hypot(dx,dz)<20)break;
    observe({forward:1,yaw:Math.atan2(-dx,-dz)});
   }
   assert.ok(n<12*hz);
  }
  for(let n=0;n<2*hz&&c.result.status!=='complete';n++)observe({},true);
  assert.equal(c.result.status,'complete',JSON.stringify(c.result));
  assert.equal(normal.result.status,'complete');
  assert.equal(c.result.losses,0);assert.equal(sim.state.falls,0);
  assert.ok(c.result.elapsedTicks/hz<12);
  console.log('Express crossdeck',hz,'Hz',c.result.elapsedTicks,'ticks',c.result.elapsedTicks/hz,'seconds');
 }
});
