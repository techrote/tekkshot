import test from 'node:test';
import assert from 'node:assert/strict';
import {city,ductRiserCity,sortingArcadeCity,bellowsCity,returnBendCity,spoolwayCity,weighlockCity,flumeCity,accumulatorCity,reelBridgeCity,quenchLockCity,filterpressCity,condensateCity,switchgearCity,recuperatorCity,recuperatorBrowserV22,counterflowCity,slipbankCity,legacyCity} from './tekkshot-city.mjs';
import {mountSurveyMap,buildSurveyPlan} from './tekkshot-wayfinding.mjs';
import {PASSPORT_LANDMARKS} from './tekkshot-passport.mjs';
import {hashData} from './replay.mjs';

const scenes=[city,ductRiserCity,sortingArcadeCity,bellowsCity,returnBendCity,spoolwayCity,weighlockCity,flumeCity,accumulatorCity,reelBridgeCity,quenchLockCity,filterpressCity,condensateCity,switchgearCity,recuperatorCity,recuperatorBrowserV22,counterflowCity,slipbankCity,legacyCity];
const hashes=['f899523aaddf07d6','37a9d8159b60eb41','3d2c423df357e831','b47d0c319800055d','992f061169d0dd8d','e066af3c3cc38568','01c8372802cbee2c','5725000e6b640182','472b3fe5c61f1711','eec78124f5a2dec0','40cef7f9279ab2b5','8cf97cfc881a7428','0703e76d93a56fd1','6307ecc52a45cb11','cc18edc8df96115c','bdaff066a55f109a','f96c768da41d1c71','5c1c85c4048dbf30','6ffc951d6eb2b989'];
test('survey layers are independent of every current/archived city descriptor',()=>{
 assert.deepEqual(scenes.map(hashData),hashes);
});

// Lightweight host interface witness. This is not a real browser.
test('all, grade, and upper SVG groups switch without changing plan, pins or player',()=>{
 const doc={createElementNS:(_,tag)=>new Node(tag)};
 class Node{
  constructor(tag){this.tag=tag;this.ownerDocument=doc;this.props={};this.children=[];this.classes=new Set();this.classList={add:x=>this.classes.add(x),remove:x=>this.classes.delete(x)};}
  setAttribute(k,v){this.props[k]=v;}append(c){this.children.push(c);}replaceChildren(...c){this.children=c;}
 }
 const plan=buildSurveyPlan(city),svg=new Node('svg'),map=mountSurveyMap(svg,city);
 const children=svg.children,[floor,street,raised,ramps,markers,arrow]=children;
 assert.equal(street.children.length,plan.street.length);assert.equal(raised.children.length,plan.raised.length);assert.equal(ramps.children.length,plan.ramps.length);
 // Real overlapping city structures are represented separately.
 assert.ok(plan.street.some(r=>r.id.startsWith('cable-spoolway-')));
 assert.ok(plan.raised.some(r=>r.id.startsWith('relay-')));
 assert.ok(plan.ramps.some(r=>r.id.startsWith('cable-spoolway-')));
 const state={position:[-950,16,850],yaw:0},before=JSON.stringify(state);
 map.update(state,PASSPORT_LANDMARKS[0]);
 assert.equal(map.layer,'all');assert.equal(svg.props['data-survey-layer'],'all');
 assert.equal(map.setLayer('grade'),true);assert.equal(map.layer,'grade');
 assert.equal(street.props.display,'inline');assert.equal(raised.props.display,'none');
 assert.equal(ramps.props.display,undefined);assert.equal(markers.props.display,undefined);assert.equal(floor.props.display,undefined);
 assert.equal(map.setLayer('not-a-layer'),false);assert.equal(map.layer,'grade');
 assert.equal(map.setLayer('upper'),true);assert.equal(street.props.display,'none');assert.equal(raised.props.display,'inline');
 assert.equal(map.setLayer('all'),true);assert.equal(street.props.display,'inline');assert.equal(raised.props.display,'inline');
 assert.equal(svg.children,children);assert.equal(markers.children[0].classes.has('survey-selected'),true);
 assert.equal(arrow.props.transform,'translate(-950 850) rotate(0)');
 assert.equal(JSON.stringify(state),before);assert.deepEqual(scenes.map(hashData),hashes);
 console.log(JSON.stringify({street:street.children.length,upper:raised.children.length,rampTriangles:ramps.children.length,pins:markers.children.length,archives:hashes}));
});
