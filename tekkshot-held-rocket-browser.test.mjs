// Canonical input witness: ordinary game-local E, W, Space and arrow look.
// No injected player state, input access outside the game or browser shortcuts.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {prepareTekkshotPlayback} from './tekkshot-replay.mjs';
import {yard} from './tekkshot-yard.mjs';
const server=spawn(process.execPath,['tools/serve.mjs'],{env:{...process.env,HOST:'127.0.0.1',PORT:'0'},stdio:['ignore','pipe','inherit']});
const witnessHz=Number(process.env.TEKKSHOT_WITNESS_HZ||66);assert.ok([66,100].includes(witnessHz));
let browser;
try{
 const [ready]=await once(server.stdout,'data'),origin=String(ready).match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];assert.ok(origin);
 browser=await chromium.launch({headless:true,executablePath:process.env.TEKKSHOT_BROWSER||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const context=await browser.newContext({viewport:{width:1280,height:800},acceptDownloads:true}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await page.goto(origin+'/tekkshot.html?flight=legacy&map=yard&renderer=webgl');
 await page.waitForFunction(()=>!document.querySelector('#keyboard').disabled,{timeout:30000});
 assert.match(await page.locator('#notice').textContent(),/Backend: webgl/i);
 assert.equal(await page.locator('#rocketheld').isChecked(),false);
 await page.locator('#hz').selectOption(String(witnessHz));
 await page.locator('#rocketheld').check();assert.equal(await page.locator('#profile').inputValue(),'custom');
 assert.match(await page.locator('#notice').textContent(),/Movement settings saved locally/);
 await page.click('#keyboard');
 await page.keyboard.down('ArrowUp');try{await page.waitForFunction(()=>Number(document.querySelector('#view').textContent.match(/, (-?[0-9.]+)/)?.[1])>68,{timeout:90000});}finally{await page.keyboard.up('ArrowUp');}
 const tick=async()=>Number((await page.locator('#stats').textContent()).match(/Tick (\d+)/)?.[1]);
 const start=await tick();await page.keyboard.down('w');
 try{
  await page.waitForFunction(t=>Number(document.querySelector('#stats').textContent.match(/Tick (\d+)/)?.[1])>=t,start+Number(await page.locator('#hz').inputValue()),{timeout:90000});
  await page.keyboard.press('Space');
  await page.waitForFunction(()=>Number(document.querySelector('#position').textContent.replace('XYZ ','').split(',')[1])>20,{timeout:30000});
  await page.keyboard.down('e');try{
   await page.waitForFunction(()=>Number(document.querySelector('#position').textContent.replace('XYZ ','').split(',')[1])>168,{timeout:90000});
   assert.match(await page.locator('#flight-feedback').textContent(),/E: (recharge|held)/i);
  }finally{await page.keyboard.up('e');}
 }finally{await page.keyboard.up('w');}
 await page.waitForFunction(()=>document.querySelector('#drive').textContent.startsWith('GROUND'),{timeout:90000});
 assert.match(await page.locator('#stats').textContent(),/Falls 0/);assert.deepEqual(errors,[]);
 const landed={tick:await tick(),position:await page.locator('#position').textContent(),feedback:await page.locator('#flight-feedback').textContent()};
 await page.keyboard.press('Escape');
 assert.equal(await page.locator('#menu').isVisible(),true);
 // Export actual accepted ordinary-key browser inputs. Replay verification is
 // strict, and the independent Node runtime then counts actual thrust events.
 const [download]=await Promise.all([page.waitForEvent('download'),page.click('#savereplay')]);
 const source=await readFile(await download.path(),'utf8'),data=JSON.parse(source);
 assert.equal(data.identity.hz,witnessHz);assert.equal(data.identity.profile.rocketHeldPulse,true);
 assert.ok(data.frames.some(f=>(f[5]&8)!==0&&f[0]>1),'real sustained E run is recorded');
 const replay=prepareTekkshotPlayback(source,yard),pulses=[];
 let peakY=0;
 while(!replay.done){
  const s=replay.step();peakY=Math.max(peakY,s.position[1]);
  assert.equal(s.invalid,false);assert.equal(s.falls,0);assert.equal(s.teleports,0);
  for(const e of s.events)if(e.type==='rocket'){assert.ok(e.thrust>0&&e.thrust<=180);pulses.push({tick:e.tick,thrust:e.thrust});}
 }
 assert.equal(replay.final,data.final);assert.equal(replay.sim.state.contact,'GROUND');
 assert.ok(pulses.length>=2,'actual browser sustained E has multiple accepted native simulation pulses');
 const intervals=pulses.slice(1).map((p,i)=>p.tick-pulses[i].tick);
 assert.ok(intervals.every(dt=>dt>=Math.ceil(.32*witnessHz)),'accepted pulses obey actual fixed-tick cooldown');
 assert.ok(peakY>168);
 // Ordinary local browser import/watch uses the same exact strict fingerprint.
 await page.locator('#loadreplay').setInputFiles({name:'held-rocket.json',mimeType:'application/json',buffer:Buffer.from(source)});
 await page.waitForFunction(()=>document.querySelector('#notice').textContent.includes('Local run verified'),{timeout:30000});
 await page.click('#playreplay');
 await page.waitForFunction(()=>document.querySelector('#notice').textContent.includes('Replay finished:'),{timeout:90000});
 assert.ok((await page.locator('#notice').textContent()).includes(data.final));
 if(process.env.TEKKSHOT_BROWSER_CAPTURE)await page.screenshot({path:process.env.TEKKSHOT_BROWSER_CAPTURE});
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({hz:witnessHz,...landed,recordedTicks:data.ticks,identity:data.identity.key,final:data.final,pulses,intervals,peakY,browserReplay:'exact pass',independentNodeReplay:'exact pass',errors}));
 await page.reload();await page.waitForFunction(()=>!document.querySelector('#keyboard').disabled,{timeout:30000});
 assert.equal(await page.locator('#rocketheld').isChecked(),true);assert.equal(await page.locator('#profile').inputValue(),'custom');
 await page.locator('#rocketheld').uncheck();assert.equal(await page.locator('#rocketheld').isChecked(),false);
}finally{await browser?.close();server.kill();}
