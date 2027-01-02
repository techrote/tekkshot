/** Condensate Overwalk: a grade-separated four-way junction.
 * Both the supported walkover and the passage beneath it are genuine
 * collision geometry. The neighbouring streets remain ordinary grade.
 */
export const CONDENSATE_CHUNK=Object.freeze({version:1,id:'condensate-overwalk',
 origin:Object.freeze([-558,0,-852]),span:Object.freeze([350,96]),
 deckY:56,soffitY:48,rampRun:100});
const c={deck:0x677873,shell:0x485c5a,iron:0x344747,rust:0x9b6849,
 cream:0xe3d0a3,teal:0x83aba1,warning:0xc9a252,shadow:0x273b3a};
export function buildCondensateOverwalk(s=CONDENSATE_CHUNK){
 if(!s||s.version!==1||s.id!==CONDENSATE_CHUNK.id||s.origin?.length!==3||
 !s.origin.every(Number.isFinite)||s.span?.[0]!==350||s.span?.[1]!==96||
 s.deckY!==56||s.soffitY!==48||s.rampRun!==100)throw Error('Invalid Condensate envelope');
 const [ox,oy,oz]=s.origin,[w,d]=s.span,H=s.deckY,F=s.soffitY,R=s.rampRun,L=24,o=[],seen=new Set();
 const at=(x,y,z)=>[ox+x,oy+y,oz+z],id=n=>{const k=s.id+'-'+n;if(seen.has(k))throw Error('Duplicate part');seen.add(k);return k;};
 function box(n,k,x0,x1,y0,y1,z0,z1,color,extra={}){
  if(!(x1>x0&&y1>y0&&z1>z0))throw Error('Degenerate Condensate part');
  o.push({id:id(n),kind:k,pos:at((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),size:[x1-x0,y1-y0,z1-z0],color,...extra});
 }
 const detail=(n,...a)=>box(n,'facade-detail',...a,{decorative:true});
 const ramp=(n,x0,x1,y0,y1)=>{
  const v=[at(x0,y0,0),at(x1,y1,0),at(x1,y1,d),at(x0,y0,d)];
  o.push({id:id(n),kind:'ramp',shape:'bank',surface:'grip',color:c.deck,
   pivot:at((x0+x1)/2,0,d/2),triangles:[[v[0],v[1],v[2]],[v[0],v[2],v[3]]]});
 };
 // Below-grade start catches ordinary swept-foot contact; exact deck seams.
 ramp('west-ramp',0,R,-12,H);ramp('west-lip',R,R+L,H,H);
 ramp('east-lip',w-R-L,w-R,H,H);ramp('east-ramp',w-R,w,H,-12);
 box('deck','platform',R+L,w-R-L,F,H,0,d,c.deck,{surface:'grip'});
 // Structural piers define a true 82-wide standing-height passage.
 for(const [side,a,b] of [['west',R+L,R+L+10],['east',w-R-L-10,w-R-L]]){
  box(side+'-pier','wall',a,b,0,F,0,d,c.shell);
  for(const [j,z] of [[0,-.5],[1,d]])for(let y=5,i=0;y<F-4;y+=9,i++)
   detail(side+'-rib-'+j+'-'+i,a,b,y,y+2,z,z+.5,c.rust);
 }
 for(const [side,z0,z1] of [['north',0,4],['south',d-4,d]]){
  box(side+'-deck-rail','wall',R+L,w-R-L,H,H+17,z0,z1,c.iron);
  detail(side+'-rail-cap',R+L,w-R-L,H+17,H+19,z0,z1,c.warning);
  // Colored service conduits on beam fascia, no unsupported collision.
  const z=side==='north'?-.45:d;
  detail(side+'-fascia',R+L,w-R-L,F+2,F+5,z,z+.45,c.rust);
  for(let x=R+L+10,i=0;x<w-R-L-4;x+=18,i++)
   detail(side+'-fastener-'+i,x,x+2,F+1,H-1,z-.1,z+.5,c.cream);
 }
 // Under-deck lights and cross-passage lane; upper surface has its own
 // separate markings. All decorative objects remain explicitly visual-only.
 for(let z=10,i=0;z<d-8;z+=22,i++){
  detail('under-lamp-'+i,R+L+22,w-R-L-22,F-.75,F,z,z+8,c.cream);
  for(const x of [R+L+20,w-R-L-20])detail('grade-lane-'+i+'-'+x,x-1,x+1,.16,.38,z,z+11,c.teal);
 }
 for(let x=R+L+12,i=0;x<w-R-L-8;x+=18,i++)
  detail('upper-lane-'+i,x,x+9,H+.15,H+.35,d/2-2,d/2+2,c.cream);
 for(const [side,x0,x1] of [['west',0,R],['east',w-R,w]]){
  for(let x=x0+12,i=0;x<x1-5;x+=12,i++){
   const local=side==='west'?x:w-x,y=-12+(H+12)*local/R;
   if(y>0)for(const z of [8,d-11])detail(side+'-edge-'+i+'-'+z,x,x+1,y-1,y+1,z,z+3,c.warning);
  }
 }
 const p=(x,z)=>[ox+x,oz+z];
 return {objects:o,landmarks:{west:p(-22,d/2),east:p(w+16,d/2),westRamp:p(64,d/2),
  upper:p(w/2,d/2),eastRamp:p(w-64,d/2),north:p(w/2,-48),
  under:p(w/2,d/2),south:p(w/2,d+32),pier:p(R+L+5,d/2)}};
}
