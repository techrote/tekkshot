// Actual ordinary game-local keyboard input, no injected simulation state.
import assert from 'node:assert/strict';import {chromium} from 'playwright';import {spawn} from 'node:child_process';import {once} from 'node:events';import {readFile} from 'node:fs/promises';
import {prepareTekkshotPlayback} from './tekkshot-replay.mjs';import {yard} from './tekkshot-yard.mjs';
const server=spawn(process.execPath,['tools/serve.mjs'],{env:{...process.env,HOST:'127.0.0.1',PORT:'0'},stdio:['ignore','pipe','inherit']});let browser;
try{
 const [ready]=await once(server.stdout,'data'),origin=String(ready).match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];assert.ok(origin);
 browser=await chromium.launch({headless:true,executablePath:process.env.TEKKSHOT_BROWSER||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const context=await browser.newContext({viewport:{width:1280,height:800},acceptDownloads:true}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await page.goto(origin+'/tekkshot.html?flight=legacy&map=yard&renderer=webgl');await page.waitForFunction(()=>!document.querySelector('#keyboard').disabled,{timeout:30000});
 assert.match(await page.locator('#notice').textContent(),/Backend: webgl/i);assert.equal(await page.locator('#glidebrake').isChecked(),false);
 const hz=Number(process.env.TEKKSHOT_WITNESS_HZ||66);await page.locator('#hz').selectOption(String(hz));await page.locator('#glidebrake').check();assert.equal(await page.locator('#profile').inputValue(),'custom');
 assert.match(await page.locator('#notice').textContent(),/Movement settings saved locally/);
 await page.click('#keyboard');await page.keyboard.down('ArrowUp');try{await page.waitForFunction(()=>Number(document.querySelector('#view').textContent.match(/, (-?[0-9.]+)/)?.[1])>=60,{timeout:90000});}finally{await page.keyboard.up('ArrowUp');}
 const tick=async()=>Number((await page.locator('#stats').textContent()).match(/Tick (\d+)/)?.[1]);
 const begin=await tick();await page.keyboard.down('w');try{
  await page.waitForFunction(t=>Number(document.querySelector('#stats').textContent.match(/Tick (\d+)/)?.[1])>=t,begin+hz,{timeout:90000});
  await page.keyboard.down('c');try{await page.keyboard.press('Space');}finally{await page.keyboard.up('c');}
  await page.waitForFunction(()=>document.querySelector('#launch').textContent.includes('Bullet jump'),{timeout:30000});
 }finally{await page.keyboard.up('w');}
 await page.keyboard.down('q');await page.keyboard.down('ArrowDown');try{
  await page.waitForFunction(()=>document.querySelector('#drive').textContent.startsWith('AIR')&&Number(document.querySelector('#stats').textContent.match(/VY (-?[0-9.]+)/)?.[1])< -20,{timeout:90000});
  await page.keyboard.down('s');try{
   await page.waitForFunction(()=>document.querySelector('#drive').textContent.includes('glide-brake')&&Number(document.querySelector('#speed').textContent)<70,{timeout:90000});
   assert.match(await page.locator('#flight-feedback').textContent(),/airbrake/);
   if(process.env.TEKKSHOT_BROWSER_CAPTURE)await page.screenshot({path:process.env.TEKKSHOT_BROWSER_CAPTURE});
  }finally{await page.keyboard.up('s');}
  await page.waitForFunction(()=>document.querySelector('#drive').textContent.startsWith('GROUND'),{timeout:90000});
 }finally{await page.keyboard.up('ArrowDown');await page.keyboard.up('q');}
 assert.match(await page.locator('#stats').textContent(),/Falls 0/);assert.deepEqual(errors,[]);
 const finalVisible={tick:await tick(),position:await page.locator('#position').textContent(),speed:await page.locator('#speed').textContent()};
 await page.keyboard.press('Escape');assert.ok(await page.locator('#menu').isVisible());
 const [download]=await Promise.all([page.waitForEvent('download'),page.click('#savereplay')]);const raw=await readFile(await download.path(),'utf8'),data=JSON.parse(raw);
 assert.equal(data.identity.hz,hz);assert.equal(data.identity.profile.glideAirbrake,true);
 const replay=prepareTekkshotPlayback(raw,yard);let prev=null,previousContact=null,count=0,peak=0,minimum=Infinity,landingSpeed=null;
 while(!replay.done){const s=replay.step();assert.equal(s.invalid,false);assert.equal(s.falls,0);assert.equal(s.teleports,0);if(s.tekkshotAction==='glide-brake'&&s.contact==='AIR'&&prev){const h=Math.hypot(s.velocity[0],s.velocity[2]),old=Math.hypot(prev[0],prev[2]);assert.ok(Math.abs(h-Math.max(0,old-480/hz))<1e-6);assert.ok(s.velocity[2]<=1e-9);count++;peak=Math.max(peak,old);minimum=Math.min(minimum,h);}if(count&&landingSpeed===null&&previousContact!=='GROUND'&&s.contact==='GROUND')landingSpeed=Math.hypot(s.velocity[0],s.velocity[2]);prev=s.velocity.slice();previousContact=s.contact;}
 assert.equal(replay.final,data.final);assert.ok(count>=3);assert.ok(minimum<70);assert.ok(landingSpeed!==null&&landingSpeed<70,'actual first landing, not later grounded S input');assert.equal(replay.sim.state.contact,'GROUND');
 console.log(JSON.stringify({hz,...finalVisible,recordedTicks:data.ticks,identity:data.identity.key,final:data.final,brakeTicks:count,brakeStartSpeed:peak,brakeMinimum:minimum,landingSpeed,independentNodeReplay:'exact pass',errors}));
 await page.reload();await page.waitForFunction(()=>!document.querySelector('#keyboard').disabled,{timeout:30000});assert.equal(await page.locator('#glidebrake').isChecked(),true);assert.equal(await page.locator('#profile').inputValue(),'custom');await page.locator('#glidebrake').uncheck();assert.equal(await page.locator('#glidebrake').isChecked(),false);assert.deepEqual(errors,[]);
}finally{await browser?.close();server.kill();}
