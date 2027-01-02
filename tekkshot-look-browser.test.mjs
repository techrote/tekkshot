// Real keyboard/menu witness; no injected simulation state.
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
 const readyPage=async()=>{await page.goto(origin+'/tekkshot.html?flight=legacy&renderer=webgl');await page.waitForFunction(()=>!document.querySelector('#keyboard').disabled,{timeout:30000});};
 const pitch=async()=>Number((await page.locator('#view').textContent()).match(/, (-?[0-9.]+)°/)[1]);
 const y=async()=>Number((await page.locator('#position').textContent()).match(/, (-?[0-9.]+),/)[1]);
 const change=async(id,value)=>{await page.fill(id,value);await page.locator(id).press('Tab');};
 await readyPage();assert.equal(await page.inputValue('#look-mouse'),'0.0025');assert.equal(await page.inputValue('#look-keyboard'),'2');
 const identity=await page.locator('#identity').textContent();await change('#look-mouse','0.006');await change('#look-keyboard','4');await page.check('#look-invert');assert.equal(await page.locator('#identity').textContent(),identity);
 await readyPage();assert.equal(await page.inputValue('#look-mouse'),'0.006');assert.equal(await page.inputValue('#look-keyboard'),'4');assert.equal(await page.isChecked('#look-invert'),true);
 await page.click('#keyboard');await page.keyboard.down('ArrowUp');await page.waitForFunction(()=>Number(document.querySelector('#view').textContent.match(/, (-?[0-9.]+)°/)[1])<-15);await page.keyboard.up('ArrowUp');assert.ok(await pitch()<-15);
 await page.keyboard.press('Escape');const pos=await page.locator('#position').textContent();await page.click('#look-reset');assert.equal(await page.locator('#position').textContent(),pos);assert.equal(await page.inputValue('#look-keyboard'),'2');assert.equal(await page.isChecked('#look-invert'),false);
 await change('#look-keyboard','4');await page.click('#keyboard');await page.keyboard.down('ArrowUp');await page.waitForFunction(()=>Number(document.querySelector('#view').textContent.match(/, (-?[0-9.]+)°/)[1])>25);await page.keyboard.up('ArrowUp');assert.ok(await pitch()>25);
 const before=await y();await page.keyboard.down('c');await page.keyboard.press('Space');await page.keyboard.up('c');await page.waitForFunction(()=>document.querySelector('#launch').textContent.includes('Bullet jump'));await page.waitForFunction(y0=>Number(document.querySelector('#position').textContent.match(/, (-?[0-9.]+),/)[1])>y0+8,before);
 await page.keyboard.press('Escape');
 await page.selectOption('#hz','100');assert.match(await page.locator('#identity').textContent(),/100 Hz/);
 await page.click('#keyboard');await page.keyboard.down('ArrowUp');await page.waitForFunction(()=>Number(document.querySelector('#view').textContent.match(/, (-?[0-9.]+)°/)[1])>25);await page.keyboard.up('ArrowUp');
 const before100=await y();await page.keyboard.down('c');await page.keyboard.press('Space');await page.keyboard.up('c');await page.waitForFunction(()=>document.querySelector('#launch').textContent.includes('Bullet jump'));await page.waitForFunction(y0=>Number(document.querySelector('#position').textContent.match(/, (-?[0-9.]+),/)[1])>y0+8,before100);
 await page.keyboard.press('Escape');assert.deepEqual(errors,[]);console.log('look browser witness: persistence, inverted pitch, reset retained position, normal look and accepted rising bullet jump at 66/100 Hz');
}finally{await browser?.close();server.kill();}
