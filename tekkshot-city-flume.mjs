/** Turbine Flume: a compact off-street cannon-to-surf practice spur.
 * A short split chute spills from its chamber into an open grade apron.
 * Decorative turbine casing and entry markings have no collision authority.
 */
export const FLUME_CHUNK=Object.freeze({version:1,id:'turbine-flume',origin:Object.freeze([180,0,-880]),span:Object.freeze([200,190])});
const c={steel:0x526b6d,plate:0x748985,iron:0x2e4246,copper:0xbd8753,amber:0xe9ba66,teal:0x9ee5ce};
export function buildTurbineFlume(s=FLUME_CHUNK){
 if(!s||s.version!==1||s.id!==FLUME_CHUNK.id||s.origin?.length!==3||!s.origin.every(Number.isFinite)||s.span?.[0]!==200||s.span?.[1]!==190)throw Error('Invalid Turbine Flume envelope');
 const [ox,oy,oz]=s.origin,objects=[],seen=new Set();
 const pt=(x,y,z)=>[ox+x,oy+y,oz+z];
 const id=name=>{const k=s.id+'-'+name;if(seen.has(k))throw Error('Duplicate Turbine Flume part');seen.add(k);return k;};
 const box=(name,kind,x0,x1,y0,y1,z0,z1,color,extra={})=>{
  if(!(x1>x0&&y1>y0&&z1>z0))throw Error('Invalid Turbine Flume part');
  objects.push({id:id(name),kind,pos:pt((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),size:[x1-x0,y1-y0,z1-z0],color,...extra});
 };
 const detail=(name,...a)=>box(name,'facade-detail',...a,{decorative:true});
 // Two real plates: the ridge lowers toward the open discharge at south.
 for(const [i,[a,b,h0,h1]] of [[45,104,86,86],[104,183,86,62]].entries()){
  const A=pt(130,0,a),B=pt(193,h0,a),C=pt(193,h1,b),D=pt(130,0,b);
  objects.push({id:id('face-'+i),kind:'ramp',shape:'bank',surface:'surf',color:i?c.steel:c.plate,triangles:[[A,C,B],[A,D,C]]});
 }
 box('ridge','wall',193,199,0,62,45,183,c.iron);
 for(let z=50,i=0;z<180;z+=16,i++){
  const h=z<104?86:86-24*(z-104)/79;
  detail('rim-clamp-'+i,192,200,h-15,h-4,z,z+4,c.copper);
  detail('rim-light-'+i,192,200,h-4,h-2,z+5,z+10,c.amber);
 }
 // Sump grille and flush discharge arrows provide unambiguous safe exit cues.
 for(let z=48,i=0;z<184;z+=16,i++)detail('toe-mark-'+i,121,124,.2,.5,z,z+8,c.teal);
 for(let x=24,i=0;x<119;x+=14,i++)detail('drain-'+i,x,x+8,.2,.45,181,185,c.iron);
 const pad={id:id('launch'),pos:pt(105,16,25),radius:23,direction:[.75,.85,.70].map(v=>Math.round(v/Math.hypot(.75,.85,.70)*1e13)/1e13),speed:350};
 // Square warning chassis and diagonal pointing chevron, all deck paint.
 for(const [n,x,z] of [['nw',88,8],['ne',122,8],['sw',88,42],['se',122,42]]){
  detail('pad-'+n,x-3,x+3,.2,.6,z-3,z+3,c.amber);
 }
 for(let i=0;i<5;i++)detail('arrow-'+i,97+i*3,102+i*3,.3,.6,17+i*3,22+i*3,c.teal);
 detail('arrow-head-east',109,122,.3,.6,29,33,c.teal);
 detail('arrow-head-south',109,113,.3,.6,29,42,c.teal);
 const p=(x,z)=>[ox+x,oz+z];
 return {objects,launchPads:[pad],landmarks:{approach:p(105,-20),pad:p(105,25),bypassNorth:p(33,0),bypassSouth:p(33,175),exit:p(33,190)}};
}
