// Browser witness is deliberately independent of renderer-specific telemetry.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
const server=spawn(process.execPath,['tools/serve.mjs'],{env:{...process.env,HOST:'127.0.0.1',PORT:'0'},stdio:['ignore','pipe','inherit']});
let browser;
try{
 const [ready]=await once(server.stdout,'data'),origin=String(ready).match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];assert.ok(origin);
 browser=await chromium.launch({headless:true,executablePath:process.env.TEKKSHOT_BROWSER||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const context=await browser.newContext({viewport:{width:1280,height:720}}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await page.goto(origin+'/tekkshot.html?flight=legacy&renderer=webgl');
 await page.waitForFunction(()=>!document.querySelector('#keyboard').disabled,{timeout:30000});
 await page.selectOption('#profile','tekkshot');assert.equal(await page.locator('#landing-coach').isVisible(),false);
 await page.check('#landing-coach-enabled');assert.match(await page.locator('#landing-coach').textContent(),/Make a jump/);
 await page.click('#keyboard');await page.keyboard.down('w');await page.waitForTimeout(400);
 await page.keyboard.press('Space');await page.keyboard.up('w');
 await page.waitForFunction(()=>document.querySelector('#landing-coach').textContent.includes('Clean landing #1'),{},{timeout:15000});
 await page.keyboard.press('Escape');const pos=await page.locator('#position').textContent();
 await page.uncheck('#landing-coach-enabled');assert.equal(await page.locator('#landing-coach').isVisible(),false);
 await page.check('#landing-coach-enabled');assert.match(await page.locator('#landing-coach').textContent(),/Clean landing #1/);assert.equal(await page.locator('#position').textContent(),pos);
 await page.selectOption('#profile','classic');assert.equal(await page.locator('#landing-coach').isVisible(),false);assert.equal(await page.locator('#landing-coach-enabled').isDisabled(),true);
 assert.deepEqual(errors,[]);
}finally{await browser?.close();server.kill();}
