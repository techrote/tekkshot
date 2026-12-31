// Tekkshot-only user preferences; the donor's settings and records remain untouched.
import {TEKKSHOT_DEFAULT,validateTekkshotProfile} from './tekkshot-movement.mjs';
import {canonicalStringify} from './replay.mjs';

export const TEKKSHOT_PROFILE_STORAGE='tekkshot-movement-settings-v1';
export const TEKKSHOT_PRECISION=Object.freeze({...TEKKSHOT_DEFAULT,autoBhop:false,jumpBufferSeconds:0,coyoteSeconds:0,airAssist:0});
export const TEKKSHOT_PRESETS=Object.freeze({tekkshot:TEKKSHOT_DEFAULT,precision:TEKKSHOT_PRECISION});
export const TEKKSHOT_SETTINGS_LIMIT=4096;
const same=(a,b)=>canonicalStringify(a)===canonicalStringify(b);
export function settingsForProfile(hz,profile,preference=null){
 const p=profile===null?null:validateTekkshotProfile(profile);
 const mode=p===null?'classic':preference==='custom'?'custom':Object.keys(TEKKSHOT_PRESETS).find(k=>same(p,TEKKSHOT_PRESETS[k]))||'custom';
 return validateTekkshotSettings({format:'tekkshot-settings',version:1,hz,mode,profile:p});
}
export function validateTekkshotSettings(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length!==5||value.format!=='tekkshot-settings'||value.version!==1||![66,100].includes(value.hz)||!['classic','tekkshot','precision','custom'].includes(value.mode))throw Error('Invalid Tekkshot settings');
 const profile=value.mode==='classic'?null:validateTekkshotProfile(value.profile);
 if(value.mode==='classic'&&value.profile!==null)throw Error('Classic donor settings must not carry a Tekkshot profile');
 if(Object.hasOwn(TEKKSHOT_PRESETS,value.mode)&&!same(profile,TEKKSHOT_PRESETS[value.mode]))throw Error('Named preset does not match its movement settings');
 return Object.freeze({format:'tekkshot-settings',version:1,hz:value.hz,mode:value.mode,profile});
}
export function parseTekkshotSettings(raw){
 if(typeof raw!=='string'||raw.length>TEKKSHOT_SETTINGS_LIMIT)throw Error('Tekkshot settings size limit');
 return validateTekkshotSettings(JSON.parse(raw));
}
export const defaultTekkshotSettings=()=>settingsForProfile(66,TEKKSHOT_DEFAULT);
export function loadTekkshotSettings(storage){
 try {const raw=storage.getItem(TEKKSHOT_PROFILE_STORAGE);return raw===null?defaultTekkshotSettings():parseTekkshotSettings(raw);}
 catch{return defaultTekkshotSettings();}
}
export function saveTekkshotSettings(storage,settings){
 const value=validateTekkshotSettings(settings);
 try {storage.setItem(TEKKSHOT_PROFILE_STORAGE,JSON.stringify(value));return true;}catch{return false;}
}
