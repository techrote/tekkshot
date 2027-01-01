// Deterministic authoring witness using the production movement input only.
import assert from 'node:assert/strict';
import {city,cityWaypoints} from './tekkshot-city.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
import {TEKKSHOT_FLIGHT_DEFAULT} from './tekkshot-flight-systems.mjs';
import {createTekkshotRun} from './tekkshot-replay.mjs';
const prefix='condensate-overwalk-';
const profile={...TEKKSHOT_DEFAULT,unifiedStance:true,flightSuite:TEKKSHOT_FLIGHT_DEFAULT};
export function driver(hz,scene=city){
 const run=createTekkshotRun(scene,{hz,trace:true,launch:0,tekkshotProfile:profile}),s=run.sim;
 let maxY=0,peak=0;const contact=new Set();
 const step=input=>{const q=run.step(input);assert.equal(q.invalid,false);assert.equal(q.falls,0);assert.equal(q.teleports,0);assert.equal(q.metrics.budgetHits,0);
  maxY=Math.max(maxY,q.position[1]);peak=Math.max(peak,Math.hypot(q.velocity[0],q.velocity[2]));
  for(const c of q.trace.contacts)if(c.id.startsWith(prefix))contact.add(c.id);return q;};
 const idle=t=>{for(let i=0;i<Math.ceil(hz*t);i++)step({});};
 const move=([x,z])=>{
  for(let i=0;i<hz*12;i++){const dx=x-s.state.position[0],dz=z-s.state.position[2];if(Math.hypot(dx,dz)<10)break;step({forward:.6,yaw:Math.atan2(-dx,-dz)});}
  idle(.6);
  for(let k=0;k<30;k++){
   const dx=x-s.state.position[0],dz=z-s.state.position[2],d=Math.hypot(dx,dz);if(d<4)break;
   for(let j=0;j<Math.max(1,Math.min(Math.ceil(hz*.1),Math.floor(d/10)));j++)step({forward:.55,yaw:Math.atan2(-dx,-dz)});
   idle(.4);
  }
  assert.ok(Math.hypot(x-s.state.position[0],z-s.state.position[2])<4,JSON.stringify({target:[x,z],actual:s.state.position}));
  assert.equal(s.state.contact,'GROUND');return [...s.state.position];
 };
 return {run,s,step,idle,move,contact,stats:()=>({maxY,peak})};
}
export function routeWitness(hz,route,scene=city){
 const a=driver(hz,scene),poses=[];
 for(const p of cityWaypoints[route].slice(1))poses.push(a.move(p));
 return {...a,poses};
}
