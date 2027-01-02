import test from 'node:test';
import assert from 'node:assert/strict';
import {sortingArcadeCity as city,bellowsCity,returnBendCity,spoolwayCity} from './tekkshot-city.mjs';
import {surveyLandmarks,chooseSurveyTarget,surveyGuide,mountSurveyMap} from './tekkshot-wayfinding.mjs';
import {PASSPORT_LANDMARKS} from './tekkshot-passport.mjs';
import {createTekkshotRun} from './tekkshot-replay.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
import {hashData} from './replay.mjs';

test('exploration pins are scene-scoped, manually selected and independent of passport/courier',()=>{
 const landmarks=surveyLandmarks(city),pin=landmarks.at(-1);
 assert.equal(landmarks.length,11);
 assert.equal(surveyLandmarks(bellowsCity).length,9);
 assert.equal(surveyLandmarks(returnBendCity).length,7);
 assert.equal(surveyLandmarks(spoolwayCity).length,5);
 assert.deepEqual(landmarks.slice(0,5),PASSPORT_LANDMARKS);
 assert.equal(new Set(landmarks.map(m=>m.id)).size,11);
 const s={position:[820,16,785],yaw:0,tekkshotHalfHeight:16,contact:'GROUND'};
 const prior=JSON.stringify(s),courierTarget=PASSPORT_LANDMARKS[0];
 assert.deepEqual(chooseSurveyTarget(s,{manual:pin.id,landmarks,courierTarget}),{marker:pin,reason:'Pinned'});
 assert.equal(surveyGuide(s,pin).atFloor,true);
 assert.equal(chooseSurveyTarget(s,{manual:pin.id,landmarks:surveyLandmarks(bellowsCity),courierTarget}).reason,'Courier');
 assert.equal(chooseSurveyTarget(s,{landmarks,visited:PASSPORT_LANDMARKS.map(m=>m.id)}),null);
 assert.ok(PASSPORT_LANDMARKS.includes(chooseSurveyTarget(s,{landmarks,visited:[]}).marker));
 assert.equal(chooseSurveyTarget(s,{landmarks,courierTarget,passportGuidance:false}).marker,courierTarget);
 assert.equal(chooseSurveyTarget(s,{landmarks,passportGuidance:false,visited:[]}),null);
 assert.equal(JSON.stringify(s),prior);
 assert.equal(hashData(city),'3d2c423df357e831');
});

test('six authored grade mouths hold actual native standing capsule without falls or displacement',()=>{
 for(const m of surveyLandmarks(city).filter(m=>m.feature)){
  const [x,y,z]=m.floor;
  // Test-only spawn at each marked destination; no route replay or player teleport.
  const run=createTekkshotRun({...city,spawn:[x,y+16.01,z]},{hz:66,launch:0,tekkshotProfile:TEKKSHOT_DEFAULT});
  for(let i=0;i<66;i++)run.step({});
  const s=run.sim.state;
  assert.equal(s.contact,'GROUND');assert.equal(s.invalid,false);assert.equal(s.falls,0);
  assert.ok(Math.hypot(s.position[0]-x,s.position[2]-z)<.001);
  assert.ok(Math.abs(s.position[1]-16.001)<.001);
  assert.equal(surveyGuide(s,m).atFloor,true);
  console.log(m.id,JSON.stringify(s.position),s.contact);
 }
});

test('SVG highlights selected exploration pin and clears it on target change',()=>{
 const doc={createElementNS:(_,tag)=>new Element(tag)};
 class Element{
  constructor(tag){this.tag=tag;this.ownerDocument=doc;this.props={};this.children=[];this.classes=new Set();this.classList={add:x=>this.classes.add(x),remove:x=>this.classes.delete(x)};}
  setAttribute(k,v){this.props[k]=v;}append(c){this.children.push(c);}replaceChildren(...c){this.children=c;}
 }
 const svg=new Element('svg'),map=mountSurveyMap(svg,city),pins=svg.children[4].children;
 assert.equal(pins.length,11);assert.equal(pins[10].props.r,'17');
 const state={position:[820,16,785],yaw:0};
 map.update(state,surveyLandmarks(city).at(-1));
 assert.ok(pins[10].classes.has('survey-selected'));
 map.update(state,PASSPORT_LANDMARKS[0]);
 assert.ok(!pins[10].classes.has('survey-selected'));assert.ok(pins[0].classes.has('survey-selected'));
 const old=new Element('svg');mountSurveyMap(old,spoolwayCity);assert.equal(old.children[4].children.length,5);
});
