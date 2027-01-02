/** Weighlock Court: compact raised weighbridge, paired lateral surf cheeks,
 * a voluntary north cannon access, and an ordinary south grade approach. */
export const WEIGHLOCK_CHUNK=Object.freeze({version:1,id:'weighlock-court',origin:Object.freeze([-1235,0,-930]),span:Object.freeze([205,215])});
const c={steel:0x617678,iron:0x35464a,grip:0x807966,copper:0xb88350,amber:0xd8b671,teal:0x93d9c9};
export function buildWeighlockCourt(s=WEIGHLOCK_CHUNK){
 if(!s||s.version!==1||s.id!==WEIGHLOCK_CHUNK.id||s.origin?.length!==3||!s.origin.every(Number.isFinite)||s.span?.[0]!==205||s.span?.[1]!==215)throw Error('Invalid Weighlock Court envelope');
 const [ox,oy,oz]=s.origin,objects=[],seen=new Set();
 const pt=(x,y,z)=>[ox+x,oy+y,oz+z],xz=(x,z)=>[ox+x,oz+z];
 const id=name=>{const out=s.id+'-'+name;if(seen.has(out))throw Error('Duplicate Weighlock part');seen.add(out);return out;};
 function box(name,kind,x0,x1,y0,y1,z0,z1,color,extra={}){
  if(!(x1>x0&&y1>y0&&z1>z0))throw Error('Invalid Weighlock part');
  objects.push({id:id(name),kind,pos:pt((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),size:[x1-x0,y1-y0,z1-z0],color,...extra});
 }
 const detail=(n,...a)=>box(n,'facade-detail',...a,{decorative:true});
 function plate(name,x0,x1,z0,z1,height,surface,color){
  const A=pt(x0,height[0],z0),B=pt(x1,height[1],z0),C=pt(x1,height[2],z1),D=pt(x0,height[3],z1);
  objects.push({id:id(name),kind:'ramp',shape:'bank',surface,color,triangles:[[A,C,B],[A,D,C]]});
 }
 box('deck','platform',70,135,0,36,75,135,c.grip,{surface:'grip'});
 plate('west-cheek',36,70,75,135,[0,36,36,0],'surf',c.steel);
 plate('east-cheek',135,169,75,135,[36,0,0,36],'surf',c.steel);
 plate('south-lip',70,135,135,153,[36,36,36,36],'grip',c.grip);
 plate('south-apron',70,135,153,213,[36,36,0,0],'grip',c.grip);
 // Flush bridge scales and warning paint give the route an
 // industrial identity without placing hidden collision or obscuring exits.
 for(let z=80,i=0;z<135;z+=14,i++){
  detail('scale-seam-'+i,72,133,36.1,36.45,z,z+2,c.iron);
  detail('left-rim-'+i,70,73,36.1,36.55,z+3,z+9,c.amber);
  detail('right-rim-'+i,132,135,36.1,36.55,z+3,z+9,c.amber);
 }
 for(let i=0;i<5;i++){
  detail('pad-guide-'+i,99,105,.2,.6,22+i*9,26+i*9,c.teal);
  detail('grade-guide-'+i,183,187,.2,.6,85+i*25,95+i*25,c.teal);
 }
 for(const [x,z] of [[84,5],[120,5],[84,30],[120,30]])detail('pad-frame-'+x+'-'+z,x-3,x+3,.2,.55,z-3,z+3,c.amber);
 for(let i=0;i<4;i++){detail('west-arrow-'+i,8+i*6,13+i*6,.2,.55,104,110,c.amber);detail('east-arrow-'+i,193-i*6,198-i*6,.2,.55,104,110,c.amber);}
 const launchPads=[{id:id('west-cheek-launch'),pos:pt(16,16,107),radius:16,direction:[.6,.8,0],speed:160},{id:id('east-cheek-launch'),pos:pt(189,16,107),radius:16,direction:[-.6,.8,0],speed:160},{id:id('launch'),pos:pt(102,16,14),radius:23,direction:[0,.864,0.5034918072819],speed:350}];
 return {objects,launchPads,landmarks:{approach:xz(102,-12),pad:xz(102,14),deck:xz(102,107),south:xz(102,217),bypassNorth:xz(187,-12),bypassSouth:xz(187,217),westExit:xz(10,107),eastExit:xz(187,107),sidePad:xz(16,107),eastPad:xz(189,107)}};
}
