import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {bellowsCity as city,returnBendCity} from './tekkshot-city.mjs';
import {flow} from './tekkshot-city-bellows-witness.mjs';
import {hashData} from './replay.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.TEKKSHOT_PLAYWRIGHT||'playwright');
const server=spawn(process.execPath,['tools/serve.mjs'],{env:{...process.env,HOST:'127.0.0.1',PORT:'0'},stdio:['ignore','pipe','inherit']});
let browser;
try{
 const [ready]=await once(server.stdout,'data'),origin=String(ready).match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];assert.ok(origin);
 browser=await chromium.launch({headless:true,executablePath:process.env.TEKKSHOT_BROWSER||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio','--disable-background-networking']});
 const context=await browser.newContext({viewport:{width:640,height:480},serviceWorkers:'block'}),page=await context.newPage(),errors=[],external=[];
 page.on('pageerror',e=>errors.push(String(e)));await context.route('**/*',r=>{if(!r.request().url().startsWith(origin)){external.push(r.request().url());return r.abort();}return r.continue();});
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:180000});
 await page.goto(origin+'/tekkshot.html?map=city&renderer=webgl');await wait(()=>!document.querySelector('#keyboard').disabled);
 const actual=await page.evaluate(async()=>{const {bellowsCity:city,returnBendCity}=await import('./tekkshot-city.mjs'),{hashData}=await import('./replay.mjs');const gl=document.createElement('canvas').getContext('webgl2'),ext=gl?.getExtension('WEBGL_debug_renderer_info');return {hashes:[city,returnBendCity].map(hashData),renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null};});
 assert.deepEqual(actual.hashes,['b47d0c319800055d','992f061169d0dd8d']);assert.deepEqual(actual.hashes,[hashData(city),hashData(returnBendCity)]);assert.match(actual.renderer,/swiftshader/i);
 for(const [kind,scene] of [['Archived',returnBendCity],['Current',city]]){
  const w=flow(66,scene),raw=w.run.exportReplay();
  await page.locator('#loadreplay').setInputFiles({name:'bellows.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(raw))});
  await wait(key=>/Local .*verified/.test(document.querySelector('#notice').textContent)&&document.querySelector('#replayinfo').textContent.includes(key),raw.identity.key);
  assert.ok((await page.locator('#replayinfo').textContent()).includes('Archived layout'));
  await page.evaluate(()=>{
   globalThis.bellowsHUD=[];globalThis.bellowsObserver?.disconnect();
   const pos=document.querySelector('#position');
   globalThis.bellowsObserver=new MutationObserver(()=>{
    const p=pos.textContent.replace('XYZ ','').split(',').map(Number);
    if(p.every(Number.isFinite)&&p[0]>=180&&p[0]<=550&&p[2]>=875&&p[2]<=935)bellowsHUD.push([p,document.querySelector('#drive').textContent]);
   });bellowsObserver.observe(pos,{subtree:true,childList:true,characterData:true});
  });
  await page.click('#playreplay');
  await wait(key=>document.body.classList.contains('playing')&&document.querySelector('#notice').textContent.includes('Watching '+key),'archived replay: '+raw.identity.key);
  if(kind==='Current'&&process.env.TEKKSHOT_BELLOWS_CAPTURE){
   await wait(()=>{const p=document.querySelector('#position').textContent.replace('XYZ ','').split(',').map(Number);return p[0]>200&&p[0]<310&&p[2]>875&&p[2]<935;});
   await page.screenshot({path:process.env.TEKKSHOT_BELLOWS_CAPTURE});
  }
  await wait(({key,final,ticks})=>!document.body.classList.contains('playing')&&document.querySelector('#identity').textContent.includes(key+' / REPLAY '+ticks+'/'+ticks)&&document.querySelector('#notice').textContent.includes('Replay finished:')&&document.querySelector('#notice').textContent.includes(final),{key:raw.identity.key,final:raw.final,ticks:raw.ticks});
  const samples=await page.evaluate(()=>{bellowsObserver.disconnect();return bellowsHUD;});
  assert.ok(samples.length>=5);
  const maxY=Math.max(...samples.map(s=>s[0][1])),air=samples.filter(s=>s[1].startsWith('AIR')).length;
  const end=(await page.locator('#position').textContent()).replace('XYZ ','').split(',').map(Number);
  assert.ok(Math.hypot(...end.map((v,i)=>v-w.final[i]))<.1);
  if(kind==='Current'){assert.ok(maxY>46);assert.ok(air>0);}else{assert.ok(maxY<=16.1);assert.equal(air,0);}
  console.log(JSON.stringify({kind,sceneHash:raw.identity.sceneHash,tapeTicks:raw.ticks,final:raw.final,hudSamples:samples.length,maxY,air,end}));
 }
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 console.log('PASS software Chrome current Bellows Run and archived flat full route',JSON.stringify(actual));
}finally{await browser?.close();server.kill();}
