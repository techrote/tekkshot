// Ordinary controls on the existing Spindle Run; no injected gameplay state.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {prepareTekkshotPlayback} from './tekkshot-replay.mjs';
import {chain} from './tekkshot-chain.mjs';
const server=spawn(process.execPath,['tools/serve.mjs'],{env:{...process.env,HOST:'127.0.0.1',PORT:'0'},stdio:['ignore','pipe','inherit']});
let browser;
try{
 const [ready]=await once(server.stdout,'data'),origin=String(ready).match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];assert.ok(origin);
 browser=await chromium.launch({headless:true,executablePath:process.env.TEKKSHOT_BROWSER||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const context=await browser.newContext({viewport:{width:640,height:480},acceptDownloads:true}),page=await context.newPage(),errors=[],external=[];
 page.on('pageerror',e=>errors.push(e.message));await context.route('**/*',r=>{if(new URL(r.request().url()).origin===origin)return r.continue();external.push(r.request().url());return r.abort();});
 const wait=(fn,args)=>page.waitForFunction(fn,args,{timeout:25000});
 const open=async()=>{await page.goto(origin+'/tekkshot.html?map=chain&renderer=webgl');await wait(()=>!document.querySelector('#keyboard').disabled);};
 await open();assert.equal(await page.isChecked('#flightcoyote'),false);
 await page.check('#flightcoyote');await open();assert.equal(await page.isChecked('#flightcoyote'),true);
 // Longer permitted window only for browser timing; the native suite uses .09.
 await page.locator('#coyote').fill('.2');await page.locator('#coyote').press('Tab');
 for(const [enabled,hz] of [[true,66],[true,100],[false,66]]){
  await page.locator('#flightcoyote').setChecked(enabled);await page.selectOption('#hz',String(hz));
  await page.click('#keyboard');
  await wait(()=>document.querySelector('#drive').textContent.startsWith('GROUND'));
  await page.keyboard.down('w');
  await wait(()=>document.querySelector('#drive').textContent.startsWith('AIR'));
  await page.keyboard.down('Space');
  if(enabled)await wait(()=>document.querySelector('#launch').textContent==='Coyote jump');
  // Sustained Space resumes real vertical thrust after accepted coyote.
  await wait(()=>document.querySelector('#jet-ramp-readout').textContent.match(/Space (ramp|full thrust)/));
  await page.keyboard.up('Space');await page.keyboard.up('w');await page.keyboard.press('Escape');
  if(!enabled)assert.notEqual(await page.locator('#launch').textContent(),'Coyote jump');
  const [download]=await Promise.all([page.waitForEvent('download'),page.click('#savereplay')]);
  const raw=await readFile(await download.path(),'utf8'),data=JSON.parse(raw);
  assert.equal(data.identity.hz,hz);assert.equal(!!data.identity.profile.flightCoyote,enabled);
  const replay=prepareTekkshotPlayback(raw,chain);let coyote=0;
  while(!replay.done){replay.step();coyote+=replay.sim.state.events.filter(e=>e.type==='jump'&&e.technique==='coyote').length;}
  assert.equal(coyote,enabled?1:0);assert.equal(replay.final,data.final);
  assert.equal(replay.sim.state.falls,0);assert.equal(replay.sim.state.invalid,false);
  console.log('Flight edge grace',enabled,hz,'ticks',data.ticks,'coyote events',coyote,'final',data.final);
 }
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);console.log('Flight edge grace ordinary Chromium controls and independent replay verified on '+browser.version());
}finally{await browser?.close();server.kill();}
