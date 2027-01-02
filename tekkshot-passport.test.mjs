import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PASSPORT_LANDMARKS,createPassport,readPassport,savePassport,PASSPORT_STORAGE} from './tekkshot-passport.mjs';
import {city} from './tekkshot-city.mjs';
import {createSimulation} from './simulation.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
import {tekkshotIdentity} from './tekkshot-replay.mjs';
const state=(m,tick=1,patch={})=>({tick,falls:0,teleports:0,contact:'GROUND',position:[m.floor[0],m.floor[1]+16,m.floor[2]],tekkshotHalfHeight:16,metrics:{budgetHits:0},...patch});
const storage=()=>{let map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};};
test('five different floors can be collected in any order, one stamp per visit',()=>{
 const p=createPassport();const order=[...PASSPORT_LANDMARKS].reverse();
 order.forEach((m,i)=>{
  const r=p.observe(state(m,i+1));assert.equal(r.visited.length,i+1);assert.equal(r.recent,m.id);
  assert.deepEqual(p.observe(state(m,i+1)),r);
 });assert.equal(p.result.complete,true);
});
test('wrong height, overflight, far position, invalid and recovery ticks do not count',()=>{
 const m=PASSPORT_LANDMARKS[0],p=createPassport();
 for(const [i,patch] of [
 {position:[m.floor[0],16,m.floor[2]]},{contact:'AIR'},{position:[m.floor[0]+m.radius+1,m.floor[1]+16,m.floor[2]]},
 {invalid:true},{metrics:{budgetHits:1}},{falls:1},{falls:1,teleports:1}
 ].entries())assert.deepEqual(p.observe(state(m,i+1,patch)).visited,[]);
 assert.deepEqual(p.observe(state(m,9,{falls:1,teleports:1})).visited,[]);
 assert.deepEqual(p.observe(state(m,10,{falls:1,teleports:1,tekkshotHalfHeight:8,position:[m.floor[0],m.floor[1]+8,m.floor[2]]})).visited,[m.id]);
});
test('exact scene persistence, validated ids, merged saves, blocked storage, reset',()=>{
 const s=storage(),a='0000000000000001',b='0000000000000002';
 assert.equal(savePassport(s,a,['relay']),true);assert.equal(savePassport(s,a,['cargo']),true);
 assert.deepEqual(readPassport(s,a),['cargo','relay']);assert.deepEqual(readPassport(s,b),[]);
 assert.deepEqual(createPassport(readPassport(s,a)).result.visited,['cargo','relay']);
 assert.equal(savePassport(s,a,['relay','relay']),false);assert.equal(savePassport(s,a,['unknown']),false);
 s.setItem(PASSPORT_STORAGE,JSON.stringify([{sceneHash:a,visited:['fake']}]));
 assert.deepEqual(readPassport(s,a),[]);assert.equal(savePassport(null,a,['cargo']),false);
});
test('exact city has actual grounded support at all passport locations, independently of stance/rate',()=>{
 for(const hz of [66,100])for(const m of PASSPORT_LANDMARKS){
  const sim=createSimulation(city,{hz,launch:0,tekkshotProfile:TEKKSHOT_DEFAULT});
  sim.setState({position:[m.floor[0],m.floor[1]+16.01,m.floor[2]],velocity:[0,0,0]});
  const p=createPassport();for(let i=0;i<12;i++)p.observe(sim.step({}));
  assert.ok(p.result.visited.includes(m.id),JSON.stringify({hz,id:m.id,position:sim.state.position,contact:sim.state.contact}));
  assert.equal(sim.state.falls,0);
 }
 const a=createSimulation(city,{hz:66,tekkshotProfile:TEKKSHOT_DEFAULT}),b=createSimulation(city,{hz:100,tekkshotProfile:TEKKSHOT_DEFAULT});
 assert.equal(tekkshotIdentity(city,a.settings).sceneHash,tekkshotIdentity(city,b.settings).sceneHash);
});
