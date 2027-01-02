import test from 'node:test';
import assert from 'node:assert/strict';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
import {TEKKSHOT_FLIGHT_DEFAULT} from './tekkshot-flight-systems.mjs';
import {TEKKSHOT_FLOW,TEKKSHOT_PROFILE_STORAGE,defaultTekkshotSettings,loadTekkshotSettings,saveTekkshotSettings,settingsForProfile,parseTekkshotSettings,runtimeTekkshotProfile} from './tekkshot-profiles.mjs';
import {createTekkshotRun,prepareTekkshotPlayback} from './tekkshot-replay.mjs';
const world={objects:[{id:'floor',kind:'floor',pos:[0,-10,0],size:[5000,20,5000]}],spawn:[0,16.01,0],yaw:0,launch:0};
const storage=()=>{const map=new Map;return {map,getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};};
const speed=s=>Math.hypot(s.velocity[0],s.velocity[2]);
test('fresh modern default is explicit Flow; previous named, Classic, legacy and saved custom profiles remain exact',()=>{
 const store=storage(),fresh=loadTekkshotSettings(store);
 assert.equal(fresh.mode,'flow');assert.deepEqual(fresh.profile,TEKKSHOT_FLOW);
 assert.equal(fresh.profile.flightCarve,true);assert.equal(defaultTekkshotSettings(false).mode,'tekkshot');
 assert.deepEqual(runtimeTekkshotProfile(loadTekkshotSettings(store,false).profile,false),{...TEKKSHOT_DEFAULT,unifiedStance:true});
 assert.equal(store.map.size,0);
 for(const saved of [settingsForProfile(100,TEKKSHOT_DEFAULT),settingsForProfile(100,null),settingsForProfile(66,{...TEKKSHOT_DEFAULT,flightSuite:TEKKSHOT_FLIGHT_DEFAULT},'custom'),settingsForProfile(66,{...TEKKSHOT_DEFAULT,flightSuite:false},'custom'),fresh]){
  assert.ok(saveTekkshotSettings(store,saved));assert.deepEqual(loadTekkshotSettings(store),saved);assert.deepEqual(loadTekkshotSettings(store,false),saved);
  assert.deepEqual(parseTekkshotSettings(JSON.stringify(saved)),saved);
 }
 const forged={...fresh,profile:{...fresh.profile,flightCarve:false}};
 assert.throws(()=>parseTekkshotSettings(JSON.stringify(forged)),/Named/);
 store.map.set(TEKKSHOT_PROFILE_STORAGE,'invalid');assert.equal(loadTekkshotSettings(store).mode,'flow');assert.equal(loadTekkshotSettings(store,false).mode,'tekkshot');
});
for(const hz of [66,100])test(hz+' Hz default Flow preserves earned carry without new energy; old explicit profile replay untouched',()=>{
 const empty=storage(),fresh=loadTekkshotSettings(empty),old=settingsForProfile(hz,TEKKSHOT_DEFAULT);
 const a=createTekkshotRun(world,{hz,tekkshotProfile:runtimeTekkshotProfile(fresh.profile),launch:0}),b=createTekkshotRun(world,{hz,tekkshotProfile:runtimeTekkshotProfile(old.profile),launch:0});
 for(const run of [a,b]){
  for(let i=0;i<hz/2;i++)run.step({});
  for(let i=0;i<hz;i++)run.step({forward:1,forwardJet:true});
 }
 const earned=speed(a.sim.state),fuel=a.sim.state.tekkshotFlight.forwardLeft;
 assert.ok(earned>600);assert.equal(earned,speed(b.sim.state));
 for(let i=0;i<hz/2;i++){
  const yaw=(i+1)*1.2/hz;a.step({forward:1,yaw});b.step({forward:1,yaw});
  assert.equal(a.sim.state.tekkshotAction,'carry-carve');assert.ok(Math.abs(speed(a.sim.state)-earned)<1e-7);
  assert.equal(a.sim.state.tekkshotFlight.forwardLeft,fuel);
 }
 assert.ok(speed(b.sim.state)<earned);
 const after=speed(a.sim.state);
 for(let i=0;i<hz/2;i++)a.step({});
 assert.ok(speed(a.sim.state)<after/2);
 for(const r of [a,b]){const raw=r.exportReplay(),p=prepareTekkshotPlayback(JSON.stringify(raw),world);while(!p.done)p.step();assert.equal(p.final,raw.final);assert.equal(p.sim.state.falls,0);assert.equal(p.sim.state.invalid,false);}
 assert.equal(a.exportReplay().identity.profile.flightCarve,true);assert.ok(!Object.hasOwn(b.exportReplay().identity.profile,'flightCarve'));
 console.log(JSON.stringify({hz,earned,oldCarry:speed(b.sim.state),newAfterRelease:speed(a.sim.state),flowFinal:a.exportReplay().final,oldFinal:b.exportReplay().final}));
});
