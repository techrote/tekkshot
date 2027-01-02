/** Compressor Relay. A low, physically connected roof walk over an ordinary
 * service court, built as two editable local chunks. All positions use donor
 * units, no teleport, invisible route assists, or runtime streaming. */
const finite=Number.isFinite;
const record=(id,side,origin)=>Object.freeze({version:1,id,side,origin:Object.freeze(origin),span:Object.freeze([110,130]),deckY:70});
export const RELAY_CHUNKS=Object.freeze([
 record('relay-north','north',[800,0,-700]),
 record('relay-south','south',[800,0,-570])
]);
const colors={dark:0x323b3f,steel:0x637072,grate:0x475254,bronze:0x8f6e48,
 concrete:0x686c67,ochre:0xb49c52,ivory:0xd6c7a2,glass:0x4c6869};
export function validateRelayChunk(s){
 if(!s||s.version!==1||!['north','south'].includes(s.side)||s.id!=='relay-'+s.side||
    !Array.isArray(s.origin)||s.origin.length!==3||!s.origin.every(finite)||
    !Array.isArray(s.span)||s.span.length!==2||s.span[0]!==110||s.span[1]!==130||
    s.deckY!==70)throw Error('Unsupported Relay chunk v1 envelope');
 return s;
}
export function buildRelayChunk(raw){
 const s=validateRelayChunk(raw),[ox,oy,oz]=s.origin,[w,d]=s.span,h=s.deckY;
 const north=s.side==='north',objects=[],prefix=s.id+'-';
 function box(id,kind,x0,x1,y0,y1,z0,z1,color,extra={}){
  if(!(x1>x0&&y1>y0&&z1>z0))throw Error('Degenerate Relay geometry: '+id);
  objects.push({id:prefix+id,kind,pos:[ox+(x0+x1)/2,oy+(y0+y1)/2,oz+(z0+z1)/2],size:[x1-x0,y1-y0,z1-z0],color,...extra});
 }
 const wall=(id,...a)=>box(id,'wall',...a);
 const slab=(id,x0,x1,y0,y1,z0,z1,c=colors.grate)=>box(id,'platform',x0,x1,y0,y1,z0,z1,c,{surface:'grip'});
 const trim=(id,x0,x1,y0,y1,z0,z1,c)=>box(id,'facade-detail',x0,x1,y0,y1,z0,z1,c,{decorative:true});
 function ramp(id,z0,z1,y0,y1){
  const v=[[ox,oy+y0,oz+z0],[ox+w,oy+y0,oz+z0],[ox+w,oy+y1,oz+z1],[ox,oy+y1,oz+z1]];
  objects.push({id:prefix+id,kind:'ramp',shape:'bank',surface:'grip',color:colors.steel,
   pivot:[ox+w/2,oy,oz+(z0+z1)/2],triangles:[[v[0],v[1],v[2]],[v[0],v[2],v[3]]]});
 }
 // Small identical-height end faces join directly. Opposite outside ends
 // each descend to the original district floor, with a real flat lip.
 const a=north?18:0,b=north?d:d-18;
 slab('roof-deck',0,w,h-10,h,a,b);
 if(north){ramp('approach',-120,0,-16,h);ramp('outer-lip',0,18,h,h);}
 else{ramp('outer-lip',d-18,d,h,h);ramp('approach',d,d+140,h,-16);}
 for(const [side,l,r] of [['west',0,6],['east',w-6,w]]){
  wall(side+'-rail',l,r,h,h+10,a,b,colors.dark);
  trim(side+'-rail-cap',l,r,h+10,h+11,a,b,colors.ochre);
  for(let z=a+8,i=0;z+4<b;z+=24,i++)trim(side+'-marker-'+i,l,r,h+11,h+15,z,z+3,colors.steel);
  // Actual low deck supports, not a solid filled building. The center of
  // each half, and the seam itself, stay open beneath the elevated slab.
  const z=north?36:94;
  wall(side+'-pier',l-2,r+2,0,h-10,z-7,z+7,colors.concrete);
  trim(side+'-brace',l-1,r+1,5,h-10,z-9,z-7,colors.bronze);
 }
 for(let z=a+8,i=0;z+4<b;z+=22,i++)trim('walk-grate-'+i,13,w-13,h+.1,h+.35,z,z+2,colors.dark);
 for(const [i,z] of [a+12,b-12].entries()){
  trim('threshold-'+i,12,w-12,h+.35,h+.7,z-2,z+2,colors.ivory);
  trim('under-lamp-'+i,32,78,h-11,h-10,z-4,z+4,colors.ivory);
 }
 // Different silhouettes for the two halves; placed along edges or under
 // the slab, with the centre transit corridor kept physically open.
 if(north){
  wall('compressor-housing',10,27,0,33,48,83,colors.dark);
  for(let z=51,i=0;z<80;z+=6,i++)trim('compressor-fin-'+i,27,28,6,28,z,z+2,colors.steel);
  trim('compressor-nameplate',10,27,28,30,48,48.5,colors.bronze);
 }else{
  wall('filter-housing',w-27,w-10,0,38,47,80,colors.bronze);
  for(let z=50,i=0;z<78;z+=6,i++)trim('filter-rib-'+i,w-28,w-27,4,35,z,z+1.5,colors.dark);
  trim('filter-glaze',w-27,w-10,25,32,80,81,colors.glass);
 }
 return {objects,landmarks:{seam:north?[ox+w/2,oy+h,oz+d]:[ox+w/2,oy+h,oz],
   outer:north?[ox+w/2,oy,oz-120]:[ox+w/2,oy,oz+d+140],
   center:[ox+w/2,oy+h,oz+d/2]}};
}
export function buildRelayWalk(raw=RELAY_CHUNKS){
 if(!Array.isArray(raw)||raw.length!==2)throw Error('Relay requires two chunks');
 const [n,s]=raw.map(validateRelayChunk);
 if(n.side!=='north'||s.side!=='south'||n.origin[0]!==s.origin[0]||
    n.origin[1]!==s.origin[1]||n.origin[2]+n.span[1]!==s.origin[2])
  throw Error('Relay seam is not flush');
 const north=buildRelayChunk(n),south=buildRelayChunk(s);
 return {objects:[...north.objects,...south.objects],landmarks:{
  northApproach:north.landmarks.outer,northDeck:north.landmarks.center,
  seam:north.landmarks.seam,southDeck:south.landmarks.center,southApproach:south.landmarks.outer
 }};
}
