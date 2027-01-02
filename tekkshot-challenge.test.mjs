import test from 'node:test';
import assert from 'node:assert/strict';
import {createTekkshotRun,verifyTekkshotReplay} from './tekkshot-replay.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
import {TEKKSHOT_PRECISION} from './tekkshot-profiles.mjs';
import {chain} from './tekkshot-chain.mjs';
import {createSpindleTrial,medalFor,readSpindleRecords,recordSpindleBest,spindleBest,SPINDLE_TRIAL_STORAGE} from './tekkshot-challenge.mjs';
const storage=()=>{const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),data};};
function drive(hz,profile=TEKKSHOT_DEFAULT){
 const opts={hz,launch:0,tekkshotProfile:profile},run=createTekkshotRun(chain,opts),trial=createSpindleTrial(run.identity),s=run.sim;
 const step=input=>{run.step(input);trial.advance(s.state);return s.state;};
 const until=(input,done,max=8)=>{for(let i=0;i<hz*max&&!done(s.state);i++)step(typeof input==='function'?input(i):input);assert.ok(done(s.state),'milestone '+JSON.stringify(s.state.position));};
 const settle=()=>until({},s=>Math.hypot(s.velocity[0],s.velocity[2])<.05&&s.contact==='GROUND',4);
 return {opts,run,trial,s,step,until,settle};
}
for(const hz of [66,100]){
 test(hz+' Hz real upper challenge award, exact replay unchanged and duplicate ticks cannot advance',()=>{
  const w=drive(hz),{step,until,trial,run,s}=w;
  until(i=>({forward:1,strafe:1,sr50:true,yaw:Math.min(Math.PI/4,40*Math.PI/180+i/hz*.08)}),s=>s.position[2]<60);
  step({forward:1,strafe:1,sr50:true,yaw:Math.PI/4,jump:true});
  until({},s=>s.contact==='GROUND',2);
  assert.equal(trial.result.decks.length,2);
  const current=trial.result;for(let n=0;n<20;n++)assert.equal(trial.advance(s.state),current);
  until({forward:1,ctrl:true,yaw:0},s=>s.position[2]<-515,2);
  step({ctrl:true,jump:true,pitch:.75,yaw:0,forward:1});
  until({},s=>s.velocity[1]<100,2);step({rocket:true,yaw:0,pitch:.8});
  until({glide:true},s=>s.contact==='GROUND',4);
  until({forward:1,yaw:0},s=>s.position[2]<-1130,2);
  const done=trial.result;assert.equal(done.status,'complete');assert.equal(done.line,'upper');assert.equal(done.medal,'Gold');
  assert.equal(done.decks.length,3);assert.ok(done.ticks<=hz*4.5);
  assert.equal(s.state.falls,0);assert.equal(s.state.teleports,0);assert.equal(s.state.invalid,false);
  const exported=run.exportReplay();assert.equal(verifyTekkshotReplay(exported,chain,w.opts).final,exported.final);
  step({});assert.equal(trial.result,done);
  const db=storage();assert.equal(recordSpindleBest(db,run.identity,done),'saved');assert.equal(spindleBest(db,run.identity,'upper').ticks,done.ticks);
  assert.equal(recordSpindleBest(db,run.identity,done),'retained');assert.equal(spindleBest(db,run.identity,'recovery'),null);
  assert.equal(createSpindleTrial(run.identity).result.ticks,0);
 });
 test(hz+' Hz actual missed upper line remains recoverable and gets independent lower badge',()=>{
  const w=drive(hz),{until,settle,trial,run}=w;
  until({forward:1,yaw:0},s=>s.position[2]<-75&&s.position[1]<-85,6);settle();
  assert.equal(trial.result.line,'recovery');assert.equal(trial.result.status,'running');assert.equal(trial.result.decks.length,1);
  until({strafe:-1,yaw:0},s=>s.position[0]<-650,6);settle();
  until({forward:1,yaw:0},s=>s.position[2]<-515,4);settle();assert.equal(trial.result.decks.length,2);
  until({strafe:1,yaw:0},s=>s.position[0]>-350,4);settle();
  until({forward:1,yaw:0},s=>s.position[2]<-650&&s.position[1]<-85,4);settle();
  until({strafe:1,yaw:0},s=>s.position[0]>650,9);settle();
  until({forward:1,yaw:0},s=>s.position[2]<-1130,4);settle();
  until({strafe:-1,yaw:0},s=>s.position[0]<350,4);settle();
  const done=trial.result;assert.equal(done.status,'complete');assert.equal(done.line,'recovery');assert.equal(done.medal,'Gold');
  assert.ok(done.ticks>15*hz&&done.ticks<18*hz);
  const db=storage();assert.equal(recordSpindleBest(db,run.identity,done),'saved');assert.equal(spindleBest(db,run.identity,'upper'),null);
 });
}
test('incomplete, skipped, invalid, fall, teleport and budget hits cannot award',()=>{
 const w=drive(66);w.step({forward:1});assert.equal(w.trial.result.status,'running');
 const db=storage();assert.equal(recordSpindleBest(db,w.run.identity,w.trial.result),'invalid');
 for(const patch of [{tick:3},{falls:1},{teleports:1},{invalid:true},{metrics:{budgetHits:1}}]){
  const t=createSpindleTrial(w.run.identity);
  const failed=t.advance({...w.s.state,...patch});assert.equal(failed.status,'interrupted');
  assert.equal(t.advance({...w.s.state,tick:2}),failed);assert.equal(recordSpindleBest(db,w.run.identity,failed),'invalid');
 }
 assert.deepEqual(readSpindleRecords(db),[]);
});
test('strict separate bests, rates, profiles, bounded records and corrupt/blocked storage',()=>{
 const a=drive(66),b=drive(100),c=drive(66,TEKKSHOT_PRECISION),db=storage();
 const row=(line,ticks)=>({status:'complete',line,ticks});
 assert.equal(recordSpindleBest(db,a.run.identity,row('upper',400)),'saved');
 assert.equal(recordSpindleBest(db,a.run.identity,row('upper',401)),'retained');
 assert.equal(recordSpindleBest(db,a.run.identity,row('upper',300)),'saved');
 assert.equal(recordSpindleBest(db,a.run.identity,row('recovery',500)),'saved');
 assert.equal(spindleBest(db,b.run.identity,'upper'),null);assert.equal(spindleBest(db,c.run.identity,'upper'),null);
 assert.equal(spindleBest(db,a.run.identity,'upper').ticks,300);assert.equal(spindleBest(db,a.run.identity,'recovery').ticks,500);
 assert.equal(recordSpindleBest(null,a.run.identity,row('upper',1)),'unavailable');
 assert.equal(recordSpindleBest(db,a.run.identity,row('upper',66*301)),'invalid');
 for(let i=0;i<40;i++)recordSpindleBest(db,{key:'tekkshot1-'+i.toString(16).padStart(16,'0'),hz:66},row('upper',200));
 assert.equal(readSpindleRecords(db).length,32);
 db.setItem(SPINDLE_TRIAL_STORAGE,'{"bad":1}');assert.deepEqual(readSpindleRecords(db),[]);
 assert.equal(medalFor('upper',297,66),'Gold');assert.equal(medalFor('upper',298,66),'Silver');assert.equal(medalFor('upper',430,66),'Bronze');
 assert.equal(medalFor('recovery',1800,100),'Gold');assert.equal(medalFor('recovery',2500,100),'Silver');assert.equal(medalFor('recovery',2501,100),'Bronze');
});
