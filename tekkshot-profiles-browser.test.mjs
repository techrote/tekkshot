// User-facing local profile persistence and replay watcher, ordinary browser UI.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {TEKKSHOT_DEFAULT} from './tekkshot-movement.mjs';
import {TEKKSHOT_PRECISION,settingsForProfile} from './tekkshot-profiles.mjs';
import {verifyTekkshotReplay} from './tekkshot-replay.mjs';
import {yard} from './tekkshot-yard.mjs';
const server=spawn(process.execPath,['tools/serve.mjs'],{env:{...process.env,HOST:'127.0.0.1',PORT:'0'},stdio:['ignore','pipe','inherit']});
let browser;
const file=(name,data)=>({name,mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
try{
 const [ready]=await once(server.stdout,'data'),origin=String(ready).match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];assert.ok(origin);
 browser=await chromium.launch({headless:true,executablePath:process.env.TEKKSHOT_BROWSER||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const context=await browser.newContext({viewport:{width:960,height:640},acceptDownloads:true}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 async function open(map='yard'){await page.goto(origin+'/tekkshot.html?renderer=webgl&map='+map);await page.waitForFunction(()=>!document.querySelector('#keyboard').disabled,{timeout:20000});}
 const value=id=>page.locator('#'+id).inputValue();
 const notice=regex=>page.waitForFunction(pattern=>new RegExp(pattern).test(document.querySelector('#notice').textContent),regex);
 await open();assert.equal(await value('profile'),'tekkshot');
 await page.selectOption('#profile','precision');await page.selectOption('#hz','100');
 assert.equal(await page.locator('#auto').isChecked(),false);assert.equal(Number(await value('buffer')),0);assert.equal(Number(await value('airassist')),0);
 await open();assert.equal(await value('profile'),'precision');assert.equal(await value('hz'),'100');
 // Ordinary movement creates an actual export rather than a synthetic fixture.
 await page.click('#keyboard');await page.keyboard.down('w');await page.keyboard.down('d');await page.keyboard.down('Shift');
 await page.waitForFunction(()=>Number(document.querySelector('#speed').textContent)>352);
 await page.keyboard.press('Space');await page.waitForFunction(()=>/Launch /.test(document.querySelector('#launch').textContent));
 await page.keyboard.up('Shift');await page.keyboard.up('d');await page.keyboard.up('w');
 await page.waitForTimeout(800);await page.keyboard.press('Escape');
 const [download]=await Promise.all([page.waitForEvent('download'),page.click('#savereplay')]);
 const data=JSON.parse(await readFile(await download.path(),'utf8')),verified=verifyTekkshotReplay(data,yard,{hz:100,launch:0,tekkshotProfile:{...TEKKSHOT_PRECISION,unifiedStance:true}});assert.equal(verified.final,data.final);
 const actualPosition=await page.locator('#position').textContent();
 await page.selectOption('#profile','tekkshot');await page.selectOption('#hz','66');
 assert.equal(await page.locator('#auto').isChecked(),true);
 await page.locator('#loadreplay').setInputFiles(file('run.json',data));await notice('Local run verified');assert.match(await page.locator('#replayinfo').textContent(),/100 Hz/);
 await page.click('#playreplay');await page.waitForFunction(()=>document.querySelector('#identity').textContent.includes('REPLAY'));
 await page.keyboard.down('a');await page.waitForTimeout(150);await page.keyboard.up('a'); // Watch mode ignores movement.
 await notice('Replay finished:');assert.ok((await page.locator('#notice').textContent()).includes(data.final));assert.equal(await page.locator('#position').textContent(),actualPosition);
 assert.equal(await value('profile'),'tekkshot');assert.equal(await value('hz'),'66');assert.equal(await page.locator('#savereplay').isDisabled(),true);
 // Returning to live simulation restores saved settings, not imported controls.
 await page.click('#keyboard');await page.keyboard.press('Escape');assert.match(await page.locator('#identity').textContent(),/66 Hz/);
 const bad={...data,final:'0000000000000000'};await page.locator('#loadreplay').setInputFiles(file('bad.json',bad));await notice('diverged');
 const custom=settingsForProfile(100,{...TEKKSHOT_DEFAULT,rocketImpulse:220,slideFriction:.5});
 await page.locator('#loadsettings').setInputFiles(file('settings.json',custom));await notice('Movement settings saved');
 assert.equal(await value('profile'),'custom');assert.equal(await value('rocketimpulse'),'220');
 await page.locator('#rocketimpulse').fill('230');await page.locator('#rocketimpulse').blur();
 const [settingsFile]=await Promise.all([page.waitForEvent('download'),page.click('#savesettings')]);
 const saved=JSON.parse(await readFile(await settingsFile.path(),'utf8'));assert.equal(saved.profile.rocketImpulse,230);assert.equal(saved.profile.slideFriction,.5);
 await open();assert.equal(await value('profile'),'custom');assert.equal(await value('hz'),'100');assert.equal(await value('rocketimpulse'),'230');
 await page.locator('#loadsettings').setInputFiles(file('bad-settings.json',{...saved,mode:'precision'}));await notice('Named preset');
 assert.equal(await value('profile'),'custom');assert.equal(await value('rocketimpulse'),'230');
 await page.selectOption('#profile','classic');assert.equal(await page.locator('#auto').isDisabled(),true);assert.match(await page.locator('#identity').textContent(),/websurf-surf-renaissance-4/);
 await open('city');assert.equal(await value('profile'),'classic');
 await page.locator('#loadreplay').setInputFiles(file('wrong-map.json',data));await notice('identity mismatch');assert.equal(await page.locator('#playreplay').isDisabled(),true);
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({backend:'WebGL (SwiftShader requested)',profilePersistence:true,classic:true,recordedTicks:data.ticks,replayedFinal:data.final,actualPosition,ignoredLiveInput:true,wrongMapRefused:true,customExport:saved.mode,hiddenProfileFieldPreserved:saved.profile.slideFriction,pageErrors:errors}));
 await context.close();
}finally{await browser?.close();server.kill();}
