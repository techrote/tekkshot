/** Fan Court opens the originally solid smeltery into a transverse
 * maintenance arcade. The north route climbs a broad, slanted exhaust
 * bank; the south route is ordinary level locomotion and recovery.
 * All descriptors use donor collision/render geometry; no custom input. */
export const FANCOURT_CHUNK=Object.freeze({
 version:1,id:'smelter-fan-court',origin:Object.freeze([-752,0,-375]),
 span:Object.freeze([347,185]),roofY:128,crestY:78
});
const c={brick:0x68504a,iron:0x616967,dark:0x313738,oxide:0xa36845,amber:0xbe9d61,cream:0xe2d2ac,green:0x46635d};
export function buildFanCourt(s=FANCOURT_CHUNK){
 if(!s||s.version!==1||s.id!==FANCOURT_CHUNK.id||s.origin?.length!==3||
 !s.origin.every(Number.isFinite)||s.span?.length!==2||s.span[0]!==347||
 s.span[1]!==185||s.roofY!==128||s.crestY!==78)throw Error('Invalid smelter arcade envelope');
 const [ox,oy,oz]=s.origin,[w,d]=s.span,H=s.roofY,C=s.crestY,objects=[];
 const box=(id,kind,x0,x1,y0,y1,z0,z1,color,extra={})=>objects.push({
 id:s.id+'-'+id,kind,pos:[ox+(x0+x1)/2,oy+(y0+y1)/2,oz+(z0+z1)/2],
 size:[x1-x0,y1-y0,z1-z0],color,...extra});
 const detail=(id,...a)=>box(id,'facade-detail',...a,{decorative:true});
 const ramp=(id,x0,x1,a,b,aa,bb)=>{
  const v=[[ox+x0,oy+a,oz+1],[ox+x1,oy+b,oz+1],[ox+x1,oy+bb,oz+65],[ox+x0,oy+aa,oz+65]];
  objects.push({id:s.id+'-'+id,kind:'ramp',shape:'bank',surface:'surf',color:c.iron,
    pivot:[ox+(x0+x1)/2,oy,oz+37],triangles:[[v[0],v[1],v[2]],[v[0],v[2],v[3]]]});
 };
 // Continuous lower lip meets the grade; the bank rises toward the north
 // shell rather than being a second flat deck. Exposed ends taper out.
 ramp('lead-in',0,94,-16,C,-16,0);
 ramp('bank',94,253,C,C,0,0);
 ramp('runout',253,w,C,-16,0,-16);
 box('roof','platform',12,w,H,182,0,d,c.brick,{surface:'grip'});
 // A row of stationary exhaust hoods obstructs a straight centre line.
 box('fan-bank','wall',115,232,0,67,87,111,c.dark);
 for(let x=122,i=0;x<225;x+=26,i++){
  detail('fan-face-'+i,x,x+20,9,55,110,112,c.oxide);
  for(let y=14,j=0;y<55;y+=8,j++)detail('grill-'+i+'-'+j,x+2,x+18,y,y+2,112,113,c.iron);
  detail('hood-'+i,x-2,x+22,67,69,87,111,c.green);
 }
 for(const [side,x] of [['west',0],['east',w]]){
  detail(side+'-lintel',x-1,x+1,H-9,H,0,d,c.oxide);
  for(let j=0;j<7;j++)detail(side+'-vent-'+j,x-2,x+2,H+5,H+9,8+j*25,21+j*25,c.dark);
 }
 for(let x=16,i=0;x<w-20;x+=42,i++){
  detail('overhead-rib-'+i,x,x+5,H-4,H,0,d,c.iron);
  detail('task-light-'+i,x+7,x+22,H-.75,H,130,161,c.cream);
  detail('lane-dash-'+i,x,x+18,.15,.4,140,144,c.amber);
  detail('guard-mark-'+i,x,x+15,.15,.4,79,82,c.green);
 }
 const p=(x,z)=>[ox+x,oz+z];return {objects,landmarks:{
 westLevel:p(-90,135),middleLevel:p(174,135),eastLevel:p(w+80,135),
 westBank:p(-90,37),middleBank:p(174,37),eastBank:p(w+80,37),
 westBlocked:p(-90,99),blocked:p(174,99)}};
}
