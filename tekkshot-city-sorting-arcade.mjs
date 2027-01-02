/** A two-lane, covered sorting arcade. Both grade lanes join existing
 * streets; the open central switch pocket makes either exit accessible. */
export const SORTING_ARCADE_CHUNK=Object.freeze({version:1,id:'sorting-arcade',origin:Object.freeze([675,0,684]),span:Object.freeze([225,126])});
const c={steel:0x566864,dark:0x384649,oxide:0x896951,amber:0xe2b66a,teal:0x82b5a7,light:0xe4d9b6};
export function buildSortingArcade(s=SORTING_ARCADE_CHUNK){
 if(s?.id!==SORTING_ARCADE_CHUNK.id||s.version!==1||s.origin?.length!==3||!s.origin.every(Number.isFinite)||s.span?.[0]!==225||s.span?.[1]!==126)throw Error('Invalid Sorting Arcade envelope');
 const [ox,oy,oz]=s.origin,objects=[];
 function box(id,kind,x0,x1,y0,y1,z0,z1,color,decorative=false){
  objects.push({id:s.id+'-'+id,kind,pos:[ox+(x0+x1)/2,oy+(y0+y1)/2,oz+(z0+z1)/2],size:[x1-x0,y1-y0,z1-z0],color,...(decorative?{decorative:true}:{})});
 }
 const detail=(...a)=>box(a[0],'facade-detail',...a.slice(1),true);
 // Two separated, roofed transfer frames leave the crossover open to the sky.
 for(const [id,l,r] of [['west',0,80],['east',185,225]]){
  box(id+'-roof','platform',l,r,68,76,0,126,c.dark);
  for(const [side,z] of [['north',0],['south',120]])for(const x of [l,r-6]){
   box(id+'-'+side+'-post-'+x,'wall',x,x+6,0,68,z,z+6,c.steel);
  }
  box(id+'-divider','wall',l,r,0,44,61,71,c.oxide);
  box(id+'-divider-head','wall',l,l+8,44,68,61,71,c.steel);
  detail(id+'-north-lintel',l,r,64,68,2,5,c.teal);
  detail(id+'-south-lintel',l,r,64,68,121,124,c.amber);
  detail(id+'-divider-inlay',l+3,r-3,27,31,60,61,c.amber);
  detail(id+'-divider-inlay-s',l+3,r-3,27,31,71,72,c.teal);
  for(const x of [l+10,r-14]){
   detail(id+'-north-lamp-'+x,x,x+4,66,67,23,41,c.light);
   detail(id+'-south-lamp-'+x,x,x+4,66,67,86,104,c.light);
  }
 }
 for(let x=-12;x<=237;x+=18){
  detail('north-guide-'+x,x,x+9,.15,.3,30,33,c.teal);
  detail('south-guide-'+x,x,x+9,.15,.3,99,102,c.amber);
 }
 for(let z=28;z<98;z+=12)detail('crossing-'+z,144,147,.15,.3,z,z+7,c.light);
 return {objects,landmarks:{westNorth:[ox-25,oz+31],westSouth:[ox-25,oz+101],north:[ox+110,oz+31],south:[ox+110,oz+101],crossNorth:[ox+145,oz+31],crossSouth:[ox+145,oz+101],eastNorth:[ox+255,oz+31],eastSouth:[ox+255,oz+101]}};
}
