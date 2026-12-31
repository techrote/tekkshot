// Ordinary keyboard input on the selectable practice map, no state injection.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {prepareTekkshotPlayback} from './tekkshot-replay.mjs';
import {chain} from './tekkshot-chain.mjs';

const server=spawn(process.execPath,['tools/serve.mjs'],{env:{...process.env,HOST:'127.0.0.1',PORT:'0'},stdio:['ignore','pipe','inherit']});
let browser;
try{
 const [ready]=await once(server.stdout,'data'),origin=String(ready).match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];assert.ok(origin);
 browser=await chromium.launch({headless:true,executablePath:process.env.TEKKSHOT_BROWSER||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const context=await browser.newContext({viewport:{width:1100,height:760},acceptDownloads:true}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await page.goto(origin+'/tekkshot.html?flight=legacy&renderer=webgl');
 await page.waitForFunction(()=>!document.querySelector('#keyboard').disabled,null,{timeout:20000});
 assert.equal(await page.locator('#chain-progress').isVisible(),false);
 await page.click('#chainlink');await page.waitForFunction(()=>document.body.dataset.map==='chain'&&!document.querySelector('#keyboard').disabled,null,{timeout:20000});
 await page.selectOption('#profile','tekkshot');await page.selectOption('#hz','66');
 assert.equal(await page.locator('#trial-enabled').isChecked(),false);
 assert.equal(await page.locator('#trial-progress').isVisible(),false);
 await page.check('#trial-enabled');await page.click('#keyboard');
 const wait=async f=>page.waitForFunction(f,null,{timeout:18000});
 const press=k=>page.keyboard.press(k);
 const down=async(...keys)=>{for(const k of keys)await page.keyboard.down(k);};
 const up=async(...keys)=>{for(const k of keys)await page.keyboard.up(k);};
 const pos=()=>page.locator('#position').textContent();
 const checkpoints=[];
 const key='tekkshot-spindle-trial-v1',records=()=>page.evaluate(k=>localStorage.getItem(k),key);
 await wait(()=>document.querySelector('#trial-progress').textContent.includes('Trial '));
 await press('Escape');const stopped=await page.locator('#trial-progress').textContent();await page.waitForTimeout(150);
 assert.equal(await page.locator('#trial-progress').textContent(),stopped);assert.equal(await records(),null);
 await page.click('#keyboard');await press('r');
 await wait(()=>document.querySelector('#chain-progress').textContent.includes('Decks 1/3'));
 await down('w','d','Shift');await wait(()=>Number(document.querySelector('#speed').textContent)>340);
 // Gentle actual curved heading change, not script teleport or hidden sim input.
 await down('ArrowLeft');await wait(()=>Number(document.querySelector('#view').textContent.match(/View ([\-\d.]+)/)[1])>=43);await up('ArrowLeft');
 await wait(()=>Number(document.querySelector('#position').textContent.split(', ')[2])<90);
 await press('Space');await wait(()=>document.querySelector('#launch').textContent.includes('Launch '));
 checkpoints.push({first:await page.locator('#launch').textContent(),position:await pos()});
 await up('Shift','d','w');
 await wait(()=>document.querySelector('#chain-progress').textContent.includes('Decks 2/3')&&document.querySelector('#drive').textContent.startsWith('GROUND'));
 checkpoints.push({transfer:await pos()});
 // Look straight along the second gap and aim upward using ordinary arrows.
 await down('ArrowRight');await wait(()=>Number(document.querySelector('#view').textContent.match(/View ([\-\d.]+)/)[1])<=3);await up('ArrowRight');
 await down('ArrowUp');await wait(()=>Number(document.querySelector('#view').textContent.split(', ')[1].replace('°',''))>=43);await up('ArrowUp');
 await down('w','c');await wait(()=>document.querySelector('#drive').textContent.includes('slide'));
 await wait(()=>Number(document.querySelector('#position').textContent.split(', ')[2])<-500);
 await press('Space');await wait(()=>document.querySelector('#launch').textContent.includes('Bullet jump'));
 checkpoints.push({bullet:await page.locator('#launch').textContent(),position:await pos()});
 await up('c','w');await down('q');
 await wait(()=>Number(document.querySelector('#stats').textContent.match(/VY ([\-\d.]+)/)[1])<130);
 await press('e');await wait(()=>document.querySelector('#launch').textContent.startsWith('Rocket '));
 checkpoints.push({rocket:await page.locator('#launch').textContent(),position:await pos()});
 await wait(()=>document.querySelector('#drive').textContent.includes('glide'));
 await wait(()=>document.querySelector('#drive').textContent.startsWith('GROUND'));await up('q');
 // Land near the forward edge and ensure the actual deck interior is visited.
 await down('w');
 await wait(()=>document.querySelector('#chain-progress').textContent.includes('Spindle Run complete'));
 await up('w');await press('Escape');
 const result=await page.locator('#chain-progress').textContent();assert.match(result,/upper line/);assert.match(await page.locator('#stats').textContent(),/Falls 0/);
 checkpoints.push({arrival:await pos(),result});
 const award=await page.locator('#trial-progress').textContent();assert.match(award,/(Gold|Silver|Bronze).*upper.*new local best/);
 const saved=await records();const rows=JSON.parse(saved);assert.equal(rows.length,1);assert.equal(rows[0].line,'upper');
 assert.match(await page.locator('#trial-records').textContent(),/upper: [\d.]+ s.*recovery: —/);
 const [download]=await Promise.all([page.waitForEvent('download'),page.click('#savereplay')]);
 const source=await readFile(await download.path(),'utf8'),data=JSON.parse(source);
 assert.ok(data.ticks>0);
 // First qualify the browser's normal local import and watch path. Then
 // require the independent runtime to reproduce its *exact* fingerprints;
 // this second gate remains strict even if browser-local replay succeeds.
 await page.locator('#loadreplay').setInputFiles({name:'spindle-run.json',mimeType:'application/json',buffer:Buffer.from(source)});
 await wait(()=>document.querySelector('#notice').textContent.includes('Local run verified'));
 await page.click('#playreplay');assert.equal(await page.locator('#trial-progress').isVisible(),false);await wait(()=>document.querySelector('#notice').textContent.includes('Replay finished:'));
 assert.ok((await page.locator('#notice').textContent()).includes(data.final));
 assert.match(await page.locator('#chain-progress').textContent(),/Spindle Run complete.*upper line/);assert.equal(await records(),saved);
 if(process.env.TEKKSHOT_BROWSER_CAPTURE)await page.screenshot({path:process.env.TEKKSHOT_BROWSER_CAPTURE});
 await page.click('#keyboard');await press('r');await wait(()=>document.querySelector('#chain-progress').textContent.includes('Decks 1/3'));await press('Escape');
 assert.equal(await records(),saved);await page.reload();
 await wait(()=>!document.querySelector('#keyboard').disabled);
 assert.equal(await page.locator('#trial-enabled').isChecked(),false);
 assert.match(await page.locator('#trial-records').textContent(),/upper: [\d.]+ s.*recovery: —/);
 await page.selectOption('#hz','100');assert.match(await page.locator('#trial-records').textContent(),/upper: —.*recovery: —/);
 assert.equal(await records(),saved);
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({backend:'WebGL (SwiftShader requested)',checkpoints,award,saved:rows,recordedTicks:data.ticks,final:data.final,browserLocalReplay:'exact pass',crossRuntime:'strict check follows',pageErrors:errors}));
 const replay=prepareTekkshotPlayback(source,chain);
 assert.equal(replay.final,data.final);console.log('Independent runtime exact replay PASS');
 await context.close();
}finally{await browser?.close();server.kill();}
