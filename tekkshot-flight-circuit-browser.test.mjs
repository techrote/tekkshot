// Real game input and observed HUD, local records and replay; no sim injection.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {createFlightCircuit,FLIGHT_CIRCUIT_STORAGE} from './tekkshot-flight-circuit.mjs';
import {prepareTekkshotPlayback} from './tekkshot-replay.mjs';
import {yard} from './tekkshot-yard.mjs';
const server=spawn(process.execPath,['tools/serve.mjs'],{env:{...process.env,HOST:'127.0.0.1',PORT:'0'},stdio:['ignore','pipe','inherit']});
let browser;
try {
 const [ready]=await once(server.stdout,'data'),origin=String(ready).match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];assert.ok(origin);
 browser=await chromium.launch({headless:true,executablePath:process.env.TEKKSHOT_BROWSER||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const hz of [66,100]){
  const context=await browser.newContext({viewport:{width:1280,height:800},acceptDownloads:true}),page=await context.newPage(),errors=[],external=[];
  page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',route=>{if(!route.request().url().startsWith(origin)){external.push(route.request().url());return route.abort();}return route.continue();});
  const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:25000});
  await page.goto(origin+'/tekkshot.html?renderer=webgl');await wait(()=>!document.querySelector('#keyboard').disabled);
  await page.selectOption('#hz',String(hz));assert.equal(await page.locator('#flight-enabled').isChecked(),true);
  await page.selectOption('#exhibition-kind','flight');await page.check('#exhibition-enabled');await page.click('#keyboard');
  await wait(()=>/Flight circuit 0\/3/.test(document.querySelector('#exhibition-progress').textContent));
  await page.keyboard.down('s');await wait(()=>Number(document.querySelector('#position').textContent.split(',')[2])>=630);await page.keyboard.up('s');await page.waitForTimeout(350);
  await page.keyboard.down('d');await wait(()=>Number(document.querySelector('#position').textContent.match(/XYZ ([^,]+)/)[1])>=280);await page.keyboard.up('d');
  await wait(()=>/E: Launch pg-launch-near-east/.test(document.querySelector('#flight-feedback').textContent));
  await page.keyboard.press('e');await wait(()=>/Flight circuit 1\/3/.test(document.querySelector('#exhibition-progress').textContent));
  // Landing is the card boundary. Both jets must actually spend fuel.
  await page.keyboard.down('Space');await page.keyboard.down('Shift');
  await wait(()=>{const m=document.querySelector('#exhibition-progress').textContent.match(/Shift (\d+\.\d+)\/0.20 s \| Space (\d+\.\d+)\/0.20 s/);return m&&+m[1]>=.3&&+m[2]>=.3;});
  await page.keyboard.up('Shift');await page.keyboard.up('Space');await wait(()=>/Flight circuit 2\/3/.test(document.querySelector('#exhibition-progress').textContent));
  await page.keyboard.press('Space');await wait(()=>Number(document.querySelector('#stats').textContent.match(/VY ([^ ]+)/)[1])<0);
  await page.keyboard.down('q');await wait(()=>/Flight circuit complete/.test(document.querySelector('#exhibition-progress').textContent));await page.keyboard.up('q');
  await page.keyboard.press('Escape');
  const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),FLIGHT_CIRCUIT_STORAGE);assert.equal(saved.length,1);assert.equal(saved[0].hz,hz);
  const [download]=await Promise.all([page.waitForEvent('download'),page.click('#savereplay')]);const run=JSON.parse(await readFile(await download.path(),'utf8'));
  const replay=prepareTekkshotPlayback(JSON.stringify(run),yard),c=createFlightCircuit(replay.identity);while(!replay.done)c.observe(replay.step());
  assert.equal(c.result.stage,3);assert.equal(c.result.ticks,saved[0].ticks);assert.equal(replay.final,run.final);
  await page.reload();await wait(()=>!document.querySelector('#keyboard').disabled);await page.selectOption('#exhibition-kind','flight');assert.match(await page.locator('#exhibition-records').textContent(),/Flight circuit local best/);
  await page.selectOption('#exhibition-kind','style');assert.match(await page.locator('#exhibition-records').textContent(),/No completed local exhibition/);
  assert.deepEqual(external,[]);assert.deepEqual(errors,[]);console.log(JSON.stringify({hz,ticks:c.result.ticks,earned:c.result.earned,replay:run.final}));await context.close();
 }
} finally{await browser?.close();server.kill();}
