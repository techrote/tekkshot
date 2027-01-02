import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT_HUD_MODE,HUD_STORAGE,loadHudMode,saveHudMode,validHudMode,toggleHudMode} from './tekkshot-hud.mjs';

test('Compact HUD is the default and invalid values cannot become a class or state',()=>{
 for(const value of [null,undefined,'',false,{},'full compact','FULL','<script>']){
  const storage={getItem:()=>value};
  assert.equal(loadHudMode(storage),DEFAULT_HUD_MODE);
  assert.equal(validHudMode(value),false);
 }
 assert.equal(loadHudMode(null),DEFAULT_HUD_MODE);
 assert.equal(loadHudMode({getItem(){throw Error('unavailable')}}),DEFAULT_HUD_MODE);
});
test('Full and compact presentation persist separately from movement preferences',()=>{
 const map=new Map([['tekkshot-settings-v1','untouched']]),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
 assert.equal(saveHudMode(storage,'full'),true);
 assert.equal(loadHudMode(storage),'full');assert.equal(map.get(HUD_STORAGE),'full');
 assert.equal(saveHudMode(storage,'compact'),true);assert.equal(loadHudMode(storage),'compact');
 assert.equal(saveHudMode(storage,'bad'),false);assert.equal(loadHudMode(storage),'compact');
 assert.equal(map.get('tekkshot-settings-v1'),'untouched');
 assert.equal(saveHudMode(null,'full'),false);
 assert.equal(saveHudMode({setItem(){throw Error('quota')}},'full'),false);
});
test('Game-local display toggle only selects the two known modes',()=>{
 assert.equal(toggleHudMode('compact'),'full');assert.equal(toggleHudMode('full'),'compact');
 assert.equal(toggleHudMode(undefined),'full');assert.equal(toggleHudMode('invalid'),'full');
});
