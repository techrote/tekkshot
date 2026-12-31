import test from 'node:test';
import assert from 'node:assert/strict';
import {createFullscreenControls,GAME_KEYS} from './tekkshot-fullscreen.mjs';

function fixture({deny=false,option=false,enabled=true}={}){
 let locked=[],unlocks=0,exits=0,optionMode=null;
 const doc={fullscreenEnabled:enabled,fullscreenElement:null,documentElement:{async requestFullscreen(opts){if(option)optionMode=opts.keyboardLock;doc.fullscreenElement=doc.documentElement;}},async exitFullscreen(){exits++;doc.fullscreenElement=null;}};
 const keyboard={async lock(keys){if(deny)throw Error('denied');locked=keys;},unlock(){unlocks++;locked=[];}};
 return {doc,keyboard,read:()=>({locked,unlocks,exits,optionMode})};
}
test('narrow game-key fullscreen capture explicitly excludes Escape and unrelated keys',async()=>{
 const f=fixture(),c=createFullscreenControls(f.doc,f.keyboard);
 assert.equal(await c.enter(),'locked');
 assert.deepEqual(f.read().locked,GAME_KEYS);
 assert.ok(!GAME_KEYS.includes('Escape'));assert.ok(!GAME_KEYS.includes('Tab'));
 c.release();assert.equal(f.read().exits,1);assert.deepEqual(f.read().locked,[]);
});
test('unsupported and denied modes do not report capture; exit still works',async()=>{
 const f=fixture({deny:true}),c=createFullscreenControls(f.doc,f.keyboard);
 assert.equal(await c.enter(),'denied');c.release();assert.equal(f.read().exits,1);
 const g=fixture({enabled:false});assert.equal(await createFullscreenControls(g.doc,g.keyboard).enter(),'unavailable');
 const h=fixture();assert.equal(await createFullscreenControls(h.doc,null).enter(),'unsupported');
});
test('option-based browser request only on explicit enter; does not promise shortcut capture',async()=>{
 const f=fixture({option:true}),c=createFullscreenControls(f.doc,null);
 assert.equal(f.read().optionMode,null);assert.equal(await c.enter(),'browser-requested');
 assert.equal(f.read().optionMode,'browser');c.release();assert.equal(f.read().exits,1);
});
test('late permission response after exit is released rather than reactivating capture',async()=>{
 const f=fixture();let resolve;
 f.keyboard.lock=()=>new Promise(r=>{resolve=r;});
 const c=createFullscreenControls(f.doc,f.keyboard),p=c.enter();
 await Promise.resolve();assert.equal(c.isPending(),true);
 c.release();resolve();assert.equal(await p,'cancelled');assert.equal(c.isOwned(),false);assert.ok(f.read().unlocks>=1);
});
