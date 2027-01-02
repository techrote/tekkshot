// Ordinary local browser witness, real W/Shift and arrow look; no state seeding.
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
 const context=await browser.newContext({viewport:{width:640,height:480},acceptDownloads:true}),page=await context.newPage(),errors=[],external=[];
 page.on('pageerror',e=>errors.push(e.message));await context.route('**/*',r=>{if(new URL(r.request().url()).origin===origin)return r.continue();external.push(r.request().url());return r.abort();});
 const wait=(f,a)=>page.waitForFunction(f,a,{timeout:30000});
 const open=async()=>{await page.goto(origin+'/tekkshot.html?renderer=webgl');await wait(()=>!document.querySelector('#keyboard').disabled);};
 await open();assert.equal(await page.locator('#profile').inputValue(),'flow');assert.equal(await page.isChecked('#flightcarve'),true);
 await page.uncheck('#flightcarve');await open();assert.equal(await page.isChecked('#flightcarve'),false);
 await page.selectOption('#profile','tekkshot');assert.equal(await page.isChecked('#flightcarve'),false);
 await page.selectOption('#profile','flow');await open();assert.equal(await page.isChecked('#flightcarve'),true);
 assert.equal(await page.locator('#profile').inputValue(),'flow');
 for(const [enabled,hz] of [[true,66],[true,100],[false,66]]){
  await page.locator('#flightcarve').setChecked(enabled);await page.selectOption('#hz',String(hz));
  await page.click('#keyboard');await wait(()=>document.querySelector('#drive').textContent.startsWith('GROUND'));
  await page.keyboard.down('w');await page.keyboard.down('Shift');
  await wait(()=>Number(document.querySelector('#speed').textContent)>=540);
  await page.keyboard.up('Shift');await page.keyboard.down('ArrowLeft');
  if(enabled)await wait(()=>document.querySelector('#drive').textContent.includes('carry-carve'));
  // Continue a real steering input for a bounded time, then ordinary release.
  await page.waitForTimeout(120);await page.keyboard.up('ArrowLeft');await page.keyboard.up('w');
  await page.keyboard.press('Escape');
  const [download]=await Promise.all([page.waitForEvent('download'),page.click('#savereplay')]);
  const raw=await readFile(await download.path(),'utf8'),data=JSON.parse(raw);
  assert.equal(data.identity.hz,hz);assert.equal(!!data.identity.profile.flightCarve,enabled);
  const replay=prepareTekkshotPlayback(raw,yard);let carves=0,prevSpeed=0,maxDelta=0;
  while(!replay.done){
   replay.step();const state=replay.sim.state,speed=Math.hypot(state.velocity[0],state.velocity[2]);
   if(state.tekkshotAction==='carry-carve'){carves++;maxDelta=Math.max(maxDelta,Math.abs(speed-prevSpeed));}
   prevSpeed=speed;
  }
  assert.equal(carves>0,enabled);if(enabled)assert.ok(maxDelta<1e-6,maxDelta);
  assert.equal(replay.final,data.final);assert.equal(replay.sim.state.falls,0);assert.equal(replay.sim.state.invalid,false);
  console.log('Carry carve',enabled,hz,'ticks',data.ticks,'carve ticks',carves,'max per-tick speed delta',maxDelta,'final',data.final);
 }
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);console.log('Carry carve ordinary Chromium controls and independent replay verified on '+browser.version());
}finally{await browser?.close();server.kill();}
