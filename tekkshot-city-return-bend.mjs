/** Return-bend apron: a single broad, continuous banked quarter-turn in
 * the open southeast service corner. No launch pad or route trigger. */
export const RETURN_BEND_CHUNK=Object.freeze({version:1,id:'return-bend',origin:Object.freeze([1030,0,815]),span:Object.freeze([115,180])});
const c={steel:0x6b7778,oxide:0x9c7353,amber:0xdbb56a,teal:0x7ab5ae,dark:0x33464a};
const round=n=>Math.round(n*1e6)/1e6;
export function buildReturnBend(s=RETURN_BEND_CHUNK){
 if(s?.id!==RETURN_BEND_CHUNK.id||s.version!==1||s.origin?.length!==3||!s.origin.every(Number.isFinite)||s.span?.length!==2||s.span?.[0]!==115||s.span?.[1]!==180)throw Error('Invalid Return Bend envelope');
 const [ox,oy,oz]=s.origin,objects=[];
 const p=(r,t,y)=>[round(ox+r*Math.cos(t)),round(oy+y),round(oz+r*Math.sin(t))];
 const N=12,point=(r,i)=>{const t=Math.PI*.5*i/N,bump=Math.sin(Math.PI*i/N);return p(r,t,(r===115?6:34)*bump);};
 // Distinct but contiguous inner/outer heights, smoothly feathered to grade
 // at both mouths. Native triangles are both render and collision source.
 for(let i=0;i<N;i++){
  const A=point(115,i),B=point(180,i),C=point(180,i+1),D=point(115,i+1);
  objects.push({id:s.id+'-bank-'+i,kind:'ramp',shape:'bank',color:i%2?c.steel:c.oxide,surface:'grip',triangles:[[A,C,B],[A,D,C]]});
  const t=Math.PI*.5*(i+.5)/N,bump=Math.sin(Math.PI*(i+.5)/N);
  for(const [label,r,h,color] of [['inner',118,7,c.teal],['outer',177,33,c.amber]]){
   objects.push({id:s.id+'-rim-'+label+'-'+i,kind:'facade-detail',pos:p(r,t,h*bump+.6),size:[3,.5,10],color,decorative:true,yaw:round(-t*180/Math.PI)});
  }
 }
 // Flush visual guide at mouth and exit, no collision blockers or E pads.
 for(let i=0;i<3;i++){
  objects.push({id:s.id+'-mouth-'+i,kind:'facade-detail',pos:[ox+147,oy+.3,oz-17-i*6],size:[33-i*7,.3,2.2],color:c.amber,decorative:true});
  objects.push({id:s.id+'-exit-'+i,kind:'facade-detail',pos:[ox-10-i*6,oy+.3,oz+147],size:[2.2,.3,33-i*7],color:c.teal,decorative:true});
 }
 return {objects,landmarks:{entry:[ox+147,oz-22],exit:[ox-25,oz+147],centerline:Array.from({length:13},(_,i)=>{const q=p(147,i*Math.PI/24,0);return [q[0],q[2]];})}};
}

