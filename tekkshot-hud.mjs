// Presentation preference only: never changes input recordings, physics or scoring.
export const HUD_STORAGE='tekkshot-hud-v1';
export const DEFAULT_HUD_MODE='compact';
export function validHudMode(value){return value==='compact'||value==='full';}
export function loadHudMode(storage){
 try{const value=storage.getItem(HUD_STORAGE);return validHudMode(value)?value:DEFAULT_HUD_MODE;}catch{return DEFAULT_HUD_MODE;}
}
export function saveHudMode(storage,value){
 if(!validHudMode(value))return false;
 try{storage.setItem(HUD_STORAGE,value);return true;}catch{return false;}
}
export function toggleHudMode(value){return value==='full'?'compact':'full';}
