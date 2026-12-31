// Opt-in ordinary browser entry/keyboard smoke. Local isolated port, no test-only movement hooks.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
const server=spawn(process.execPath,['tools/serve.mjs',...(process.env.TEKKSHOT_STATIC_ROOT?[process.env.TEKKSHOT_STATIC_ROOT]:[])],{env:{...process.env,HOST:'127.0.0.1',PORT:'0'},stdio:['ignore','pipe','inherit']});
let browser;
try{
 const [output]=await once(server.stdout,'data'),origin=String(output).match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];assert.ok(origin);
 browser=await chromium.launch({headless:true,executablePath:process.env.TEKKSHOT_BROWSER||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const context=await browser.newContext({viewport:{width:960,height:640}}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await page.goto(origin+'/tekkshot.html?renderer=webgl');
 await page.waitForFunction(()=>!document.querySelector('#keyboard').disabled,{timeout:20000});
 assert.match(await page.locator('#notice').textContent(),/Backend: webgl/i);
 const version=await page.locator('#identity').textContent();assert.match(version,/tekkshot-movement-2/);
 await page.click('#keyboard');await page.keyboard.down('w');
 await page.waitForFunction(()=>Number(document.querySelector('#speed').textContent)>=249);
 const normal=Number(await page.locator('#speed').textContent());
 await page.keyboard.down('d');await page.waitForFunction(()=>Number(document.querySelector('#speed').textContent)>=319);
 const forty=Number(await page.locator('#speed').textContent());
 await page.keyboard.down('Shift');await page.waitForFunction(()=>Number(document.querySelector('#speed').textContent)>=352);
 const fifty=Number(await page.locator('#speed').textContent());
 await page.keyboard.down('Space');await page.waitForFunction(()=>/Launch 35[0-9].*\+8[0-9]/.test(document.querySelector('#launch').textContent));
 const launch=await page.locator('#launch').textContent();
 await page.keyboard.up('Space');await page.keyboard.up('Shift');await page.keyboard.up('d');await page.keyboard.up('w');await page.keyboard.press('Escape');
 const tick=await page.locator('#stats').textContent();await page.waitForTimeout(100);assert.equal(await page.locator('#stats').textContent(),tick);
 assert.equal(await page.locator('#menu').isVisible(),true);
 await page.click('#keyboard');await page.keyboard.press('r');await page.keyboard.down('w');await page.waitForFunction(()=>Number(document.querySelector('#speed').textContent)>=249);
 await page.keyboard.down('Control');await page.waitForFunction(()=>Number(document.querySelector('#speed').textContent)>260);
 await page.keyboard.down('ArrowUp');await page.waitForTimeout(450);await page.keyboard.up('ArrowUp');await page.keyboard.press('Space');await page.waitForFunction(()=>/Bullet jump/.test(document.querySelector('#launch').textContent));
 const bullet=await page.locator('#launch').textContent();await page.keyboard.up('Control');await page.keyboard.up('w');await page.keyboard.press('Escape');
 await page.selectOption('#profile','classic');assert.match(await page.locator('#identity').textContent(),/websurf-surf-renaissance-4/);assert.equal(Number(await page.locator('#speed').textContent()),0);
 assert.ok(await page.locator('#world canvas').count());assert.deepEqual(errors,[]);
 console.log(JSON.stringify({backend:'WebGL (forced, SwiftShader request)',normal,forty,fifty,launch,bullet,classic:true,pause:true}));
 await context.close();
}finally{await browser?.close();server.kill();}
