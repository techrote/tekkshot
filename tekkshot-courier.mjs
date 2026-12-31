// Optional arcade courier contracts: carry a package between real city floors.
// No route lock, movement modifications, remote scores, or replay mutations.
import {PASSPORT_LANDMARKS} from './tekkshot-passport.mjs';
const marker=id=>PASSPORT_LANDMARKS.find(m=>m.id===id);
export const COURIER_JOBS=Object.freeze([
 ['exchange-run','Exchange dispatch','cargo','exchange','Replacement generator coupling'],
 ['returned-tools','Return tools','exchange','cargo','Workshop tool crate'],
 ['relay-supply','Relay supply','transfer','relay','Insulated junction cartridge']
].map(([id,name,from,to,packageName])=>Object.freeze({id,name,from:marker(from),to:marker(to),packageName})));
const keyOK=k=>typeof k==='string'&&/^[a-f0-9]{16}$/.test(k);
const validIds=a=>Array.isArray(a)&&a.length<=COURIER_JOBS.length&&new Set(a).size===a.length&&a.every(id=>COURIER_JOBS.some(j=>j.id===id));
const STORAGE='tekkshot-courier-v1';
function rows(storage){
 try{const raw=storage.getItem(STORAGE);if(!raw||raw.length>8192)return [];
 const data=JSON.parse(raw);return Array.isArray(data)&&data.length<=16&&data.every(r=>keyOK(r.scene)&&validIds(r.done))&&new Set(data.map(r=>r.scene)).size===data.length?data:[];}catch{return [];}
}
export function courierCompleted(storage,scene){return keyOK(scene)?[...(rows(storage).find(r=>r.scene===scene)?.done||[])]:[];}
export function saveCourierCompletion(storage,scene,id){
 if(!keyOK(scene)||!validIds([id]))return false;
 try{const r=rows(storage),done=[...new Set([...courierCompleted(storage,scene),id])];storage.setItem(STORAGE,JSON.stringify([...r.filter(x=>x.scene!==scene),{scene,done}].slice(-16)));return true;}catch{return false;}
}
function atFloor(s,m){
 return s.contact==='GROUND'&&Array.isArray(s.position)&&s.position.length===3&&s.position.every(Number.isFinite)&&Number.isFinite(s.tekkshotHalfHeight)&&Math.hypot(s.position[0]-m.floor[0],s.position[2]-m.floor[2])<=m.radius&&Math.abs(s.position[1]-s.tekkshotHalfHeight-m.floor[1])<=4;
}
export function createCourier(id){
 const job=COURIER_JOBS.find(j=>j.id===id);if(!job)throw Error('Unknown courier contract');
 let status='pickup',last=0,falls=0,teleports=0,losses=0,ready=false,message='Collect the package';
 const result=()=>Object.freeze({id,status,losses,ready,message,target:status==='pickup'?job.from:status==='carrying'?job.to:null,packageName:job.packageName});
 return Object.freeze({get result(){return result();},observe(s,interact=false){
  if(status==='complete'||s.tick===last)return result();
  const contiguous=s.tick===last+1&&s.falls===falls&&s.teleports===teleports&&!s.invalid&&!s.metrics?.budgetHits;
  last=s.tick;falls=s.falls;teleports=s.teleports;ready=false;
  if(!contiguous){if(status==='carrying'){status='pickup';losses++;message='Package lost • return to pickup';}return result();}
  const target=status==='pickup'?job.from:job.to;ready=atFloor(s,target);
  if(interact&&ready){
   if(status==='pickup'){status='carrying';message='Package aboard';}
   else{status='complete';message='Delivery complete';}
   ready=false;
  }else if(interact)message='Reach the marked floor before interacting';
  return result();
 }});
}
