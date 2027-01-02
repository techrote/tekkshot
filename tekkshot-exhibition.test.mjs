import test from 'node:test';
import assert from 'node:assert/strict';
import {createExhibition,EXHIBITION_STORAGE,exhibitionBest,readExhibitionRecords,recordExhibition} from './tekkshot-exhibition.mjs';
import {createMovementCombo} from './tekkshot-combo.mjs';
import {createTekkshotRun,prepareTekkshotPlayback} from './tekkshot-replay.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
import {yard} from './tekkshot-yard.mjs';

for(const hz of [66,100])test(hz+' Hz: three separate live banks complete an exhibition in one continuous simulation',()=>{
 const run=createTekkshotRun(yard,{hz,launch:0,tekkshotProfile:TEKKSHOT_DEFAULT}),combo=createMovementCombo(hz),exp=createExhibition(run.identity);
 let s;
 const step=i=>{s=run.step(i);return exp.observe(s,combo.observe(s));};
 for(let k=0;k<3;k++){
  const yaw=k===2?Math.PI/2:0;
  for(let i=0;i<hz/2;i++)step({forward:1,yaw,pitch:.65});
  step({forward:1,ctrl:true,yaw,pitch:.65});step({forward:1,ctrl:true,jump:true,yaw,pitch:.65});
  assert.equal(exp.result.stage,k,'jump is not a bank');
  for(let i=0;i<hz/4;i++)step({yaw,pitch:.5});
  step({rocket:true,yaw,pitch:.5});
  for(let i=0;i<hz*5&&combo.result.status==='active';i++)step({glide:true,yaw,pitch:.5});
  assert.equal(s.contact,'GROUND');assert.equal(s.falls,0);assert.equal(s.teleports,0);assert.equal(exp.result.stage,k+1);
 }
 const r=exp.result;assert.equal(r.status,'complete');assert.equal(r.earned.length,3);
 assert.ok(r.earned[2].distance>=220);assert.equal(new Set(r.earned.map(x=>x.tick)).size,3);
 assert.equal(r.points,r.earned.reduce((sum,e)=>sum+e.points,0));assert.deepEqual(exp.observe(s,combo.result),r);
 for(let i=0;i<hz;i++)step({});assert.deepEqual(exp.result,r,'completion freezes the record');
 let replay=run.exportReplay();assert.equal(prepareTekkshotPlayback(JSON.stringify(replay),yard).final,replay.final);
 let stored=new Map(),storage={getItem:k=>stored.get(k)??null,setItem:(k,v)=>stored.set(k,v)};
 assert.equal(recordExhibition(storage,run.identity,r),'saved');assert.equal(recordExhibition(storage,run.identity,r),'retained');
 assert.equal(exhibitionBest(storage,run.identity).points,r.points);
 assert.equal(exhibitionBest(storage,{...run.identity,key:'tekkshot1-0000000000000000'}),null);
 assert.equal(exhibitionBest(storage,{...run.identity,hz:hz===66?100:66}),null);
 assert.equal(recordExhibition(storage,run.identity,{...r,status:'running'}),'invalid');
});

test('one bank cannot complete multiple cards; unqualified banks and falls do not advance; duplicate ticks do not advance',()=>{
 let tick=0,falls=0;
 const exp=createExhibition({key:'tekkshot1-0123456789abcdef',hz:66}),combo=createMovementCombo(66);
 const step=(extra={})=>{const s={tick:++tick,position:[0,0,0],velocity:[0,0,0],contact:'GROUND',events:[],falls,teleports:0,invalid:false,metrics:{budgetHits:0},...extra};const r=combo.observe(s);const p=exp.observe(s,r);assert.deepEqual(exp.observe(s,r),p);return p;};
 const bank=(distance,glide=false)=>{
  step({contact:'AIR',events:[{tick:tick+1,type:'jump',technique:'bullet-jump'},{tick:tick+1,type:'rocket',thrust:120}]});
  for(let i=0;i<12;i++)step({contact:'AIR',position:[distance,0,0],...(glide?{tekkshotAction:'glide'}:{})});
  return step({position:[distance,0,0]});
 };
 assert.equal(bank(350,true).stage,1,'single exceptional bank earns only first card');
 falls++;step();assert.equal(exp.result.stage,1,'recovery retains earned card');
 assert.equal(bank(400).stage,1,'two styles do not earn second card even when long');
 assert.equal(bank(110,true).stage,2);
 assert.equal(bank(110).stage,2,'third card requires distance');
 assert.equal(bank(240).stage,3);
 assert.equal(exp.result.earned.length,3);
 assert.equal(exp.result.status,'complete');
});

test('discontinuous observations and malformed records fail closed, no storage side effects',()=>{
 const identity={key:'tekkshot1-0123456789abcdef',hz:66};
 const e=createExhibition(identity),state={tick:2,contact:'GROUND'};
 assert.equal(e.observe(state,{banked:0}).status,'interrupted');
 assert.throws(()=>createExhibition({key:'classic',hz:66}));
 let text='[{"key":"tekkshot1-0123456789abcdef","hz":66,"ticks":5,"points":1},{"key":"tekkshot1-0123456789abcdef","hz":66,"ticks":7,"points":2}]',writes=0;
 const storage={getItem:k=>{assert.equal(k,EXHIBITION_STORAGE);return text},setItem:()=>{writes++;}};
 assert.deepEqual(readExhibitionRecords(storage),[]);
 assert.equal(recordExhibition(storage,identity,{status:'running',stage:1,ticks:10,points:300}),'invalid');
 assert.equal(writes,0);
 assert.equal(exhibitionBest({getItem(){throw Error('disabled');}},identity),null);
 assert.equal(recordExhibition({getItem(){throw Error('disabled')},setItem(){throw Error('disabled')}},identity,{status:'complete',stage:3,ticks:100,points:1500}),'unavailable');
});
