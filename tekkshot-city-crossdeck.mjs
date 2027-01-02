/** Exchange Crossdeck: the raised cargo platform's east exit joins
 * Freightlink to Foundry Exchange across the existing central street. */
export const CROSSDECK_CHUNK=Object.freeze({
 version:1,id:'exchange-crossdeck',origin:Object.freeze([-208,0,330]),
 span:Object.freeze([176,120]),deckY:60, lip:18
});
const c={steel:0x627072,teal:0x577b76,oxide:0x8b674c,black:0x2d3c3c,ivory:0xd5c89e};
export function buildCrossdeck(s=CROSSDECK_CHUNK){
 if(!s||s.version!==1||s.id!==CROSSDECK_CHUNK.id||s.origin?.length!==3||
 !s.origin.every(Number.isFinite)||s.span?.length!==2||s.span[0]!==176||s.span[1]!==120||
 s.deckY!==60||s.lip!==18)throw Error('Invalid Exchange Crossdeck seam');
 const [ox,oy,oz]=s.origin,[w,d]=s.span,H=s.deckY,L=s.lip,objects=[];
 const box=(id,kind,x0,x1,y0,y1,z0,z1,color,extra={})=>objects.push({
 id:s.id+'-'+id,kind,pos:[ox+(x0+x1)/2,oy+(y0+y1)/2,oz+(z0+z1)/2],
 size:[x1-x0,y1-y0,z1-z0],color,...extra});
 const detail=(id,...a)=>box(id,'facade-detail',...a,{decorative:true});
 const ramp=(id,x0,x1,y0,y1)=>{
 const v=[[ox+x0,oy+y0,oz],[ox+x1,oy+y1,oz],[ox+x1,oy+y1,oz+d],[ox+x0,oy+y0,oz+d]];
 objects.push({id:s.id+'-'+id,kind:'ramp',shape:'bank',surface:'grip',color:c.steel,
 pivot:[ox+(x0+x1)/2,oy,oz+d/2],triangles:[[v[0],v[1],v[2]],[v[0],v[2],v[3]]]});
 };
 ramp('deck-lip',0,L,H,H);ramp('grade-descent',L,w,H,-16);
 for(const [side,z0,z1] of [['north',0,5],['south',d-5,d]]){
  box(side+'-lip-rail','wall',0,L,H,H+22,z0,z1,c.oxide);
  detail(side+'-lip-cap',0,L,H+22,H+24,z0,z1,c.ivory);
 }
 // Distinct color trail, not a guide rail or invisible steering aid. Each
 // short marker follows the physical ramp surface and meets the street.
 for(let x=24,i=0;x<w-4;x+=12,i++){
  const y=H-(H+16)*(x-L)/(w-L);
  if(y>1)for(const [side,z] of [['north',9],['south',d-14]])
   detail(side+'-edge-'+i,x,x+1,y-.6,y+.6,z,z+5,c.teal);
 }
 for(let x=w+8,i=0;x<428;x+=28,i++){
  detail('street-dash-'+i,x,x+14,.18,.38,d/2+35,d/2+39,c.teal);
  detail('street-pair-'+i,x,x+14,.18,.38,d/2-35,d/2-31,c.teal);
 }
 // Marks inside both deck thresholds make the open edge distinguishable
 // from the adjacent closed rail; their grip comes solely from the deck.
 for(let z=12,i=0;z<d-8;z+=18,i++)
  detail('threshold-'+i,-6,-2,H+.2,H+.45,z,z+9,c.ivory);
 const p=x=>[ox+x,oz+d/2];
 return {objects,landmarks:{cargo:p(-90),lip:p(8),mid:p(76),grade:p(w+26),exchangeApproach:[220,oz+d/2]}};
}
