// Isolated local browser witness. Ordinary UI/keyboard only.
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
 const open=async()=>{await page.goto(origin+'/tekkshot.html?renderer=webgl');await wait(()=>!document.querySelector('#keyboard').disabled&&document.querySelector('#lens-readout').dataset.bank!==undefined);};
 const bank=()=>page.locator('#lens-readout').getAttribute('data-bank').then(Number);
 const stable=()=>Promise.all(['#position','#view','#stats','#identity'].map(x=>page.locator(x).textContent()));
 await open();assert.equal(await page.isChecked('#camera-bank'),false);assert.equal(await bank(),0);
 await page.check('#camera-bank');await open();assert.equal(await page.isChecked('#camera-bank'),true);
 for(const hz of ['66','100']){
  await page.selectOption('#hz',hz);await page.click('#keyboard');
  await page.keyboard.down('d');await wait(()=>Number(document.querySelector('#lens-readout').dataset.bank)<-.004);assert.ok(await bank()>=-4*Math.PI/180);await page.keyboard.up('d');
  await page.keyboard.press('Escape');const frozen=await stable();
  await page.uncheck('#camera-bank');await wait(()=>Number(document.querySelector('#lens-readout').dataset.bank)===0);assert.deepEqual(await stable(),frozen);
  const [download]=await Promise.all([page.waitForEvent('download'),page.click('#savereplay')]);const bytes=await readFile(await download.path(),'utf8'),data=JSON.parse(bytes);
  const replay=prepareTekkshotPlayback(bytes,yard);while(!replay.done)replay.step();assert.equal(replay.final,data.final);assert.equal(data.identity.hz,Number(hz));
  await page.check('#camera-bank');
 }
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);console.log('Camera banking ordinary browser and replay verified on '+browser.version());
}finally{await browser?.close();server.kill();}
