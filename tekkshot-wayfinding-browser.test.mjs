// Targeted ordinary playable entry: optional survey visibility and controls.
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
 page.on('pageerror',e=>errors.push(e.message));await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await page.goto(origin+'/tekkshot.html?flight=legacy&map=city&renderer=webgl');
 await page.waitForFunction(()=>!document.querySelector('#keyboard').disabled,{timeout:30000});
 await page.selectOption('#profile','tekkshot');
 assert.equal(await page.locator('#survey-map').isVisible(),false);
 assert.equal(await page.locator('#survey-guide').isVisible(),false);
 await page.selectOption('#survey-target','cargo');
 assert.match(await page.locator('#survey-guide').textContent(),/Pinned.*Cargo Deck.*Floor 60 u above/);
 await page.check('#survey-map-enabled');assert.equal(await page.locator('#survey-map').isVisible(),true);
 assert.equal(await page.locator('#survey-svg .survey-selected').count(),1);
 const layerState=async()=>await page.locator('#survey-svg').evaluate(svg=>({
  grade:getComputedStyle(svg.querySelector('.survey-street')).display,
  upper:getComputedStyle(svg.querySelector('.survey-raised')).display,
  ramps:getComputedStyle(svg.querySelector('.survey-ramps')).display,
  selected:svg.querySelectorAll('.survey-selected').length,
  marker:svg.querySelector('.survey-player').getAttribute('transform')
 }));
 const all=await layerState();
 assert.equal(all.selected,1);
 await page.selectOption('#survey-layer','grade');
 const grade=await layerState();assert.equal(grade.upper,'none');assert.notEqual(grade.grade,'none');
 assert.equal(grade.ramps,all.ramps);assert.equal(grade.marker,all.marker);
 assert.match(await page.locator('#survey-map-layer').textContent(),/Grade volumes/);
 await page.selectOption('#survey-layer','upper');
 const upper=await layerState();assert.equal(upper.grade,'none');assert.notEqual(upper.upper,'none');
 assert.equal(upper.ramps,all.ramps);assert.equal(upper.marker,all.marker);assert.equal(upper.selected,1);
 await page.selectOption('#survey-layer','all');assert.deepEqual(await layerState(),all);
 const full=await page.locator('#survey-svg').getAttribute('viewBox'),targetBefore=await page.locator('#survey-guide').textContent();
 await page.selectOption('#survey-scale','local');
 const local=(await page.locator('#survey-svg').getAttribute('viewBox')).split(' ').map(Number);
 assert.deepEqual(local.slice(2),[710,650]);assert.match(await page.locator('#survey-map-layer').textContent(),/Local streets/);
 assert.equal(await page.locator('#survey-guide').textContent(),targetBefore);
 assert.equal(await page.locator('#survey-svg .survey-selected').count(),1);
 await page.selectOption('#survey-scale','district');assert.equal(await page.locator('#survey-svg').getAttribute('viewBox'),full);
 assert.deepEqual(await layerState(),all);
 const before=await page.locator('#survey-svg .survey-player').getAttribute('transform');
 await page.click('#keyboard');await page.keyboard.down('w');
 try{await page.waitForFunction(before=>document.querySelector('#survey-svg .survey-player').getAttribute('transform')!==before,before,{timeout:30000});}
 finally{await page.keyboard.up('w');}
 await page.keyboard.press('Escape');
 const pos=await page.locator('#position').textContent();
 await page.selectOption('#survey-target','relay');
 assert.match(await page.locator('#survey-guide').textContent(),/Pinned.*Relay Walk/);
 assert.equal(await page.locator('#position').textContent(),pos);
 await page.selectOption('#survey-target','');assert.equal(await page.locator('#survey-guide').isVisible(),false);
 await page.check('#courier-enabled');assert.match(await page.locator('#survey-guide').textContent(),/Courier.*Cargo Deck/);
 await page.selectOption('#survey-target','kiln');assert.match(await page.locator('#survey-guide').textContent(),/Pinned.*Kiln Court/);
 await page.uncheck('#survey-map-enabled');assert.equal(await page.locator('#survey-map').isVisible(),false);
 await page.selectOption('#profile','classic');assert.equal(await page.locator('#survey-guide').isVisible(),false);
 assert.equal(await page.locator('#survey-map-enabled').isDisabled(),true);
 assert.equal(await page.locator('#survey-layer').isDisabled(),true);
 assert.equal(await page.locator('#survey-scale').isDisabled(),true);
 assert.deepEqual(errors,[]);
 console.log('Optional map, actual movement marker, waypoint change without reset, courier priority and classic opt-out verified.');
}finally{await browser?.close();server.kill();}
