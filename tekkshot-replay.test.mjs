import test from 'node:test';
import assert from 'node:assert/strict';
import {createTekkshotRun,verifyTekkshotReplay,tekkshotIdentity} from './tekkshot-replay.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
import {createSimulation} from './simulation.mjs';
import {yard} from './tekkshot-yard.mjs';
import {validateRunIdentity} from './replay.mjs';

for(const hz of [66,100]){
 test(hz+' Hz local input run retains all six actions, exact profile, scene and clear-input boundary',()=>{
  const options={hz,launch:0,tekkshotProfile:TEKKSHOT_DEFAULT},r=createTekkshotRun(yard,options);
  const run=(seconds,input)=>{for(let i=0;i<Math.floor(hz*seconds);i++)r.step(typeof input==='function'?input(i):input);};
  run(1,{strafe:-1});run(.35,{strafe:-1,crouch:true});
  run(.3,i=>({strafe:-1,crouch:true,jump:i===0}));
  r.clearInput();
  run(.5,{strafe:-1});run(.4,{forward:1,strafe:-1,sr50:true});
  r.step({jump:true,pitch:.6,ctrl:true});run(.2,{});
  r.step({rocket:true,pitch:.3});run(.8,{glide:true});r.clearInput();run(.1,{});
  const replay=r.exportReplay(),verified=verifyTekkshotReplay(JSON.stringify(replay),yard,options);
  assert.equal(verified.final,replay.final);assert.deepEqual(verified.state,r.sim.state);
  assert.deepEqual(verified.identity.profile,TEKKSHOT_DEFAULT);
  assert.ok(replay.frames.some(f=>f[6]===1));assert.equal(replay.frames.reduce((a,f)=>a|f[5],0),63);
  assert.throws(()=>validateRunIdentity(replay.identity));
  assert.throws(()=>verifyTekkshotReplay(replay,yard,{...options,tekkshotProfile:{...TEKKSHOT_DEFAULT,coyoteSeconds:.08}}),/identity/);
  assert.throws(()=>verifyTekkshotReplay(replay,yard,{...options,tekkshotProfile:{...TEKKSHOT_DEFAULT,crouchHalfHeight:10}}),/identity/);
  assert.throws(()=>verifyTekkshotReplay(replay,{...yard,spawn:[1,16,300]},options),/identity/);
  const wrong=structuredClone(replay);wrong.final='0000000000000000';assert.throws(()=>verifyTekkshotReplay(wrong,yard,options),/diverged/);
  const malformed=structuredClone(replay);malformed.frames[0][5]=64;assert.throws(()=>verifyTekkshotReplay(malformed,yard,options),/frame/);
  const mismatched=structuredClone(replay);mismatched.frames[0][0]++;assert.throws(()=>verifyTekkshotReplay(mismatched,yard,options),/duration/);
  const wrongChecks=structuredClone(replay);wrongChecks.checks[0][1]='0000000000000000';assert.throws(()=>verifyTekkshotReplay(wrongChecks,yard,options),/diverged/);
  assert.throws(()=>verifyTekkshotReplay(replay,yard,{...options,hz:hz===66?100:66}),/identity/);
 });
 test(hz+' Hz identity does not silently reinterpret old profile or Classic donor',()=>{
  const s=createSimulation(yard,{hz});
  assert.throws(()=>tekkshotIdentity(yard,s.settings),/current Tekkshot/);
  const r=createTekkshotRun(yard,{hz,tekkshotProfile:TEKKSHOT_DEFAULT});
  assert.throws(()=>r.exportReplay(),/at least one/);
  r.step({});const replay=r.exportReplay();replay.identity.physicsVersion='tekkshot-movement-4';
  assert.throws(()=>verifyTekkshotReplay(replay,yard,{hz,tekkshotProfile:TEKKSHOT_DEFAULT}),/identity/);
 });
}
