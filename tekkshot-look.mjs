// Input presentation only: recorded yaw/pitch remain authoritative; no physics identity change.
export const LOOK_STORAGE='tekkshot-look-v1';
export const DEFAULT_LOOK=Object.freeze({mouse:.0025,keyboard:2,invertPitch:false});
export function validateLook(v){
 if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).length!==3||!Number.isFinite(v.mouse)||v.mouse<.0005||v.mouse>.01||!Number.isFinite(v.keyboard)||v.keyboard<.5||v.keyboard>5||typeof v.invertPitch!=='boolean')throw Error('Invalid look controls');
 return Object.freeze({mouse:v.mouse,keyboard:v.keyboard,invertPitch:v.invertPitch});
}
export function loadLook(storage){try{return validateLook(JSON.parse(storage.getItem(LOOK_STORAGE)));}catch{return DEFAULT_LOOK;}}
export function saveLook(storage,value){const v=validateLook(value);try{storage.setItem(LOOK_STORAGE,JSON.stringify(v));return true;}catch{return false;}}
const clampPitch=p=>Math.max(-1.45,Math.min(1.45,p));
export function mouseLook(yaw,pitch,x,y,profile){
 if(!Number.isFinite(x)||!Number.isFinite(y))return [yaw,pitch];
 return [yaw-x*profile.mouse,clampPitch(pitch-y*profile.mouse*(profile.invertPitch?-1:1))];
}
export function keyboardLook(yaw,pitch,horizontal,vertical,dt,profile){
 return [yaw-horizontal*profile.keyboard*dt,clampPitch(pitch+vertical*(profile.keyboard*.75)*dt*(profile.invertPitch?-1:1))];
}
