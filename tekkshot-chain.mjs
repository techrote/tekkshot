// Independent hand-authored practice district. No triggers, teleporters,
// scripted movement, or changes to the existing Switchyard/city maps.
const deck=(id,x,z,width,length,color)=>({id,kind:'platform',pos:[x,-20,z],size:[width,40,length],color,surface:'grip'});
const trim=(id,x,z,width,length,color)=>({id,kind:'facade-detail',decorative:true,pos:[x,.35,z],size:[width,.7,length],color});
const ramp=(id,x0,x1,z0,z1,y0,y1)=>({id,kind:'ramp',shape:'bank',surface:'grip',color:0x849da3,triangles:[[[x0,y0,z0],[x1,y0,z0],[x1,y1,z1]],[[x0,y0,z0],[x1,y1,z1],[x0,y1,z1]]]});
export const chain=Object.freeze({
 name:'Spindle Run // chained movement practice',mode:'lab',spawn:[-180,16.01,520],yaw:40,launch:0,killY:-260,
 objects:[
  {id:'chain-service-floor',kind:'floor',pos:[0,-124,-430],size:[1900,40,2500],color:0x52616a},
  deck('chain-start',0,360,1000,720,0x9c8757),
  deck('chain-middle',0,-410,1000,340,0x657e81),
  deck('chain-finish',0,-1290,1000,500,0xa1946c),
  // Lower route and separate return ramps. Flat crests prevent collision
  // expansion from clipping a sloping approach into the raised deck face.
  ramp('chain-recover-east',500,850,-820,-965,-104,0),
  ramp('chain-recover-east-lip',500,850,-965,-1040,0,0),
  deck('chain-east-bridge',675,-1280,350,520,0x718f95),
  ramp('chain-recover-west',-850,-500,-245,-465,-104,0),
  ramp('chain-recover-west-lip',-850,-500,-465,-500,0,0),
  deck('chain-west-bridge',-675,-540,350,80,0x718f95),
  // Yellow takeoff markers and green arrival strips are visual only.
  ...[-420,-280,-140,0,140,280,420].flatMap((x,i)=>[
   trim('chain-mark-start-'+i,x,40,82,14,0xe8bd5a),
   trim('chain-mark-transfer-'+i,x,-522,82,14,0xe8bd5a),
   trim('chain-mark-finish-'+i,x,-1100,82,14,0x91c8aa)
  ]),
  trim('chain-mark-west',-675,-535,274,14,0x91c8aa),
  trim('chain-mark-east',675,-1110,274,14,0x91c8aa),
  {id:'chain-wall-east',kind:'wall',pos:[940,35,-430],size:[20,320,2500],color:0x424f58},
  {id:'chain-wall-west',kind:'wall',pos:[-940,35,-430],size:[20,320,2500],color:0x424f58},
  {id:'chain-wall-end',kind:'wall',pos:[0,35,-1655],size:[1900,320,20],color:0x424f58},
  {id:'chain-wall-back',kind:'wall',pos:[0,35,815],size:[1900,320,20],color:0x424f58},
 ]
});
const stations=[['Run-up',-500,500,0,720],['Transfer deck',-850,850,-580,-240],['Arrival deck',-500,850,-1540,-1040]];
export function createChainProgress(){
 const seen=new Set();let lower=false,completedAt=null,interrupted=false;
 return {
  observe(s){
   if(completedAt!==null)return {decks:[...seen],lower,completedAt,interrupted};
   // This is display-only bookkeeping: actual grounded positions on these
   // physical deck interiors count, not jumps through markers or techniques.
   interrupted||=Boolean(s.invalid||s.falls||s.teleports);
   if(s.contact==='GROUND'&&!interrupted){
    const [x,y,z]=s.position,foot=y-(s.tekkshotHalfHeight??16);
    if(foot< -90)lower=true;
    if(Math.abs(foot)<.1)for(const [name,l,r,a,b] of stations)if(x>=l&&x<=r&&z>=a&&z<=b)seen.add(name);
    if(completedAt===null&&seen.size===stations.length)completedAt=s.time;
   }
   return {decks:[...seen],lower,completedAt,interrupted};
  },
 };
}
