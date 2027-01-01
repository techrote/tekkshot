// Browser file selection and real replay playback; no injected simulation state.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {createTekkshotRun,prepareTekkshotPlayback} from './tekkshot-replay.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
import {TEKKSHOT_FLIGHT_DEFAULT} from './tekkshot-flight-systems.mjs';
import {city,counterflowCity,slipbankCity,legacyCity} from './tekkshot-city.mjs';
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
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:25000});
 const upload=run=>page.locator('#loadreplay').setInputFiles({name:'local-run.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(run))});
 const expectImport=async(run)=>{
  await upload(run);
  await wait(()=>/Local .*verified|identity mismatch|diverged/.test(document.querySelector('#notice').textContent));
  assert.ok(await page.locator('#playreplay').isEnabled(),await page.locator('#notice').textContent());
 };
 const snapshots=[];
 for(const [scene,hz,p] of [[legacyCity,66,{...TEKKSHOT_DEFAULT,unifiedStance:true}],[slipbankCity,100,profile],[counterflowCity,66,profile]]){
  const run=fixture(scene,hz,p);await expectImport(run);
  assert.match(await page.locator('#replayinfo').textContent(),/Archived layout/);
  assert.ok((await page.locator('#replayinfo').textContent()).includes(scene.id));
  await page.click('#playreplay');
  await wait(()=>document.querySelector('#location').textContent.includes('ARCHIVED REPLAY'));
  await wait(final=>document.querySelector('#notice').textContent.includes('Replay finished:')&&document.querySelector('#notice').textContent.includes(final),run.final);
  snapshots.push({id:scene.id,hz,ticks:run.ticks,final:run.final});
 }
 // While the older scene remains displayed, choose a current run, then
 // start normal play rather than watching it. Playback selection must not
 // change the live scene, run identity, or leave the archive label behind.
 const current=fixture(city,66);await expectImport(current);
 assert.match(await page.locator('#replayinfo').textContent(),/Current layout/);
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
 await page.click('#playreplay');await wait(final=>document.querySelector('#notice').textContent.includes('Replay finished:')&&document.querySelector('#notice').textContent.includes(final),archivedYard.final);
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 console.log(JSON.stringify({browser:browser.version(),snapshots,current:exported.identity.sceneHash,liveReplay:exported.final,incompatibleRefused:true,tamperedRefused:true,errors,external}));
 await context.close();
}finally{await browser?.close();server.kill();}
