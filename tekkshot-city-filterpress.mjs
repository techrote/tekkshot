/** Filter Press Arcade: an actual service court off Foundry Exchange.
 * An open south bypass and covered north aisle surround the solid press.
 * Raised overhead machinery has a real underside, not a painted ceiling.
 * All detail is integer/half-integer geometry, with no platform-sensitive trig. */
export const FILTERPRESS_CHUNK=Object.freeze({version:1,id:'filterpress-arcade',origin:Object.freeze([300,0,680]),span:Object.freeze([166,130])});
const c={foundation:0x485451,iron:0x303f43,paint:0xb49a61,copper:0xa57248,body:0x536c6b,roof:0x45534f,light:0xe5d3a4,glass:0x649a94};
export function buildFilterPressArcade(s=FILTERPRESS_CHUNK){
 if(!s||s.version!==1||s.id!==FILTERPRESS_CHUNK.id||s.origin?.length!==3||!s.origin.every(Number.isFinite)||s.span?.[0]!==166||s.span?.[1]!==130)throw Error('Invalid Filter Press envelope');
 const [ox,oy,oz]=s.origin,objects=[],ids=new Set();
 const box=(name,kind,x0,x1,y0,y1,z0,z1,color,extra={})=>{
  const id=s.id+'-'+name;
  if(ids.has(id)||!(x1>x0&&y1>y0&&z1>z0))throw Error('Invalid Filter Press part');
  ids.add(id);
  objects.push({id,kind,pos:[ox+(x0+x1)/2,oy+(y0+y1)/2,oz+(z0+z1)/2],size:[x1-x0,y1-y0,z1-z0],color,...extra});
 };
 const solid=(n,...args)=>box(n,'wall',...args);
 const detail=(n,...args)=>box(n,'facade-detail',...args,{decorative:true});
 // South-facing filtration plates, integrated body and sturdy foundation.
 solid('foundation',45,125,0,8,47,79,c.foundation);
 solid('press-body',51,119,8,78,49,77,c.body);
 for(let x=55,i=0;x<117;x+=8,i++){
  detail('plate-'+i,x,x+4,11,70,77,78,c.iron);
  detail('plate-edge-'+i,x,x+4,11,70,48,49,c.copper);
 }
 detail('pressure-gauge',56,68,47,59,78,79,c.glass);
 detail('manifold',53,117,68,74,77,81,c.copper);
 // The 58-unit soffit covers only the north service aisle. Support columns
 // stand at the north edge, outside the clear east-west passage.
 solid('post-west',40,47,0,58,0,8,c.iron);
 solid('post-east',123,130,0,58,0,8,c.iron);
 box('canopy','platform',37,133,58,66,0,52,c.roof,{surface:'grip'});
 for(let x=40,i=0;x<130;x+=10,i++){
  detail('roof-rib-'+i,x,x+3,66,68,1,51,c.copper);
  detail('north-edge-'+i,x,x+4,56,58,0,1,c.paint);
 }
 for(const [i,x] of [55,80,105].entries())detail('task-light-'+i,x,x+15,57,58,16,20,c.light);
 // Surface coding and floor grooves are visual only, so the walk stays flush.
 for(let i=0;i<8;i++){
  const x=8+i*20;
  detail('north-track-'+i,x,x+10,.2,.5,19,23,c.glass);
  detail('south-track-'+i,x,x+10,.2,.5,105,109,c.paint);
 }
 for(const [i,x] of [26,140].entries()){
  detail('cross-aisle-'+i,x,x+3,.2,.5,14,115,c.paint);
 }
 const p=(x,z)=>[ox+x,oz+z];
 return {objects,landmarks:{west:p(15,63),east:p(151,63),northWest:p(15,26),northEast:p(151,26),northCenter:p(83,26),southWest:p(15,110),southEast:p(151,110),southCenter:p(83,110),blocked:p(83,63),street:p(151,170)}};
}
