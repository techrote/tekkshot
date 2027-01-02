import test from 'node:test';import assert from 'node:assert/strict';
import {TEKKSHOT_DEFAULT,validateTekkshotProfile,createTekkshotGroundController} from './tekkshot-movement.mjs';
import {createTekkshotRun,prepareTekkshotPlayback} from './tekkshot-replay.mjs';
import {settingsForProfile,parseTekkshotSettings,saveTekkshotSettings,loadTekkshotSettings} from './tekkshot-profiles.mjs';
import {createMovementCombo} from './tekkshot-combo.mjs';import {createFlightFeedback} from './tekkshot-flight-hud.mjs';import * as yardScenes from './tekkshot-yard.mjs';
const yard=yardScenes.legacyYard??yardScenes.yard;
const enabled={...TEKKSHOT_DEFAULT,glideAirbrake:true};
// Independently captured from unchanged exact parent 4f7e534, ordinary yard input.
const baseline={66:{identity:'tekkshot1-41cf92aebf53bd4a',final:'98723b92663c4306',checks:['e2134727ab2717c3','3e28288041fef584','8972524093796bcc','b8bbd4b22f2d9456']},100:{identity:'tekkshot1-4363f17d5fb683d9',final:'2f4cff03987ce1a7',checks:['eae471600da3a804','b6b9b3abecd8296f','c1ab27bd3ba940c1','ec0ca2feccbc79ca']}};
const h=v=>Math.hypot(v[0],v[2]);const near=(a,b,e=1e-7)=>assert.ok(Math.abs(a-b)<e,`${a} != ${b}`);
function trace(hz,profile){
 const r=createTekkshotRun(yard,{hz,launch:0,tekkshotProfile:profile}),combo=createMovementCombo(hz),hud=createFlightFeedback(profile,hz);
 let glideTicks=0,reverse=false,landing=null,brakes=0;
 const step=i=>{const old=r.sim.state.velocity.slice();r.step(i);const s=r.sim.state;hud.observe(s,i);combo.observe(s);
  assert.equal(s.invalid,false);assert.equal(s.falls,0);assert.equal(s.teleports,0);
  if(s.tekkshotAction==='glide-brake'&&s.contact==='AIR'){
   brakes++;assert.match(hud.feedback(s).glide,/airbrake/);
   near(h(s.velocity),Math.max(0,h(old)-480/hz));assert.ok(s.velocity[2]<=1e-9);
   near(s.gravityScale,profile.glideGravity);
  }
  return s;
 };
 for(let i=0;i<hz;i++)step({forward:1});step({forward:1,ctrl:true,jump:true,pitch:.95});
 for(let i=0;i<Math.ceil(hz*.46);i++)step({});assert.equal(r.sim.state.contact,'AIR');assert.ok(r.sim.state.velocity[1]<0);
 for(let i=0;i<Math.ceil(hz*.65);i++){const s=step({forward:-1,glide:true});if(s.contact==='GROUND'&&!landing)landing={tick:s.tick,v:s.velocity.slice(),z:s.position[2]};if(s.contact==='AIR'){glideTicks++;if(s.velocity[2]>0)reverse=true;}}
 for(let i=0;i<hz*2;i++)step({});assert.ok(landing);return {r,reverse,landing,glideTicks,brakes,combo:combo.result};
}
test('airbrake opt-in settings strictly validated; absent/false profiles canonical, both optional fields coexist',()=>{
 assert.deepEqual(validateTekkshotProfile({...TEKKSHOT_DEFAULT,glideAirbrake:false,rocketHeldPulse:false}),TEKKSHOT_DEFAULT);
 assert.deepEqual(validateTekkshotProfile(enabled),enabled);
 assert.deepEqual(validateTekkshotProfile({...enabled,rocketHeldPulse:true}),{...enabled,rocketHeldPulse:true});
 for(const invalid of [1,'true',null,{}])assert.throws(()=>validateTekkshotProfile({...enabled,glideAirbrake:invalid}),/Invalid/);
 assert.throws(()=>validateTekkshotProfile({...enabled,unknown:true}),/Invalid/);
 const row=settingsForProfile(100,{...enabled,rocketHeldPulse:true});assert.equal(row.mode,'custom');assert.deepEqual(parseTekkshotSettings(JSON.stringify(row)),row);
 const storage={raw:null,setItem(k,v){this.raw=v;},getItem(){return this.raw;}};assert.equal(saveTekkshotSettings(storage,row),true);assert.deepEqual(loadTekkshotSettings(storage),row);
});
for(const hz of [66,100]){
 test(`${hz} Hz actual airbrake preserves glide duration, prevents airborne reversal, lands at zero horizontal speed, exact old and new replay`,()=>{
  const old=trace(hz,TEKKSHOT_DEFAULT),off=trace(hz,{...TEKKSHOT_DEFAULT,glideAirbrake:false}),on=trace(hz,enabled);
  assert.equal(old.reverse,true);assert.equal(on.reverse,false);assert.equal(on.glideTicks,old.glideTicks);assert.equal(on.brakes,on.glideTicks);assert.ok(on.brakes>=Math.ceil(.4*hz));
  assert.equal(on.landing.tick,old.landing.tick);near(h(on.landing.v),0);near(old.landing.v[2],30);assert.ok(on.landing.z<old.landing.z-50);
  const frozen=old.r.exportReplay();assert.equal(frozen.identity.key,baseline[hz].identity);assert.equal(frozen.final,baseline[hz].final);assert.deepEqual(frozen.checks.map(c=>c[1]),baseline[hz].checks);assert.deepEqual(off.r.exportReplay(),frozen);
  const actual=on.r.exportReplay();assert.notEqual(actual.identity.key,frozen.identity.key);const watch=prepareTekkshotPlayback(JSON.stringify(actual),yard);while(!watch.done)watch.step();assert.deepEqual(watch.sim.state,on.r.sim.state);assert.equal(watch.final,actual.final);
  console.log(JSON.stringify({hz,baselineLanding:old.landing,airbrakeLanding:on.landing,airbrakeTicks:on.brakes,oldReversal:true,newReversal:false,oldReplayExact:true,newReplayExact:true}));
 });
 test(`${hz} Hz descending-brake negatives, no reverse or idle creation, rocket/wall priority and same glide style`,()=>{
  const opts={velocity:[100,-100,-40],grounded:false,forward:-1,strafe:1,yaw:.3,pitch:0,input:{glide:true},friction:4,acceleration:10,jumpImpulse:250,airCap:30,airBudget:30};
  const step=(patch={},p=enabled)=>createTekkshotGroundController(p,1/hz).step({...opts,...patch});
  const b=step();assert.equal(b.technique,'glide-brake');near(h(b.velocity),h(opts.velocity)-480/hz);near(b.velocity[0]/b.velocity[2],-2.5);assert.equal(b.gravityMultiplier,.18);
  const stop=step({velocity:[.4,-100,-.2]});near(h(stop.velocity),0);near(h(step({velocity:[0,-100,0]}).velocity),0);
  for(const patch of [{grounded:true},{velocity:[100,100,-40]},{input:{}},{forward:0}])assert.deepEqual(step(patch),step(patch,TEKKSHOT_DEFAULT));
  const rocket={input:{glide:true,rocket:true},pitch:1};assert.equal(step(rocket).technique,'rocket');assert.deepEqual(step(rocket),step(rocket,TEKKSHOT_DEFAULT));
  const wall={strafe:0,yaw:0,input:{glide:true,ctrl:true},wallSupport:{normal:[0,0,-1],velocity:[0,0,0],id:'wall'}};assert.equal(step(wall).technique,'wallslide');assert.deepEqual(step(wall),step(wall,TEKKSHOT_DEFAULT));
  // Releasing S while retaining Q resumes ordinary glide immediately.
  const c=createTekkshotGroundController(enabled,1/hz);const first=c.step(opts);const released=c.step({...opts,velocity:first.velocity,forward:0,strafe:0});assert.equal(released.technique,'glide');near(h(released.velocity),h(first.velocity));
  const combo=createMovementCombo(hz);let tick=0;const observe=(extra)=>combo.observe({tick:++tick,position:[tick*10,0,0],velocity:[100,0,0],contact:'AIR',events:[],falls:0,teleports:0,invalid:false,metrics:{budgetHits:0},...extra});
  observe({events:[{tick:1,type:'jump',technique:'bullet-jump'}]});for(let i=0;i<Math.ceil(.15*hz);i++)observe({tekkshotAction:i%2?'glide':'glide-brake'});assert.deepEqual(combo.result.styles,['Bullet jump','Glide']);
 });
}
