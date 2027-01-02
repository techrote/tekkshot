// Replays are generated only through ordinary movement and voluntary E.
import assert from 'node:assert/strict';
import {city} from './tekkshot-city.mjs';
import {driver} from './tekkshot-city-condensate-witness.mjs';
import {nearbyLaunchPad} from './tekkshot-flight-systems.mjs';
const routes={
 north:[[-950,-900],[-950,-954],[-1133,-942],[-1133,-916]],
 west:[[-950,-900],[-950,-954],[-1220,-942],[-1219,-823]],
 east:[[-950,-900],[-950,-956],[-1046,-942],[-1046,-823]]
};
const pads={north:'launch',west:'west-cheek-launch',east:'east-cheek-launch'};
export function weighlockWitness(hz,arm,scene=city,trigger=true){
 const d=driver(hz,scene);
 for(const point of routes[arm])d.move(point);
 const id='weighlock-court-'+pads[arm];
 assert.equal(nearbyLaunchPad(scene.launchPads,d.s.state.position)?.id,scene.launchPads?.some(p=>p.id===id)?id:undefined);
 d.idle(.2);assert.equal(d.s.state.contact,'GROUND');
 const contacts=new Set,other=new Set;let launches=0,surf=0,first=null,landed=null;
 for(let i=0;i<Math.ceil(hz*1.5);i++){
  const q=d.step({interact:trigger&&i<Math.ceil(hz*.35)});
  launches+=q.events.filter(e=>e.type==='launch-pad').length;
  for(const c of q.trace.contacts){
   if(c.id.startsWith('weighlock-court-')){contacts.add(c.id);first??=[...q.position];}
   else if(c.id!=='district-subgrade')other.add(c.id);
  }
  if(q.contact==='SURF')surf++;
  if(first&&q.contact==='GROUND'&&(arm==='north'?q.position[1]>51:q.position[1]<16.02))landed??=[...q.position];
 }
 return {d,launches,contacts:[...contacts],other:[...other],surf,first,landed};
}
