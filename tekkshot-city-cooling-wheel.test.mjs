import test from 'node:test';
import assert from 'node:assert/strict';
import {city} from './tekkshot-city.mjs';
import {COOLING_WHEEL,buildCoolingWheel,coolingWheelCell} from './tekkshot-city-cooling-wheel.mjs';
import {createSimulation,compileCollisionWorld} from './simulation.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
const wheel=city.objects.filter(o=>o.id.startsWith(COOLING_WHEEL.id+'-'));
const bare={...city,objects:city.objects.filter(o=>!o.id.startsWith(COOLING_WHEEL.id+'-'))};
const host=bare.objects.find(o=>o.id===COOLING_WHEEL.support),face=host.pos[0]+host.size[0]/2;
test('The original relief fills a circular silhouette with distinct spokes, rim and recessed slots',()=>{
 assert.deepEqual(buildCoolingWheel(bare.objects,JSON.parse(JSON.stringify(COOLING_WHEEL))),wheel);
 assert.ok(wheel.length<260&&wheel.length>150);assert.equal(new Set(wheel.map(p=>p.id)).size,wheel.length);
 assert.equal(new Set(wheel.map(p=>p.color)).size,7);
 for(const p of wheel){
  assert.equal(p.decorative,true);assert.equal(p.kind,'facade-detail');
  assert.ok(p.size.every(v=>v>0));
  const d=p.pos[0]-face;assert.ok(d-p.size[0]/2>3.7&&d+p.size[0]/2<4.5);
  for(const axis of [1,2])assert.ok(Math.abs(p.pos[axis]-host.pos[axis])+p.size[axis]/2<=host.size[axis]/2);
 }
 const v=COOLING_WHEEL.cell,byCell=new Map();let cells=0,empty=0;
 for(let y=-12;y<=12;y++)for(let x=-12;x<=12;x++){
  const z=COOLING_WHEEL.z+x*v,h=COOLING_WHEEL.y+y*v;
  const at=wheel.filter(p=>Math.abs(z-p.pos[2])<p.size[2]/2+.0001&&Math.abs(h-p.pos[1])<p.size[1]/2+.0001);
  // Independent disk silhouette oracle, not the artistic texture function.
  const filled=x*x+y*y<=12.45**2;
  assert.equal(at.length,Number(filled),`${x},${y}`);
  if(filled){cells++;const key=coolingWheelCell(x,y),value=at[0].color;
   if(byCell.has(key))assert.equal(byCell.get(key),value);else byCell.set(key,value);
  }else empty++;
 }
 assert.equal(byCell.size,7);assert.equal(cells+empty,625);assert.ok(empty>120&&cells>450);
 console.log(JSON.stringify({parts:wheel.length,filledDiskPixels:cells,clearCornerPixels:empty,palette:byCell.size}));
});
test('Missing support, false face or oversize relief reject; actual wall displacement follows',()=>{
 for(const bad of [{...COOLING_WHEEL,support:'no-wall'},{...COOLING_WHEEL,face:'north'},
  {...COOLING_WHEEL,cell:100},{...COOLING_WHEEL,y:20},{...COOLING_WHEEL,z:1280},
  {...COOLING_WHEEL,cell:0},{...COOLING_WHEEL,cell:Infinity}])assert.throws(()=>buildCoolingWheel(bare.objects,bad),/wheel|face/i);
 assert.throws(()=>buildCoolingWheel(bare.objects.map(o=>o===host?{...o,decorative:true}:o)),/support/i);
 const hostMoved=bare.objects.map(o=>o===host?{...o,pos:o.pos.map((v,i)=>v+(i===0?12:0))}:o);
 assert.deepEqual(buildCoolingWheel(hostMoved),wheel.map(o=>({...o,pos:[o.pos[0]+12,o.pos[1],o.pos[2]]})));
});
test('No phantom collision or traversal change at the landmark approach',()=>{
 const a=compileCollisionWorld(city),b=compileCollisionWorld(bare);
 assert.equal(a.triangles,b.triangles);assert.deepEqual(a.records.map(r=>r.object),b.records.map(r=>r.object));
 for(const hz of [66,100]){
  const [s,t]=[city,bare].map(scene=>createSimulation(scene,{hz,tekkshotProfile:TEKKSHOT_DEFAULT}));
  for(let i=0;i<hz*3;i++){
   const input=i<hz?{side:-1,yaw:0}:i<hz*2?{forward:1,yaw:Math.PI*.65}:{};
   s.step(input);t.step(input);
   assert.deepEqual(s.state.position,t.state.position);assert.deepEqual(s.state.velocity,t.state.velocity);
   assert.equal(s.state.invalid,false);assert.equal(s.state.falls,0);
  }
  assert.ok(Math.hypot(s.state.position[0]-city.spawn[0],s.state.position[2]-city.spawn[2])>120);
  console.log(JSON.stringify({hz,position:s.state.position,identicalMotion:true,physicalRecords:a.records.length}));
 }
});
