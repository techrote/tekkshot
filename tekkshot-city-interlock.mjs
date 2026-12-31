/** Copper Interlock: low industrial four-way switch hall connecting the
 * generator gallery approaches, east street and Exchange north arrival.
 * Broad intersecting grade-level lanes allow a missed turn to be recovered
 * simply by taking the next exit. Structural cabinets frame real openings. */
export const INTERLOCK_CHUNK=Object.freeze({
 version:1,id:'copper-interlock',origin:Object.freeze([405,0,0]),
 span:Object.freeze([355,155]),roofY:106
});
const c={iron:0x596763,shade:0x354645,dark:0x2f3a39,oxide:0x996b47,bronze:0xb99466,green:0x4d6961,ivory:0xe2d1a5};
export function buildInterlock(s=INTERLOCK_CHUNK){
 if(!s||s.version!==1||s.id!==INTERLOCK_CHUNK.id||s.origin?.length!==3||
   !s.origin.every(Number.isFinite)||s.span?.length!==2||s.span[0]!==355||
   s.span[1]!==155||s.roofY!==106)throw Error('Invalid Interlock envelope');
 const [ox,oy,oz]=s.origin,[w,d]=s.span,H=s.roofY,objects=[];
 const box=(id,kind,x0,x1,y0,y1,z0,z1,color,extra={})=>objects.push({
  id:s.id+'-'+id,kind,pos:[ox+(x0+x1)/2,oy+(y0+y1)/2,oz+(z0+z1)/2],
  size:[x1-x0,y1-y0,z1-z0],color,...extra
 });
 const wall=(id,...args)=>box(id,'wall',...args);
 const detail=(id,...args)=>box(id,'facade-detail',...args,{decorative:true});
 // Four service cabinets, 70+ wide real N/S lane and 75-wide E/W lane.
 // Open lane intersections are never overlaid by invisible colliders.
 for(const [id,x0,x1,z0,z1] of [
  ['nw',0,65,0,40],['ne',155,355,0,40],
  ['sw',0,65,115,155],['se',155,355,115,155]
 ]){
  wall(id+'-cabinet',x0,x1,0,67,z0,z1,c.dark);
  // Upper columns reach the steel roof, preserving the portal envelope.
  wall(id+'-pillar',x0,x0+12,67,H,z0,z1,c.iron);
  detail(id+'-cap',x0,x1,67,68,z0,z1,c.bronze);
  const z=z0===0?z1:z0;
  for(let x=x0+10,i=0;x<x1-8;x+=24,i++){
   detail(id+'-coil-'+i,x,x+14,12,56,z-.5,z+.5,c.oxide);
   for(let y=20,j=0;y<54;y+=8,j++)detail(id+'-fin-'+i+'-'+j,x+2,x+12,y,y+2,z-1,z+1,c.iron);
  }
 }
 box('roof','platform',0,w,H,H+10,0,d,c.shade,{surface:'grip'});
 // Visually distinct copper bands and warm task fixtures.
 for(let x=24,i=0;x<w-20;x+=46,i++){
  detail('beam-'+i,x,x+7,H-7,H,0,d,c.oxide);
  detail('worklight-'+i,x+9,x+29,H-.75,H,65,90,c.ivory);
 }
 for(const [id,z] of [['north',0],['south',d]]){
  detail(id+'-header',65,155,H-8,H,z-1,z+1,c.bronze);
  for(let x=72,i=0;x<150;x+=14,i++)detail(id+'-threshold-'+i,x,x+6,.2,.5,z-2,z+2,c.ivory);
 }
 for(const [id,x] of [['west',0],['east',w]]){
  detail(id+'-header',x-1,x+1,H-8,H,40,115,c.bronze);
  for(let z=45,i=0;z<110;z+=14,i++)detail(id+'-threshold-'+i,x-2,x+2,.2,.5,z,z+7,c.ivory);
 }
 for(let x=10,i=0;x<w-10;x+=22,i++)for(const z of [48,107])detail('aisle-'+i+'-'+z,x,x+12,.15,.35,z,z+3,c.bronze);
 for(let z=8,i=0;z<d-8;z+=19,i++)for(const x of [74,143])detail('spur-'+i+'-'+x,x,x+3,.15,.35,z,z+9,c.green);
 const p=(x,z)=>[ox+x,oz+z];return {objects,landmarks:{west:p(-55,77),center:p(110,77),east:p(w+85,77),north:p(110,-50),south:p(110,d+35),
 blockedFrom:p(w+85,18),blockedInto:p(w-45,18)}};
}
