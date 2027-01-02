// Ordinary browser inputs in game canvas; no injected simulation state.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {prepareTekkshotPlayback} from './tekkshot-replay.mjs';
import {yard} from './tekkshot-yard.mjs';
import {hashData} from './replay.mjs';
const server=spawn(process.execPath,['tools/serve.mjs'],{env:{...process.env,HOST:'127.0.0.1',PORT:'0'},stdio:['ignore','pipe','inherit']});
let browser;
try {
 const [ready]=await once(server.stdout,'data'),origin=String(ready).match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];assert.ok(origin);
 browser=await chromium.launch({headless:true,executablePath:process.env.TEKKSHOT_BROWSER||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const context=await browser.newContext({viewport:{width:1280,height:800},acceptDownloads:true}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:20000});
 await page.goto(origin+'/tekkshot.html?renderer=webgl');await wait(()=>!document.querySelector('#keyboard').disabled);
 assert.equal(await page.locator('#flight-enabled').isChecked(),true);
 const browserSceneHash=await page.evaluate(async()=>{const {yard}=await import('/tekkshot-yard.mjs');const {hashData}=await import('/replay.mjs');return hashData(yard);});assert.equal(browserSceneHash,hashData(yard));
 await page.click('#keyboard');await page.mouse.move(640,400);
 await page.mouse.down({button:'right'});await wait(()=>/SR50/.test(document.querySelector('#drive').textContent));await page.mouse.up({button:'right'});await wait(()=>/SR40/.test(document.querySelector('#drive').textContent));
 await page.keyboard.down('Shift');await wait(()=>/Shift jet [012]\./.test(document.querySelector('#flight-feedback').textContent));await page.keyboard.up('Shift');
 await page.keyboard.down('Space');await wait(()=>/Space jet [012]\./.test(document.querySelector('#flight-feedback').textContent));await page.keyboard.up('Space');
 await page.keyboard.press('r');
 // Walk to the near-east launch station: x=300, z=650, yaw=0.
 await page.keyboard.down('s');await wait(()=>Number(document.querySelector('#position').textContent.split(',')[2])>=630);await page.keyboard.up('s');await page.waitForTimeout(350);
 await page.keyboard.down('d');await wait(()=>Number(document.querySelector('#position').textContent.match(/XYZ ([^,]+)/)[1])>=280);await page.keyboard.up('d');
 await wait(()=>/E: Launch pg-launch-near-east/.test(document.querySelector('#flight-feedback').textContent));
 await page.keyboard.press('e');await wait(()=>/Launch pad pg-launch-near-east/.test(document.querySelector('#launch').textContent));
 await wait(()=>Number(document.querySelector('#stats').textContent.match(/VY ([^ ]+)/)[1])<-60);
 await page.mouse.down({button:'middle'});await wait(()=>/glide/.test(document.querySelector('#drive').textContent));await page.mouse.up({button:'middle'});
 // Use Chromium's ordinary standard back mouse button input.
 const cdp=await context.newCDPSession(page);
 await cdp.send('Input.dispatchMouseEvent',{type:'mousePressed',x:640,y:400,button:'back',buttons:8,clickCount:1});
 await wait(()=>/glide/.test(document.querySelector('#drive').textContent));
 await cdp.send('Input.dispatchMouseEvent',{type:'mouseReleased',x:640,y:400,button:'back',buttons:0,clickCount:1});
 await page.keyboard.press('Escape');
 const [download]=await Promise.all([page.waitForEvent('download'),page.click('#savereplay')]);const run=JSON.parse(await readFile(await download.path(),'utf8'));
 const replay=prepareTekkshotPlayback(JSON.stringify(run),yard);while(!replay.done)replay.step();assert.equal(replay.final,run.final);assert.ok(run.identity.profile.flightSuite);assert.deepEqual(errors,[]);
 console.log('Flight browser: real game mouse2, middle, back, forward/vertical jet, E launch and exact replay verified.');
} finally {await browser?.close();server.kill();}
