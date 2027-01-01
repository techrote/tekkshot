// Ordinary game inputs, zero state injection. Headless browser qualification.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {prepareTekkshotPlayback} from './tekkshot-replay.mjs';
import {yard} from './tekkshot-yard.mjs';
const {chromium}=process.env.TEKKSHOT_PLAYWRIGHT?createRequire(import.meta.url)(process.env.TEKKSHOT_PLAYWRIGHT):await import('playwright');
const server=spawn(process.execPath,['tools/serve.mjs'],{env:{...process.env,HOST:'127.0.0.1',PORT:'0'},stdio:['ignore','pipe','inherit']});
let browser;
try{
 const [ready]=await once(server.stdout,'data'),origin=String(ready).match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];assert.ok(origin);
 browser=await chromium.launch({headless:true,executablePath:process.env.TEKKSHOT_BROWSER||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const hz of [66,100]){
  const context=await browser.newContext({viewport:{width:1280,height:800},acceptDownloads:true}),page=await context.newPage(),errors=[],external=[];
  page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>{if(r.request().url().startsWith(origin))return r.continue();external.push(r.request().url());return r.abort();});
  const wait=f=>page.waitForFunction(f,undefined,{timeout:25000});
  await page.goto(origin+'/tekkshot.html?renderer=webgl');await wait(()=>!document.querySelector('#keyboard').disabled);
  await page.selectOption('#hz',String(hz));await page.click('#keyboard');
  await wait(()=>document.querySelector('#momentum-label').textContent.includes('stationary'));
  assert.equal(await page.locator('#momentum-arrow').isVisible(),false);
  await page.keyboard.down('d');await wait(()=>document.querySelector('#momentum-label').textContent.includes('90° right'));assert.equal(await page.locator('#momentum-arrow').isVisible(),true);await page.keyboard.up('d');
  await page.keyboard.down('c');await wait(()=>document.querySelector('#drive').textContent.includes('CROUCHED'));await page.keyboard.press('Space');
  await wait(()=>document.querySelector('#launch').textContent.includes('Bullet jump')&&document.querySelector('#momentum-label').textContent.includes('forward overspeed'));await page.keyboard.up('c');
  await page.keyboard.down('Shift');await page.keyboard.down('Space');
  await wait(()=>document.querySelector('#jet-ramp-readout').textContent.includes('full thrust'));
  const observed=await page.locator('#jet-ramp-readout').textContent();
  if(process.env.TEKKSHOT_GUIDE_SCREENSHOT&&hz===100)await page.screenshot({path:process.env.TEKKSHOT_GUIDE_SCREENSHOT});
  await page.keyboard.up('Shift');await page.keyboard.up('Space');
  await page.keyboard.press('Escape');
  const [download]=await Promise.all([page.waitForEvent('download'),page.click('#savereplay')]),bytes=await readFile(await download.path(),'utf8'),data=JSON.parse(bytes);
  const replay=prepareTekkshotPlayback(bytes,yard);while(!replay.done)replay.step();assert.equal(replay.final,data.final);
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log(JSON.stringify({hz,observed,ticks:data.ticks,final:data.final,errors,external}));
  await context.close();
 }
}finally{await browser?.close();server.kill();}
