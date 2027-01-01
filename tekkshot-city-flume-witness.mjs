// Ordinary, replayable production inputs. No teleportation or injected state.
import assert from 'node:assert/strict';
import {city} from './tekkshot-city.mjs';
import {driver} from './tekkshot-city-condensate-witness.mjs';
import {nearbyLaunchPad} from './tekkshot-flight-systems.mjs';
export function flumeWitness(hz,scene=city,trigger=true){
 const d=driver(hz,scene);
 for(const point of [[-950,-900],[285,-900],[285,-855]])d.move(point);
 const expected=scene.launchPads?.some(p=>p.id==='turbine-flume-launch')?'turbine-flume-launch':undefined;
 assert.equal(nearbyLaunchPad(scene.launchPads,d.s.state.position)?.id,expected);
 d.idle(.2);
 assert.equal(d.s.state.contact,'GROUND');
 let surf=0,launches=0;const contacts=new Set,other=new Set;let first=null,landed=null;
 for(let i=0;i<hz*3;i++){
  const q=d.step({interact:trigger&&i<Math.ceil(hz*.4)});
  launches+=q.events.filter(e=>e.type==='launch-pad').length;
  for(const c of q.trace.contacts){
   if(c.id.startsWith('turbine-flume-')){contacts.add(c.id);first??=[...q.position];}
   else if(c.id!=='district-subgrade')other.add(c.id);
  }
  if(q.contact==='SURF')surf++;
  if(first&&q.contact==='GROUND'&&q.position[1]<16.02)landed??=[...q.position];
 }
 return {d,surf,launches,contacts:[...contacts],other:[...other],first,landed};
}
