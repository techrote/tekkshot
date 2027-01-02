// Canonical city, real browser layout and ordinary keyboard movement.
// No simulated state setters, no browser shortcut interception.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
const server=spawn(process.execPath,['tools/serve.mjs'],{env:{...process.env,HOST:'127.0.0.1',PORT:'0'},stdio:['ignore','pipe','inherit']});
let browser;
try{
 const [ready]=await once(server.stdout,'data'),origin=String(ready).match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];assert.ok(origin);
 browser=await chromium.launch({headless:true,executablePath:process.env.TEKKSHOT_BROWSER||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const context=await browser.newContext({viewport:{width:1280,height:800}}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await page.goto(origin+'/tekkshot.html?flight=legacy&map=city&renderer=webgl');await page.waitForFunction(()=>!document.querySelector('#keyboard').disabled,{timeout:30000});
 assert.equal(await page.inputValue('#hud-mode'),'compact');
 // Multiple optional overlays exercised, not merely an empty HUD.
 for(const id of ['#passport-enabled','#survey-map-enabled','#courier-enabled','#landing-coach-enabled','#combo-enabled','#exhibition-enabled']) await page.check(id);
 assert.equal(await page.locator('#diagnostics-panel').isVisible(),true);
 await page.click('#keyboard');
 const identity=()=>page.locator('#identity').textContent();
 const tick=async()=>Number((await page.locator('#stats').textContent()).match(/Tick (\d+)/)[1]);
 const capture=async()=>page.evaluate(()=>{
  const visible=el=>getComputedStyle(el).display!=='none'&&el.getBoundingClientRect().width>0&&el.getBoundingClientRect().height>0;
  const rect=el=>{const r=el.getBoundingClientRect();return {l:r.left,t:r.top,r:r.right,b:r.bottom,w:r.width,h:r.height};};
  const ids=document.body.dataset.hud==='full'?['#telemetry','#survey-map']:['#motion-panel','#objective-panel','#session-panel','#survey-map'];
  const panels=ids.map(id=>document.querySelector(id)).filter(visible).map(rect);
  const aim=rect(document.querySelector('.crosshair'));
  const intersects=(a,b)=>a.l<b.r&&a.r>b.l&&a.t<b.b&&a.b>b.t;
  return {mode:document.body.dataset.hud,panels,area:panels.reduce((a,r)=>a+r.w*r.h,0),obscuresAim:panels.some(p=>intersects(p,aim)),
   overlaps:panels.some((a,i)=>panels.slice(i+1).some(b=>intersects(a,b))),
   viewport:{width:innerWidth,height:innerHeight},allInView:panels.every(p=>p.l>=0&&p.t>=0&&p.r<=innerWidth&&p.b<=innerHeight)};
 });
 await page.waitForFunction(()=>document.body.classList.contains('playing'));
 const compact=await capture();console.log('compact initial',JSON.stringify(compact));assert.equal(compact.mode,'compact');assert.equal(compact.obscuresAim,false);assert.equal(compact.overlaps,false);
 assert.equal(compact.allInView,true);assert.equal(await page.locator('#diagnostics-panel').isVisible(),false);
 for(const id of ['#speed','#drive','#flight-feedback','#passport-progress','#courier-progress','#landing-coach','#combo-progress','#exhibition-progress','#exit','#survey-map'])assert.equal(await page.locator(id).isVisible(),true,id);
 const runIdentity=await identity(),beforeTick=await tick();
 await page.screenshot({path:process.env.HUD_COMPACT_SCREEN||'/tmp/tekkshot-hud-compact.png'});
 await page.keyboard.press('h');
 assert.equal(await page.locator('#diagnostics-panel').isVisible(),true);
 const full=await capture();assert.equal(full.mode,'full');assert.ok(compact.area<full.area*.85,JSON.stringify({compact,full}));
 await page.screenshot({path:process.env.HUD_FULL_SCREEN||'/tmp/tekkshot-hud-full.png'});
 assert.equal(await identity(),runIdentity);assert.ok(await tick()>=beforeTick);
 await page.keyboard.press('h');assert.equal(await page.locator('#diagnostics-panel').isVisible(),false);
 // Ordinary input continues the same simulation and visibly accelerates.
 await page.keyboard.down('w');await page.waitForFunction(()=>Number(document.querySelector('#speed').textContent)>100,{timeout:30000});await page.keyboard.up('w');
 const movedTick=await tick();assert.ok(movedTick>beforeTick);assert.equal(await identity(),runIdentity);
 const sizes=[];
 for(const [width,height] of [[800,450],[390,844]]){
  await page.setViewportSize({width,height});await page.waitForTimeout(250);
  const layout=await capture();assert.equal(layout.allInView,true,JSON.stringify(layout));assert.equal(layout.obscuresAim,false,JSON.stringify(layout));assert.equal(layout.overlaps,false,JSON.stringify(layout));sizes.push(layout);
 }
 await page.screenshot({path:process.env.HUD_SMALL_SCREEN||'/tmp/tekkshot-hud-small.png'});
 await page.keyboard.press('Escape');
 const pos=await page.locator('#position').textContent(),pausedTick=await tick();
 assert.equal(await page.locator('#diagnostics-panel').isVisible(),true);
 await page.selectOption('#hud-mode','full');assert.equal(await page.locator('#position').textContent(),pos);assert.equal(await tick(),pausedTick);assert.equal(await identity(),runIdentity);
 await page.reload();await page.waitForFunction(()=>!document.querySelector('#keyboard').disabled,{timeout:30000});
 assert.equal(await page.inputValue('#hud-mode'),'full');assert.deepEqual(errors,[]);assert.equal(await page.locator('#world canvas').count(),1);
 console.log(JSON.stringify({backend:'forced WebGL, SwiftShader requested',compact,full,small:sizes,visibleObjectives:true,identityRetained:true,ordinaryMovementTick:movedTick,errors}));
}finally{await browser?.close();server.kill();}
