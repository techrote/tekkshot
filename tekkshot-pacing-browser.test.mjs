import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {prepareTekkshotPlayback} from './tekkshot-replay.mjs';
import {yard} from './tekkshot-yard.mjs';
const server=spawn(process.execPath,['tools/serve.mjs'],{env:{...process.env,HOST:'127.0.0.1',PORT:'0'},stdio:['ignore','pipe','inherit']});let browser;
try{
 const [ready]=await once(server.stdout,'data'),origin=String(ready).match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];assert.ok(origin);
 browser=await chromium.launch({headless:true,executablePath:process.env.TEKKSHOT_BROWSER||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const context=await browser.newContext({viewport:{width:1280,height:800},acceptDownloads:true}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await page.goto(origin+'/tekkshot.html?renderer=webgl');await page.waitForFunction(()=>!document.querySelector('#keyboard').disabled,null,{timeout:30000});
 await page.selectOption('#profile','tekkshot');await page.selectOption('#hz','66');assert.equal(await page.locator('#pace-progress').isVisible(),false);
 await page.locator('#pace-enabled').check();assert.match(await page.locator('#pace-progress').textContent(),/Run at 220/);
 await page.click('#keyboard');
 const wait=needle=>page.waitForFunction(n=>document.querySelector('#pace-progress').textContent.includes(n),needle,{timeout:30000});
 await page.keyboard.down('w');try{await wait('Release movement keys');}finally{await page.keyboard.up('w');}
 await wait('Accelerate to 220+ again');assert.ok(Number(await page.locator('#speed').textContent())<=10);
 await page.keyboard.down('w');try{await wait('Pace drill complete');}finally{await page.keyboard.up('w');}
 const result=await page.locator('#pace-progress').textContent(),speed=Number(await page.locator('#speed').textContent());assert.ok(speed>220);
 await page.keyboard.press('Escape');assert.equal(await page.locator('#menu').isVisible(),true);
 const [download]=await Promise.all([page.waitForEvent('download'),page.click('#savereplay')]);const raw=await readFile(await download.path(),'utf8'),data=JSON.parse(raw);
 const replay=prepareTekkshotPlayback(raw,yard);while(!replay.done)replay.step();assert.equal(replay.final,data.final);
 await page.locator('#loadreplay').setInputFiles(await download.path().then(path=>({name:'run.json',mimeType:'application/json',buffer:Buffer.from(raw)})));await page.waitForFunction(()=>!document.querySelector('#playreplay').disabled);
 await page.click('#playreplay');assert.equal(await page.locator('#pace-progress').isVisible(),false);
 await page.waitForFunction(()=>document.querySelector('#notice').textContent.includes('Replay finished'),null,{timeout:30000});
 await page.click('#keyboard');await page.keyboard.press('r');assert.match(await page.locator('#pace-progress').textContent(),/Run at 220/);await page.keyboard.press('Escape');
 await page.selectOption('#profile','classic');assert.equal(await page.locator('#pace-enabled').isDisabled(),true);assert.equal(await page.locator('#pace-progress').isVisible(),false);
 await page.selectOption('#profile','tekkshot');await page.locator('#pace-enabled').uncheck();assert.equal(await page.locator('#pace-progress').isVisible(),false);
 assert.deepEqual(errors,[]);console.log(JSON.stringify({result,speed,replayed:data.ticks,final:data.final,identity:data.identity.key,errors}));
}finally{await browser?.close();server.kill();}
