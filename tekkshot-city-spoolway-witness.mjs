// Production fixed-tick input, no position injection or hidden movement.
import assert from 'node:assert/strict';
import {city} from './tekkshot-city.mjs';
import {driver} from './tekkshot-city-condensate-witness.mjs';
import {nearbyLaunchPad} from './tekkshot-flight-systems.mjs';
const prefix='cable-spoolway-';
export function spoolwayWitness(hz,arm,scene=city,trigger=true){
 const d=driver(hz,scene);
 const routes={through:[[-950,682],[-838,682]],south:[[-950,682],[-838,682],[-838,670]],west:[[-950,575],[-928,575]]};
 for(const p of routes[arm])d.move(p);
 d.idle(.2);
 const contacts=new Set();let launches=0,surf=0,landed=null,crossing=null;
 if(arm!=='through')assert.equal(nearbyLaunchPad(scene.launchPads,d.s.state.position)?.id, prefix+(arm==='south'?'south-approach-launch':'west-cheek-launch'));
 const track=q=>{
  launches+=q.events.filter(e=>e.type==='launch-pad').length;
  for(const c of q.trace.contacts)if(c.id.startsWith(prefix))contacts.add(c.id);
  if(q.contact==='SURF')surf++;
  if(contacts.size&&q.contact==='GROUND'&&!landed&&arm!=='through')landed=[...q.position];
  if(arm==='through'&&q.position[2]<391&&!crossing)crossing=[...q.position];
 };
 for(let i=0;i<hz*(arm==='through'?4:2);i++){
  const q=d.step(arm==='through'?{forward:1,yaw:0}:{interact:trigger&&i<Math.ceil(hz*.35)});
  track(q);
  if(arm==='through'&&q.position[2]<119)break;
 }
 d.idle(.5);
 return {d,contacts:[...contacts],launches,surf,landed,crossing};
}
