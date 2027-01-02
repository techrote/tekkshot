// Optional local movement exhibition: fixed tick observations only.
// A chain starts with an accepted jump or modern launch pad, earns each style once, and banks
// only after a real landing. No input hooks, physics edits or replay changes.
const STYLE=Object.freeze({'Run-up':120,'Slide':80,'Bullet jump':150,'Coyote':100,'Crouch hop':80,'Rocket':120,'Glide':90,'Wall ride':140,'Launch pad':100,'Forward jet':100,'Vertical jet':120});
export const FLIGHT_STYLE_RULES='flight-style-2';
const spend=(before,after,dt)=>{
 if(!Number.isFinite(before)||!Number.isFinite(after)||before<0||after<0)return 0;
 const delta=before-after;
 // Ignore refills and discontinuities; individual real jet ticks spend at most dt.
 return delta>0&&delta<=dt+1e-8?Math.min(dt,delta):0;
};
export function createMovementCombo(hz,{flight=false}={}){
 if(hz!==66&&hz!==100)throw Error('Unsupported combo tick rate');
 let last=0,falls=0,teleports=0,slideAt=-Infinity,active=null,grounded=true,previousFlight=null,notice='Ready',lastBank=0,best=0,total=0,banked=0,lastReceipt=null;
 const duration=Math.ceil(hz*.15),window=Math.ceil(hz*.4);
 const snapshot=()=>Object.freeze({...(flight?{rules:FLIGHT_STYLE_RULES}:{}),status:active?'active':notice,styles:Object.freeze(active?[...active.styles]:[]),distance:active?active.distance:0,points:active?[...active.styles].reduce((n,s)=>n+STYLE[s],0):0,lastBank,best,total,banked,lastReceipt});
 const cancel=()=>{active=null;slideAt=-Infinity;notice='Chain lost';};
 function observe(s){
  if(s.tick===last)return snapshot();
  const f=flight?s.tekkshotFlight:null,air=s.contact!=='GROUND';
  const before=previousFlight;
  previousFlight=f?{air,forward:f.forwardLeft,vertical:f.verticalLeft}:null;
  if(s.tick!==last+1){cancel();previousFlight=null;last=s.tick;falls=s.falls;teleports=s.teleports;grounded=!air;return snapshot();}
  last=s.tick;
  if(s.invalid||s.falls!==falls||s.teleports!==teleports||s.metrics?.budgetHits){cancel();previousFlight=null;falls=s.falls;teleports=s.teleports;grounded=s.contact==='GROUND';return snapshot();}
  const jump=s.events.find(e=>e.tick===last&&e.type==='jump');
  const pad=f&&air&&s.events.find(e=>e.tick===last&&e.type==='launch-pad');
  if(grounded&&(s.tekkshotAction==='slide-start'||s.tekkshotAction==='slide')&&Math.hypot(s.velocity[0],s.velocity[2])>=120)slideAt=last;
  if((jump||pad)&&!active){
   active={styles:new Set(),start:last,distance:0,origin:[s.position[0],s.position[2]],airTicks:0,glide:0,wall:0,forward:0,vertical:0};
   if(last-slideAt<=window)active.styles.add('Slide');
   slideAt=-Infinity;
  }
  if(active){
   if(pad)active.styles.add('Launch pad');
   if(jump){
    if(jump.bonus>=60)active.styles.add('Run-up');
    if(jump.technique==='bullet-jump')active.styles.add('Bullet jump');
    if(jump.technique==='coyote')active.styles.add('Coyote');
    if(jump.technique==='crouch-hop')active.styles.add('Crouch hop');
   }
   if(s.events.some(e=>e.tick===last&&e.type==='rocket'&&e.thrust>0))active.styles.add('Rocket');
   if(s.contact!=='GROUND'){
    active.airTicks++;
    // Both jets can run together while another action owns the HUD label.
    // Actual fuel expenditure on consecutive airborne ticks is the witness.
    // A pad's activation tick and grounded spending are deliberately excluded.
    if(f&&before?.air&&!pad){
     active.forward+=spend(before.forward,f.forwardLeft,1/hz);
     active.vertical+=spend(before.vertical,f.verticalLeft,1/hz);
     if(active.forward>=.20-1e-8)active.styles.add('Forward jet');
     if(active.vertical>=.20-1e-8)active.styles.add('Vertical jet');
    }
    active.glide=(s.tekkshotAction==='glide'||s.tekkshotAction==='glide-brake')?active.glide+1:0;
    active.wall=s.tekkshotAction==='wallslide'&&s.tekkshotWall?.id?active.wall+1:0;
    if(active.glide>=duration)active.styles.add('Glide');
    if(active.wall>=duration)active.styles.add('Wall ride');
   }
   active.distance=Math.max(active.distance,Math.hypot(s.position[0]-active.origin[0],s.position[2]-active.origin[1]));
   if(last-active.start>hz*15)cancel();
   else if(s.contact==='GROUND'&&active.airTicks){
    if(active.airTicks>=duration&&active.distance>=96&&active.styles.size>=2){
     lastBank=[...active.styles].reduce((n,s)=>n+STYLE[s],0)+Math.min(200,Math.floor(active.distance/10));
     lastReceipt=Object.freeze({tick:last,points:lastBank,distance:active.distance,styles:Object.freeze([...active.styles])});
     best=Math.max(best,lastBank);total+=lastBank;banked++;notice='Banked';
    }else notice='No award';
    active=null;
   }
  }
  grounded=s.contact==='GROUND';
  return snapshot();
 }
 return Object.freeze({get result(){return snapshot();},observe});
}
