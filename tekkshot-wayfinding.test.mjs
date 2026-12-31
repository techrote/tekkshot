import {test} from 'node:test';
import assert from 'node:assert/strict';
import {city} from './tekkshot-city.mjs';
import {PASSPORT_LANDMARKS} from './tekkshot-passport.mjs';
import {COURIER_JOBS,createCourier} from './tekkshot-courier.mjs';
import {buildSurveyPlan,chooseSurveyTarget,surveyGuide,mountSurveyMap} from './tekkshot-wayfinding.mjs';
import {createSimulation} from './simulation.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';

const cargo=PASSPORT_LANDMARKS[0],exchange=PASSPORT_LANDMARKS[1];
const s=(x=0,y=16,z=0,yaw=0,patch={})=>({position:[x,y,z],yaw,tekkshotHalfHeight:16,contact:'GROUND',...patch});
test('survey uses current city collider footprints including Fan Court; no decorative geometry or invented route',()=>{
 const p=buildSurveyPlan(city);
 assert.deepEqual(p.bounds,{id:'district-subgrade',x:-1420,z:-1300,w:2840,d:2600});
 for(const r of [...p.street,...p.raised,...p.ramps]){
  const o=city.objects.find(o=>o.id===r.id);assert.ok(o&&!o.decorative);
  if(r.points)assert.ok(o.triangles.some(t=>JSON.stringify(t.map(v=>[v[0],v[2]]))===JSON.stringify(r.points)));
  else assert.deepEqual([r.x,r.z,r.w,r.d],[o.pos[0]-o.size[0]/2,o.pos[2]-o.size[2]/2,o.size[0],o.size[2]]);
 }
 assert.ok(p.street.some(r=>r.id.startsWith('smelter-fan-court-')));
 assert.ok(p.raised.some(r=>r.id.startsWith('smelter-fan-court-')));
 assert.ok(p.ramps.some(r=>r.id.startsWith('smelter-fan-court-')));
 assert.equal(p.street.filter(r=>r.id==='district-subgrade').length,0);
 assert.ok(p.street.length<city.objects.length/10);
 assert.throws(()=>buildSurveyPlan({objects:[]}),/district floor/);
});
test('personal pin overrides changing courier, then nearest unvisited passport; consent and completion remove automatic guide',()=>{
 const here=s(cargo.floor[0],cargo.floor[1]+16,cargo.floor[2]),job=COURIER_JOBS[0],c=createCourier(job.id);
 const opts=()=>({courierTarget:c.result.target,visited:['cargo']});
 assert.equal(chooseSurveyTarget(here,{}),null);
 assert.equal(chooseSurveyTarget(here,opts()).marker.id,job.from.id);
 assert.equal(chooseSurveyTarget(here,{...opts(),manual:'relay'}).marker.id,'relay');
 c.observe({...here,tick:1,falls:0,teleports:0,metrics:{budgetHits:0}},true);
 assert.equal(c.result.status,'carrying');
 assert.equal(chooseSurveyTarget(here,opts()).marker.id,job.to.id);
 c.observe({...s(...[job.to.floor[0],job.to.floor[1]+16,job.to.floor[2]]),tick:2,falls:0,teleports:0,metrics:{budgetHits:0}},true);
 assert.equal(c.result.status,'complete');
 assert.equal(chooseSurveyTarget(here,opts()).reason,'Passport');
 assert.equal(chooseSurveyTarget(here,{...opts(),passportGuidance:false}),null);
 assert.equal(chooseSurveyTarget(here,{visited:PASSPORT_LANDMARKS.map(m=>m.id)}),null);
 assert.equal(chooseSurveyTarget(here,{manual:'unknown'}),null);
});
test('relative turning signs follow actual donor heading; near footprint distinguishes above/below and airborne',()=>{
 const east={id:'east',floor:[100,0,0],radius:12};
 assert.equal(surveyGuide(s(),east).turn,'Right 90°');
 assert.equal(surveyGuide(s(0,16,0,-Math.PI/2),east).turn,'Ahead');
 assert.equal(surveyGuide(s(0,16,0,Math.PI/2),east).turn,'Behind');
 const north={...east,floor:[0,0,-100]};
 assert.equal(surveyGuide(s(0,16,0,-Math.PI/2),north).turn,'Left 90°');
 assert.equal(surveyGuide(s(0,16,0,Math.PI*2),north).turn,'Ahead');
 const under=s(cargo.floor[0],16,cargo.floor[2]);
 assert.deepEqual([surveyGuide(under,cargo).turn,surveyGuide(under,cargo).level,surveyGuide(under,cargo).atFloor],['At footprint','Floor 60 u above',false]);
 const correct=s(cargo.floor[0],cargo.floor[1]+8,cargo.floor[2],0,{tekkshotHalfHeight:8});
 assert.equal(surveyGuide(correct,cargo).atFloor,true);
 assert.equal(surveyGuide({...correct,contact:'AIR'},cargo).atFloor,false);
 assert.equal(surveyGuide({...correct,position:[NaN,0,0]},cargo),null);
 assert.equal(surveyGuide(s(cargo.floor[0],cargo.floor[1]+46,cargo.floor[2]),cargo).level,'Floor 30 u below');
});
test('read-only survey follows actual input movement at both rates, without changing simulation',()=>{
 for(const hz of [66,100]){
  const sim=createSimulation(city,{hz,tekkshotProfile:TEKKSHOT_DEFAULT,launch:0});
  const twin=createSimulation(city,{hz,tekkshotProfile:TEKKSHOT_DEFAULT,launch:0});
  const before=surveyGuide(sim.state,cargo).distance;
  for(let i=0;i<hz;i++){
   const input={forward:1,yaw:0};sim.step(input);twin.step(input);
   const snapshot=JSON.stringify(sim.state);
   const target=chooseSurveyTarget(sim.state,{manual:'cargo'});
   assert.ok(surveyGuide(sim.state,target.marker));
   assert.equal(JSON.stringify(sim.state),snapshot);
  }
  assert.deepEqual(sim.state.position,twin.state.position);
  assert.deepEqual(sim.state.velocity,twin.state.velocity);
  assert.ok(surveyGuide(sim.state,cargo).distance<before);
  assert.equal(sim.state.falls,0);
 }
});
test('SVG plan mounts once, updates only player transform and selected pin',()=>{
 const doc={createElementNS:(_,tag)=>new Node(tag)};
 class Node{
  constructor(tag){this.tag=tag;this.ownerDocument=doc;this.props={};this.children=[];this.classes=new Set();this.classList={add:x=>this.classes.add(x),remove:x=>this.classes.delete(x)};}
  setAttribute(k,v){this.props[k]=v;}append(c){this.children.push(c);}replaceChildren(...c){this.children=c;}
 }
 const svg=new Node('svg'),map=mountSurveyMap(svg,city),children=svg.children;
 const arrow=children.at(-1),pins=children.at(-2).children;
 map.update(s(-950,16,850,-Math.PI/2),cargo);
 assert.equal(arrow.props.transform,'translate(-950 850) rotate(90)');
 assert.equal(pins[0].classes.has('survey-selected'),true);
 map.update(s(-950,16,800,0),exchange);
 assert.equal(svg.children,children);assert.equal(pins[0].classes.has('survey-selected'),false);assert.equal(pins[1].classes.has('survey-selected'),true);
 map.update(s(),null);assert.equal(pins[1].classes.has('survey-selected'),false);
 assert.equal(svg.props.viewBox,'-1420 -1300 2840 2600');
});
