/** The Pressyard is an L-shaped, grade-level service court carved out of
 * the smeltery. Low press beds and a broad recovery court invite
 * different momentum lines instead of imposing a single jump sequence. */
export const PRESSYARD_CHUNK=Object.freeze({
 version:1,id:'smelter-pressyard',origin:Object.freeze([-752,0,-694]),
 span:Object.freeze([347,319]),roofY:144
});
const c={iron:0x58615c,brick:0x68504a,shadow:0x353939,rust:0x9f6845,
 amber:0xbd934e,ivory:0xe0d4bc,blue:0x4e7476};
export function buildPressyard(s=PRESSYARD_CHUNK){
 if(!s||s.version!==1||s.id!==PRESSYARD_CHUNK.id||s.origin?.length!==3||
 !s.origin.every(Number.isFinite)||s.span?.length!==2||s.span[0]!==347||s.span[1]!==319||s.roofY!==144)
  throw Error('Invalid Pressyard envelope');
 const [ox,oy,oz]=s.origin,[w,d]=s.span,H=s.roofY,objects=[];
 const box=(id,kind,x0,x1,y0,y1,z0,z1,color,extra={})=>objects.push({
  id:s.id+'-'+id,kind,pos:[ox+(x0+x1)/2,oy+(y0+y1)/2,oz+(z0+z1)/2],
  size:[x1-x0,y1-y0,z1-z0],color,...extra});
 const wall=(id,...a)=>box(id,'wall',...a);
 const detail=(id,...a)=>box(id,'facade-detail',...a,{decorative:true});
 wall('north-west-jamb',0,28,0,H,0,14,c.brick);
 wall('north-east-jamb',242,w,0,H,0,14,c.brick);
 wall('west-north-jamb',0,14,0,H,14,180,c.brick);
 wall('west-south-jamb',0,14,0,H,280,d,c.brick);
 wall('east-shell',w-18,w,0,H,14,d,c.brick);
 wall('south-shell',14,w-18,0,H,d-18,d,c.brick);
 wall('press-bed',27,114,0,28,72,151,c.iron);
 wall('tall-press',248,329,0,79,42,222,c.shadow);
 wall('scrap-locker',132,329,0,61,281,301,c.shadow);
 box('roof','platform',0,w,H,190,0,d,c.brick,{surface:'grip'});
 // Real machine cladding, open entrance lintels and floor markings.
 for(let z=48,i=0;z<220;z+=29,i++){
  detail('press-frame-'+i,246,248,4,77,z,z+6,c.rust);
  detail('press-aperture-'+i,244,246,30,65,z+7,z+24,c.blue);
 }
 for(let z=82,i=0;z<150;z+=16,i++)detail('bed-rib-'+i,27,114,28,28.5,z,z+3,c.amber);
 detail('bed-nose',27,114,16,28,71,72,c.amber);
 detail('bed-tail',27,114,16,28,151,152,c.amber);
 for(let x=42,i=0;x<242;x+=32,i++){
  detail('north-header-'+i,x,x+22,H-10,H,0,3,c.amber);
  detail('north-plate-'+i,x,x+16,.1,.4,14,19,c.ivory);
 }
 for(let z=188,i=0;z<275;z+=19,i++)detail('west-header-'+i,0,3,H-10,H,z,z+12,c.amber);
 for(let x=16,i=0;x<330;x+=44,i++){
  detail('rib-'+i,x,x+4,H-5,H,15,d-18,c.iron);
  detail('strip-'+i,x+7,x+32,H-1,H,213,223,c.ivory);
  detail('west-lines-'+i,x,x+19,.1,.4,209,212,c.amber);
 }
 for(let z=25,i=0;z<211;z+=29,i++)detail('north-lines-'+i,195,198,.1,.4,z,z+13,c.amber);
 const p=(x,z)=>[ox+x,oz+z];
 return {objects,landmarks:{
 north:p(170,-90),inside:p(170,160),turn:p(170,230),west:p(-95,230),
 vaultNorth:p(70,-75),vaultApproach:p(70,42),vaultCenter:p(70,110),vaultExit:p(70,213),
 blockedFrom:p(70,42),blockedInto:p(70,110)
 }};
}
