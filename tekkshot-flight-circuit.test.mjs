import test from 'node:test';
import assert from 'node:assert/strict';
import {createFlightCircuit,FLIGHT_CIRCUIT_STORAGE,flightCircuitBest,recordFlightCircuit,readFlightCircuitRecords} from './tekkshot-flight-circuit.mjs';
import {createTekkshotRun,prepareTekkshotPlayback} from './tekkshot-replay.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
import {TEKKSHOT_FLIGHT_DEFAULT} from './tekkshot-flight-systems.mjs';
import {yard} from './tekkshot-yard.mjs';
const profile={...TEKKSHOT_DEFAULT,flightSuite:TEKKSHOT_FLIGHT_DEFAULT}, safe=s=>{assert.equal(s.falls,0);assert.equal(s.teleports,0);assert.ok(!s.invalid);assert.equal(s.metrics.budgetHits,0);};
for(const hz of [66,100])test(hz+' Hz actual playable three-card flight circuit and independent replay',()=>{
 const run=createTekkshotRun(yard,{hz,launch:0,tekkshotProfile:profile}),c=createFlightCircuit(run.identity);
 let s=run.sim.state;
 const step=i=>{s=run.step(i);safe(s);const r=c.observe(s);assert.deepEqual(c.observe(s),r,'duplicate frames never count');return r;};
 const move=(x,z)=>{for(let attempt=0;attempt<4;attempt++){for(let i=0;i<hz*18;i++){
  const dx=x-s.position[0],dz=z-s.position[2],d=Math.hypot(dx,dz);
  if(d<7)break;step({forward:Math.min(1,d/45),yaw:Math.atan2(-dx,-dz)});
 }for(let i=0;i<Math.ceil(hz*.65);i++)step({});if(Math.hypot(x-s.position[0],z-s.position[2])<45)break;}assert.equal(s.contact,'GROUND');assert.ok(Math.hypot(x-s.position[0],z-s.position[2])<45);};
 const land=(max=5)=>{for(let i=0;i<hz*max&&s.contact!=='GROUND';i++)step({});assert.equal(s.contact,'GROUND');};
 // Fresh remote E and an ordinary jump don't earn the first pad card.
 step({interact:true});assert.ok(!s.events.some(e=>e.type==='launch-pad'));step({jump:true});land();assert.equal(c.result.stage,0);
 move(0,650);move(300,650);step({interact:true});
 assert.equal(s.events.find(e=>e.type==='launch-pad')?.id,'pg-launch-near-east');
 assert.equal(c.result.stage,0,'activation alone does not qualify');
 land();assert.equal(c.result.stage,1);
 // Grounded use and one-axis flight cannot satisfy the two-jet card.
 move(0,300);for(let i=0;i<Math.ceil(hz*.3);i++)step({forwardJet:true});assert.equal(c.result.stage,1);
 step({jump:true,yaw:0});for(let i=0;i<Math.ceil(hz*.3);i++)step({jump:true,yaw:0});land();assert.equal(c.result.stage,1);
 move(0,300);step({jump:true,yaw:0});for(let i=0;i<Math.ceil(hz*.3);i++)step({jump:true,forwardJet:true,yaw:0});
 assert.equal(c.result.stage,1);assert.ok(c.result.forward>=.20&&c.result.vertical>=.20);land();
 assert.equal(c.result.stage,2);
 // A conventional drop and a chute held only on ascent are not gentle chute landings.
 move(0,300);step({jump:true,yaw:0});for(let i=0;i<hz*3&&s.contact!=='GROUND';i++)step(s.velocity[1]>0?{glide:true}:{});assert.equal(s.contact,'GROUND');assert.equal(c.result.stage,2);
 move(0,300);step({jump:true,yaw:0});for(let i=0;i<hz*20&&c.result.stage<3;i++)step(s.velocity[1]<0?{glide:true}:{});
 const r=c.result;assert.equal(r.status,'complete');assert.equal(r.stage,3);assert.equal(s.contact,'GROUND');
 assert.equal(r.earned[0].pad,'pg-launch-near-east');assert.ok(r.earned[0].distance>=48);
 assert.ok(r.earned[1].forward>=.20&&r.earned[1].vertical>=.20&&r.earned[1].distance>=48);
 assert.ok(r.earned[2].chute>=.35);assert.ok(r.earned[2].landingVy>=-TEKKSHOT_FLIGHT_DEFAULT.glideFallSpeed-5);
 assert.equal(new Set(r.earned.map(e=>e.tick)).size,3);
 for(let i=0;i<hz;i++)step({});assert.deepEqual(c.result,r,'finished record freezes');
 const replay=run.exportReplay(),check=prepareTekkshotPlayback(JSON.stringify(replay),yard);
 const c2=createFlightCircuit(check.identity);while(!check.done)c2.observe(check.step());assert.deepEqual(c2.result,r);assert.equal(check.final,replay.final);
 const stored=new Map(),storage={getItem:k=>stored.get(k)??null,setItem:(k,v)=>stored.set(k,v)};
 assert.equal(recordFlightCircuit(storage,run.identity,r),'saved');assert.equal(recordFlightCircuit(storage,run.identity,r),'retained');
 assert.equal(flightCircuitBest(storage,run.identity).ticks,r.ticks);assert.equal(flightCircuitBest(storage,{...run.identity,key:'tekkshot1-0000000000000000'}),null);
 assert.equal(recordFlightCircuit(storage,run.identity,{...r,status:'running'}),'invalid');assert.equal(flightCircuitBest(storage,{...run.identity,profile:TEKKSHOT_DEFAULT}),null);
 console.log(JSON.stringify({hz,ticks:r.ticks,cards:r.earned,replay:replay.final}));
});
test('observer refuses lost flights and skipped ticks; one flight cannot earn multiple cards',()=>{
 const identity={key:'tekkshot1-0123456789abcdef',hz:100,profile};const c=createFlightCircuit(identity);
 let tick=0,falls=0,teleports=0;
 const s=(extra={})=>c.observe({tick:++tick,falls,teleports,contact:'GROUND',position:[0,16,0],velocity:[0,0,0],events:[],metrics:{budgetHits:0},tekkshotFlight:{forwardLeft:3,verticalLeft:3},...extra});
 s();s({contact:'AIR',velocity:[100,200,0],events:[{type:'launch-pad',tick:tick+1,id:'pad'}]});
 for(let i=0;i<40;i++)s({contact:'AIR',position:[120,40,0],velocity:[100,-22,0],tekkshotAction:'glide',tekkshotFlight:{forwardLeft:3-i/100,verticalLeft:3-i/100}});
 falls++;s();assert.equal(c.result.stage,0);assert.equal(c.result.notice,'Flight lost; cards retained');
 s({contact:'AIR',events:[{type:'launch-pad',tick:tick+1,id:'pad'}]});
 for(let i=0;i<40;i++)s({contact:'AIR',position:[120,40,0],velocity:[100,-22,0],tekkshotAction:'glide',tekkshotFlight:{forwardLeft:3-i/100,verticalLeft:3-i/100}});
 s({position:[120,16,0]});assert.equal(c.result.stage,1,'one flight earns just one card');
 teleports++;s();assert.equal(c.result.stage,1);
 assert.equal(c.observe({tick:tick+2}).status,'interrupted');
 assert.throws(()=>createFlightCircuit({...identity,profile:TEKKSHOT_DEFAULT}));
 let raw='[{"key":"tekkshot1-0123456789abcdef","hz":100,"ticks":100},{"key":"tekkshot1-0123456789abcdef","hz":100,"ticks":200}]';
 const storage={getItem:k=>{assert.equal(k,FLIGHT_CIRCUIT_STORAGE);return raw;}};assert.deepEqual(readFlightCircuitRecords(storage),[]);
 assert.equal(recordFlightCircuit({getItem(){throw Error('disabled');},setItem(){throw Error('disabled');}},identity,{status:'complete',stage:3,ticks:100,earned:[1,2,3]}),'unavailable');
});
