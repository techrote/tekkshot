// Production-input, replayable Accumulator Court traverse; no state injection.
import assert from 'node:assert/strict';
import {city} from './tekkshot-city.mjs';
import {driver} from './tekkshot-city-condensate-witness.mjs';
const prefix='accumulator-court-';
export function accumulatorWitness(hz,held=.2,scene=city){
 const d=driver(hz,scene);d.move([-950,94]);
 function hop(trigger,id,height){
  let start=-1;
  for(let i=0;i<hz*4;i++){
   if(start<0&&d.s.state.position[0]<trigger)start=i;
   const s=d.step({forward:.38,yaw:Math.PI/2,jump:start>=0&&i-start<hz*held});
   if(start>=0&&i>start+3&&s.contact==='GROUND'){
    assert.ok(s.trace.contacts.some(c=>c.id===prefix+id&&c.normal[1]>.99),JSON.stringify(s.position));
    assert.ok(Math.abs(s.position[1]-height)<.02);return [...s.position];
   }
  }
  assert.fail('No landing '+id);
 }
 const first=hop(-972,'east-vessel',88);d.idle(.4);d.move([-1044,94]);
 const second=hop(-1065,'west-vessel',152);d.idle(.4);
 let landed=false;
 for(let i=0;i<hz*4;i++){
  const q=d.step({forward:.30,yaw:Math.PI/2,glide:false});
  if(q.position[0]<-1210&&q.contact==='GROUND'&&q.position[1]<16.02){landed=true;break;}
 }
 assert.ok(landed);d.idle(.4);
 return {d,first,second};
}
