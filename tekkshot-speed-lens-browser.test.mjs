// Actual local browser, ordinary movement/menu controls; no state injection.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {prepareTekkshotPlayback} from './tekkshot-replay.mjs';
import {yard} from './tekkshot-yard.mjs';

const server=spawn(process.execPath,['tools/serve.mjs'],{env:{...process.env,HOST:'127.0.0.1',PORT:'0'},stdio:['ignore','pipe','inherit']});
let browser;
try{
 const [ready]=await once(server.stdout,'data'),origin=String(ready).match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];assert.ok(origin);
 browser=await chromium.launch({headless:true,executablePath:process.env.TEKKSHOT_BROWSER||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const context=await browser.newContext({viewport:{width:1160,height:750},acceptDownloads:true}),page=await context.newPage(),errors=[],external=[];
 page.on('pageerror',e=>errors.push(e.message));await context.route('**/*',r=>{if(new URL(r.request().url()).origin===origin)return r.continue();external.push(r.request().url());return r.abort();});
 const wait=(f,a)=>page.waitForFunction(f,a,{timeout:30000});
 const value=()=>page.locator('#lens-readout').textContent().then(s=>Number(s.match(/FOV (\d+\.\d+)/)[1]));
 const identity=()=>page.locator('#identity').textContent();
 const stable=()=>Promise.all(['#position','#view','#stats','#identity'].map(x=>page.locator(x).textContent()));
 async function open(){
  await page.goto(origin+'/tekkshot.html?renderer=webgl');await wait(()=>!document.querySelector('#keyboard').disabled&&document.querySelector('#lens-readout').textContent.includes('FOV'));
 }
 async function bullet(){
  // A fresh crouch+jump at ordinary spawn, with a positive aim pitch.
  await page.keyboard.down('ArrowUp');await wait(()=>Number(document.querySelector('#view').textContent.match(/, (-?[\d.]+)°/)[1])>5);await page.keyboard.up('ArrowUp');
  await page.keyboard.down('c');await page.keyboard.press('Space');await page.keyboard.up('c');
  await wait(()=>document.querySelector('#launch').textContent.includes('Bullet jump')&&Number(document.querySelector('#speed').textContent)>1100);
 }
 async function exportVerified(){
  const [download]=await Promise.all([page.waitForEvent('download'),page.click('#savereplay')]);const bytes=await readFile(await download.path(),'utf8'),data=JSON.parse(bytes);
  const w=prepareTekkshotPlayback(bytes,yard);while(!w.done)w.step();assert.equal(w.final,data.final);
  return {bytes,data};
 }
 await open();assert.equal(await page.inputValue('#camera-lens'),'momentum');assert.equal(await value(),95);
 await page.click('#keyboard');const id=await identity();
 await bullet();await wait(()=>Number(document.querySelector('#lens-readout').textContent.match(/FOV (\d+\.\d+)/)[1])>100);
 const momentum=await value();assert.ok(momentum>100&&momentum<=104);assert.equal(await identity(),id);
 await page.keyboard.press('Escape');const frozen=await stable();
 await page.selectOption('#camera-lens','steady');await wait(()=>document.querySelector('#lens-readout').textContent.includes('95.0'));
 assert.deepEqual(await stable(),frozen);
 const run=await exportVerified();assert.equal(run.data.identity.hz,66);assert.ok(!('lens' in run.data.identity.profile));
 await page.click('#keyboard');await page.keyboard.press('r');await wait(()=>document.querySelector('#launch').textContent==='No launch recorded');await bullet();
 assert.equal(await value(),95);await page.keyboard.press('Escape');
 await page.selectOption('#camera-lens','wide');await open();assert.equal(await page.inputValue('#camera-lens'),'wide');assert.equal(await value(),103);
 await page.selectOption('#hz','100');await page.click('#keyboard');await bullet();
 await wait(()=>Number(document.querySelector('#lens-readout').textContent.match(/FOV (\d+\.\d+)/)[1])>108);
 const wide=await value();assert.ok(wide>108&&wide<=113);await page.keyboard.press('r');
 await wait(()=>document.querySelector('#lens-readout').textContent.includes('103.0'));await page.keyboard.press('Escape');
 // Archived/live watching still uses the exact original replay, independent of
 // camera preference and current live rate.
 await page.locator('#loadreplay').setInputFiles({name:'camera-run.json',mimeType:'application/json',buffer:Buffer.from(run.bytes)});
 await wait(()=>!document.querySelector('#playreplay').disabled);await page.click('#playreplay');
 await wait(()=>document.querySelector('#notice').textContent.startsWith('Replay finished:'));
 assert.ok((await page.locator('#notice').textContent()).includes(run.data.final));
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 console.log(JSON.stringify({browser:browser.version(),momentumPeakObserved:momentum,wideObserved:wide,steady:95,reset:103,replayFinal:run.data.final,replayTicks:run.data.ticks,errors,external}));
}finally{await browser?.close();server.kill();}
