import test from 'node:test';
import assert from 'node:assert/strict';
import {TEKKSHOT_NUMERICS as m,TEKKSHOT_NUMERICS_ID} from './tekkshot-numerics.mjs';
import {createTekkshotRun,verifyTekkshotReplay} from './tekkshot-replay.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
import {yard} from './tekkshot-yard.mjs';
test('ordered trig accuracy, monotone magnitude and quadrant boundaries',()=>{
 for(let i=-10000;i<=10000;i++){
  const x=i*.03731;assert.ok(Math.abs(m.sin(x)-Math.sin(x))<2e-14);assert.ok(Math.abs(m.cos(x)-Math.cos(x))<2e-14);
 }
 for(const x of [-1e9,-1e6,-Math.PI/2,0,Math.PI/2,1e6,1e9]){
  assert.ok(Math.abs(m.sin(x)-Math.sin(x))<2e-7);assert.ok(Math.abs(m.cos(x)-Math.cos(x))<2e-7);
  assert.ok(Math.abs(m.sin(x)**2+m.cos(x)**2-1)<2e-14);
 }
 for(const values of [[0,0],[3,4],[1e-300,1e-300],[1e300,1e300],[-101.3,91.5,27.25]]){
  const expected=Math.hypot(...values),actual=m.hypot(...values);assert.ok(Math.abs(actual-expected)<=Math.abs(expected)*5e-16);
 }
});
test('new replay identity states contract and rejects old movement version explicitly',()=>{
 const options={hz:66,launch:0,tekkshotProfile:TEKKSHOT_DEFAULT},r=createTekkshotRun(yard,options);
 for(let i=0;i<70;i++)r.step({forward:1,yaw:.8+i*.007});
 const replay=r.exportReplay();assert.equal(replay.identity.numerics,TEKKSHOT_NUMERICS_ID);
 assert.equal(replay.identity.triggerCollation,'utf16-code-unit');
 const older=structuredClone(replay);delete older.identity.numerics;older.identity.physicsVersion='tekkshot-movement-5';
 assert.throws(()=>verifyTekkshotReplay(older,yard,options),/identity mismatch/);
 const corrupted=structuredClone(replay);corrupted.checks[0][1]='0000000000000000';
 assert.throws(()=>verifyTekkshotReplay(corrupted,yard,options),/diverged/);
});
