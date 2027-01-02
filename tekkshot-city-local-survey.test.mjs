import test from 'node:test';
import assert from 'node:assert/strict';
import {city,ductRiserCity,sortingArcadeCity,bellowsCity,returnBendCity,spoolwayCity,weighlockCity,flumeCity,accumulatorCity,reelBridgeCity,quenchLockCity,filterpressCity,condensateCity,switchgearCity,recuperatorCity,recuperatorBrowserV22,counterflowCity,slipbankCity,legacyCity} from './tekkshot-city.mjs';
import {surveyViewport,mountSurveyMap,buildSurveyPlan,surveyLandmarks,surveyGuide} from './tekkshot-wayfinding.mjs';
import {hashData} from './replay.mjs';
import {createSimulation} from './simulation.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
const scenes=[city,ductRiserCity,sortingArcadeCity,bellowsCity,returnBendCity,spoolwayCity,weighlockCity,flumeCity,accumulatorCity,reelBridgeCity,quenchLockCity,filterpressCity,condensateCity,switchgearCity,recuperatorCity,recuperatorBrowserV22,counterflowCity,slipbankCity,legacyCity];
const hashes=['f899523aaddf07d6','37a9d8159b60eb41','3d2c423df357e831','b47d0c319800055d','992f061169d0dd8d','e066af3c3cc38568','01c8372802cbee2c','5725000e6b640182','472b3fe5c61f1711','eec78124f5a2dec0','40cef7f9279ab2b5','8cf97cfc881a7428','0703e76d93a56fd1','6307ecc52a45cb11','cc18edc8df96115c','bdaff066a55f109a','f96c768da41d1c71','5c1c85c4048dbf30','6ffc951d6eb2b989'];
const state=(x,z)=>({position:[x,16,z],yaw:0,tekkshotHalfHeight:16,contact:'GROUND'});
test('bounded local north-up crop preserves aspect ratio and enlarges exact current narrow passages',()=>{
 const {bounds:b,street}=buildSurveyPlan(city),w=street.find(r=>r.id==='kilowatt-gate-west-jamb'),e=street.find(r=>r.id==='kilowatt-gate-east-jamb');
 const a=surveyViewport(b,[515,16,-150],'local'),district=surveyViewport(b,[515,16,-150]);
 assert.deepEqual(a,[160,-475,710,650]);assert.deepEqual(district,[-1420,-1300,2840,2600]);
 assert.equal(a[2]/a[3],b.w/b.d);
 const opening=e.x-(w.x+w.w);assert.equal(opening,82);
 assert.ok(280*opening/district[2]<9);assert.ok(280*opening/a[2]>32);
 assert.deepEqual(surveyViewport(b,[-1420,16,-1300],'local'),[-1420,-1300,710,650]);
 assert.deepEqual(surveyViewport(b,[1420,16,1300],'local'),[710,650,710,650]);
 assert.deepEqual(surveyViewport(b,[1e7,16,-1e7],'local'),[710,-1300,710,650]);
 assert.deepEqual(surveyViewport(b,[NaN,16,0],'local'),district);
 assert.deepEqual(surveyViewport(b,[0,16,0],'unknown'),district);
 assert.deepEqual(scenes.map(hashData),hashes);
 console.log(JSON.stringify({overviewGatePx:280*opening/district[2],localGatePx:280*opening/a[2],view:a,archives:scenes.length-1}));
});
test('SVG local scale follows position without remounting, changing contact or losing selected pin',()=>{
 const doc={createElementNS:(_,tag)=>new Node(tag)};
 class Node{
  constructor(tag){this.tag=tag;this.ownerDocument=doc;this.props={};this.children=[];this.classes=new Set();this.classList={add:x=>this.classes.add(x),remove:x=>this.classes.delete(x)};}
  setAttribute(k,v){this.props[k]=v;}append(c){this.children.push(c);}replaceChildren(...c){this.children=c;}
 }
 const svg=new Node('svg'),map=mountSurveyMap(svg,city),children=svg.children,[floor,street,raised,ramps,markers,arrow]=children;
 const selected=surveyLandmarks(city).find(m=>m.id==='kilowatt-gate-north'),pin=markers.children[surveyLandmarks(city).indexOf(selected)];
 const s=state(515,-150),receipt=JSON.stringify(s),cue=surveyGuide(s,selected);
 map.setLayer('grade');assert.ok(map.setScale('local'));map.update(s,selected);
 assert.equal(svg.props.viewBox,'160 -475 710 650');assert.equal(svg.props['data-survey-scale'],'local');
 assert.equal(arrow.props.transform,'translate(515 -150) rotate(0) scale(0.5)');
 assert.ok(pin.classes.has('survey-selected'));assert.equal(pin.props.r,'8.5');assert.ok(map.targetVisible);
 assert.equal(street.props.display,'inline');assert.equal(raised.props.display,'none');assert.equal(ramps.props.display,undefined);
 assert.equal(JSON.stringify(s),receipt);assert.deepEqual(surveyGuide(s,selected),cue);
 map.update(state(-1350,1200),selected);assert.equal(svg.props.viewBox,'-1420 650 710 650');assert.equal(map.targetVisible,false);assert.ok(pin.classes.has('survey-selected'));
 assert.equal(map.setScale('unknown'),false);assert.equal(map.scale,'local');
 assert.ok(map.setScale('district'));map.update(s,selected);
 assert.equal(svg.props.viewBox,'-1420 -1300 2840 2600');assert.equal(map.targetVisible,true);assert.equal(pin.props.r,'17');
 assert.equal(svg.children,children);assert.equal(arrow.props.transform,'translate(515 -150) rotate(0)');
 assert.equal(map.layer,'grade');assert.deepEqual(scenes.map(hashData),hashes);
});

test('local viewport follows actual ordinary simulation while leaving matched native state identical',()=>{
 const opts={hz:66,tekkshotProfile:TEKKSHOT_DEFAULT,launch:0},a=createSimulation(city,opts),b=createSimulation(city,opts),plan=buildSurveyPlan(city);
 const first=surveyViewport(plan.bounds,a.state.position,'local');
 for(let i=0;i<30;i++){
  a.step({forward:1,yaw:0});b.step({forward:1,yaw:0});
  const before=JSON.stringify(a.state),v=surveyViewport(plan.bounds,a.state.position,'local');
  assert.ok(a.state.position[0]>=v[0]&&a.state.position[0]<=v[0]+v[2]&&a.state.position[2]>=v[1]&&a.state.position[2]<=v[1]+v[3]);
  assert.equal(JSON.stringify(a.state),before);
 }
 assert.notDeepEqual(surveyViewport(plan.bounds,a.state.position,'local'),first);
 assert.deepEqual(a.state.position,b.state.position);assert.deepEqual(a.state.velocity,b.state.velocity);
 assert.equal(a.state.falls,0);assert.deepEqual(scenes.map(hashData),hashes);
});
