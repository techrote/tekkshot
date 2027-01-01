import {test} from 'node:test';
import assert from 'node:assert/strict';
import {COURIER_JOBS,createCourier,courierCompleted,saveCourierCompletion,courierExpressBest,recordCourierExpress} from './tekkshot-courier.mjs';
import {createSimulation} from './simulation.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
import {city} from './tekkshot-city.mjs';
const job=()=>COURIER_JOBS.find(j=>j.id==='roundtrip-relay');
const point=(m,tick,patch={})=>({tick,falls:0,teleports:0,contact:'GROUND',position:[m.floor[0],m.floor[1]+16,m.floor[2]],tekkshotHalfHeight:16,metrics:{budgetHits:0},...patch});
for(const hz of [66,100]){
 test(hz+' Hz roundtrip requires four separate grounded interactions; final tick only completes',()=>{
  const j=job();assert.ok(j);const a=j.legs[0].from,b=j.legs[0].to,c=createCourier(j.id,{hz});
  assert.equal(c.observe(point(b,1),true).status,'pickup');
  assert.equal(c.observe(point(a,2),true).status,'carrying');
  assert.equal(c.observe(point(b,3,{contact:'AIR'}),true).status,'carrying');
  const arrived=c.observe(point(b,4),true);assert.equal(arrived.status,'pickup');assert.equal(arrived.leg,2);assert.equal(arrived.target.id,b.id);
  assert.equal(c.observe(point(b,4),true).status,'pickup');
  assert.equal(c.observe(point(a,5),true).status,'pickup');
  assert.equal(c.observe(point(b,6),true).status,'carrying');
  assert.equal(c.observe(point(a,7),true).status,'complete');
  assert.equal(c.result.leg,2);assert.equal(c.result.legs,2);
 });
 test(hz+' Hz roundtrip clock includes handoff and interruption/expiry restarts all legs',()=>{
  const j=job(),a=j.legs[0].from,b=j.legs[0].to,c=createCourier(j.id,{hz,express:true});
  c.observe(point(a,1),true);c.observe(point(b,2),true);
  assert.equal(c.result.elapsedTicks,1);
  for(let n=3;n<=hz+2;n++)c.observe(point(b,n));
  assert.equal(c.result.elapsedTicks,hz+1);assert.equal(c.result.leg,2);
  c.observe(point(b,hz+3),true);
  assert.equal(c.result.elapsedTicks,hz+2);
  const fault=c.observe(point(a,hz+4,{falls:1}),true);
  assert.equal(fault.leg,1);assert.equal(fault.status,'pickup');assert.equal(fault.losses,1);assert.equal(fault.elapsedTicks,0);
  const late=createCourier(j.id,{hz,express:true});
  const limit=late.result.remainingTicks;
  late.observe(point(a,1),true);late.observe(point(b,2),true);
  for(let n=3;n<=limit+1;n++)late.observe(point(b,n));
  assert.equal(late.result.leg,1);assert.equal(late.result.status,'pickup');assert.equal(late.result.losses,1);
 });
 test(hz+' Hz actual native crossdeck roundtrip with no post-setup state injection',()=>{
  const j=job(),sim=createSimulation(city,{hz,tekkshotProfile:TEKKSHOT_DEFAULT,launch:0}),c=createCourier(j.id,{hz,express:true});
  sim.setState({position:[-335,76.01,390],velocity:[0,0,0]});
  const tick=(input={},interact=false)=>{const s=sim.step(input),before=JSON.stringify(s);c.observe(s,interact);assert.equal(JSON.stringify(s),before);};
  const near=(x,z,tolerance=12)=>{let n=0;for(;n<hz*15;n++){const [px,,pz]=sim.state.position,dx=x-px,dz=z-pz;if(Math.hypot(dx,dz)<tolerance)break;tick({forward:1,yaw:Math.atan2(-dx,-dz)});}assert.ok(n<hz*15,JSON.stringify({hz,x,z,p:sim.state.position}));};
  const settle=()=>{for(let n=0;n<hz*1;n++)tick();};
  const interact=()=>tick({},true);
  for(let n=0;n<12;n++)tick();interact();assert.equal(c.result.status,'carrying');
  for(const [x,z] of [[-200,390],[-80,390],[30,398],[220,415],[505,430]])near(x,z);
  settle();near(515,430,10);interact();assert.equal(c.result.leg,2,JSON.stringify({p:sim.state.position,r:c.result}));
  interact();assert.equal(c.result.status,'carrying');assert.equal(c.result.target.id,'cargo');
  // Return by the original west grade approach, climb the actual western ramp.
  for(const [x,z] of [[220,415],[30,398],[-200,390],[-500,390],[-845,390],[-700,390],[-335,390]])near(x,z);
  settle();near(-335,390,10);interact();
  assert.equal(c.result.status,'complete',JSON.stringify({p:sim.state.position,r:c.result}));
  assert.equal(c.result.losses,0);assert.equal(sim.state.falls,0);assert.ok(c.result.elapsedTicks/hz<36);
  const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)},identity={key:'tekkshot1-0000000000000001',hz};
  assert.equal(recordCourierExpress(storage,identity,c.result),'saved');assert.equal(courierExpressBest(storage,identity,j.id).ticks,c.result.elapsedTicks);assert.deepEqual(courierCompleted(storage,'0000000000000001'),[]);
  console.log('Roundtrip actual',hz,'Hz',c.result.elapsedTicks,'ticks',c.result.elapsedTicks/hz,'seconds');
 });
}

test('roundtrip records remain separate from individual jobs and exact limit final delivery is accepted',()=>{
 const j=job(),a=j.legs[0].from,b=j.legs[0].to,hz=66,c=createCourier(j.id,{hz,express:true}),limit=c.result.remainingTicks;
 c.observe(point(a,1),true);c.observe(point(b,2),true);c.observe(point(b,3),true);
 for(let n=4;n<=limit;n++)c.observe(point(b,n));
 assert.equal(c.result.remainingTicks,1);
 assert.equal(c.observe(point(a,limit+1),true).status,'complete');
 assert.equal(c.result.elapsedTicks,limit);
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)},identity={key:'tekkshot1-0000000000000001',hz};
 assert.equal(saveCourierCompletion(storage,'0000000000000001',j.id),true);
 assert.deepEqual(courierCompleted(storage,'0000000000000001'),[j.id]);
 assert.equal(recordCourierExpress(storage,identity,c.result),'saved');
 assert.equal(courierExpressBest(storage,identity,j.legs[0].id),null);
 assert.equal(courierExpressBest(storage,identity,j.id).ticks,limit);
 assert.equal(recordCourierExpress(storage,identity,{...c.result,elapsedTicks:limit+1}),'invalid');
});
