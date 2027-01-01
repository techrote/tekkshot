/** Alternating low relay test benches beside the city service axis.
 * Real low solids block a direct running line, but leave two alternating
 * walkable grade lanes. Leap over the bench or weave on foot; no assists. */
export const SWITCHGEAR_CHUNK=Object.freeze({
 version:1,id:'switchgear-weave',origin:Object.freeze([-154,0,-860]),
 span:Object.freeze([114,400]),rows:Object.freeze([
  Object.freeze(['west',50,30]),Object.freeze(['east',150,34]),
  Object.freeze(['west',250,30]),Object.freeze(['east',350,34])
 ])
});
const c={frame:0x39484b,panel:0x707d78,bronze:0x946c46,
 enamel:0xa8b7a2,warning:0xc5a155,shadow:0x253437,lamp:0xe4dcab};
export function buildSwitchgearWeave(s=SWITCHGEAR_CHUNK){
 if(!s||s.version!==1||s.id!==SWITCHGEAR_CHUNK.id||s.origin?.length!==3||
 !s.origin.every(Number.isFinite)||s.span?.[0]!==114||s.span?.[1]!==400||
 !Array.isArray(s.rows)||s.rows.length!==4)throw Error('Invalid switchgear envelope');
 const [ox,oy,oz]=s.origin,o=[],seen=new Set();
 const at=(x,y,z)=>[ox+x,oy+y,oz+z];
 function box(name,kind,x0,x1,y0,y1,z0,z1,color,extra={}){
  const id=s.id+'-'+name;if(seen.has(id)||!(x1>x0&&y1>y0&&z1>z0))throw Error('Invalid switchgear part');
  seen.add(id);o.push({id,kind,pos:at((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),size:[x1-x0,y1-y0,z1-z0],color,...extra});
 }
 const detail=(name,...a)=>box(name,'facade-detail',...a,{decorative:true});
 const p=(x,z)=>[ox+x,oz+z],weave=[p(57,0)];
 for(const [i,row] of s.rows.entries()){
  if(!Array.isArray(row)||row.length!==3||!['west','east'].includes(row[0])||
    !Number.isFinite(row[1])||row[1]!==50+i*100||
    !Number.isFinite(row[2])||row[2]<26||row[2]>36||
    (i&&row[0]===s.rows[i-1][0]))throw Error('Invalid alternating switchgear row');
  const [side,z,h]=row,left=side==='west',lo=left?0:51,hi=left?63:114;
  const lane=left?89:25,tag='bench-'+i;
  // Finite steel cabinets with a physical, climbable upper deck.
  box(tag,'platform',lo,hi,0,h,z-13,z+13,c.frame,{surface:'grip'});
  detail(tag+'-deck',lo+2,hi-2,h,h+.3,z-10,z+10,c.panel);
  for(const end of [-1,1]){
   const f=z+13*end,zz=Math.min(f,f+end*.35),ZZ=Math.max(f,f+end*.35);
   for(let x=lo+5,k=0;x+5<hi-3;x+=11,k++){
    detail(tag+'-rib-'+end+'-'+k,x,x+3,5,h-4,zz,ZZ,c.bronze);
   }
   detail(tag+'-warning-'+end,lo+3,hi-3,h-5,h-2,zz,ZZ,c.warning);
   detail(tag+'-plinth-'+end,lo+1,hi-1,1,4,zz,ZZ,c.shadow);
  }
  for(let x=lo+8,k=0;x+10<hi-3;x+=17,k++){
   detail(tag+'-instrument-'+k,x,x+9,h+.3,h+.55,z-4,z+4,c.shadow);
   detail(tag+'-indicator-'+k,x+2,x+7,h+.55,h+.8,z-1,z+1,c.lamp);
  }
  // An enamel paired track points at the open side, not through a solid.
  for(const dx of [-10,10]){
   detail('lane-'+i+'-'+dx,lane+dx-1,lane+dx+1,.1,.35,z-24,z+24,c.enamel);
  }
  weave.push(p(lane,z-29),p(lane,z+29));
 }
 weave.push(p(57,400));
 return {objects:o,landmarks:{north:p(57,-24),south:p(57,424),weave,
  direct:p(57,210),bypassNorth:p(154,-24),bypassSouth:p(154,424)}};
}
