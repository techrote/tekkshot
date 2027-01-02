import test from 'node:test';
import assert from 'node:assert/strict';
import {city,bellowsCity,returnBendCity,spoolwayCity} from './tekkshot-city.mjs';
import {createSurveyApproach,surveyLandmarks,surveyGuide} from './tekkshot-wayfinding.mjs';
import {driver} from './tekkshot-city-condensate-witness.mjs';
import {hashData} from './replay.mjs';
const markers=surveyLandmarks(city),n=markers.find(m=>m.id==='sorting-north'),s=markers.find(m=>m.id==='sorting-south');
const state=(x,z,patch={})=>({position:[x,16,z],tekkshotHalfHeight:16,yaw:0,contact:'GROUND',...patch});
const sceneHashes=[city,bellowsCity,returnBendCity,spoolwayCity].map(hashData);
test('local crossover advice uses exact authored pin and divider, not an arbitrary bearing',()=>{
 const guide=createSurveyApproach(city);
 for(const x of [635,930]){
  assert.equal(guide(state(x,715),s),n);
  assert.equal(guide(state(x,785),n),s);
  assert.equal(guide(state(x,715),n),null);
  assert.equal(guide(state(x,785),s),null);
 }
 assert.equal(guide(state(800,715),s),n); // actual nearby bollard still obstructs diagonal
 assert.equal(guide(state(820,715),s),null);
 assert.equal(guide(state(820,785),n),null);
 assert.equal(guide(state(635,715,{contact:'AIR'}),s),null);
 assert.equal(guide(state(635,715,{position:[635,86,715]}),s),null);
 assert.equal(guide(state(-950,850),s),null);
 assert.equal(guide(state(635,715),{...s,floor:[821,0,785]}),null);
 assert.equal(guide(state(635,715),markers[0]),null);
 assert.equal(createSurveyApproach(bellowsCity)(state(635,715),s),null);
 const removed={...city,objects:city.objects.filter(o=>o.id!=='sorting-arcade-west-divider')};
 assert.equal(createSurveyApproach(removed)(state(635,715),s),null);
 const occluded={...city,objects:[...city.objects,{id:'local-extra-solid',kind:'wall',pos:[820,16,748],size:[10,32,8]}]};
 assert.equal(createSurveyApproach(occluded)(state(635,715),s),null);
 const live=state(635,715),before=JSON.stringify(live);
 const via=guide(live,s),cue=surveyGuide(live,via);
 assert.equal(cue.turn,'Right 90°');assert.equal(cue.atFloor,false);assert.equal(JSON.stringify(live),before);
 assert.deepEqual([city,bellowsCity,returnBendCity,spoolwayCity].map(hashData),sceneHashes);
});
const hypot=(a,m)=>Math.hypot(a[0]-m.floor[0],a[2]-m.floor[2]);
function attempt(hz,choice,guided){
 const [x,z,m]=choice,scene={...city,spawn:[x,16.01,z]},d=driver(hz,scene),guide=createSurveyApproach(city);
 d.idle(.15);
 let localContacts=0,dividerContacts=0,viaTicks=0,adviceTicks=0,peak=0,arrived=false,ticks=0,viaAtStart=null,viaCleared=false;
 const hitIds=new Set();
 const chosen=guided?guide(d.s.state,m):null;viaAtStart=chosen?.id??null;
 let route=chosen?[chosen,m]:[m],index=0;
 const step=input=>{const v=d.step(input);ticks++;
  peak=Math.max(peak,Math.hypot(v.velocity[0],v.velocity[2]));
  for(const c of v.trace.contacts){
   if(c.id.startsWith('sorting-arcade-')||c.id==='bollard-market-a'){localContacts++;hitIds.add(c.id);}
   if(c.id.includes('sorting-arcade-')&&c.id.endsWith('-divider'))dividerContacts++;
  }
 };
 const idle=t=>{for(let i=0;i<Math.ceil(hz*t);i++)step({});};
 for(const target of route){
  const distance=()=>hypot(d.s.state.position,target);
  const move=()=>{const q=d.s.state,dx=target.floor[0]-q.position[0],dz=target.floor[2]-q.position[2];
   const snapshot=JSON.stringify(q);if(guided){const advice=guide(q,m);if(advice?.id===chosen?.id&&advice)adviceTicks++;assert.equal(JSON.stringify(q),snapshot);}
   if(index===0&&chosen)viaTicks++;
   step({forward:.6,yaw:Math.atan2(-dx,-dz)});
  };
  for(let i=0;i<hz*7&&distance()>=10;i++)move();
  idle(.6);
  for(let k=0;k<30&&distance()>=4;k++){
   const iterations=Math.max(1,Math.min(Math.ceil(hz*.1),Math.floor(distance()/10)));
   for(let j=0;j<iterations;j++)move();
   idle(.4);
  }
  if(distance()>=4)break;
  if(index===route.length-1){arrived=true;break;}
  viaCleared=guide(d.s.state,m)===null;index++;
 }
 return {guided,viaAtStart,viaCleared,arrived,ticks,viaTicks,adviceTicks,localContacts,dividerContacts,peak,hitIds:[...hitIds],final:[...d.s.state.position],contact:d.s.state.contact,atFloor:surveyGuide(d.s.state,m).atFloor,stats:d.stats()};
}
for(const hz of [66,100])test(hz+'Hz same local grade start: direct bearing vs authored open crossover',()=>{
 for(const choice of [[635,715,s],[930,785,n]]){
  const direct=attempt(hz,choice,false),via=attempt(hz,choice,true);
  console.log(JSON.stringify({hz,start:choice.slice(0,2),target:choice[2].id,direct,via}));
  assert.ok(direct.dividerContacts>0,'direct bearing meets actual native divider');
  assert.ok(via.viaAtStart&&via.viaCleared&&via.viaTicks>0&&via.adviceTicks>0&&via.arrived&&via.atFloor&&via.contact==='GROUND','via advice reaches actual target');
  assert.equal(via.dividerContacts,0);assert.equal(via.localContacts,0);
  assert.ok(via.stats.maxY<16.02&&via.peak>100);
 }
 assert.deepEqual([city,bellowsCity,returnBendCity,spoolwayCity].map(hashData),sceneHashes);
});
