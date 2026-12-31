// Local opt-in Spindle trial; observes actual fixed-tick grounded movement only.
import {createChainProgress} from './tekkshot-chain.mjs';
export const SPINDLE_TRIAL_STORAGE='tekkshot-spindle-trial-v1';
const MAX_RECORDS=32, MAX_SECONDS=300;
const validKey=k=>typeof k==='string'&&/^tekkshot1-[a-f0-9]{16}$/.test(k);
const lineOK=l=>l==='upper'||l==='recovery';
const rateOK=hz=>hz===66||hz===100;
const identityOK=i=>validKey(i?.key)&&rateOK(i?.hz);
const validRecord=r=>identityOK(r)&&lineOK(r.line)&&Number.isInteger(r.ticks)&&r.ticks>0&&r.ticks<=r.hz*MAX_SECONDS;
export function medalFor(line,ticks,hz){
 if(!lineOK(line)||!rateOK(hz)||!Number.isInteger(ticks)||ticks<1||ticks>hz*MAX_SECONDS)throw Error('Invalid trial result');
 const [gold,silver]=line==='upper'?[4.5,6.5]:[18,25];
 return ticks<=gold*hz?'Gold':ticks<=silver*hz?'Silver':'Bronze';
}
export function readSpindleRecords(storage){
 try{
  const raw=storage.getItem(SPINDLE_TRIAL_STORAGE);
  if(raw===null||raw.length>8192)return [];
  const rows=JSON.parse(raw);
  if(!Array.isArray(rows)||rows.length>MAX_RECORDS||rows.some(r=>!validRecord(r))||new Set(rows.map(r=>r.key+'/'+r.hz+'/'+r.line)).size!==rows.length)return [];
  return rows.map(({key,hz,line,ticks})=>({key,hz,line,ticks}));
 }catch{return [];}
}
export function spindleBest(storage,identity,line){
 if(!identityOK(identity)||!lineOK(line))return null;
 return readSpindleRecords(storage).find(r=>r.key===identity.key&&r.hz===identity.hz&&r.line===line)||null;
}
export function recordSpindleBest(storage,identity,result){
 if(!identityOK(identity)||!result||result.status!=='complete'||!lineOK(result.line)||!Number.isInteger(result.ticks))return 'invalid';
 const row={key:identity.key,hz:identity.hz,line:result.line,ticks:result.ticks};
 if(!validRecord(row))return 'invalid';
 const records=readSpindleRecords(storage),prior=records.find(r=>r.key===row.key&&r.hz===row.hz&&r.line===row.line);
 if(prior&&prior.ticks<=row.ticks)return 'retained';
 const next=records.filter(r=>r.key!==row.key||r.hz!==row.hz||r.line!==row.line);
 next.push(row);
 try{storage.setItem(SPINDLE_TRIAL_STORAGE,JSON.stringify(next.slice(-MAX_RECORDS)));return 'saved';}catch{return 'unavailable';}
}
// A fresh trial expects consecutive real simulation ticks from tick 1. Frames,
// pauses, duplicate HUD reads and replay watching cannot supply elapsed time.
export function createSpindleTrial(identity){
 if(!identityOK(identity))throw Error('Trial requires a valid Tekkshot identity');
 const tracker=createChainProgress();let last=0,result=Object.freeze({status:'running',ticks:0,decks:[],line:'upper'});
 return Object.freeze({
  get result(){return result;},
  advance(s){
   if(result.status!=='running'||s.tick===last)return result;
   if(s.tick!==last+1||s.invalid||s.falls||s.teleports||s.metrics?.budgetHits||s.tick>identity.hz*MAX_SECONDS){
    result=Object.freeze({...result,status:'interrupted'});return result;
   }
   last=s.tick;
   const progress=tracker.observe(s),line=progress.lower?'recovery':'upper';
   result=Object.freeze({status:progress.completedAt===null?'running':'complete',ticks:last,decks:Object.freeze([...progress.decks]),line,
    ...(progress.completedAt===null?{}:{medal:medalFor(line,last,identity.hz)})});
   return result;
  }
 });
}
