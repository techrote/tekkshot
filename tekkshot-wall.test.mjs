import test from 'node:test';
import assert from 'node:assert/strict';
import {createSimulation,PHYSICS_VERSION} from './simulation.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
import {yard} from './tekkshot-yard.mjs';
import {rotateY} from './collision.mjs';
import {city} from './tekkshot-city.mjs';

const close=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<=tol,`${a} != ${b}`);
const wall={id:'finite-face',kind:'wall',pos:[0,600,-40],size:[1200,1200,40]};
const descend={forward:1,strafe:1,ctrl:true};
const clean=s=>{assert.equal(s.state.invalid,false);assert.equal(s.state.falls,0);assert.equal(s.state.teleports,0);assert.equal(s.state.metrics.budgetHits,0);};
function fixture(hz,object=wall,options={}){
 const sim=createSimulation({objects:object?[object]:[],spawn:[-300,700,5],yaw:0,launch:0,killY:-2000},{hz,trace:true,tekkshotProfile:TEKKSHOT_DEFAULT,...options});
 sim.setState({velocity:[250,-250,-100]});return sim;
}
function acquire(sim,input=descend){
 let collided=false;
 for(let i=0;i<sim.settings.hz;i++){
  sim.step(input);
  if(sim.state.trace.contacts.some(c=>c.id==='finite-face'&&c.response==='clip'))collided=true;
  if(sim.state.tekkshotWall){assert.ok(collided,'a real solid sweep must precede support');return;}
 }
 assert.fail('actual finite wall not acquired');
}

for(const hz of [66,100]){
 test(hz+' Hz sustained actual finite wall reduces gravity and preserves tangent speed',()=>{
  const a=fixture(hz),b=fixture(hz);
  let active=0,hit=false;
  for(let i=0;i<hz;i++){
   a.step(descend);b.step({...descend,ctrl:false});
   if(a.state.trace.contacts.some(c=>c.id===wall.id))hit=true;
   if(a.state.tekkshotWall){active++;assert.ok(hit);assert.equal(a.state.tekkshotWall.id,wall.id);assert.deepEqual(a.state.tekkshotWall.normal,[0,0,1]);close(a.state.gravityScale,.35);}
   close(a.state.velocity[0],250);close(b.state.velocity[0],250);
  }
  assert.ok(active>=hz*.9);assert.ok(a.state.position[1]>b.state.position[1]+400);
  close(a.state.velocity[1],-180-800*.35/hz);close(b.state.velocity[1],-1050);
  close(a.state.position[2],-3.999);close(b.state.position[2],-3.999);
  clean(a);clean(b);
  console.log(JSON.stringify({hz,active,tangent:a.state.velocity[0],fallHeld:a.state.velocity[1],fallReleased:b.state.velocity[1],yHeld:a.state.position[1],yReleased:b.state.position[1]}));
 });
 test(hz+' Hz deliberate release, away request, separating motion and finite edge all stop support',()=>{
  for(const input of [{forward:1,strafe:1},{forward:-1,strafe:1,ctrl:true},{strafe:1,ctrl:true}]){
   const a=fixture(hz);acquire(a);const v=a.state.velocity[1];a.step(input);
   assert.equal(a.state.tekkshotWall,null);close(a.state.gravityScale,1);close(a.state.velocity[1],v-800/hz);
  }
  const edge=fixture(hz,{...wall,pos:[-230,600,-40],size:[240,1200,40]});
  acquire(edge);
  const boundary=-230+120+16;
  for(let i=0;i<hz&&edge.state.position[0]<=boundary;i++)edge.step(descend);
  assert.ok(edge.state.position[0]>boundary,'crossed real finite edge');const v=edge.state.velocity[1];
  edge.step(descend);assert.equal(edge.state.tekkshotWall,null);close(edge.state.gravityScale,1);close(edge.state.velocity[1],v-800/hz);clean(edge);
  // Explicit state replacement cannot inherit a previously witnessed contact.
  const a=fixture(hz);acquire(a);a.setState({position:[-200,600,8],velocity:[250,-300,60],contact:'WALL',normal:[0,0,1]});
  a.step(descend);assert.equal(a.state.tekkshotWall,null);close(a.state.gravityScale,1);
 });
 test(hz+' Hz visual-only face, void-free empty space, stale wall label and bounce cannot confer support',()=>{
  for(const object of [null,{...wall,kind:'facade-detail',decorative:true},{...wall,surface:'bounce'}]){
   const a=fixture(hz,object);a.setState({contact:'WALL',normal:[0,0,1]});
   for(let i=0;i<hz/2;i++){a.step(descend);assert.equal(a.state.tekkshotWall,null);close(a.state.gravityScale,1);}
   clean(a);
  }
  const far=fixture(hz);far.setState({position:[-300,700,200],contact:'WALL',normal:[0,0,1]});
  far.step(descend);assert.equal(far.state.tekkshotWall,null);close(far.state.gravityScale,1);
 });
 test(hz+' Hz rocket and glide priority; reset, rearm, default identity and profile bounds',()=>{
  const a=fixture(hz);acquire(a);
  a.step({...descend,glide:true});assert.equal(a.state.tekkshotAction,'wallslide');close(a.state.gravityScale,.35);
  a.step({...descend,glide:true,rocket:true,pitch:.8});assert.equal(a.state.tekkshotAction,'rocket');assert.ok(a.state.events.some(e=>e.type==='rocket'));assert.equal(a.state.tekkshotWall,null);close(a.state.gravityScale,1);
  a.clearTekkshotInput();assert.equal(a.state.tekkshotAction,null);assert.equal(a.state.tekkshotWall,null);
  a.reset();assert.equal(a.state.tekkshotWall,null);assert.equal(a.state.tekkshotAction,null);assert.equal(a.state.contact,'AIR');
  assert.throws(()=>fixture(hz,wall,{tekkshotProfile:{...TEKKSHOT_DEFAULT,wallGravity:0}}));
  const old=fixture(hz,wall,{tekkshotProfile:undefined});assert.equal(old.settings.physicsVersion,PHYSICS_VERSION);
  old.step(descend);assert.equal(old.state.tekkshotWall,undefined);
 });
 test(hz+' Hz actual city smeltery contact prolongs tangent path, not a hidden trigger',()=>{
  const a=createSimulation(city,{hz,trace:true,tekkshotProfile:TEKKSHOT_DEFAULT}),b=createSimulation(city,{hz,tekkshotProfile:TEKKSHOT_DEFAULT});
  // Matched local airborne approach at a real authored building face. No
  // artificial contact labels, triggers, action hooks or post-start writes.
  for(const s of [a,b])s.setState({position:[-800,140,-224],velocity:[100,-120,170],yaw:-Math.PI/2});
  let active=0,touched=false;
  for(let i=0;i<Math.floor(hz*.5);i++){
   a.step({...descend,yaw:-Math.PI/2});b.step({...descend,yaw:-Math.PI/2,ctrl:false});
   if(a.state.trace.contacts.some(c=>c.id==='smeltery'))touched=true;
   if(a.state.tekkshotWall?.id==='smeltery'){assert.ok(touched);active++;}
  }
  assert.ok(active>hz*.2);assert.ok(a.state.position[1]>b.state.position[1]+13);
  close(a.state.velocity[2],200);close(b.state.velocity[2],200);clean(a);clean(b);
 });
 test(hz+' Hz rotated and translating walls use actual transformed finite face, not world axes',()=>{
  const angle=Math.PI/4,object={...wall,yaw:45,pos:rotateY(wall.pos,angle)};
  const s=createSimulation({objects:[object],spawn:rotateY([-300,700,5],angle),yaw:45,launch:0,killY:-2000},{hz,trace:true,tekkshotProfile:TEKKSHOT_DEFAULT});
  s.setState({velocity:rotateY([250,-250,-100],angle)});
  let active=0;for(let i=0;i<hz;i++){s.step({...descend,yaw:angle});if(s.state.tekkshotWall)active++;}
  assert.ok(active>=hz*.9);
  close(s.state.velocity[0],250*Math.cos(angle));close(s.state.velocity[2],-250*Math.sin(angle));
  close(s.state.tekkshotWall.normal[0],Math.sin(angle));close(s.state.tekkshotWall.normal[2],Math.cos(angle));clean(s);
  const moving=fixture(hz,{...wall,motion:{type:'oscillate',axis:'x',amplitude:20,period:4}});
  active=0;for(let i=0;i<hz;i++){moving.step(descend);if(moving.state.tekkshotWall)active++;}
  assert.ok(active>=hz*.9);close(moving.state.velocity[0],250);clean(moving);
  // A wall moving off along the normal does not pull or magnetize the player.
  const departing=fixture(hz,{...wall,motion:{type:'oscillate',axis:'z',amplitude:20,period:4}});
  let touched=false;active=0;
  for(let i=0;i<Math.floor(hz*.5);i++){departing.step(descend);if(departing.state.trace.contacts.some(c=>c.id===wall.id))touched=true;if(departing.state.tekkshotWall)active++;}
  assert.ok(touched);assert.equal(active,0);assert.equal(departing.state.tekkshotWall,null);clean(departing);
 });
 test(hz+' Hz accessible Switchyard ramp and wall departure from normal spawn',()=>{
  const a=createSimulation(yard,{hz,tekkshotProfile:TEKKSHOT_DEFAULT});
  function until(input,done,seconds){
   for(let i=0;i<hz*seconds&&!done(a.state);i++)a.step(input);
   assert.ok(done(a.state),JSON.stringify(a.state));
  }
  until({strafe:1},s=>s.position[0]>965,8);
  until({},s=>Math.abs(s.velocity[0])<.1,3);
  until({forward:1},s=>s.position[2]<-345,6);
  assert.ok(a.state.position[1]>155&&a.state.contact==='GROUND');
  until(descend,s=>s.tekkshotWall?.id==='wall-practice',3);
  until(descend,s=>s.position[2]<-645,3);
  assert.equal(a.state.tekkshotWall?.id,'wall-practice');
  assert.ok(a.state.position[1]>16.1);
  assert.ok(Math.abs(a.state.velocity[2])>=249);
  clean(a);
 });
}
