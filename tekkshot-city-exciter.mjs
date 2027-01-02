/** Exciter Hall: turn the sealed generator block into a three-way transfer
 * hall. Broad ground circuit around the transformer island, east outfall
 * at grade, and a low inspection ramp physically joining Kilowatt's ledge. */
export const EXCITER_CHUNK=Object.freeze({
 version:1,id:'exciter-hall',origin:Object.freeze([405,0,-694]),
 span:Object.freeze([355,375]),roofY:160,inspectionY:24
});
const c={steel:0x50605f,dark:0x263536,ceramic:0xb2a78e,bronze:0x996140,
 ochre:0xbf9a51,ivory:0xe6d7b0,glass:0x427470,green:0x6d9f83};
export function buildExciterHall(s=EXCITER_CHUNK){
 if(!s||s.version!==1||s.id!==EXCITER_CHUNK.id||s.origin?.length!==3||
 !s.origin.every(Number.isFinite)||s.span?.length!==2||s.span[0]!==355||s.span[1]!==375||
 s.roofY!==160||s.inspectionY!==24)throw Error('Invalid Exciter Hall envelope');
 const [ox,oy,oz]=s.origin,[w,d]=s.span,H=s.roofY,I=s.inspectionY,objects=[];
 const box=(id,kind,x0,x1,y0,y1,z0,z1,color,extra={})=>{
  if(!(x1>x0&&y1>y0&&z1>z0))throw Error('Degenerate Exciter part: '+id);
  objects.push({id:s.id+'-'+id,kind,pos:[ox+(x0+x1)/2,oy+(y0+y1)/2,oz+(z0+z1)/2],
   size:[x1-x0,y1-y0,z1-z0],color,...extra});
 };
 const body=(id,...a)=>box(id,'wall',...a);
 const detail=(id,...a)=>box(id,'facade-detail',...a,{decorative:true});
 const slab=(id,...a)=>box(id,'platform',...a,{surface:'grip'});
 const ramp=(id,x0,x1,z0,z1,y0,y1)=>{
  const v=[[ox+x0,oy+y0,oz+z0],[ox+x1,oy+y0,oz+z0],[ox+x1,oy+y1,oz+z1],[ox+x0,oy+y1,oz+z1]];
  objects.push({id:s.id+'-'+id,kind:'ramp',shape:'bank',surface:'grip',color:c.steel,
   pivot:[ox+(x0+x1)/2,oy,oz+(z0+z1)/2],triangles:[[v[0],v[1],v[2]],[v[0],v[2],v[3]]]});
 };
 // Three real mouths: north apron, east street under the Relay deck,
 // and south (only the matched Kilowatt inspection ledge at y24).
 body('north-west',0,70,0,H,0,14,c.steel);
 body('north-east',285,w,0,H,0,14,c.steel);
 body('west-shell',0,14,0,H,14,d,c.steel);
 body('east-north',w-14,w,0,H,14,70,c.steel);
 body('east-south',w-14,w,0,H,235,d,c.steel);
 body('south-west',14,130,0,H,d-14,d,c.steel);
 body('south-east',225,w-14,0,H,d-14,d,c.steel);
 slab('roof',0,w,H,232,0,d,c.dark);
 // Tall stationary transformer core; ample recovery aisles remain on
 // either side. Stepped equipment is visually and physically distinct.
 body('transformer-plinth',125,225,0,22,90,225,c.steel);
 body('transformer-core',139,211,22,104,101,214,c.dark);
 body('service-bank',29,68,0,54,100,215,c.bronze);
 body('east-cabinet',292,331,0,63,260,320,c.steel);
 ramp('inspection-rise',130,225,265,350,-16,I);
 ramp('inspection-lip',130,225,350,d,I,I);
 // Ceramic cooling fins and a glass upper strip on the main machine;
 // painted distinct grade and raised lines are actual visual geometry.
 for(let z=108,i=0;z<211;z+=17,i++){
  detail('coil-west-'+i,136,139,33,94,z,z+8,c.ceramic);
  detail('coil-east-'+i,211,214,33,94,z,z+8,c.ceramic);
  detail('copper-west-'+i,134,136,62,70,z,z+8,c.bronze);
  detail('copper-east-'+i,214,216,62,70,z,z+8,c.bronze);
 }
 detail('core-cap',139,211,104,107,101,214,c.bronze);
 detail('north-window',148,202,57,83,99,101,c.glass);
 detail('south-window',148,202,57,83,214,216,c.glass);
 for(let z=110,i=0;z<208;z+=18,i++)
  detail('service-panel-'+i,68,70,12,46,z,z+12,c.dark);
 for(let x=82,i=0;x<282;x+=32,i++){
  detail('north-apron-'+i,x,x+20,.1,.5,16,20,c.ochre);
  detail('north-header-'+i,x,x+20,H-11,H,0,2,c.ivory);
 }
 for(let z=84,i=0;z<224;z+=25,i++){
  detail('east-apron-'+i,w-25,w-20,.1,.5,z,z+15,c.ochre);
  detail('east-header-'+i,w-2,w,H-11,H,z,z+15,c.ivory);
 }
 for(let z=46,i=0;z<251;z+=26,i++){
  detail('west-lane-'+i,93,97,.15,.4,z,z+14,c.ochre);
  detail('east-lane-'+i,262,266,.15,.4,z,z+14,c.ochre);
 }
 for(let z=276,i=0;z<374;z+=12,i++){
  const y=Math.max(0,z<350?-16+(z-265)*40/85:I);
  detail('inspection-stripe-'+i,134,143,y+.25,y+.55,z,z+1,c.green);
  detail('inspection-stripe-right-'+i,212,221,y+.25,y+.55,z,z+1,c.green);
 }
 detail('inspection-header',130,225,H-10,H,d-2,d,c.green);
 for(let z=35,i=0;z<351;z+=49,i++){
  detail('roof-rib-'+i,16,w-16,H-4,H,z,z+4,c.steel);
  detail('west-lamp-'+i,73,113,H-1,H,z+8,z+14,c.ivory);
  detail('east-lamp-'+i,245,285,H-1,H,z+8,z+14,c.ivory);
 }
 const p=(x,z)=>[ox+x,oz+z];
 return {objects,landmarks:{
  north:p(177,-60),northChoice:p(177,44),eastAisle:p(270,44),eastTurn:p(270,140),
  east:p(w+160,140),westAisle:p(96,44),westTurn:p(96,252),southApron:p(177,252),
  inspection:p(177,367),blocked:p(177,160)
 }};
}
