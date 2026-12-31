/** South Manifold: low service promenade between the south ring and the
 * retaining works, with two forgiving longitudinal ramps and a street
 * return in the middle. Actual deck, supports and roof use donor geometry.
 * No steer assist, triggers or hidden barriers. */
export const SOUTH_MANIFOLD_CHUNK=Object.freeze({
 version:1,id:'south-manifold',origin:Object.freeze([-860,0,966]),span:Object.freeze([620,76]),deckY:26,roofY:116
});
const c={deck:0x62716c,wall:0x3d4a49,beam:0x705840,rail:0xb38c50,cream:0xe4d2a2,glass:0x51716c,trim:0x8b9488,dark:0x293735};
export function buildSouthManifold(s=SOUTH_MANIFOLD_CHUNK){
 if(!s||s.version!==1||s.id!==SOUTH_MANIFOLD_CHUNK.id||s.origin?.length!==3||!s.origin.every(Number.isFinite)||
  s.span?.[0]!==620||s.span?.[1]!==76||s.deckY!==26||s.roofY!==116)throw Error('Invalid South Manifold envelope');
 const [ox,oy,oz]=s.origin,[w,d]=s.span,h=s.deckY,H=s.roofY,o=[];
 const box=(id,kind,x0,x1,y0,y1,z0,z1,color,extra={})=>{
  if(!(x1>x0&&y1>y0&&z1>z0))throw Error('Degenerate South Manifold part '+id);
  o.push({id:s.id+'-'+id,kind,pos:[ox+(x0+x1)/2,oy+(y0+y1)/2,oz+(z0+z1)/2],size:[x1-x0,y1-y0,z1-z0],color,...extra});
 };
 const walk=(id,...a)=>box(id,'platform',...a,{surface:'grip'});
 const wall=(id,...a)=>box(id,'wall',...a);
 const detail=(id,...a)=>box(id,'facade-detail',...a,{decorative:true});
 function ramp(id,x0,x1,z0,z1,a,b){
  const v=[[ox+x0,oy+a,oz+z0],[ox+x1,oy+b,oz+z0],[ox+x1,oy+b,oz+z1],[ox+x0,oy+a,oz+z1]];
  // Longitudinal ramps are x-sloped, the centre return is z-sloped.
  if(id.startsWith('street-return')){v[1][1]=oy+a;v[2][1]=oy+b;v[3][1]=oy+b;}
  else v[2][1]=oy+b;
  o.push({id:s.id+'-'+id,kind:'ramp',shape:'bank',surface:'grip',color:c.deck,pivot:[ox+(x0+x1)/2,oy,oz+(z0+z1)/2],
   triangles:[[v[0],v[1],v[2]],[v[0],v[2],v[3]]]});
 }
 ramp('west-approach',0,116,0,d,-16,h);
 ramp('west-lip',116,140,0,d,h,h);
 walk('service-deck',140,w-140,0,h,0,d,c.deck);
 ramp('east-lip',w-140,w-116,0,d,h,h);
 ramp('east-approach',w-116,w,0,d,h,-16);
 // One wide middle exit offers a choice to remain on the low service deck
 // or return to the parallel open road. Grade end is buried into subgrade.
 ramp('street-return',250,370,-82,-22,-16,h);
 ramp('street-return-lip',250,370,-22,0,h,h);
 // Real rear guard and two low partial north rails; centre mouth is clear.
 wall('rear-guard',140,w-140,h,h+20,d-5,d,c.rail);
 wall('north-west-guard',140,238,h,h+20,0,5,c.rail);
 wall('north-east-guard',382,w-140,h,h+20,0,5,c.rail);
 for(const [i,x0,x1] of [[0,150,226],[1,394,470]]){
  // Two different framed maintenance shelters; no supports intrude into
  // the traversable 52-unit centre aisle or across the street return.
  wall('canopy-'+i+'-rear',x0,x0+8,h,H,d-11,d-5,c.wall);
  wall('canopy-'+i+'-front',x1-8,x1,h,H,5,11,c.wall);
  walk('canopy-'+i+'-roof',x0,x1,H,H+10,0,d,c.beam);
  for(let x=x0+12,j=0;x<x1-10;x+=19,j++){
   detail('canopy-'+i+'-rib-'+j,x,x+4,H-3,H,0,d,c.trim);
   detail('canopy-'+i+'-task-'+j,x,x+11,H-1,H,29,46,c.cream);
  }
  detail('canopy-'+i+'-rear-pipe',x0+10,x1-4,h+24,h+29,d-4,d-2,c.beam);
 }
 for(let x=154,i=0;x<470;x+=30,i++){
  detail('deck-line-'+i,x,x+14,h+.16,h+.44,17,20,c.cream);
  detail('deck-rivet-'+i,x,x+3,h+3,h+6,d-4,d-2,c.trim);
 }
 // The return has a bright distinct enamel chevron at the physical seam;
 // deck markings remain shallow and explicitly decorative.
 for(let i=0;i<4;i++){
  const x=268+i*23;
  detail('return-seam-'+i,x,x+14,h+.2,h+.48,8,13,c.glass);
  detail('return-post-'+i,x,x+7,h+.2,h+.48,14,17,c.cream);
 }
 for(const [i,x] of [[0,155],[1,450]]){
  detail('service-panel-'+i,x,x+18,h+5,h+16,d-4,d-3,c.dark);
 }
 const p=(x,z=d/2)=>[ox+x,oz+z];
 return {objects:o,landmarks:{west:p(-60),westDeck:p(180),junction:p(310),eastDeck:p(435),east:p(w+65),returnLip:p(310,-12),returnSlope:p(310,-42),return:p(310,-118)}};
}
