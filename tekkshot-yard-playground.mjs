/**
 * Switchyard mini-surf playground. Virtual player traversal geometry only.
 * Each bank is a genuine finite, steep upper-face triangle mesh and each
 * launch marker is scenery plus an explicitly authored interaction descriptor.
 * The map does not auto-trigger launches, steer the player or alter physics.
 */
const freezeRows=rows=>Object.freeze(rows.map(row=>Object.freeze(row)));
export const PLAYGROUND_SPEC=Object.freeze({
 version:1,
 // Each bank: [id, toeX, ridgeX, entryZ, exitZ, ridgeHeightAtEntry,
 // ridgeHeightAtExit, color]. All toes meet the existing grade continuously.
 banks:freezeRows([
  ['near-west',-380,-550,880,1380,210,185,0x45a9af],
  ['near-east',380,550,880,1380,210,185,0x45a9af],
  ['west-low',-1400,-1560,510,-100,210,178,0x3da9ad],
  ['west-high',-1800,-2000,-680,-1490,260,220,0xd3a74d],
  ['west-transfer',-1690,-1490,-1420,-2040,240,218,0x7e9bcf],
  ['east-low',1400,1560,510,-100,210,178,0x3da9ad],
  ['east-high',1980,1780,-680,-1490,255,215,0xd3a74d],
  ['east-transfer',2110,2310,-1420,-2040,240,218,0x7e9bcf],
  ['south-west',-900,-1100,1450,2180,250,218,0x987dc2],
  ['south-east',900,1100,1450,2180,250,218,0x987dc2],
  ['south-switch-west',-680,-480,2370,3050,247,218,0x5daec2],
  ['south-switch-east',680,480,2370,3050,247,218,0x5daec2]
 ]),
 // Launches have intentionally different virtual arcs and floor markers.
 // [id suffix, X,Z, direction X,Y,Z (normalized by builder), speed, radius].
 pads:freezeRows([
  ['near-west',-300,650,-.27,.71,.65,620,80],
  ['near-east',300,650,.27,.71,.65,620,80],
  ['west-low',-1480,790,0,.70,-.714,690,88],
  ['east-low',1480,790,0,.70,-.714,690,88],
  ['west-high',-1888,-350,0,.74,-.672,780,92],
  ['east-high',1888,-350,0,.74,-.672,780,92],
  ['south-west',-760,1120,-.30,.71,.64,700,88],
  ['south-east',760,1120,.30,.71,.64,700,88]
 ])
});
const c={ring:0xffd574,arrow:0x89ffdf,post:0x4f6b79,postLight:0xffdb8c,bracket:0x526872};
const finiteRow=(row,n)=>Array.isArray(row)&&row.length===n&&typeof row[0]==='string'&&row.slice(1).every(Number.isFinite);
export function buildSwitchyardPlayground(spec=PLAYGROUND_SPEC){
 if(!spec||spec.version!==1||!Array.isArray(spec.banks)||!Array.isArray(spec.pads)||
    spec.banks.length>32||spec.pads.length>24)throw Error('Invalid Switchyard playground spec');
 const objects=[],launchPads=[],seen=new Set();
 const unique=id=>{if(!id||seen.has(id))throw Error('Duplicate playground id: '+id);seen.add(id);return id;};
 // Authored trim/decorative geometry must hash identically in Node and browser.
 const canonical=n=>Math.round(n*1e8)/1e8;
 const addBox=(id,pos,size,color,yaw=0)=>objects.push({id:unique(id),kind:'facade-detail',decorative:true,pos:pos.map(canonical),size:size.map(canonical),color,yaw:canonical(yaw)});
 const line=(id,a,b,y,width,color)=>{const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
  if(len>0)addBox(id,[(a[0]+b[0])/2,y,(a[1]+b[1])/2],[len,1.5,width],color,Math.atan2(-dz,dx)*180/Math.PI);
 };
 for(const row of spec.banks){
  if(!finiteRow(row,8))throw Error('Invalid playground bank');
  const [suffix,toe,ridge,z0,z1,h0,h1,color]=row,id='pg-bank-'+suffix,w=Math.abs(ridge-toe),d=Math.abs(z1-z0);
  if(!suffix||w<120||w>320||d<380||d>850||Math.min(h0,h1)<w*1.07||
     Math.max(h0,h1)>w*2||Math.max(Math.abs(toe),Math.abs(ridge))>2450||
     Math.max(Math.abs(z0),Math.abs(z1))>3450||!Number.isInteger(color)||color<0||color>0xffffff)throw Error('Invalid bank envelope');
  // Separate visible color panels share exact triangle edges. Long axis grade
  // gently falls in the intended direction; cross slope stays >45 degrees.
  // Triangular panels retain the canonical upper-support collision model.
  const panelHeight=t=>h0+(h1-h0)*t;
  const panelZ=t=>z0+(z1-z0)*t;
  for(let i=0;i<3;i++){
   const a=i/3,b=(i+1)/3,za=panelZ(a),zb=panelZ(b),ha=panelHeight(a),hb=panelHeight(b);
   const ta=[toe,0,za],tb=[toe,0,zb],ra=[ridge,ha,za],rb=[ridge,hb,zb];
   objects.push({id:unique(id+'-panel-'+i),kind:'ramp',shape:'bank',surface:'surf',color:i===1?color:((color>>1)&0x7f7f7f),
    triangles:[[ta,ra,rb],[ta,rb,tb]]});
  }
  // Three render-only upright accents underneath the high edge identify the
  // direction of the bank without creating invisible collision obstacles.
  for(const [i,t] of [[0,.10],[1,.50],[2,.90]]){
   const h=panelHeight(t),z=panelZ(t),x=ridge+(ridge-toe)/w*9;
   addBox(id+'-support-'+i,[x,h/2,z],[12,h,16],c.bracket);
   addBox(id+'-tip-'+i,[x,h-4,z],[15,8,22],color);
  }
 }
 for(const row of spec.pads){
  if(!finiteRow(row,8))throw Error('Invalid playground launch pad');
  const [suffix,x,z,dx,dy,dz,speed,radius]=row,id=unique('pg-launch-'+suffix),len=Math.hypot(dx,dy,dz),h=Math.hypot(dx,dz);
  if(!suffix||Math.abs(x)>2400||Math.abs(z)>3300||len<.5||h<.2||dy<=0||
     speed<450||speed>850||radius<32||radius>96)throw Error('Invalid launch pad envelope');
  const direction=[dx/len,dy/len,dz/len].map(n=>Math.round(n*1e13)/1e13);
  launchPads.push({id,pos:[x,16,z],radius,direction,speed});
  // High-contrast octagonal floor outline and direction arrow are decorative.
  // Two small beacons make the interaction point readable from ground level.
  const point=(u,v)=>[x+u,z+v],r=radius*.84;
  const ring=Array.from({length:8},(_,i)=>point(Math.cos(i*Math.PI/4)*r,Math.sin(i*Math.PI/4)*r));
  for(let i=0;i<8;i++)line(id+'-ring-'+i,ring[i],ring[(i+1)%8],1.1,5,c.ring);
  const fx=dx/h,fz=dz/h,rx=-fz,rz=fx,at=(u,v)=>point(fx*u+rx*v,fz*u+rz*v);
  line(id+'-arrow',at(-r*.62,0),at(r*.65,0),1.3,7,c.arrow);
  line(id+'-arrow-left',at(r*.65,0),at(r*.2,-r*.34),1.3,7,c.arrow);
  line(id+'-arrow-right',at(r*.65,0),at(r*.2,r*.34),1.3,7,c.arrow);
  for(const side of [-1,1]){
   const [px,pz]=at(-r*.1,side*(r+8)),tag=id+(side===-1?'-left':'-right');
   addBox(tag+'-beacon',[px,21,pz],[9,42,9],c.post);
   addBox(tag+'-light',[px,43,pz],[13,6,13],c.postLight);
  }
 }
 return {objects,launchPads};
}
