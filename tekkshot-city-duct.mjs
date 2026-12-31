/** North Ductway: two editable sections of raised pipe maintenance passage
 * and a continuous street-level cross route. Local authored coordinates. */
const record=(side,x)=>Object.freeze({version:1,id:'duct-'+side,side,origin:Object.freeze([x,0,-1040]),span:Object.freeze([740,100]),deckY:54});
export const DUCT_CHUNKS=Object.freeze([record('west',-740),record('east',0)]);
const c={black:0x303d3c,steel:0x62706a,grate:0x455350,brown:0x8d5e39,ochre:0xb6a36a,ivory:0xded0a7,green:0x536e64,stone:0x777970};
export function buildDuctChunk(s){
 if(!s||s.version!==1||!['west','east'].includes(s.side)||s.id!=='duct-'+s.side||s.origin?.length!==3||!s.origin.every(Number.isFinite)||s.span?.[0]!==740||s.span?.[1]!==100||s.deckY!==54)throw Error('Invalid ductway envelope');
 const [ox,oy,oz]=s.origin,[w,d]=s.span,h=s.deckY,west=s.side==='west',objects=[];
 function box(id,kind,x0,x1,y0,y1,z0,z1,color,extra={}){
  if(!(x1>x0&&y1>y0&&z1>z0))throw Error('Degenerate ductway geometry');
  objects.push({id:s.id+'-'+id,kind,pos:[ox+(x0+x1)/2,oy+(y0+y1)/2,oz+(z0+z1)/2],size:[x1-x0,y1-y0,z1-z0],color,...extra});
 }
 const detail=(...a)=>box(a[0],'facade-detail',...a.slice(1),{decorative:true});
 const wall=(...a)=>box(a[0],'wall',...a.slice(1));
 const slab=(id,x0,x1,y0,y1,z0,z1,col)=>box(id,'platform',x0,x1,y0,y1,z0,z1,col,{surface:'grip'});
 function ramp(id,x0,x1,y0,y1){
  const v=[[ox+x0,oy+y0,oz],[ox+x1,oy+y1,oz],[ox+x1,oy+y1,oz+d],[ox+x0,oy+y0,oz+d]];
  objects.push({id:s.id+'-'+id,kind:'ramp',shape:'bank',surface:'grip',color:c.steel,pivot:[ox+(x0+x1)/2,oy,oz+d/2],triangles:[[v[0],v[1],v[2]],[v[0],v[2],v[3]]]});
 }
 const a=west?18:0,b=west?w:w-18;
 slab('deck',a,b,h-10,h,0,d,c.grate);
 if(west){ramp('lip',0,18,h,h);ramp('approach',-255,0,-16,h);}
 else{ramp('lip',w-18,w,h,h);ramp('approach',w,w+255,h,-16);}
 for(const [side,z0,z1] of [['north',0,5],['south',d-5,d]]){
  wall(side+'-rail',a,b,h,h+9,z0,z1,c.black);
  detail(side+'-rail-cap',a,b,h+9,h+10,z0,z1,c.ochre);
  for(let x=a+16,i=0;x+8<b;x+=72,i++)detail(side+'-rail-joint-'+i,x,x+4,h+10,h+13,z0,z1,c.steel);
  // Two slender pairs leave the center and the seam open at ground level.
  for(const [i,x] of [120,510].entries()){
   wall(side+'-pier-'+i,x-8,x+8,0,h-10,z0,z1,c.stone);
   detail(side+'-pier-trim-'+i,x-9,x+9,2,h-10,z0,z1,c.brown);
  }
 }
 for(let x=a+12,i=0;x+6<b;x+=30,i++)detail('grating-'+i,x,x+3,h+.15,h+.35,12,d-12,c.black);
 for(const [i,x] of [130,365,615].entries()){
  detail('crossplate-'+i,x-4,x+4,h+.36,h+.55,10,d-10,c.ivory);
  detail('tasklamp-'+i,x-12,x+12,h-10.4,h-10,37,63,c.ivory);
 }
 // Pipe ducts are visible structure firmly beneath the deck, not a fake path.
 // They are noncollision detailing above head clearance and off the street.
 for(const [i,z] of [8,25,78,92].entries())detail('conduit-'+i,a,b,h-9,h-3,z,z+4,i%2?c.green:c.brown);
 // Small real machinery tucked alongside the deck: keep both underpass and
 // the original northern ring street unobstructed.
 const z0=5,z1=18,x0=west?290:390,x1=x0+65;
 wall('valve-bank',x0,x1,0,32,z0,z1,west?c.green:c.brown);
 for(let x=x0+5,i=0;x+5<x1;x+=12,i++)detail('valve-rib-'+i,x,x+4,4,30,z1,z1+.7,c.steel);
 return {objects,landmarks:{seam:[ox+(west?w:0),oy+h,oz+d/2],outer:[ox+(west?-255:w+255),oy,oz+d/2],center:[ox+w/2,oy+h,oz+d/2]}};
}
export function buildDuctway(raw=DUCT_CHUNKS){
 if(!Array.isArray(raw)||raw.length!==2)throw Error('Ductway needs two chunks');
 const [w,e]=raw;const west=buildDuctChunk(w),east=buildDuctChunk(e);
 if(w.side!=='west'||e.side!=='east'||w.origin[0]+740!==e.origin[0]||w.origin[1]!==e.origin[1]||w.origin[2]!==e.origin[2])throw Error('Ductway seam not flush');
 return {objects:[...west.objects,...east.objects],landmarks:{westApproach:west.landmarks.outer,westDeck:west.landmarks.center,seam:west.landmarks.seam,eastDeck:east.landmarks.center,eastApproach:east.landmarks.outer}};
}
