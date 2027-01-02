// Actual canonical city browser: physical low deck / street return using normal keys.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
const server=spawn(process.execPath,['tools/serve.mjs'],{env:{...process.env,HOST:'127.0.0.1',PORT:'0'},stdio:['ignore','pipe','inherit']});
let browser;
try{
 const [ready]=await once(server.stdout,'data'),origin=String(ready).match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];assert.ok(origin);
 browser=await chromium.launch({headless:true,executablePath:process.env.TEKKSHOT_BROWSER||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const context=await browser.newContext({viewport:{width:1280,height:800}}),page=await context.newPage(),errors=[],screens=[];
 page.on('pageerror',e=>errors.push(e.message));
 await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await page.goto(origin+'/tekkshot.html?flight=legacy&map=city&renderer=webgl');
 await page.waitForFunction(()=>!document.querySelector('#keyboard').disabled,{timeout:30000});
 assert.match(await page.locator('#notice').textContent(),/Backend: webgl/i);await page.click('#keyboard');
 const pos=async()=>(await page.locator('#position').textContent()).replace('XYZ ','').split(',').map(Number);
 const yaw=async()=>Number((await page.locator('#view').textContent()).match(/View (-?[0-9.]+)/)?.[1]);
 const rest=()=>page.waitForFunction(()=>Number(document.querySelector('#speed').textContent)<1,{timeout:30000});
 const image=async label=>{if(process.env.TEKKSHOT_MANIFOLD_SCREENSHOT){const p=process.env.TEKKSHOT_MANIFOLD_SCREENSHOT+'-'+label+'.png';await page.screenshot({path:p});screens.push(p);}};
 async function align(axis,target,tolerance=15){
  let p=await pos();const keys=axis===0?['a','d']:['w','s'];let sign=Math.sign(target-p[axis]);
  if(Math.abs(target-p[axis])>60){
   const key=keys[sign>0?1:0];await page.keyboard.down(key);
   try{await page.waitForFunction(({axis,sign,t})=>{const p=document.querySelector('#position').textContent.replace('XYZ ','').split(',').map(Number);return sign*p[axis]>=sign*t;},{axis,sign,t:target-sign*36},{timeout:120000});}
   finally{await page.keyboard.up(key);}await rest();p=await pos();
  }
  for(let i=0;i<40&&Math.abs(p[axis]-target)>tolerance;i++){
   sign=Math.sign(target-p[axis]);await page.keyboard.press(keys[sign>0?1:0],{delay:Math.abs(target-p[axis])>30?90:50});await rest();p=await pos();
  }
  assert.ok(Math.abs(p[axis]-target)<=tolerance,JSON.stringify({axis,target,p}));console.log(JSON.stringify({axis,target,p}));return p;
 }
 const southStreet=await align(2,1004);assert.ok(Math.abs(southStreet[1]-16)<.5);
 const westDeck=await align(0,-680);assert.ok(Math.abs(westDeck[1]-42)<.5);
 const junction=await align(0,-550);assert.ok(Math.abs(junction[1]-42)<.5);await image('junction');
 const exit=await align(2,850);assert.ok(Math.abs(exit[1]-16)<.5);
 // Face back towards the new service structure via standard view controls.
 await page.keyboard.down('ArrowLeft');
 try{await page.waitForFunction(()=>Number(document.querySelector('#view').textContent.match(/View (-?[0-9.]+)/)?.[1])>164,{timeout:90000});}
 finally{await page.keyboard.up('ArrowLeft');}
 for(let i=0;i<40&&Math.abs(175-Math.abs(await yaw()))>6;i++){const y=await yaw();await page.keyboard.press(y>=0&&y<175?'ArrowLeft':'ArrowRight',{delay:50});}
 assert.ok(Math.abs(Math.abs(await yaw())-175)<16);await image('street');
 await page.keyboard.press('Escape');assert.match(await page.locator('#stats').textContent(),/Falls 0/);assert.deepEqual(errors,[]);assert.equal(await page.locator('#world canvas').count(),1);
 console.log(JSON.stringify({backend:'WebGL SwiftShader',southStreet,westDeck,junction,exit,look:await yaw(),screens,stats:await page.locator('#stats').textContent(),errors}));
}finally{await browser?.close();server.kill();}
