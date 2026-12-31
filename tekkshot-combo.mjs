// Optional local movement exhibition: fixed tick observations only.
// A chain starts with an accepted jump, earns each style once, and banks
// only after a real landing. No input hooks, physics edits or replay changes.
const STYLE=Object.freeze({'Run-up':120,'Slide':80,'Bullet jump':150,'Coyote':100,'Crouch hop':80,'Rocket':120,'Glide':90,'Wall ride':140});
export function createMovementCombo(hz){
 if(hz!==66&&hz!==100)throw Error('Unsupported combo tick rate');
 let last=0,falls=0,teleports=0,slideAt=-Infinity,active=null,grounded=true,notice='Ready',lastBank=0,best=0,total=0,banked=0,lastReceipt=null;
 const duration=Math.ceil(hz*.15),window=Math.ceil(hz*.4);
 const snapshot=()=>Object.freeze({status:active?'active':notice,styles:Object.freeze(active?[...active.styles]:[]),distance:active?active.distance:0,points:active?[...active.styles].reduce((n,s)=>n+STYLE[s],0):0,lastBank,best,total,banked,lastReceipt});
 const cancel=()=>{active=null;slideAt=-Infinity;notice='Chain lost';};
 function observe(s){
  if(s.tick===last)return snapshot();
  if(s.tick!==last+1){cancel();last=s.tick;falls=s.falls;teleports=s.teleports;grounded=s.contact==='GROUND';return snapshot();}
  last=s.tick;
  if(s.invalid||s.falls!==falls||s.teleports!==teleports||s.metrics?.budgetHits){cancel();falls=s.falls;teleports=s.teleports;grounded=s.contact==='GROUND';return snapshot();}
  const jump=s.events.find(e=>e.tick===last&&e.type==='jump');
  if(grounded&&(s.tekkshotAction==='slide-start'||s.tekkshotAction==='slide')&&Math.hypot(s.velocity[0],s.velocity[2])>=120)slideAt=last;
  if(jump&&!active){
   active={styles:new Set(),start:last,distance:0,origin:[s.position[0],s.position[2]],airTicks:0,glide:0,wall:0};
   if(last-slideAt<=window)active.styles.add('Slide');
   slideAt=-Infinity;
  }
  if(active){
   if(jump){
    if(jump.bonus>=60)active.styles.add('Run-up');
    if(jump.technique==='bullet-jump')active.styles.add('Bullet jump');
    if(jump.technique==='coyote')active.styles.add('Coyote');
    if(jump.technique==='crouch-hop')active.styles.add('Crouch hop');
   }
   if(s.events.some(e=>e.tick===last&&e.type==='rocket'&&e.thrust>0))active.styles.add('Rocket');
   if(s.contact!=='GROUND'){
    active.airTicks++;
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
