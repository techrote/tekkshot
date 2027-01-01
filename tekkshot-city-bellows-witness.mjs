// Production ordinary-input fixture shared by host and browser.
import {driver} from './tekkshot-city-condensate-witness.mjs';
const prefix='bellows-run-';
export function flow(hz,scene,track=true){
 const d=driver(hz,scene),zTarget=track?905:850;
 for(const p of track?[[0,850],[140,850],[140,905],[155,905]]:[[0,850],[140,850],[155,850]])d.move(p);
 let maxY=0,peak=0,air=0,ticks=0,landings=0,departures=0,last='GROUND',contacts=new Set(),launches=0;
 for(let i=0;i<hz*6;i++){
  const [x,,z]=d.s.state.position,q=d.step({forward:1,yaw:Math.atan2(-100,z-zTarget)});
  maxY=Math.max(maxY,q.position[1]);peak=Math.max(peak,Math.hypot(q.velocity[0],q.velocity[2]));ticks++;
  if(q.contact==='AIR'){air++;if(last==='GROUND')departures++;}
  if(q.contact==='GROUND'&&last==='AIR')landings++;
  last=q.contact;launches+=q.events.filter(e=>e.type==='launch-pad').length;
  for(const c of q.trace.contacts)if(c.id.startsWith(prefix+'roll-'))contacts.add(c.id);
  if(q.position[0]>550)break;
 }
 const {position,contact}=d.s.state;
 return {run:d.run,maxY,peak,ticks,air,departures,landings,contacts:[...contacts],launches,final:[...position],contact};
}
