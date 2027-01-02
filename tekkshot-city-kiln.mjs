/** Kiln Court: a grade-level turning loop around a sealed vertical furnace.
 * Real collision on the furnace, support feet and high crossing ducts.
 * The north apron is kept open to the continuous district ring road. */
export const KILN_CHUNK=Object.freeze({version:1,id:'kiln-court',origin:Object.freeze([-230,0,950]),span:Object.freeze([460,300]),shaftHeight:142});
const c={oxide:0x986445,iron:0x626965,dark:0x283234,metal:0x76817a,cream:0xe3d0a5,amber:0xc4a45e,green:0x49625b,red:0x6a493b};
export function buildKiln(s=KILN_CHUNK){
 if(!s||s.version!==1||s.id!==KILN_CHUNK.id||s.origin?.length!==3||!s.origin.every(Number.isFinite)||s.span?.[0]!==460||s.span?.[1]!==300||!Number.isFinite(s.shaftHeight)||s.shaftHeight<110||s.shaftHeight>180)throw Error('Invalid kiln envelope');
 const [ox,oy,oz]=s.origin,H=s.shaftHeight,objects=[];
 const box=(id,kind,x0,x1,y0,y1,z0,z1,color,extra={})=>objects.push({id:s.id+'-'+id,kind,pos:[ox+(x0+x1)/2,oy+(y0+y1)/2,oz+(z0+z1)/2],size:[x1-x0,y1-y0,z1-z0],color,...extra});
 const wall=(id,...a)=>box(id,'wall',...a),detail=(id,...a)=>box(id,'facade-detail',...a,{decorative:true});
 const paint=(id,x0,x1,z0,z1,col)=>detail(id,x0,x1,.12,.34,z0,z1,col);
 // Furnace: wide cast-base collar, narrower shaft and elevated exhaust.
 wall('plinth',180,280,0,14,86,194,c.iron);
 wall('shaft',186,274,14,H,92,188,c.oxide);
 wall('cap',178,282,H,H+9,84,196,c.dark);
 wall('exhaust',207,253,H+9,H+43,112,163,c.iron);
 wall('exhaust-crown',201,259,H+43,H+49,106,169,c.dark);
 for(let y=24,i=0;y<H-12;y+=18,i++){
  detail('shaft-west-collar-'+i,184,186,y,y+4,92,188,c.dark);
  detail('shaft-east-collar-'+i,274,276,y,y+4,92,188,c.dark);
  detail('shaft-north-collar-'+i,186,274,y,y+4,90,92,c.dark);
  detail('shaft-south-collar-'+i,186,274,y,y+4,188,190,c.dark);
 }
 for(let x=194,i=0;x<267;x+=12,i++)detail('intake-fin-'+i,x,x+4,20,49,89,91,c.metal);
 detail('intake-frame',194,266,17,20,87,92,c.dark);
 detail('inspection-light',203,257,63,68,89,91,c.cream);
 // Ducts turn east/west above traverse lanes, support outside the lanes.
 for(const [side,x0,x1] of [['west',30,186],['east',274,430]]){
  const foot=side==='west'?[30,45]:[415,430];
  wall(side+'-support',...foot,0,113,131,149,c.dark);
  wall(side+'-exhaust',x0,x1,104,119,126,154,c.iron);
  detail(side+'-duct-underside',x0+4,x1-4,103.8,104,129,151,c.cream);
  for(let x=x0+12,i=0;x<x1-8;x+=28,i++)detail(side+'-flange-'+i,x,x+4,102,121,123,157,c.oxide);
 }
 // Guide posts are deliberately outside the playable high-speed tangents.
 for(const [i,x] of [64,396].entries()){
  wall('guard-'+i,x-5,x+5,0,35,260,270,c.green);
  detail('guard-cap-'+i,x-5,x+5,29,35,259,271,c.amber);
 }
 for(let z=18,i=0;z<284;z+=29,i++){
  paint('left-stripe-'+i,124,131,z,z+14,c.amber);
  paint('right-stripe-'+i,329,336,z,z+14,c.amber);
 }
 for(let x=135,i=0;x<326;x+=24,i++)paint('return-chevron-'+i,x,x+9,243,250,c.amber);
 for(let x=24,i=0;x<442;x+=22,i++)paint('apron-grate-'+i,x,x+3,10,26,c.dark);
 for(let x=190,i=0;x<274;x+=15,i++)paint('warning-'+i,x,x+6,74,81,c.cream);
 const p=(x,z)=>[ox+x,oz+z];
 return {objects,landmarks:{westEntry:p(90,18),westBend:p(90,236),southMid:p(230,247),eastBend:p(370,236),eastEntry:p(370,18),front:p(230,26),blockedNear:p(230,34),blockedFar:p(230,253)}};
}
