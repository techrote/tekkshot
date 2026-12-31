// Canonical input witness: ordinary game-local E, W, Space and arrow look.
// No injected player state, input access outside the game or browser shortcuts.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
const server=spawn(process.execPath,['tools/serve.mjs'],{env:{...process.env,HOST:'127.0.0.1',PORT:'0'},stdio:['ignore','pipe','inherit']});
let browser;
try{
 const [ready]=await once(server.stdout,'data'),origin=String(ready).match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];assert.ok(origin);
 browser=await chromium.launch({headless:true,executablePath:process.env.TEKKSHOT_BROWSER||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const context=await browser.newContext({viewport:{width:1280,height:800}}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await page.goto(origin+'/tekkshot.html?map=yard&renderer=webgl');
 await page.waitForFunction(()=>!document.querySelector('#keyboard').disabled,{timeout:30000});
 assert.match(await page.locator('#notice').textContent(),/Backend: webgl/i);
 assert.equal(await page.locator('#rocketheld').isChecked(),false);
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
 console.log(JSON.stringify({tick:await tick(),position:await page.locator('#position').textContent(),feedback:await page.locator('#flight-feedback').textContent(),errors}));
 await page.keyboard.press('Escape');await page.reload();await page.waitForFunction(()=>!document.querySelector('#keyboard').disabled,{timeout:30000});
 assert.equal(await page.locator('#rocketheld').isChecked(),true);assert.equal(await page.locator('#profile').inputValue(),'custom');
 await page.locator('#rocketheld').uncheck();assert.equal(await page.locator('#rocketheld').isChecked(),false);
}finally{await browser?.close();server.kill();}
