import test from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT_KEYS,RIGHT_HAND_KEYS,KEY_ACTIONS,KEY_CHOICES,validateKeys,swapKey,loadKeys,saveKeys,keyboardDrive,KEYBOARD_STORAGE} from './tekkshot-keyboard.mjs';
import {createTekkshotRun,prepareTekkshotPlayback} from './tekkshot-replay.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
import {TEKKSHOT_FLIGHT_DEFAULT} from './tekkshot-flight-systems.mjs';
import {yard} from './tekkshot-yard.mjs';
test('Every primary layout is complete, unique, and excludes controls reserved by the game/browser',()=>{
 for(const v of [DEFAULT_KEYS,RIGHT_HAND_KEYS])assert.deepEqual(validateKeys(v),v);
 assert.deepEqual(Object.keys(DEFAULT_KEYS),Object.keys(KEY_ACTIONS));
 for(const code of ['KeyH','KeyR','KeyV','KeyC','KeyX','Escape','Space','ControlLeft','ShiftRight','ArrowLeft','F13','MetaLeft','AltLeft','Tab']){
  assert.ok(!KEY_CHOICES.includes(code));assert.throws(()=>swapKey(DEFAULT_KEYS,'forward',code));
 }
 assert.throws(()=>validateKeys({...DEFAULT_KEYS,forward:'KeyS'}));
 assert.throws(()=>validateKeys({...DEFAULT_KEYS,fake:'KeyI'}));
 assert.throws(()=>validateKeys({...DEFAULT_KEYS,forward:null}));
 assert.throws(()=>swapKey(DEFAULT_KEYS,'__proto__','KeyI'));
});
test('Occupied choices exchange two actions; spare choices release old letters; reset is immutable',()=>{
 const a=swapKey(DEFAULT_KEYS,'forward','KeyE');
 assert.equal(a.forward,'KeyE');assert.equal(a.launch,'KeyW');assert.equal(a.back,'KeyS');
 const b=swapKey(a,'forward','KeyI');assert.equal(b.forward,'KeyI'); assert.equal(b.launch,'KeyW');
 assert.deepEqual(swapKey(b,'forward','KeyI'),b);
 assert.equal(DEFAULT_KEYS.forward,'KeyW');assert.ok(Object.isFrozen(a));assert.ok(!Object.values(b).includes('KeyE'));
});
test('Directional input is physical and opposing directions cancel; inactive aliases do not trigger',()=>{
 const pressed=new Set(['KeyI','KeyL','KeyU','KeyO','KeyP']);
 assert.deepEqual(keyboardDrive(pressed,DEFAULT_KEYS),{forward:0,strafe:0,glide:false,launch:false,sr50:false});
 assert.deepEqual(keyboardDrive(pressed,RIGHT_HAND_KEYS),{forward:1,strafe:1,glide:true,launch:true,sr50:true});
 pressed.add('KeyK');pressed.add('KeyJ');assert.deepEqual(keyboardDrive(pressed,RIGHT_HAND_KEYS),{forward:0,strafe:0,glide:true,launch:true,sr50:true});
 pressed.clear();assert.deepEqual(keyboardDrive(pressed,RIGHT_HAND_KEYS),{forward:0,strafe:0,glide:false,launch:false,sr50:false});
});
test('Persistence falls back for malformed, duplicate or missing keys; blocked storage does not throw',()=>{
 const m=new Map(),storage={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};
 assert.deepEqual(loadKeys(storage),DEFAULT_KEYS);assert.ok(saveKeys(storage,RIGHT_HAND_KEYS));assert.deepEqual(loadKeys(storage),RIGHT_HAND_KEYS);
 for(const value of ['bad','{}',JSON.stringify({...DEFAULT_KEYS,launch:DEFAULT_KEYS.forward}),JSON.stringify({...DEFAULT_KEYS,sr50:'KeyH'})]){
  m.set(KEYBOARD_STORAGE,value);assert.deepEqual(loadKeys(storage),DEFAULT_KEYS);
 }
 const denied={getItem(){throw Error('denied')},setItem(){throw Error('denied')}};
 assert.deepEqual(loadKeys(denied),DEFAULT_KEYS);assert.equal(saveKeys(denied,RIGHT_HAND_KEYS),false);
});
for(const hz of [66,100])test(hz+' Hz remapped physical inputs preserve actual movement and exact replay hashes',()=>{
 const options={hz,launch:0,tekkshotProfile:{...TEKKSHOT_DEFAULT,unifiedStance:true,flightSuite:TEKKSHOT_FLIGHT_DEFAULT}};
 const baseline=createTekkshotRun(yard,options),candidate=createTekkshotRun(yard,options);
 const custom=swapKey(RIGHT_HAND_KEYS,'forward','KeyO');
 let maxSpeed=0,bullet=0,jet=0;
 for(let i=0;i<Math.round(hz*1.8);i++){
  const actions=i<Math.round(hz*.35)?['forward','right','sr50']:i<Math.round(hz*.65)?['forward']:i<Math.round(hz*1.2)?['forward']:['glide'];
  const jump=i===Math.round(hz*.65),ctrl=jump;
  const frame=layout=>{
   const keys=keyboardDrive(new Set(actions.map(a=>layout[a])),layout);
   return {forward:keys.forward,strafe:keys.strafe,yaw:0,pitch:.22,sr50:keys.sr50,jump,ctrl,crouch:ctrl,glide:keys.glide,interact:keys.launch,forwardJet:i>=Math.round(hz*.85)&&i<Math.round(hz*1.1)};
  };
  baseline.step(frame(DEFAULT_KEYS));candidate.step(frame(custom));
  const s=candidate.sim.state;assert.deepEqual(s.position,baseline.sim.state.position);assert.deepEqual(s.velocity,baseline.sim.state.velocity);
  maxSpeed=Math.max(maxSpeed,Math.hypot(s.velocity[0],s.velocity[2]));
  if(s.events.some(e=>e.type==='jump'&&e.technique==='bullet-jump'))bullet++;
  if(s.tekkshotFlight?.forwardLeft<TEKKSHOT_FLIGHT_DEFAULT.forwardSeconds)jet++;
 }
 assert.ok(maxSpeed>1000);assert.equal(bullet,1);assert.ok(jet>0);
 const data=candidate.exportReplay();assert.deepEqual(data,baseline.exportReplay());
 const replay=prepareTekkshotPlayback(JSON.stringify(data),yard);while(!replay.done)replay.step();assert.equal(replay.final,data.final);
 console.log(hz+' Hz remapped exact final '+data.final+' peak '+maxSpeed.toFixed(2));
});
