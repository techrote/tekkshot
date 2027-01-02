/** Cable Spoolway: two low, connected work platforms flanking the genuine
 * freight crossing. Walk, use the launch assists, or keep the old street. */
export const SPOOLWAY_CHUNK=Object.freeze({version:1,id:'cable-spoolway',origin:Object.freeze([-910,0,140]),span:Object.freeze([110,510])});
const c={steel:0x64767a,grip:0x72796e,oxide:0x9d744f,amber:0xdcb66a,shadow:0x304044,teal:0x76b1a6};
export function buildSpoolway(s=SPOOLWAY_CHUNK){
 if(!s||s.id!==SPOOLWAY_CHUNK.id||s.version!==1||s.origin?.length!==3||!s.origin.every(Number.isFinite)||s.span?.length!==2||s.span[0]!==110||s.span[1]!==510)throw Error('Invalid Cable Spoolway envelope');
 const [ox,oy,oz]=s.origin,objects=[],names=new Set();
 const p=(x,y,z)=>[ox+x,oy+y,oz+z],xz=(x,z)=>[ox+x,oz+z];
 function id(n){const v=s.id+'-'+n;if(names.has(v))throw Error('Duplicate spoolway part');names.add(v);return v;}
 function box(n,kind,a,b,y0,y1,z0,z1,color,extra={}){
  if(!(b>a&&y1>y0&&z1>z0))throw Error('Degenerate spoolway part');
  objects.push({id:id(n),kind,pos:p((a+b)/2,(y0+y1)/2,(z0+z1)/2),size:[b-a,y1-y0,z1-z0],color,...extra});
 }
 const detail=(n,...a)=>box(n,'facade-detail',...a,{decorative:true});
 function plate(n,x0,x1,z0,z1,h,surface,color){
  const A=p(x0,h[0],z0),B=p(x1,h[1],z0),C=p(x1,h[2],z1),D=p(x0,h[3],z1);
  objects.push({id:id(n),kind:'ramp',shape:'bank',surface,color,triangles:[[A,C,B],[A,D,C]]});
 }
 // Full-width grade ramps on both ends, and pitch across the west cheek.
 // The freight cross-street remains unobstructed from z300 through z500.
 for(const [name,start] of [['north',0],['south',360]]){
  const H=36,end=start+150,deck0=start+58,deck1=end-58;
  plate(name+'-north-ramp',35,110,start,deck0,[0,0,H,H],'grip',c.grip);
  box(name+'-deck','platform',35,110,0,H,deck0,deck1,c.steel,{surface:'grip'});
  plate(name+'-south-ramp',35,110,deck1,end,[H,H,0,0],'grip',c.grip);
  plate(name+'-surf-cheek',0,35,deck0,deck1,[0,H,H,0],'surf',c.steel);
  // Flush caution stripes; silhouette reads as ribbed steel cable tables.
  for(let z=deck0+6,i=0;z<deck1-2;z+=12,i++){
   detail(name+'-drum-rib-'+i,38,107,H+.08,H+.35,z,z+3,c.shadow);
   detail(name+'-rim-mark-'+i,35,39,H+.1,H+.45,z+4,z+9,c.amber);
   detail(name+'-rim-mark-e-'+i,106,110,H+.1,H+.45,z+4,z+9,c.amber);
  }
  // Clearly legible guide stripes outside the solid decks.
  for(let z=start+5,i=0;z<end;z+=18,i++)detail(name+'-grade-tracer-'+i,2,7,.12,.39,z,z+9,c.teal);
 }
 for(let i=0;i<4;i++){const z=520+i*7;detail('launch-cue-'+i,65-i*3,80+i*3,.12,.45,z,z+3,c.amber);}
 const launchPads=[{id:id('west-cheek-launch'),pos:p(-18,16,435),radius:14,direction:[.6,.8,0],speed:160},{id:id('south-approach-launch'),pos:p(72,16,530),radius:19,direction:[0,.864,-.5034918072819],speed:350}];
 return {objects,launchPads,landmarks:{southMouth:xz(72,542),southPad:xz(72,530),southDeck:xz(72,435),crossing:xz(72,245),northDeck:xz(72,75),northMouth:xz(72,-24),westStreetSouth:xz(-40,542),westStreetNorth:xz(-40,-24)}};
}
