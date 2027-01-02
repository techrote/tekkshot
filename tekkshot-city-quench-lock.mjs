/** Quench Lock: pressure-seal service throat between the west ring and
 * the central foundry approach. A low open shutter rewards deliberate
 * crouch/slide; the flush southern bypass is open for all stances. */
export const QUENCH_LOCK_CHUNK=Object.freeze({version:1,id:'quench-lock',origin:Object.freeze([-740,0,-30]),span:Object.freeze([155,140]),clearance:22});
const c={steel:0x46585b,iron:0x263639,bronze:0x9f6e43,edge:0xc2a35c,light:0xe4d3a0,track:0x83a8a0,paint:0x9eaaa4,body:0x5d6c66};
export function buildQuenchLock(s=QUENCH_LOCK_CHUNK){
 if(!s||s.version!==1||s.id!==QUENCH_LOCK_CHUNK.id||s.origin?.length!==3||!s.origin.every(Number.isFinite)||s.span?.[0]!==155||s.span?.[1]!==140||s.clearance!==22)throw Error('Invalid Quench Lock envelope');
 const [ox,oy,oz]=s.origin,objects=[],ids=new Set();
 function box(name,kind,x0,x1,y0,y1,z0,z1,color,extra={}){
  const id=s.id+'-'+name;if(ids.has(id)||!(x1>x0&&y1>y0&&z1>z0))throw Error('Invalid Quench Lock part');
  ids.add(id);objects.push({id,kind,pos:[ox+(x0+x1)/2,oy+(y0+y1)/2,oz+(z0+z1)/2],size:[x1-x0,y1-y0,z1-z0],color,...extra});
 }
 const solid=(id,...args)=>box(id,'wall',...args);
 const detail=(id,...args)=>box(id,'facade-detail',...args,{decorative:true});
 // Two visible supporting rails and the actual low shutter span.
 // All structural faces match their colliders. The six-unit gap between
 // crouched height (16) and soffit (22) leaves no stand/jump bypass.
 solid('north-guide',35,105,0,64,8,16,c.iron);
 solid('south-guide',35,105,0,64,76,84,c.iron);
 solid('shutter',35,105,s.clearance,59,16,76,c.body);
 solid('drive-box',51,89,59,77,23,69,c.steel);
 // Industrial shutter framing, header seam and original warning strips.
 for(const [side,x] of [['west',35],['east',105]]){
  const d=side==='west'?-1:1,lo=Math.min(x,x+d*.5),hi=Math.max(x,x+d*.5);
  detail(side+'-edge',lo,hi,s.clearance,s.clearance+4,17,75,c.edge);
  detail(side+'-panel',lo,hi,33,49,21,71,c.steel);
  for(let z=22,i=0;z<70;z+=8,i++)detail(side+'-rib-'+i,lo,hi,29,54,z,z+3,c.bronze);
  for(const [i,z] of [22,65].entries()){
   detail(side+'-marker-'+i,lo,hi,24,28,z,z+5,c.light);
  }
 }
 for(let x=40,i=0;x<102;x+=12,i++){
  detail('spine-'+i,x,x+4,77,79,24,68,c.bronze);
  detail('north-rib-'+i,x,x+3,5,60,7.5,8,c.steel);
  detail('south-rib-'+i,x,x+3,5,60,84,84.5,c.steel);
 }
 // Flush stripes form an uninterrupted narrow-lane centre guide, and a
 // distinct wider bypass south of the machine. No markers are colliders.
 for(let x=4,i=0;x<153;x+=14,i++){
  for(const z of [29,63])detail('throat-stripe-'+i+'-'+z,x,x+8,.1,.35,z,z+2,c.track);
  detail('bypass-stripe-'+i,x,x+9,.1,.35,116,120,c.edge);
 }
 for(const [i,x] of [10,140].entries())detail('mouth-turn-'+i,x,x+2,.1,.35,46,118,c.paint);
 const p=(x,z)=>[ox+x,oz+z];
 return {objects,landmarks:{west:p(-45,46),east:p(172,46),throat:p(70,46),bypassWest:p(12,118),bypassEast:p(132,118),approach:p(0,46)}};
}
