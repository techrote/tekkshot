// Game-local physical letter-code bindings. Mouse/Space/Shift/crouch,
// arrow look, reset, HUD, and Escape remain on their established controls.
export const KEYBOARD_STORAGE='tekkshot-keyboard-v1';
export const DEFAULT_KEYS=Object.freeze({forward:'KeyW',back:'KeyS',left:'KeyA',right:'KeyD',glide:'KeyQ',launch:'KeyE',courier:'KeyF',sr50:'KeyZ'});
export const RIGHT_HAND_KEYS=Object.freeze({forward:'KeyI',back:'KeyK',left:'KeyJ',right:'KeyL',glide:'KeyU',launch:'KeyO',courier:'KeyM',sr50:'KeyP'});
export const KEY_ACTIONS=Object.freeze({forward:'Forward',back:'Back',left:'Strafe left',right:'Strafe right',glide:'Glide',launch:'Launch / legacy rocket',courier:'Courier interact',sr50:'SR50 (modern)'});
// Exclude existing fixed letters (R/H reset/HUD, V/C/X crouch) and
// modifiers, arrows, function keys, and browser/system shortcut keys.
export const KEY_CHOICES=Object.freeze([...('ABDEFGIJKLMNOPQSTUWYZ')].map(c=>'Key'+c));
export function validateKeys(v){
 if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).length!==Object.keys(DEFAULT_KEYS).length)throw Error('Invalid keyboard layout');
 const result={};
 for(const key of Object.keys(DEFAULT_KEYS)){
  if(!Object.hasOwn(v,key)||!KEY_CHOICES.includes(v[key]))throw Error('Invalid key: '+key);
  result[key]=v[key];
 }
 if(new Set(Object.values(result)).size!==Object.keys(result).length)throw Error('Duplicate movement key');
 return Object.freeze(result);
}
export function swapKey(layout,action,code){
 const old=validateKeys(layout);
 if(!Object.hasOwn(old,action)||!KEY_CHOICES.includes(code))throw Error('Invalid keyboard binding');
 const result={...old},occupied=Object.keys(old).find(k=>old[k]===code);
 if(occupied)result[occupied]=old[action];
 result[action]=code;
 return validateKeys(result);
}
export function loadKeys(storage){try{return validateKeys(JSON.parse(storage.getItem(KEYBOARD_STORAGE)));}catch{return DEFAULT_KEYS;}}
export function saveKeys(storage,layout){const v=validateKeys(layout);try{storage.setItem(KEYBOARD_STORAGE,JSON.stringify(v));return true;}catch{return false;}}
export const keyName=code=>code.slice(3);
export function keyboardDrive(pressed,layout){
 const down=action=>pressed.has(layout[action]);
 return {forward:Number(down('forward'))-Number(down('back')),strafe:Number(down('right'))-Number(down('left')),glide:down('glide'),launch:down('launch'),sr50:down('sr50')};
}
