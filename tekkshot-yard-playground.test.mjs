import test from 'node:test';
import assert from 'node:assert/strict';
import {yard,legacyYard} from './tekkshot-yard.mjs';
import {PLAYGROUND_SPEC,buildSwitchyardPlayground} from './tekkshot-yard-playground.mjs';
import {createSimulation,compileCollisionWorld} from './simulation.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
import {createTekkshotRun} from './tekkshot-replay.mjs';

const profile={...TEKKSHOT_DEFAULT,unifiedStance:true};
const ids=['near-west','near-east','west-low','east-low','west-high','east-high','south-west','south-east'];
const oldIdentity={66:'tekkshot1-41cf92aebf53bd4a',100:'tekkshot1-4363f17d5fb683d9'};
const make=(hz,scene=yard)=>createSimulation(scene,{hz,trace:true,tekkshotProfile:profile});
const safe=s=>{assert.equal(s.invalid,false);assert.equal(s.falls,0);assert.equal(s.teleports,0);assert.equal(s.metrics.budgetHits,0);};
const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
test('historical yard preserved, 12 physical surf banks and 8 inert launch descriptors',()=>{
 assert.deepEqual(yard.objects.slice(0,legacyYard.objects.length),legacyYard.objects);
 assert.deepEqual(buildSwitchyardPlayground(),buildSwitchyardPlayground());
 assert.equal(new Set(yard.objects.map(o=>o.id)).size,yard.objects.length);
 const world=compileCollisionWorld(yard),old=compileCollisionWorld(legacyYard);
 assert.deepEqual(world.records.filter(r=>!r.object.id.startsWith('pg-')),old.records);
 assert.equal(world.triggers.length,old.triggers.length);
 const banks=world.records.filter(r=>r.object.id.startsWith('pg-bank'));
 assert.equal(banks.length,72);
 for(const bank of PLAYGROUND_SPEC.banks){
  const prefix='pg-bank-'+bank[0]+'-panel-';
  const rows=banks.filter(r=>r.object.id.startsWith(prefix));
  assert.equal(rows.length,6);
  for(const r of rows){assert.equal(r.type,'triangle');assert.equal(r.object.surface,'surf');assert.ok(r.n[1]>.55&&r.n[1]<.7);}
 }
 assert.deepEqual(yard.launchPads.map(p=>p.id),ids.map(id=>'pg-launch-'+id));
 for(const p of yard.launchPads){
  assert.ok(p.pos.every(Number.isFinite)&&p.pos[1]===16);
  assert.ok(Math.abs(Math.hypot(...p.direction)-1)<1e-12);
  assert.ok(p.direction[1]>0&&p.radius>=42&&p.speed>=620);
  assert.equal(yard.objects.filter(o=>o.id.startsWith(p.id+'-ring-')).length,8);
  assert.ok(yard.objects.some(o=>o.id===p.id+'-arrow'));
  assert.ok(!world.records.some(r=>r.object.id.startsWith(p.id)));
  for(const p2 of yard.launchPads)if(p2!==p)assert.ok(distance(p.pos,p2.pos)>p.radius+p2.radius);
 }
 for(const hz of [66,100])assert.equal(createTekkshotRun(legacyYard,{hz,launch:0,tekkshotProfile:TEKKSHOT_DEFAULT}).identity.key,oldIdentity[hz]);
 const duplicate={...PLAYGROUND_SPEC,pads:[...PLAYGROUND_SPEC.pads,PLAYGROUND_SPEC.pads[0]]};
 assert.throws(()=>buildSwitchyardPlayground(duplicate),/Duplicate/);
 assert.throws(()=>buildSwitchyardPlayground({...PLAYGROUND_SPEC,version:0}),/Invalid/);
});
function move(s,[x,z]){
 const hz=s.state.hz;
 for(let i=0;i<hz*18;i++){
  const dx=x-s.state.position[0],dz=z-s.state.position[2],d=Math.hypot(dx,dz);
  if(d<7)break;
  s.step({forward:Math.min(1,d/45),yaw:Math.atan2(-dx,-dz)});safe(s.state);
 }
 for(let i=0;i<Math.ceil(hz*.65);i++)s.step({});
 assert.ok(Math.hypot(x-s.state.position[0],z-s.state.position[2])<7);
 assert.equal(s.state.contact,'GROUND');safe(s.state);
}
for(const hz of [66,100]){
 test(hz+' Hz all eight pads reachable from original spawn without launching',()=>{
  for(const p of yard.launchPads){
   const s=make(hz);
   for(const w of [[0,650],[p.pos[0],650],[p.pos[0],p.pos[2]]])move(s,w);
   assert.ok(distance(s.state.position,p.pos)<p.radius);
   assert.equal(s.state.contact,'GROUND');
   assert.ok(Math.abs(s.state.position[1]-16)<.02);assert.ok(Math.abs(s.state.velocity[1])<20);safe(s.state);
  }
 });
 // Inject only the authored starting vectors to isolate geometry paths.
 // This is deliberately NOT evidence of the (separately implemented) E handler.
 test(hz+' Hz all eight authored arcs meet actual target surf collision and return to grade',()=>{
  const witness=[];
  for(const p of yard.launchPads){
   const s=make(hz),target=p.id.replace('launch','bank');
   s.setState({position:p.pos,velocity:p.direction.map(x=>p.speed*x),contact:'AIR'});
   let surf=0,first=null,land=null,maxY=0;
   for(let i=0;i<hz*4;i++){
    s.step({});safe(s.state);maxY=Math.max(maxY,s.state.position[1]);
    first??=s.state.trace.contacts[0]?.id??null;
    if(s.state.contact==='SURF')surf++;
    if(s.state.contact==='GROUND'&&land===null)land=s.state.tick;
    assert.ok(Math.abs(s.state.position[0])<2450&&Math.abs(s.state.position[2])<3450);
   }
   assert.ok(first?.startsWith(target+'-panel-'),first);
   assert.ok(surf>10);assert.ok(land!==null);assert.equal(s.state.contact,'GROUND');
   assert.ok(Math.abs(s.state.position[1]-16)<.02);
   witness.push({id:p.id,surf,land,maxY:Math.round(maxY)});
  }
  console.log(JSON.stringify({hz,witness}));
 });
 test(hz+' Hz original center lane dynamics unchanged at high approach speed',()=>{
  const a=make(hz),b=make(hz,legacyYard);
  for(const s of [a,b])s.setState({position:[0,16.01,300],velocity:[0,0,1400],contact:'GROUND'});
  for(let i=0;i<hz*2;i++){
   for(const s of [a,b]){s.step({});safe(s.state);}
   assert.deepEqual(a.state.position,b.state.position);
   assert.deepEqual(a.state.velocity,b.state.velocity);
   assert.equal(a.state.contact,b.state.contact);
  }
 });
}
