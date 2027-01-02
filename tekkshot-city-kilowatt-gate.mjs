/** Kilowatt Gate: open the aligned grade connection from the existing
 * Kilowatt low gallery directly into Copper Interlock. Retain the physical
 * facade outside the opening; no launch pad, ramp, movement change or fake
 * portal. The archive keeps the original sealed facade. */
import {buildCitySignage} from './tekkshot-city-signage.mjs';
export const KILOWATT_GATE_CHUNK=Object.freeze({version:1,id:'kilowatt-gate',host:'generator-house-south',
 x0:405,x1:760,z0:-165,z1:-135,height:224,openX0:474,openX1:556,openY:84});
const prefix='kilowatt-gate-',colors={oxide:0x986646,cream:0xe3cda4,teal:0x648d85,black:0x243638};
const bounds=o=>o?.pos&&o?.size&&[o.pos.map((v,i)=>v-o.size[i]/2),o.pos.map((v,i)=>v+o.size[i]/2)];
const eligible=o=>o.decorative&&(o.id.startsWith('generator-house-south-')||o.id.startsWith('gen-front-')||o.id.startsWith('kilowatt-gallery-wall-panel-'));
function piece(o,id,lo,hi){
 if(lo.some((v,i)=>!(hi[i]>v)))return null;
 return {...o,id,pos:lo.map((v,i)=>(v+hi[i])/2),size:lo.map((v,i)=>hi[i]-v)};
}
export function buildKilowattGate(prior,s=KILOWATT_GATE_CHUNK){
 if(!s||Object.keys(KILOWATT_GATE_CHUNK).some(k=>s[k]!==KILOWATT_GATE_CHUNK[k]))throw Error('Invalid Kilowatt Gate envelope');
 const host=prior.find(o=>o.id===s.host),b=bounds(host),lo=[s.x0,0,s.z0],hi=[s.x1,s.height,s.z1];
 if(!host||host.decorative||host.kind!=='wall'||!b||!b[0].every((v,i)=>v===lo[i])||!b[1].every((v,i)=>v===hi[i]))
  throw Error('Kilowatt Gate requires the exact original solid facade');
 const structures=[
  piece(host,prefix+'west-jamb',lo,[s.openX0,s.height,s.z1]),
  piece(host,prefix+'east-jamb',[s.openX1,0,s.z0],hi),
  piece(host,prefix+'lintel',[s.openX0,s.openY,s.z0],[s.openX1,s.height,s.z1])
 ];
 const objects=[],modified=[];
 for(const o of prior){
  if(o===host){objects.push(...structures);modified.push(o.id);continue;}
  const r=bounds(o);
  if(!eligible(o)||!r||r[1][0]<=s.openX0||r[0][0]>=s.openX1||r[1][1]<=0||r[0][1]>=s.openY||
     r[1][2]<s.z0-5||r[0][2]>s.z1+5){objects.push(o);continue;}
  if(o.yaw||o.shape)throw Error('Unexpected rotated facade decoration at portal');
  // Keep every part of each axis-aligned visual box outside the actual
  // aperture; no residual phantom shutter/plinth inside the open corridor.
  const [a,z]=r,cutLo=Math.max(a[0],s.openX0),cutHi=Math.min(z[0],s.openX1);
  const pieces=[
   piece(o,prefix+'trim-'+o.id+'-left',a,[cutLo,z[1],z[2]]),
   piece(o,prefix+'trim-'+o.id+'-right',[cutHi,a[1],a[2]],z),
   piece(o,prefix+'trim-'+o.id+'-upper',[cutLo,Math.max(a[1],s.openY),a[2]],[cutHi,z[1],z[2]])
  ].filter(Boolean);
  objects.push(...pieces);modified.push(o.id);
 }
 const detail=(id,x0,x1,y0,y1,z0,z1,color)=>objects.push({id:prefix+id,kind:'facade-detail',decorative:true,
  pos:[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],size:[x1-x0,y1-y0,z1-z0],color});
 // Both mounted signs sit on the actual header; the side nearest Copper
 // Interlock points toward KILO, the side nearest Kilowatt points to LOCK.
 objects.push(...buildCitySignage(structures,[
  {id:'kilowatt-gate-lock',support:prefix+'lintel',face:'north',u:-515,y:113,cell:2.6,text:'LOCK',background:colors.black,accent:colors.oxide},
  {id:'kilowatt-gate-kilo',support:prefix+'lintel',face:'south',u:515,y:113,cell:2.6,text:'KILO',background:colors.black,accent:colors.teal}
 ]));
 for(const [side,z] of [['north',s.z0],['south',s.z1]]){
  const z0=side==='north'?z-.7:z,z1=side==='north'?z:z+.7;
  for(const x of [s.openX0-8,s.openX1])for(let y=3,i=0;y<78;y+=11,i++)
   detail(side+'-jamb-'+x+'-'+i,x,x+8,y,y+5,z0,z1,i%2?colors.black:colors.oxide);
  detail(side+'-header',s.openX0,s.openX1,s.openY+1,s.openY+5,z0,z1,colors.cream);
  for(let x=s.openX0+8,i=0;x<s.openX1-7;x+=13,i++){
   const zz=side==='north'?z-8:z+3;
   detail(side+'-threshold-'+i,x,x+5,.1,.3,zz,zz+5,colors.cream);
  }
 }
 for(const x of [s.openX0+7,s.openX1-10])detail('inside-lane-'+x,x,x+3,.1,.3,s.z0+2,s.z1-2,colors.teal);
 detail('soffit-lamp',s.openX0+14,s.openX1-14,s.openY-.6,s.openY,s.z0+8,s.z1-8,colors.cream);
 return {objects,modified,landmarks:{north:[515,-202],south:[515,-80],interlock:[515,77]}};
}
