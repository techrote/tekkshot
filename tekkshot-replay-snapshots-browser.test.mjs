// Browser file selection and real replay playback; no injected simulation state.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {createTekkshotRun,prepareTekkshotPlayback} from './tekkshot-replay.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
import {TEKKSHOT_FLIGHT_DEFAULT} from './tekkshot-flight-systems.mjs';
import {city,ductRiserCity,sortingArcadeCity,bellowsCity,returnBendCity,spoolwayCity,weighlockCity,flumeCity,accumulatorCity,reelBridgeCity,quenchLockCity,filterpressCity,condensateCity,switchgearCity,recuperatorCity,recuperatorBrowserV22,counterflowCity,slipbankCity,legacyCity} from './tekkshot-city.mjs';
import {accumulatorWitness} from './tekkshot-city-accumulator-witness.mjs';
import {routeWitness} from './tekkshot-city-condensate-witness.mjs';
import {yard,legacyYard} from './tekkshot-yard.mjs';
const profile={...TEKKSHOT_DEFAULT,unifiedStance:true,flightSuite:TEKKSHOT_FLIGHT_DEFAULT};
const fixture=(scene,hz,p=profile)=>{
 const run=createTekkshotRun(scene,{hz,launch:0,tekkshotProfile:p});
 for(let i=0;i<hz;i++)run.step({forward:1});
 for(let i=0;i<Math.round(hz*.5);i++)run.step({forward:1,crouch:true,jump:i===3,pitch:.2});
 return run.exportReplay();
};
const server=spawn(process.execPath,['tools/serve.mjs'],{env:{...process.env,HOST:'127.0.0.1',PORT:'0'},stdio:['ignore','pipe','inherit']});
let browser;
try{
 const [ready]=await once(server.stdout,'data'),origin=String(ready).match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];assert.ok(origin);
 browser=await chromium.launch({headless:true,executablePath:process.env.TEKKSHOT_BROWSER||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const context=await browser.newContext({viewport:{width:1160,height:750},acceptDownloads:true}),page=await context.newPage(),errors=[],external=[];
 page.on('pageerror',e=>errors.push(e.message));await context.route('**/*',r=>{if(!r.request().url().startsWith(origin)){external.push(r.request().url());return r.abort();}return r.continue();});
 await page.goto(origin+'/tekkshot.html?map=city&renderer=webgl');
 await page.waitForFunction(()=>!document.querySelector('#keyboard').disabled);
 const sceneHashes=await page.evaluate(async()=>{const {city,ductRiserCity,sortingArcadeCity,bellowsCity,returnBendCity,spoolwayCity,weighlockCity,flumeCity,accumulatorCity,reelBridgeCity,quenchLockCity,filterpressCity,condensateCity,switchgearCity,recuperatorCity,recuperatorBrowserV22,counterflowCity,slipbankCity,legacyCity}=await import('./tekkshot-city.mjs'),{hashData}=await import('./replay.mjs');return [city,ductRiserCity,sortingArcadeCity,bellowsCity,returnBendCity,spoolwayCity,weighlockCity,flumeCity,accumulatorCity,reelBridgeCity,quenchLockCity,filterpressCity,condensateCity,switchgearCity,recuperatorCity,recuperatorBrowserV22,counterflowCity,slipbankCity,legacyCity].map(hashData);});
 assert.deepEqual(sceneHashes,['f899523aaddf07d6','37a9d8159b60eb41','3d2c423df357e831','b47d0c319800055d','992f061169d0dd8d','e066af3c3cc38568','01c8372802cbee2c','5725000e6b640182','472b3fe5c61f1711','eec78124f5a2dec0','40cef7f9279ab2b5','8cf97cfc881a7428','0703e76d93a56fd1','6307ecc52a45cb11','cc18edc8df96115c','bdaff066a55f109a','f96c768da41d1c71','5c1c85c4048dbf30','6ffc951d6eb2b989']);
 const wait=async(fn,arg)=>{try{return await page.waitForFunction(fn,arg,{timeout:75000});}catch(error){console.error('WAIT',JSON.stringify({arg,status:await page.evaluate(()=>({playing:document.body.classList.contains('playing'),notice:document.querySelector('#notice').textContent,info:document.querySelector('#replayinfo').textContent,identity:document.querySelector('#identity').textContent,location:document.querySelector('#location').textContent})),errors}));throw error;}};
 const upload=run=>page.locator('#loadreplay').setInputFiles({name:'local-run.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(run))});
 const expectImport=async(run)=>{
  await upload(run);
  await wait(key=>/Local .*verified/.test(document.querySelector('#notice').textContent)&&document.querySelector('#replayinfo').textContent.includes(key),run.identity.key);
  assert.ok(await page.locator('#playreplay').isEnabled(),await page.locator('#notice').textContent());
 };
 const snapshots=[];
 for(const [scene,hz,p] of [[ductRiserCity,66,profile],[sortingArcadeCity,66,profile],[bellowsCity,66,profile],[returnBendCity,66,profile],[spoolwayCity,66,profile],[weighlockCity,66,profile],[flumeCity,66,profile],[legacyCity,66,{...TEKKSHOT_DEFAULT,unifiedStance:true}],[slipbankCity,100,profile],[counterflowCity,66,profile],[recuperatorCity,100,profile],[recuperatorBrowserV22,66,profile],[switchgearCity,100,profile],[condensateCity,66,profile],[filterpressCity,100,profile],[quenchLockCity,66,profile],[reelBridgeCity,100,profile],[accumulatorCity,66,profile]]){
  const run=fixture(scene,hz,p);await expectImport(run);
  assert.match(await page.locator('#replayinfo').textContent(),/Archived layout/);
  assert.ok((await page.locator('#replayinfo').textContent()).includes(scene.id));
  await page.click('#playreplay');
  await wait(key=>document.body.classList.contains('playing')&&document.querySelector('#location').textContent.includes('ARCHIVED REPLAY')&&document.querySelector('#notice').textContent.includes('Watching archived replay: '+key),run.identity.key);
  await wait(({key,final,ticks})=>!document.body.classList.contains('playing')&&document.querySelector('#identity').textContent.includes(key+' / REPLAY '+ticks+'/'+ticks)&&document.querySelector('#notice').textContent.includes('Replay finished:')&&document.querySelector('#notice').textContent.includes(final),{key:run.identity.key,final:run.final,ticks:run.ticks});
  snapshots.push({id:scene.id,sceneHash:run.identity.sceneHash,hz,ticks:run.ticks,final:run.final});
 }
 // While the older scene remains displayed, choose a current run, then
 // start normal play rather than watching it. Playback selection must not
 // change the live scene, run identity, or leave the archive label behind.
 const crossing=routeWitness(66,'accumulatorGrade');
 const current=crossing.run.exportReplay();await expectImport(current);
 assert.equal(current.identity.sceneHash,sceneHashes[0]);
 assert.match(await page.locator('#replayinfo').textContent(),/Current layout/);
 // Actually watch the canonical v28 too, then re-enter live play without inheriting replay state.
 await page.click('#playreplay');
 await wait(key=>document.body.classList.contains('playing')&&document.querySelector('#notice').textContent.includes('Watching current replay: '+key),current.identity.key);
 await wait(()=>{const p=document.querySelector('#position').textContent.replace('XYZ ','').split(',').map(Number);return p[0]>-1200&&p[0]<-1010&&p[1]<17&&p[2]>159&&p[2]<171;});
 const deck=await page.locator('#position').textContent();
 if(process.env.TEKKSHOT_ACCUMULATOR_SCREENSHOT)await page.screenshot({path:process.env.TEKKSHOT_ACCUMULATOR_SCREENSHOT});
 await wait(({key,final,ticks})=>!document.body.classList.contains('playing')&&document.querySelector('#identity').textContent.includes(key+' / REPLAY '+ticks+'/'+ticks)&&document.querySelector('#notice').textContent.includes('Replay finished:')&&document.querySelector('#notice').textContent.includes(final),{key:current.identity.key,final:current.final,ticks:current.ticks});
 // Watch the two actual jet crown contacts from a native-generated fixture.
 const jet=accumulatorWitness(66).d.run.exportReplay();await expectImport(jet);await page.click('#playreplay');
 await wait(key=>document.body.classList.contains('playing')&&document.querySelector('#notice').textContent.includes('Watching current replay: '+key),jet.identity.key);
 await wait(()=>{const p=document.querySelector('#position').textContent.replace('XYZ ','').split(',').map(Number);return p[0]>-1110&&p[0]<-1030&&Math.abs(p[1]-88)<1;});
 if(process.env.TEKKSHOT_CROWN_SCREENSHOT)await page.screenshot({path:process.env.TEKKSHOT_CROWN_SCREENSHOT});
 await wait(()=>{const p=document.querySelector('#position').textContent.replace('XYZ ','').split(',').map(Number);return p[0]>-1210&&p[0]<-1120&&Math.abs(p[1]-152)<1;});
 await wait(({key,final,ticks})=>!document.body.classList.contains('playing')&&document.querySelector('#identity').textContent.includes(key+' / REPLAY '+ticks+'/'+ticks)&&document.querySelector('#notice').textContent.includes(final),{key:jet.identity.key,final:jet.final,ticks:jet.ticks});
 await page.click('#keyboard');await wait(()=>!document.querySelector('#location').textContent.includes('REPLAY'));
 await page.keyboard.down('w');await wait(()=>Number(document.querySelector('#stats').textContent.match(/Tick (\d+)/)[1])>40);await page.keyboard.up('w');
 await page.keyboard.press('Escape');
 const [download]=await Promise.all([page.waitForEvent('download'),page.click('#savereplay')]);
 const exported=JSON.parse(await readFile(await download.path(),'utf8'));
 assert.equal(exported.identity.sceneHash,current.identity.sceneHash);
 const verified=prepareTekkshotPlayback(JSON.stringify(exported),city);while(!verified.done)verified.step();assert.equal(verified.final,exported.final);
 // Incompatible and tampered inputs never replace the verified selection.
 await upload(fixture(yard,66));await wait(()=>document.querySelector('#notice').textContent.includes('identity mismatch'));
 assert.match(await page.locator('#replayinfo').textContent(),/Current layout/);
 const tampered=fixture(slipbankCity,100);tampered.final='0000000000000000';
 await upload(tampered);await wait(()=>document.querySelector('#notice').textContent.includes('diverged'));
 assert.match(await page.locator('#replayinfo').textContent(),/Current layout/);
 // Also exercise the formerly supported archived yard, which has no scene id.
 await page.goto(origin+'/tekkshot.html?map=yard&renderer=webgl');
 await wait(()=>!document.querySelector('#keyboard').disabled);
 const archivedYard=fixture(legacyYard,66,TEKKSHOT_DEFAULT);await expectImport(archivedYard);
 const yardInfo=await page.locator('#replayinfo').textContent();
 assert.match(yardInfo,/Archived layout: Switchyard/);assert.doesNotMatch(yardInfo,/undefined/);
 // Start/cancel/restart the same selection: prior success cannot masquerade as the new run.
 await page.click('#playreplay');await wait(()=>document.body.classList.contains('playing')&&document.querySelector('#notice').textContent.includes('Watching archived replay:'));
 await page.keyboard.press('Escape');await wait(()=>!document.body.classList.contains('playing')&&document.querySelector('#notice').textContent.includes('Replay stopped:'));
 assert.match(await page.locator('#replayinfo').textContent(),/Archived layout: Switchyard/);
 await page.click('#playreplay');await wait(key=>document.body.classList.contains('playing')&&document.querySelector('#notice').textContent.includes('Watching archived replay: '+key),archivedYard.identity.key);
 await wait(({key,final,ticks})=>!document.body.classList.contains('playing')&&document.querySelector('#identity').textContent.includes(key+' / REPLAY '+ticks+'/'+ticks)&&document.querySelector('#notice').textContent.includes('Replay finished:')&&document.querySelector('#notice').textContent.includes(final),{key:archivedYard.identity.key,final:archivedYard.final,ticks:archivedYard.ticks});
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 console.log(JSON.stringify({browser:browser.version(),sceneHashes,snapshots,current:exported.identity.sceneHash,deck,crossingTicks:current.ticks,liveReplay:exported.final,incompatibleRefused:true,tamperedRefused:true,stopRestart:true,canonicalWatched:true,jetCrownTicks:jet.ticks,jetFinal:jet.final,errors,external}));
 await context.close();
}finally{await browser?.close();server.kill();}
