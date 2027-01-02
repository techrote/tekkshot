// Ordinary browser keys only. No player/simulation writes.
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
 const rest=()=>page.waitForFunction(()=>Number(document.querySelector('#speed').textContent)<1,{timeout:30000});
 const align=async(axis,target,tolerance=9)=>{
  const keysign=axis===0?['a','d']:['w','s'];
  let p=await position(),sign=Math.sign(target-p[axis]);
  if(Math.abs(target-p[axis])>60){
   await page.keyboard.down(keysign[sign>0?1:0]);
   try{await page.waitForFunction(({axis,sign,target})=>{const p=document.querySelector('#position').textContent.replace('XYZ ','').split(',').map(Number);return sign*p[axis]>=sign*target;},{axis,sign,target:target-sign*42},{timeout:90000});}
   finally{await page.keyboard.up(keysign[sign>0?1:0]);}
   await rest();p=await position();
  }
  for(let i=0;i<28&&Math.abs(p[axis]-target)>tolerance;i++){
   sign=Math.sign(target-p[axis]);
   await page.keyboard.press(keysign[sign>0?1:0],{delay:Math.abs(target-p[axis])>25?75:35});
   await rest();p=await position();
  }
  assert.ok(Math.abs(p[axis]-target)<=tolerance,JSON.stringify({axis,target,p}));
  return p;
 };

 const approach=await align(2,390,16);
 const west=await align(0,-845,16);
 assert.ok(Math.abs(west[1]-16)<1,JSON.stringify(west));
 const deck=await align(0,-335,16);
 assert.ok(Math.abs(deck[1]-76)<.5,JSON.stringify(deck));
 if(process.env.TEKKSHOT_CROSSDECK_SCREENSHOT)await page.screenshot({path:process.env.TEKKSHOT_CROSSDECK_SCREENSHOT});
 let lip,mid;
 await page.keyboard.down('d');
 try{
  const pass=x=>page.waitForFunction(x=>Number(document.querySelector('#position').textContent.replace('XYZ ','').split(',')[0])>=x,x,{timeout:90000});
  await pass(-203);lip=await position();assert.ok(lip[1]>68,JSON.stringify(lip));
  await pass(-145);mid=await position();assert.ok(mid[1]>34&&mid[1]<62,JSON.stringify(mid));
  await pass(-40);
 }finally{await page.keyboard.up('d');}
 await rest();
 const street=await align(0,0,16);
 assert.ok(Math.abs(street[1]-16)<1,JSON.stringify(street));
 const exchange=await align(0,515,16);
 assert.ok(Math.abs(exchange[1]-16)<1,JSON.stringify(exchange));
 const east=await align(0,840,16);
 await page.keyboard.press('Escape');assert.match(await page.locator('#stats').textContent(),/Falls 0/);assert.deepEqual(errors,[]);assert.equal(await page.locator('#world canvas').count(),1);
 console.log(JSON.stringify({entry:'canonical city',backend:'forced WebGL, SwiftShader requested',approach,west,deck,lip,mid,street,exchange,east,stats:await page.locator('#stats').textContent(),errors}));
}finally{await browser?.close();server.kill();}
