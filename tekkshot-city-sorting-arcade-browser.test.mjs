import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {city,bellowsCity} from './tekkshot-city.mjs';
import {arcadeRoute} from './tekkshot-city-sorting-arcade-witness.mjs';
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
 const actual=await page.evaluate(async()=>{const {city,bellowsCity}=await import('./tekkshot-city.mjs'),{hashData}=await import('./replay.mjs');const gl=document.createElement('canvas').getContext('webgl2'),ext=gl?.getExtension('WEBGL_debug_renderer_info');return {hashes:[city,bellowsCity].map(hashData),renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null};});
 assert.deepEqual(actual.hashes,['37a9d8159b60eb41','b47d0c319800055d']);assert.deepEqual(actual.hashes,[hashData(city),hashData(bellowsCity)]);assert.match(actual.renderer,/swiftshader/i);
 const upload=async(raw,label)=>{
  await page.locator('#loadreplay').setInputFiles({name:'sorting-arcade.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(raw))});
  await wait(key=>/Local .*verified/.test(document.querySelector('#notice').textContent)&&document.querySelector('#replayinfo').textContent.includes(key),raw.identity.key);
  assert.ok((await page.locator('#replayinfo').textContent()).includes(label+' layout'));assert.ok(await page.locator('#playreplay').isEnabled());
 };
 const archived=arcadeRoute(66,bellowsCity,'south').run.exportReplay();
 await upload(archived,'Archived');
 const w=arcadeRoute(66,city,'cross'),raw=w.run.exportReplay();await upload(raw,'Current');
 await page.evaluate(()=>{
  globalThis.arcadeSamples=[];const pos=document.querySelector('#position');
  globalThis.arcadeObserver=new MutationObserver(()=>{const p=pos.textContent.replace('XYZ ','').split(',').map(Number);if(p.every(Number.isFinite)&&p[0]>=675&&p[0]<=900&&p[2]>=690&&p[2]<=805)arcadeSamples.push(p);});
  arcadeObserver.observe(pos,{subtree:true,childList:true,characterData:true});
 });
 await page.click('#playreplay');
 await wait(key=>document.body.classList.contains('playing')&&document.querySelector('#notice').textContent.includes('Watching current replay: '+key),raw.identity.key);
 if(process.env.TEKKSHOT_ARCADE_CAPTURE){
  await wait(()=>{const p=document.querySelector('#position').textContent.replace('XYZ ','').split(',').map(Number);return p[0]>680&&p[0]<755&&p[2]>700&&p[2]<730;});
  await page.screenshot({path:process.env.TEKKSHOT_ARCADE_CAPTURE});
 }
 await wait(({key,final,ticks})=>!document.body.classList.contains('playing')&&document.querySelector('#identity').textContent.includes(key+' / REPLAY '+ticks+'/'+ticks)&&document.querySelector('#notice').textContent.includes('Replay finished:')&&document.querySelector('#notice').textContent.includes(final),{key:raw.identity.key,final:raw.final,ticks:raw.ticks});
 const samples=await page.evaluate(()=>{arcadeObserver.disconnect();return arcadeSamples;});
 assert.ok(samples.some(p=>p[0]<790&&Math.abs(p[2]-715)<5));assert.ok(samples.some(p=>Math.abs(p[0]-820)<8&&p[2]>730&&p[2]<770));assert.ok(samples.some(p=>p[0]>860&&Math.abs(p[2]-785)<5));
 const end=(await page.locator('#position').textContent()).replace('XYZ ','').split(',').map(Number);assert.ok(Math.hypot(...end.map((v,i)=>v-w.final[i]))<.1);
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 console.log(JSON.stringify({actual,archivedImport:archived.identity.sceneHash,tapeTicks:raw.ticks,final:raw.final,hudSamples:samples.length,end,errors,external}));
}finally{await browser?.close();server.kill();}
