import test from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT_LOOK,LOOK_STORAGE,validateLook,loadLook,saveLook,mouseLook,keyboardLook} from './tekkshot-look.mjs';
import {createSimulation} from './simulation.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
const scene={objects:[{kind:'floor',pos:[0,-10,0],size:[10000,20,10000]}],spawn:[0,16.01,0],yaw:0,launch:0};
test('exact previous default input rate, finite clamp and local preference isolation',()=>{
 assert.deepEqual(mouseLook(1,.1,30,40,DEFAULT_LOOK),[1-30*.0025,Math.max(-1.45,Math.min(1.45,.1-40*.0025))]);
 assert.deepEqual(mouseLook(1,.1,NaN,40,DEFAULT_LOOK),[1,.1]);
 assert.equal(mouseLook(0,0,0,-10000,DEFAULT_LOOK)[1],1.45);
 const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
 assert.deepEqual(loadLook(storage),DEFAULT_LOOK);
 const custom={mouse:.006,keyboard:3,invertPitch:true};assert.equal(saveLook(storage,custom),true);assert.deepEqual(loadLook(storage),custom);assert.deepEqual([...map.keys()],[LOOK_STORAGE]);
 map.set(LOOK_STORAGE,'{}');assert.deepEqual(loadLook(storage),DEFAULT_LOOK);
 assert.throws(()=>validateLook({...custom,mouse:Infinity}));assert.throws(()=>validateLook({...custom,keyboard:8}));assert.throws(()=>validateLook({...custom,invertPitch:1}));
 assert.equal(saveLook(null,custom),false);assert.deepEqual(loadLook(null),DEFAULT_LOOK);
});
for(const hz of [66,100])test(`${hz}Hz look rate affects real accepted bullet jump and rocket direction; replay-fed same aim remains exact`,()=>{
 const dt=1/hz,slow=validateLook({mouse:.001,keyboard:1,invertPitch:false}),fast=validateLook({mouse:.004,keyboard:4,invertPitch:false}),inverted=validateLook({...slow,invertPitch:true});
 let a=[0,0],b=[0,0],c=[0,0];
 for(let i=0;i<Math.round(hz/4);i++){a=keyboardLook(...a,1,1,dt,slow);b=keyboardLook(...b,1,1,dt,fast);c=keyboardLook(...c,1,1,dt,inverted);}
 assert.ok(b[0]<a[0]);close(c[1],-a[1]);
 const mk=()=>createSimulation(scene,{hz,launch:0,tekkshotProfile:TEKKSHOT_DEFAULT});
 const jumps=[a,b,c].map(([yaw,pitch])=>{const sim=mk();for(let i=0;i<hz;i++)sim.step({});sim.step({jump:true,ctrl:true,yaw,pitch});assert.ok(sim.state.events.some(e=>e.type==='jump'&&e.technique==='bullet-jump'));return sim;});
 assert.ok(jumps[1].state.velocity[1]>jumps[0].state.velocity[1]);assert.ok(jumps[0].state.velocity[1]>jumps[2].state.velocity[1]);
 const shots=[slow,fast,inverted].map(p=>{const sim=mk();sim.setState({position:[0,700,0],velocity:[0,0,0],contact:'AIR'});const [yaw,pitch]=mouseLook(0,0,30,-100,p);sim.step({rocket:true,yaw,pitch});assert.ok(sim.state.events.some(e=>e.type==='rocket'));return sim;});
 assert.ok(shots[1].state.velocity[1]>shots[0].state.velocity[1]);assert.ok(shots[0].state.velocity[1]>shots[2].state.velocity[1]);
 const same=mk();for(let i=0;i<hz;i++)same.step({});same.step({jump:true,ctrl:true,yaw:a[0],pitch:a[1]});assert.deepEqual(same.state,jumps[0].state);assert.equal(same.settings.physicsVersion,'tekkshot-movement-6');
 const idle=keyboardLook(.5,.2,0,0,dt,fast);assert.deepEqual(idle,[.5,.2]);
 const def=keyboardLook(.5,.2,1,1,dt,DEFAULT_LOOK);assert.deepEqual(def,[.5-2*dt,Math.max(-1.45,Math.min(1.45,.2+1.5*dt))]);
});
