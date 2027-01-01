import assert from 'node:assert/strict';
import test from 'node:test';
import {createSimulation} from './simulation.mjs';
import {TEKKSHOT_DEFAULT,carryCarve,createTekkshotGroundController,validateTekkshotProfile} from './tekkshot-movement.mjs';
import {TEKKSHOT_FLIGHT_DEFAULT as flight} from './tekkshot-flight-systems.mjs';
import {createTekkshotRun,prepareTekkshotPlayback} from './tekkshot-replay.mjs';
import {settingsForProfile,parseTekkshotSettings} from './tekkshot-profiles.mjs';
const profile={...TEKKSHOT_DEFAULT,unifiedStance:true,flightSuite:flight,flightCarve:true};
const old={...profile,flightCarve:false};
const world={objects:[{id:'floor',kind:'floor',pos:[0,-10,0],size:[5000,20,5000]}],spawn:[0,16.01,0],yaw:0,launch:0};
const speed=s=>Math.hypot(s.velocity[0],s.velocity[2]);
const heading=s=>Math.atan2(-s.velocity[0],-s.velocity[2]);
const near=(a,b,t=1e-7)=>assert.ok(Math.abs(a-b)<=t,`${a} != ${b}`);
const opts=(hz,p=profile)=>({hz,launch:0,tekkshotProfile:p});
function earn(run,hz){
 const s=run.sim?.state??run.state;
 for(let i=0;i<hz/2;i++)run.step({});
 for(let i=0;i<hz;i++)run.step({forward:1,forwardJet:true});
 assert.equal(s.contact,'GROUND');assert.ok(speed(s)>600);assert.ok(s.tekkshotFlight.forwardLeft<3);
 return s;
}
for(const hz of [66,100]){
 test(hz+' Hz earned overspeed survives gentle W-only curves in both directions, no jet/fuel use',()=>{
  for(const sign of [-1,1]){
   const a=createSimulation(world,opts(hz)),b=createSimulation(world,opts(hz,old));
   const sa=earn(a,hz),sb=earn(b,hz),earned=speed(sa),fuel=sa.tekkshotFlight.forwardLeft;
   near(earned,speed(sb));
   for(let i=0;i<hz/2;i++){
    const yaw=sign*(i+1)*1.2/hz;
    a.step({forward:1,yaw});b.step({forward:1,yaw});
    assert.equal(sa.contact,'GROUND');assert.equal(sa.tekkshotAction,'carry-carve');
    near(speed(sa),earned);near(heading(sa),yaw);near(sa.tekkshotFlight.forwardLeft,fuel);
   }
   assert.ok(speed(sb)<earned);
   console.log('W carry carve',hz,sign,'earned',earned.toFixed(3),'retained',speed(sa).toFixed(3),'legacy',speed(sb).toFixed(3));
   // Sharp change restores ordinary steering/braking rather than rotating instantly.
   const before=speed(sa);
   a.step({forward:1,yaw:sign*2.2});assert.notEqual(sa.tekkshotAction,'carry-carve');assert.ok(speed(sa)<before);
   for(let i=0;i<hz/2;i++)a.step({});
   assert.ok(speed(sa)<before/2);assert.equal(sa.invalid,false);
  }
 });
 test(hz+' Hz bounded rotation and ineligible states retain exact old controller results',()=>{
  const dt=1/hz,src=[0,20,-700],target=[-Math.sin(.5),0,-Math.cos(.5)];
  const rotated=carryCarve(src,target,dt);near(Math.hypot(rotated[0],rotated[2]),700);near(rotated[1],20);
  near(Math.atan2(-rotated[0],-rotated[2]),1.6*dt);
  assert.equal(carryCarve([0,20,-250],target,dt),null);
  assert.equal(carryCarve(src,[0,0,1],dt),null);
  assert.equal(carryCarve(src,[0,0,-1],dt),null);
  const cfg={velocity:[0,0,-700],grounded:true,forward:1,strafe:0,yaw:.35,pitch:0,friction:4,acceleration:10,jumpImpulse:250,airCap:30,airBudget:30,input:{}};
  for(const patch of [{grounded:false},{forward:0},{forward:-1},{forward:.5},{strafe:1},{input:{ctrl:true}},{crouched:true},{input:{sr50:true}},{input:{forwardJet:true}},{input:{jump:true}},{yaw:Math.PI},{velocity:[0,0,-249]}]){
   const a=createTekkshotGroundController(profile,dt),b=createTekkshotGroundController(old,dt);
   assert.deepEqual(a.step({...cfg,...patch}),b.step({...cfg,...patch}),JSON.stringify(patch));
  }
 });
 test(hz+' Hz collision removes carried speed; opt-in replay exact, absent and false identity unchanged',()=>{
  const scene={...world,objects:[...world.objects,{id:'stop',kind:'wall',pos:[0,60,-1100],size:[5000,120,24]}]};
  const run=createTekkshotRun(scene,opts(hz)),s=earn(run,hz);
  let carves=0,hit=false;
  for(let i=0;i<hz*2;i++){
   run.step({forward:1,yaw:Math.min(.25,i*.3/hz)});
   if(s.tekkshotAction==='carry-carve')carves++;
   if(Math.abs(s.velocity[2])<10&&s.position[2]<-1000){hit=true;break;}
  }
  assert.ok(carves>0&&hit);assert.ok(s.position[2]>-1100+12);assert.equal(s.invalid,false);
  const data=run.exportReplay();assert.equal(data.identity.profile.flightCarve,true);
  const p=prepareTekkshotPlayback(JSON.stringify(data),scene);while(!p.done)p.step();
  assert.equal(p.final,data.final);assert.deepEqual(p.sim.state,s);
  const absent={...profile};delete absent.flightCarve;
  const r0=createTekkshotRun(world,opts(hz,absent)),r1=createTekkshotRun(world,opts(hz,old));
  for(const r of [r0,r1]){earn(r,hz);for(let i=0;i<hz/2;i++)r.step({forward:1,yaw:.3});}
  assert.deepEqual(r0.exportReplay(),r1.exportReplay());assert.notEqual(data.identity.key,r0.exportReplay().identity.key);
  console.log('collision/replay',hz,carves,s.position,speed(s).toFixed(2),data.final);
 });
}
test('explicit strict typed modern option and settings roundtrip',()=>{
 assert.throws(()=>validateTekkshotProfile({...profile,flightCarve:1}));
 assert.throws(()=>validateTekkshotProfile({...TEKKSHOT_DEFAULT,flightCarve:true}));
 assert.throws(()=>validateTekkshotProfile({...profile,flightSuite:false}));
 assert.equal(Object.hasOwn(validateTekkshotProfile(old),'flightCarve'),false);
 const value=settingsForProfile(100,profile,'custom');assert.deepEqual(parseTekkshotSettings(JSON.stringify(value)),value);
});
