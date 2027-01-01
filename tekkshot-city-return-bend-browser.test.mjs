import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {city as latestCity,returnBendCity as city,spoolwayCity} from './tekkshot-city.mjs';
import {driver} from './tekkshot-city-condensate-witness.mjs';
import {hashData} from './replay.mjs';
import {prepareTekkshotPlayback} from './tekkshot-replay.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.TEKKSHOT_PLAYWRIGHT||'playwright');
function witness(scene){
 const d=driver(66,scene);
 for(const p of [[0,850],[950,850],[950,793],[1177,793]])d.move(p);
 let maxY=0,peak=0,ticks=0;const contacts=new Set();
 for(let i=0;i<66*4;i++){
  const [x,,z]=d.s.state.position,t=Math.atan2(z-815,x-1030);
  const look=Math.min(Math.PI/2,t+.27),tx=t>1.45?1000:1030+147*Math.cos(look),tz=t>1.45?962:815+147*Math.sin(look);
  const q=d.step({forward:.75,yaw:Math.atan2(x-tx,z-tz)});maxY=Math.max(maxY,q.position[1]);peak=Math.max(peak,Math.hypot(q.velocity[0],q.velocity[2]));ticks++;
  assert.equal(q.events.filter(e=>e.type==='launch-pad').length,0);
  for(const c of q.trace.contacts)if(c.id.startsWith('return-bend-'))contacts.add(c.id);
  if(q.position[0]<1020&&q.position[2]>920)break;
 }
 assert.equal(d.s.state.contact,'GROUND');
 assert.ok(d.s.state.position[0]>1000&&d.s.state.position[0]<1020&&d.s.state.position[2]>945&&d.s.state.position[2]<980);
 return {raw:d.run.exportReplay(),maxY,peak,ticks,contacts:[...contacts],final:[...d.s.state.position]};
}
const bank=witness(city),flat=witness(spoolwayCity);
assert.ok(bank.contacts.length>=10&&bank.maxY>30&&flat.maxY<16.02&&flat.contacts.length===0);
assert.ok(bank.peak>flat.peak*1.10&&bank.ticks<flat.ticks);
const server=spawn(process.execPath,['tools/serve.mjs'],{env:{...process.env,HOST:'127.0.0.1',PORT:'0'},stdio:['ignore','pipe','inherit']});
let browser;
try{
 const [ready]=await once(server.stdout,'data'),origin=String(ready).match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];assert.ok(origin);
 browser=await chromium.launch({headless:true,executablePath:process.env.TEKKSHOT_BROWSER||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio','--disable-background-networking']});
 const ctx=await browser.newContext({viewport:{width:640,height:480},acceptDownloads:true,serviceWorkers:'block'}),page=await ctx.newPage(),errors=[],external=[];
 page.on('pageerror',e=>errors.push(e.message));await ctx.route('**/*',r=>{if(!r.request().url().startsWith(origin)){external.push(r.request().url());return r.abort();}return r.continue();});
 await page.goto(origin+'/tekkshot.html?map=city&renderer=webgl');
 const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:180000});
 await wait(()=>!document.querySelector('#keyboard').disabled);
 const actual=await page.evaluate(async()=>{const {city,returnBendCity,spoolwayCity}=await import('./tekkshot-city.mjs'),{hashData}=await import('./replay.mjs');const gl=document.createElement('canvas').getContext('webgl2'),ext=gl?.getExtension('WEBGL_debug_renderer_info');return {hashes:[city,returnBendCity,spoolwayCity].map(hashData),renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null};});
 assert.deepEqual(actual.hashes,['3d2c423df357e831','992f061169d0dd8d','e066af3c3cc38568']);assert.deepEqual(actual.hashes,[hashData(latestCity),hashData(city),hashData(spoolwayCity)]);
 assert.match(actual.renderer,/swiftshader/i);
 const rows=[];
 for(const [kind,w] of [['Archived',flat],['Archived bank',bank]]){
  const {raw}=w;
  await page.locator('#loadreplay').setInputFiles({name:'bend.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(raw))});
  await wait(key=>/Local .*verified/.test(document.querySelector('#notice').textContent)&&document.querySelector('#replayinfo').textContent.includes(key),raw.identity.key);
  assert.ok((await page.locator('#replayinfo').textContent()).includes('Archived layout'));
  // Observe the actual browser HUD, not a simulated or injected pose.
  await page.evaluate(()=>{
   globalThis.bendHUD=[];globalThis.bendObserver?.disconnect();
   const pos=document.querySelector('#position');
   globalThis.bendObserver=new MutationObserver(()=>{
    const p=pos.textContent.replace('XYZ ','').split(',').map(Number);
    if(p.every(Number.isFinite)&&p[0]>=1000&&p[0]<=1220&&p[2]>=805&&p[2]<=1000)globalThis.bendHUD.push([p,document.querySelector('#drive').textContent]);
   });bendObserver.observe(pos,{subtree:true,childList:true,characterData:true});
  });
  await page.click('#playreplay');
  await wait(key=>document.body.classList.contains('playing')&&document.querySelector('#notice').textContent.includes('Watching '+key),'archived replay: '+raw.identity.key);
  await wait(()=>{const p=document.querySelector('#position').textContent.replace('XYZ ','').split(',').map(Number);return p[0]>1050&&p[0]<1200&&p[2]>845&&p[2]<980;});
  if(process.env.TEKKSHOT_BEND_CAPTURE&&kind==='Archived bank')await page.screenshot({path:process.env.TEKKSHOT_BEND_CAPTURE});
  await wait(({key,final,ticks})=>!document.body.classList.contains('playing')&&document.querySelector('#identity').textContent.includes(key+' / REPLAY '+ticks+'/'+ticks)&&document.querySelector('#notice').textContent.includes('Replay finished:')&&document.querySelector('#notice').textContent.includes(final),{key:raw.identity.key,final:raw.final,ticks:raw.ticks});
  const samples=await page.evaluate(()=>{bendObserver.disconnect();return bendHUD;});
  assert.ok(samples.length>=10);
  const maxY=Math.max(...samples.map(s=>s[0][1])),end=(await page.locator('#position').textContent()).replace('XYZ ','').split(',').map(Number);
  assert.ok(Math.hypot(...end.map((v,i)=>v-w.final[i]))<.10,JSON.stringify({end,expected:w.final}));
  assert.ok(kind==='Archived bank'?maxY>30:maxY<=16.1,JSON.stringify({kind,maxY}));
  rows.push({kind,identity:raw.identity.sceneHash,tapeTicks:raw.ticks,turnTicks:w.ticks,final:raw.final,hudSamples:samples.length,hudMaxY:maxY,peak:w.peak,end,contacts:w.contacts.length});
  console.log('BEND',JSON.stringify(rows.at(-1)));
 }
 // Leave archive playback and use the normal current-map keyboard entry.
 await page.click('#keyboard');await wait(()=>!document.querySelector('#location').textContent.includes('REPLAY')&&document.body.classList.contains('playing'));
 const start=await page.locator('#position').textContent();await page.keyboard.down('w');await wait(s=>document.querySelector('#position').textContent!==s,start);await page.waitForTimeout(350);await page.keyboard.up('w');
 const moved=await page.locator('#position').textContent();assert.notEqual(moved,start);
 await page.keyboard.press('Escape');
 const [download]=await Promise.all([page.waitForEvent('download'),page.click('#savereplay')]);
 const live=JSON.parse(await readFile(await download.path(),'utf8'));assert.equal(live.identity.sceneHash,actual.hashes[0]);
 const replay=prepareTekkshotPlayback(JSON.stringify(live),latestCity);while(!replay.done)replay.step();assert.equal(replay.final,live.final);
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 console.log('PASS',JSON.stringify({browser:browser.version(),renderer:actual.renderer,hashes:actual.hashes,live:{start,moved,ticks:live.ticks,final:live.final},errors,external}));
}finally{await browser?.close();server.kill();}
