// Real browser input and rendered evidence for the Exciter Hall; never writes
// player state or substitutes geometry. Software WebGL is deliberately valid.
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
 assert.match(await page.locator('#notice').textContent(),/Backend: webgl/i);
 assert.equal(await page.locator('body').getAttribute('data-map'),'city');
 await page.click('#keyboard');
 const pos=async()=>(await page.locator('#position').textContent()).replace('XYZ ','').split(',').map(Number);
 const rest=()=>page.waitForFunction(()=>Number(document.querySelector('#speed').textContent)<1,{timeout:30000});
 const screenshot=async(label)=>{
  if(process.env.TEKKSHOT_EXCITER_SCREENSHOT){const path=process.env.TEKKSHOT_EXCITER_SCREENSHOT+'-'+label+'.png';await page.screenshot({path});screens.push(path);}
 };
 const align=async(axis,target,tolerance=16)=>{
  const keys=axis===0?['a','d']:['w','s'];let p=await pos(),sign=Math.sign(target-p[axis]);
  if(Math.abs(target-p[axis])>60){
   const key=keys[sign>0?1:0];
   await page.keyboard.down(key);
   try{await page.waitForFunction(({axis,sign,target})=>{
    const p=document.querySelector('#position').textContent.replace('XYZ ','').split(',').map(Number);return sign*p[axis]>=sign*target;
   },{axis,sign,target:target-sign*42},{timeout:120000});}
   finally{await page.keyboard.up(key);}
   await rest();p=await pos();
  }
  for(let i=0;i<28&&Math.abs(p[axis]-target)>tolerance;i++){
   sign=Math.sign(target-p[axis]);
   await page.keyboard.press(keys[sign>0?1:0],{delay:Math.abs(target-p[axis])>25?75:35});
   await rest();p=await pos();
  }
  assert.ok(Math.abs(p[axis]-target)<=tolerance,JSON.stringify({axis,target,p}));assert.ok(Math.abs(p[1]-16)<.5,JSON.stringify(p));
  console.log(JSON.stringify({axis,target,p}));return p;
 };
 const northStreet=await align(2,-900);
 const apron=await align(0,582);
 const inside=await align(2,-650);
 // Turn using only the real keyboard-look control and use displayed yaw.
 // Player position is never replaced; movement remains at a stop while looking.
 const yaw=async()=>Number((await page.locator('#view').textContent()).match(/View (-?[0-9.]+)/)?.[1]);
 const turn=async(target)=>{
  for(let i=0;i<100&&Math.abs(await yaw()-target)>5;i++){
   const d=target-await yaw(),chosen=d>0?'ArrowLeft':'ArrowRight';
   await page.keyboard.press(chosen,{delay:Math.abs(d)>35?170:35});
  }
  assert.ok(Math.abs(await yaw()-target)<=5,JSON.stringify({target,yaw:await yaw()}));
 };
 await turn(175);
 await screenshot('transformer-core');
 await turn(0);
 const eastAisle=await align(0,675);
 const eastTurn=await align(2,-554);
 await screenshot('east-aisle');
 const east=await align(0,920);
 await screenshot('east-street');
 await page.keyboard.press('Escape');
 assert.match(await page.locator('#stats').textContent(),/Falls 0/);assert.deepEqual(errors,[]);assert.equal(await page.locator('#world canvas').count(),1);
 console.log(JSON.stringify({entry:'canonical city',backend:'forced WebGL, SwiftShader requested',northStreet,apron,inside,eastAisle,eastTurn,east,screens,stats:await page.locator('#stats').textContent(),errors}));
}finally{await browser?.close();server.kill();}
