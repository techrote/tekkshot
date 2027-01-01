// Actual menu/keyboard witness; never injects authoritative movement state.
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
 const context=await browser.newContext({viewport:{width:1280,height:720},acceptDownloads:true}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 const open=async()=>{await page.goto(origin+'/tekkshot.html?renderer=webgl');await page.waitForFunction(()=>!document.querySelector('#keyboard').disabled,{timeout:30000});await page.locator('#keyboard-bindings summary').click();};
 await open();assert.equal(await page.inputValue('#bind-forward'),'KeyW');
 const identity=await page.locator('#identity').textContent(),position=await page.locator('#position').textContent();
 await page.click('#bind-right');assert.equal(await page.inputValue('#bind-forward'),'KeyI');
 await page.selectOption('#bind-forward','KeyO');assert.equal(await page.inputValue('#bind-launch'),'KeyI');
 assert.equal(await page.locator('#identity').textContent(),identity);assert.equal(await page.locator('#position').textContent(),position);
 await open();assert.equal(await page.inputValue('#bind-forward'),'KeyO');assert.equal(await page.inputValue('#bind-launch'),'KeyI');
 for(const hz of [66,100]){
  await page.selectOption('#hz',String(hz));
  await page.click('#keyboard');
  await page.keyboard.down('w');await page.waitForTimeout(300);await page.keyboard.up('w');
  assert.ok(Number(await page.locator('#speed').textContent())<5,'Old W binding should be inactive');
  await page.keyboard.down('o');await page.waitForFunction(()=>Number(document.querySelector('#speed').textContent)>180);
  await page.keyboard.up('o');
  await page.keyboard.down('c');await page.keyboard.press('Space');await page.keyboard.up('c');
  await page.waitForFunction(()=>document.querySelector('#launch').textContent.includes('Bullet jump'));
  await page.keyboard.press('Escape');
  const download=page.waitForEvent('download');await page.click('#savereplay');const path=await (await download).path();
  const raw=await readFile(path,'utf8'),data=JSON.parse(raw);assert.equal(data.identity.hz,hz);
  const playback=prepareTekkshotPlayback(raw,yard);while(!playback.done)playback.step();assert.equal(playback.final,data.final);
 }
 await page.click('#bind-default');assert.equal(await page.inputValue('#bind-forward'),'KeyW');
 assert.equal(await page.inputValue('#bind-launch'),'KeyE');
 await open();assert.equal(await page.inputValue('#bind-forward'),'KeyW');assert.deepEqual(errors,[]);
 console.log('Keyboard binding browser witness: swap, persistence, remapped acceleration, old-key negative, bullet launch, pause, exact 66/100 Hz replay and restore');
}finally{await browser?.close();server.kill();}
