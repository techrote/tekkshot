// Normal browser keys, no simulation input or player state writes.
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
 page.on('pageerror',e=>errors.push(e.message));
 await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await page.goto(origin+'/tekkshot.html?flight=legacy&map=city&renderer=webgl');
 await page.waitForFunction(()=>!document.querySelector('#keyboard').disabled,{timeout:30000});
 assert.match(await page.locator('#notice').textContent(),/Backend: webgl/i);
 await page.click('#keyboard');
 const position=async()=>(await page.locator('#position').textContent()).replace('XYZ ','').split(',').map(Number);
 const move=async(key,axis,sign,threshold)=>{
  await page.keyboard.down(key);try{await page.waitForFunction(({axis,sign,threshold})=>{
   const p=document.querySelector('#position').textContent.replace('XYZ ','').split(',').map(Number);return sign*p[axis]>=sign*threshold;
  },{axis,sign,threshold},{timeout:90000});}finally{await page.keyboard.up(key);}
  await page.waitForFunction(()=>Number(document.querySelector('#speed').textContent)<1,{timeout:30000});return position();
 };
 // From stock spawn, approach the south yard entrance, take the east
 // service lane, use the gap between vats, leave through the north aisle.
 const approach=await move('w',2,-1,670);assert.ok(Math.abs(approach[2]-648)<28,JSON.stringify(approach));
 const east=await move('a',0,-1,-1000);assert.ok(Math.abs(east[0]+1020)<25,JSON.stringify(east));
 let gap=await move('w',2,-1,388);
 // Real key dispatch can lag a software-rendered frame. Coast first, then
 // make short ordinary key pulses until comfortably inside the physical bay.
 for(let i=0;i<12 && Math.abs(gap[2]-346.5)>7;i++){
  const key=gap[2]>346.5?'w':'s';
  await page.keyboard.press(key,{delay:35});
  await page.waitForFunction(()=>Number(document.querySelector('#speed').textContent)<1,{timeout:30000});
  gap=await position();
 }
 assert.ok(Math.abs(gap[2]-346.5)<=7,JSON.stringify(gap));
 if(process.env.TEKKSHOT_SETTLER_SCREENSHOT)await page.screenshot({path:process.env.TEKKSHOT_SETTLER_SCREENSHOT});
 const west=await move('a',0,-1,-1157);assert.ok(Math.abs(west[0]+1180)<25,JSON.stringify(west));
 const north=await move('w',2,-1,170);assert.ok(Math.abs(north[2]-150)<28,JSON.stringify(north));
 const recovery=await move('d',0,1,-976);assert.ok(Math.abs(recovery[0]+950)<28,JSON.stringify(recovery));
 for(const p of [approach,east,gap,west,north,recovery])assert.ok(Math.abs(p[1]-16)<1,JSON.stringify(p));
 await page.keyboard.press('Escape');assert.match(await page.locator('#stats').textContent(),/Falls 0/);assert.deepEqual(errors,[]);assert.equal(await page.locator('#world canvas').count(),1);
 console.log(JSON.stringify({entry:'canonical city',backend:'forced WebGL, SwiftShader requested',approach,east,gap,west,north,recovery,stats:await page.locator('#stats').textContent(),errors}));
}finally{await browser?.close();server.kill();}
