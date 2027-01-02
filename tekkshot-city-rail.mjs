/** Foundry rail court: editable sidings and a grade-level maintenance crossing.
 * Old west street stays open. Rails and parked wagon are real collision. */
const record=(side,z)=>Object.freeze({version:1,id:'rail-'+side,side,origin:Object.freeze([-1210,0,z]),span:Object.freeze([190,160]),crossing:38});
export const RAIL_CHUNKS=Object.freeze([record('north',-660),record('south',-500)]);
const colors={black:0x252e2d,iron:0x596667,ochre:0xb7a66c,oxide:0x8c4b32,stone:0x68685d,green:0x4f6352,ivory:0xd4cfad};
export function buildRailChunk(s){
 if(!s||s.version!==1||!['north','south'].includes(s.side)||s.id!=='rail-'+s.side||s.origin?.length!==3||!s.origin.every(Number.isFinite)||s.span?.[0]!==190||s.span?.[1]!==160||s.crossing!==38)throw Error('Invalid rail chunk envelope');
 const [ox,oy,oz]=s.origin,north=s.side==='north',objects=[];
 const box=(id,kind,x0,x1,y0,y1,z0,z1,color,extra={})=>{
  if(!(x1>x0&&y1>y0&&z1>z0))throw Error('Degenerate rail geometry');
  objects.push({id:s.id+'-'+id,kind,pos:[ox+(x0+x1)/2,oy+(y0+y1)/2,oz+(z0+z1)/2],size:[x1-x0,y1-y0,z1-z0],color,...extra});
 };
 const detail=(...a)=>box(a[0],'facade-detail',...a.slice(1),{decorative:true});
 const wall=(...a)=>box(a[0],'wall',...a.slice(1));
 const a=north?0:s.crossing,b=north?160-s.crossing:160;
 // Raised guide edges contain the sidings and leave an honest through gap
 // at the joint. The carriage lane is level with the neighboring street.
 for(const [id,x] of [['left',53],['right',137]]){
  wall(id+'-rail',x,x+5,0,22,a,b,colors.black);
  detail(id+'-rail-head',x,x+5,22,23,a,b,colors.iron);
 }
 for(let z=a+8,i=0;z+4<b;z+=18,i++){
  detail('sleeper-'+i,45,151,.24,.55,z,z+4,colors.stone);
  for(const x of [50,141])detail('clip-'+i+'-'+x,x,x+3,.56,.9,z+1,z+3,colors.oxide);
 }
 // The crosswalk itself is flush, no invisible trigger or decorative blocker.
 const crossStart=north?b:0,crossEnd=north?160:a;
 for(let x=48,i=0;x<165;x+=16,i++)detail('crosswalk-'+i,x,x+7,.25,.5,crossStart,crossEnd,colors.ochre);
 detail('yard-apron',8,44,.12,.24,0,160,colors.stone);
 // Parked maintenance equipment provides silhouette without occupying the
 // between-rail running lane; it is an actual solid on the left apron.
 if(north){
  wall('wagon-body',8,43,0,43,30,112,colors.oxide);
  for(let z=34,i=0;z<110;z+=12,i++)detail('wagon-rib-'+i,43,44,5,39,z,z+3,colors.iron);
  detail('wagon-cap',7,44,43,45,30,112,colors.black);
  for(const [i,z] of [43,97].entries())detail('wheel-'+i,5,11,1,13,z-7,z+7,colors.black);
 }else{
  wall('service-cabinet',12,42,0,52,65,113,colors.green);
  for(let y=6,i=0;y<48;y+=7,i++)detail('service-louver-'+i,42,43,y,y+2,69,109,colors.iron);
  detail('service-cap',11,43,52,54,64,114,colors.ochre);
 }
 // Signals belong to the equipment apron; not an illuminated fake path.
 for(const [i,z] of [14,146].entries()){
  detail('marker-stem-'+i,18,21,0,28,z,z+3,colors.iron);
  detail('marker-lens-'+i,16,24,26,33,z-2,z+5,north?colors.ivory:colors.ochre);
 }
 return {objects,landmarks:{center:[ox+95,oy,oz+80],seam:[ox+95,oy,oz+(north?160:0)]}};
}
export function buildRailCourt(raw=RAIL_CHUNKS){
 if(!Array.isArray(raw)||raw.length!==2)throw Error('Rail court needs two chunks');
 const [n,s]=raw;const north=buildRailChunk(n),south=buildRailChunk(s);
 if(n.side!=='north'||s.side!=='south'||n.origin[0]!==s.origin[0]||n.origin[1]!==s.origin[1]||n.origin[2]+160!==s.origin[2])throw Error('Rail court seam not flush');
 return {objects:[...north.objects,...south.objects],landmarks:{north:north.landmarks.center,seam:north.landmarks.seam,south:south.landmarks.center,entrance:[n.origin[0]+95,n.origin[1],n.origin[2]-40]}};
}
