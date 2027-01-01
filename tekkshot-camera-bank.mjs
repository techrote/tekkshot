// Optional camera-local bank from real fixed-tick lateral acceleration.
// Never feeds a rolled camera basis back into aim, collision or recording.
export const BANK_STORAGE='tekkshot-camera-bank-v1';
export const MAX_BANK=4*Math.PI/180;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export function loadBank(storage){try{return storage.getItem(BANK_STORAGE)==='true';}catch{return false;}}
export function saveBank(storage,value){try{storage.setItem(BANK_STORAGE,String(value===true));return true;}catch{return false;}}
const cut=new Set(['fall','recover','respawn','teleport','jump','launch-pad']);
const sampleState=s=>({tick:s.tick,falls:s.falls||0,teleports:s.teleports||0,velocity:[...s.velocity]});
export function createCameraBank(enabled=false){
 let current=0,previous=0,last=null;
 function reset(state){current=previous=0;last=state?sampleState(state):null;}
 function setEnabled(value,state){enabled=value===true;reset(state);}
 function advance(state,hz){
  if(!Number.isInteger(state?.tick)||!Number.isFinite(hz)||hz<=0||!state.velocity?.every(Number.isFinite)||!Number.isFinite(state.yaw)){reset();return;}
  if(last?.tick===state.tick)return;
  if(!last||state.tick!==last.tick+1||state.done||state.invalid||(state.falls||0)!==last.falls||(state.teleports||0)!==last.teleports||
   (state.events||[]).some(e=>cut.has(e.type))){reset(state);return;}
  previous=current;
  const speed=Math.hypot(state.velocity[0],state.velocity[2]);
  const lateral=((state.velocity[0]-last.velocity[0])*Math.cos(state.yaw)-(state.velocity[2]-last.velocity[2])*Math.sin(state.yaw))*hz;
  // Bank into genuine lateral acceleration, rather than towards the mouse or
  // a held key. Ignore abrupt collision responses and stationary look motion.
  const target=enabled&&!(state.metrics?.contactPlanes>1)&&Math.abs(lateral)<5000?
    -MAX_BANK*clamp(lateral/650,-1,1)*clamp((speed-30)/170,0,1):0;
  current+=(target-current)*(-Math.expm1(-1/(hz*(target===0?.22:.13))));
  last=sampleState(state);
 }
 function sample(alpha=1){const t=Number.isFinite(alpha)?clamp(alpha,0,1):1;return previous+(current-previous)*t;}
 return Object.freeze({reset,setEnabled,advance,sample});
}
