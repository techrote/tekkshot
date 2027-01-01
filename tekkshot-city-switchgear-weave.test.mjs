import test from 'node:test';
import assert from 'node:assert/strict';
import {switchgearCity as city,recuperatorCity,recuperatorBrowserV22,counterflowCity,slipbankCity,legacyCity,cityChunks} from './tekkshot-city.mjs';
import {SWITCHGEAR_CHUNK,buildSwitchgearWeave} from './tekkshot-city-switchgear-weave.mjs';
import {compileCollisionWorld} from './simulation.mjs';
import {hashData} from './replay.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
import {TEKKSHOT_FLIGHT_DEFAULT} from './tekkshot-flight-systems.mjs';
import {createTekkshotRun,prepareTekkshotPlaybackForScenes} from './tekkshot-replay.mjs';
const chunk=buildSwitchgearWeave(),prefix=SWITCHGEAR_CHUNK.id+'-';
const profile={...TEKKSHOT_DEFAULT,unifiedStance:true,flightSuite:TEKKSHOT_FLIGHT_DEFAULT};
const scenes=[city,recuperatorCity,recuperatorBrowserV22,counterflowCity,slipbankCity,legacyCity];

test('four native low obstacles, exact predecessor and historical browser identity, decorative visual-only envelope',()=>{
 assert.equal(cityChunks.at(-3),SWITCHGEAR_CHUNK);
 assert.equal(hashData(city),'6307ecc52a45cb11');
 assert.equal(hashData(recuperatorCity),'cc18edc8df96115c');
 assert.equal(hashData(recuperatorBrowserV22),'bdaff066a55f109a');
 assert.deepEqual(city.objects.filter(o=>!o.id.startsWith(prefix)),recuperatorCity.objects);
 assert.deepEqual(city.objects.filter(o=>o.id.startsWith(prefix)),chunk.objects);
 assert.equal(city.launchPads,recuperatorCity.launchPads);
 assert.deepEqual(buildSwitchgearWeave(JSON.parse(JSON.stringify(SWITCHGEAR_CHUNK))),chunk);
 const shifted=buildSwitchgearWeave({...SWITCHGEAR_CHUNK,origin:[-134,10,-830]});
 for(const [i,o] of chunk.objects.entries()){
  assert.equal(shifted.objects[i].id,o.id);
  assert.ok(shifted.objects[i].pos.every((x,j)=>Math.abs(x-o.pos[j]-[20,10,30][j])<1e-8));
 }
 const prior=compileCollisionWorld(recuperatorCity),current=compileCollisionWorld(city);
 const added=current.records.filter(r=>r.object.id.startsWith(prefix));
 assert.deepEqual(current.records.filter(r=>!r.object.id.startsWith(prefix)),prior.records);
 assert.equal(added.length,4);assert.ok(added.every(r=>r.object.kind==='platform'&&r.object.surface==='grip'));
 assert.deepEqual(current.triggers,prior.triggers);
 assert.throws(()=>buildSwitchgearWeave({...SWITCHGEAR_CHUNK,rows:[...SWITCHGEAR_CHUNK.rows.slice(0,3),['west',350,30]]}),/alternating/);
});

function driver(hz,scene=city){
 const run=createTekkshotRun(scene,{hz,trace:true,launch:0,tekkshotProfile:profile}),s=run.sim;
 let maxY=0,peak=0;const contact=new Set();
 const step=input=>{const q=run.step(input);assert.equal(q.invalid,false);assert.equal(q.falls,0);assert.equal(q.teleports,0);assert.equal(q.metrics.budgetHits,0);
  maxY=Math.max(maxY,q.position[1]);peak=Math.max(peak,Math.hypot(q.velocity[0],q.velocity[2]));
  for(const c of q.trace.contacts)if(c.id.startsWith(prefix))contact.add(c.id);
  return q;};
 const idle=t=>{for(let i=0;i<Math.ceil(hz*t);i++)step({});};
 const move=([x,z])=>{
  for(let i=0;i<hz*12;i++){const dx=x-s.state.position[0],dz=z-s.state.position[2];if(Math.hypot(dx,dz)<10)break;step({forward:.6,yaw:Math.atan2(-dx,-dz)});}
  idle(.6);
  for(let k=0;k<30;k++){
   const dx=x-s.state.position[0],dz=z-s.state.position[2],d=Math.hypot(dx,dz);if(d<4)break;
   for(let j=0;j<Math.max(1,Math.min(Math.ceil(hz*.1),Math.floor(d/10)));j++)step({forward:.55,yaw:Math.atan2(-dx,-dz)});
   idle(.4);
  }
  assert.ok(Math.hypot(x-s.state.position[0],z-s.state.position[2])<4,JSON.stringify({target:[x,z],actual:s.state.position}));
  assert.equal(s.state.contact,'GROUND');return [...s.state.position];
 };
 return {run,s,step,idle,move,contact,stats:()=>({maxY,peak})};
}
for(const hz of [66,100]){
 test(hz+' Hz novice route: four alternating grade lanes, direct service street remains identical',()=>{
  const a=driver(hz),b=driver(hz,recuperatorCity);
  for(const p of [[0,850],[0,-925],[0,-436],[0,-884]]){
   assert.deepEqual(a.move(p),b.move(p));assert.deepEqual(a.s.state.velocity,b.s.state.velocity);
  }
  assert.equal(a.contact.size,0);
  for(const p of [chunk.landmarks.north,...chunk.landmarks.weave,chunk.landmarks.south,[0,-436]])a.move(p);
  assert.ok(a.stats().maxY<16.01);assert.equal(a.contact.size,0);
  console.log(JSON.stringify({hz,weaveFinal:a.s.state.position,...a.stats()}));
 });
 test(hz+' Hz matched running approach: timed jump clears first real cabinet, no-jump stops; recover through second lane',()=>{
  const results=[];
  for(const jump of [false,true]){
   const a=driver(hz);for(const p of [[0,850],[0,-925],[-97,-925]])a.move(p);
   let fired=false,launchSpeed=0;
   for(let i=0;i<hz*2;i++){
    const z=a.s.state.position[2],press=jump&&!fired&&z>=-880;
    if(press){fired=true;launchSpeed=Math.hypot(a.s.state.velocity[0],a.s.state.velocity[2]);}
    a.step({forward:z<-754?1:0,yaw:Math.PI,jump:press});
    if(fired&&a.s.state.contact==='GROUND'&&a.s.state.position[2]>-781)break;
   }
   a.idle(.6);const stop=[...a.s.state.position];
   assert.equal(a.s.state.contact,'GROUND');
   if(jump){assert.ok(fired&&launchSpeed>249);assert.ok(stop[2]>-750);assert.ok(!a.contact.has(prefix+'bench-0'));assert.ok(a.stats().maxY>60);a.move([-129,-739]);a.move([-129,-681]);}
   else{assert.ok(stop[2]<-838.9&&stop[2]>-839.1);assert.ok(a.contact.has(prefix+'bench-0'));assert.ok(a.stats().maxY<16.01);}
   results.push({jump,stop,launchSpeed,maxY:a.stats().maxY,recovered:a.s.state.position,contacts:[...a.contact]});
   const replay=a.run.exportReplay(),{scene,playback}=prepareTekkshotPlaybackForScenes(JSON.stringify(replay),scenes);
   assert.equal(scene,city);while(!playback.done)playback.step();assert.equal(playback.final,replay.final);
  }
  console.log(JSON.stringify({hz,results}));
 });
}
