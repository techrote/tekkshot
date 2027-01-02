import test from 'node:test';
import assert from 'node:assert/strict';
import {createSpeedLens,lensTarget,LENS_DEFAULT,loadLensMode,saveLensMode} from './tekkshot-speed-lens.mjs';
import {createTekkshotRun,prepareTekkshotPlayback} from './tekkshot-replay.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
import {TEKKSHOT_FLIGHT_DEFAULT} from './tekkshot-flight-systems.mjs';
import {yard} from './tekkshot-yard.mjs';

const frame=(tick,speed,extra={})=>({tick,velocity:[speed,0,0],falls:0,teleports:0,events:[],...extra});
const near=(a,b,tol=1e-9)=>assert.ok(Math.abs(a-b)<tol,`${a} != ${b}`);

test('Camera presets respond to earned planar speed, not running normally or vertical jet alone',()=>{
 assert.equal(LENS_DEFAULT,'momentum');assert.equal(lensTarget('momentum',[250,0,0]),95);
 assert.equal(lensTarget('momentum',[0,2000,0]),95);assert.equal(lensTarget('momentum',[0,-8000,0]),95);
 assert.equal(lensTarget('momentum',[1400,0,0]),104);assert.equal(lensTarget('wide',[5000,0,0]),113);
 assert.equal(lensTarget('steady',[5000,0,0]),95);assert.equal(lensTarget('momentum',[Infinity,0,0]),95);
 assert.equal(lensTarget('momentum',[-800,0,600]),lensTarget('momentum',[1000,0,0]));
 assert.throws(()=>lensTarget('constructor',[0,0,0]));
});
test('Smooth exponential response is rate-equivalent and cannot add repeat-tick boost',()=>{
 const outcomes=[];
 for(const hz of [66,100]){
  const lens=createSpeedLens();lens.reset(frame(0,0));
  for(let i=1;i<=hz/2;i++)lens.advance(frame(i,1400),hz);
  const boost=lens.sample();assert.ok(boost>103&&boost<104);
  lens.advance(frame(hz/2,50000),hz);assert.equal(lens.sample(),boost);
  assert.ok(lens.sample(0)<boost&&lens.sample(.5)>lens.sample(0)&&lens.sample(.5)<boost);
  for(let i=hz/2+1;i<=hz;i++)lens.advance(frame(i,0),hz);
  const release=lens.sample();assert.ok(release>96&&release<98);
  outcomes.push([boost,release]);
 }
 for(let i=0;i<2;i++)near(outcomes[0][i],outcomes[1][i]);
});
test('Teleport, fall and discontinuity cut lens history; optional steady and wide lenses are bounded',()=>{
 const l=createSpeedLens('wide');l.reset(frame(0,0));
 for(let i=1;i<=66;i++)l.advance(frame(i,1400),66);assert.ok(l.sample()>112.9);
 l.advance(frame(67,1400,{teleports:1,events:[{type:'teleport'}]}),66);assert.equal(l.sample(),103);assert.equal(l.sample(0),103);
 l.advance(frame(68,1400,{teleports:1}),66);assert.ok(l.sample()>103);
 l.advance(frame(69,1400,{teleports:1,falls:1,events:[{type:'fall'}]}),66);assert.equal(l.sample(),103);
 l.advance(frame(81,1400,{teleports:1,falls:1}),66);assert.equal(l.sample(),103);
 l.advance(frame(82,1400,{teleports:1,falls:1,done:true}),66);assert.equal(l.sample(),103);
 l.setMode('steady',frame(0,0));for(let i=1;i<=100;i++)l.advance(frame(i,10000),100);assert.equal(l.sample(),95);
});
test('Local lens preference validates choices and gracefully falls back when storage unavailable',()=>{
 const values=new Map(),storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
 assert.equal(loadLensMode(storage),'momentum');assert.equal(saveLensMode(storage,'wide'),true);assert.equal(loadLensMode(storage),'wide');
 assert.equal(saveLensMode(storage,'constructor'),false);assert.equal(loadLensMode(storage),'wide');
 assert.equal(loadLensMode(null),'momentum');assert.equal(saveLensMode(null,'steady'),false);
});
for(const hz of [66,100])test(hz+' Hz live physical bullet jump expands lens while all three observers preserve exact recorded inputs/identity',()=>{
 const options={hz,launch:0,tekkshotProfile:{...TEKKSHOT_DEFAULT,unifiedStance:true,flightSuite:TEKKSHOT_FLIGHT_DEFAULT}};
 const baseline=createTekkshotRun(yard,options),candidate=createTekkshotRun(yard,options);
 const lenses=['momentum','steady','wide'].map(m=>createSpeedLens(m));
 for(const l of lenses)l.reset(candidate.sim.state);
 let peak=95,steady=95,wide=103,seen=0;
 for(let i=0;i<Math.round(hz*1.6);i++){
  const input=i<Math.round(hz*.2)?{}:i===Math.round(hz*.2)?{crouch:true,ctrl:true,jump:true,pitch:.1}:{forward:1,pitch:.1};
  baseline.step(input);candidate.step(input);
  if(candidate.sim.state.events.some(e=>e.type==='jump'&&e.technique==='bullet-jump'))seen++;
  for(const l of lenses)l.advance(candidate.sim.state,hz);
  peak=Math.max(peak,lenses[0].sample());steady=Math.max(steady,lenses[1].sample());wide=Math.max(wide,lenses[2].sample());
 }
 assert.equal(seen,1);assert.ok(peak>102&&peak<=104);assert.equal(steady,95);assert.ok(wide>110&&wide<=113);
 const data=candidate.exportReplay();assert.deepEqual(data,baseline.exportReplay());
 const replay=prepareTekkshotPlayback(JSON.stringify(data),yard);while(!replay.done)replay.step();assert.equal(replay.final,data.final);
 console.log(hz+' Hz physical bullet jump: FOV peak '+peak.toFixed(2)+' steady '+steady+' wide '+wide.toFixed(2)+' exact final '+data.final);
});
