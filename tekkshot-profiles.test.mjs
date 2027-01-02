import test from 'node:test';
import assert from 'node:assert/strict';
import {TEKKSHOT_PROFILE_STORAGE,TEKKSHOT_PRECISION,TEKKSHOT_PRESETS,settingsForProfile,loadTekkshotSettings,saveTekkshotSettings,parseTekkshotSettings,defaultTekkshotSettings} from './tekkshot-profiles.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
import {createTekkshotRun,prepareTekkshotPlayback,tekkshotIdentity} from './tekkshot-replay.mjs';
import {createSimulation,PHYSICS_VERSION} from './simulation.mjs';
import {yard} from './tekkshot-yard.mjs';

test('named, custom and classic settings roundtrip without donor storage or mutation',()=>{
 const store=new Map([['websurf-settings','unrelated-donor-value']]);
 const storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
 assert.deepEqual(loadTekkshotSettings(storage),defaultTekkshotSettings());
 const rows=[settingsForProfile(66,TEKKSHOT_DEFAULT),settingsForProfile(100,TEKKSHOT_PRECISION),settingsForProfile(66,{...TEKKSHOT_DEFAULT,rocketImpulse:220,slideFriction:.5}),settingsForProfile(100,TEKKSHOT_PRECISION,'custom'),settingsForProfile(100,null)];
 assert.deepEqual(rows.map(x=>x.mode),['tekkshot','precision','custom','custom','classic']);
 for(const row of rows){assert.ok(saveTekkshotSettings(storage,row));assert.deepEqual(loadTekkshotSettings(storage),row);assert.deepEqual(parseTekkshotSettings(JSON.stringify(row)),row);}
 assert.equal(store.get('websurf-settings'),'unrelated-donor-value');assert.equal(store.size,2);
 assert.equal(TEKKSHOT_PRESETS.tekkshot.autoBhop,true);assert.equal(TEKKSHOT_PRESETS.precision.autoBhop,false);
 assert.equal(createSimulation(yard,{hz:100}).settings.physicsVersion,PHYSICS_VERSION);
 assert.ok(!saveTekkshotSettings({setItem(){throw Error('Storage unavailable');}},rows[1]));
 assert.deepEqual(loadTekkshotSettings({getItem(){throw Error('Storage unavailable');}}),defaultTekkshotSettings());
 store.set(TEKKSHOT_PROFILE_STORAGE,'corrupt');assert.deepEqual(loadTekkshotSettings(storage),defaultTekkshotSettings());
});

test('strict settings parser rejects out-of-range, counterfeit named, donor mix and versions',()=>{
 const normal=settingsForProfile(66,TEKKSHOT_DEFAULT);
 for(const bad of [{...normal,version:0},{...normal,hz:120},{...normal,mode:'precision'},{...normal,mode:'classic'},{...normal,extra:true},{...normal,profile:{...normal.profile,coyoteSeconds:.9}},{...normal,profile:{...normal.profile,autoBhop:'yes'}}]){
  assert.throws(()=>parseTekkshotSettings(JSON.stringify(bad)),/Invalid|Named|Classic/);
 }
 assert.throws(()=>parseTekkshotSettings(' '.repeat(4097)),/size limit/);
});

for(const hz of [66,100]){
 test(hz+' Hz accessible held-hop chains and precision manual landings share full ground drive',()=>{
  function trial(p,held){
   const s=createSimulation(yard,{hz,launch:0,tekkshotProfile:p});let jumps=0;
   for(let i=0;i<hz*.5;i++)s.step({forward:1,strafe:1,sr50:true});
   const speed=Math.hypot(s.state.velocity[0],s.state.velocity[2]);
   for(let i=0;i<hz*3;i++){s.step({forward:1,strafe:1,sr50:true,jump:held||i===0});jumps+=s.state.events.filter(e=>e.type==='jump').length;}
   assert.equal(s.state.falls,0);return {jumps,speed,state:s.state};
  }
  const accessible=trial(TEKKSHOT_DEFAULT,true),manual=trial(TEKKSHOT_PRECISION,true),tap=trial(TEKKSHOT_PRECISION,false);
  assert.ok(accessible.speed>350&&Math.abs(accessible.speed-manual.speed)<1e-8);
  assert.ok(accessible.jumps>3);assert.equal(manual.jumps,1);assert.equal(tap.jumps,1);
  assert.notEqual(tekkshotIdentity(yard,createSimulation(yard,{hz,launch:0,tekkshotProfile:TEKKSHOT_DEFAULT}).settings).key,tekkshotIdentity(yard,createSimulation(yard,{hz,launch:0,tekkshotProfile:TEKKSHOT_PRECISION}).settings).key);
  console.log('timing control',hz,'drive',accessible.speed,'held-jumps accessible/manual',accessible.jumps,manual.jumps);
 });
 test(hz+' Hz isolated verified playback retains imported precise/custom config and every accepted state',()=>{
  const profile={...TEKKSHOT_PRECISION,rocketImpulse:210},r=createTekkshotRun(yard,{hz,launch:0,tekkshotProfile:profile});
  for(let i=0;i<hz*2;i++){
   if(i===Math.floor(hz*1.2))r.clearInput();
   r.step({forward:1,strafe:i<hz*.8?1:0,jump:i===Math.floor(hz*.6),rocket:i===Math.floor(hz*.8),glide:i>hz,crouch:i>hz*1.6});
  }
  const replay=r.exportReplay(),raw=JSON.stringify(replay),watch=prepareTekkshotPlayback(raw,yard);
  assert.equal(watch.identity.key,replay.identity.key);assert.deepEqual(watch.sim.settings.tekkshotProfile,profile);
  assert.equal(watch.ticks,0);assert.equal(watch.done,false);
  while(!watch.done)watch.step();assert.deepEqual(watch.sim.state,r.sim.state);assert.equal(watch.final,replay.final);
  const end=structuredClone(watch.sim.state);watch.step();assert.deepEqual(watch.sim.state,end);
  watch.reset();assert.equal(watch.ticks,0);while(!watch.done)watch.step();assert.deepEqual(watch.sim.state,end);
  for(const bad of [{...replay,final:'0000000000000000'},{...replay,identity:{...replay.identity,hz:72}},{...replay,identity:{...replay.identity,gravity:999}},{...replay,identity:{...replay.identity,sceneHash:'wrong'}}])assert.throws(()=>prepareTekkshotPlayback(JSON.stringify(bad),yard));
  assert.throws(()=>prepareTekkshotPlayback(raw,{...yard,spawn:[1,16,300]}),/identity/);
  assert.throws(()=>prepareTekkshotPlayback('x'.repeat(3_000_001),yard),/size limit/);
 });
}
