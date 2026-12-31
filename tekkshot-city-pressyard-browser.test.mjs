// Real browser input and rendered evidence for the Pressyard; never writes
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
 const context=await browser.newContext({viewport:{width:960,height:540}}),page=await context.newPage(),errors=[],screens=[];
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
  if(process.env.TEKKSHOT_PRESSYARD_SCREENSHOT){const path=process.env.TEKKSHOT_PRESSYARD_SCREENSHOT+'-'+label+'.png';await page.screenshot({path});screens.push(path);}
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
 const northStreet=await align(2,-820);
 const apron=await align(0,-582);
 // Walk backwards into the north portal while facing the northern street.
 const inside=await align(2,-534);
 await screenshot('inside-north');
 const turn=await align(2,-464);
 await screenshot('turn');
 const west=await align(0,-950);
 await screenshot('west-recovery');
 await page.keyboard.press('Escape');
 assert.match(await page.locator('#stats').textContent(),/Falls 0/);assert.deepEqual(errors,[]);assert.equal(await page.locator('#world canvas').count(),1);
 console.log(JSON.stringify({entry:'canonical city',backend:'forced WebGL, SwiftShader requested',northStreet,apron,inside,turn,west,screens,stats:await page.locator('#stats').textContent(),errors}));
}finally{await browser?.close();server.kill();}
