import test from 'node:test';
import assert from 'node:assert/strict';
import {createMovementCombo} from './tekkshot-combo.mjs';
import {createTekkshotRun,prepareTekkshotPlayback} from './tekkshot-replay.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
import {yard} from './tekkshot-yard.mjs';
for(const hz of [66,100]){
 test(hz+' Hz live accepted bullet, rocket and glide bank only on landing; unchanged replay',()=>{
  const run=createTekkshotRun(yard,{hz,launch:0,tekkshotProfile:TEKKSHOT_DEFAULT}),combo=createMovementCombo(hz);
  let s;const step=i=>{s=run.step(i);return combo.observe(s);};
  for(let i=0;i<hz/2;i++)step({forward:1});
  step({forward:1,ctrl:true});
  let r=step({forward:1,ctrl:true,jump:true,pitch:.65});
  assert.ok(r.styles.includes('Bullet jump'));assert.equal(r.banked,0);
  for(let i=0;i<hz/4;i++)step({});
  r=step({rocket:true,pitch:.5});assert.ok(r.styles.includes('Rocket'));assert.equal(r.banked,0);
  for(let i=0;i<hz*5&&combo.result.status==='active';i++)r=step({glide:true});
  assert.equal(r.status,'Banked');assert.ok(r.total>=360);assert.equal(r.banked,1);assert.equal(s.contact,'GROUND');assert.equal(s.falls,0);
  const result=combo.result;assert.deepEqual(combo.observe(s),result);
  const replay=run.exportReplay();assert.equal(prepareTekkshotPlayback(JSON.stringify(replay),yard).final,replay.final);
 });
 test(hz+' Hz grounded key action, duplicate ticks, insufficient travel, and recovery cannot yield points',()=>{
  const combo=createMovementCombo(hz);let tick=0,falls=0,teleports=0;
  const observe=(extra={})=>combo.observe({tick:++tick,position:[0,0,0],velocity:[0,0,0],contact:'GROUND',events:[],falls,teleports,invalid:false,metrics:{budgetHits:0},...extra});
  for(let i=0;i<hz;i++)observe({tekkshotAction:'glide'});
  assert.equal(combo.result.total,0);
  let next=tick+1;observe({contact:'AIR',events:[{tick:next,type:'jump',technique:'bullet-jump'},{tick:next,type:'rocket',thrust:120}]});
  for(let i=0;i<hz;i++)observe({contact:'AIR',tekkshotAction:'glide'});
  assert.deepEqual(combo.result.styles,['Bullet jump','Rocket','Glide']);
  observe();assert.equal(combo.result.status,'No award');assert.equal(combo.result.total,0);
  next=tick+1;observe({contact:'AIR',events:[{tick:next,type:'jump',technique:'bullet-jump'}]});
  observe({contact:'AIR',position:[300,0,0],events:[{tick:tick+1,type:'rocket',thrust:120}]});falls++;
  observe({position:[300,0,0]});assert.equal(combo.result.status,'Chain lost');assert.equal(combo.result.total,0);
  next=tick+1;observe({contact:'AIR',events:[{tick:next,type:'jump',technique:'bullet-jump'}]});
  teleports++;observe({position:[900,0,0]});assert.equal(combo.result.status,'Chain lost');
 });
}
