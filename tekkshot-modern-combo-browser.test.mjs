// Real ordinary controls and HUD, no sim injection. Browser is optional for
// local qualification; use the installed portable Playwright path if supplied.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {prepareTekkshotPlayback} from './tekkshot-replay.mjs';
import {createMovementCombo} from './tekkshot-combo.mjs';
import {createExhibition} from './tekkshot-exhibition.mjs';
import {yard} from './tekkshot-yard.mjs';
const {chromium}=process.env.TEKKSHOT_PLAYWRIGHT?createRequire(import.meta.url)(process.env.TEKKSHOT_PLAYWRIGHT):await import('playwright');
const server=spawn(process.execPath,['tools/serve.mjs'],{env:{...process.env,HOST:'127.0.0.1',PORT:'0'},stdio:['ignore','pipe','inherit']});
let browser;
try{
 const [ready]=await once(server.stdout,'data'),origin=String(ready).match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];assert.ok(origin);
 browser=await chromium.launch({headless:true,executablePath:process.env.TEKKSHOT_BROWSER||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const hz of [66,100]){
  const context=await browser.newContext({viewport:{width:1280,height:800},acceptDownloads:true}),page=await context.newPage(),errors=[],external=[];
  page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',route=>{if(!route.request().url().startsWith(origin)){external.push(route.request().url());return route.abort();}return route.continue();});
  const wait=(f,arg)=>page.waitForFunction(f,arg,{timeout:25000});
  await page.goto(origin+'/tekkshot.html?renderer=webgl');await wait(()=>!document.querySelector('#keyboard').disabled);
  await page.selectOption('#hz',String(hz));assert.equal(await page.locator('#flight-enabled').isChecked(),true);
  await page.selectOption('#exhibition-kind','style');await page.check('#exhibition-enabled');await page.click('#keyboard');
  await wait(()=>/Exhibition 0\/3/.test(document.querySelector('#exhibition-progress').textContent));
  await page.keyboard.press('e');assert.match(await page.locator('#combo-progress').textContent(),/Style ready/);
  await page.keyboard.down('s');await wait(()=>Number(document.querySelector('#position').textContent.split(',')[2])>=630);await page.keyboard.up('s');await page.waitForTimeout(350);
  await page.keyboard.down('d');await wait(()=>Number(document.querySelector('#position').textContent.match(/XYZ ([^,]+)/)[1])>=280);await page.keyboard.up('d');
  await wait(()=>/E: Launch pg-launch-near-east/.test(document.querySelector('#flight-feedback').textContent));
  await page.keyboard.press('e');await wait(()=>/Launch pad/.test(document.querySelector('#combo-progress').textContent));
  assert.match(await page.locator('#exhibition-progress').textContent(),/Exhibition 0\/3/);
  await page.keyboard.down('Shift');await page.keyboard.down('Space');
  await wait(()=>{const t=document.querySelector('#combo-progress').textContent;return t.includes('Forward jet')&&t.includes('Vertical jet');});
  assert.match(await page.locator('#exhibition-progress').textContent(),/Exhibition 0\/3/);
  if(process.env.TEKKSHOT_COMBO_SCREENSHOT&&hz===100)await page.screenshot({path:process.env.TEKKSHOT_COMBO_SCREENSHOT});
  await page.keyboard.up('Shift');await page.keyboard.up('Space');
  await wait(()=>/Exhibition 1\/3/.test(document.querySelector('#exhibition-progress').textContent));
  assert.match(await page.locator('#combo-progress').textContent(),/Banked \d+/);
  await page.keyboard.press('Escape');
  const [download]=await Promise.all([page.waitForEvent('download'),page.click('#savereplay')]),data=JSON.parse(await readFile(await download.path(),'utf8'));
  const replay=prepareTekkshotPlayback(JSON.stringify(data),yard),combo=createMovementCombo(hz,{flight:true}),exp=createExhibition(replay.identity);
  while(!replay.done){const state=replay.step();exp.observe(state,combo.observe(state));}
  assert.equal(replay.final,data.final);assert.equal(combo.result.banked,1);assert.equal(exp.result.stage,1);
  assert.ok(combo.result.lastReceipt.styles.includes('Launch pad'));assert.ok(combo.result.lastReceipt.styles.includes('Forward jet'));assert.ok(combo.result.lastReceipt.styles.includes('Vertical jet'));
  await page.locator('#loadreplay').setInputFiles({name:'modern-style.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
  await wait(()=>document.querySelector('#notice').textContent.includes('Local run verified'));
  await page.click('#playreplay');assert.equal(await page.locator('#combo-progress').isVisible(),false);
  await wait(()=>document.querySelector('#notice').textContent.includes('Replay finished:'));
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log(JSON.stringify({hz,styles:combo.result.lastReceipt.styles,points:combo.result.lastBank,ticks:data.ticks,final:data.final,errors,external}));
  await context.close();
 }
}finally{await browser?.close();server.kill();}
