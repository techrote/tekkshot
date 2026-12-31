// Ordinary keyboard entry: use visible coordinates to reach the authored ramp,
// then use C + WASD. No state mutation or test-only input/position hook.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
const server=spawn(process.execPath,['tools/serve.mjs',...(process.env.TEKKSHOT_STATIC_ROOT?[process.env.TEKKSHOT_STATIC_ROOT]:[])],{env:{...process.env,HOST:'127.0.0.1',PORT:'0'},stdio:['ignore','pipe','inherit']});
let browser;
try{
 const [ready]=await once(server.stdout,'data'),origin=String(ready).match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];assert.ok(origin);
 browser=await chromium.launch({headless:true,executablePath:process.env.TEKKSHOT_BROWSER||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const context=await browser.newContext({viewport:{width:960,height:640}}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await page.goto(origin+'/tekkshot.html?flight=legacy&renderer=webgl');
 await page.waitForFunction(()=>!document.querySelector('#keyboard').disabled,null,{timeout:30000});
 assert.match(await page.locator('#identity').textContent(),/tekkshot-movement-6/);
 assert.match(await page.locator('#notice').textContent(),/Backend: webgl/i);
 await page.click('#keyboard');
 await page.keyboard.down('d');
 await page.waitForFunction(()=>Number(document.querySelector('#position').textContent.slice(4).split(',')[0])>965,null,{timeout:90000});
 await page.keyboard.up('d');
 await page.waitForFunction(()=>Number(document.querySelector('#speed').textContent)<.1,null,{timeout:20000});
 await page.keyboard.down('w');
 await page.waitForFunction(()=>Number(document.querySelector('#position').textContent.slice(4).split(',')[2])< -345,null,{timeout:90000});
 assert.ok(Number((await page.locator('#position').textContent()).slice(4).split(',')[1])>155);
 await page.keyboard.down('d');await page.keyboard.down('c');
 await page.waitForFunction(()=>document.querySelector('#drive').textContent.includes('wallslide @ wall-practice'),null,{timeout:25000});
 const proof={drive:await page.locator('#drive').textContent(),position:await page.locator('#position').textContent(),stats:await page.locator('#stats').textContent(),speed:await page.locator('#speed').textContent()};
 assert.ok(Number(proof.speed)>240);
 assert.match(proof.stats,/Falls 0/);
 // Screenshot optional and private. Do not wait for screenshot before
 // letting go; the keyboard remains under ordinary simulation timing.
 await page.keyboard.up('c');
 await page.waitForFunction(()=>!document.querySelector('#drive').textContent.includes('wallslide'),null,{timeout:10000});
 await page.keyboard.up('d');await page.keyboard.up('w');
 await page.keyboard.press('Escape');
 const pause=await page.locator('#stats').textContent();
 await page.waitForTimeout(100);
 assert.equal(await page.locator('#stats').textContent(),pause);
 assert.deepEqual(errors,[]);assert.equal(await page.locator('#menu').isVisible(),true);
 if(process.env.TEKKSHOT_WALL_SCREENSHOT)await page.screenshot({path:process.env.TEKKSHOT_WALL_SCREENSHOT});
 console.log(JSON.stringify({browser:browser.version(),backend:'forced WebGL, SwiftShader requested',...proof,pause,release:true,errors}));
 await context.close();
}finally{await browser?.close();server.kill();}
