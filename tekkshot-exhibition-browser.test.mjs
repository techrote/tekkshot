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
 const context=await browser.newContext({viewport:{width:1100,height:760},acceptDownloads:true}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await page.goto(origin+'/tekkshot.html?flight=legacy&renderer=webgl');
 const wait=(f,arg)=>page.waitForFunction(f,arg,{timeout:18000});
 await wait(()=>!document.querySelector('#keyboard').disabled);
 assert.equal(await page.locator('#exhibition-progress').isVisible(),false);
 await page.selectOption('#profile','classic');assert.equal(await page.locator('#exhibition-enabled').isDisabled(),true);
 await page.selectOption('#profile','tekkshot');await page.selectOption('#hz','66');
 await page.check('#exhibition-enabled');assert.equal(await page.locator('#combo-enabled').isChecked(),false);
 await page.click('#keyboard');
 await page.keyboard.down('ArrowUp');await wait(()=>Number(document.querySelector('#view').textContent.split(', ')[1].replace('°',''))>=36);await page.keyboard.up('ArrowUp');
 const banks=[];
 for(let k=0;k<3;k++){
  if(k){await page.keyboard.down('ArrowLeft');await wait(target=>Number(document.querySelector('#view').textContent.split(', ')[0].slice(5))>=target,k*89);await page.keyboard.up('ArrowLeft');}
  await page.keyboard.down('w');
  await wait(()=>Number(document.querySelector('#speed').textContent)>180);
  await page.keyboard.down('c');await wait(()=>document.querySelector('#drive').textContent.includes('slide'));
  await page.keyboard.press('Space');await wait(()=>document.querySelector('#combo-progress').textContent.includes('Bullet jump'));
  await page.keyboard.up('c');await page.keyboard.up('w');
  await page.keyboard.press('e');await wait(()=>document.querySelector('#combo-progress').textContent.includes('Rocket'));
  await page.keyboard.down('q');await wait(()=>document.querySelector('#combo-progress').textContent.includes('Glide'));
  await wait(k=>document.querySelector('#exhibition-progress').textContent.startsWith(k===2?'Exhibition complete':'Exhibition '+(k+1)+'/3'),k);
  await page.keyboard.up('q');banks.push(await page.locator('#exhibition-progress').textContent());
 }
 await page.keyboard.press('Escape');
 const result=await page.locator('#exhibition-progress').textContent();
 assert.match(result,/Exhibition complete • \d+ pts • new local best/);
 assert.match(await page.locator('#stats').textContent(),/Falls 0/);
 const [download]=await Promise.all([page.waitForEvent('download'),page.click('#savereplay')]);const source=await readFile(await download.path(),'utf8'),data=JSON.parse(source);
 await page.locator('#loadreplay').setInputFiles({name:'exhibition.json',mimeType:'application/json',buffer:Buffer.from(source)});
 await wait(()=>document.querySelector('#notice').textContent.includes('Local run verified'));
 await page.click('#playreplay');assert.equal(await page.locator('#exhibition-progress').isVisible(),false);
 await wait(()=>document.querySelector('#notice').textContent.includes('Replay finished:'));
 assert.equal(prepareTekkshotPlayback(source,yard).final,data.final);
 await page.reload();await wait(()=>!document.querySelector('#keyboard').disabled);
 assert.match(await page.locator('#exhibition-records').textContent(),/Local best • \d+ pts/);
 await page.check('#exhibition-enabled');await page.click('#keyboard');await page.keyboard.press('r');
 assert.match(await page.locator('#exhibition-progress').textContent(),/Exhibition 0\/3/);
 await page.keyboard.press('Escape');await page.uncheck('#exhibition-enabled');assert.equal(await page.locator('#exhibition-progress').isVisible(),false);
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({banks,result,ticks:data.ticks,final:data.final,replay:'exact browser and independent runtime',errors}));
 await context.close();
}finally{await browser?.close();server.kill();}
