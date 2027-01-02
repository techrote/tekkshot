// Actual local browser witness using the shared runtime. The optional
// preintegration mode binds only the city descriptor before the common
// movement owner merges its shared selector; no movement/UI code changes.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
const fixture=process.env.TEKKSHOT_CITY_PREINTEGRATION==='1';
const server=spawn(process.execPath,['tools/serve.mjs'],{env:{...process.env,HOST:'127.0.0.1',PORT:'0'},stdio:['ignore','pipe','inherit']});
let browser;
try{
 const [ready]=await once(server.stdout,'data'),origin=String(ready).match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];assert.ok(origin);
 browser=await chromium.launch({headless:true,executablePath:process.env.TEKKSHOT_BROWSER||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const context=await browser.newContext({viewport:{width:1280,height:720}}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await context.route('**/*',async r=>{
  const target=new URL(r.request().url());if(target.origin!==origin)return r.abort();
  if(fixture&&target.pathname==='/tekkshot.mjs'){
   const original=await readFile('tekkshot.mjs','utf8'),body=original.replace("import {yard} from './tekkshot-yard.mjs';","import {city as yard} from './tekkshot-city.mjs';");
   assert.notEqual(original,body);return r.fulfill({status:200,contentType:'text/javascript',body});
  }
  return r.continue();
 });
 await page.goto(origin+'/tekkshot.html?flight=legacy&map=city&renderer=webgl');
 await page.waitForFunction(()=>!document.querySelector('#keyboard').disabled,{timeout:20000});
 assert.match(await page.locator('#notice').textContent(),/Backend: webgl/i);
 if(!fixture)assert.equal(await page.locator('body').getAttribute('data-map'),'city');
 await page.click('#keyboard');await page.keyboard.down('w');
 await page.waitForFunction(()=>Number(document.querySelector('#speed').textContent)>=249);
 const speed=Number(await page.locator('#speed').textContent());
 await page.waitForTimeout(350);
 if(process.env.TEKKSHOT_CITY_SCREENSHOT)await page.screenshot({path:process.env.TEKKSHOT_CITY_SCREENSHOT});
 await page.keyboard.up('w');await page.keyboard.down('ArrowRight');await page.waitForTimeout(600);await page.keyboard.up('ArrowRight');
 if(process.env.TEKKSHOT_CITY_SCREENSHOT)await page.screenshot({path:process.env.TEKKSHOT_CITY_SCREENSHOT.replace(/\.png$/,'-turn.png')});
 await page.keyboard.press('Escape');const tick=await page.locator('#stats').textContent();
 await page.waitForTimeout(100);assert.equal(await page.locator('#stats').textContent(),tick);
 assert.deepEqual(errors,[]);assert.equal(await page.locator('#world canvas').count(),1);
 console.log(JSON.stringify({binding:fixture?'isolated descriptor-only preintegration':'canonical city selector',backend:'forced WebGL, SwiftShader requested',speed,tick,pause:true,errors}));
 if(process.env.TEKKSHOT_CITY_INTERIOR==='1'&&!fixture){
  // Optional visual witness for the new Exchange. All commands are ordinary
  // browser keyboard events; the simulation unit test separately records
  // precise positions. A rendered screenshot is not a coordinate assertion.
  await page.reload();await page.waitForFunction(()=>!document.querySelector('#keyboard').disabled);
  await page.click('#keyboard');
  const tickNumber=async()=>Number((await page.locator('#stats').textContent()).match(/Tick (\d+)/)[1]);
  const next=async(n,key)=>{
   const start=await tickNumber();
   if(key)await page.keyboard.down(key);
   await page.waitForFunction(t=>Number(document.querySelector('#stats').textContent.match(/Tick (\d+)/)[1])>=t,start+n,{timeout:90000});
   if(key)await page.keyboard.up(key);
  };
  // Facing north, strafe across the south road, walk into central street,
  // then strafe east through the west door to the actual Exchange interior.
  for(const [n,key] of [[319,'d'],[37],[112,'w'],[37],[166,'d'],[37]])await next(n,key);
  assert.match(await page.locator('#stats').textContent(),/Falls 0/);
  if(process.env.TEKKSHOT_CITY_SCREENSHOT)
   await page.screenshot({path:process.env.TEKKSHOT_CITY_SCREENSHOT.replace(/\.png$/,'-exchange.png')});
  await page.keyboard.press('Escape');
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({exchange:'ordinary keyboard-only interior visual witness',tick:await tickNumber(),errors}));
 }
}finally{await browser?.close();server.kill();}
