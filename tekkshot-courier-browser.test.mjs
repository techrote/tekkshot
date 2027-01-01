// Ordinary browser keys only. No player/simulation writes.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
const server=spawn(process.execPath,['tools/serve.mjs'],{env:{...process.env,HOST:'127.0.0.1',PORT:'0'},stdio:['ignore','pipe','inherit']});
let browser;
const roundtrip=process.argv.includes('--roundtrip');
try{
 const [ready]=await once(server.stdout,'data'),origin=String(ready).match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];assert.ok(origin);
 browser=await chromium.launch({headless:true,executablePath:process.env.TEKKSHOT_BROWSER||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const context=await browser.newContext({viewport:{width:1280,height:720}}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await page.goto(origin+'/tekkshot.html?flight=legacy&map=city&renderer=webgl');
 await page.waitForFunction(()=>!document.querySelector('#keyboard').disabled,{timeout:30000});
 assert.match(await page.locator('#notice').textContent(),/Backend: webgl/i);
 assert.equal(await page.locator('#courier-progress').isVisible(),false);
 await page.selectOption('#profile','classic');assert.equal(await page.locator('#courier-express').isDisabled(),true);
 await page.selectOption('#profile','tekkshot');await page.check('#courier-enabled');
 if(roundtrip){await page.selectOption('#courier-job','roundtrip-relay');assert.match(await page.locator('#courier-job option:checked').textContent(),/Cargo Deck.*Foundry Exchange.*Cargo Deck/);}
 await page.check('#courier-express');
 assert.match(await page.locator('#courier-progress').textContent(),roundtrip?/Leg 1\/2.*Express 36.0 s left/:/Express 12.0 s left/);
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
 // Real ordinary controls, actual grounded pickup, pause freeze, delivery.
 await page.keyboard.press('f');
 await page.waitForFunction(()=>document.querySelector('#courier-progress').textContent.includes('deliver to Foundry Exchange'),{timeout:30000});
 await page.keyboard.press('Escape');
 const paused=await page.locator('#courier-progress').textContent();
 await page.waitForTimeout(400);
 assert.equal(await page.locator('#courier-progress').textContent(),paused);
 await page.click('#keyboard');
 const street=await align(0,0,16);
 assert.ok(Math.abs(street[1]-16)<1,JSON.stringify(street));
 const exchange=await align(0,515,16);
 assert.ok(Math.abs(exchange[1]-16)<1,JSON.stringify(exchange));
 await align(2,430,16);
 await page.keyboard.press('f');
 if(roundtrip){
  await page.waitForFunction(()=>/Leg 2\/2.*collect at Foundry Exchange/.test(document.querySelector('#courier-progress').textContent),{timeout:30000});
  const handoff=await page.locator('#courier-progress').textContent();assert.doesNotMatch(handoff,/36.0 s left/);
  // Deliberate second F is required at the same floor; no automatic transfer.
  await page.keyboard.press('f');
  await page.waitForFunction(()=>/Leg 2\/2.*deliver to Cargo Deck/.test(document.querySelector('#courier-progress').textContent),{timeout:30000});
  await align(2,390,16);
  const returnWest=await align(0,-845,16);assert.ok(Math.abs(returnWest[1]-16)<1,JSON.stringify(returnWest));
  const returnDeck=await align(0,-335,16);assert.ok(Math.abs(returnDeck[1]-76)<.5,JSON.stringify(returnDeck)); 
  await page.keyboard.press('f');
 }
 await page.waitForFunction(isRoundtrip=>document.querySelector('#courier-progress').textContent.includes(isRoundtrip?'Express roundtrip complete':'Express delivery complete'),roundtrip,{timeout:30000});
 await page.keyboard.press('Escape');
 const result=await page.locator('#courier-progress').textContent();
 assert.match(result,roundtrip?/Express roundtrip complete [\s\S]*new local best/:/Express delivery complete • [0-9.]+ s • new local best/);
 assert.match(await page.locator('#courier-records').textContent(),/Completed locally: 0\/4.*Express best: [0-9.]+ s/);
 assert.match(await page.locator('#stats').textContent(),/Falls 0/);assert.deepEqual(errors,[]);
 if(process.env.TEKKSHOT_COURIER_SCREENSHOT)await page.screenshot({path:process.env.TEKKSHOT_COURIER_SCREENSHOT});
 await page.click('#keyboard');await page.keyboard.press('r');
 assert.match(await page.locator('#courier-progress').textContent(),roundtrip?/Leg 1\/2.*collect at Cargo Deck.*Express 36.0 s left/:/collect at Cargo Deck.*Express 12.0 s left/);
 await page.keyboard.press('Escape');await page.selectOption('#hz','100');
 assert.match(await page.locator('#courier-records').textContent(),/Express best: —/);
 await page.selectOption('#hz','66');
 assert.match(await page.locator('#courier-records').textContent(),/Express best: [0-9.]+ s/);
 await page.uncheck('#courier-express');
 assert.doesNotMatch(await page.locator('#courier-progress').textContent(),/Express/);
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({backend:'WebGL, SwiftShader requested',approach,west,deck,street,exchange,result,pauseFrozen:true,rateIsolated:true,normalUnchanged:true,errors}));
}finally{await browser?.close();server.kill();}
