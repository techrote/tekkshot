import test from 'node:test';
import assert from 'node:assert/strict';
import {counterflowCity as city,slipbankCity,legacyCity,cityChunks} from './tekkshot-city.mjs';
import {COUNTERFLOW_SPAN_CHUNK,buildCounterflowSpan} from './tekkshot-city-counterflow-span.mjs';
import {compileCollisionWorld} from './simulation.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
import {TEKKSHOT_FLIGHT_DEFAULT} from './tekkshot-flight-systems.mjs';
import {createTekkshotRun,prepareTekkshotPlayback} from './tekkshot-replay.mjs';
const prefix=COUNTERFLOW_SPAN_CHUNK.id+'-',chunk=buildCounterflowSpan();
const profile={...TEKKSHOT_DEFAULT,unifiedStance:true,flightSuite:TEKKSHOT_FLIGHT_DEFAULT};
const dist=(p,x,z)=>Math.hypot(p[0]-x,p[2]-z);
const clean=s=>{assert.equal(s.invalid,false);assert.equal(s.falls,0);assert.equal(s.teleports,0);assert.equal(s.metrics.budgetHits,0);};
test('Counterflow Span is a real local geometry extension, preserves both old city descriptors and launch pads',()=>{
 assert.equal(cityChunks.at(-5),COUNTERFLOW_SPAN_CHUNK);
 assert.deepEqual(city.objects.filter(o=>o.id.startsWith(prefix)),chunk.objects);
 assert.deepEqual(city.objects.filter(o=>!o.id.startsWith(prefix)),slipbankCity.objects);
 assert.deepEqual(city.launchPads,slipbankCity.launchPads);
 assert.deepEqual(slipbankCity.objects.filter(o=>!o.id.startsWith('west-slipbank-')),legacyCity.objects);
 assert.deepEqual(buildCounterflowSpan(JSON.parse(JSON.stringify(COUNTERFLOW_SPAN_CHUNK))),chunk);
 const shifted=buildCounterflowSpan({...COUNTERFLOW_SPAN_CHUNK,origin:[1040,10,-880]});
 for(let i=0;i<chunk.objects.length;i++){
  const a=chunk.objects[i],b=shifted.objects[i];assert.equal(a.id,b.id);
  if(a.pos)assert.deepEqual(b.pos,a.pos.map((x,j)=>x+[20,10,20][j]));
  if(a.triangles)assert.deepEqual(b.triangles,a.triangles.map(t=>t.map(v=>v.map((x,j)=>x+[20,10,20][j]))));
 }
 const world=compileCollisionWorld(city),old=compileCollisionWorld(slipbankCity),newRecords=world.records.filter(r=>r.object.id.startsWith(prefix));
 assert.deepEqual(world.records.filter(r=>!r.object.id.startsWith(prefix)),old.records);
 assert.equal(world.triggers.length,old.triggers.length);
 assert.equal(newRecords.length,8);
 assert.equal(newRecords.filter(r=>r.type==='triangle').length,4);
 assert.equal(newRecords.filter(r=>r.object.kind==='platform').length,2);
 assert.throws(()=>buildCounterflowSpan({...COUNTERFLOW_SPAN_CHUNK,gap:[220,225]}),/envelope/);
 assert.throws(()=>buildCounterflowSpan({...COUNTERFLOW_SPAN_CHUNK,deck:[90,200,0]}),/envelope/);
});
function driver(hz,scene=city){
 const run=createTekkshotRun(scene,{hz,trace:true,tekkshotProfile:profile,launch:0}),s=run.sim;
 const hits=new Set();let maxY=0;
 const step=input=>{const state=run.step(input);clean(state);maxY=Math.max(maxY,state.position[1]);
  for(const c of state.trace.contacts)if(c.id.startsWith(prefix)&&c.normal[1]>.5)hits.add(c.id);
  return state;};
 function move([x,z]){
  for(let i=0;i<hz*15;i++){
   const dx=x-s.state.position[0],dz=z-s.state.position[2];if(Math.hypot(dx,dz)<25)break;
   step({forward:1,yaw:Math.atan2(-dx,-dz)});
  }for(let i=0;i<Math.ceil(hz*.65);i++)step({});
  for(let i=0;i<30;i++){
   const dx=x-s.state.position[0],dz=z-s.state.position[2],d=Math.hypot(dx,dz);if(d<5)break;
   for(let j=0;j<Math.max(1,Math.min(Math.ceil(hz*.10),Math.floor(d/10)));j++)step({forward:1,yaw:Math.atan2(-dx,-dz)});
   for(let j=0;j<Math.ceil(hz*.45);j++)step({});
  }
  assert.ok(dist(s.state.position,x,z)<7,JSON.stringify({target:[x,z],actual:s.state.position}));assert.equal(s.state.contact,'GROUND');
  return [...s.state.position];
 }
 const arrive=()=>{move([950,850]);move([950,-350]);};
 return {run,s,step,move,arrive,hits,maxY:()=>maxY};
}
for(const hz of [66,100]){
 test(hz+' Hz continuous grade apron, old ring unchanged and connects to both ends',()=>{
  const a=driver(hz),b=driver(hz,slipbankCity);a.arrive();b.arrive();
  assert.deepEqual(a.s.state.position,b.s.state.position);assert.deepEqual(a.s.state.velocity,b.s.state.velocity);
  for(const target of [chunk.landmarks.gradeSouth,chunk.landmarks.gradeGap,chunk.landmarks.gradeNorth]){
   const p=a.move(target);assert.ok(Math.abs(p[1]-16)<.03,JSON.stringify(p));
  }
  a.move([950,-920]);a.move([950,-350]);assert.equal(a.hits.size,0);assert.ok(a.maxY()<17);
 });
 for(const jump of [true,false])test(hz+' Hz matched '+(jump?'deliberate deck jump':'missed deck jump and grade recovery'),()=>{
   const a=driver(hz);a.arrive();a.move(chunk.landmarks.southMouth);a.move(chunk.landmarks.southDeck);
   assert.ok(Math.abs(a.s.state.position[1]-76)<.03,JSON.stringify(a.s.state.position));
   let fired=false,landing=null,lowest=Infinity,high=0,firstAir=null;
   for(let i=0;i<hz*3;i++){
    const [x,y,z]=a.s.state.position;
    const press=jump&&!fired&&z<=-538;
    if(press)fired=true;
    const state=a.step({forward:1,yaw:0,jump:press});const p=state.position;
    high=Math.max(high,p[1]);
    if(p[2]<-560&&p[2]>-680)lowest=Math.min(lowest,p[1]);
    if(state.contact==='AIR'&&!firstAir)firstAir=[...p];
    if(state.contact==='GROUND'&&p[2]<-690){landing=[...p];break;}
    if(!jump&&p[1]<17&&p[2]<-568&&p[2]>-664){landing=[...p];break;}
   }
   console.log(JSON.stringify({hz,jump,landing,lowest,high,firstAir,hits:[...a.hits],pos:a.s.state.position}));
   assert.ok(firstAir);
   if(jump){
    assert.ok(fired&&landing&&landing[1]>75&&landing[2]<-680);
    assert.ok(a.hits.has(prefix+'north-deck'));
    a.move(chunk.landmarks.northDeck);a.move(chunk.landmarks.northMouth);a.move([950,-920]);
   }else{
    assert.ok(landing&&landing[1]<17);
    assert.equal(a.hits.has(prefix+'north-deck'),false);
    for(let i=0;i<Math.ceil(hz*.4);i++)a.step({});
    assert.equal(a.s.state.contact,'GROUND');assert.ok(Math.abs(a.s.state.position[1]-16)<.03);
    a.move(chunk.landmarks.gradeGap);a.move(chunk.landmarks.gradeNorth);a.move(chunk.landmarks.northMouth);
    a.move(chunk.landmarks.northDeck);assert.ok(a.s.state.position[1]>75);
    a.move(chunk.landmarks.northMouth);a.move([950,-920]);
   }
   const replay=a.run.exportReplay(),v=prepareTekkshotPlayback(JSON.stringify(replay),city);while(!v.done)v.step();assert.equal(v.final,replay.final);
   assert.throws(()=>prepareTekkshotPlayback(JSON.stringify(replay),slipbankCity),/identity mismatch/);
 });
}
