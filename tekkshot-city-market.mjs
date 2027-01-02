/**
 * Foundry Exchange: a hand-authored local chunk, expressed in donor units.
 * Coordinates are local to a corner; portal spans are deliberately editable
 * and generate the actual openings, not independent visual door meshes.
 * This is source authoring, not a Workshop UI or streaming system.
 */
export const MARKET_CHUNK=Object.freeze({
 version:1,id:'market-exchange',name:'Foundry Exchange',origin:Object.freeze([270,0,190]),
 span:Object.freeze([490,476]),shellHeight:150,portalHeight:96,
 portals:Object.freeze({
  west:Object.freeze([170,310]),east:Object.freeze([170,310]),
  north:Object.freeze([190,300]),south:Object.freeze([190,300])
 })
});
const palette={shell:0x525c59,columns:0x485456,roof:0x374245,oxidized:0x886449,
 concrete:0x79796d,inlay:0x4a4942,teal:0x486a64,steel:0x60706d,
 charcoal:0x2d3736,ochre:0xb39b54,pale:0xe6d9af,bluegray:0x475d5d};
const finite=Number.isFinite;
export function validateMarketChunk(spec){
 if(!spec||spec.version!==1||spec.id!==MARKET_CHUNK.id||
  !Array.isArray(spec.origin)||spec.origin.length!==3||!spec.origin.every(finite)||
  !Array.isArray(spec.span)||spec.span.length!==2||spec.span[0]!==490||spec.span[1]!==476||
  spec.shellHeight!==150||!finite(spec.portalHeight)||spec.portalHeight<64||spec.portalHeight>125)
  throw Error('Unsupported Exchange envelope; use v1 fixed-size local architecture');
 for(const side of ['west','east','north','south']){
  const s=spec.portals?.[side],len=side==='west'||side==='east'?spec.span[1]:spec.span[0];
  if(!Array.isArray(s)||s.length!==2||!s.every(finite)||s[0]<32||s[1]>len-32||s[1]-s[0]<48)
   throw Error('Exchange '+side+' portal requires a non-empty traversable span');
 }
 return spec;
}
export function buildMarketChunk(raw=MARKET_CHUNK){
 const spec=validateMarketChunk(raw), [ox,oy,oz]=spec.origin, [w,d]=spec.span;
 const objects=[], prefix=spec.id+'-';
 function box(id,kind,x0,x1,y0,y1,z0,z1,color,extra={}){
  if(!(x1>x0&&y1>y0&&z1>z0))throw Error('Degenerate Exchange geometry: '+id);
  objects.push({id:prefix+id,kind,pos:[ox+(x0+x1)/2,oy+(y0+y1)/2,oz+(z0+z1)/2],size:[x1-x0,y1-y0,z1-z0],color,...extra});
 }
 const wall=(id,...a)=>box(id,'wall',...a);
 const platform=(id,x0,x1,y0,y1,z0,z1,col=palette.steel)=>box(id,'platform',x0,x1,y0,y1,z0,z1,col,{surface:'grip'});
 const detail=(id,x0,x1,y0,y1,z0,z1,col)=>box(id,'facade-detail',x0,x1,y0,y1,z0,z1,col,{decorative:true});
 const roof=spec.shellHeight;
 // Four individually authored open entrances, with actual structural frames.
 // All embellishment sits flush against these physical walls.
 for(const side of ['west','east','north','south']){
  const alongZ=side==='west'||side==='east',len=alongZ?d:w;
  const outer=side==='west'||side==='north'?0:(alongZ?w:d);
  const inner=outer===0?10:outer-10,lo=Math.min(outer,inner),hi=Math.max(outer,inner);
  const [a,b]=spec.portals[side],h=spec.portalHeight;
  const solid=(suffix,p0,p1,y0,y1,col)=>alongZ?
   wall(side+'-'+suffix,lo,hi,y0,y1,p0,p1,col):
   wall(side+'-'+suffix,p0,p1,y0,y1,lo,hi,col);
  const trim=(suffix,p0,p1,y0,y1,col)=>{
   const l=outer===0?outer-.8:outer, r=outer===0?outer:outer+.8;
   alongZ?detail(side+'-'+suffix,l,r,y0,y1,p0,p1,col):
    detail(side+'-'+suffix,p0,p1,y0,y1,l,r,col);
  };
  solid('panel-a',0,a,0,roof,palette.shell);
  solid('panel-b',b,len,0,roof,palette.shell);
  solid('lintel',a,b,h,roof,palette.columns);
  trim('header',a,b,h,h+8,palette.ochre);
  for(const [j,from,to] of [[0,2,a-2],[1,b+2,len-2]]){
   trim('skirt-'+j,from,to,1,12,palette.charcoal);
   for(let p=from+12,i=0;p+24<to;p+=43,i++){
    trim('glaze-'+j+'-'+i,p,p+24,77,116,palette.bluegray);
    trim('sill-'+j+'-'+i,p-2,p+26,72,76,palette.steel);
    trim('upright-'+j+'-'+i,p+10,p+12,77,116,palette.charcoal);
   }
  }
  for(const [j,p] of [a,b].entries()){
   const p0=j===0?p-7:p,p1=j===0?p:p+7;
   trim('jamb-'+j,p0,p1,3,h,palette.ochre);
  }
 }
 platform('roof',0,w,roof,roof+8,0,d,palette.roof);
 // Interior crossstreet is intentionally kept empty. Real neighboring stalls
 // make a legible route choice; decorative detail never adds hidden solids.
 const counter=(id,x0,x1,z0,z1,shade)=>{
  wall(id+'-body',x0,x1,0,39,z0,z1,shade);
  wall(id+'-worktop',x0-2,x1+2,39,44,z0-2,z1+2,palette.steel);
  for(let x=x0+8,i=0;x+15<x1-5;x+=26,i++){
   detail(id+'-drawer-'+i,x,x+15,10,29,z1,z1+.7,palette.charcoal);
   detail(id+'-pull-'+i,x+4,x+11,25,27,z1+.7,z1+1.5,palette.pale);
  }
 };
 counter('southwest-repair',30,137,355,409,palette.oxidized);
 counter('southeast-spares',350,446,347,404,palette.teal);
 counter('northeast-inspection',353,446,59,128,palette.oxidized);
 wall('northeast-stock',415,462,0,64,16,43,palette.charcoal);
 for(let k=0;k<5;k++)detail('stock-rib-'+k,420+k*7,422+k*7,5,59,43,44,palette.steel);
 for(const [i,x,z] of [[0,153,128],[1,332,128],[2,153,343],[3,332,343]]){
  wall('column-'+i,x-6,x+6,0,roof,z-6,z+6,palette.columns);
  detail('column-base-'+i,x-6.5,x+6.5,0,12,z-6.5,z+6.5,palette.ochre);
 }
 for(let x=62,i=0;x<w-32;x+=92,i++){
  wall('roof-beam-'+i,x-4,x+4,132,150,10,d-10,palette.columns);
  // Actual equipment lights use simple colored visible fixtures; no claim of
  // emissive lighting or new renderer features.
  detail('lamp-housing-'+i,x-15,x+15,126,132,222,254,palette.charcoal);
  detail('lamp-lens-'+i,x-11,x+11,125,126,224,252,palette.pale);
 }
 // Wear strips are visual geometry flush with the common district floor.
 const paint=(id,x0,x1,z0,z1,col=palette.ochre)=>detail(id,x0,x1,.15,.35,z0,z1,col);
 for(let z=176,i=0;z<304;z+=29,i++)paint('across-stripe-'+i,19,27,z,z+15);
 for(let x=197,i=0;x<295;x+=24,i++)paint('longitudinal-threshold-'+i,x,x+12,d-28,d-20,palette.steel);
 for(let x=58,i=0;x<430;x+=63,i++)paint('exchange-lane-'+i,x,x+28,237,241,palette.concrete);
 // Northwest inspection mezzanine: a shallow real loading ramp, flush lip,
 // guarded platform and recovery by the same ramp or ordinary south passage.
 // Start the ramp below grade so the donor's one-sided swept foot contact
 // catches the surface rather than passing under a floating ramp.
 function ramp(id,x0,x1,z0,z1,y0,y1){
  const v=[[ox+x0,oy+y0,oz+z0],[ox+x1,oy+y0,oz+z0],[ox+x1,oy+y1,oz+z1],[ox+x0,oy+y1,oz+z1]];
  objects.push({id:prefix+id,kind:'ramp',shape:'bank',color:palette.steel,surface:'grip',
   pivot:[ox+(x0+x1)/2,oy,oz+(z0+z1)/2],triangles:[[v[0],v[1],v[2]],[v[0],v[2],v[3]]]});
 }
 const [rx0,rx1]=[28,122];
 platform('inspection-mezzanine',rx0,rx1,0,40,16,91,palette.steel);
 ramp('inspection-lip',rx0,rx1,91,109,40,40);
 ramp('inspection-rise',rx0,rx1,109,214,40,-16);
 wall('mezzanine-west-rail',rx0,rx0+5,40,60,16,109,palette.ochre);
 wall('mezzanine-east-rail',rx1-5,rx1,40,60,16,109,palette.ochre);
 for(let z=26,i=0;z<91;z+=18,i++)detail('mezzanine-grate-'+i,rx0+9,rx1-9,40.2,40.4,z,z+2,palette.charcoal);
 const point=(x,z)=>[ox+x,oz+z],mid=side=>(spec.portals[side][0]+spec.portals[side][1])/2;
 return {objects,landmarks:{
  west:point(-50,mid('west')),east:point(w+75,mid('east')),center:point(245,240),
  south:point(mid('south'),d+80),north:point(mid('north'),-75),
  mezzanineApproach:point(75,240),mezzanineFoot:point(75,225),
  mezzanineTop:point(75,50)
 }};
}
