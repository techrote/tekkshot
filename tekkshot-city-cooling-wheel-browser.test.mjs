// Canonical player view of the new static architectural landmark. Ordinary
// movement and view input only; no player injection or alternate renderer.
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
 await page.goto(origin+'/tekkshot.html?flight=legacy&map=city&renderer=webgl');
 await page.waitForFunction(()=>!document.querySelector('#keyboard').disabled,{timeout:30000});
 assert.match(await page.locator('#notice').textContent(),/Backend: webgl/i);await page.click('#keyboard');
 const pos=async()=>(await page.locator('#position').textContent()).replace('XYZ ','').split(',').map(Number);
 const yaw=async()=>Number((await page.locator('#view').textContent()).match(/View (-?[0-9.]+)/)?.[1]);
 const pitch=async()=>Number((await page.locator('#view').textContent()).match(/, (-?[0-9.]+)/)?.[1]);
 await page.keyboard.down('a');try{await page.waitForFunction(()=>Number(document.querySelector('#position').textContent.replace('XYZ ','').split(',')[0])<-1050,{timeout:120000});}finally{await page.keyboard.up('a');}
 await page.waitForFunction(()=>Number(document.querySelector('#speed').textContent)<1,{timeout:30000});
 const p=await pos();assert.ok(p[0]<-1050&&p[0]>-1230&&Math.abs(p[1]-16)<.5);
 const target=Math.atan2(p[0]+1260,p[2]-985)*180/Math.PI;
 // Coarse ordinary hold, then smaller corrections: software-rendered RAF can
 // make very short repeated presses miss the fixed-tick update.
 await page.keyboard.down('ArrowLeft');try{await page.waitForFunction(t=>Number(document.querySelector('#view').textContent.match(/View (-?[0-9.]+)/)?.[1])>t-8,target,{timeout:90000});}finally{await page.keyboard.up('ArrowLeft');}
 for(let i=0;i<60&&Math.abs(await yaw()-target)>4;i++){
  const d=target-await yaw();await page.keyboard.press(d>0?'ArrowLeft':'ArrowRight',{delay:Math.abs(d)>30?150:32});
 }
 assert.ok(Math.abs(await yaw()-target)<=4,JSON.stringify({target,yaw:await yaw()}));
 const elevation=Math.atan2(149-p[1],Math.hypot(p[0]+1260,p[2]-985))*180/Math.PI;
 await page.keyboard.down('ArrowUp');try{await page.waitForFunction(t=>Number(document.querySelector('#view').textContent.match(/, (-?[0-9.]+)/)?.[1])>t-3,elevation,{timeout:90000});}finally{await page.keyboard.up('ArrowUp');}
 for(let i=0;i<40&&Math.abs(await pitch()-elevation)>5;i++)await page.keyboard.press((await pitch())<elevation?'ArrowUp':'ArrowDown',{delay:35});
 assert.ok(Math.abs(await pitch()-elevation)<8,JSON.stringify({elevation,pitch:await pitch()}));
 await page.waitForTimeout(200);if(process.env.TEKKSHOT_WHEEL_SCREENSHOT)await page.screenshot({path:process.env.TEKKSHOT_WHEEL_SCREENSHOT});
 assert.match(await page.locator('#stats').textContent(),/Falls 0/);assert.deepEqual(errors,[]);assert.equal(await page.locator('#world canvas').count(),1);
 console.log(JSON.stringify({backend:'WebGL, SwiftShader requested',p,yaw:await yaw(),pitch:await pitch(),stats:await page.locator('#stats').textContent(),errors}));
}finally{await browser?.close();server.kill();}
