/** Recuperator Switch: two opposing, staggered heat-exchanger spill faces.
 * The central grade lane remains straight; deliberate E launches let the
 * player carve either real steep face and leave through its open toe.
 * Decorative fins are flush at the high edges, never phantom collision. */
export const RECUPERATOR_CHUNK=Object.freeze({version:1,id:'recuperator-switch',
 origin:Object.freeze([1005,0,-350]),span:Object.freeze([240,500]),
 faces:Object.freeze([
  Object.freeze(['east',160,240,48,248,110,104]),
  Object.freeze(['west',80,0,260,460,104,110]),
 ]),pads:Object.freeze([
  Object.freeze(['eastward',120,20,.62,.48,.60,420,38]),
  Object.freeze(['westward',120,480,-.62,.48,-.60,420,38]),
 ])});
// Exact stock decorative yaw values from the v22 release (Node). Native atan2
// can differ by one ULP between engines, which changes full-scene replay hashes.
// These angles do not define any collision surface. Parameter-edited geometry
// still derives its own angles; moving the chunk does not alter the local shape.
const STOCK_YAW=Object.freeze({
 'toe-guide-east':-90,'toe-guide-west':-90,
 'ring-eastward-0':-112.50000000000001,'ring-eastward-1':-157.5,
 'ring-eastward-2':157.50000000000003,'ring-eastward-3':112.50000000000001,
 'ring-eastward-4':67.5,'ring-eastward-5':22.500000000000004,
 'ring-eastward-6':-22.499999999999986,'ring-eastward-7':-67.50000000000001,
 'arrow-eastward':-44.06080905426442,'arrow-eastward--1':104.46235159615168,'arrow-eastward-1':167.41603029531956,
 'ring-westward-0':-112.50000000000003,'ring-westward-1':-157.49999999999994,
 'ring-westward-2':157.49999999999994,'ring-westward-3':112.50000000000003,
 'ring-westward-4':67.49999999999997,'ring-westward-5':22.500000000000068,
 'ring-westward-6':-22.499999999999925,'ring-westward-7':-67.50000000000004,
 'arrow-westward':135.93919094573565,'arrow-westward--1':-75.53764840384838,'arrow-westward-1':-12.583969704680502,
});
const c={face:0x657d76,segment:0x526d67,dark:0x364a47,edge:0xc5a357,
 copper:0x986343,light:0xe8d7ad,guide:0xa3c5b5,iron:0x34433f};
export function buildRecuperatorSwitch(s=RECUPERATOR_CHUNK){
 if(!s||s.version!==1||s.id!==RECUPERATOR_CHUNK.id||s.origin?.length!==3||
   !s.origin.every(Number.isFinite)||s.span?.[0]!==240||s.span?.[1]!==500||
   !s.faces||s.faces.length!==2||!s.pads||s.pads.length!==2)
  throw Error('Invalid Recuperator envelope');
 const [ox,oy,oz]=s.origin,o=[],launchPads=[],seen=new Set();
 const stockAngles=JSON.stringify(s.faces)===JSON.stringify(RECUPERATOR_CHUNK.faces)&&JSON.stringify(s.pads)===JSON.stringify(RECUPERATOR_CHUNK.pads);
 const id=n=>{const k=s.id+'-'+n;if(seen.has(k))throw Error('Duplicate Recuperator part');seen.add(k);return k;};
 const at=(x,y,z)=>[ox+x,oy+y,oz+z];
 const box=(n,k,x0,x1,y0,y1,z0,z1,color,extra={})=>{
  if(!(x1>x0&&y1>y0&&z1>z0))throw Error('Degenerate Recuperator part');
  o.push({id:id(n),kind:k,pos:at((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),size:[x1-x0,y1-y0,z1-z0],color,...extra});
 };
 const detail=(n,...a)=>box(n,'facade-detail',...a,{decorative:true});
 const stroke=(n,a,b,y,w,color)=>{
  const dx=b[0]-a[0],dz=b[1]-a[1];
  o.push({id:id(n),kind:'facade-detail',decorative:true,pos:at((a[0]+b[0])/2,y,(a[1]+b[1])/2),
   size:[Math.hypot(dx,dz),.4,w],yaw:stockAngles&&Object.hasOwn(STOCK_YAW,n)?STOCK_YAW[n]:Math.atan2(-dz,dx)*180/Math.PI,color});
 };
 for(const row of s.faces){
  if(!Array.isArray(row)||row.length!==7||!row.slice(1).every(Number.isFinite))throw Error('Invalid Recuperator face');
  const [name,toe,ridge,z0,z1,h0,h1]=row,w=Math.abs(ridge-toe),dir=Math.sign(ridge-toe);
  if(!['east','west'].includes(name)||w!==80||Math.min(toe,ridge)<0||Math.max(toe,ridge)>240||z0<0||z1>500||z1-z0!==200||Math.min(h0,h1)<100||Math.max(h0,h1)>116)throw Error('Invalid Recuperator face');
  for(let i=0;i<4;i++){
   const a=i/4,b=(i+1)/4,za=z0+(z1-z0)*a,zb=z0+(z1-z0)*b,ha=h0+(h1-h0)*a,hb=h0+(h1-h0)*b;
   const A=at(toe,0,za),B=at(ridge,ha,za),C=at(ridge,hb,zb),D=at(toe,0,zb);
   o.push({id:id('face-'+name+'-'+i),kind:'ramp',shape:'bank',surface:'surf',color:i%2?c.face:c.segment,
    triangles:dir>0?[[A,C,B],[A,D,C]]:[[A,B,C],[A,C,D]]});
  }
  // Narrow high-edge frame and exposed fin ends. The ridge is a physical
  // plate, not a visual wall. The visible fins remain flush beside it.
  const lo=Math.min(ridge,ridge+dir*6),hi=Math.max(ridge,ridge+dir*6);
  box('ridge-'+name,'wall',lo,hi,0,Math.min(h0,h1),z0,z1,c.iron);
  for(let z=z0+10,i=0;z<z1-6;z+=20,i++){
   const h=h0+(h1-h0)*(z-z0)/(z1-z0);
   detail('fin-'+name+'-'+i,lo-.2,hi+.2,h-24,h-3,z,z+3,c.copper);
   detail('task-light-'+name+'-'+i,lo-.2,hi+.2,h-6,h-3,z+4,z+10,c.light);
  }
  stroke('toe-guide-'+name,[toe-dir*9,z0+3],[toe-dir*9,z1-3],.4,3,c.edge);
 }
 for(const row of s.pads){
  if(!Array.isArray(row)||row.length!==8||!row.slice(1).every(Number.isFinite))throw Error('Invalid Recuperator launch');
  const [name,x,z,dx,dy,dz,speed,radius]=row,n=Math.hypot(dx,dy,dz),h=Math.hypot(dx,dz);
  if(x!==120||z<20||z>480||n<.5||dy<=0||h<.2||speed<350||speed>500||radius<30||radius>42)throw Error('Invalid Recuperator launch');
  const k=id('launch-'+name),unit=v=>Math.round(v/n*1e13)/1e13;
  launchPads.push({id:k,pos:at(x,16,z),radius,direction:[dx,dy,dz].map(unit),speed});
  const r=radius*.74,ring=Array.from({length:8},(_,i)=>[x+Math.cos(i*Math.PI/4)*r,z+Math.sin(i*Math.PI/4)*r]);
  for(let i=0;i<8;i++)stroke('ring-'+name+'-'+i,ring[i],ring[(i+1)%8],.8,3,c.edge);
  const fx=dx/h,fz=dz/h,point=(u,v)=>[x+fx*u-fz*v,z+fz*u+fx*v];
  stroke('arrow-'+name,point(-r*.6,0),point(r*.65,0),1,4,c.guide);
  for(const side of [-1,1])stroke('arrow-'+name+'-'+side,point(r*.65,0),point(r*.16,r*.3*side),1,4,c.guide);
 }
 // Interrupted bright center groove contrasts the alternating machinery.
 for(let z=50,i=0;z<455;z+=40,i++)detail('grade-dash-'+i,118,122,.12,.34,z,z+16,c.guide);
 const p=(x,z)=>[ox+x,oz+z];
 return {objects:o,launchPads,landmarks:{north:p(120,0),northPad:p(120,20),middle:p(120,258),
  southPad:p(120,480),south:p(120,500),ringNorth:p(-55,0),ringSouth:p(-55,500)}};
}
