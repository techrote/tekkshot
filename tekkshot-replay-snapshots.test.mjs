import test from 'node:test';
import assert from 'node:assert/strict';
import {createTekkshotRun,prepareTekkshotPlaybackForScenes,TEKKSHOT_REPLAY_LIMITS} from './tekkshot-replay.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
import {TEKKSHOT_FLIGHT_DEFAULT} from './tekkshot-flight-systems.mjs';
import {city,ductRiserCity,sortingArcadeCity,bellowsCity,returnBendCity,spoolwayCity,weighlockCity,flumeCity,accumulatorCity,reelBridgeCity,quenchLockCity,filterpressCity,condensateCity,switchgearCity,recuperatorCity,recuperatorBrowserV22,counterflowCity,slipbankCity,legacyCity} from './tekkshot-city.mjs';
import {yard,legacyYard} from './tekkshot-yard.mjs';
import {chain} from './tekkshot-chain.mjs';
import {hashData} from './replay.mjs';
const modern={...TEKKSHOT_DEFAULT,unifiedStance:true,flightSuite:TEKKSHOT_FLIGHT_DEFAULT};
const cityScenes=[city,ductRiserCity,sortingArcadeCity,bellowsCity,returnBendCity,spoolwayCity,weighlockCity,flumeCity,accumulatorCity,reelBridgeCity,quenchLockCity,filterpressCity,condensateCity,switchgearCity,recuperatorCity,recuperatorBrowserV22,counterflowCity,slipbankCity,legacyCity];
const fixtures=[...cityScenes.map(scene=>[scene,cityScenes,scene===legacyCity?TEKKSHOT_DEFAULT:modern]),[yard,[yard,legacyYard],modern],[legacyYard,[yard,legacyYard],TEKKSHOT_DEFAULT],[chain,[chain],modern]];
test('all canonical and historical city scene hashes retain exact identity',()=>{
 assert.deepEqual(cityScenes.slice(1).map(hashData),['37a9d8159b60eb41','3d2c423df357e831','b47d0c319800055d','992f061169d0dd8d','e066af3c3cc38568','01c8372802cbee2c','5725000e6b640182','472b3fe5c61f1711','eec78124f5a2dec0','40cef7f9279ab2b5','8cf97cfc881a7428','0703e76d93a56fd1','6307ecc52a45cb11','cc18edc8df96115c','bdaff066a55f109a','f96c768da41d1c71','5c1c85c4048dbf30','6ffc951d6eb2b989']);
 assert.equal(recuperatorCity.id,recuperatorBrowserV22.id);assert.notEqual(hashData(recuperatorCity),hashData(recuperatorBrowserV22));
});
const runFor=(scene,hz,profile)=>{
 const run=createTekkshotRun(scene,{hz,launch:0,tekkshotProfile:profile});for(let i=0;i<hz;i++)run.step({forward:1});
 for(let i=0;i<hz;i++)run.step({forward:1,strafe:1,jump:i===2,glide:i>hz/2});return run.exportReplay();
};
for(const hz of [66,100]){
 for(const [scene,scenes,profile] of fixtures)test(hz+' Hz exact retained scene resolves and replays '+(scene.id??scene.name)+(scene===legacyYard?' (archived)':scene===recuperatorBrowserV22?' (historical Chrome v22)':''),()=>{
  const raw=runFor(scene,hz,profile),{scene:resolved,playback}=prepareTekkshotPlaybackForScenes(JSON.stringify(raw),scenes);assert.equal(resolved,scene);
  for(let i=0;i<2;i++){while(!playback.done)playback.step();assert.equal(playback.final,raw.final);playback.reset();}
  assert.deepEqual(playback.identity.profile,raw.identity.profile);
 });
}
test('unknown scene does not become an arbitrary or cross-map scene',()=>{
 const raw=runFor(yard,66,modern);
 assert.throws(()=>prepareTekkshotPlaybackForScenes(JSON.stringify(raw),cityScenes),/identity mismatch/);
 raw.identity.sceneHash='0000000000000000';
 assert.throws(()=>prepareTekkshotPlaybackForScenes(JSON.stringify(raw),[yard,legacyYard]),/identity mismatch/);
 assert.throws(()=>prepareTekkshotPlaybackForScenes('x'.repeat(TEKKSHOT_REPLAY_LIMITS.bytes+1),[yard]),/size limit/);
});
test('matched archived hash does not bypass full identity/checkpoint/frame validation',()=>{
 const raw=runFor(slipbankCity,100,modern),scenes=cityScenes,reject=(patch,pattern)=>{
  const changed=structuredClone(raw);patch(changed);assert.throws(()=>prepareTekkshotPlaybackForScenes(JSON.stringify(changed),scenes),pattern);
 };
 reject(r=>r.identity.key='tekkshot1-0000000000000000',/identity mismatch/);
 reject(r=>r.final='0000000000000000',/diverged/);
 reject(r=>r.checks[0][1]='0000000000000000',/diverged/);
 reject(r=>r.frames[0][5]=256,/frame/);
});
