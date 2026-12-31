/** Cinder Transfer: raised sorting gallery with three grade-level approaches.
 * Track structure is actual collision; inspection rails are interrupted by
 * a real intermediate descent to the east service lane. */
export const TRANSFER_CHUNK=Object.freeze({version:1,id:'cinder-transfer',origin:Object.freeze([1010,0,235]),span:Object.freeze([230,540]),deckY:44});
const c={slate:0x4d5957,rust:0x936747,black:0x273031,trim:0x898d80,amber:0xc2a464,light:0xe8d8a1,steel:0x657172};
export function buildTransfer(s=TRANSFER_CHUNK){
 if(!s||s.version!==1||s.id!==TRANSFER_CHUNK.id||s.origin?.length!==3||!s.origin.every(Number.isFinite)||s.span?.[0]!==230||s.span?.[1]!==540||!Number.isFinite(s.deckY)||s.deckY<30||s.deckY>48)throw Error('Invalid transfer gallery envelope');
 const [ox,oy,oz]=s.origin,H=s.deckY,objects=[];
 const box=(id,kind,x0,x1,y0,y1,z0,z1,color,extra={})=>objects.push({id:s.id+'-'+id,kind,pos:[ox+(x0+x1)/2,oy+(y0+y1)/2,oz+(z0+z1)/2],size:[x1-x0,y1-y0,z1-z0],color,...extra});
 const wall=(id,...a)=>box(id,'wall',...a);
 const detail=(id,...a)=>box(id,'facade-detail',...a,{decorative:true});
 const platform=(id,x0,x1,y0,y1,z0,z1,color)=>box(id,'platform',x0,x1,y0,y1,z0,z1,color,{surface:'grip'});
 const ramp=(id,x0,x1,z0,z1,h)=>{const [a,b,d,e]=h,v=[[ox+x0,oy+a,oz+z0],[ox+x1,oy+b,oz+z0],[ox+x1,oy+e,oz+z1],[ox+x0,oy+d,oz+z1]]; objects.push({id:s.id+'-'+id,kind:'ramp',shape:'bank',color:c.steel,surface:'grip',pivot:[ox+(x0+x1)/2,oy,oz+(z0+z1)/2],triangles:[[v[0],v[1],v[2]],[v[0],v[2],v[3]]]});};
 // Main transfer deck, gradual end approaches, central side descent.
 ramp('north-ramp',20,120,0,120,[-16,-16,H,H]);
 ramp('north-lip',20,120,120,138,[H,H,H,H]);
 platform('deck',20,120,0,H,138,402,c.slate);
 ramp('south-lip',20,120,402,420,[H,H,H,H]);
 ramp('south-ramp',20,120,420,540,[H,H,-16,-16]);
 ramp('side-lip',120,138,237,333,[H,H,H,H]);
 ramp('side-ramp',138,196,237,333,[H,-16,H,-16]);
 wall('west-rail',20,26,H,H+19,133,407,c.rust);
 wall('east-rail-north',114,120,H,H+19,133,235,c.rust);
 wall('east-rail-south',114,120,H,H+19,335,407,c.rust);
 // A roofed inspection gantry marks the split without obstructing the ramp;
 // its supports sit entirely against the solid platform side, outside paths.
 wall('gantry-west',20,26,H+19,116,212,222,c.black);
 wall('gantry-east',114,120,H+19,116,212,222,c.black);
 platform('gantry-cap',17,123,116,123,196,232,c.slate);
 detail('gantry-fascia',17,123,109,116,196,198,c.rust);
 detail('gantry-light',39,100,115,116,204,218,c.light);
 // Grade lane markings and deck plates. No hidden collision, trigger or
 // forced motion; the east bypass stays traversable beside the descent toe.
 for(let z=146,i=0;z<400;z+=32,i++){
  detail('deck-plate-'+i,28,112,H+.1,H+.3,z,z+2,c.trim);
  detail('deck-edge-'+i,30,34,H+.15,H+.4,z+6,z+20,c.amber);
 }
 for(let z=14,i=0;z<532;z+=32,i++)detail('lane-dash-'+i,213,216,.15,.35,z,z+16,c.amber);
 for(let i=0;i<5;i++)detail('branch-stripe-'+i,198+i*5,201+i*5,.2,.45,260,306,c.trim);
 // Dense rivets and braces on the exposed lower gallery walls.
 for(let z=142,i=0;z<405;z+=30,i++){
  detail('west-panel-'+i,18,20,4,H-3,z,z+19,c.black);
  detail('east-panel-'+i,120,122,4,H-3,z,z+19,c.black);
 }
 const p=(x,z)=>[ox+x,oz+z];
 return {objects,landmarks:{north:p(70,18),northDeck:p(70,164),split:p(70,285),southDeck:p(70,378),south:p(70,520),branch:p(190,285),east:p(218,285),eastNorth:p(218,18),eastSouth:p(218,520),blockedWest:p(5,185),blockedEast:p(218,185)}};
}
