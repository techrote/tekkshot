import test from 'node:test';
import assert from 'node:assert/strict';
import {createSimulation,compileCollisionWorld} from './simulation.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
import {city,flumeCity,accumulatorCity,filterpressCity,quenchLockCity,cityWaypoints,cityChunks} from './tekkshot-city.mjs';
import {MARKET_CHUNK,buildMarketChunk,validateMarketChunk} from './tekkshot-city-market.mjs';
import {RELAY_CHUNKS,buildRelayChunk,buildRelayWalk} from './tekkshot-city-relay.mjs';
import {RAIL_CHUNKS,buildRailCourt,buildRailChunk} from './tekkshot-city-rail.mjs';
import {DUCT_CHUNKS,buildDuctway,buildDuctChunk} from './tekkshot-city-duct.mjs';
import {SETTLER_CHUNK,buildSettlers} from './tekkshot-city-settlers.mjs';
import {TRANSFER_CHUNK,buildTransfer} from './tekkshot-city-drydock.mjs';
import {KILN_CHUNK,buildKiln} from './tekkshot-city-kiln.mjs';
import {FREIGHT_LINK_CHUNK,buildFreightLink} from './tekkshot-city-freightlink.mjs';
import {CROSSDECK_CHUNK,buildCrossdeck} from './tekkshot-city-crossdeck.mjs';
import {KILOWATT_CHUNK,buildKilowatt} from './tekkshot-city-kilowatt.mjs';
import {FANCOURT_CHUNK,buildFanCourt} from './tekkshot-city-fancourt.mjs';
import {PRESSYARD_CHUNK,buildPressyard} from './tekkshot-city-pressyard.mjs';
import {INTERLOCK_CHUNK,buildInterlock} from './tekkshot-city-interlock.mjs';
import {EXCITER_CHUNK,buildExciterHall} from './tekkshot-city-exciter.mjs';
const horizontal=v=>Math.hypot(v[0],v[2]);

test('shared collision scene owns every structural descriptor and decorative parts stay explicitly visual-only',()=>{
 const ids=city.objects.map(o=>o.id),world=compileCollisionWorld(city),records=new Set(world.records.map(r=>r.object.id));
 assert.equal(new Set(ids).size,ids.length);assert.ok(ids.length>500);assert.equal(world.triggers.length,0);
 for(const object of city.objects){
  if(object.decorative){assert.equal(records.has(object.id),false);assert.equal(object.kind,'facade-detail');}
  else assert.equal(records.has(object.id),true,object.id);
  assert.ok(Number.isInteger(object.color));
  if(object.size)assert.ok(object.size.every(x=>Number.isFinite(x)&&x>0),object.id);
 }
 assert.equal(world.triangles,168);
 assert.equal(compileCollisionWorld(filterpressCity).records.length,360,'Five physical Filter Press Arcade structures augment v24');
 assert.equal(compileCollisionWorld(quenchLockCity).records.length,364,'Four physical Quench Lock structures augment v25');
 assert.equal(compileCollisionWorld(accumulatorCity).records.length,370,'Three physical Accumulator Court structures augment v27');
 assert.equal(compileCollisionWorld(flumeCity).records.length,375,'Turbine Flume adds four triangle records and one ridge');
 assert.equal(world.records.length,422,'Return Bend builds on Cable Spoolway with 24 continuous triangles');
 assert.deepEqual(city.spawn,[-950,16.01,850]);
 console.log(JSON.stringify({objects:ids.length,physicalRecords:world.records.length,rampTriangles:world.triangles,renderOnly:city.objects.filter(o=>o.decorative).length}));
});

// A deterministic test driver applies ordinary movement and camera input.
// No state writes, teleports, hidden forces, or live game autorouting.
function witness(hz,points,scene=city,slowAfter=Infinity,traceIds=[]){
 const sim=createSimulation(scene,{hz,trace:traceIds.length>0,tekkshotProfile:TEKKSHOT_DEFAULT});
 let maxY=-Infinity,peak=0,contactBudget=0,fanSurfTicks=0;const legs=[],contacts=Object.fromEntries(traceIds.map(id=>[id,0]));
 function step(input){
  sim.step(input);maxY=Math.max(maxY,sim.state.position[1]);peak=Math.max(peak,horizontal(sim.state.velocity));
  contactBudget+=sim.state.metrics.budgetHits;
  for(const id of traceIds)if(sim.state.trace.contacts.some(c=>c.id===id&&c.normal[1]>.5))contacts[id]++;
  const [x,,z]=sim.state.position;if(x>-752&&x<-405&&z>-375&&z<-305&&sim.state.contact==='SURF'&&sim.state.surface==='surf')fanSurfTicks++;
 }
 for(const [leg,[x,z]] of points.slice(1).entries()){
  let i=0;for(;i<17*hz;i++){
   let [px,,pz]=sim.state.position;
   if(Math.hypot(x-px,z-pz)<24)break;
   step({forward:leg>=slowAfter ? .45 : 1,yaw:Math.atan2(px-x,pz-z)});
  }
  for(let j=0;j<Math.ceil(.55*hz);j++)step({});
  const p=sim.state.position;
  legs.push({reached:i<17*hz,distance:Math.hypot(x-p[0],z-p[2]),position:p.map(v=>+v.toFixed(2)),ticks:i});
 }
 return {legs,maxY,peak,contactBudget,fanSurfTicks,contacts,falls:sim.state.falls,invalid:sim.state.invalid,teleports:sim.state.teleports};
}
const clean=r=>{assert.equal(r.falls,0);assert.equal(r.invalid,false);assert.equal(r.teleports,0);assert.equal(r.contactBudget,0);};
for(const hz of [66,100]){
 for(const route of ['loop','service','cargo','bank']){
  test(hz+' Hz '+route+' physical route from same start',()=>{
   const r=witness(hz,cityWaypoints[route]);clean(r);
   assert.ok(r.legs.every(l=>l.reached&&l.distance<70),JSON.stringify(r));
   assert.ok(r.peak>=249);
   if(route==='cargo'){assert.ok(r.maxY>=76&&r.maxY<100);assert.ok(Math.abs(r.legs[2].position[1]-76)<.1);}
   if(route==='bank'){assert.ok(r.maxY>=35&&r.maxY<60);assert.ok(r.peak>280);}
   if(route==='loop'||route==='service')assert.ok(r.maxY<17);
   console.log(JSON.stringify({hz,route,peak:+r.peak.toFixed(2),maxY:+r.maxY.toFixed(2),ticks:r.legs.map(l=>l.ticks),last:r.legs.at(-1).position}));
  });
 }
 test(hz+' Hz solid freight obstacle rejects direct path',()=>{
  const r=witness(hz,cityWaypoints.blocked);clean(r);
  assert.equal(r.legs[0].reached,true);assert.equal(r.legs[1].reached,false);
  assert.ok(r.legs[1].position[2]>760);
 });
}

test('Exchange chunk local authoring roundtrip, validated dimensions and exact collision placement',()=>{
 assert.equal(cityChunks[0],MARKET_CHUNK);
 const original=buildMarketChunk(),copy=JSON.parse(JSON.stringify(MARKET_CHUNK));
 assert.deepEqual(buildMarketChunk(copy),original);
 const translated=buildMarketChunk({...copy,origin:[370,0,390]});
 assert.deepEqual(translated.landmarks.center,[original.landmarks.center[0]+100,original.landmarks.center[1]+200]);
 for(const [i,o] of original.objects.entries()){
  const other=translated.objects[i];
  assert.equal(o.id,other.id);
  if(o.pos)assert.deepEqual(other.pos,[o.pos[0]+100,o.pos[1],o.pos[2]+200]);
  if(o.triangles)assert.deepEqual(other.triangles,o.triangles.map(t=>t.map(p=>[p[0]+100,p[1],p[2]+200])));
 }
 copy.portals.west=[170,182];
 assert.throws(()=>validateMarketChunk(copy),/portal/);
});
for(const hz of [66,100]){
 for(const route of ['exchangeEast','exchangeNorth','exchangeMezzanine']){
  test(hz+' Hz '+route+' uses actual doors and platform',()=>{
   const r=witness(hz,cityWaypoints[route]);clean(r);
   console.log(JSON.stringify({hz,route,peak:+r.peak.toFixed(2),maxY:+r.maxY.toFixed(2),ticks:r.legs.map(l=>l.ticks),last:r.legs.at(-1).position}));
   assert.ok(r.legs.every(l=>l.reached&&l.distance<70),JSON.stringify(r));
   assert.ok(r.peak>=249);
   if(route==='exchangeMezzanine'){assert.ok(r.maxY>=56&&r.maxY<80);assert.ok(Math.abs(r.legs[5].position[1]-56)<.1);}
   else assert.ok(r.maxY<17);
  });
 }
 test(hz+' Hz neighboring closed wall and displaced portal reject the old through-line',()=>{
  const r=witness(hz,cityWaypoints.exchangeBlocked);clean(r);
  console.log(JSON.stringify({hz,route:'exchangeBlocked',last:r.legs.at(-1).position}));
  assert.equal(r.legs.at(-1).reached,false);
  assert.ok(r.legs.at(-1).position[0]<260);
  const spec=JSON.parse(JSON.stringify(MARKET_CHUNK));spec.portals.west=[42,102];
  const modified={...city,objects:[...city.objects.filter(o=>!o.id.startsWith('market-exchange-')),...buildMarketChunk(spec).objects]};
  const changed=witness(hz,cityWaypoints.exchangeEast.slice(0,5),modified);clean(changed);
  assert.equal(changed.legs.at(-1).reached,false);assert.ok(changed.legs.at(-1).position[0]<260);
 });
}

test('Relay two local source chunks have a flush physical seam and deterministic portable geometry',()=>{
 const copy=JSON.parse(JSON.stringify(RELAY_CHUNKS)),original=buildRelayWalk();
 assert.deepEqual(cityChunks.slice(1,3),RELAY_CHUNKS);
 assert.deepEqual(buildRelayWalk(copy),original);
 const translated=copy.map(r=>({...r,origin:[r.origin[0]-300,r.origin[1]+5,r.origin[2]+700]}));
 const moved=buildRelayWalk(translated);
 assert.deepEqual(moved.landmarks.seam,[original.landmarks.seam[0]-300,original.landmarks.seam[1]+5,original.landmarks.seam[2]+700]);
 for(const [i,o] of original.objects.entries()){
  const other=moved.objects[i];assert.equal(o.id,other.id);
  if(o.pos)assert.deepEqual(other.pos,[o.pos[0]-300,o.pos[1]+5,o.pos[2]+700]);
  if(o.triangles)assert.deepEqual(other.triangles,o.triangles.map(t=>t.map(p=>[p[0]-300,p[1]+5,p[2]+700])));
 }
 copy[1].origin[2]+=2;
 assert.throws(()=>buildRelayWalk(copy),/seam/);
 assert.throws(()=>buildRelayChunk({...copy[0],deckY:90}),/envelope/);
});
for(const hz of [66,100]){
 test(hz+' Hz Relay physical upper transfer from the existing east street',()=>{
  const r=witness(hz,cityWaypoints.relayDeck,city,3);clean(r);
  console.log(JSON.stringify({hz,route:'relayDeck',peak:+r.peak.toFixed(2),maxY:+r.maxY.toFixed(2),legs:r.legs}));
  assert.ok(r.legs.every(l=>l.reached&&l.distance<70),JSON.stringify(r));
  assert.ok(r.peak>=249);
  for(const i of [3,4,5])assert.ok(Math.abs(r.legs[i].position[1]-86)<.1,JSON.stringify(r));
  assert.ok(r.legs[3].position[2]<-590 && r.legs[5].position[2]>-550,JSON.stringify(r));
  assert.ok(r.legs[6].position[1]<17);
 });
 test(hz+' Hz Relay ground aisle remains open beneath the same structural seam',()=>{
  const r=witness(hz,cityWaypoints.relayUnder);clean(r);
  console.log(JSON.stringify({hz,route:'relayUnder',maxY:+r.maxY.toFixed(2),legs:r.legs}));
  assert.ok(r.legs.every(l=>l.reached&&l.distance<70),JSON.stringify(r));
  assert.ok(r.maxY<17);
  assert.ok(r.legs[2].position[0]<820);
 });
 test(hz+' Hz Removing the south chunk physically loses the deck instead of a scripted transfer',()=>{
  const scene={...city,objects:city.objects.filter(o=>!o.id.startsWith('relay-south-'))};
  const r=witness(hz,cityWaypoints.relayDeck.slice(0,7),scene,3);clean(r);
  console.log(JSON.stringify({hz,route:'relayMissing',maxY:+r.maxY.toFixed(2),legs:r.legs}));
  assert.ok(r.legs.every(l=>l.reached&&l.distance<70));
  assert.ok(Math.abs(r.legs[3].position[1]-86)<.1);
  assert.ok(r.legs.at(-1).position[1]<17,JSON.stringify(r));
 });
}

test('Rail court independently editable seam and translation',()=>{
 const copy=JSON.parse(JSON.stringify(RAIL_CHUNKS)),original=buildRailCourt();
 assert.deepEqual(cityChunks.slice(3,5),RAIL_CHUNKS);
 assert.deepEqual(buildRailCourt(copy),original);
 const moved=buildRailCourt(copy.map(s=>({...s,origin:[s.origin[0]+10,s.origin[1]+3,s.origin[2]-40]})));
 for(const [i,o] of original.objects.entries())assert.deepEqual(moved.objects[i].pos,[o.pos[0]+10,o.pos[1]+3,o.pos[2]-40]);
 copy[1].origin[2]++;
 assert.throws(()=>buildRailCourt(copy),/seam/);
 assert.throws(()=>buildRailChunk({...copy[1],crossing:10}),/envelope/);
});
for(const hz of [66,100]){
 for(const route of ['railThrough','railCross'])test(hz+' Hz '+route+' physically uses the rail court',()=>{
  const r=witness(hz,cityWaypoints[route],city,1);clean(r);
  assert.ok(r.legs.every(l=>l.reached&&l.distance<70),JSON.stringify(r));assert.ok(r.maxY<17,JSON.stringify(r));
  console.log(JSON.stringify({hz,route,maxY:r.maxY,legs:r.legs}));
 });
 test(hz+' Hz rail blocks approach away from crossing, negative control',()=>{
  const r=witness(hz,cityWaypoints.railBlocked,city,1);clean(r);
  assert.equal(r.legs.at(-1).reached,false,JSON.stringify(r));
  const absent={...city,objects:city.objects.filter(o=>!o.id.startsWith('rail-north-'))};
  const c=witness(hz,cityWaypoints.railBlocked,absent,1);clean(c);
  assert.equal(c.legs.at(-1).reached,true,JSON.stringify(c));
 });
}


test('Ductway source records roundtrip, translate solids and ramps and reject a discontinuous seam',()=>{
 const specs=JSON.parse(JSON.stringify(DUCT_CHUNKS)),source=buildDuctway();
 assert.deepEqual(cityChunks.slice(5,7),DUCT_CHUNKS);assert.deepEqual(buildDuctway(specs),source);
 const moved=buildDuctway(specs.map(s=>({...s,origin:[s.origin[0]+40,s.origin[1]+8,s.origin[2]+60]})));
 for(const [i,o] of source.objects.entries()){const m=moved.objects[i];if(o.pos)assert.deepEqual(m.pos,[o.pos[0]+40,o.pos[1]+8,o.pos[2]+60]);if(o.triangles)assert.deepEqual(m.triangles,o.triangles.map(t=>t.map(p=>[p[0]+40,p[1]+8,p[2]+60])));}
 specs[1].origin[0]++;assert.throws(()=>buildDuctway(specs),/seam/);assert.throws(()=>buildDuctChunk({...specs[0],deckY:12}),/envelope/);
});
for(const hz of [66,100]){
 test(hz+' Hz rail court connects to Relay via raised Ductway',()=>{
  const r=witness(hz,cityWaypoints.ductRelay,city,1);clean(r);
  console.log(JSON.stringify({hz,route:'ductRelay',maxY:r.maxY,legs:r.legs}));
  assert.ok(r.legs.every(l=>l.reached&&l.distance<70),JSON.stringify(r));
  for(const i of [8,9,10])assert.ok(Math.abs(r.legs[i].position[1]-70)<.1,JSON.stringify(r));
  assert.ok(Math.abs(r.legs[14].position[1]-86)<.1,JSON.stringify(r));
 });
 test(hz+' Hz street level remains open under Ductway',()=>{
  const r=witness(hz,cityWaypoints.ductStreet,city,1);clean(r);console.log(JSON.stringify({hz,route:'ductStreet',maxY:r.maxY,legs:r.legs}));
  assert.ok(r.legs.every(l=>l.reached&&l.distance<70),JSON.stringify(r));assert.ok(r.maxY<17,JSON.stringify(r));
 });
 test(hz+' Hz deleting eastern duct chunk removes elevation instead of a hidden crossing',()=>{
  const scene={...city,objects:city.objects.filter(o=>!o.id.startsWith('duct-east-'))};
  const r=witness(hz,cityWaypoints.ductRelay.slice(0,13),scene,1);clean(r);
  assert.ok(r.legs.every(l=>l.reached&&l.distance<70),JSON.stringify(r));
  assert.ok(Math.abs(r.legs[8].position[1]-70)<.1,JSON.stringify(r));assert.ok(r.legs[10].position[1]<17,JSON.stringify(r));
 });
}

test('Settlers local source portable; rejects blocked cross aisles',()=>{
 const spec=JSON.parse(JSON.stringify(SETTLER_CHUNK)),source=buildSettlers();
 assert.equal(cityChunks[7],SETTLER_CHUNK);assert.deepEqual(buildSettlers(spec),source);
 const moved=buildSettlers({...spec,origin:[spec.origin[0]+50,spec.origin[1]+3,spec.origin[2]-70]});
 for(const [i,o] of source.objects.entries())assert.deepEqual(moved.objects[i].pos,[o.pos[0]+50,o.pos[1]+3,o.pos[2]-70]);
 spec.vats[1][0]=245;assert.throws(()=>buildSettlers(spec),/clearance/);
});
for(const hz of [66,100]){
 for(const route of ['settlersWest','settlersCross'])test(hz+' Hz '+route+' uses open grade-level circulation and recovery',()=>{
  const r=witness(hz,cityWaypoints[route],city,1);clean(r);
  assert.ok(r.legs.every(l=>l.reached&&l.distance<70),JSON.stringify(r));assert.ok(r.maxY<17,JSON.stringify(r));console.log(JSON.stringify({hz,route,peak:r.peak,legs:r.legs}));
 });
 test(hz+' Hz vat is a real obstruction rather than a visual prop',()=>{
  const r=witness(hz,cityWaypoints.settlersBlocked,city,1);clean(r);console.log(JSON.stringify({hz,route:'settlersBlocked',legs:r.legs}));
  assert.equal(r.legs.at(-1).reached,false,JSON.stringify(r));
  const scene={...city,objects:city.objects.filter(o=>!o.id.startsWith('ash-settlers-'))};
  const c=witness(hz,cityWaypoints.settlersBlocked,scene,1);clean(c);assert.equal(c.legs.at(-1).reached,true,JSON.stringify(c));
 });
}

test('Transfer gallery editable source translates deck, ramps and split consistently',()=>{
 const spec=JSON.parse(JSON.stringify(TRANSFER_CHUNK)),source=buildTransfer();
 assert.equal(cityChunks[8],TRANSFER_CHUNK);assert.deepEqual(buildTransfer(spec),source);
 const moved=buildTransfer({...spec,origin:[spec.origin[0]+50,spec.origin[1]+3,spec.origin[2]-70]});
 for(const [i,o] of source.objects.entries()){const m=moved.objects[i];if(o.pos)assert.deepEqual(m.pos,[o.pos[0]+50,o.pos[1]+3,o.pos[2]-70]);if(o.triangles)assert.deepEqual(m.triangles,o.triangles.map(t=>t.map(p=>[p[0]+50,p[1]+3,p[2]-70])));}
 assert.throws(()=>buildTransfer({...spec,deckY:90}),/envelope/);
});
for(const hz of [66,100]){
 for(const [route,raised] of [['transferGallery',true],['transferBranch',true],['transferBypass',false]])test(hz+' Hz '+route+' real approach, descent and recovery',()=>{
  const r=witness(hz,cityWaypoints[route],city,1);clean(r);
  console.log(JSON.stringify({hz,route,maxY:r.maxY,legs:r.legs}));
  assert.ok(r.legs.every(l=>l.reached&&l.distance<70),JSON.stringify(r));
  if(raised){assert.ok(Math.abs(r.legs[4].position[1]-60)<.1,JSON.stringify(r));assert.ok(r.maxY>=60&&r.maxY<64,JSON.stringify(r));}
  if(route==="transferBranch")assert.ok(Math.abs(r.legs[5].position[1]-16)<.1,JSON.stringify(r));
  if(!raised)assert.ok(r.maxY<17,JSON.stringify(r));
  assert.ok(Math.abs(r.legs.at(-1).position[1]-16)<.1,JSON.stringify(r));
 });
 test(hz+' Hz deck wall prevents illicit grade-level crossing',()=>{
  const r=witness(hz,cityWaypoints.transferBlocked,city,1);clean(r);assert.equal(r.legs.at(-1).reached,false,JSON.stringify(r));
  const scene={...city,objects:city.objects.filter(o=>!o.id.startsWith('cinder-transfer-'))};
  const c=witness(hz,cityWaypoints.transferBlocked,scene,1);clean(c);assert.equal(c.legs.at(-1).reached,true,JSON.stringify(c));
 });
}

test('Kiln local descriptor is portable and rejects malformed dimensions',()=>{
 const spec=JSON.parse(JSON.stringify(KILN_CHUNK)),source=buildKiln();assert.equal(cityChunks[9],KILN_CHUNK);assert.deepEqual(buildKiln(spec),source);
 const moved=buildKiln({...spec,origin:[spec.origin[0]+50,spec.origin[1]+3,spec.origin[2]-70]});
 for(const [i,o] of source.objects.entries())assert.deepEqual(moved.objects[i].pos,[o.pos[0]+50,o.pos[1]+3,o.pos[2]-70]);
 assert.throws(()=>buildKiln({...spec,shaftHeight:12}),/envelope/);
});
for(const hz of [66,100]){
 for(const route of ['kilnRound','kilnApron'])test(hz+' Hz '+route+' joins ring through actual grade-level lanes',()=>{
  const r=witness(hz,cityWaypoints[route],city,1);clean(r);console.log(JSON.stringify({hz,route,maxY:r.maxY,peak:r.peak,legs:r.legs}));
  assert.ok(r.legs.every(l=>l.reached&&l.distance<70),JSON.stringify(r));assert.ok(r.maxY<17);
 });
 test(hz+' Hz sealed kiln rejects straight line; removing it opens the same physical path',()=>{
  const r=witness(hz,cityWaypoints.kilnBlocked,city,1);clean(r);assert.equal(r.legs.at(-1).reached,false,JSON.stringify(r));
  const scene={...city,objects:city.objects.filter(o=>!o.id.startsWith('kiln-court-'))};
  const c=witness(hz,cityWaypoints.kilnBlocked,scene,1);clean(c);assert.equal(c.legs.at(-1).reached,true,JSON.stringify(c));
 });
}

for(const hz of [66,100])test(hz+' Hz kiln tangents sustain continuous forward movement without braking or scripted forces',()=>{
 const sim=createSimulation(city,{hz,tekkshotProfile:TEKKSHOT_DEFAULT}),legs=[];
 let min=Infinity,peak=0,maxY=-Infinity,budget=0;
 for(const [j,[x,z]] of cityWaypoints.kilnFlow.slice(1).entries()){
  let n=0;
  for(;n<12*hz;n++){
   const [px,,pz]=sim.state.position,dx=x-px,dz=z-pz;
   if(Math.hypot(dx,dz)<30)break;
   sim.step({forward:1,yaw:Math.atan2(-dx,-dz)});
   const speed=horizontal(sim.state.velocity);
   if(j>=2&&j<=10){min=Math.min(min,speed);peak=Math.max(peak,speed);}
   maxY=Math.max(maxY,sim.state.position[1]);budget+=sim.state.metrics.budgetHits;
  }
  assert.ok(n<12*hz,'continuous kiln leg '+j+' failed');
  legs.push({n,pos:sim.state.position.map(v=>+v.toFixed(2)),speed:+horizontal(sim.state.velocity).toFixed(2)});
 }
 assert.ok(min>=249&&peak>=275,JSON.stringify({min,peak,legs}));assert.ok(maxY<17);
 clean({falls:sim.state.falls,invalid:sim.state.invalid,teleports:sim.state.teleports,contactBudget:budget});
 console.log(JSON.stringify({hz,route:'kilnFlow',min,peak,maxY,legs}));
});

test('Freightlink source validates exact Cargo seam and translates physical geometry',()=>{
 const spec=JSON.parse(JSON.stringify(FREIGHT_LINK_CHUNK)),source=buildFreightLink();assert.equal(cityChunks[10],FREIGHT_LINK_CHUNK);assert.deepEqual(buildFreightLink(spec),source);
 const moved=buildFreightLink({...spec,origin:[spec.origin[0]+80,spec.origin[1]+3,spec.origin[2]-70]});
 for(const [i,o] of source.objects.entries()){const m=moved.objects[i];if(o.pos)assert.deepEqual(m.pos,[o.pos[0]+80,o.pos[1]+3,o.pos[2]-70]);if(o.triangles)assert.deepEqual(m.triangles,o.triangles.map(t=>t.map(p=>[p[0]+80,p[1]+3,p[2]-70])));}
 assert.throws(()=>buildFreightLink({...spec,deckY:52}),/seam/);
});
for(const hz of [66,100]){
 for(const route of ['freightToCargo','freightToNorth','freightReverse'])test(hz+' Hz '+route+' uses the actual covered ramp & flush cargo seam',()=>{
  const r=witness(hz,cityWaypoints[route],city,2);clean(r);
  console.log(JSON.stringify({hz,route,maxY:r.maxY,peak:r.peak,legs:r.legs}));
  assert.ok(r.legs.every(l=>l.reached&&l.distance<70),JSON.stringify(r));assert.ok(r.maxY>=76&&r.maxY<80);
  assert.ok(Math.abs(r.legs[route==='freightReverse'?2:5].position[1]-76)<.1);
  assert.ok(Math.abs(r.legs.at(-1).position[1]-16)<.1);
 });
 test(hz+' Hz closed adjacent freight side refuses the direct line',()=>{
  const r=witness(hz,cityWaypoints.freightClosed,city,1);clean(r);
  assert.equal(r.legs[0].reached,true);assert.equal(r.legs.at(-1).reached,false);
  const scene={...city,objects:city.objects.filter(o=>!o.id.startsWith('freight-sheds-south'))};
  const a=witness(hz,cityWaypoints.freightClosed,scene,1);clean(a);assert.equal(a.legs.at(-1).reached,true);
 });
}

for(const hz of [66,100])test(hz+' Hz continuous Freightlink through-curve to north recovery without stops',()=>{
 const sim=createSimulation(city,{hz,tekkshotProfile:TEKKSHOT_DEFAULT}),legs=[];
 let min=Infinity,peak=0,maxY=0,budget=0;
 for(const [j,[x,z]] of cityWaypoints.freightFlow.slice(1).entries()){
  let n=0;
  for(;n<12*hz;n++){
   const [px,,pz]=sim.state.position,dx=x-px,dz=z-pz;
   if(Math.hypot(dx,dz)<30)break;
   sim.step({forward:1,yaw:Math.atan2(-dx,-dz)});
   const speed=horizontal(sim.state.velocity);
   if(j>=2&&j<=10){min=Math.min(min,speed);peak=Math.max(peak,speed);}
   maxY=Math.max(maxY,sim.state.position[1]);budget+=sim.state.metrics.budgetHits;
  }
  assert.ok(n<12*hz,'continuous freight leg '+j+' failed');
  legs.push({n,pos:sim.state.position.map(v=>+v.toFixed(2)),speed:+horizontal(sim.state.velocity).toFixed(2)});
 }
 assert.ok(min>=220&&peak>=280,JSON.stringify({min,peak,legs}));
 assert.ok(maxY>=76&&maxY<80);assert.ok(Math.abs(legs[7].pos[1]-76)<.1);
 assert.ok(Math.abs(legs.at(-1).pos[1]-16)<.1);
 clean({falls:sim.state.falls,invalid:sim.state.invalid,teleports:sim.state.teleports,contactBudget:budget});
 console.log(JSON.stringify({hz,route:'freightFlow',min,peak,maxY,legs}));
});

test('Crossdeck source validates Cargo seam and translates geometry',()=>{
 const spec=JSON.parse(JSON.stringify(CROSSDECK_CHUNK)),source=buildCrossdeck();assert.equal(cityChunks[11],CROSSDECK_CHUNK);assert.deepEqual(buildCrossdeck(spec),source);
 const moved=buildCrossdeck({...spec,origin:[spec.origin[0]+40,spec.origin[1]+3,spec.origin[2]-20]});
 for(const [i,o] of source.objects.entries()){const m=moved.objects[i];if(o.pos)assert.deepEqual(m.pos,[o.pos[0]+40,o.pos[1]+3,o.pos[2]-20]);if(o.triangles)assert.deepEqual(m.triangles,o.triangles.map(t=>t.map(p=>[p[0]+40,p[1]+3,p[2]-20])));}
 assert.throws(()=>buildCrossdeck({...spec,deckY:52}),/seam/);
});
for(const hz of [66,100])for(const route of ['crossdeckThrough','crossdeckReturn'])test(hz+' Hz '+route+' connects both neighborhoods via actual new cargo opening',()=>{
 const r=witness(hz,cityWaypoints[route],city,2);clean(r);
 console.log(JSON.stringify({hz,route,maxY:r.maxY,peak:r.peak,legs:r.legs}));
 assert.ok(r.legs.every(l=>l.reached&&l.distance<70),JSON.stringify(r));assert.ok(r.maxY>=76&&r.maxY<80);
 assert.ok(Math.abs(r.legs[route==='crossdeckReturn'?10:6].position[1]-76)<.1);
 assert.ok(Math.abs(r.legs.at(-1).position[1]-16)<.1);
});
for(const hz of [66,100])test(hz+' Hz original sealed east deck rail rejects the new direct crossing',()=>{
 const originalRail={id:'cargo-east-rail-original-control',kind:'wall',pos:[-213,72,390],size:[10,24,220],color:0x995533};
 const scene={...city,objects:[...city.objects.filter(o=>!o.id.startsWith('exchange-crossdeck-')&&!o.id.startsWith('cargo-east-rail-')),originalRail]};
 const points=cityWaypoints.crossdeckThrough.slice(0,9);
 const r=witness(hz,points,scene,2);clean(r);
 assert.ok(r.legs.slice(0,-1).every(l=>l.reached));
 assert.equal(r.legs.at(-1).reached,false,JSON.stringify(r));
});
for(const hz of [66,100])test(hz+' Hz crossdistrict flow stays moving from Freightlink through Exchange',()=>{
 const sim=createSimulation(city,{hz,tekkshotProfile:TEKKSHOT_DEFAULT});
 const points=[[-950,510],[-930,450],[-895,410],[-845,390],[-760,390],[-600,390],[-480,390],[-335,390],[-200,390],[-80,390],[30,398],[220,415],[515,430],[840,430]];
 let min=Infinity,peak=0,maxY=0,budget=0;const legs=[];
 for(const [j,[x,z]] of points.entries()){
  let n=0;for(;n<12*hz;n++){
   const [px,,pz]=sim.state.position,dx=x-px,dz=z-pz;
   if(Math.hypot(dx,dz)<30)break;
   sim.step({forward:1,yaw:Math.atan2(-dx,-dz)});
   const speed=horizontal(sim.state.velocity);
   if(j>=3){min=Math.min(min,speed);peak=Math.max(peak,speed);}
   maxY=Math.max(maxY,sim.state.position[1]);budget+=sim.state.metrics.budgetHits;
  }
  assert.ok(n<12*hz,'continuous crossdeck leg '+j+' failed');
  legs.push({n,pos:sim.state.position.map(v=>+v.toFixed(2)),speed:+horizontal(sim.state.velocity).toFixed(2)});
 }
 assert.ok(min>=220&&peak>=265,JSON.stringify({min,peak,legs}));assert.ok(maxY>=76&&maxY<80);
 assert.ok(Math.abs(legs.at(-1).pos[1]-16)<.1);
 clean({falls:sim.state.falls,invalid:sim.state.invalid,teleports:sim.state.teleports,contactBudget:budget});
 console.log(JSON.stringify({hz,route:'crossdistrictFlow',min,peak,maxY,legs}));
});

test('Kilowatt source roundtrips and translates; imports actual independent raised and level lanes',()=>{
 const spec=JSON.parse(JSON.stringify(KILOWATT_CHUNK)),source=buildKilowatt();assert.equal(cityChunks[12],KILOWATT_CHUNK);assert.deepEqual(buildKilowatt(spec),source);
 const moved=buildKilowatt({...spec,origin:[spec.origin[0]+50,spec.origin[1]+6,spec.origin[2]-70]});
 for(const [i,o] of source.objects.entries()){const m=moved.objects[i];if(o.pos)assert.deepEqual(m.pos,[o.pos[0]+50,o.pos[1]+6,o.pos[2]-70]);if(o.triangles)assert.deepEqual(m.triangles,o.triangles.map(t=>t.map(p=>[p[0]+50,p[1]+6,p[2]-70])));}
 assert.throws(()=>buildKilowatt({...spec,deckY:70}),/envelope/);
});
for(const hz of [66,100])for(const route of ['kilowattLow','kilowattHigh'])test(hz+' Hz '+route+' reaches east street via distinct real generator gallery lanes',()=>{
 const r=witness(hz,cityWaypoints[route],city,2);clean(r);
 console.log(JSON.stringify({hz,route,maxY:r.maxY,peak:r.peak,legs:r.legs}));
 assert.ok(r.legs.every(l=>l.reached&&l.distance<70),JSON.stringify(r));
 if(route==='kilowattHigh'){assert.ok(Math.abs(r.legs[4].position[1]-40)<.1);assert.ok(r.legs[4].position[1]>=40&&r.legs[4].position[1]<44);}
 else assert.ok(r.legs.slice(3).every(l=>Math.abs(l.position[1]-16)<.1));
 assert.ok(Math.abs(r.legs.at(-1).position[1]-16)<.1);
});
for(const hz of [66,100])test(hz+' Hz real station mass blocks centerline; removing only island permits passage',()=>{
 const r=witness(hz,cityWaypoints.kilowattBlocked,city,2);clean(r);
 console.log(JSON.stringify({hz,route:'kilowattBlocked',legs:r.legs}));
 assert.ok(r.legs.slice(0,-1).every(l=>l.reached));assert.equal(r.legs.at(-1).reached,false);
 const scene={...city,objects:city.objects.filter(o=>o.id!=='kilowatt-gallery-dynamo-island')};
 const a=witness(hz,cityWaypoints.kilowattBlocked,scene,2);clean(a);assert.equal(a.legs.at(-1).reached,true);
});

for(const hz of [66,100])for(const z of [-288,-202])test(hz+' Hz Kilowatt '+z+' keeps momentum across the actual gallery',()=>{
 // Reach the entry using only ordinary input from the canonical map spawn.
 const sim=createSimulation(city,{hz,tekkshotProfile:TEKKSHOT_DEFAULT});
 let budget=0;
 const step=input=>{sim.step(input);budget+=sim.state.metrics.budgetHits;};
 for(const [x,pz] of [[0,850],[0,130],[0,z],[359,z]]){
  let n=0;
  for(;n<17*hz;n++){const [px,,cz]=sim.state.position;if(Math.hypot(x-px,pz-cz)<18)break;step({forward:.75,yaw:Math.atan2(px-x,cz-pz)});}
  assert.ok(n<17*hz,'ordinary entry missed');for(let i=0;i<Math.ceil(.65*hz);i++)step({});
 }
 let n=0,min=Infinity,peak=0,midY=0,deckContact=0;
 for(;n<5*hz;n++){
  const [px,py,pz]=sim.state.position;if(px>835)break;
  step({forward:1,yaw:-Math.PI/2});
  if(px>=405&&px<=760){min=Math.min(min,horizontal(sim.state.velocity));peak=Math.max(peak,horizontal(sim.state.velocity));}
  if(px>555&&px<610)midY=Math.max(midY,py);
  if(px>535&&px<630&&Math.abs(py-40)<.1&&sim.state.contact==='GROUND')deckContact++;
  assert.ok(Math.abs(pz-z)<12,'clearance at speed');
 }
 assert.ok(n<5*hz);assert.ok(min>220&&peak>=250,JSON.stringify({min,peak}));
 if(z===-288)assert.ok(midY>=40&&midY<49&&deckContact>0,JSON.stringify({midY,deckContact})); // crest can lift the high-speed body
 else assert.ok(Math.abs(midY-16)<.25&&deckContact===0,JSON.stringify({midY}));
 assert.ok(Math.abs(sim.state.position[1]-16)<.1);
 clean({falls:sim.state.falls,invalid:sim.state.invalid,teleports:sim.state.teleports,contactBudget:budget});
 console.log(JSON.stringify({hz,route:z===-288?'raisedMomentum':'levelMomentum',min,peak,midY,deckContact,ticks:n,end:sim.state.position}));
});

test('Interlock descriptor roundtrips with real four-way collision geometry',()=>{
 const spec=JSON.parse(JSON.stringify(INTERLOCK_CHUNK)),source=buildInterlock();assert.equal(cityChunks[13],INTERLOCK_CHUNK);assert.deepEqual(buildInterlock(spec),source);
 const moved=buildInterlock({...spec,origin:[spec.origin[0]+20,spec.origin[1]+3,spec.origin[2]-40]});
 for(const [i,o] of source.objects.entries())assert.deepEqual(moved.objects[i].pos,[o.pos[0]+20,o.pos[1]+3,o.pos[2]-40]);
 assert.throws(()=>buildInterlock({...spec,roofY:16}),/envelope/);
});
for(const hz of [66,100])for(const route of ['interlockThrough','interlockExchange','interlockRecovery'])test(hz+' Hz '+route+' follows physical grade-level intersection and recovery exit',()=>{
 const r=witness(hz,cityWaypoints[route],city,2);clean(r);
 console.log(JSON.stringify({hz,route,maxY:r.maxY,peak:r.peak,legs:r.legs}));
 assert.ok(r.legs.every(l=>l.reached&&l.distance<70),JSON.stringify(r));assert.ok(r.maxY<17);assert.ok(r.peak>=249);
});
for(const hz of [66,100])test(hz+' Hz interlock cabinet rejects direct shortcut; matched removal admits it',()=>{
 const r=witness(hz,cityWaypoints.interlockBlocked,city,2);clean(r);assert.ok(r.legs.slice(0,-1).every(l=>l.reached));assert.equal(r.legs.at(-1).reached,false,JSON.stringify(r));
 const scene={...city,objects:city.objects.filter(o=>o.id!=='copper-interlock-ne-cabinet')};
 const c=witness(hz,cityWaypoints.interlockBlocked,scene,2);clean(c);assert.ok(c.legs.every(l=>l.reached),JSON.stringify(c));
});
for(const hz of [66,100])test(hz+' Hz interlock east-west aisle sustains full-speed traversal',()=>{
 const sim=createSimulation(city,{hz,tekkshotProfile:TEKKSHOT_DEFAULT});
 let budget=0,midMin=Infinity,midMax=0,midGround=0;
 const step=input=>{sim.step(input);budget+=sim.state.metrics.budgetHits;};
 // Ordinary input from spawn, then one steady full-forward command.
 for(const [x,z] of [[0,850],[0,77],[350,77]]){
  let n=0;for(;n<17*hz;n++){const [px,,pz]=sim.state.position;if(Math.hypot(x-px,z-pz)<18)break;step({forward:.75,yaw:Math.atan2(px-x,pz-z)});}
  assert.ok(n<17*hz);for(let t=0;t<Math.ceil(.65*hz);t++)step({});
 }
 let n=0;for(;n<5*hz;n++){
  const [x,y,z]=sim.state.position;if(x>845)break;step({forward:1,yaw:-Math.PI/2});
  if(x>=405&&x<=760){
   const speed=horizontal(sim.state.velocity);midMin=Math.min(midMin,speed);midMax=Math.max(midMax,speed);
   assert.ok(Math.abs(y-16)<.1&&Math.abs(z-77)<12);
   if(sim.state.contact==='GROUND')midGround++;
  }
 }
 assert.ok(n<5*hz&&midGround>hz&&midMin>=245&&midMax>=249,JSON.stringify({n,midMin,midMax,midGround}));
 clean({falls:sim.state.falls,invalid:sim.state.invalid,teleports:sim.state.teleports,contactBudget:budget});
 console.log(JSON.stringify({hz,route:'interlockMomentum',midMin,midMax,midGround,ticks:n,end:sim.state.position}));
});

test('Fan court editable descriptor roundtrips and matches actual bank geometry',()=>{
 const spec=JSON.parse(JSON.stringify(FANCOURT_CHUNK)),source=buildFanCourt();assert.equal(cityChunks[14],FANCOURT_CHUNK);assert.deepEqual(buildFanCourt(spec),source);
 const moved=buildFanCourt({...spec,origin:[spec.origin[0]+40,spec.origin[1]+3,spec.origin[2]-20]});
 for(const [i,o] of source.objects.entries()){const m=moved.objects[i];if(o.pos)assert.deepEqual(m.pos,[o.pos[0]+40,o.pos[1]+3,o.pos[2]-20]);if(o.triangles)assert.deepEqual(m.triangles,o.triangles.map(t=>t.map(p=>[p[0]+40,p[1]+3,p[2]-20])));}
 assert.throws(()=>buildFanCourt({...spec,crestY:120}),/envelope/);
});
for(const hz of [66,100])for(const route of ['fanCourtLevel','fanCourtBank','fanCourtRecovery'])test(hz+' Hz '+route+' crosses the opened smeltery',()=>{
 const r=witness(hz,cityWaypoints[route],city,2);clean(r);console.log(JSON.stringify({hz,route,maxY:r.maxY,peak:r.peak,fanSurfTicks:r.fanSurfTicks,legs:r.legs}));
 assert.ok(r.legs.every(l=>l.reached&&l.distance<70),JSON.stringify(r));
 if(route==='fanCourtBank')assert.ok(r.maxY>25&&r.maxY<65&&r.fanSurfTicks>0,JSON.stringify(r));
 else assert.ok(r.maxY<17);
 assert.ok(Math.abs(r.legs.at(-1).position[1]-16)<.1);
});
for(const hz of [66,100])test(hz+' Hz actual smeltery fan bank rejects direct centerline; removing only it admits passage',()=>{
 const r=witness(hz,cityWaypoints.fanCourtBlocked,city,2);clean(r);assert.ok(r.legs.slice(0,-1).every(l=>l.reached));assert.equal(r.legs.at(-1).reached,false,JSON.stringify(r));
 const scene={...city,objects:city.objects.filter(o=>o.id!=='smelter-fan-court-fan-bank')};
 const a=witness(hz,cityWaypoints.fanCourtBlocked,scene,2);clean(a);assert.ok(a.legs.every(l=>l.reached),JSON.stringify(a));
});
for(const hz of [66,100])test(hz+' Hz Fan Court grade lane crosses the entire original solid block at speed',()=>{
 const sim=createSimulation(city,{hz,tekkshotProfile:TEKKSHOT_DEFAULT});let min=Infinity,peak=0,budget=0,ground=0;
 const step=input=>{sim.step(input);budget+=sim.state.metrics.budgetHits;};
 for(const [x,z] of [[-950,-240],[-845,-240]]){
  let n=0;for(;n<17*hz;n++){const [px,,pz]=sim.state.position;if(Math.hypot(x-px,z-pz)<18)break;step({forward:.75,yaw:Math.atan2(px-x,pz-z)});}
  assert.ok(n<17*hz);for(let t=0;t<Math.ceil(.65*hz);t++)step({});
 }
 let n=0;for(;n<5*hz;n++){
  const [x,y,z]=sim.state.position;if(x>-325)break;step({forward:1,yaw:-Math.PI/2});
  if(x>=-752&&x<=-405){const speed=horizontal(sim.state.velocity);min=Math.min(min,speed);peak=Math.max(peak,speed);
   assert.ok(Math.abs(y-16)<.1&&Math.abs(z+240)<12);
   if(sim.state.contact==='GROUND')ground++;
  }
 }
 assert.ok(n<5*hz&&ground>hz&&min>=245&&peak>=249,JSON.stringify({n,min,peak,ground}));
 clean({falls:sim.state.falls,invalid:sim.state.invalid,teleports:sim.state.teleports,contactBudget:budget});
 console.log(JSON.stringify({hz,route:'fanCourtLevelMomentum',min,peak,ground,ticks:n,end:sim.state.position}));
});
for(const hz of [66,100])test(hz+' Hz the original sealed smeltery rejects the new crossing',()=>{
 const sealed={id:'original-smeltery-control',kind:'wall',pos:[-578.5,91,-282.5],size:[347,182,185],color:0x68504a};
 const scene={...city,objects:[...city.objects.filter(o=>!o.id.startsWith('smelter-fan-court-')),sealed]};
 const r=witness(hz,cityWaypoints.fanCourtLevel.slice(0,4),scene,2);clean(r);
 assert.ok(r.legs.slice(0,-1).every(l=>l.reached));assert.equal(r.legs.at(-1).reached,false,JSON.stringify(r));
});

test('Pressyard descriptor roundtrips; exterior shell and route belong to render and collision',()=>{
 const spec=JSON.parse(JSON.stringify(PRESSYARD_CHUNK)),source=buildPressyard();assert.equal(cityChunks[15],PRESSYARD_CHUNK);assert.deepEqual(buildPressyard(spec),source);
 const moved=buildPressyard({...spec,origin:[spec.origin[0]+20,spec.origin[1]+4,spec.origin[2]-12]});
 for(const [i,o] of source.objects.entries())assert.deepEqual(moved.objects[i].pos,[o.pos[0]+20,o.pos[1]+4,o.pos[2]-12]);
 assert.throws(()=>buildPressyard({...spec,roofY:64}),/envelope/);
});
for(const hz of [66,100])for(const route of ['pressyardLevel','pressyardReverse'])test(hz+' Hz '+route+' traverses actual L-shaped service court',()=>{
 const r=witness(hz,cityWaypoints[route],city,2);clean(r);console.log(JSON.stringify({hz,route,legs:r.legs,maxY:r.maxY,peak:r.peak}));
 assert.ok(r.legs.every(l=>l.reached&&l.distance<70),JSON.stringify(r));assert.ok(r.maxY<17);
});
for(const hz of [66,100])test(hz+' Hz Pressyard press bed blocks grade, removing only it admits passage',()=>{
 const r=witness(hz,cityWaypoints.pressyardBlocked,city,2);clean(r);assert.ok(r.legs.slice(0,-1).every(l=>l.reached),JSON.stringify(r));assert.equal(r.legs.at(-1).reached,false,JSON.stringify(r));
 const scene={...city,objects:city.objects.filter(o=>o.id!=='smelter-pressyard-press-bed')};
 const a=witness(hz,cityWaypoints.pressyardBlocked,scene,2);clean(a);assert.ok(a.legs.every(l=>l.reached),JSON.stringify(a));
});
for(const hz of [66,100])test(hz+' Hz original sealed north smeltery rejects Pressyard crossing',()=>{
 const sealed={id:'original-north-smeltery-control',kind:'wall',pos:[-578.5,91,-534.5],size:[347,182,319],color:0x68504a};
 const scene={...city,objects:[...city.objects.filter(o=>!o.id.startsWith('smelter-pressyard-')),sealed]};
 const r=witness(hz,cityWaypoints.pressyardLevel.slice(0,4),scene,2);clean(r);
 assert.ok(r.legs.slice(0,-1).every(l=>l.reached),JSON.stringify(r));assert.equal(r.legs.at(-1).reached,false,JSON.stringify(r));
});
for(const hz of [66,100])test(hz+' Hz Pressyard single jump vaults solid press bed, lands on bed and recovers at street grade',()=>{
 function trial(jumpAllowed){
  const sim=createSimulation(city,{hz,trace:true,tekkshotProfile:TEKKSHOT_DEFAULT});
  let budget=0,peak=0,bedTick=0,min=Infinity,launched=false;
  const step=input=>{sim.step(input);budget+=sim.state.metrics.budgetHits;};
  for(const [x,z] of [[-950,-820],[-682,-770]]){
   let n=0;for(;n<17*hz;n++){
    const [px,,pz]=sim.state.position;if(Math.hypot(x-px,z-pz)<15)break;
    step({forward:.8,yaw:Math.atan2(px-x,pz-z)});
   }
   assert.ok(n<17*hz);for(let i=0;i<hz;i++)step({});
  }
  for(let n=0;n<4*hz;n++){
   const [,,z]=sim.state.position;if(z>-470)break;
   const j=jumpAllowed&&!launched&&z>-680;if(j)launched=true;
   step({forward:1,yaw:Math.PI,jump:j});peak=Math.max(peak,sim.state.position[1]);
   if(z>=-622&&z<=-543)min=Math.min(min,horizontal(sim.state.velocity));
   if(sim.state.contact==='GROUND'&&Math.abs(sim.state.position[1]-44)<.1&&sim.state.trace.contacts.some(c=>c.id==='smelter-pressyard-press-bed'))bedTick++;
  }
  const crossed=sim.state.position[2]>-470;
  if(crossed){for(let i=0;i<Math.ceil(.55*hz);i++)step({});}
  clean({falls:sim.state.falls,invalid:sim.state.invalid,teleports:sim.state.teleports,contactBudget:budget});
  return {crossed,peak,bedTick,min,launched,end:sim.state.position};
 }
 const vault=trial(true),grade=trial(false);
 assert.ok(vault.crossed&&vault.launched&&vault.bedTick>0&&vault.peak>60&&vault.peak<63&&vault.min>=249&&Math.abs(vault.end[1]-16)<.1,JSON.stringify(vault));
 assert.equal(grade.crossed,false,JSON.stringify(grade));
 assert.ok(grade.peak<17);
 console.log(JSON.stringify({hz,route:'pressyardVault',vault,grade}));
});

test('Exciter Hall is an editable local chunk with a physical inspection lip at the Kilowatt seam',()=>{
 const spec=JSON.parse(JSON.stringify(EXCITER_CHUNK)),source=buildExciterHall();
 assert.equal(cityChunks[16],EXCITER_CHUNK);
 assert.deepEqual(buildExciterHall(spec),source);
 const offset=[37,6,-100],moved=buildExciterHall({...spec,origin:spec.origin.map((n,i)=>n+offset[i])});
 for(const [i,o] of source.objects.entries()){
  const m=moved.objects[i];assert.equal(m.id,o.id);
  if(o.pos)assert.deepEqual(m.pos,o.pos.map((n,i)=>n+offset[i]));
  if(o.triangles)assert.deepEqual(m.triangles,o.triangles.map(t=>t.map(p=>p.map((n,i)=>n+offset[i]))));
 }
 const lip=source.objects.find(o=>o.id==='exciter-hall-inspection-lip');
 const landing=buildKilowatt().objects.find(o=>o.id==='kilowatt-gallery-inspection-deck');
 assert.ok(lip.triangles.flat().every(p=>p[1]===landing.pos[1]+landing.size[1]/2));
 assert.equal(Math.max(...lip.triangles.flat().map(p=>p[2])),landing.pos[2]-landing.size[2]/2);
 assert.throws(()=>buildExciterHall({...spec,inspectionY:25}),/envelope/);
});
for(const hz of [66,100]){
 test(hz+' Hz Exciter north approach and east grade exit connect to the east street',()=>{
  const r=witness(hz,cityWaypoints.exciterEast);clean(r);
  console.log(JSON.stringify({hz,route:'exciterEast',...r}));
  assert.ok(r.legs.every(l=>l.reached&&l.distance<70),JSON.stringify(r));
  assert.ok(r.maxY<17);assert.ok(r.peak>=249);
 });
 test(hz+' Hz Exciter north approach rounds core and joins real raised Kilowatt ledge',()=>{
  const r=witness(hz,cityWaypoints.exciterInspection,city,Infinity,['exciter-hall-inspection-rise','kilowatt-gallery-inspection-deck']);clean(r);
  console.log(JSON.stringify({hz,route:'exciterInspection',...r}));
  assert.ok(r.legs.every(l=>l.reached&&l.distance<70),JSON.stringify(r));
  assert.ok(r.maxY>=40&&r.maxY<50);assert.ok(r.peak>=249);
  assert.ok(Math.abs(r.legs[7].position[1]-40)<.1,JSON.stringify(r));
  assert.ok(Math.abs(r.legs[8].position[1]-40)<.1,JSON.stringify(r));
  assert.ok(r.contacts['exciter-hall-inspection-rise']>0&&r.contacts['kilowatt-gallery-inspection-deck']>0,JSON.stringify(r));
  assert.ok(r.legs.at(-1).position[1]<17);
 });
 test(hz+' Hz Exciter central transformer and former sealed shell reject same physical path',()=>{
  const route=cityWaypoints.exciterBlocked,r=witness(hz,route);clean(r);
  assert.ok(r.legs.slice(0,-1).every(l=>l.reached));assert.equal(r.legs.at(-1).reached,false);
  const oldShell={id:'generator-house-north',kind:'wall',pos:[582.5,112,-506.5],size:[355,224,375],color:0x394748};
  const former={...city,objects:[...city.objects.filter(o=>!o.id.startsWith('exciter-hall-')),oldShell]};
  const old=witness(hz,cityWaypoints.exciterEast.slice(0,5),former);clean(old);
  assert.equal(old.legs.at(-1).reached,false);
  console.log(JSON.stringify({hz,blocked:r.legs.at(-1),former:old.legs.at(-1)}));
 });
}
