import test from 'node:test';
import assert from 'node:assert/strict';
import {returnBendCity as city,spoolwayCity,cityChunks} from './tekkshot-city.mjs';
import {RETURN_BEND_CHUNK,buildReturnBend} from './tekkshot-city-return-bend.mjs';
import {driver} from './tekkshot-city-condensate-witness.mjs';
import {compileCollisionWorld} from './simulation.mjs';
import {hashData} from './replay.mjs';
const prefix='return-bend-';
test('continuous native bend adds only 24 physical triangles; v31 remains exact',()=>{
 const w=compileCollisionWorld(city),old=compileCollisionWorld(spoolwayCity),newObjects=buildReturnBend().objects;
 assert.equal(hashData(spoolwayCity),'e066af3c3cc38568');
 assert.ok(cityChunks.includes(RETURN_BEND_CHUNK));
 assert.deepEqual(city.objects.filter(o=>!o.id.startsWith(prefix)),spoolwayCity.objects);
 assert.deepEqual(city.objects.filter(o=>o.id.startsWith(prefix)),newObjects);
 assert.deepEqual(w.records.filter(r=>!r.object.id.startsWith(prefix)),old.records);
 const added=w.records.filter(r=>r.object.id.startsWith(prefix));
 assert.equal(added.length,24);assert.ok(added.every(r=>r.type==='triangle'));
 assert.deepEqual(city.launchPads,spoolwayCity.launchPads);assert.deepEqual(w.triggers,old.triggers);
 assert.equal(new Set(city.objects.map(o=>o.id)).size,city.objects.length);
 assert.deepEqual(buildReturnBend(JSON.parse(JSON.stringify(RETURN_BEND_CHUNK))).objects,newObjects);
 assert.throws(()=>buildReturnBend({...RETURN_BEND_CHUNK,span:[1,2]}),/envelope/);
 const sectors=newObjects.filter(o=>!o.decorative);
 for(let i=1;i<sectors.length;i++){
  assert.deepEqual(sectors[i-1].triangles[0][1],sectors[i].triangles[0][2]);
  assert.deepEqual(sectors[i-1].triangles[1][1],sectors[i].triangles[0][0]);
 }
});
function flow(hz,scene){
 const d=driver(hz,scene);
 for(const p of [[0,850],[950,850],[950,793],[1177,793]])d.move(p);
 let maxY=0,peak=0,contacts=new Set(),ticks=0,launches=0;
 for(let i=0;i<hz*4;i++){
  const [x,,z]=d.s.state.position,t=Math.atan2(z-815,x-1030);
  const look=Math.min(Math.PI/2,t+.27),tx=t>1.45?1000:1030+147*Math.cos(look),tz=t>1.45?962:815+147*Math.sin(look);
  const q=d.step({forward:.75,yaw:Math.atan2(x-tx,z-tz)});
  maxY=Math.max(maxY,q.position[1]);peak=Math.max(peak,Math.hypot(q.velocity[0],q.velocity[2]));ticks++;
  launches+=q.events.filter(e=>e.type==='launch-pad').length;
  for(const c of q.trace.contacts)if(c.id.startsWith(prefix))contacts.add(c.id);
  if(q.position[0]<1020&&q.position[2]>920)break;
 }
 return {maxY,peak,ticks,contacts:[...contacts],launches,final:[...d.s.state.position],contact:d.s.state.contact};
}
for(const hz of [66,100])test(hz+'Hz same continuous turn strategy: bank produces real rise, contact and speed bonus; flat v31 remains playable',()=>{
 const a=flow(hz,city),b=flow(hz,spoolwayCity);
 for(const r of [a,b]){assert.ok(r.final[0]<1020&&r.final[0]>1000&&r.final[2]>945&&r.final[2]<980);assert.ok(Math.abs(r.final[1]-16)<.02);assert.equal(r.contact,'GROUND');assert.equal(r.launches,0);}
 assert.ok(a.contacts.length>=10);assert.ok(a.maxY>30&&b.maxY<16.02);assert.deepEqual(b.contacts,[]);
 assert.ok(a.peak>b.peak*1.10);assert.ok(a.ticks<b.ticks);
 console.log(JSON.stringify({hz,banked:a,grade:b}));
});
