// Tekkshot camera lens is presentation only. No changes to aim, movement
// inputs, collision, scoring, profile identity, or replay descriptors.
export const LENS_STORAGE='tekkshot-speed-lens-v1';
export const LENS_DEFAULT='momentum';
export const LENS_MODES=Object.freeze({
 steady:Object.freeze({base:95,boost:0}),
 momentum:Object.freeze({base:95,boost:9}),
 wide:Object.freeze({base:103,boost:10})
});
const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
export const validLensMode=value=>typeof value==='string'&&Object.hasOwn(LENS_MODES,value);
export function loadLensMode(storage){
 try{const value=storage.getItem(LENS_STORAGE);return validLensMode(value)?value:LENS_DEFAULT;}catch{return LENS_DEFAULT;}
}
export function saveLensMode(storage,value){
 if(!validLensMode(value))return false;
 try{storage.setItem(LENS_STORAGE,value);return true;}catch{return false;}
}
export function lensTarget(mode,velocity){
 if(!validLensMode(mode))throw Error('Invalid camera lens mode');
 const {base,boost}=LENS_MODES[mode];
 // Do not pulse the lens when merely jogging or falling vertically.
 const speed=Math.hypot(velocity?.[0]??0,velocity?.[2]??0);
 const t=Number.isFinite(speed)?clamp((speed-250)/1150,0,1):0;
 return base+boost*t*t*(3-2*t);
}
export function createSpeedLens(mode=LENS_DEFAULT){
 if(!validLensMode(mode))throw Error('Invalid camera lens mode');
 let current=LENS_MODES[mode].base,previous=current,last=null;
 const cutEvents=new Set(['fall','recover','respawn','teleport']);
 function reset(state){
  last=state?{tick:state.tick,teleports:state.teleports||0,falls:state.falls||0}:null;
  previous=current=LENS_MODES[mode].base;
 }
 function setMode(value,state){
  if(!validLensMode(value))throw Error('Invalid camera lens mode');
  mode=value;reset(state);
 }
 function advance(state,hz){
  if(!Number.isInteger(state?.tick)||!Number.isFinite(hz)||hz<=0)return;
  if(last?.tick===state.tick)return;
  if(!last||state.tick!==last.tick+1||(state.teleports||0)!==last.teleports||(state.falls||0)!==last.falls||state.done||
   (state.events||[]).some(event=>cutEvents.has(event.type))){reset(state);return;}
  previous=current;
  const target=lensTarget(mode,state.velocity);
  // Exponential steps use simulated time so identical sustained speed has
  // the same lens response at 66 and 100 Hz. Ease out a little more slowly.
  const response=target>current ? .18 : .32;
  current+=(target-current)*(-Math.expm1(-1/(hz*response)));
  last={tick:state.tick,teleports:state.teleports||0,falls:state.falls||0};
 }
 function sample(alpha=1){const t=Number.isFinite(alpha)?clamp(alpha,0,1):1;return previous+(current-previous)*t;}
 return Object.freeze({reset,setMode,advance,sample,get mode(){return mode;}});
}
