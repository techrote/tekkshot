/** Bellows Run: a grade-to-grade pair of rolling service aprons. A broad
 * optional physical rhythm line, no launch pads, no drive or score changes. */
export const BELLOWS_CHUNK=Object.freeze({version:1,id:'bellows-run',origin:Object.freeze([180,0,875]),span:Object.freeze([340,60])});
const colors={steel:0x526765,oxide:0x876950,amber:0xd9ac64,teal:0x84b5aa};
const round=n=>Math.round(n*1e6)/1e6;
export function buildBellowsRun(s=BELLOWS_CHUNK){
 if(s?.id!==BELLOWS_CHUNK.id||s.version!==1||s.origin?.length!==3||!s.origin.every(Number.isFinite)||s.span?.[0]!==340||s.span?.[1]!==60)throw Error('Invalid Bellows Run envelope');
 const [ox,oy,oz]=s.origin,objects=[];
 const stations=[0,20,40,60,80,100,120,140,160,180,200,220,240,260,280,300,320,340];
 const heights=[0,2,8,16,20,16,8,2,0,3,12,24,30,24,12,4,1,0];
 const point=(i,z)=>[ox+stations[i],oy+heights[i],oz+z];
 for(let i=0;i<stations.length-1;i++){
  const a=point(i,0),b=point(i+1,0),c=point(i+1,60),d=point(i,60);
  objects.push({id:s.id+'-roll-'+i,kind:'ramp',shape:'bank',surface:'grip',color:i<8?colors.steel:colors.oxide,triangles:[[a,c,b],[a,d,c]]});
  // Subtle high/low station marks are visual only and indicate the approach.
  const x=ox+(stations[i]+stations[i+1])/2,y=oy+(heights[i]+heights[i+1])/2;
  for(const [j,z,col] of [[0,2,colors.teal],[1,58,colors.amber]]){
   objects.push({id:s.id+'-edge-'+i+'-'+j,kind:'facade-detail',pos:[x,round(y+.7),oz+z],size:[3,.4,2],color:col,decorative:true});
  }
 }
 return {objects,landmarks:{entry:[ox-25,oz+30],exit:[ox+365,oz+30],bypass:[ox+365,oz-25]}};
}
