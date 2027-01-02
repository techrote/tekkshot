import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {chromium} from 'playwright';
import {city,flumeCity} from './tekkshot-city.mjs';
import {weighlockWitness} from './tekkshot-city-weighlock-witness.mjs';
import {hashData} from './replay.mjs';
import {createTekkshotRun} from './tekkshot-replay.mjs';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
import {TEKKSHOT_FLIGHT_DEFAULT} from './tekkshot-flight-systems.mjs';
const server=spawn(process.execPath,['tools/serve.mjs'],{env:{...process.env,HOST:'127.0.0.1',PORT:'0'},stdio:['ignore','pipe','inherit']});
let browser;
try{
 const [ready]=await once(server.stdout,'data'),origin=String(ready).match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];assert.ok(origin);
 browser=await chromium.launch({headless:true,executablePath:process.env.TEKKSHOT_BROWSER||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const ctx=await browser.newContext({viewport:{width:640,height:480}}),page=await ctx.newPage(),errors=[],external=[];
 page.on('pageerror',e=>errors.push(e.message));await ctx.route('**/*',r=>{if(!r.request().url().startsWith(origin)){external.push(r.request().url());return r.abort();}return r.continue();});
 await page.goto(origin+'/tekkshot.html?map=city&renderer=webgl');
 await page.waitForFunction(()=>!document.querySelector('#keyboard').disabled);
 const hashes=await page.evaluate(async()=>{const {city,flumeCity}=await import('./tekkshot-city.mjs'),{hashData}=await import('./replay.mjs');return [city,flumeCity].map(hashData);});
 assert.deepEqual(hashes,[hashData(city),'5725000e6b640182']);
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:120000});
 const upload=raw=>page.locator('#loadreplay').setInputFiles({name:'local.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(raw))});
 async function play(raw,kind,check=null){
  await upload(raw);await wait(key=>/Local .*verified/.test(document.querySelector('#notice').textContent)&&document.querySelector('#replayinfo').textContent.includes(key),raw.identity.key);
  assert.ok((await page.locator('#replayinfo').textContent()).includes(kind+' layout'));
  await page.click('#playreplay');await wait(key=>document.body.classList.contains('playing')&&document.querySelector('#notice').textContent.includes('Watching '+key),kind.toLowerCase()+' replay: '+raw.identity.key);
  if(check)await check();
  await wait(({key,final,ticks})=>!document.body.classList.contains('playing')&&document.querySelector('#identity').textContent.includes(key+' / REPLAY '+ticks+'/'+ticks)&&document.querySelector('#notice').textContent.includes('Replay finished:')&&document.querySelector('#notice').textContent.includes(final),{key:raw.identity.key,final:raw.final,ticks:raw.ticks});
 }
 const old=createTekkshotRun(flumeCity,{hz:66,launch:0,tekkshotProfile:{...TEKKSHOT_DEFAULT,unifiedStance:true,flightSuite:TEKKSHOT_FLIGHT_DEFAULT}});
 for(let i=0;i<66;i++)old.step({forward:1});const archived=old.exportReplay();await play(archived,'Archived');
 const witness=weighlockWitness(66,'west'),raw=witness.d.run.exportReplay();let cheekPose='';
 await play(raw,'Current',async()=>{
  await wait(()=>{const p=document.querySelector('#position').textContent.replace('XYZ ','').split(',').map(Number);return p[0]>-1203&&p[0]<-1188&&p[1]>19&&p[1]<28&&p[2]>-830&&p[2]<-810;});
  cheekPose=await page.locator('#position').textContent();if(process.env.TEKKSHOT_WEIGHLOCK_SCREENSHOT)await page.screenshot({path:process.env.TEKKSHOT_WEIGHLOCK_SCREENSHOT});
 });
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 console.log(JSON.stringify({browser:browser.version(),hashes,archivedTicks:archived.ticks,archivedFinal:archived.final,currentTicks:raw.ticks,currentFinal:raw.final,cheekPose,errors,external}));
 await ctx.close();
}finally{await browser?.close();server.kill();}
