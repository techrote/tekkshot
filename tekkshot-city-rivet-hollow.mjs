/** Rivet Hollow: two low inspection shrouds with an open repair pocket.
 * Real 24-unit roof undersides require the 16-unit crouched hull, whereas
 * the 32-unit standing hull cannot pass at grade. No triggers or steering.
 * A full-height parallel street and the open middle remain available. */
export const RIVET_HOLLOW_CHUNK=Object.freeze({
 version:1,id:'rivet-hollow',origin:Object.freeze([360,0,956]),
 span:Object.freeze([660,88]),soffitY:24,roofY:38
});
const c={roof:0x506563,wall:0x485957,iron:0x344847,lip:0x96764a,
 copper:0x8a593a,cream:0xe2c88a,teal:0x4d8b82,mat:0x2d4441,dark:0x25302f};
export function buildRivetHollow(s=RIVET_HOLLOW_CHUNK){
 if(!s||s.version!==1||s.id!==RIVET_HOLLOW_CHUNK.id||s.origin?.length!==3||
 !s.origin.every(Number.isFinite)||s.span?.[0]!==660||s.span?.[1]!==88||
 s.soffitY!==24||s.roofY!==38)throw Error('Invalid Rivet Hollow envelope');
 const [ox,oy,oz]=s.origin,o=[],{soffitY:h,roofY:H}=s;
 const box=(id,kind,x0,x1,y0,y1,z0,z1,color,extra={})=>{
  if(!(x1>x0&&y1>y0&&z1>z0))throw Error('Degenerate Rivet Hollow part '+id);
  o.push({id:s.id+'-'+id,kind,pos:[ox+(x0+x1)/2,oy+(y0+y1)/2,oz+(z0+z1)/2],
   size:[x1-x0,y1-y0,z1-z0],color,...extra});
 };
 const wall=(id,...p)=>box(id,'wall',...p);
 const roof=(id,...p)=>box(id,'platform',...p,{surface:'grip'});
 const detail=(id,...p)=>box(id,'facade-detail',...p,{decorative:true});
 // A pair of long narrow cast shrouds with individually open ends.
 // Roof collision is exact, side supports leave a 64-unit inner aisle.
 for(const [i,a,b] of [[0,48,260],[1,358,612]]){
  roof('soffit-'+i,a,b,h,H,0,88,c.roof);
  wall('rear-sill-'+i,a,b,0,h,76,88,c.iron);
  for(const [j,x] of [[0,a],[1,b-12]]){
   wall('mouth-jamb-'+i+'-'+j,x,x+12,0,h,0,12,c.wall);
   detail('mouth-enamel-'+i+'-'+j,x,x+12,h+2,H-2,-.4,0,c.lip);
   detail('mouth-task-'+i+'-'+j,x+2,x+10,h+2,h+4,12,76,c.cream);
  }
  // Timbers/pipe clamps and longitudinal ribs visually communicate the
  // actual low roof. Flush surface marks are always decorative only.
  for(let x=a+22,k=0;x<b-18;x+=36,k++){
   detail('roof-rib-'+i+'-'+k,x,x+4,H,H+2,2,86,c.iron);
   detail('side-vent-'+i+'-'+k,x,x+18,h+3,H-3,-.8,0,c.dark);
   detail('rear-rivet-'+i+'-'+k,x,x+2,h+5,h+8,87.8,88.2,c.cream);
  }
  for(const [j,x] of [[0,a-1.2],[1,b+.2]]){
   detail('end-band-'+i+'-'+j,x,x+1,h,H,13,75,c.lip);
  }
  detail('roof-line-'+i,a+14,b-14,H+.1,H+.35,41,47,c.teal);
 }
 // Central repair pocket is fully open above, midway along the crawl
 // route, with a clear north opening to the normal parallel street.
 wall('bench',292,326,0,40,72,88,c.copper);
 detail('bench-top',291,327,40,42,70,88,c.iron);
 detail('bench-glass',297,321,42,47,77,85,c.teal);
 for(let i=0;i<4;i++)detail('escape-dash-'+i,296+i*8,300+i*8,.1,.35,1,19,c.cream);
 // Gridded drain lane aligned to the two real, recessed entrances.
 for(let i=0;i<13;i++){
  const x=20+i*48;
  detail('sump-mark-'+i,x,x+24,.1,.35,42,46,c.teal);
 }
 const p=(x,z=44)=>[ox+x,oz+z];
 return {objects:o,landmarks:{west:p(0),westMouth:p(38),westInside:p(150),
  pocket:p(310),eastInside:p(480),eastMouth:p(625),east:p(660),
  street:p(310,-106),roof:p(150)}};
}
