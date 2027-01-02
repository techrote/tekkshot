/** Reel Bridge: staggered cartridge-loading dies over a grade service yard.
 * Precision jump line on actual die crowns, with bypass at grade. */
export const REELBRIDGE_CHUNK=Object.freeze({version:1,id:'reel-bridge',origin:Object.freeze([-1120,0,-160]),span:Object.freeze([140,120]),lower:20,upper:34});
const c={iron:0x2e3b40,steel:0x59676b,crown:0x83908b,bronze:0xaa7044,warning:0xc9a34e,light:0xd8cdb0,track:0x8db5a8};
export function buildReelBridge(s=REELBRIDGE_CHUNK){
 if(!s||s.version!==1||s.id!==REELBRIDGE_CHUNK.id||s.origin?.length!==3||!s.origin.every(Number.isFinite)||s.span?.[0]!==140||s.span?.[1]!==120||s.lower!==20||s.upper!==34)throw Error('Invalid Reel Bridge envelope');
 const [ox,oy,oz]=s.origin,objects=[],ids=new Set();
 function box(name,kind,x0,x1,y0,y1,z0,z1,color,extra={}){
  const id=s.id+'-'+name;
  if(ids.has(id)||!(x1>x0&&y1>y0&&z1>z0))throw Error('Invalid Reel Bridge part');
  ids.add(id);objects.push({id,kind,pos:[ox+(x0+x1)/2,oy+(y0+y1)/2,oz+(z0+z1)/2],size:[x1-x0,y1-y0,z1-z0],color,...extra});
 }
 const detail=(name,...args)=>box(name,'facade-detail',...args,{decorative:true});
 // Deliberate crown gap is 19 units: two genuine separate solid dies.
 // The die faces continue to grade and block unjumped travel.
 const dies=[['east',76,120,s.lower],['west',10,57,s.upper]];
 for(const [name,a,b,h] of dies){
  box(name+'-die','platform',a,b,0,h,25,95,c.steel,{surface:'grip'});
  detail(name+'-crown',a+1,b-1,h+.12,h+.32,26,94,c.crown);
  for(let z=29,i=0;z<90;z+=10,i++){
   detail(name+'-crown-groove-'+i,a+2,b-2,h+.32,h+.45,z,z+1,c.iron);
   for(const x of [a,b])detail(name+'-clamp-'+x+'-'+i,x-.3,x+.3,3,h-2,z,z+3,c.bronze);
  }
  for(const x of [a+2,b-4])detail(name+'-edge-'+x,x,x+2,h+.34,h+.5,26,94,c.warning);
 }
 // Reel transfer drive and service plinth: offset north, not above
 // the playable crowns. Layered copper/iron bands imply the winding axle.
 box('drive-housing','wall',30,97,0,76,0,12,c.iron);
 for(let x=33,i=0;x<95;x+=10,i++){
  detail('drive-fin-'+i,x,x+4,6,69,12,13,c.steel);
  detail('drive-head-'+i,x,x+4,76,79,1,11,c.bronze);
 }
 detail('drive-gauge',45,81,51,59,13,13.4,c.light);
 detail('drive-base',25,102,1,5,0,14,c.warning);
 // A short, flush marking indicates the optional grade return.
 for(let x=3,i=0;x<137;x+=12,i++)detail('grade-mark-'+i,x,x+6,.12,.3,113,115,c.track);
 const p=(x,z)=>[ox+x,oz+z];
 return {objects,landmarks:{east:p(150,60),first:p(98,60),second:p(33,60),west:p(-22,60),bypassEast:p(150,123),bypassWest:p(-22,123)}};
}
