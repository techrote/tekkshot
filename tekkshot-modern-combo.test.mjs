import test from 'node:test';
import assert from 'node:assert/strict';
import {createMovementCombo} from './tekkshot-combo.mjs';
import {createExhibition,EXHIBITION_STORAGE,exhibitionBest,recordExhibition} from './tekkshot-exhibition.mjs';
import {createTekkshotRun,prepareTekkshotPlayback} from './tekkshot-replay.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
import {TEKKSHOT_FLIGHT_DEFAULT} from './tekkshot-flight-systems.mjs';
import {yard} from './tekkshot-yard.mjs';
const profile={...TEKKSHOT_DEFAULT,flightSuite:TEKKSHOT_FLIGHT_DEFAULT};
for(const hz of [66,100])test(hz+' Hz: actual accepted launch pad and simultaneous jets participate in style bank',()=>{
 const run=createTekkshotRun(yard,{hz,launch:0,tekkshotProfile:profile}),combo=createMovementCombo(hz,{flight:true}),exp=createExhibition(run.identity);
 let s=run.sim.state;
 const step=input=>{s=run.step(input);assert.equal(s.falls,0);assert.equal(s.teleports,0);assert.ok(!s.invalid);assert.equal(s.metrics.budgetHits,0);const r=combo.observe(s);assert.deepEqual(combo.observe(s),r);exp.observe(s,r);return r;};
 const move=(x,z)=>{for(let attempt=0;attempt<4;attempt++){for(let i=0;i<hz*18;i++){
  const dx=x-s.position[0],dz=z-s.position[2],d=Math.hypot(dx,dz);
  if(d<7)break;step({forward:Math.min(1,d/45),yaw:Math.atan2(-dx,-dz)});
 }for(let i=0;i<Math.ceil(hz*.65);i++)step({});if(Math.hypot(x-s.position[0],z-s.position[2])<45)break;}assert.equal(s.contact,'GROUND');assert.ok(Math.hypot(x-s.position[0],z-s.position[2])<45);};
 step({interact:true});assert.equal(combo.result.status,'Ready');
 for(let i=0;i<Math.ceil(hz*.25);i++)step({forwardJet:true});
 assert.equal(combo.result.total,0);assert.equal(combo.result.status,'Ready','ground jet cannot start or award a style chain');
 move(0,650);move(300,650);let r=step({interact:true});
 assert.equal(s.events.find(e=>e.type==='launch-pad')?.id,'pg-launch-near-east');
 assert.equal(r.status,'active','accepted launch pad starts a modern style chain');
 assert.deepEqual(r.styles,['Launch pad']);assert.equal(r.banked,0);
 const fuel={...s.tekkshotFlight};
 for(let i=0;i<Math.ceil(hz*.1);i++)r=step({forwardJet:true,jump:true,yaw:0});
 assert.ok(!r.styles.includes('Forward jet')&&!r.styles.includes('Vertical jet'),'subthreshold use does not count');
 for(let i=0;i<Math.ceil(hz*.25);i++)r=step({forwardJet:true,jump:true,yaw:0});
 assert.ok(fuel.forwardLeft-s.tekkshotFlight.forwardLeft>=.2);assert.ok(fuel.verticalLeft-s.tekkshotFlight.verticalLeft>=.2);
 assert.ok(r.styles.includes('Forward jet'));assert.ok(r.styles.includes('Vertical jet'));
 assert.equal(r.banked,0);assert.equal(exp.result.stage,0);
 for(let i=0;i<hz*8&&s.contact!=='GROUND';i++)r=step({});
 assert.equal(s.contact,'GROUND');assert.equal(r.status,'Banked');assert.equal(r.banked,1);assert.equal(exp.result.stage,1);
 assert.equal(new Set(r.lastReceipt.styles).size,r.lastReceipt.styles.length);
 assert.ok(r.lastReceipt.distance>=96);
 const replay=run.exportReplay(),watch=prepareTekkshotPlayback(JSON.stringify(replay),yard),check=createMovementCombo(hz,{flight:true});
 while(!watch.done)check.observe(watch.step());
 assert.equal(watch.final,replay.final);assert.deepEqual(check.result,r);
 console.log(JSON.stringify({hz,styles:r.lastReceipt.styles,points:r.lastBank,distance:r.lastReceipt.distance,final:replay.final,ticks:replay.ticks}));
});
test('actual spend, not a display action, awards each modern style once; cancellation and legacy boundaries',()=>{
 const combo=createMovementCombo(100,{flight:true}),legacy=createMovementCombo(100);let tick=0,falls=0,teleports=0,fuel=2;
 const step=(extra={})=>{const s={tick:++tick,falls,teleports,position:[tick*10,0,0],velocity:[100,-5,0],contact:'GROUND',events:[],metrics:{budgetHits:0},tekkshotFlight:{forwardLeft:fuel,verticalLeft:fuel},...extra};const r=combo.observe(s);legacy.observe(s);assert.deepEqual(combo.observe(s),r);return r;};
 step();step({contact:'AIR',events:[{type:'launch-pad',id:'pad',tick:tick+1}]});
 for(let i=0;i<25;i++)step({contact:'AIR',tekkshotAction:'forward-jet'}); // label alone, unchanged fuel
 assert.deepEqual(combo.result.styles,['Launch pad']);
 fuel-=.5;step({contact:'AIR'}); // impossible one-tick delta, no credit
 fuel=2;step({contact:'AIR'}); // refill, no credit
 for(let i=0;i<25;i++){fuel-=.01;step({contact:'AIR',tekkshotAction:'glide'});} // glide masks observed jet label
 assert.deepEqual([...combo.result.styles].sort(),['Launch pad','Forward jet','Vertical jet','Glide'].sort());
 const points=combo.result.points;
 for(let i=0;i<25;i++){fuel-=.01;step({contact:'AIR',tekkshotAction:'glide'});}
 assert.equal(combo.result.points,points,'held/repeated styles earn no second award');
 falls++;step();assert.equal(combo.result.status,'Chain lost');assert.equal(combo.result.total,0);
 assert.equal(legacy.result.total,0);assert.equal(legacy.result.banked,0);assert.ok(!legacy.result.styles.includes('Launch pad'));
 step({contact:'AIR',tekkshotAction:'forward-jet'});assert.equal(combo.result.total,0,'no chain after recovery without a new accepted launch');
});
test('modern style bests never compare with earlier or legacy score records',()=>{
 const identity={key:'tekkshot1-0123456789abcdef',hz:100,profile};let writes=new Map();
 const storage={getItem:k=>writes.get(k)??null,setItem:(k,v)=>writes.set(k,v)};
 writes.set(EXHIBITION_STORAGE,JSON.stringify([{key:identity.key,hz:100,ticks:32,points:999}]));
 assert.equal(exhibitionBest(storage,identity),null);
 const result={status:'complete',stage:3,ticks:100,points:800};
 assert.equal(recordExhibition(storage,identity,result),'saved');assert.equal(exhibitionBest(storage,identity).points,800);
 assert.equal(exhibitionBest(storage,{...identity,profile:TEKKSHOT_DEFAULT}).points,999);
 assert.equal(recordExhibition(storage,identity,result),'retained');
 assert.equal(JSON.parse(writes.get(EXHIBITION_STORAGE))[0].points,999);
});
