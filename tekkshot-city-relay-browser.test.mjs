// Browser control witness for the new Relay crossing, not an autoroute
// feature in the application. Read the visible XYZ HUD and use ordinary keys.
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
 assert.equal(await page.locator('body').getAttribute('data-map'),'city');
 await page.click('#keyboard');
 const position=async()=>(await page.locator('#position').textContent()).replace('XYZ ','').split(',').map(Number);
 const move=async(key,axis,sign,threshold)=>{
  await page.keyboard.down(key);
  try{
   await page.waitForFunction(({axis,sign,threshold})=>{
    const p=document.querySelector('#position').textContent.replace('XYZ ','').split(',').map(Number);
    return sign*p[axis]>=sign*threshold;
   },{axis,sign,threshold},{timeout:90000});
  }finally{await page.keyboard.up(key);}
  await page.waitForFunction(()=>Number(document.querySelector('#speed').textContent)<1,{timeout:30000});
  return position();
 };
 const east=await move('d',0,1,931);assert.ok(Math.abs(east[0]-950)<35,JSON.stringify(east));
 const approach=await move('w',2,-1,-799);assert.ok(Math.abs(approach[2]+820)<35,JSON.stringify(approach));
 await move('a',0,-1,871);
 const deck=await move('s',2,1,-655);
 assert.ok(Math.abs(deck[0]-855)<35&&Math.abs(deck[1]-86)<1&&deck[2]>-670&&deck[2]<-460,JSON.stringify(deck));
 if(process.env.TEKKSHOT_RELAY_SCREENSHOT)await page.screenshot({path:process.env.TEKKSHOT_RELAY_SCREENSHOT});
 const descend=await move('s',2,1,-335);
 assert.ok(Math.abs(descend[1]-16)<1&&descend[2]>-335,JSON.stringify(descend));
 await page.keyboard.press('Escape');
 assert.match(await page.locator('#stats').textContent(),/Falls 0/);
 assert.deepEqual(errors,[]);assert.equal(await page.locator('#world canvas').count(),1);
 console.log(JSON.stringify({entry:'canonical city',backend:'forced WebGL, SwiftShader requested',east,approach,deck,descend,stats:await page.locator('#stats').textContent(),errors}));
}finally{await browser?.close();server.kill();}
