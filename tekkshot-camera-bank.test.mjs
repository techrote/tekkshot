import test from 'node:test';
import assert from 'node:assert/strict';
import {createCameraBank,MAX_BANK,loadBank,saveBank} from './tekkshot-camera-bank.mjs';
import {createTekkshotRun,prepareTekkshotPlayback} from './tekkshot-replay.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
import {TEKKSHOT_FLIGHT_DEFAULT} from './tekkshot-flight-systems.mjs';
import {yard} from './tekkshot-yard.mjs';
const frame=(tick,v,extra={})=>({tick,velocity:v,yaw:0,fall:0,teleports:0,events:[],...extra});
test('bank is opt-in, symmetric, bounded, independent from looking and vertical thrust',()=>{
 for(const enabled of [false,true])for(const sign of [-1,1]){
  const b=createCameraBank(enabled);b.reset(frame(0,[sign*200,0,0]));
  for(let i=1;i<=50;i++)b.advance(frame(i,[sign*(200+7*i),0,0]),100);
  assert.ok(Math.abs(b.sample())<=MAX_BANK);
  if(enabled)assert.ok(-sign*b.sample()>.9*MAX_BANK);else assert.equal(b.sample(),0);
  for(let i=51;i<=250;i++)b.advance(frame(i,[sign*550,100*i,0],{yaw:i*.1}),100);
  assert.ok(Math.abs(b.sample())<.00002);
 }
});
test('fixed tick response preserves exact rate equivalence; repeat, cut, collision and malformed samples',()=>{
 const seen=[];
 for(const hz of [66,100]){
  const b=createCameraBank(true);b.reset(frame(0,[200,0,0]));
  for(let i=1;i<=hz/2;i++)b.advance(frame(i,[200+i*650/hz,0,0]),hz);
  const v=b.sample();seen.push(v);assert.ok(-v>.97*MAX_BANK&&-v<=MAX_BANK);
  b.advance(frame(hz/2,[-6000,0,0]),hz);assert.equal(b.sample(),v);
  b.advance(frame(hz/2+1,[650,0,0],{metrics:{contactPlanes:2}}),hz);assert.ok(b.sample()>v);
  b.advance(frame(hz/2+2,[650,0,0],{events:[{type:'jump'}]}),hz);assert.equal(b.sample(),0);
  b.advance(frame(hz/2+8,[700,0,0]),hz);assert.equal(b.sample(),0);
  b.advance(frame(hz/2+9,[NaN,0,0]),hz);assert.equal(b.sample(),0);
 }
 assert.ok(Math.abs(seen[0]-seen[1])<1e-12);
});
test('local option survives reload; unavailable storage and malformed values safe',()=>{
 const map=new Map(),s={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
 assert.equal(loadBank(s),false);assert.equal(saveBank(s,true),true);assert.equal(loadBank(s),true);
 assert.equal(saveBank(s,false),true);assert.equal(loadBank(s),false);assert.equal(loadBank(null),false);assert.equal(saveBank(null,true),false);
});
for(const hz of [66,100])test(hz+' Hz actual strafe and bullet: camera bank is read-only and exact replay retained',()=>{
 const opts={hz,launch:0,tekkshotProfile:{...TEKKSHOT_DEFAULT,unifiedStance:true,flightSuite:TEKKSHOT_FLIGHT_DEFAULT}};
 const a=createTekkshotRun(yard,opts),b=createTekkshotRun(yard,opts),bank=createCameraBank(true);bank.reset(b.sim.state);
 let peak=0,launched=false;
 for(let i=0;i<hz*2;i++){
  const input=i<hz*.35?{strafe:1}:i===Math.ceil(hz*.35)?{ctrl:true,crouch:true,jump:true,pitch:.12}:{forward:1,pitch:.12};
  a.step(input);b.step(input);bank.advance(b.sim.state,hz);
  peak=Math.max(peak,Math.abs(bank.sample()));
  if(b.sim.state.events.some(e=>e.type==='jump'&&e.technique==='bullet-jump'))launched=true;
 }
 assert.ok(peak>.004&&peak<=MAX_BANK);assert.ok(launched);
 const exportRun=b.exportReplay();assert.deepEqual(exportRun,a.exportReplay());
 const replay=prepareTekkshotPlayback(JSON.stringify(exportRun),yard);while(!replay.done)replay.step();assert.equal(replay.final,exportRun.final);
 console.log(hz+' Hz actual peak bank '+(peak*180/Math.PI).toFixed(2)+'°, exact final '+exportRun.final);
});
