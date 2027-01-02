/** Sump Junction: authored city district compiled to the donor's shared
 * simulation and render descriptor. Units match runtime clearance (16).
 * Positive z = south. Explicit decorative detail never changes collision.
 */
import {MARKET_CHUNK,buildMarketChunk} from './tekkshot-city-market.mjs';
import {RELAY_CHUNKS,buildRelayWalk} from './tekkshot-city-relay.mjs';
import {RAIL_CHUNKS,buildRailCourt} from './tekkshot-city-rail.mjs';
import {DUCT_CHUNKS,buildDuctway} from './tekkshot-city-duct.mjs';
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
import {buildCitySignage} from './tekkshot-city-signage.mjs';
import {buildCoolingWheel} from './tekkshot-city-cooling-wheel.mjs';
import {SOUTH_MANIFOLD_CHUNK,buildSouthManifold} from './tekkshot-city-south-manifold.mjs';
import {RIVET_HOLLOW_CHUNK,buildRivetHollow} from './tekkshot-city-rivet-hollow.mjs';
import {WEST_SLIPBANK_CHUNK,buildWestSlipbank} from './tekkshot-city-west-slipbank.mjs';
import {COUNTERFLOW_SPAN_CHUNK,buildCounterflowSpan} from './tekkshot-city-counterflow-span.mjs';
import {RECUPERATOR_CHUNK,buildRecuperatorSwitch} from './tekkshot-city-recuperator.mjs';
export const LEGACY_CITY_ID='tekkshot-city-sump-junction-rivet-hollow-v19';
export const SLIPBANK_CITY_ID='tekkshot-city-sump-junction-west-slipbank-v20';
export const COUNTERFLOW_CITY_ID='tekkshot-city-sump-junction-counterflow-span-v21';
import {SWITCHGEAR_CHUNK,buildSwitchgearWeave} from './tekkshot-city-switchgear-weave.mjs';
export const RECUPERATOR_CITY_ID='tekkshot-city-sump-junction-recuperator-switch-v22';
export const SWITCHGEAR_CITY_ID='tekkshot-city-sump-junction-switchgear-weave-v23';
import {CONDENSATE_CHUNK,buildCondensateOverwalk} from './tekkshot-city-condensate.mjs';
export const CONDENSATE_CITY_ID='tekkshot-city-sump-junction-condensate-overwalk-v24';
import {FILTERPRESS_CHUNK,buildFilterPressArcade} from './tekkshot-city-filterpress.mjs';
export const FILTERPRESS_CITY_ID='tekkshot-city-sump-junction-filterpress-arcade-v25';
import {QUENCH_LOCK_CHUNK,buildQuenchLock} from './tekkshot-city-quench-lock.mjs';
export const QUENCH_LOCK_CITY_ID='tekkshot-city-sump-junction-quench-lock-v26';
import {REELBRIDGE_CHUNK,buildReelBridge} from './tekkshot-city-reelbridge.mjs';
export const REELBRIDGE_CITY_ID='tekkshot-city-sump-junction-reel-bridge-v27';
import {ACCUMULATOR_CHUNK,buildAccumulatorCourt} from './tekkshot-city-accumulator.mjs';
export const ACCUMULATOR_CITY_ID='tekkshot-city-sump-junction-accumulator-court-v28';
import {FLUME_CHUNK,buildTurbineFlume} from './tekkshot-city-flume.mjs';
export const FLUME_CITY_ID='tekkshot-city-sump-junction-turbine-flume-v29';
import {WEIGHLOCK_CHUNK,buildWeighlockCourt} from './tekkshot-city-weighlock.mjs';
export const WEIGHLOCK_CITY_ID='tekkshot-city-sump-junction-weighlock-court-v30';
import {SPOOLWAY_CHUNK,buildSpoolway} from './tekkshot-city-spoolway.mjs';
export const SPOOLWAY_CITY_ID='tekkshot-city-sump-junction-cable-spoolway-v31';
import {RETURN_BEND_CHUNK,buildReturnBend} from './tekkshot-city-return-bend.mjs';
export const RETURN_BEND_CITY_ID='tekkshot-city-sump-junction-return-bend-v32';
import {BELLOWS_CHUNK,buildBellowsRun} from './tekkshot-city-bellows.mjs';
export const BELLOWS_CITY_ID='tekkshot-city-sump-junction-bellows-run-v33';
import {SORTING_ARCADE_CHUNK,buildSortingArcade} from './tekkshot-city-sorting-arcade.mjs';
export const SORTING_ARCADE_CITY_ID='tekkshot-city-sump-junction-sorting-arcade-v34';
import {DUCT_RISER_CHUNK,buildDuctRiser} from './tekkshot-city-duct-riser.mjs';
export const DUCT_RISER_CITY_ID='tekkshot-city-sump-junction-duct-riser-v35';
import {KILOWATT_GATE_CHUNK,buildKilowattGate} from './tekkshot-city-kilowatt-gate.mjs';
export const CITY_ID='tekkshot-city-sump-junction-kilowatt-gate-v36';
const c={road:0x424c50,concrete:0x656766,steel:0x4e5759,secondary:0x394748,brick:0x68504a,rust:0x8f5e43,trim:0x93968c,black:0x272e30,glass:0x335257,vent:0x293b3d,hazard:0xb99849,paint:0xabb09a,light:0xe1cda0,roof:0x535d5f};
const objects=[];
const box=(id,kind,x0,x1,y0,y1,z0,z1,color,extra={})=>objects.push({id,kind,pos:[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],size:[x1-x0,y1-y0,z1-z0],color,...extra});
const detail=(id,x0,x1,y0,y1,z0,z1,color)=>box(id,'facade-detail',x0,x1,y0,y1,z0,z1,color,{decorative:true});
const walk=(id,x0,x1,y0,y1,z0,z1,color=c.concrete)=>box(id,'platform',x0,x1,y0,y1,z0,z1,color,{surface:'grip'});
const wall=(id,x0,x1,y0,y1,z0,z1,color=c.steel)=>box(id,'wall',x0,x1,y0,y1,z0,z1,color);
function slope(id,x0,x1,z0,z1,heights,color=c.steel,surface='grip'){
 const [a,b,d,e]=heights,v=[[x0,a,z0],[x1,b,z0],[x1,e,z1],[x0,d,z1]];
 objects.push({id,kind:'ramp',shape:'bank',color,surface,pivot:[(x0+x1)/2,0,(z0+z1)/2],triangles:[[v[0],v[1],v[2]],[v[0],v[2],v[3]]]});
}
const paint=(id,x0,x1,z0,z1,color=c.paint,y=.2)=>detail(id,x0,x1,y,y+.3,z0,z1,color);
function facade(id,x0,x1,z0,z1,h,color,band=c.steel){
 wall(id,x0,x1,0,h,z0,z1,color);walk(id+'-roof',x0,x1,h,h+8,z0,z1,c.roof);
 for(const side of ['north','south']){
  const z=side==='north'?z0:z1;
  const face=(suffix,xl,xr,yl,yr,col)=>detail(id+'-'+side+'-'+suffix,xl,xr,yl,yr,z-1.5,z+1.5,col);
  face('plinth',x0+2,x1-2,0,14,c.black);face('lintel',x0+2,x1-2,70,78,band);
  for(let x=x0+34,i=0;x+48<x1-12;x+=76,i++){
   face('frame-'+i,x-3,x+51,Math.min(h-44,95),Math.min(h-8,143),c.trim);
   detail(id+'-'+side+'-glass-'+i,x,x+48,Math.min(h-42,97),Math.min(h-10,141),z-2,z+2,c.glass);
   detail(id+'-'+side+'-mullion-'+i,x+22,x+25,Math.min(h-42,97),Math.min(h-10,141),z-2.5,z+2.5,band);
  }
 }
 for(const side of ['west','east']){
  const x=side==='west'?x0:x1;
  const face=(suffix,zl,zr,yl,yr,col)=>detail(id+'-'+side+'-'+suffix,x-1.4,x+1.4,yl,yr,zl,zr,col);
  face('plinth',z0+2,z1-2,0,14,c.black);
  for(let z=z0+35,i=0;z+45<z1-12;z+=76,i++){face('sill-'+i,z,z+45,Math.min(h-42,92),Math.min(h-38,96),c.trim);face('glass-'+i,z,z+45,Math.min(h-38,96),Math.min(h-12,143),c.glass);}
  for(const [i,z] of [z0+12,z1-12].entries())face('conduit-'+i,z-4,z+4,2,h-6,c.rust);
 }
}
function vent(id,x,z,y=0,w=50,d=56,h=42){
 wall(id,x-w/2,x+w/2,y,y+h,z-d/2,z+d/2,c.vent);
 for(let i=0;i<4;i++)detail(id+'-slat-'+i,x-w/2+6,x+w/2-6,y+7+i*7,y+10+i*7,z-d/2-1,z-d/2-.5,c.trim);
}
function lamp(id,x,z){
 wall(id+'-stem',x-3,x+3,0,104,z-3,z+3,c.secondary);
 wall(id+'-arm',x-3,x+26,98,103,z-3,z+3,c.secondary);
 detail(id+'-housing',x+10,x+34,92,101,z-9,z+9,c.trim);detail(id+'-lens',x+13,x+31,91,92,z-6,z+6,c.light);
}
function freight(id,x,z,w=62,d=70,h=56){
 wall(id,x-w/2,x+w/2,0,h,z-d/2,z+d/2,c.rust);
 for(let i=0;i<6;i++)detail(id+'-rib-'+i,x-w/2+5+i*(w-10)/6,x-w/2+9+i*(w-10)/6,4,h-4,z-d/2-1,z-d/2-.5,c.steel);
}
// Continuous ring road and four distinct industrial blocks, 2840 x 2600.
box('district-subgrade','floor',-1420,1420,-32,0,-1300,1300,c.road,{surface:'grip'});
for(const [id,x0,x1,z0,z1,h,col] of [
 ['west-retaining',-1420,-1260,-1300,1300,235,c.concrete],
 ['east-retaining',1260,1420,-1300,1300,265,c.steel],
 ['north-west-works',-1260,-240,-1300,-1065,205,c.steel],
 ['north-east-works',240,1260,-1300,-1065,260,c.brick],
 ['south-west-works',-1260,-240,1065,1300,184,c.brick],
 ['south-east-works',240,1260,1065,1300,245,c.secondary],
 ['smeltery-south',-740,-405,-190,-148,182,c.brick],
 ['generator-house-south',405,760,-165,-135,224,c.secondary],
 ['freight-sheds-north',-755,-485,156,330,128,c.steel],
 ['freight-sheds-south',-755,-485,450,690,128,c.steel]
])facade(id,x0,x1,z0,z1,h,col);
for(const [id,z0,z1] of [['north-shutter',-1300,-1260],['south-shutter',1260,1300]]){
 wall(id,-240,240,0,164,z0,z1,c.black);const z=z0<0?z1:z0;
 for(let i=0;i<11;i++)detail(id+'-rib-'+i,-232,232,i*14,i*14+5,z-1,z+1,c.trim);
}
// Service alcove, canopy, real fixtures.
wall('pumphouse-west',-390,-352,0,112,-675,-395);
wall('pumphouse-back',-390,-180,0,112,-675,-643);
wall('pumphouse-east',-200,-180,0,112,-675,-445);
walk('pumphouse-canopy',-390,-180,106,114,-675,-395,c.secondary);
vent('pump-intake',-278,-607,0,62,45,54);vent('pump-control',-240,-486,0,52,32,38);
// Two slopes exactly meet solid 60-unit loading deck. Outer side faces are
// the actual platform/rail, not invisible blockers; approaches at grade.
const lx0=-462,lx1=-208;
slope('cargo-south-incline',lx0,lx1,510,670,[60,60,-16,-16]);
slope('cargo-south-lip',lx0,lx1,492,510,[60,60,60,60]);
slope('cargo-north-lip',lx0,lx1,270,288,[60,60,60,60]);
walk('cargo-deck',lx0,lx1,0,60,288,492,c.steel);
slope('cargo-north-incline',lx0,lx1,110,270,[-16,-16,60,60]);
wall('cargo-west-rail-north',lx0,lx0+10,60,84,280,330,c.hazard);
wall('cargo-west-rail-south',lx0,lx0+10,60,84,450,500,c.hazard);
wall('cargo-east-rail-north',lx1-10,lx1,60,84,280,330,c.hazard);
wall('cargo-east-rail-south',lx1-10,lx1,60,84,450,500,c.hazard);
for(let z=280,i=0;z<500;z+=48,i++)paint('cargo-crossplate-'+i,lx0+18,lx1-18,z,z+2,c.trim,60.2);
// Low optional bank, gradual lead-in/lead-out and flat street beside it.
slope('bank-south-entry',40,150,-170,-30,[-.1,38,-16,-16],c.steel,'surf');
slope('bank-mid',40,150,-585,-170,[-.1,38,-.1,38],c.steel,'surf');
slope('bank-north-exit',40,150,-725,-585,[-16,-16,-.1,38],c.steel,'surf');
// Physical overhead structure leaves 94+ units clearance to streets.
wall('market-awning-west',238,251,0,103,316,329);
wall('market-awning-east',238,251,0,103,580,593);
walk('market-awning',235,390,94,102,316,593,c.rust);
wall('gantry-west-foot',-410,-380,0,124,-112,-87);
wall('gantry-east-foot',378,408,0,124,-112,-87);
walk('gantry-upper-crossing',-410,408,112,124,-112,-65,c.secondary);
detail('gantry-pipe',-410,408,104,112,-109,-94,c.rust);
for(let x=-350,i=0;x<390;x+=92,i++)detail('gantry-clamp-'+i,x,x+5,99,112,-114,-87,c.trim);
for(let i=0;i<4;i++)vent('generator-'+i,355,-630+i*95,0,66,55,66);
for(const [id,x,z] of [['freight-a',-670,733],['freight-b',-565,736],['freight-c',815,549],['market-cabinet',200,672]])freight(id,x,z);
for(const [id,x,z] of [['smelter',-798,-670],['smelter-s',-798,-210],['junction',-212,-52],['market',810,670],['market-n',810,210],['pump',-190,-720],['cargo',-775,715],['gate',245,1100]])lamp('lamp-'+id,x,z);
for(let z=-735,i=0;z<760;z+=105,i++){paint('west-dash-'+i,-965,-956,z,z+42);paint('east-dash-'+i,955,964,z,z+42);}
for(let x=-1110,i=0;x<1120;x+=105,i++){paint('north-dash-'+i,x,x+42,-913,-905);paint('south-dash-'+i,x,x+42,905,913);}
for(let i=0;i<7;i++){paint('cargo-hatch-'+i,-458+i*34,-443+i*34,683,712,c.hazard);paint('market-hatch-'+i,280+i*39,293+i*39,166,184,c.hazard);}
for(let i=0;i<6;i++)paint('junction-cross-'+i,-118+i*39,-98+i*39,790,815);
for(const [id,x,z] of [['yard-a',-772,795],['yard-b',-195,703],['market-a',785,740],['north-a',-782,-745],['north-b',785,-745]])wall('bollard-'+id,x-7,x+7,0,25,z-7,z+7,c.hazard);
// Ground-level industrial language: loading shutters, occasional access
// doors, ribbed steel bays and utility boxes are flush facade treatments.
// No door here purports to open; this first pass has exterior exploration.
function loadingFace(id,x0,x1,z,doorWidth=66){
 for(let x=x0+40,i=0;x+doorWidth<x1-20;x+=doorWidth+72,i++){
  detail(id+'-doorframe-'+i,x-5,x+doorWidth+5,2,63,z-2,z+2,c.trim);
  detail(id+'-shutter-'+i,x,x+doorWidth,3,58,z-2.8,z+2.8,i%3===0?c.rust:c.black);
  for(let y=9,j=0;y<57;y+=9,j++)detail(id+'-slat-'+i+'-'+j,x+2,x+doorWidth-2,y,y+1.3,z-3.2,z+3.2,c.secondary);
  detail(id+'-sill-'+i,x-5,x+doorWidth+5,.3,2,z-3.2,z+3.2,c.hazard);
  detail(id+'-lamp-'+i,x+doorWidth/2-8,x+doorWidth/2+8,64,68,z-3,z+3,c.light);
 }
}
function sideService(id,x,z0,z1,dir){
 for(let z=z0+32,i=0;z+36<z1-15;z+=116,i++){
  const x1=x+dir*1.5,x2=x+dir*3.2;
  detail(id+'-bay-'+i,Math.min(x1,x2),Math.max(x1,x2),4,62,z,z+36,i%4===1?c.rust:c.black);
  const lx=x+dir*3.6;
  for(let y=13,j=0;y<60;y+=9,j++)detail(id+'-vent-'+i+'-'+j,lx-.15,lx+.15,y,y+2,z+3,z+33,c.trim);
  detail(id+'-warning-'+i,lx-.2,lx+.2,5,10,z+3,z+33,c.hazard);
 }
 // Utility stripe with vertical stanchion divisions.
 const xx=x+dir*2.1;
 detail(id+'-water-line',xx-.25,xx+.25,72,76,z0+2,z1-2,c.rust);
 for(let z=z0+56,i=0;z<z1-15;z+=112,i++){
  const px=x+dir*2.8;detail(id+'-column-'+i,px-.3,px+.3,4,72,z-5,z+5,c.steel);
 }
}
loadingFace('freight-front',-755,-485,690,67);
loadingFace('smelter-front',-752,-405,-148,71);
loadingFace('gen-front',405,760,-135,60);
sideService('west-service',-1260,-1300,1300,1);
sideService('east-service',1260,-1300,1300,-1);
sideService('freight-service-north',-755,156,330,-1);
sideService('freight-service-south',-755,450,690,-1);
sideService('smelter-service-south',-752,-190,-148,-1);
sideService('generator-service-north',760,-694,-319,1);
// Low visual safety margins mark usable main road vs utility apron.
for(const [id,x0,x1] of [['west-apron',-1234,-1218],['east-apron',1218,1234]])
 paint(id,x0,x1,-1040,1040,c.hazard);
for(const [id,z0,z1] of [['north-apron',-1038,-1033],['south-apron',1033,1038]])
 paint(id,-1218,1218,z0,z1,c.hazard);

const exchange=buildMarketChunk();
objects.push(...exchange.objects);
const e=exchange.landmarks;
const relay=buildRelayWalk();
objects.push(...relay.objects);
const r=relay.landmarks, xz=p=>[p[0],p[2]];
const rail=buildRailCourt();
objects.push(...rail.objects);
const q=rail.landmarks;
const duct=buildDuctway();objects.push(...duct.objects);
const d=duct.landmarks;
const settlers=buildSettlers(); objects.push(...settlers.objects); const a=settlers.landmarks;
const transfer=buildTransfer();objects.push(...transfer.objects);const t=transfer.landmarks;
const kiln=buildKiln();objects.push(...kiln.objects);const k=kiln.landmarks;
const freightLink=buildFreightLink();objects.push(...freightLink.objects);const f=freightLink.landmarks;
const crossdeck=buildCrossdeck();objects.push(...crossdeck.objects);const v=crossdeck.landmarks;
const kilowatt=buildKilowatt();objects.push(...kilowatt.objects);const g=kilowatt.landmarks;
const interlock=buildInterlock();objects.push(...interlock.objects);const sw=interlock.landmarks;
wall('smeltery',-752,-740,78,182,-375,-148,c.brick);
const fanCourt=buildFanCourt();objects.push(...fanCourt.objects);const fc=fanCourt.landmarks;
const pressyard=buildPressyard();objects.push(...pressyard.objects);const py=pressyard.landmarks;
const exciter=buildExciterHall();objects.push(...exciter.objects);const ex=exciter.landmarks;
objects.push(...buildCitySignage(objects));
objects.push(...buildCoolingWheel(objects));
const southManifold=buildSouthManifold();objects.push(...southManifold.objects);const sm=southManifold.landmarks;
const rivetHollow=buildRivetHollow();objects.push(...rivetHollow.objects);const rh=rivetHollow.landmarks;
const legacyObjects=Object.freeze([...objects]);
const slipbank=buildWestSlipbank();objects.push(...slipbank.objects);
const slipbankObjects=Object.freeze([...objects]);
const counterflow=buildCounterflowSpan();objects.push(...counterflow.objects);
const counterflowObjects=Object.freeze([...objects]);
const recuperator=buildRecuperatorSwitch();objects.push(...recuperator.objects);
const recuperatorObjects=Object.freeze([...objects]);
const switchgear=buildSwitchgearWeave();objects.push(...switchgear.objects);
const switchgearObjects=Object.freeze([...objects]);
const condensate=buildCondensateOverwalk();objects.push(...condensate.objects);const co=condensate.landmarks;
const condensateObjects=Object.freeze([...objects]);
const filterpress=buildFilterPressArcade();objects.push(...filterpress.objects);const fp=filterpress.landmarks;
const filterpressObjects=Object.freeze([...objects]);
const quenchLock=buildQuenchLock();objects.push(...quenchLock.objects);const ql=quenchLock.landmarks;
const quenchLockObjects=Object.freeze([...objects]);
const reelBridge=buildReelBridge();objects.push(...reelBridge.objects);const rb=reelBridge.landmarks;
const reelBridgeObjects=Object.freeze([...objects]);
const accumulator=buildAccumulatorCourt();objects.push(...accumulator.objects);const ac=accumulator.landmarks;
const accumulatorObjects=Object.freeze([...objects]);
const flume=buildTurbineFlume();objects.push(...flume.objects);const tf=flume.landmarks;
const flumeObjects=Object.freeze([...objects]);
const weighlock=buildWeighlockCourt();objects.push(...weighlock.objects);const wl=weighlock.landmarks;
const weighlockObjects=Object.freeze([...objects]);
const spoolway=buildSpoolway();objects.push(...spoolway.objects);const sp=spoolway.landmarks;
const spoolwayObjects=Object.freeze([...objects]);
const returnBend=buildReturnBend();objects.push(...returnBend.objects);const rbend=returnBend.landmarks;
const returnBendObjects=Object.freeze([...objects]);
const bellows=buildBellowsRun();objects.push(...bellows.objects);
const bellowsObjects=Object.freeze([...objects]);
const sortingArcade=buildSortingArcade();objects.push(...sortingArcade.objects);const sa=sortingArcade.landmarks;const bl=bellows.landmarks;
const sortingArcadeObjects=Object.freeze([...objects]);
const ductRiser=buildDuctRiser();objects.push(...ductRiser.objects);
const ductRiserObjects=Object.freeze([...objects]);
const kilowattGate=buildKilowattGate(ductRiserObjects);
export const cityChunks=Object.freeze([MARKET_CHUNK,...RELAY_CHUNKS,...RAIL_CHUNKS,...DUCT_CHUNKS,SETTLER_CHUNK,TRANSFER_CHUNK,KILN_CHUNK,FREIGHT_LINK_CHUNK,CROSSDECK_CHUNK,KILOWATT_CHUNK,INTERLOCK_CHUNK,FANCOURT_CHUNK,PRESSYARD_CHUNK,EXCITER_CHUNK,SOUTH_MANIFOLD_CHUNK,RIVET_HOLLOW_CHUNK,WEST_SLIPBANK_CHUNK,COUNTERFLOW_SPAN_CHUNK,RECUPERATOR_CHUNK,SWITCHGEAR_CHUNK,CONDENSATE_CHUNK,FILTERPRESS_CHUNK,QUENCH_LOCK_CHUNK,REELBRIDGE_CHUNK,ACCUMULATOR_CHUNK,FLUME_CHUNK,WEIGHLOCK_CHUNK,SPOOLWAY_CHUNK,RETURN_BEND_CHUNK,BELLOWS_CHUNK,SORTING_ARCADE_CHUNK,DUCT_RISER_CHUNK,KILOWATT_GATE_CHUNK]);
export const cityWaypoints=Object.freeze({
 // The ordinary ring keeps its grade line beside the optional Bellows Run.
 loop:[[-950,850],[-950,-900],[950,-900],[950,850],[-950,850]],
 service:[[-950,850],[0,850],[0,-900],[950,-900]],
 cargo:[[-950,850],[-335,850],[-335,630],[-335,395],[-335,140],[-335,45],[0,45]],
 bank:[[-950,850],[105,850],[105,10],[105,-420],[105,-810]],
 exchangeEast:[[-950,850],[0,850],[0,430],e.west,e.center,e.east,[950,430]],
 exchangeNorth:[[-950,850],[0,850],e.south,e.center,e.north,[515,-50]],
 exchangeMezzanine:[[-950,850],[0,850],[0,430],e.west,e.mezzanineApproach,e.mezzanineFoot,e.mezzanineTop,e.mezzanineFoot,e.center,e.east],
 relayDeck:[[-950,850],[950,850],[950,-825],xz(r.northApproach),xz(r.northDeck),xz(r.seam),xz(r.southDeck),xz(r.southApproach),[950,-300]],
 relayUnder:[[-950,850],[950,850],[950,-570],[787,-570],[950,-570]],
 railThrough:[[-950,850],[-950,-700],xz(q.entrance),xz(q.north),xz(q.seam),xz(q.south),[-1115,-300],[-950,-300]],
 railCross:[[-950,850],[-950,-500],xz(q.seam),[-950,-500]],
 ductRelay:[[-950,850],[-950,-300],[-1115,-300],xz(q.south),xz(q.seam),xz(q.north),xz(q.entrance),[-1115,-900],[-1000,-990],xz(d.westDeck),xz(d.seam),xz(d.eastDeck),xz(d.eastApproach),[995,-900],[855,-845],xz(r.northDeck),xz(r.seam),xz(r.southDeck),xz(r.southApproach),[950,-300]],
 ductStreet:[[-950,850],[-950,-900],[0,-900],[0,-990],[0,-1048],[0,-990],[0,-900],[950,-900]],
 settlersWest:[[-950,850],[-950,648],a.southWest,a.crossWest,a.northWest,[-950,150]], 
 settlersCross:[[-950,850],[-950,648],a.southEast,a.crossEast,a.crossWest,a.northWest,[-950,150]],
 settlersBlocked:[[-950,850],[-950,250],a.blockedEast,a.blockedWest],
 transferGallery:[[-950,850],[950,850],[1080,850],t.south,t.southDeck,t.split,t.northDeck,t.north,[1080,180],[950,180]],
 transferBranch:[[-950,850],[950,850],[1080,850],t.south,t.southDeck,t.split,t.branch,t.east,t.eastNorth,[1230,180],[950,180]],
 transferBypass:[[-950,850],[950,850],[1228,850],t.eastSouth,t.east,t.eastNorth,[1228,180],[950,180]],
 transferBlocked:[[-950,850],[950,850],[950,420],t.blockedWest,t.blockedEast],
 freightFlow:[[-950,850],[-950,510],[-930,450],[-895,410],[-845,390],[-760,390],[-600,390],[-480,390],[-380,390],[-335,355],[-335,260],[-335,135],[-320,65],[-250,45],[0,45]],
 freightToCargo:[[-950,850],[-950,390],f.west,f.entry,f.mid,f.lip,f.cargo,[-335,570],[-335,720],[0,850],[950,850]],
 freightToNorth:[[-950,850],[-950,390],f.west,f.entry,f.mid,f.lip,f.cargo,[-335,190],[-335,45],[0,45]],
 freightReverse:[[-950,850],[-335,850],[-335,630],f.cargo,f.lip,f.mid,f.entry,f.west,[-950,390],[-950,150]],
 crossdeckThrough:[[-950,850],[-950,390],f.west,f.entry,f.mid,f.lip,f.cargo,v.cargo,v.lip,v.mid,v.grade,v.exchangeApproach,e.west,e.center,e.east,[950,430]],
 crossdeckReturn:[[-950,850],[0,850],[0,430],e.west,e.center,e.west,v.exchangeApproach,v.grade,v.mid,v.lip,v.cargo,f.cargo,f.lip,f.mid,f.entry,f.west,[-950,390]],
 kilowattLow:[[-950,850],[0,850],[0,130],[0,-202],g.westLow,g.aisle,g.eastLow,[950,-202],[950,130]],
 kilowattHigh:[[-950,850],[0,850],[0,130],[0,-288],g.westHigh,g.ledge,g.eastHigh,[950,-280],[950,130]],
 kilowattBlocked:[[-950,850],[0,850],[0,130],[0,-237],g.westBlocked,g.blocked],
 interlockThrough:[[-950,850],[0,850],[0,77],sw.west,sw.center,sw.east,[950,130]],
 interlockExchange:[[-950,850],[950,850],[950,-202],g.eastLow,[950,77],sw.east,sw.center,sw.south,e.center,e.east,[950,430]],
 interlockRecovery:[[-950,850],[0,850],[0,-50],sw.north,sw.center,sw.west,[0,77],[0,430]],
 interlockBlocked:[[-950,850],[950,850],[950,18],sw.blockedFrom,sw.blockedInto],
 fanCourtLevel:[[-950,850],[-950,-240],fc.westLevel,fc.middleLevel,fc.eastLevel,[0,-240]],
 fanCourtBank:[[-950,850],[-950,-337],fc.westBank,fc.middleBank,fc.eastBank,[0,-337]],
 fanCourtBlocked:[[-950,850],[-950,-276],fc.westBlocked,fc.blocked],
 fanCourtRecovery:[[-950,850],[-950,-276],fc.westBlocked,[-690,-276],[-690,-226],fc.middleLevel,fc.eastLevel,[0,-240],[0,130]],
 pressyardLevel:[[-950,850],[-950,-820],py.north,py.inside,py.turn,py.west,[-950,-464]],
 pressyardReverse:[[-950,850],[-950,-464],py.west,py.turn,py.inside,py.north,[-590,-820]],
 pressyardBlocked:[[-950,850],[-950,-820],py.vaultNorth,py.blockedFrom,py.blockedInto],
 exciterEast:[[-950,850],[-950,-900],[582,-900],ex.north,ex.northChoice,ex.eastAisle,ex.eastTurn,ex.east,[950,-300]],
 exciterInspection:[[-950,850],[-950,-900],[582,-900],ex.north,ex.northChoice,ex.westAisle,ex.westTurn,ex.southApron,ex.inspection,g.ledge,g.westHigh,[0,-288]],
 exciterBlocked:[[-950,850],[-950,-900],[582,-900],ex.north,ex.northChoice,ex.blocked],
 southManifoldThrough:[[-950,850],sm.west,sm.westDeck,sm.junction,sm.eastDeck,sm.east,[-140,850]],
 southManifoldReturn:[[-950,850],sm.west,sm.westDeck,sm.junction,sm.returnLip,sm.returnSlope,sm.return,[-550,850]],
 southManifoldRecovery:[[-950,850],[-550,850],sm.return,sm.returnSlope,sm.returnLip,sm.junction,sm.eastDeck,sm.east,[-140,850]],
 rivetHollowThrough:[[-950,850],[360,850],rh.west,rh.westMouth,rh.westInside,rh.pocket,rh.eastInside,rh.eastMouth,rh.east,[1020,850]],
 rivetHollowEscape:[[-950,850],[360,850],rh.west,rh.westInside,rh.pocket,rh.street],
 switchgearWeave:[[-950,850],[0,850],[0,-884],switchgear.landmarks.north,...switchgear.landmarks.weave,switchgear.landmarks.south,[0,-436]],
 condensateUpper:[[-950,850],[-950,-900],[-580,-900],co.west,co.westRamp,co.upper,co.east],
 condensateUnder:[[-950,850],[-950,-900],co.north,co.under,co.south],
 bellowsRun:[[-950,850],[0,850],[140,850],[140,905],bl.entry,bl.exit,bl.bypass,[950,850]],
 sortingNorth:[[-950,850],[650,850],sa.westNorth,sa.north,sa.eastNorth,[950,850]],
 sortingSouth:[[-950,850],[650,850],sa.westSouth,sa.south,sa.eastSouth,[950,850]],
 sortingCross:[[-950,850],[650,850],sa.westNorth,sa.crossNorth,sa.crossSouth,sa.eastSouth,[950,850]],
 returnBendFlow:[[-950,850],[0,850],[950,850],[950,793],rbend.entry,...rbend.centerline,rbend.exit,[1005,850]],
 spoolwayBypass:[[-950,850],sp.westStreetSouth,[-950,385],sp.westStreetNorth],
 weighlockBypass:[[-950,850],[-950,-900],[-950,-956],wl.bypassNorth,wl.bypassSouth,[-950,-713]],
 weighlockGrade:[[-950,850],[-950,-900],[-950,-713],wl.south,wl.deck,wl.south,[-950,-713]],
 flumeGrade:[[-950,850],[-950,-900],[213,-900],tf.bypassNorth,tf.bypassSouth,tf.exit],
 accumulatorGrade:[[-950,850],ac.bypassEast,ac.bypassWest,ac.west],
 reelBridgeGrade:[[-950,850],[-950,-37],rb.bypassEast,rb.bypassWest,rb.west],
 quenchLockBypass:[[-950,850],[-950,88],ql.bypassWest,ql.bypassEast,[-550,88],ql.east,[-480,45]],
 filterpressNorth:[[-950,850],fp.street,fp.east,fp.northEast,fp.northCenter,fp.northWest,fp.west,[315,850]],
 filterpressSouth:[[-950,850],[315,850],fp.west,fp.southWest,fp.southCenter,fp.southEast,fp.east,fp.street],
 freightClosed:[[-950,850],[-950,560],[-600,560]],
 kilnFlow:[[-950,850],[-190,850],[-140,900],[-140,1050],[-140,1140],[-100,1190],[0,1205],[100,1190],[140,1140],[140,1050],[140,930],[190,850],[400,850],[950,850]],
 kilnRound:[[-950,850],[-140,850],k.westEntry,k.westBend,k.southMid,k.eastBend,k.eastEntry,[140,850],[950,850]],
 kilnApron:[[-950,850],[-140,850],k.westEntry,k.front,k.eastEntry,[140,850],[950,850]],
 kilnBlocked:[[-950,850],[0,850],k.blockedNear,k.blockedFar],
 railBlocked:[[-950,850],[-950,-580],xz(q.north)],
 exchangeBlocked:[[-950,850],[0,850],[0,560],[390,560]],
 blocked:[[-950,850],[-600,850],[-600,500]]
});
export const legacyCity=Object.freeze({id:LEGACY_CITY_ID,name:'Sump Junction // industrial quarter',mode:'city',spawn:[-950,16.01,850],yaw:0,launch:0,killY:-180,objects:legacyObjects});
export const slipbankCity=Object.freeze({id:SLIPBANK_CITY_ID,name:'Sump Junction // industrial quarter',mode:'city',spawn:[-950,16.01,850],yaw:0,launch:0,killY:-180,objects:slipbankObjects,launchPads:Object.freeze(slipbank.launchPads)});
export const counterflowCity=Object.freeze({id:COUNTERFLOW_CITY_ID,name:'Sump Junction // industrial quarter',mode:'city',spawn:[-950,16.01,850],yaw:0,launch:0,killY:-180,objects:counterflowObjects,launchPads:Object.freeze(slipbank.launchPads)});
export const recuperatorCity=Object.freeze({id:RECUPERATOR_CITY_ID,name:'Sump Junction // industrial quarter',mode:'city',spawn:[-950,16.01,850],yaw:0,launch:0,killY:-180,objects:recuperatorObjects,launchPads:Object.freeze([...slipbank.launchPads,...recuperator.launchPads])});
export const switchgearCity=Object.freeze({id:SWITCHGEAR_CITY_ID,name:'Sump Junction // industrial quarter',mode:'city',spawn:[-950,16.01,850],yaw:0,launch:0,killY:-180,objects:switchgearObjects,launchPads:recuperatorCity.launchPads});
export const condensateCity=Object.freeze({id:CONDENSATE_CITY_ID,name:'Sump Junction // industrial quarter',mode:'city',spawn:[-950,16.01,850],yaw:0,launch:0,killY:-180,objects:condensateObjects,launchPads:recuperatorCity.launchPads});
export const filterpressCity=Object.freeze({id:FILTERPRESS_CITY_ID,name:'Sump Junction // industrial quarter',mode:'city',spawn:[-950,16.01,850],yaw:0,launch:0,killY:-180,objects:filterpressObjects,launchPads:recuperatorCity.launchPads});
export const quenchLockCity=Object.freeze({id:QUENCH_LOCK_CITY_ID,name:'Sump Junction // industrial quarter',mode:'city',spawn:[-950,16.01,850],yaw:0,launch:0,killY:-180,objects:quenchLockObjects,launchPads:recuperatorCity.launchPads});
export const reelBridgeCity=Object.freeze({id:REELBRIDGE_CITY_ID,name:'Sump Junction // industrial quarter',mode:'city',spawn:[-950,16.01,850],yaw:0,launch:0,killY:-180,objects:reelBridgeObjects,launchPads:recuperatorCity.launchPads});
export const accumulatorCity=Object.freeze({id:ACCUMULATOR_CITY_ID,name:'Sump Junction // industrial quarter',mode:'city',spawn:[-950,16.01,850],yaw:0,launch:0,killY:-180,objects:accumulatorObjects,launchPads:recuperatorCity.launchPads});
export const flumeCity=Object.freeze({id:FLUME_CITY_ID,name:'Sump Junction // industrial quarter',mode:'city',spawn:[-950,16.01,850],yaw:0,launch:0,killY:-180,objects:flumeObjects,launchPads:Object.freeze([...recuperatorCity.launchPads,...flume.launchPads])});
export const weighlockCity=Object.freeze({id:WEIGHLOCK_CITY_ID,name:'Sump Junction // industrial quarter',mode:'city',spawn:[-950,16.01,850],yaw:0,launch:0,killY:-180,objects:weighlockObjects,launchPads:Object.freeze([...flumeCity.launchPads,...weighlock.launchPads])});
export const spoolwayCity=Object.freeze({...weighlockCity,id:SPOOLWAY_CITY_ID,objects:spoolwayObjects,launchPads:Object.freeze([...weighlockCity.launchPads,...spoolway.launchPads])});
export const returnBendCity=Object.freeze({...spoolwayCity,id:RETURN_BEND_CITY_ID,objects:returnBendObjects});
export const bellowsCity=Object.freeze({...returnBendCity,id:BELLOWS_CITY_ID,objects:bellowsObjects});
export const sortingArcadeCity=Object.freeze({...bellowsCity,id:SORTING_ARCADE_CITY_ID,objects:sortingArcadeObjects});
export const ductRiserCity=Object.freeze({...sortingArcadeCity,id:DUCT_RISER_CITY_ID,objects:ductRiserObjects});
export const city=Object.freeze({...ductRiserCity,id:CITY_ID,objects:Object.freeze(kilowattGate.objects)});

// Replay-only v22 Chromium snapshot from the published pre-fix layout. Same
// ID and collision geometry, but six decorative yaw doubles differed. Keep
// those exact old bytes so recorded hashes remain explicitly resolvable.
const legacyBrowserYaw=Object.freeze({
 'recuperator-switch-ring-eastward-0':-112.5,
 'recuperator-switch-ring-eastward-2':157.5,
 'recuperator-switch-ring-eastward-3':112.5,
 'recuperator-switch-ring-westward-5':22.500000000000064,
 'recuperator-switch-ring-westward-6':-22.49999999999993,
 'recuperator-switch-arrow-westward--1':-75.53764840384837,
});
export const recuperatorBrowserV22=Object.freeze({...recuperatorCity,objects:Object.freeze(recuperatorCity.objects.map(object=>
 Object.hasOwn(legacyBrowserYaw,object.id)?Object.freeze({...object,yaw:legacyBrowserYaw[object.id]}):object))});
