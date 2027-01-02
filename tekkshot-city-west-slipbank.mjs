/** West Slipbank: a pair of off-ring retaining-wall chute faces.  A pedestrian
 * can stay on the ordinary west ring, visit either marked apron, or voluntarily
 * take the E launch across a real steep chute.  No hidden geometry or forces. */
export const WEST_SLIPBANK_CHUNK=Object.freeze({version:1,id:'west-slipbank',origin:Object.freeze([-1260,0,670]),
 span:Object.freeze([240,380]),banks:Object.freeze([
  Object.freeze(['north',10,125,10,180,146,154,0x799590]),
  Object.freeze(['south',10,125,202,370,154,146,0x7e8f87]),
 ]),pads:Object.freeze([
  Object.freeze(['northward',240,300,-.42,.77,-.48,500,48]),
  Object.freeze(['southward',240,65,-.42,.77,.48,500,48]),
 ])});
const round=n=>Math.round(n*1e8)/1e8;
const unit=n=>Math.round(n*1e13)/1e13;
const color={edge:0xb49b57,frame:0x43514e,arrow:0x9cdfbe,light:0xffdb9b,band:0x536764};
export function buildWestSlipbank(s=WEST_SLIPBANK_CHUNK){
 if(!s||s.version!==1||s.id!==WEST_SLIPBANK_CHUNK.id||s.origin?.length!==3||!s.origin.every(Number.isFinite)||s.span?.[0]!==240||s.span?.[1]!==380||!Array.isArray(s.banks)||s.banks.length!==2||!Array.isArray(s.pads)||s.pads.length!==2)throw Error('Invalid West Slipbank envelope');
 const [ox,oy,oz]=s.origin,objects=[],launchPads=[],seen=new Set();
 const id=name=>{const k=s.id+'-'+name;if(!name||seen.has(k))throw Error('Duplicate slipbank part');seen.add(k);return k;};
 const point=(x,y,z)=>[ox+x,oy+y,oz+z];
 const detail=(name,pos,size,col,yaw=0)=>objects.push({id:id(name),kind:'facade-detail',decorative:true,pos:pos.map(round),size:size.map(round),color:col,yaw:round(yaw)});
 const line=(name,a,b,y,w,col)=>{const dx=b[0]-a[0],dz=b[1]-a[1];detail(name,point((a[0]+b[0])/2,y,(a[1]+b[1])/2),[Math.hypot(dx,dz),.8,w],col,Math.atan2(-dz,dx)*180/Math.PI);};
 for(const row of s.banks){
  if(!Array.isArray(row)||row.length!==8||typeof row[0]!=='string'||!row.slice(1).every(Number.isFinite))throw Error('Invalid slipbank');
  const [name,ridge,toe,z0,z1,h0,h1,c]=row,w=toe-ridge;
  if(ridge<0||toe>150||w<90||w>130||z0<0||z1>380||z1-z0<140||Math.min(h0,h1)<1.1*w||Math.max(h0,h1)>1.5*w||!Number.isInteger(c)||c<0||c>0xffffff)throw Error('Invalid slipbank geometry');
  // Worn segmented plates with exact seams, all collision surface = surf.
  for(let i=0;i<2;i++){
   const a=i/2,b=(i+1)/2,zA=z0+(z1-z0)*a,zB=z0+(z1-z0)*b,hA=h0+(h1-h0)*a,hB=h0+(h1-h0)*b;
   const ta=point(toe,0,zA),tb=point(toe,0,zB),ra=point(ridge,hA,zA),rb=point(ridge,hB,zB);
   objects.push({id:id('bank-'+name+'-'+i),kind:'ramp',shape:'bank',surface:'surf',color:i?c:color.band,triangles:[[ta,ra,rb],[ta,rb,tb]]});
  }
  for(let i=0;i<3;i++){
   const t=(i+.5)/3,z=z0+(z1-z0)*t,h=h0+(h1-h0)*t;
   // Uprights and lip hint follow the underlying retaining facade, not the street.
   detail('rib-'+name+'-'+i,point(ridge-4,h/2,z),[8,h,14],color.frame);
   detail('lamp-'+name+'-'+i,point(ridge-4,h-4,z),[12,7,18],color.light);
  }
  line('toe-guide-'+name,[toe+12,z0+5],[toe+12,z1-5],.7,4,color.edge);
 }
 for(const row of s.pads){
  if(!Array.isArray(row)||row.length!==8||typeof row[0]!=='string'||!row.slice(1).every(Number.isFinite))throw Error('Invalid slipbank launch');
  const [name,x,z,dx,dy,dz,speed,radius]=row,l=Math.hypot(dx,dy,dz),h=Math.hypot(dx,dz),pad=id('launch-'+name);
  if(x<190||x>240||z<50||z>330||l<.5||dy<=0||h<.2||speed<350||speed>700||radius<35||radius>56)throw Error('Invalid slipbank launch envelope');
  launchPads.push({id:pad,pos:point(x,16,z),radius,direction:[dx,dy,dz].map(v=>unit(v/l)),speed});
  const r=radius*.76,fx=dx/h,fz=dz/h,at=(u,v)=>[x+fx*u-fz*v,z+fz*u+fx*v];
  const ring=Array.from({length:8},(_,i)=>[x+Math.cos(i*Math.PI/4)*r,z+Math.sin(i*Math.PI/4)*r]);
  for(let i=0;i<8;i++)line('launch-'+name+'-ring-'+i,ring[i],ring[(i+1)%8],.8,4,color.edge);
  line('launch-'+name+'-arrow',at(-r*.6,0),at(r*.65,0),1,6,color.arrow);
  for(const side of [-1,1]){
   line('launch-'+name+'-arrow-'+side,at(r*.65,0),at(r*.15,r*.34*side),1,6,color.arrow);
   const [px,pz]=at(-r*.2,(r+7)*side);detail('launch-'+name+'-beacon-'+side,point(px,13,pz),[7,26,7],color.frame);
   detail('launch-'+name+'-light-'+side,point(px,27,pz),[11,4,11],color.light);
  }
 }
 return {objects,launchPads,landmarks:{northApron:[ox+240,oz+65],southApron:[ox+240,oz+300],ringNorth:[ox+310,oz+65],ringSouth:[ox+310,oz+300]}};
}
