/** Ash Settlers: an open wash/settling yard. One editable source record,
 * two real flanking lanes and independent cross aisles. No trigger volumes. */
export const SETTLER_CHUNK=Object.freeze({version:1,id:'ash-settlers',origin:Object.freeze([-1225,0,100]),span:Object.freeze([240,580]),vats:Object.freeze([[95,218],[275,384],[440,516]].map(Object.freeze))});
const c={slate:0x536160,oxide:0x916044,ochre:0xb7a16a,cream:0xd9cdb2,black:0x303b3c,green:0x637369,water:0x526f6b,iron:0x878d82};
export function buildSettlers(s=SETTLER_CHUNK){
 if(!s||s.version!==1||s.id!==SETTLER_CHUNK.id||s.origin?.length!==3||!s.origin.every(Number.isFinite)||s.span?.[0]!==240||s.span?.[1]!==580||s.vats?.length!==3||
  !s.vats.every((v,i)=>Array.isArray(v)&&v.length===2&&v.every(Number.isFinite)&&v[0]>=80&&v[1]<=525&&v[1]-v[0]>=65&&(!i||v[0]-s.vats[i-1][1]>=52)))throw Error('Invalid settling yard / cross aisle clearance');
 const [ox,oy,oz]=s.origin,objects=[];
 const box=(id,kind,x0,x1,y0,y1,z0,z1,color,extra={})=>objects.push({id:s.id+'-'+id,kind,pos:[ox+(x0+x1)/2,oy+(y0+y1)/2,oz+(z0+z1)/2],size:[x1-x0,y1-y0,z1-z0],color,...extra});
 const wall=(id,...a)=>box(id,'wall',...a);
 const detail=(id,...a)=>box(id,'facade-detail',...a,{decorative:true});
 const paint=(id,x0,x1,z0,z1,col)=>detail(id,x0,x1,.12,.32,z0,z1,col);
 // Closed clarifier units occupy a compact center island, leaving both
 // service paths open. Painted covers designate sealed modules, not water.
 for(const [i,[a,b]] of s.vats.entries()){
  const h=58+i*15;
  wall('vat-'+i,91,158,0,h,a,b,i===1?c.oxide:c.green);
  detail('cover-'+i,89,160,h,h+2,a-2,b+2,c.iron);
  detail('cover-panel-'+i,96,153,h+2,h+2.5,a+8,b-8,c.water);
  for(const [j,x] of [98,144].entries())detail('flange-'+i+'-'+j,x,x+5,h+2.6,h+4,a+5,b-5,c.black);
  for(let z=a+11,j=0;z<b-8;z+=18,j++){
   detail('vat-rib-w-'+i+'-'+j,89.5,91,3,h-4,z,z+4,c.iron);
   detail('vat-rib-e-'+i+'-'+j,158,159.5,3,h-4,z,z+4,c.iron);
  }
  for(const [j,z] of [a,b-3].entries())detail('vat-end-'+i+'-'+j,92,157,11,h-8,z,z+3,c.black);
  // Flanking pipes/pumps stay within the sealed machinery footprint.
  detail('pipe-'+i,105,143,h+4,h+10,a+20,a+25,c.oxide);
  detail('pipe-riser-'+i,105,110,h+3,h+10,a+19,a+30,c.oxide);
  wall('drive-'+i,158,172,0,33,a+12,a+40,c.slate);
  for(let y=5,j=0;y<29;y+=5,j++)detail('drive-fin-'+i+'-'+j,172,173,y,y+2,a+13,a+39,c.iron);
 }
 // Drainage grates, apron edge and accessible cross-aisles communicate
 // the circulation pattern without signage or invisible barriers.
 for(const [i,x] of [18,205].entries()){
  paint('drain-'+i,x,x+6,12,568,c.black);
  for(let z=20,j=0;z<560;z+=24,j++)paint('drain-bar-'+i+'-'+j,x,x+6,z,z+2,c.iron);
 }
 for(const [i,z] of [55,(s.vats[0][1]+s.vats[1][0])/2,(s.vats[1][1]+s.vats[2][0])/2,552].entries()){
  for(let x=28,j=0;x<208;x+=21,j++)paint('cross-'+i+'-'+j,x,x+7,z-7,z+7,c.ochre);
 }
 for(let z=18,j=0;z<565;z+=42,j++){
  paint('west-marker-'+j,76,79,z,z+18,c.cream);
  paint('east-marker-'+j,183,186,z,z+18,c.cream);
 }
 const p=(x,z)=>[ox+x,oz+z],cross=(s.vats[0][1]+s.vats[1][0])/2,blocked=(s.vats[0][0]+s.vats[0][1])/2;
 return {objects,landmarks:{northWest:p(45,50),southWest:p(45,548),northEast:p(205,50),southEast:p(205,548),crossWest:p(45,cross),crossEast:p(205,cross),blockedWest:p(45,blocked),blockedEast:p(205,blocked)}};
}
