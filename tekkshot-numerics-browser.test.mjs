// Same fixed input frames in independent runtimes, not an input automation or route demo.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createTekkshotRun,verifyTekkshotReplay} from './tekkshot-replay.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
import {chain} from './tekkshot-chain.mjs';
import {yard} from './tekkshot-yard.mjs';
const server=spawn(process.execPath,['tools/serve.mjs'],{env:{...process.env,HOST:'127.0.0.1',PORT:'0'},stdio:['ignore','pipe','inherit']});
let browser;
try{
 const [ready]=await once(server.stdout,'data'),origin=String(ready).match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];assert.ok(origin);
 browser=await chromium.launch({headless:true,executablePath:process.env.TEKKSHOT_BROWSER||undefined});
 const page=await browser.newPage();
 // Load a static resource (not the GPU app) and import exact shipped modules.
 await page.goto(origin+'/icon.svg');
 for(const hz of [66,100])for(const [name,scene] of [['chain',chain],['yard',yard]]){
  const inputs=Array.from({length:hz*8},(_,i)=>({
   forward:i<hz*2?1:i<hz*5?.75:0,strafe:i<hz?1:i<hz*3?-.3:0,
   yaw:.51+i/hz*.173,pitch:.37-(i%17)*.013,
   sr50:i<hz*1.3,ctrl:i>=hz*2&&i<hz*3,jump:i===hz||i===hz*2||i===hz*4,
   rocket:i===hz*2+23||i===hz*4+7,glide:i>hz*2&&i<hz*4,crouch:i>hz*5,clear:i===hz*6
  }));
  const settings={hz,launch:0,tekkshotProfile:TEKKSHOT_DEFAULT};
  const run=createTekkshotRun(scene,settings),snapshots=[];
  for(const frame of inputs){if(frame.clear)run.clearInput();snapshots.push(JSON.stringify(run.step(frame)));}
  const nodeReplay=run.exportReplay();
  const result=await page.evaluate(async({name,settings,inputs,nodeReplay})=>{
   const {createTekkshotRun,verifyTekkshotReplay}=await import('/tekkshot-replay.mjs');
   const scene=name==='chain'?(await import('/tekkshot-chain.mjs')).chain:(await import('/tekkshot-yard.mjs')).yard;
   const run=createTekkshotRun(scene,settings),snapshots=[];
   for(const frame of inputs){if(frame.clear)run.clearInput();snapshots.push(JSON.stringify(run.step(frame)));}
   return {snapshots,replay:run.exportReplay(),nodeVerified:verifyTekkshotReplay(nodeReplay,scene,settings).final};
  },{name,settings,inputs,nodeReplay});
  for(let i=0;i<snapshots.length;i++)assert.deepEqual(JSON.parse(result.snapshots[i]),JSON.parse(snapshots[i]),name+' '+hz+' Hz tick '+(i+1));
  assert.deepEqual(result.replay,nodeReplay);
  assert.equal(result.nodeVerified,nodeReplay.final);
  assert.equal(verifyTekkshotReplay(result.replay,scene,settings).final,nodeReplay.final);
  console.log(JSON.stringify({name,hz,ticks:inputs.length,exact:nodeReplay.final,identity:nodeReplay.identity.key}));
 }
}finally{await browser?.close();server.kill();}
