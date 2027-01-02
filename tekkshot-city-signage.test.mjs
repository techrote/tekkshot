import test from 'node:test';
import assert from 'node:assert/strict';
import {ductRiserCity as city} from './tekkshot-city.mjs';
import {SIGNAGE_KIT,buildCitySignage} from './tekkshot-city-signage.mjs';
import {createSimulation,compileCollisionWorld} from './simulation.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
const bare={...city,objects:city.objects.filter(o=>!o.id.startsWith('enamel-sign-'))};
const signs=city.objects.filter(o=>o.id.startsWith('enamel-sign-'));
test('Six distinct editable enamel landmarks attach to actual existing solid faces',()=>{
 assert.equal(SIGNAGE_KIT.length,6);assert.equal(new Set(SIGNAGE_KIT.map(s=>s.text)).size,6);
 assert.deepEqual(buildCitySignage(bare.objects,JSON.parse(JSON.stringify(SIGNAGE_KIT))),signs);
 assert.equal(new Set(signs.map(o=>o.id)).size,signs.length);
 assert.ok(signs.length<300);
 const map=new Map(bare.objects.map(o=>[o.id,o]));
 for(const s of SIGNAGE_KIT){
  const o=map.get(s.support),a=['east','west'].includes(s.face)?0:2,n=['east','south'].includes(s.face)?1:-1,u=a===0?2:0,face=o.pos[a]+n*o.size[a]/2;
  const parts=signs.filter(o=>o.id.startsWith('enamel-sign-'+s.id+'-'));
  assert.ok(parts.some(p=>p.id.endsWith('-plate'))&&parts.some(p=>p.id.endsWith('-band')));
  for(const p of parts){
   assert.equal(p.decorative,true);assert.equal(p.kind,'facade-detail');
   assert.ok(p.size.every(v=>v>0));
   const d=(p.pos[a]-face)*n;
   assert.ok(d-p.size[a]/2>0&&d+p.size[a]/2<=4.451,p.id);
   for(const j of [u,1])assert.ok(Math.abs(p.pos[j]-o.pos[j])+p.size[j]/2<=o.size[j]/2,p.id);
  }
 }
});
test('Absent structural support and oversize/unknown-face placements reject rather than float or mask a portal',()=>{
 const [s]=SIGNAGE_KIT;
 for(const bad of [{...s,support:'imaginary-wall'},{...s,cell:100},{...s,y:-100},{...s,face:'floor'},{...s,text:'?'},s])
  assert.throws(()=>buildCitySignage(bare.objects,[s,bad]),/sign|support/i);
 const moved=bare.objects.map(o=>o.id===s.support?{...o,pos:[o.pos[0]+12,o.pos[1],o.pos[2]]}:o);
 const before=buildCitySignage(bare.objects,[s]),after=buildCitySignage(moved,[s]);
 assert.deepEqual(after,before.map(o=>({...o,pos:[o.pos[0]+12,o.pos[1],o.pos[2]]})));
});
test('Signs never create solid collision records or affect exact local ordinary movement',()=>{
 const a=compileCollisionWorld(city),b=compileCollisionWorld(bare);
 assert.equal(a.triangles,b.triangles);assert.deepEqual(a.records.map(r=>r.object),b.records.map(r=>r.object));
 for(const hz of [66,100]){
  const sims=[city,bare].map(scene=>createSimulation(scene,{hz,tekkshotProfile:TEKKSHOT_DEFAULT}));
  let travel=0;
  for(let i=0;i<hz*4;i++){
   const input=i<hz*2?{forward:1,yaw:0}:i<hz*3?{side:1,yaw:0}:{};
   for(const sim of sims)sim.step(input);
   assert.deepEqual(sims[0].state.position,sims[1].state.position);assert.deepEqual(sims[0].state.velocity,sims[1].state.velocity);
   assert.equal(sims[0].state.invalid,false);assert.equal(sims[0].state.falls,0);
   travel=Math.max(travel,Math.hypot(sims[0].state.position[0]-city.spawn[0],sims[0].state.position[2]-city.spawn[2]));
  }
  assert.ok(travel>200);console.log(JSON.stringify({hz,travel,signParts:signs.length,physicalRecords:a.records.length,identicalMotion:true}));
 }
});
