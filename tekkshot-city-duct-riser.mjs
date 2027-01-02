/** Central access to the existing north ductwalk, without an impulse pad.
 * The original south rail remains intact below the raised crossing.
 * The broad ring road and both existing end approaches remain connected. */
export const DUCT_RISER_CHUNK=Object.freeze({version:1,id:'duct-riser',x0:42,x1:142,
 z0:-782,z1:-981,zRail:-940,deckY:54,crestY:78});
export function buildDuctRiser(s=DUCT_RISER_CHUNK){
 if(!s||Object.keys(DUCT_RISER_CHUNK).some(k=>s[k]!==DUCT_RISER_CHUNK[k]))throw Error('Invalid Duct Riser envelope');
 const objects=[],x0=s.x0,x1=s.x1,cx=(x0+x1)/2;
 const colors={steel:0x52696b,rust:0xa46b43,cream:0xe4c99a,teal:0x6a9d96,iron:0x39464a};
 function ramp(name,a,b,ya,yb){
  const v=[[x0,ya,a],[x1,ya,a],[x1,yb,b],[x0,yb,b]];
  objects.push({id:'duct-riser-'+name,kind:'ramp',shape:'bank',surface:'grip',color:colors.steel,
    pivot:[cx,0,(a+b)/2],triangles:[[v[0],v[1],v[2]],[v[0],v[2],v[3]]]});
 }
 function detail(name,x0,x1,y0,y1,z0,z1,color){objects.push({id:'duct-riser-'+name,kind:'facade-detail',decorative:true,pos:[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],size:[x1-x0,y1-y0,z1-z0],color});}
 ramp('ascent',s.z0,-918,-12,s.crestY);
 ramp('crest',-918,-949,s.crestY,s.crestY);
 ramp('deck-landing',-949,s.z1,s.crestY,s.deckY);
 // Edge stripes and transverse crown bars are flush, not hidden bumpers.
 for(let i=0;i<12;i++){
  const z=-794-i*10,y=-12+(s.crestY+12)*(s.z0-z)/(s.z0+918);
  if(y>0)for(const [side,x] of [['west',x0+7],['east',x1-10]])
    detail('stripe-'+side+'-'+i,x,x+3,y+.08,y+.25,z-1,z,colors.cream);
 }
 for(const z of [-923,-934,-945])detail('crown-bar-'+z,x0+4,x1-4,s.crestY+.08,s.crestY+.3,z-1,z,colors.rust);
 // Direction stripes on the existing upper deck guide both branch turns.
 for(const side of [-1,1])for(let i=0;i<4;i++){
  const a=cx+side*(45+i*13),b=a+side*7;
  detail('deck-mark-'+side+'-'+i,Math.min(a,b),Math.max(a,b),54.1,54.3,-995,-990,colors.teal);
 }
 return {objects,landmarks:{entry:[cx,-755],crest:[cx,-934],deck:[cx,-990],west:[cx-140,-990],east:[cx+140,-990]}};
}
