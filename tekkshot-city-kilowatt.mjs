/** Kilowatt Gallery: a low roofed crossover through the generator building.
 * The ordinary lane remains at street level. A parallel raised service
 * ledge creates a choice without requiring a jump or secret movement input. */
export const KILOWATT_CHUNK=Object.freeze({
 version:1,id:'kilowatt-gallery',origin:Object.freeze([405,0,-319]),
 span:Object.freeze([355,154]),deckY:24
});
const c={roof:0x394748,bank:0x697879,black:0x2d3535,oxide:0x8b6044,amber:0xbda169,glass:0x486a68,ivory:0xe4d8b1};
export function buildKilowatt(s=KILOWATT_CHUNK){
 if(!s||s.version!==1||s.id!==KILOWATT_CHUNK.id||s.origin?.length!==3||
 !s.origin.every(Number.isFinite)||s.span?.length!==2||s.span[0]!==355||s.span[1]!==154||
 s.deckY!==24)throw Error('Invalid Kilowatt gallery envelope');
 const [ox,oy,oz]=s.origin,[w,d]=s.span,H=s.deckY,objects=[];
 const box=(id,kind,x0,x1,y0,y1,z0,z1,color,extra={})=>objects.push({
  id:s.id+'-'+id,kind,pos:[ox+(x0+x1)/2,oy+(y0+y1)/2,oz+(z0+z1)/2],
  size:[x1-x0,y1-y0,z1-z0],color,...extra});
 const detail=(id,...a)=>box(id,'facade-detail',...a,{decorative:true});
 const platform=(id,...a)=>box(id,'platform',...a,{surface:'grip'});
 const ramp=(id,x0,x1,y0,y1)=>{
  const v=[[ox+x0,oy+y0,oz],[ox+x1,oy+y1,oz],[ox+x1,oy+y1,oz+60],[ox+x0,oy+y0,oz+60]];
  objects.push({id:s.id+'-'+id,kind:'ramp',shape:'bank',surface:'grip',color:c.bank,
   pivot:[ox+(x0+x1)/2,oy,oz+36],triangles:[[v[0],v[1],v[2]],[v[0],v[2],v[3]]]});
 };
 // The lintel is physical clearance; upper mass remains part of the shell.
 platform('lintel',0,w,128,232,0,d,c.roof);
 ramp('west-rise',0,112,-16,H);
 ramp('west-lip',112,130,H,H);
 platform('inspection-deck',130,225,0,H,0,60,c.bank);
 ramp('east-lip',225,243,H,H);
 ramp('east-fall',243,w,H,-16);
 // Actual central obstruction: no straight centre-line crossing. Players
 // decide on the raised maintenance side or the broad level aisle.
 box('dynamo-island','wall',105,250,0,56,75,90,c.black);
 for(let x=114,i=0;x<242;x+=16,i++){
  detail('dynamo-slot-'+i,x,x+8,10,46,90,91,c.oxide);
  detail('dynamo-top-'+i,x,x+5,56,57,77,88,c.amber);
 }
 for(const [side,x] of [['west',0],['east',w]]){
  detail(side+'-header',x-1,x+1,118,128,0,d,c.amber);
  for(let j=0;j<6;j++)detail(side+'-tooth-'+j,x-2,x+2,120,124,9+j*23,19+j*23,c.black);
 }
 for(let x=28,i=0;x<w-20;x+=54,i++){
  detail('housing-'+i,x-10,x+10,124,128,102,144,c.black);
  detail('warm-lens-'+i,x-7,x+7,123,124,108,138,c.ivory);
  detail('wall-pipe-'+i,x,x+2,72,114,0,2,c.oxide);
  detail('wall-panel-'+i,x-13,x+13,84,104,d-1,d,c.glass);
 }
 for(let x=12,i=0;x<w-4;x+=26,i++){
  detail('level-track-'+i,x,x+11,.2,.4,103,107,c.amber);
  const y=x<112?-16+x*40/112:x<243?H:H-(x-243)*40/112;
  if(y>0)detail('ledge-track-'+i,x,x+2,y+.2,y+.5,51,55,c.ivory);
 }
 const p=(x,z)=>[ox+x,oz+z];
 return {objects,landmarks:{westHigh:p(-46,31),ledge:p(178,31),eastHigh:p(w+74,31),
 westLow:p(-46,117),aisle:p(178,117),eastLow:p(w+74,117),westBlocked:p(-46,82),blocked:p(178,82)}};
}
