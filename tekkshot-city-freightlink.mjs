/** Freightlink: a real covered ramp through the old sealed freight block,
 * joining the west service street to the existing raised cargo deck. */
export const FREIGHT_LINK_CHUNK=Object.freeze({
 version:1,id:'freight-link',origin:Object.freeze([-755,0,330]),
 span:Object.freeze([293,120]),shedLength:270,deckY:60,roofY:128
});
const c={steel:0x626c6b,dark:0x283534,oxide:0x88634c,cream:0xe0d3a7,
 trim:0x929b8f,amber:0xb59a57,blue:0x455d60};
export function buildFreightLink(s=FREIGHT_LINK_CHUNK){
 if(!s||s.version!==1||s.id!==FREIGHT_LINK_CHUNK.id||!Array.isArray(s.origin)||
  s.origin.length!==3||!s.origin.every(Number.isFinite)||!Array.isArray(s.span)||
  s.span.length!==2||s.span[0]!==293||s.span[1]!==120||
  s.shedLength!==270||s.deckY!==60||s.roofY!==128)throw Error('Unsupported freight link / cargo seam');
 const [ox,oy,oz]=s.origin,[w,d]=s.span,H=s.deckY,R=s.roofY,S=s.shedLength,objects=[];
 const box=(id,kind,x0,x1,y0,y1,z0,z1,color,extra={})=>objects.push({
  id:s.id+'-'+id,kind,pos:[ox+(x0+x1)/2,oy+(y0+y1)/2,oz+(z0+z1)/2],
  size:[x1-x0,y1-y0,z1-z0],color,...extra
 });
 const wall=(id,...a)=>box(id,'wall',...a);
 const detail=(id,...a)=>box(id,'facade-detail',...a,{decorative:true});
 const platform=(id,x0,x1,y0,y1,z0,z1,col)=>box(id,'platform',x0,x1,y0,y1,z0,z1,col,{surface:'grip'});
 const ramp=(id,x0,x1,y0,y1)=>{
  const v=[[ox+x0,oy+y0,oz],[ox+x1,oy+y1,oz],[ox+x1,oy+y1,oz+d],[ox+x0,oy+y0,oz+d]];
  objects.push({id:s.id+'-'+id,kind:'ramp',shape:'bank',surface:'grip',color:c.steel,
   pivot:[ox+(x0+x1)/2,oy,oz+d/2],triangles:[[v[0],v[1],v[2]],[v[0],v[2],v[3]]]});
 };
 // Ramp is the actual collision surface. A flush flat lip meets the
 // existing cargo deck face x=-462 at y=60. The cut bay is left open.
 ramp('covered-ramp',0,S,-16,H);
 ramp('flush-lip',S,w,H,H);
 platform('roof',0,S,R,R+8,0,d,c.steel);
 for(const [side,z0,z1] of [['north',0,5],['south',d-5,d]]){
  wall(side+'-lip-rail',S,w,H,H+18,z0,z1,c.oxide);
  detail(side+'-lintel',0,S,R-6,R,z0,z1,c.oxide);
  for(let x=10,i=0;x<S-8;x+=32,i++){
   const base=-16+(H+16)*x/S;
   detail(side+'-side-rib-'+i,x,x+3,Math.max(0,base),R-7,z0,z1,c.trim);
   detail(side+'-wall-lamp-'+i,x+8,x+18,R-17,R-13,z0,z1,c.cream);
  }
 }
 // Readable overhead portal frame, all details visual-only against real
 // structure. No fake portal or override on either face.
 for(const side of ['west','east']){
  const x=side==='west'?0:S-2;
  detail(side+'-header',x,x+2,R-10,R,0,d,c.amber);
  for(let z=12,i=0;z<d-10;z+=16,i++)detail(side+'-header-mark-'+i,x,x+2,R-9,R-5,z,z+6,c.dark);
 }
 for(let z=16,i=0;z<d-15;z+=18,i++){
  detail('threshold-'+i,S+3,S+7,H+.15,H+.4,z,z+8,c.amber);
  detail('entry-stripe-'+i,-38,-32,.1,.3,z,z+8,c.amber);
 }
 for(let x=26,i=0;x<S-15;x+=34,i++){
  detail('ceiling-light-'+i,x,x+16,R-.25,R,20,d-20,c.cream);
  detail('ceiling-conduit-'+i,x,x+5,R-3,R-.2,12,d-12,c.blue);
 }
 const p=(x,z=d/2)=>[ox+x,oz+z];
 return {objects,landmarks:{west:p(-90),entry:p(18),mid:p(135),lip:p(S+10),cargo:p(w+127),northExit:[ox+w+127,oz-170],southExit:[ox+w+127,oz+d+180]}};
}
