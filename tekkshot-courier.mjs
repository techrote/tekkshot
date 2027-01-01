// Optional arcade courier contracts: carry a package between real city floors.
// No route lock, movement modifications, remote scores, or replay mutations.
import {PASSPORT_LANDMARKS} from './tekkshot-passport.mjs';
const marker=id=>PASSPORT_LANDMARKS.find(m=>m.id===id);
const baseJobs=Object.freeze([
 ['exchange-run','Exchange dispatch','cargo','exchange','Replacement generator coupling'],
 ['returned-tools','Return tools','exchange','cargo','Workshop tool crate'],
 ['relay-supply','Relay supply','transfer','relay','Insulated junction cartridge']
].map(([id,name,from,to,packageName])=>Object.freeze({id,name,from:marker(from),to:marker(to),packageName})));
// Explicit two-leg route: independent F pickup/delivery at each station.
const roundtrip=Object.freeze({id:'roundtrip-relay',name:'Roundtrip relay',from:baseJobs[0].from,to:baseJobs[1].to,packageName:baseJobs[0].packageName,legs:Object.freeze([baseJobs[0],baseJobs[1]])});
export const COURIER_JOBS=Object.freeze([...baseJobs,roundtrip]);
const keyOK=k=>typeof k==='string'&&/^[a-f0-9]{16}$/.test(k);
const validIds=a=>Array.isArray(a)&&a.length<=COURIER_JOBS.length&&new Set(a).size===a.length&&a.every(id=>COURIER_JOBS.some(j=>j.id===id));
const STORAGE='tekkshot-courier-v1';
const EXPRESS_STORAGE='tekkshot-courier-express-v1';
// Generous provisional fixed-tick challenge budgets. The normal contracts
// remain untimed and their existing completion storage is unchanged.
const EXPRESS_SECONDS=Object.freeze({'exchange-run':12,'returned-tools':12,'relay-supply':18,'roundtrip-relay':36});
const validIdentity=i=>/^tekkshot1-[a-f0-9]{16}$/.test(i?.key||'')&&(i.hz===66||i.hz===100);
const recordOK=r=>validIdentity(r)&&validIds([r.id])&&Number.isSafeInteger(r.ticks)&&r.ticks>0&&r.ticks<=EXPRESS_SECONDS[r.id]*r.hz;
function expressRows(storage){
 try {
  const raw=storage.getItem(EXPRESS_STORAGE);if(!raw||raw.length>8192)return [];
  const data=JSON.parse(raw);
  return Array.isArray(data)&&data.length<=32&&data.every(recordOK)&&new Set(data.map(r=>r.key+'/'+r.hz+'/'+r.id)).size===data.length?data:[];
 }catch{return [];}
}
export function courierExpressBest(storage,identity,id){
 if(!validIdentity(identity)||!validIds([id]))return null;
 return expressRows(storage).find(r=>r.key===identity.key&&r.hz===identity.hz&&r.id===id)||null;
}
export function recordCourierExpress(storage,identity,result){
 if(!validIdentity(identity)||result?.status!=='complete'||!result.express||result.hz!==identity.hz)return 'invalid';
 const row={key:identity.key,hz:identity.hz,id:result.id,ticks:result.elapsedTicks};
 if(!recordOK(row))return 'invalid';
 const prior=courierExpressBest(storage,identity,row.id);
 if(prior&&prior.ticks<=row.ticks)return 'retained';
 try{
  const data=expressRows(storage).filter(r=>r.key!==row.key||r.hz!==row.hz||r.id!==row.id);
  storage.setItem(EXPRESS_STORAGE,JSON.stringify([...data,row].slice(-32)));return 'saved';
 }catch{return 'unavailable';}
}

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
export function createCourier(id,{express=false,hz=66}={}){
 if(typeof express!=='boolean'||(hz!==66&&hz!==100))throw Error('Invalid courier pace');
 const job=COURIER_JOBS.find(j=>j.id===id);if(!job)throw Error('Unknown courier contract');
 const legs=job.legs||[job];let leg=0;
 let status='pickup',last=0,falls=0,teleports=0,losses=0,ready=false,message='Collect the package',pickupTick=null,elapsedTicks=0;
 const limitTicks=EXPRESS_SECONDS[id]*hz;
 const lose=why=>{status='pickup';leg=0;losses++;pickupTick=null;elapsedTicks=0;message=why+' • return to pickup';};
 const result=()=>Object.freeze({id,status,losses,ready,message,target:status==='pickup'?legs[leg].from:status==='carrying'?legs[leg].to:null,packageName:legs[leg].packageName,express,hz,elapsedTicks,remainingTicks:express?limitTicks-elapsedTicks:null,...(legs.length>1?{leg:leg+1,legs:legs.length}:{})});
 return Object.freeze({get result(){return result();},observe(s,interact=false){
  if(status==='complete'||s.tick===last)return result();
  const contiguous=s.tick===last+1&&s.falls===falls&&s.teleports===teleports&&!s.invalid&&!s.metrics?.budgetHits;
  last=s.tick;falls=s.falls;teleports=s.teleports;ready=false;
  if(!contiguous){if(pickupTick!==null)lose('Package lost');return result();}
  // The clock starts only upon accepted grounded pickup. Duplicate
  // observations (including a paused presentation) do not advance it.
  if(pickupTick!==null&&express){
   elapsedTicks=last-pickupTick;
   if(elapsedTicks>limitTicks){lose('Express delivery expired');return result();}
  }
  const target=status==='pickup'?legs[leg].from:legs[leg].to;ready=atFloor(s,target);
  if(interact&&ready){
   if(status==='pickup'){status='carrying';if(pickupTick===null){pickupTick=last;elapsedTicks=0;}message='Package aboard';}
   else if(leg+1<legs.length){leg++;status='pickup';message='First delivery complete; collect return package';}
   else{status='complete';message=legs.length>1?(express?'Express roundtrip complete':'Roundtrip complete'):(express?'Express delivery complete':'Delivery complete');}
   ready=false;
  }else if(interact)message='Reach the marked floor before interacting';
  if(status!=='complete'&&pickupTick!==null&&express&&elapsedTicks===limitTicks){lose('Express delivery expired');ready=false;}
  return result();
 }});
}
