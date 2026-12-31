import {test} from 'node:test';
import assert from 'node:assert/strict';
import {COURIER_JOBS,createCourier,courierCompleted,saveCourierCompletion} from './tekkshot-courier.mjs';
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
