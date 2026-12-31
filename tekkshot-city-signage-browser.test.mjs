// Canonical city renderer witness: ordinary input from spawn to an existing
// street sign. No player injection or alternate renderer test harness.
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
 assert.match(await page.locator('#notice').textContent(),/Backend: webgl/i);
 await page.click('#keyboard');
 const pos=async()=>(await page.locator('#position').textContent()).replace('XYZ ','').split(',').map(Number);
 const rest=()=>page.waitForFunction(()=>Number(document.querySelector('#speed').textContent)<1,{timeout:30000});
 const yaw=async()=>Number((await page.locator('#view').textContent()).match(/View (-?[0-9.]+)/)?.[1]);
 const turn=async(target)=>{
  for(let i=0;i<80&&Math.abs(await yaw()-target)>4;i++){
   const d=target-await yaw(); await page.keyboard.press(d>0?'ArrowLeft':'ArrowRight',{delay:Math.abs(d)>30?150:32});
  }
  assert.ok(Math.abs(await yaw()-target)<=4,JSON.stringify({target,yaw:await yaw()}));
 };
 const pitch=async()=>Number((await page.locator('#view').textContent()).match(/, (-?[0-9.]+)/)?.[1]);
 // Ordinary north-facing lateral move brings the wall closer; face the
 // wall by arrow keys. The actual large enamel sign stays mounted near z720.
 await page.keyboard.down('a');
 try{await page.waitForFunction(()=>Number(document.querySelector('#position').textContent.replace('XYZ ','').split(',')[0])<-1050,{timeout:120000});}
 finally{await page.keyboard.up('a');}
 await rest();let p=await pos();assert.ok(p[0]<-1050&&p[0]>-1230&&Math.abs(p[1]-16)<.5);
 await turn(Math.atan2(p[0]+1260,p[2]-720)*180/Math.PI);
 // Look up at the sign centre (the sign is overhead, but still on its wall).
 for(let i=0;i<32&&Math.abs(await pitch())<23;i++)await page.keyboard.press('ArrowUp',{delay:70});
 await page.waitForTimeout(300);
 if(process.env.TEKKSHOT_SIGN_SCREENSHOT)await page.screenshot({path:process.env.TEKKSHOT_SIGN_SCREENSHOT});
 assert.match(await page.locator('#stats').textContent(),/Falls 0/);assert.deepEqual(errors,[]);assert.equal(await page.locator('#world canvas').count(),1);
 console.log(JSON.stringify({backend:'WebGL, SwiftShader requested',p,yaw:await yaw(),pitch:await pitch(),stats:await page.locator('#stats').textContent(),errors}));
}finally{await browser?.close();server.kill();}
