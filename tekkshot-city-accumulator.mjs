/** Accumulator Court: two pressure vessel crowns with a grade service return.
 * The upper crossings require actual jet-assisted movement, not a jump pad.
 */
export const ACCUMULATOR_CHUNK=Object.freeze({version:1,id:'accumulator-court',origin:Object.freeze([-1200,0,24]),span:Object.freeze([210,140]),lower:72,upper:136});
const c={iron:0x28383e,steel:0x4d6267,cap:0x829999,copper:0xa27148,warning:0xe5b454,track:0x80b2a5,glass:0x658e8c};
export function buildAccumulatorCourt(s=ACCUMULATOR_CHUNK){
 if(!s||s.version!==1||s.id!==ACCUMULATOR_CHUNK.id||s.origin?.length!==3||!s.origin.every(Number.isFinite)||s.span?.[0]!==210||s.span?.[1]!==140||s.lower!==72||s.upper!==136)throw Error('Invalid Accumulator Court envelope');
 const [ox,oy,oz]=s.origin,objects=[],ids=new Set();
 function box(name,kind,x0,x1,y0,y1,z0,z1,color,extra={}){
  const id=s.id+'-'+name;
  if(ids.has(id)||!(x1>x0&&y1>y0&&z1>z0))throw Error('Invalid Accumulator Court part');
  ids.add(id);objects.push({id,kind,pos:[ox+(x0+x1)/2,oy+(y0+y1)/2,oz+(z0+z1)/2],size:[x1-x0,y1-y0,z1-z0],color,...extra});
 }
 const detail=(name,...args)=>box(name,'facade-detail',...args,{decorative:true});
 for(const [name,a,b,h] of [['east',110,170,s.lower],['west',10,80,s.upper]]){
  box(name+'-vessel','platform',a,b,0,h,30,112,c.steel,{surface:'grip'});
  detail(name+'-cap',a+2,b-2,h+.08,h+.28,32,110,c.cap);
  // Pressure jackets, ribs and copper seams deliberately sit below the crown.
  for(let y=8,i=0;y<h-6;y+=16,i++){
   detail(name+'-belt-'+i,a-.45,b+.45,y,y+3,29.55,112.45,c.iron);
  }
  for(let z=37,i=0;z<108;z+=13,i++){
   detail(name+'-rib-'+i,a-1,a+.2,3,h-3,z,z+3,c.copper);
   detail(name+'-rib-e-'+i,b-.2,b+1,3,h-3,z,z+3,c.copper);
  }
  for(const [i,x] of [a+3,b-5].entries())detail(name+'-edge-'+i,x,x+2,h+.28,h+.42,33,109,c.warning);
  detail(name+'-gauge',a+10,b-10,h-24,h-14,112,112.7,c.glass);
 }
 box('regulator','wall',25,157,0,52,1,12,c.iron);
 for(let x=29,i=0;x<152;x+=12,i++)detail('regulator-fin-'+i,x,x+4,5,48,12,13,c.copper);
 for(let x=3,i=0;x<203;x+=12,i++)detail('grade-mark-'+i,x,x+6,.1,.25,139,141,c.track);
 const p=(x,z)=>[ox+x,oz+z];
 return {objects,landmarks:{east:p(250,70),first:p(140,70),second:p(45,70),west:p(-28,70),bypassEast:p(250,141),bypassWest:p(-28,141)}};
}
